// The owner password rule, shared by the server (auth.ts) and the sign-in page.

/** The shortest owner password the app accepts. */
export const MIN_PASSWORD_LENGTH = 10;

/**
 * Example values that are printed in public files (.dev.vars.example, docs). The Deploy page fills the
 * password field from .dev.vars.example, so a learner who keeps it would have a password anyone can read.
 * The app refuses them (compared without case and spaces).
 */
export const EXAMPLE_PASSWORDS = [
  "TYPE-YOUR-OWN-PASSWORD", "change-me-please", "change-me", "changeme", "password", "password123",
  "your-password", "owner-password", "qwerty12345",
];

/** The message the sign-in page shows while the password is missing, too short or an example. */
export const SET_PASSWORD_MESSAGE =
  "Set your own owner password in Cloudflare (Settings › Variables and secrets), then try again.";

const normal = (text: string) => text.trim().toLowerCase();

export function passwordIsSet(password: string | undefined): password is string {
  if (typeof password !== "string" || password.trim().length < MIN_PASSWORD_LENGTH) return false;
  return !EXAMPLE_PASSWORDS.some((example) => normal(example) === normal(password));
}
