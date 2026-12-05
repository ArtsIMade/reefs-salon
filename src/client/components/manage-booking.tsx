import { useEffect, useState } from "preact/hooks";
import { Button } from "@/components/ui/button";
import { formatTime } from "../lib/opening-hours";
import { NailPolishSelect } from "./nail-polish-select";

type Appointment = {
  name: string;
  phone: string;
  scheduled_date: string;
  start_time: string;
  nail_polish_color: string | null;
  can_change_color: boolean;
};

export function ManageBooking() {
  const accessCode = window.location.hash.slice(1);
  const [booking, setBooking] = useState<Appointment>();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/public/appointment-access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_code: accessCode }),
      signal: controller.signal,
    }).then(async (response) => {
      if (controller.signal.aborted) return;
      if (response.status === 404) {
        setError("Booking link not found.");
        return;
      }
      if (!response.ok) throw new Error();
      const data = await response.json() as Appointment;
      if (!controller.signal.aborted) setBooking(data);
    }).catch(() => {
      if (!controller.signal.aborted) {
        setError("Could not load your booking. Refresh the page to try again.");
      }
    });
    return () => controller.abort();
  }, [accessCode]);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (sending || !booking?.can_change_color) return;
    const color = new FormData(event.currentTarget as HTMLFormElement).get("nail_polish_color");
    if (typeof color !== "string") return;
    setError("");
    setSaved(false);
    setSending(true);
    try {
      const response = await fetch("/api/public/appointment-access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_code: accessCode, nail_polish_color: color }),
      });
      if (response.ok) {
        setBooking({ ...booking, nail_polish_color: color });
        setSaved(true);
      } else if (response.status === 409) {
        setBooking({ ...booking, can_change_color: false });
      } else {
        setError("Could not save your polish color. Try again.");
      }
    } catch {
      setError("Could not save your polish color. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl flex-1 space-y-4 px-4 py-8">
      <h1 className="text-3xl font-bold tracking-tight">Your appointment</h1>
      {!booking && !error && <p role="status">Loading your booking…</p>}
      {booking && (
        <section className="space-y-4 rounded-xl border bg-card p-5">
          <p>{new Date(booking.scheduled_date + "T12:00:00Z").toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })} at {formatTime(booking.start_time)} salon time.</p>
          <dl className="grid grid-cols-2 gap-2">
            <div><dt className="font-medium">Name</dt><dd>{booking.name}</dd></div>
            <div><dt className="font-medium">Phone number</dt><dd>{booking.phone}</dd></div>
          </dl>
          {booking.can_change_color ? (
            <form onSubmit={save}>
              <fieldset disabled={sending} className="space-y-3">
                <NailPolishSelect initialColor={booking.nail_polish_color} />
                <p className="text-sm text-muted-foreground">You can change your color up to three hours before your appointment.</p>
                <Button type="submit" className="min-h-11">{sending ? "Saving…" : "Save color"}</Button>
              </fieldset>
            </form>
          ) : (
            <div className="space-y-1">
              {booking.nail_polish_color && <p>Nail polish color · {booking.nail_polish_color}</p>}
              <p role="status">Color changes are closed for this appointment.</p>
            </div>
          )}
          {saved && <p role="status">Your polish color was saved.</p>}
        </section>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </main>
  );
}
