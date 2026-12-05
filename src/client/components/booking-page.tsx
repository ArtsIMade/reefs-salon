import { useEffect, useRef, useState } from "preact/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import salon from "../../salon.json";
import { NailPolishSelect } from "./nail-polish-select";
import { formatTime } from "../lib/opening-hours";

type Service = { id: number; name: string; duration: number; price: number };

export function BookingPage() {
  const [services, setServices] = useState<Service[]>();
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  const [serviceIds, setServiceIds] = useState<number[]>([]);
  const [times, setTimes] = useState<string[]>();
  const [startTime, setStartTime] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [bookingLink, setBookingLink] = useState("");
  const [refresh, setRefresh] = useState(0);
  const request = useRef<{ details: string; id: string; accessCode: string }>();

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/public/services", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error();
      const data = await response.json() as { services: Service[]; today: string };
      setServices(data.services);
      setToday(data.today);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Could not load services. Refresh the page to try again.");
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!date || !serviceIds.length) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ date });
    serviceIds.forEach((id) => query.append("service_id", String(id)));
    fetch(`/api/public/times?${query}`, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error();
      const data = await response.json() as { times: string[] };
      if (!controller.signal.aborted) setTimes(data.times);
    }).catch(() => {
      if (!controller.signal.aborted) {
        setTimes([]);
        setError("Could not load times. Choose a different date or try again.");
      }
    });
    return () => controller.abort();
  }, [date, serviceIds, refresh]);

  function clearTimes() {
    setStartTime("");
    setTimes(undefined);
    setError("");
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (sending || !times?.includes(startTime)) return;
    const form = new FormData(event.currentTarget as HTMLFormElement);
    const payload = {
      date, start_time: startTime, service_ids: serviceIds,
      name: form.get("name"), phone: form.get("phone"), nail_polish_color: form.get("nail_polish_color"),
    };
    const details = JSON.stringify(payload);
    if (request.current?.details !== details) {
      request.current = { details, id: crypto.randomUUID(), accessCode: crypto.randomUUID() };
    }
    const { id, accessCode } = request.current;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/public/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, request_id: id, access_code: accessCode }),
      });
      if (response.ok) {
        setBookingLink(`/book/manage#${accessCode}`);
      } else {
        const data = await response.json().catch(() => ({})) as { error?: string };
        if (response.status === 409) {
          clearTimes();
          setRefresh((value) => value + 1);
        }
        setError(data.error || "Could not save your booking. Please try again.");
      }
    } catch {
      setError("Could not confirm your booking. Try again with the same details.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-3 pb-8 sm:pt-8">
      <header className="mb-3 sm:mb-6">
        <p className="booking-brand font-semibold">{salon.name}</p>
        <h1 className="text-3xl font-bold tracking-tight">Book an appointment</h1>
      </header>
      {!bookingLink && (
        <section aria-labelledby="booking-notice" className="mb-5 rounded-xl bg-[#ffee8c] px-4 py-3 text-neutral-900">
          <h2 id="booking-notice" className="font-bold">NOTICE!</h2>
          <p>Get a FREE basic nail polish when book an appointment!</p>
        </section>
      )}
      {bookingLink ? (
        <section className="rounded-xl border bg-card p-5" role="status">
          <h2 className="text-lg font-semibold">Your appointment is booked</h2>
          <p className="mt-2">{new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })} at {formatTime(startTime)} salon time.</p>
          <p className="mt-3">Save your private booking link to view your details or change your polish color. Keep it to yourself.</p>
          <a className="mt-2 inline-block font-medium underline" href={bookingLink}>Manage your appointment</a>
          <p className="mt-1 text-muted-foreground">{services?.filter(({ id }) => serviceIds.includes(id)).map(({ name }) => name).join(", ")}</p>
        </section>
      ) : (
        <form className="space-y-5" onSubmit={submit}>
          {!services && !error && <p role="status">Loading services…</p>}
          {services?.length === 0 && <p>No services are available to book right now.</p>}
          {!!services?.length && (
            <fieldset disabled={sending} className="space-y-5">
              <fieldset className="space-y-2">
                <legend className="mb-2 font-semibold">Choose one or more services</legend>
                {services.map((service) => (
                  <label key={service.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border bg-card p-3">
                    <input type="checkbox" className="size-4 accent-primary" checked={serviceIds.includes(service.id)} onChange={(event) => {
                      clearTimes();
                      setServiceIds(event.currentTarget.checked ? [...serviceIds, service.id] : serviceIds.filter((id) => id !== service.id));
                    }} />
                    <span>
                      <span className="block font-medium">{service.name}</span>
                      <span className="block text-sm text-muted-foreground">
                        {service.duration} min · ${service.price.toFixed(2)}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-medium">Appointment date</span>
                  <Input type="date" className="min-h-11" min={today} value={date} required onInput={(event) => {
                    clearTimes();
                    setDate(event.currentTarget.value);
                  }} />
                </label>
                <label className="space-y-1">
                  <span className="font-medium">Time at the salon</span>
                  <select className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring" value={startTime} required disabled={!times?.length} onChange={(event) => setStartTime(event.currentTarget.value)}>
                    <option value="">Choose a time</option>
                    {times?.map((time) => <option key={time} value={time}>{formatTime(time)}</option>)}
                  </select>
                </label>
              </div>
              {date && serviceIds.length > 0 && !error && (
                times === undefined ? <p role="status">Checking available times…</p> :
                  times.length === 0 && <p role="status">No times are available. Try another date or service selection.</p>
              )}
              <NailPolishSelect />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-medium">Name</span>
                  <Input name="name" autoComplete="name" className="min-h-11" maxLength={100} required />
                </label>
                <label className="space-y-1">
                  <span className="font-medium">Phone number</span>
                  <Input name="phone" type="tel" autoComplete="tel" className="min-h-11" minLength={7} maxLength={32} required />
                </label>
              </div>
              <Button type="submit" className="min-h-11 w-full" disabled={sending || !startTime}>
                {sending ? "Booking…" : "Book appointment"}
              </Button>
            </fieldset>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
      )}
    </main>
  );
}
