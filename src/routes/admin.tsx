import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/gl/SiteHeader";
import { ChannelMark } from "@/components/gl/ChannelMark";
import { loadSeedClerks, mockAssignedCounts, type Clerk } from "@/lib/clerks";
import { cn } from "@/lib/utils";

// NOTE(auth): MOCK admin view. All mutations are in-memory only and reset
// on reload. Production would gate this route on a Supabase role claim
// (e.g. `app_metadata.role = 'admin'`) and persist changes through RLS.

const TITLE = "Admin, Purrmit";
const DESCRIPTION = "Manage clerks assigned to the Purrmit queue.";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [clerks, setClerks] = useState<Clerk[]>(() => loadSeedClerks());
  const [draft, setDraft] = useState("");

  const counts = useMemo(
    () => mockAssignedCounts(clerks.map((c) => c.id)),
    [clerks],
  );

  const addClerk = () => {
    const name = draft.trim();
    if (!name) return;
    setClerks((prev) => [
      ...prev,
      {
        id: `clerk-${Math.random().toString(36).slice(2, 8)}`,
        name,
        status: "active",
      },
    ]);
    setDraft("");
  };

  const removeClerk = (id: string) => {
    setClerks((prev) => prev.filter((c) => c.id !== id));
  };

  const toggleStatus = (id: string) => {
    setClerks((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: c.status === "active" ? "away" : "active" }
          : c,
      ),
    );
  };

  return (
    <div className="marble-surface marble-grain min-h-screen">
      <SiteHeader cta={false} />
      <main className="mx-auto max-w-[860px] px-6 py-10">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <Link to="/login" className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="h-3 w-3" /> Sign in
          </Link>
          <span className="opacity-40">/</span>
          <span>Admin</span>
          <span className="ml-auto rounded-full border border-foreground/15 bg-background/60 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em]">
            Demo mode
          </span>
        </div>

        <header className="mt-5">
          <h1 className="font-serif text-3xl tracking-tight text-foreground">
            Clerks
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the team that works the admissions queue. Changes here
            stay in memory for this session only.
          </p>
        </header>

        <section className="mt-6 marble-card rounded-2xl border border-border/70 p-5 shadow-sm">
          <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Add a clerk
          </label>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addClerk();
              }}
              placeholder="Full name"
              className="h-10 flex-1 rounded-md border border-input bg-background/70 px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
            <button
              onClick={addClerk}
              disabled={!draft.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-md bg-foreground px-3 text-sm font-medium text-background transition-colors hover:bg-foreground/90 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </section>

        <section className="mt-6 marble-card rounded-2xl border border-border/70 shadow-sm">
          <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 border-b border-border/60 px-5 py-3 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            <span>Name</span>
            <span>Assigned</span>
            <span>Status</span>
            <span className="sr-only">Actions</span>
          </div>
          {clerks.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">
              No clerks yet. Add one above to get started.
            </p>
          ) : (
            <ul>
              {clerks.map((c) => (
                <li
                  key={c.id}
                  className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 border-b border-border/40 px-5 py-3 last:border-b-0 animate-fade-soft"
                >
                  <div>
                    <div className="text-sm font-medium text-foreground">{c.name}</div>
                    <div className="text-[11px] text-muted-foreground">{c.id}</div>
                  </div>
                  <div className="text-sm tabular-nums text-foreground">
                    {counts[c.id] ?? 0}
                    <span className="ml-1 text-[11px] text-muted-foreground">cases</span>
                  </div>
                  <button
                    onClick={() => toggleStatus(c.id)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                      c.status === "active"
                        ? "border-calm/40 bg-calm/10 text-calm hover:bg-calm/15"
                        : "border-foreground/15 bg-foreground/[0.04] text-muted-foreground hover:bg-foreground/[0.08]",
                    )}
                  >
                    {c.status}
                  </button>
                  <button
                    onClick={() => removeClerk(c.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
                    aria-label={`Remove ${c.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Patient messaging channels enabled for this hospital. Cosmetic
            for now; production would persist this per-hospital config. */}
        <section
          aria-labelledby="channels-heading"
          className="mt-10 marble-card rounded-2xl border border-border/70 p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2
                id="channels-heading"
                className="font-serif text-lg text-foreground"
              >
                Patient messaging channels
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Channels Tabby can use when escalating to patients. Tailored
                per hospital.
              </p>
            </div>
            <span className="rounded-full border border-foreground/15 bg-background/60 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Cosmetic
            </span>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(["WhatsApp", "Telegram"] as const).map((ch) => (
              <li
                key={ch}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/60 px-4 py-3"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-foreground/[0.02]">
                  <ChannelMark channel={ch} tone="brand" className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">{ch}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Patients with {ch} on file will be messaged here.
                  </p>
                </div>
                <span className="rounded-full border border-calm/40 bg-calm/10 px-2.5 py-0.5 text-[11px] font-medium text-calm">
                  Enabled
                </span>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-6 text-[11px] leading-relaxed text-muted-foreground">
          Authentication and clerk management are mocked for this preview.
          Production would persist clerks to the backend and gate this view
          behind an admin role using Supabase Auth + row-level security.
        </p>
      </main>
    </div>
  );
}
