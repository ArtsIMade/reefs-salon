import salon from "../../salon.json";
import { openingHoursText } from "../lib/opening-hours";

/**
 * The salon's about sentence and opening hours, small, at the bottom of every page customers see
 * (the sign-in page, a booking page…). Mounted once in main.tsx, so new pages get it too.
 * Read ONLY from src/salon.json: no database call, no sign-in, so it also shows on a preview link.
 * Hidden on the owner's pages (they show the same facts on the dashboard).
 */
export function SalonInfo() {
  return (
    <footer id="salon-info" className="border-t bg-background px-4 py-3 text-center text-sm text-muted-foreground">
      <p className="mx-auto max-w-md">{salon.about}</p>
      <p className="mx-auto mt-1 max-w-md">Open: {openingHoursText(salon.opening_hours)}</p>
    </footer>
  );
}
