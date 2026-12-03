/**
 * Opening hours from src/salon.json as one short line for a phone screen.
 * Days next to each other with the same hours are joined: "Tue–Sat 10:00-20:00 · Sun 10:00-16:00 · Mon closed".
 */
export function openingHoursText(hours: Record<string, string>): string {
  const groups: { first: string; last: string; hours: string }[] = [];
  for (const [day, value] of Object.entries(hours)) {
    const short = day.slice(0, 3);
    const prev = groups[groups.length - 1];
    if (prev && prev.hours === value) prev.last = short;
    else groups.push({ first: short, last: short, hours: value });
  }
  return groups.map((g) => `${g.first === g.last ? g.first : `${g.first}–${g.last}`} ${g.hours}`).join(" · ");
}
