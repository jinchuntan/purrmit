import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, X, ChevronDown, Search, Upload, Send } from "lucide-react";
import { SiteHeader } from "@/components/gl/SiteHeader";
import { CatMark, PawMark } from "@/components/gl/CatMark";
import { AnimatedNumber } from "@/components/gl/AnimatedNumber";
import { CompletenessRing } from "@/components/gl/CompletenessRing";
import { ChannelMark } from "@/components/gl/ChannelMark";
import { GuaranteeLetterPreview } from "@/components/gl/GuaranteeLetterPreview";
import {
  RULEBOOK,
  STATUS_ORDER,
  formatWait,
  loadSeedCases,
  type AgentLogEntry,
  type Case,
  type CaseStatus,
} from "@/lib/gl-data";
import { extractFileText } from "@/lib/file-parse";
import { extractFieldsAI, resolveQueryAI } from "@/lib/ai.functions";
import { sendViaOpenClaw } from "@/lib/openclaw";
import { cn } from "@/lib/utils";

const TITLE = "Live demo, Purrmit";
const DESCRIPTION =
  "Tabby works the admissions queue. Click a row to expand it, upload a document to fill missing fields, or escalate a missing document to Tabby.";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "/demo" },
    ],
    links: [{ rel: "canonical", href: "/demo" }],
  }),
  component: DemoPage,
});

type SortKey = "longest" | "recent" | "name";
type DateKey = "today" | "week" | "range";

// NOTE(auth): when Google sign-in lands, filter cases to the logged-in clerk
// using `assignedClerk === session.user.id`. The field already exists on Case.

