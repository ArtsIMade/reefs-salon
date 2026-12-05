import assert from "node:assert/strict";
import test from "node:test";
import { startApp } from "./test-helpers.ts";

const monday = "2099-01-05";
const bookingPath = "/api/public/appointments";
const timesPath = `/api/public/times?date=${monday}&service_id=7&service_id=8`;

function booking() {
  return {
    date: monday, start_time: "10:00", service_ids: [7, 8],
    name: "Test Booking", phone: "555-0109", request_id: crypto.randomUUID(),
  };
}

test("a customer can book two services and the test booking appears in the owner's calendar", async (t) => {
  const { guest, owner } = await startApp(t);
  const menu = await guest("GET", "/api/public/services");
  assert.equal(menu.status, 200);
  assert.equal(menu.body.services.length, 4);
  assert.deepEqual(Object.keys(menu.body.services[0]).sort(), ["duration", "id", "name", "price"]);

  const slots = await guest("GET", timesPath);
  assert.equal(slots.status, 200);
  assert.equal(slots.body.times.at(0), "10:00");
  assert.equal(slots.body.times.at(-1), "14:30");

  const details = booking();
  assert.deepEqual(await guest("POST", bookingPath, details), { status: 201, body: { booked: true } });
  assert.deepEqual(await guest("POST", bookingPath, details), { status: 200, body: { booked: true } });

  const calendarPath = `/api/calendar?start=${monday}&end=${monday}`;
  assert.equal((await guest("GET", calendarPath)).status, 401);
  const calendar = await owner("GET", calendarPath);
  assert.equal(calendar.status, 200);
  assert.equal(calendar.body.appointments.length, 1);
  const [appointment] = calendar.body.appointments;
  assert.equal(appointment.client_name, details.name);
  assert.equal(appointment.client_phone, details.phone);
  assert.equal(appointment.start_time, "10:00");
  assert.equal(appointment.end_time, "11:30");
  assert.equal(appointment.total_price, 170);
  assert.deepEqual(appointment.appointment_services.map((service: { service_id: number }) => service.service_id).sort(), [7, 8]);
});

