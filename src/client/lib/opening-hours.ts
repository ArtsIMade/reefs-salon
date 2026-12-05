/**
 * Opening hours from src/salon.json as one short line for a phone screen.
 * Days next to each other with the same hours are joined.
 */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":");
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

export function openingHoursText(hours: Record<string, string>): string {
  const groups: { first: string; last: string; hours: string }[] = [];
  for (const [day, value] of Object.entries(hours)) {
    const short = day.slice(0, 3);
    const prev = groups[groups.length - 1];
    if (prev && prev.hours === value) prev.last = short;
    else groups.push({ first: short, last: short, hours: value });
  }
  return groups.map(({ first, last, hours }) => {
    const days = first === last ? first : `${first}–${last}`;
    if (hours === "closed") return `${days} closed`;
    const [opens, closes] = hours.split("-");
    return `${days} ${formatTime(opens)} to ${formatTime(closes)}`;
  }).join(" · ");
}
