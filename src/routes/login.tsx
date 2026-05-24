import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { SiteHeader } from "@/components/gl/SiteHeader";
import { CatMark } from "@/components/gl/CatMark";

// NOTE(auth): MOCK login. No credentials are checked, no session is created.
// Production would use Supabase Auth with Google sign-in + RLS scoping cases
// to `auth.uid()`. The role buttons below are purely cosmetic routing.

const TITLE = "Sign in, Purrmit";
const DESCRIPTION = "Demo sign-in for Purrmit. Choose a role to enter the app.";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");

  const enter = (to: "/demo" | "/admin") => {
    // Mock: no auth, no persistence. Just navigate.
    navigate({ to });
  };

  return (
    <div className="marble-surface marble-grain min-h-screen">
      <SiteHeader cta={false} />
      <main className="mx-auto flex max-w-[480px] flex-col items-center px-6 py-16">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-background/60 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          Demo mode
        </div>
        <CatMark className="h-10 w-10 text-foreground" />
        <h1 className="mt-4 text-center font-serif text-3xl tracking-tight text-foreground">
          Sign in to Purrmit
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          No password needed. Authentication is mocked for this preview, in
          production Purrmit uses single sign-on with your hospital identity.
        </p>

        <div className="mt-8 w-full marble-card rounded-2xl border border-border/70 p-6 shadow-sm">
          <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Your name (optional)
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Siti"
            className="mt-2 h-10 w-full rounded-md border border-input bg-background/70 px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />

          <div className="mt-6 grid gap-3">
            <button
              onClick={() => enter("/demo")}
              className="group inline-flex h-11 items-center justify-between rounded-md bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
            >
              <span>Continue as clerk</span>
              <span className="text-xs text-background/70">Queue view →</span>
            </button>
            <button
              onClick={() => enter("/admin")}
              className="group inline-flex h-11 items-center justify-between rounded-md border border-foreground/20 bg-background/40 px-4 text-sm font-medium text-foreground transition-colors hover:bg-foreground/[0.05]"
            >
              <span>Continue as admin</span>
              <span className="text-xs text-muted-foreground">Manage clerks →</span>
            </button>
          </div>

          <p className="mt-5 text-[11px] leading-relaxed text-muted-foreground">
            Mocked sign-in for demo purposes. Production would use Supabase
            Auth with Google sign-in and row-level security so each clerk
            only sees their own assigned cases.
          </p>
        </div>

        <Link
          to="/"
          className="mt-6 text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          ← Back to home
        </Link>
      </main>
    </div>
  );
}