function DemoPage() {
  const [cases, setCases] = useState<Case[]>(() => loadSeedCases());
  // Single in-memory store; the JSON file is just the seed. No persistence.
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("longest");
  const [dateKey, setDateKey] = useState<DateKey>("today");
  const [rangeStart, setRangeStart] = useState<string>("");
  const [rangeEnd, setRangeEnd] = useState<string>("");
  const [celebrate, setCelebrate] = useState<string | null>(null);
  // Per-case in-flight guards so double-clicks can't stack flows or animations.
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());
  // Per-case upload status: "reading" | "extracting" | null.
  const [uploadState, setUploadState] = useState<Record<string, "reading" | "extracting" | null>>({});
  // Guided-demo hint. Dismissed for the rest of the session once the viewer
  // either clicks it or opens any case. No persistence by design.
  const [hintDismissed, setHintDismissed] = useState(false);

  const extractFn = useServerFn(extractFieldsAI);
  const resolveFn = useServerFn(resolveQueryAI);

  const markBusy = useCallback((id: string, on: boolean) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  // Tick every 30s so wait labels stay live without thrash.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  // Date filter window in ms.
  const dateWindow = useMemo(() => {
    const now = new Date();
    if (dateKey === "today") {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      return { start: start.getTime(), end: now.getTime() + 86_400_000 };
    }
    if (dateKey === "week") {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      return { start: start.getTime(), end: now.getTime() + 86_400_000 };
    }
    const s = rangeStart ? new Date(rangeStart).getTime() : 0;
    const e = rangeEnd ? new Date(rangeEnd).getTime() + 86_400_000 : Date.now() + 86_400_000;
    return { start: s, end: e };
  }, [dateKey, rangeStart, rangeEnd]);

  const dateFiltered = useMemo(
    () => cases.filter((c) => c.createdAt >= dateWindow.start && c.createdAt <= dateWindow.end),
    [cases, dateWindow],
  );

  // Search + sort. Flagged cases pin to the top regardless of sort.
  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? dateFiltered.filter(
          (c) =>
            c.patient.toLowerCase().includes(q) ||
            c.caseRef.toLowerCase().includes(q),
        )
      : dateFiltered;
    return [...filtered].sort((a, b) => {
      const so = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
      if (so !== 0) return so;
      if (sort === "longest") return a.createdAt - b.createdAt;
      if (sort === "recent") return b.createdAt - a.createdAt;
      return a.patient.localeCompare(b.patient);
    });
  }, [dateFiltered, query, sort]);

  // Metrics derive from the date-filtered set.
  // Each cleared case saves roughly the gap between the typical 6h wait and
  // Tabby's 2min resolution, so ~6h per case. Rounded to whole hours.
  const HOURS_SAVED_PER_CASE = 6;
  const metrics = useMemo(() => {
    const now = Date.now();
    const cleared = dateFiltered.filter((c) => c.status === "approved");
    const active = dateFiltered.length - cleared.length;
    const activeWaits = dateFiltered
      .filter((c) => c.status !== "approved")
      .map((c) => now - c.createdAt);
    const avgMs =
      activeWaits.length === 0 ? 0 : activeWaits.reduce((a, b) => a + b, 0) / activeWaits.length;
    return {
      active,
      cleared: cleared.length,
      hoursSaved: cleared.length * HOURS_SAVED_PER_CASE,
      avgWait: formatWait(avgMs),
    };
  }, [dateFiltered]);


  const toggle = useCallback((id: string) => {
    setOpenId((cur) => (cur === id ? null : id));
  }, []);

  // Append a log entry. In-memory only; resets on page reload.
  const appendLog = useCallback(
    (id: string, entry: Omit<AgentLogEntry, "id" | "at">) => {
      const newEntry: AgentLogEntry = {
        id: `${id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        at: Date.now(),
        ...entry,
      };
      setCases((prev) =>
        prev.map((c) => (c.id === id ? { ...c, agentLog: [...c.agentLog, newEntry] } : c)),
      );
    },
    [],
  );

  const runResolution = useCallback(
    async (id: string) => {
      const target = cases.find((c) => c.id === id);
      if (!target) return;
      if (busyIds.has(id) || target.status === "resolving" || target.status === "approved") return;
      markBusy(id, true);

      const FALLBACK_DRAFT =
        "Clarification: the 2024 record reflects a controlled hypertension entry unrelated to the current admission. No surgical contraindication. Please proceed with approval.";
      const FALLBACK_REASON =
        "Prior condition is unrelated to current admission and clinically stable.";

      try {
        setCases((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: "resolving" } : c)),
        );

        appendLog(id, {
          text: "Paws up. Tabby is reading the insurer's query.",
          kind: "info",
        });
        await new Promise((r) => setTimeout(r, 600));

        appendLog(id, {
          text: "Sniffing through the 2024 record in the EMR archive. (simulated)",
          kind: "info",
        });
        await new Promise((r) => setTimeout(r, 700));

        let draft = FALLBACK_DRAFT;
        let reasoning = FALLBACK_REASON;
        try {
          const result = await resolveFn({
            data: {
              insurer: target.insurer,
              query: target.query ?? "Clarification requested by insurer.",
              patient: target.patient,
              diagnosis: target.diagnosis,
            },
          });
          if (result?.draft) draft = result.draft;
          if (result?.reasoning) reasoning = result.reasoning;
        } catch {
          appendLog(id, {
            text: "Reasoning model was slow to respond, Tabby is using the on-file clarification template.",
            kind: "info",
          });
        }

        appendLog(id, { text: reasoning, kind: "match" });
        await new Promise((r) => setTimeout(r, 500));
        appendLog(id, {
          text: "Good as caught. Tabby drafted the clarification.",
          kind: "info",
        });
        await new Promise((r) => setTimeout(r, 250));
        appendLog(id, { text: `Drafted clarification: "${draft}"`, kind: "info" });
        await new Promise((r) => setTimeout(r, 500));

        appendLog(id, {
          text: `Sending it through to ${target.insurer} via ${target.tpa}. (simulated transmission)`,
          kind: "info",
        });
        await new Promise((r) => setTimeout(r, 700));
        appendLog(id, {
          text: "Insurer accepted the clarification. Cleared, on to the next one.",
          kind: "resolve",
        });


        setCases((prev) =>
          prev.map((c) =>
            c.id === id ? { ...c, status: "approved", resolvedAt: Date.now() } : c,
          ),
        );

        setCelebrate(id);
        setTimeout(() => setCelebrate(null), 1700);
      } finally {
        markBusy(id, false);
      }
    },
    [cases, appendLog, resolveFn, busyIds, markBusy],
  );

  const onRowOpen = useCallback(
    (c: Case) => {
      setHintDismissed(true);
      toggle(c.id);
      if (c.status === "flagged" && c.agentLog.length === 0 && !busyIds.has(c.id)) {
        void runResolution(c.id);
      }
    },
    [toggle, runResolution, busyIds],
  );

  // First flagged case in the visible queue; used to anchor the guided hint.
  const flaggedHero = useMemo(
    () => sorted.find((c) => c.status === "flagged") ?? null,
    [sorted],
  );

  const startGuidedDemo = useCallback(() => {
    if (!flaggedHero) return;
    setHintDismissed(true);
    setOpenId(flaggedHero.id);
    if (flaggedHero.agentLog.length === 0 && !busyIds.has(flaggedHero.id)) {
      void runResolution(flaggedHero.id);
    }
  }, [flaggedHero, busyIds, runResolution]);


  /**
   * Clerk-initiated escalation flow. Reliable, all in-memory.
   * 1. Tabby searches hospital records for the missing field.
   * 2. If found → fill the field, animate the green tick, maybe clear the case.
   * 3. If not found → set status to awaiting_patient, fire the OpenClaw stub,
   *    then simulate the patient reply on a short delay (scripted happy path).
   */
  const escalate = useCallback(
    async (id: string) => {
      const target = cases.find((c) => c.id === id);
      if (!target) return;
      if (busyIds.has(id)) return;
      const rule = RULEBOOK[target.insurer];
      const missing = rule.needs.filter((n) => !target.present.includes(n));
      if (missing.length === 0) return;
      const field = missing[0];

      markBusy(id, true);
      try {
        appendLog(id, {
          text: `Clerk escalated. Tabby is sniffing through the records for "${field}".`,
          kind: "info",
        });
        await new Promise((r) => setTimeout(r, 1300));

        const inRecords = target.recordsHave.includes(field);

        if (inRecords) {
          appendLog(id, {
            text: `Got it. "${field}" was tucked into the file. Tabby is slotting it in now.`,
            kind: "match",
          });
          const nextPresent = [...target.present, field];
          setCases((prev) =>
            prev.map((c) => (c.id === id ? { ...c, present: nextPresent } : c)),
          );
          if (nextPresent.length === rule.needs.length) {
            await new Promise((r) => setTimeout(r, 500));
            setCases((prev) =>
              prev.map((c) =>
                c.id === id
                  ? { ...c, status: "approved", resolvedAt: Date.now() }
                  : c,
              ),
            );
            appendLog(id, {
              text: "All required fields satisfied. Case cleared.",
              kind: "resolve",
            });
            setCelebrate(id);
            setTimeout(() => setCelebrate(null), 1700);
          }
          return;
        }

        // Not in records → escalate to patient on their preferred channel
        // (WhatsApp or Telegram) via OpenClaw.
        const channel = target.preferredChannel;
        const firstName = target.patient.split(/\s+/)[0] ?? "there";
        appendLog(id, {
          text: `Records don't have it. Messaging ${firstName} via ${channel} now.`,
          kind: "miss",
        });
        setCases((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: "awaiting_patient" } : c)),
        );

        // OpenClaw is now live on our end. Fire the real send in parallel as a
        // non-blocking call. The on-screen flow below (scripted patient reply,
        // status transitions, celebrate) must never depend on its outcome.
        void sendViaOpenClaw(
          target.patientPhone,
          `Hi ${firstName}, this is hospital admissions. Could you please send a clear photo of your ${field.toLowerCase()}? It's the last item we need to clear your insurance approval. Thank you.`,
          channel,
        ).catch(() => {
          /* swallow: the visible flow is self-contained on purpose */
        });

        // Scripted patient reply on a short delay.
        await new Promise((r) => setTimeout(r, 3400));
        appendLog(id, {
          text: `${firstName} replied on ${channel}. Tabby is filing the ${field.toLowerCase()} now.`,
          kind: "match",
        });
        const nextPresent = [...target.present, field];
        setCases((prev) =>
          prev.map((c) =>
            c.id === id ? { ...c, present: nextPresent, status: "pending" } : c,
          ),
        );


        if (nextPresent.length === rule.needs.length) {
          await new Promise((r) => setTimeout(r, 500));
          setCases((prev) =>
            prev.map((c) =>
              c.id === id
                ? { ...c, status: "approved", resolvedAt: Date.now() }
                : c,
            ),
          );
          appendLog(id, {
            text: "All required fields satisfied. Case cleared.",
            kind: "resolve",
          });
          setCelebrate(id);
          setTimeout(() => setCelebrate(null), 1700);
        }
      } finally {
        markBusy(id, false);
      }
    },
    [cases, busyIds, markBusy, appendLog],
  );

  const handleUpload = useCallback(
    async (caseId: string, file: File) => {
      const target = cases.find((c) => c.id === caseId);
      if (!target) return;
      if (busyIds.has(caseId)) return; // guard against double upload
      const rule = RULEBOOK[target.insurer];
      const missing = rule.needs.filter((n) => !target.present.includes(n));
      if (missing.length === 0) {
        appendLog(caseId, { text: "All required fields are already filled.", kind: "info" });
        return;
      }
      markBusy(caseId, true);
      setUploadState((s) => ({ ...s, [caseId]: "reading" }));
      try {
        appendLog(caseId, {
          text: `Tabby's nose to the page. Reading ${file.name} (${Math.round(file.size / 1024)} KB).`,
          kind: "info",
        });
        const text = await extractFileText(file);
        if (!text || text.length < 4) {
          appendLog(caseId, {
            text: "Tabby couldn't read that file. Try a text-based PDF or an Excel export.",
            kind: "miss",
          });
          return;
        }
        appendLog(caseId, {
          text: `Extracted ${text.length} characters of text, mapping against ${target.insurer}'s rulebook.`,
          kind: "info",
        });

        setUploadState((s) => ({ ...s, [caseId]: "extracting" }));
        let results: { field: string; found: boolean; reasoning: string }[] = [];
        try {
          const resp = await extractFn({
            data: { insurer: target.insurer, text, missing },
          });
          results = resp.results;
        } catch {
          appendLog(caseId, {
            text: "Extraction model was unavailable, Tabby will retry when it's back.",
            kind: "miss",
          });
          return;
        }

        if (results.length === 0) {
          appendLog(caseId, {
            text: "No matching fields in that document. Try a referral letter or an admission form.",
            kind: "miss",
          });
          return;
        }

        const nextPresent = [...target.present];
        for (const r of results) {
          await new Promise((res) => setTimeout(res, 380));
          if (r.found && !nextPresent.includes(r.field)) {
            nextPresent.push(r.field);
            setCases((prev) =>
              prev.map((c) =>
                c.id === caseId ? { ...c, present: [...nextPresent] } : c,
              ),
            );
            appendLog(caseId, { text: `${r.field}, ${r.reasoning}.`, kind: "match" });
          } else if (r.found) {
            appendLog(caseId, { text: `${r.field}, ${r.reasoning}.`, kind: "match" });
          } else {
            appendLog(caseId, {
              text: `${r.field} still missing, ${r.reasoning}.`,
              kind: "miss",
            });
          }
        }

        // If everything is now present, clear the case with the paw settle.
        if (nextPresent.length === rule.needs.length) {
          await new Promise((res) => setTimeout(res, 400));
          setCases((prev) =>
            prev.map((c) =>
              c.id === caseId
                ? { ...c, status: "approved", resolvedAt: Date.now() }
                : c,
            ),
          );
          appendLog(caseId, {
            text: "All required fields satisfied. Case cleared.",
            kind: "resolve",
          });
          setCelebrate(caseId);
          setTimeout(() => setCelebrate(null), 1700);
        }
      } finally {
        setUploadState((s) => ({ ...s, [caseId]: null }));
        markBusy(caseId, false);
      }
    },
    [cases, appendLog, extractFn, busyIds, markBusy],
  );

  const reset = useCallback(() => {
    setOpenId(null);
    setQuery("");
    setSort("longest");
    setDateKey("today");
    setBusyIds(new Set());
    setUploadState({});
    setCelebrate(null);
    setCases(loadSeedCases());
  }, []);

  return (
    <div className="marble-surface marble-grain min-h-screen">
      <SiteHeader cta={false} />

      <main className="mx-auto max-w-[1100px] px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              <CatMark className="h-4 w-4 text-foreground" />
              <span>Admissions queue, live</span>
            </div>
            <h1 className="mt-3 font-serif text-4xl tracking-tight text-foreground">
              Tabby&apos;s working the floor.
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Click any row to expand. Upload a document to fill missing fields, or escalate a
              missing item to let Tabby check records and message the patient. The crimson case
              needs human attention.
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            aria-label="Reset demo to seeded cases"
            title="Reset demo"
            className="rounded-full border border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            Reset demo
          </button>
        </div>

        {/* Guided demo hint. Quiet, dismissible, only shown until the viewer
            opens any row or clicks it. Anchors the eye to the crimson case. */}
        {flaggedHero && !hintDismissed && (
          <div
            role="note"
            className="animate-fade-soft mt-6 flex flex-wrap items-center justify-between gap-3 rounded-full border border-signal/30 bg-signal/[0.04] px-4 py-2 text-xs text-foreground"
          >
            <span className="flex items-center gap-2">
              <span
                className="animate-signal-pulse h-1.5 w-1.5 rounded-full bg-signal"
                aria-hidden
              />
              <span>
                <span className="font-medium">First time?</span> Open the crimson
                case ({flaggedHero.caseRef}, {flaggedHero.patient}) to watch Tabby
                resolve an insurer query autonomously.
              </span>
            </span>
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={startGuidedDemo}
                className="rounded-full bg-signal px-3 py-1 text-[11px] font-medium text-background transition-colors hover:bg-signal/90"
              >
                Start demo
              </button>
              <button
                type="button"
                onClick={() => setHintDismissed(true)}
                aria-label="Dismiss hint"
                className="rounded-full border border-border/60 px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              >
                Dismiss
              </button>
            </span>
          </div>
        )}

        {/* Metrics strip. Active and Cleared react to Tabby's actions; Hours saved
            is the headline value number and visibly increments per resolution. */}
        <section
          aria-label="Queue metrics"
          className="mt-8 grid grid-cols-2 overflow-hidden rounded-xl border border-border/70 marble-card sm:grid-cols-4"
        >
          <Metric label="Active cases" value={metrics.active} />
          <Metric label="Cleared today" value={metrics.cleared} divider />
          <Metric
            label="Clerk hours saved"
            value={metrics.hoursSaved}
            divider
            emphasis
            suffix="h"
          />
          <Metric label="Avg. wait" text={metrics.avgWait || "0m"} divider />
        </section>


        {/* Toolbar */}
        <section
          aria-label="Queue controls"
          className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-border/70 marble-card px-4 py-3"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by patient name or case reference"
              aria-label="Search cases"
              className="w-full rounded-md border border-border/60 bg-background/60 py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort cases"
              className="rounded-md border border-border/60 bg-background/60 px-2 py-1.5 text-xs text-foreground focus:border-foreground/30 focus:outline-none"
            >
              <option value="longest">Longest waiting</option>
              <option value="recent">Most recent</option>
              <option value="name">Patient name</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Date</span>
            <select
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value as DateKey)}
              aria-label="Filter by date"
              className="rounded-md border border-border/60 bg-background/60 px-2 py-1.5 text-xs text-foreground focus:border-foreground/30 focus:outline-none"
            >
              <option value="today">Today</option>
              <option value="week">This week</option>
              <option value="range">Date range</option>
            </select>
          </label>

          {dateKey === "range" && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="date"
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
                aria-label="Range start"
                className="rounded-md border border-border/60 bg-background/60 px-2 py-1.5 text-xs text-foreground focus:border-foreground/30 focus:outline-none"
              />
              <span>to</span>
              <input
                type="date"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
                aria-label="Range end"
                className="rounded-md border border-border/60 bg-background/60 px-2 py-1.5 text-xs text-foreground focus:border-foreground/30 focus:outline-none"
              />
            </div>
          )}
        </section>

        {/* Queue */}
        <section aria-label="Case queue" className="mt-8">
          {sorted.length === 0 ? (
            <EmptyQueue
              hasQuery={query.trim().length > 0}
              dateLabel={dateKey === "today" ? "today" : dateKey === "week" ? "this week" : "this range"}
              onClearSearch={() => setQuery("")}
              onWidenDates={() => setDateKey("week")}
            />
          ) : (
            <ol className="overflow-hidden rounded-xl border border-border/70 marble-card divide-y divide-border/60">
              {sorted.map((c, i) => (
                <QueueRow
                  key={c.id}
                  case={c}
                  index={i}
                  open={openId === c.id}
                  onToggle={() => onRowOpen(c)}
                  onUpload={(file) => handleUpload(c.id, file)}
                  onEscalate={() => escalate(c.id)}
                  celebrating={celebrate === c.id}
                  busy={busyIds.has(c.id)}
                  uploadStage={uploadState[c.id] ?? null}
                />
              ))}
            </ol>
          )}
        </section>

        <footer className="mt-12 text-center text-xs text-muted-foreground">
          Purrmit demo. Cases load from a local seed into in-memory state and reset on reload.
          Tabby&apos;s extraction and reasoning are real AI calls; insurer transmission and the
          patient reply on WhatsApp or Telegram are simulated.
        </footer>
      </main>
    </div>
  );
}

