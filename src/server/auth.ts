import type { Context, Next } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { passwordIsSet, SET_PASSWORD_MESSAGE } from "../shared/owner-password";

/**
 * Owner login (the safety floor of the class app).
 *
 * The password is NEVER in the code: it comes from the Worker secret
 * OWNER_PASSWORD (on Cloudflare) or from the git-ignored file .dev.vars
 * (on your laptop). Everything under /api needs the owner to be signed in,
 * except the paths in PUBLIC_API below. A customer page you build later
 * gets its own routes under /api/public/ so customers never need the password.
 */

export type AuthEnv = { Bindings: { DB: D1Database; OWNER_PASSWORD?: string } };

const COOKIE = "salon_owner";
const DAYS = 7;
export const PUBLIC_API = ["/api/login", "/api/logout", "/api/session"];
export const PUBLIC_PREFIX = "/api/public/";

const encoder = new TextEncoder();

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function isOwner(c: Context<AuthEnv>): Promise<boolean> {
  const password = c.env.OWNER_PASSWORD;
  if (!passwordIsSet(password)) return false;
  const cookie = getCookie(c, COOKIE);
  if (!cookie) return false;
  const [expires, mac] = cookie.split(".");
  if (!expires || !mac || Number(expires) < Date.now()) return false;
  return sameText(mac, await sign(expires, password));
}

/** Middleware: stop every owner API call until the owner has signed in. */
export async function requireOwner(c: Context<AuthEnv>, next: Next) {
  const path = c.req.path;
  if (!path.startsWith("/api/") || PUBLIC_API.includes(path) || path.startsWith(PUBLIC_PREFIX)) return next();
  if (await isOwner(c)) return next();
  return c.json({ error: "Please sign in as the salon owner" }, 401);
}

export async function login(c: Context<AuthEnv>) {
  const password = c.env.OWNER_PASSWORD;
  if (!passwordIsSet(password)) {
    return c.json({ error: SET_PASSWORD_MESSAGE }, 503);
  }
  let typed = "";
  try {
    const body = await c.req.json<{ password?: unknown }>();
    typed = typeof body.password === "string" ? body.password : "";
  } catch { /* empty body */ }
  if (!sameText(await sign(typed, "compare"), await sign(password, "compare"))) {
    await new Promise((r) => setTimeout(r, 400));
    return c.json({ error: "Wrong password" }, 401);
  }
  const expires = String(Date.now() + DAYS * 24 * 60 * 60 * 1000);
  setCookie(c, COOKIE, `${expires}.${await sign(expires, password)}`, {
    httpOnly: true,
    sameSite: "Lax",
    secure: new URL(c.req.url).protocol === "https:",
    path: "/",
    maxAge: DAYS * 24 * 60 * 60,
  });
  return c.json({ ok: true }, 200);
}

export function logout(c: Context<AuthEnv>) {
  deleteCookie(c, COOKIE, { path: "/" });
  return c.json({ ok: true }, 200);
}

export async function session(c: Context<AuthEnv>) {
  return c.json({ owner: await isOwner(c), password_set: passwordIsSet(c.env.OWNER_PASSWORD) }, 200);
}