test("public booking rejects unavailable selections and concurrent attempts for the same last slot", async (t) => {
  const { guest, db } = await startApp(t);
  db.exec("UPDATE staff SET active = 0 WHERE id != 1");
  db.prepare("INSERT INTO blocked_slots (staff_id, blocked_date, start_time, end_time) VALUES (1, ?, '9:00', '10:00')").run(monday);
  assert.equal((await guest("GET", timesPath)).body.times[0], "10:00");
  assert.equal((await guest("POST", bookingPath, { ...booking(), date: "2099-01-06" })).status, 400);
  assert.equal((await guest("POST", bookingPath, { ...booking(), date: "2099-02-29" })).status, 400);
  assert.equal((await guest("POST", bookingPath, { ...booking(), start_time: "14:45" })).status, 400);
  assert.equal((await guest("POST", bookingPath, { ...booking(), service_ids: [1] })).status, 400);

  const results = await Promise.all([
    guest("POST", bookingPath, booking()),
    guest("POST", bookingPath, booking()),
  ]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
  assert.equal(db.prepare("SELECT count(*) AS count FROM clients WHERE name = 'Test Booking'").get()?.count, 1);
  assert.equal((await guest("GET", timesPath)).body.times[0], "11:30");

  db.prepare("UPDATE appointments SET status = 'cancelled' WHERE scheduled_date = ?").run(monday);
  assert.equal((await guest("GET", timesPath)).body.times[0], "10:00");
  db.prepare("UPDATE blocked_slots SET end_time = '11:00' WHERE blocked_date = ?").run(monday);
  assert.equal((await guest("GET", timesPath)).body.times[0], "11:00");
});

const accessPath = "/api/public/appointment-access";

test("booking stores the selected polish color and rejects colors outside the dropdown", async (t) => {
  const { guest, owner } = await startApp(t);
  const details = { ...booking(), nail_polish_color: "Pink", access_code: crypto.randomUUID() };
  assert.equal((await guest("POST", bookingPath, { ...details, nail_polish_color: "made up" })).status, 400);
  assert.equal((await guest("POST", bookingPath, details)).status, 201);
  assert.equal((await guest("POST", bookingPath, details)).status, 200);
  const calendar = await owner("GET", `/api/calendar?start=${monday}&end=${monday}`);
  const [appointment] = calendar.body.appointments;
  assert.equal(appointment.nail_polish_color, "Pink");
  const detail = await owner("GET", `/api/appointments/${appointment.id}`);
  assert.equal(detail.body.appointment.nail_polish_color, "Pink");
});

test("only the private booking link and owner sign-in reveal customer contact details", async (t) => {
  const { guest, owner } = await startApp(t);
  const details = { ...booking(), nail_polish_color: "Pink", access_code: crypto.randomUUID() };
  const other = { ...booking(), start_time: "12:00", name: "Other Test Customer", phone: "555-0110", access_code: crypto.randomUUID() };
  assert.deepEqual(await guest("POST", bookingPath, details), { status: 201, body: { booked: true } });
  assert.equal((await guest("POST", bookingPath, other)).status, 201);

  const calendarPath = `/api/calendar?start=${monday}&end=${monday}`;
  assert.equal((await guest("GET", calendarPath)).status, 401);
  assert.equal((await guest("GET", "/api/clients")).status, 401);
  const calendar = await owner("GET", calendarPath);
  assert.equal(calendar.body.appointments[0].client_name, details.name);
  assert.equal(calendar.body.appointments[0].client_phone, details.phone);
  assert.equal((await guest("GET", `/api/appointments/${calendar.body.appointments[0].id}`)).status, 401);
  assert.equal((await guest("GET", accessPath)).status, 404);

  for (const access_code of [undefined, details.request_id, crypto.randomUUID()]) {
    assert.equal((await guest("POST", accessPath, { access_code })).status, 404);
  }
  assert.equal((await guest("PATCH", accessPath, { access_code: details.request_id, nail_polish_color: "Blue" })).status, 404);
  const ownBooking = await guest("POST", accessPath, { access_code: details.access_code });
  assert.deepEqual(ownBooking, { status: 200, body: {
    name: details.name, phone: details.phone, scheduled_date: monday, start_time: "10:00",
    nail_polish_color: "Pink", can_change_color: true,
  } });
  const otherBooking = await guest("POST", accessPath, { access_code: other.access_code });
  assert.equal(otherBooking.body.name, other.name);
  assert.equal(otherBooking.body.phone, other.phone);
});

test("the salon-time deadline allows edits exactly three hours before and rejects later edits", async (t) => {
  const { guest, db } = await startApp(t, { SALON_TIME_ZONE: "America/Los_Angeles" });
  t.mock.timers.enable({ apis: ["Date"], now: new Date(`${monday}T14:59:59Z`) });
  const details = { ...booking(), nail_polish_color: "Pink", access_code: crypto.randomUUID() };
  assert.equal((await guest("POST", bookingPath, details)).status, 201);
  const access = { access_code: details.access_code };
  assert.equal((await guest("PATCH", accessPath, { ...access, nail_polish_color: "Red" })).status, 200);
  t.mock.timers.tick(1000);
  assert.equal((await guest("PATCH", accessPath, { ...access, nail_polish_color: "Blue" })).status, 200);
  t.mock.timers.tick(1);
  assert.equal((await guest("PATCH", accessPath, { ...access, nail_polish_color: "Black" })).status, 409);
  const afterDeadline = await guest("POST", accessPath, access);
  assert.equal(afterDeadline.body.nail_polish_color, "Blue");
  assert.equal(afterDeadline.body.can_change_color, false);

  db.prepare("UPDATE appointments SET start_time = '11:00' WHERE identifier = ?").run("WEB-" + details.request_id);
  assert.equal((await guest("PATCH", accessPath, { ...access, nail_polish_color: "White" })).status, 200);
  db.prepare("UPDATE appointments SET status = 'cancelled' WHERE identifier = ?").run("WEB-" + details.request_id);
  assert.equal((await guest("PATCH", accessPath, { ...access, nail_polish_color: "Black" })).status, 409);
});
