import { useState } from "preact/hooks";
import { Scissors } from "lucide-preact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import salon from "../../salon.json";
import { SET_PASSWORD_MESSAGE } from "../../shared/owner-password";

/** The owner's sign-in page. The password lives in the OWNER_PASSWORD secret, never in the code. */
export function OwnerLogin({ passwordSet, onSignedIn }: { passwordSet: boolean; onSignedIn: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: Event) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (r.ok) return onSignedIn();
    const body = (await r.json().catch(() => ({}))) as { error?: string };
    setError(body.error || "Could not sign in");
  };

  return (
    <main className="flex flex-1 items-center justify-center bg-background p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Scissors className="h-4 w-4" />
          </div>
          <h1 className="text-lg font-semibold">{salon.name}</h1>
        </div>
        <p className="text-sm text-muted-foreground">Owner sign-in</p>
        {!passwordSet && (
          <p role="alert" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            {SET_PASSWORD_MESSAGE}
          </p>
        )}
        <div className="space-y-2">
          <Label htmlFor="owner-password">Password</Label>
          <Input id="owner-password" type="password" disabled={!passwordSet} autoComplete="current-password" className="min-h-11"
            value={password} onInput={(e) => setPassword((e.target as HTMLInputElement).value)} />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="min-h-11 w-full" disabled={busy || !password || !passwordSet}>
          {busy ? "Signing in..." : "Sign in"}
        </Button>
        <a href="/book" className="flex min-h-11 items-center justify-center text-sm font-medium text-primary underline underline-offset-4">
          Book an appointment
        </a>
      </form>
    </main>
  );
}