function Metric({
  label,
  value,
  text,
  divider,
  emphasis,
  suffix,
}: {
  label: string;
  value?: number;
  text?: string;
  divider?: boolean;
  emphasis?: boolean;
  suffix?: string;
}) {
  return (
    <div className={cn("px-6 py-5", divider && "border-l border-border/60")}>
      <p
        className={cn(
          "text-[10px] font-medium uppercase tracking-[0.18em]",
          emphasis ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          "mt-1.5 font-serif tracking-tight text-foreground tabular-nums",
          emphasis ? "text-4xl" : "text-3xl",
        )}
      >
        {typeof value === "number" ? (
          <>
            <AnimatedNumber value={value} />
            {suffix ? <span className="ml-0.5">{suffix}</span> : null}
          </>
        ) : (
          text
        )}
      </p>
    </div>
  );
}


function EmptyQueue({
  hasQuery,
  dateLabel,
  onClearSearch,
  onWidenDates,
}: {
  hasQuery: boolean;
  dateLabel: string;
  onClearSearch: () => void;
  onWidenDates: () => void;
}) {
  const message = hasQuery
    ? "No cases match that search."
    : `No cases in ${dateLabel}.`;
  return (
    <div
      role="status"
      className="animate-fade-soft rounded-xl border border-border/70 marble-card px-6 py-12 text-center"
    >
      <p className="font-serif text-xl text-foreground">{message}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {hasQuery
          ? "Try a different patient name or case reference."
          : "Try widening the date filter to see earlier cases."}
      </p>
      <div className="mt-4 flex justify-center gap-2">
        {hasQuery && (
          <button
            type="button"
            onClick={onClearSearch}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            Clear search
          </button>
        )}
        {!hasQuery && dateLabel === "today" && (
          <button
            type="button"
            onClick={onWidenDates}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            Show this week
          </button>
        )}
      </div>
    </div>
  );
}

