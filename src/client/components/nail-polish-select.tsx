import { useState } from "preact/hooks";
import { nailPolishColors } from "../../shared/nail-polish";

export function NailPolishSelect({ initialColor }: { initialColor?: string | null }) {
  const [color, setColor] = useState(initialColor ?? "");
  return (
    <label className="block space-y-1">
      <span className="font-medium">Nail polish color</span>
      <select name="nail_polish_color" required value={color}
        onChange={(event) => setColor(event.currentTarget.value)}
        className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring">
        <option value="">Choose a polish color</option>
        {nailPolishColors.map((color) => <option key={color}>{color}</option>)}
      </select>
    </label>
  );
}
