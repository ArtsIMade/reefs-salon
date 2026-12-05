import { Hono } from "hono";
import { z } from "zod";
import salon from "../salon.json";
import type { AuthEnv } from "./auth.js";
import { toMinutes } from "./scheduling.js";

type Env = { Bindings: AuthEnv["Bindings"] & { SALON_TIME_ZONE?: string } };
type Service = { id: number; name: string; duration: number; price: number };

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((date) => {
  const parsed = new Date(date + "T12:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
});
const serviceIdsSchema = z.array(z.number().int().positive()).min(1).max(50)
  .refine((ids) => new Set(ids).size === ids.length);
const selectionSchema = z.object({ date: dateSchema, service_ids: serviceIdsSchema });
const bookingSchema = selectionSchema.extend({
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(32).regex(/^[+\d().\s-]+$/)
    .refine((phone) => phone.replace(/\D/g, "").length >= 7),
  request_id: z.string().uuid(),
});

function salonNow(timeZone = "UTC") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts();
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return { date: `${value("year")}-${value("month")}-${value("day")}`, minutes: Number(value("hour")) * 60 + Number(value("minute")) };
}

function wallTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

async function servicesFor(db: D1Database, ids: number[]) {
  const { results } = await db.prepare(
    "SELECT id, name, duration, price FROM services WHERE active = 1 AND duration > 0 AND id IN (SELECT value FROM json_each(?)) ORDER BY id",
  ).bind(JSON.stringify(ids)).all<Service>();
  return results;
}

function bookingTimes(date: string, services: Service[], timeZone?: string) {
  const now = salonNow(timeZone);
  if (date < now.date) return [];
  const day = new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  const hours = salon.opening_hours[day as keyof typeof salon.opening_hours];
  const [opens, closes] = hours?.split("-").map(toMinutes) ?? [];
  if (opens == null || closes == null) return [];

  const duration = services.reduce((sum, service) => sum + service.duration, 0);
  const times: { start: string; end: string }[] = [];
  for (let start = opens; start + duration <= closes; start += 15) {
    if (date === now.date && start <= now.minutes) continue;
    times.push({ start: wallTime(start), end: wallTime(start + duration) });
  }
  return times;
}

// Normalize stored wall times so older single-digit hours still block bookings.
const openStaff = `
  SELECT choices.start, choices.end, staff.id AS staff_id
  FROM (
    SELECT json_extract(value, '$.start') AS start, json_extract(value, '$.end') AS end
    FROM json_each(?)
  ) AS choices
  CROSS JOIN staff
  WHERE staff.active = 1 AND NOT EXISTS (
    SELECT 1
    FROM (
      SELECT staff_id, strftime('%H:%M', substr('0' || start_time, -5)) AS starts,
             strftime('%H:%M', substr('0' || end_time, -5)) AS ends
      FROM (
        SELECT staff_id, start_time, end_time FROM appointments WHERE scheduled_date = ? AND status != 'cancelled'
        UNION ALL
        SELECT staff_id, start_time, end_time FROM blocked_slots WHERE blocked_date = ?
      )
    ) AS busy
    WHERE busy.staff_id = staff.id AND starts < ends AND ends < '24:00'
      AND choices.start < ends AND starts < choices.end
  )
`;

export const publicBooking = new Hono<Env>();

publicBooking.get("/services", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, name, duration, price FROM services WHERE active = 1 AND duration > 0 ORDER BY name",
  ).all<Service>();
  return c.json({ services: results, today: salonNow(c.env.SALON_TIME_ZONE).date });
});

publicBooking.get("/times", async (c) => {
  const selection = selectionSchema.safeParse({
    date: c.req.query("date"),
    service_ids: c.req.queries("service_id")?.map(Number),
  });
  if (!selection.success) return c.json({ error: "Choose a date and at least one service." }, 400);
  const { date, service_ids } = selection.data;
  const services = await servicesFor(c.env.DB, service_ids);
  if (services.length !== service_ids.length) return c.json({ error: "A selected service is no longer available." }, 400);

  const times = bookingTimes(date, services, c.env.SALON_TIME_ZONE);
  if (!times.length) return c.json({ times: [] });
  const { results } = await c.env.DB.prepare(
    `SELECT DISTINCT start FROM (${openStaff}) ORDER BY start`,
  ).bind(JSON.stringify(times), date, date).all<{ start: string }>();
  return c.json({ times: results.map(({ start }) => start) });
});

publicBooking.post("/appointments", async (c) => {
  const booking = bookingSchema.safeParse(await c.req.json().catch(() => null));
  if (!booking.success) return c.json({ error: "Enter a name and phone number, and choose services, a date, and a time." }, 400);

  const db = c.env.DB;
  const { date, start_time, service_ids, name, phone, request_id } = booking.data;
  const identifier = `WEB-${request_id}`;
  const existing = db.prepare("SELECT 1 FROM appointments WHERE identifier = ?").bind(identifier);
  if (await existing.first()) return c.json({ booked: true });

  const services = await servicesFor(db, service_ids);
  if (services.length !== service_ids.length) return c.json({ error: "A selected service is no longer available." }, 400);
  const time = bookingTimes(date, services, c.env.SALON_TIME_ZONE).find(({ start }) => start === start_time);
  if (!time) return c.json({ error: "Choose a future time that fits within the salon's opening hours." }, 400);

  const slot = [JSON.stringify([time]), date, date];
  const serviceSnapshot = JSON.stringify(services);
  const price = services.reduce((sum, service) => sum + service.price, 0);
  // D1 runs the whole batch in a transaction. The first insert claims the slot
  // only if it and the selected services are still available at write time.
  const [client] = await db.batch([
    db.prepare(`
      INSERT INTO clients (name, phone, booking_reference)
      SELECT ?, ?, ?
      WHERE EXISTS (${openStaff})
        AND NOT EXISTS (SELECT 1 FROM appointments WHERE identifier = ?)
        AND NOT EXISTS (
          SELECT 1 FROM json_each(?) AS selected
          LEFT JOIN services ON services.id = json_extract(selected.value, '$.id') AND services.active = 1
          WHERE services.id IS NULL OR services.duration != json_extract(selected.value, '$.duration')
            OR services.price != json_extract(selected.value, '$.price')
        )
    `).bind(name, phone, identifier, ...slot, identifier, serviceSnapshot),
    db.prepare(`
      INSERT INTO appointments (identifier, client_id, staff_id, scheduled_date, start_time, end_time, total_price)
      SELECT ?, clients.id, staff_id, ?, start, end, ?
      FROM (${openStaff}) JOIN clients ON clients.booking_reference = ?
      ORDER BY staff_id LIMIT 1
    `).bind(identifier, date, price, ...slot, identifier),
    db.prepare(`
      INSERT INTO appointment_services (appointment_id, service_id, price, duration)
      SELECT appointments.id, json_extract(value, '$.id'), json_extract(value, '$.price'), json_extract(value, '$.duration')
      FROM json_each(?)
      JOIN appointments ON appointments.identifier = ?
      JOIN clients ON clients.id = appointments.client_id AND clients.booking_reference = appointments.identifier
    `).bind(serviceSnapshot, identifier),
    db.prepare("UPDATE clients SET booking_reference = NULL WHERE booking_reference = ?").bind(identifier),
  ]);
  if (client.meta.changes) return c.json({ booked: true }, 201);
  if (await existing.first()) return c.json({ booked: true });
  return c.json({ error: "That time or service is no longer available. Please try another time." }, 409);
});