const STATUS_LABEL: Record<CaseStatus, string> = {
  flagged: "Needs attention",
  resolving: "Tabby working",
  awaiting_patient: "Awaiting patient",
  pending: "Pending",
  approved: "Approved",
};

function QueueRow({
  case: c,
  open,
  onToggle,
  onUpload,
  onEscalate,
  celebrating,
  index,
  busy,
  uploadStage,
}: {
  case: Case;
  open: boolean;
  onToggle: () => void;
  onUpload: (file: File) => void;
  onEscalate: () => void;
  celebrating: boolean;
  index: number;
  busy: boolean;
  uploadStage: "reading" | "extracting" | null;
}) {
  const rule = RULEBOOK[c.insurer];
  const isSignal =
    c.status === "flagged" || c.status === "resolving" || c.status === "awaiting_patient";
  const missing = rule.needs.filter((n) => !c.present.includes(n));
  const hasMissing = missing.length > 0;

  // Live ticking wait label, second-resolution for open row only.
  const [waitLabel, setWaitLabel] = useState(() =>
    formatWait((c.resolvedAt ?? Date.now()) - c.createdAt),
  );
  useEffect(() => {
    const compute = () =>
      setWaitLabel(formatWait((c.resolvedAt ?? Date.now()) - c.createdAt));
    compute();
    if (c.resolvedAt) return;
    const period = open ? 1000 : 30_000;
    const id = setInterval(compute, period);
    return () => clearInterval(id);
  }, [c.resolvedAt, c.createdAt, open]);

  return (
    <li
      style={{ animationDelay: `${index * 90}ms` }}
      className={cn(
        "animate-marble-in relative transition-colors duration-500",
        isSignal && "bg-signal/[0.04]",
        c.status === "flagged" && "animate-flagged-glow",
        c.status === "approved" && "opacity-90",
      )}
    >
      {celebrating && (
        <span
          className="animate-paw-settle pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 text-calm"
          aria-hidden
        >
          <PawMark className="h-5 w-5" />
        </span>
      )}
      {celebrating && c.query && (
        <span
          className="animate-fade-soft pointer-events-none absolute left-[5.25rem] top-1/2 z-10 -translate-y-1/2 rounded-full border border-calm/40 bg-background/95 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-foreground shadow-sm"
          aria-live="polite"
        >
          <span className="text-muted-foreground line-through">Typical 6h</span>
          <span className="mx-1.5 text-muted-foreground">→</span>
          <span className="text-calm">
            Tabby <AnimatedNumber value={2} duration={900} />m
          </span>
        </span>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`detail-${c.id}`}
        className="group flex w-full items-center gap-4 px-6 py-5 text-left transition-colors hover:bg-foreground/[0.02]"
      >
        <StatusDot status={c.status} />
        <CompletenessRing present={c.present.length} needed={rule.needs.length} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{c.patient}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            <span className="font-mono">{c.caseRef}</span> · {c.insurer}
          </p>
        </div>
        <span
          className={cn(
            "hidden text-xs tabular-nums sm:inline",
            c.status === "approved" ? "text-calm" : "text-muted-foreground",
          )}
          aria-label={`Waiting ${waitLabel}`}
        >
          {c.status === "approved" ? "cleared" : `waiting ${waitLabel}`}
        </span>
        <span
          className={cn(
            "hidden items-center gap-1.5 text-xs sm:inline-flex",
            c.status === "flagged"
              ? "font-medium text-signal"
              : c.status === "resolving" || c.status === "awaiting_patient"
                ? "text-signal"
                : c.status === "approved"
                  ? "text-calm"
                  : "text-muted-foreground",
          )}
        >
          {c.status === "awaiting_patient" && (
            <ChannelMark
              channel={c.preferredChannel}
              tone="brand"
              className="h-3 w-3"
            />
          )}
          {STATUS_LABEL[c.status]}
          {c.status === "awaiting_patient" && (
            <span className="text-muted-foreground">· {c.preferredChannel}</span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform duration-500",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>


      {open && (
        <div
          id={`detail-${c.id}`}
          className="animate-marble-expand overflow-hidden border-t border-border/60 bg-background/40 px-6 py-6"
        >
          <p className="rounded-md border border-border/60 bg-foreground/[0.02] px-3 py-2 text-xs leading-relaxed text-foreground">
            <span className="font-medium">Tabby:</span> {c.summary}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Submission
              </p>
              <p className="mt-2 text-sm text-foreground">{c.diagnosis}</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                <dt>Procedure</dt>
                <dd className="text-foreground">{c.procedureName}</dd>
                <dt>Location</dt>
                <dd className="text-foreground">{c.procedureSite}</dd>
                <dt>Attending</dt>
                <dd className="text-foreground">{c.attendingDoctor}</dd>
                <dt>Admitted</dt>
                <dd className="text-foreground">{c.admissionDate}</dd>
                <dt>Insurer</dt>
                <dd className="text-foreground">
                  {c.insurer} · TPA {rule.tpa}
                </dd>
                <dt>Patient channel</dt>
                <dd className="inline-flex items-center gap-1.5 text-foreground">
                  <ChannelMark
                    channel={c.preferredChannel}
                    tone="brand"
                    className="h-3.5 w-3.5"
                  />
                  {c.preferredChannel}
                </dd>
              </dl>

              <ul
                className="mt-5 space-y-2"
                aria-label={`Required documents for ${c.insurer}`}
              >
                {rule.needs.map((doc) => {
                  const ok = c.present.includes(doc);
                  return (
                    <li key={doc} className="flex items-center gap-3 text-sm">
                      <span
                        aria-hidden
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded-full transition-colors duration-500",
                          ok ? "bg-calm/15 text-calm" : "bg-signal/15 text-signal",
                        )}
                      >
                        {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      </span>
                      <span className={cn(ok ? "text-foreground" : "text-muted-foreground")}>
                        {doc}
                      </span>
                      <span className="sr-only">{ok ? "present" : "missing"}</span>
                    </li>
                  );
                })}
              </ul>

              {hasMissing && (
                <button
                  type="button"
                  onClick={onEscalate}
                  disabled={busy}
                  aria-label={`Escalate ${missing[0]} to Tabby`}
                  className={cn(
                    "mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors",
                    busy
                      ? "cursor-not-allowed border border-border/60 text-muted-foreground"
                      : "bg-signal text-background hover:bg-signal/90",
                  )}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden />
                  {busy
                    ? c.status === "awaiting_patient"
                      ? "Awaiting patient reply…"
                      : "Tabby is working…"
                    : `Escalate "${missing[0]}" to Tabby`}
                </button>
              )}

              <UploadArea
                onFile={onUpload}
                insurer={c.insurer}
                busy={busy}
                stage={uploadStage}
              />
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Tabby&apos;s activity
              </p>

              {c.query && c.status !== "approved" ? (
                <div className="mt-2 rounded-md border border-signal/40 bg-signal/[0.06] p-3 text-xs leading-relaxed text-foreground">
                  <span className="font-medium text-signal">Insurer query: </span>
                  {c.query}
                </div>
              ) : null}

              <ol className="mt-4 space-y-2.5">
                {c.agentLog.length === 0 ? (
                  c.status === "approved" ? (
                    <li className="text-xs text-muted-foreground">
                      Cleared cleanly. No clerk action needed.
                    </li>
                  ) : c.status === "pending" ? (
                    <li className="text-xs text-muted-foreground">
                      Tabby is watching. Upload a document above, or escalate a missing item to
                      Tabby.
                    </li>
                  ) : (
                    <li className="text-xs text-muted-foreground">Tabby is on it.</li>
                  )
                ) : (
                  c.agentLog.map((s) => (
                    <li
                      key={s.id}
                      className="animate-fade-soft flex items-start gap-3 text-xs text-foreground"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "mt-1.5 h-1 w-1 shrink-0 rounded-full",
                          s.kind === "match"
                            ? "bg-calm"
                            : s.kind === "miss"
                              ? "bg-signal"
                              : s.kind === "resolve"
                                ? "bg-calm"
                                : "bg-foreground",
                        )}
                      />
                      <span>{s.text}</span>
                    </li>
                  ))
                )}
              </ol>
            </div>
          </div>

          {c.status === "approved" && <GuaranteeLetterPreview c={c} />}
        </div>
      )}
    </li>
  );
}

function UploadArea({
  onFile,
  insurer,
  busy,
  stage,
}: {
  onFile: (file: File) => void;
  insurer: string;
  busy: boolean;
  stage: "reading" | "extracting" | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handle = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      if (busy) return;
      const ok = /\.(pdf|xlsx?|csv)$/i.test(file.name);
      if (!ok) {
        setStatus("Tabby can only read PDF or Excel for now.");
        return;
      }
      setStatus(null);
      onFile(file);
    },
    [onFile, busy],
  );

  const stageLabel =
    stage === "reading"
      ? "Tabby is reading the document."
      : stage === "extracting"
        ? "Tabby is mapping fields against the rulebook."
        : null;

  return (
    <div className="mt-6">
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        Upload a document
      </p>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!busy) handle(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "mt-2 flex flex-col items-center justify-center gap-1 rounded-md border border-dashed px-4 py-5 text-center text-xs transition-colors",
          busy
            ? "cursor-not-allowed border-border/70 opacity-70"
            : "cursor-pointer",
          !busy &&
            (dragOver
              ? "border-foreground/40 bg-foreground/[0.03]"
              : "border-border/70 hover:border-foreground/30"),
        )}
        aria-busy={busy}
      >
        <Upload
          className={cn(
            "h-4 w-4 text-muted-foreground",
            busy && "animate-pulse",
          )}
          aria-hidden
        />
        <span className="text-foreground">
          {busy
            ? stageLabel ?? "Tabby is working on this case."
            : "Drop a PDF or Excel, or click to choose"}
        </span>
        <span className="text-muted-foreground">
          {busy ? "Hang tight, this only takes a moment." : `Tabby will extract the fields ${insurer} needs.`}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.xlsx,.xls,.csv,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={(e) => handle(e.target.files?.[0] ?? undefined)}
          className="sr-only"
          aria-label="Upload supporting document"
          disabled={busy}
        />
      </label>
      {status && <p className="mt-2 text-[11px] text-muted-foreground">{status}</p>}
    </div>
  );
}

function StatusDot({ status }: { status: CaseStatus }) {
  const tone =
    status === "flagged"
      ? "bg-signal animate-signal-pulse"
      : status === "resolving" || status === "awaiting_patient"
        ? "bg-signal"
        : status === "approved"
          ? "bg-calm"
          : "bg-stone";
  return (
    <span
      aria-hidden
      className={cn("h-2 w-2 shrink-0 rounded-full transition-colors duration-500", tone)}
    />
  );
}
