import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, Workflow, Zap } from "lucide-react";
import { SiteHeader } from "@/components/gl/SiteHeader";
import { CatMark } from "@/components/gl/CatMark";
import { ChannelMark } from "@/components/gl/ChannelMark";
import { CountUpOnView } from "@/components/gl/AnimatedNumber";

const TITLE = "Purrmit, guarantee letters handled. Tabby's on it.";
const DESCRIPTION =
  "Purrmit is an AI admissions agent for Malaysian private hospitals. Tabby checks every guarantee letter submission against each insurer's exact requirements, fills what's missing, and handles the back-and-forth with the TPA so clerks stop chasing paperwork and patients stop waiting.";

const FAQS = [
  {
    q: "What exactly is a guarantee letter and why does it hold up admission?",
    a: "A guarantee letter is the insurer's written commitment to pay for a patient's treatment. In Malaysian private hospitals a patient cannot be admitted for non-emergency care until the letter is approved. Most delays are not clinical, they are clerical, one missing field sends the whole submission back and the wait restarts.",
  },
  {
    q: "Which insurers and TPAs does Purrmit support?",
    a: "Today the system covers AIA via MediExpress, Etiqa Takaful via PMCare, and Great Eastern via MediLink. Each insurer has its own rulebook encoded inside Purrmit, including diagnosis codes, doctor notes, patient IC, Shariah-compliance markers, and pre-existing history checks where applicable.",
  },
  {
    q: "Does Tabby ever make clinical decisions?",
    a: "No. Tabby only handles the administrative envelope around a case, completeness checks, document extraction, EMR lookups, and drafting responses to insurer queries. Every clinical statement still comes from the treating doctor and the existing records.",
  },
  {
    q: "How does Tabby resolve an insurer query like a pre-existing condition check?",
    a: "Tabby reads the query, retrieves the relevant prior admission from the EMR, drafts a one-line clarification with the supporting reference, and submits it back through the TPA. The clerk is shown Tabby's reasoning and confirms before anything is finalised.",
  },
  {
    q: "Is the clerk still in control of every case?",
    a: "Yes. Tabby works autonomously on the routine work but flags any case that needs a human judgement call in crimson at the top of the queue. Nothing leaves the hospital without a clerk's confirmation.",
  },
  {
    q: "Where does the patient data live in this demo?",
    a: "Entirely in your browser. There is no backend, no login, and no data leaves this tab. Production deployments are designed to run inside the hospital's own infrastructure.",
  },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "/" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: "/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Purrmit",
          applicationCategory: "HealthApplication",
          applicationSubCategory: "Hospital Administration",
          operatingSystem: "Web",
          description: DESCRIPTION,
          audience: {
            "@type": "Audience",
            audienceType:
              "Private hospital admissions clerks and insurance teams in Malaysia",
          },
          featureList: [
            "Insurer-specific guarantee letter validation",
            "Autonomous field auto-fill from uploaded records",
            "AI-powered resolution of insurer queries",
            "Live admissions queue with progressive disclosure",
          ],
          offers: { "@type": "Offer", price: "0", priceCurrency: "MYR" },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="marble-surface marble-grain min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="relative mx-auto max-w-[1100px] px-6 pb-28 pt-20 sm:pt-28">
        <div className="animate-fade-soft flex items-center gap-3 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          <CatMark className="h-5 w-5 text-foreground" />
          <span>Purrmit, for Malaysian private hospitals</span>
        </div>

        <h1 className="animate-marble-in mt-8 max-w-4xl font-serif text-5xl leading-[1.05] tracking-tight text-foreground sm:text-6xl md:text-7xl">
          Guarantee letters, handled.
          <span className="block italic text-foreground/80">Tabby&apos;s on it.</span>
        </h1>

        <p
          className="animate-marble-in mt-8 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
          style={{ animationDelay: "120ms" }}
        >
          In Malaysian private hospitals, a patient can&apos;t be treated until the insurer
          approves a guarantee letter, and that wait can stretch to six hours, usually because a
          single document was missing. Purrmit fixes that. Tabby, your AI admissions agent, checks
          every submission against each insurer&apos;s exact requirements, fills what&apos;s
          missing from the records you provide, and handles the back-and-forth with the TPA on its
          own. Clerks stop chasing paperwork. Patients stop waiting. You only step in for the
          cases Tabby flags.
        </p>

        <div
          className="animate-marble-in mt-10 flex flex-wrap items-center gap-4"
          style={{ animationDelay: "240ms" }}
        >
          <Link
            to="/demo"
            className="group inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-all hover:bg-foreground/90"
          >
            Try the live demo
            <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-0.5" />
          </Link>
          <span className="text-xs text-muted-foreground">
            No signup, runs entirely in your browser.
          </span>
        </div>

        {/* Subtle queue preview */}
        <div
          className="animate-fade-soft mt-20 overflow-hidden rounded-xl border border-border/70 marble-card shadow-[0_1px_0_rgba(0,0,0,0.02),0_30px_60px_-30px_rgba(0,0,0,0.15)]"
          style={{ animationDelay: "400ms" }}
          aria-hidden
        >
          <div className="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Stat label="Cases today" value="9" />
            <Stat label="Cleared today" value="5" />
            <Stat label="Avg. wait today" value="48 min" />
          </div>
          <div className="border-t border-border/60">
            <PreviewRow patient="Kavitha Subramaniam" insurer="Great Eastern" tone="signal" />
            <PreviewRow patient="Aisyah binti Rahman" insurer="AIA" tone="stone" />
            <PreviewRow patient="Lim Suet Fong" insurer="AIA" tone="calm" />
          </div>
        </div>
      </section>

      {/* Problem framing, one count-up stat. Decoration is legitimate here
          because this is a marketing surface, not the working tool. */}
      <section
        aria-label="The problem, in one number"
        className="border-y border-border/60 bg-foreground/[0.015]"
      >
        <div className="mx-auto max-w-[1100px] px-6 py-20 text-center sm:py-24">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            The problem, in one number
          </p>
          <p className="mt-6 font-serif text-7xl tracking-tight text-foreground sm:text-8xl">
            <CountUpOnView to={6} duration={1600} />
            <span className="text-foreground/60">h</span>
          </p>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">
            The average wait for a guarantee letter in a Malaysian private hospital.
            Almost always because a single field on the submission was missing.
            Tabby closes that gap in minutes.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section
        aria-labelledby="how-heading"
        className="border-y border-border/60 bg-foreground/[0.015]"
      >

        <div className="mx-auto max-w-[1100px] px-6 py-24">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            How Tabby works
          </p>
          <h2 id="how-heading" className="mt-4 max-w-2xl font-serif text-4xl text-foreground">
            Three quiet steps between admission and approval.
          </h2>

          <ol className="mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 md:grid-cols-3">
            <Step
              n="01"
              icon={<ShieldCheck className="h-4 w-4" />}
              title="Tabby checks the documents"
              body="Every submission is matched against the insurer's rulebook. Required fields, diagnosis codes, Shariah markers, pre-existing history checks. Anything missing is shown to the clerk in one place."
            />
            <Step
              n="02"
              icon={<Zap className="h-4 w-4" />}
              title="Tabby fills what's missing"
              body="Upload a referral letter, discharge summary, or admission form. Tabby reads it, extracts the relevant fields, and shows its reasoning inline so the clerk can confirm at a glance."
            />
            <Step
              n="03"
              icon={<Workflow className="h-4 w-4" />}
              title="Tabby clears the letter"
              body="When the insurer comes back with a query, Tabby retrieves the supporting record, drafts a clarification, and submits the response through the TPA. The clerk only steps in for the hard calls."
            />
          </ol>
        </div>
      </section>

      {/* Multi-channel patient messaging */}
      <section
        aria-labelledby="channels-heading"
        className="mx-auto max-w-[1100px] px-6 py-24"
      >
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Reach every patient
        </p>
        <h2
          id="channels-heading"
          className="mt-4 max-w-2xl font-serif text-4xl text-foreground"
        >
          Tabby messages patients where they already are.
        </h2>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          When a missing document can&apos;t be found in records, Tabby reaches
          the patient on the channel they actually use, WhatsApp or Telegram,
          configured to your hospital&apos;s needs. Channel selection is set
          per patient and per hospital so the right message lands in the
          right inbox.
        </p>

        <ul className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-2">
          <li className="flex items-center gap-4 bg-background p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-foreground/[0.02]">
              <ChannelMark channel="WhatsApp" tone="brand" className="h-5 w-5" />
            </span>
            <div>
              <p className="font-serif text-lg text-foreground">WhatsApp</p>
              <p className="text-xs text-muted-foreground">
                Default for most patients in Malaysia.
              </p>
            </div>
          </li>
          <li className="flex items-center gap-4 bg-background p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-foreground/[0.02]">
              <ChannelMark channel="Telegram" tone="brand" className="h-5 w-5" />
            </span>
            <div>
              <p className="font-serif text-lg text-foreground">Telegram</p>
              <p className="text-xs text-muted-foreground">
                Preferred by patients who already use it day-to-day.
              </p>
            </div>
          </li>
        </ul>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="mx-auto max-w-[900px] px-6 py-24">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Frequently asked
        </p>
        <h2 id="faq-heading" className="mt-4 font-serif text-4xl text-foreground">
          Questions hospital teams ask first.
        </h2>

        <dl className="mt-12 divide-y divide-border/60 border-y border-border/60">
          {FAQS.map((f) => (
            <div key={f.q} className="py-7">
              <dt className="font-serif text-xl text-foreground">{f.q}</dt>
              <dd className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {f.a}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 flex flex-wrap items-center gap-4">
          <Link
            to="/demo"
            className="group inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-all hover:bg-foreground/90"
          >
            See Tabby clear the queue
            <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-3 px-6 py-8 text-xs text-muted-foreground">
          <span>Purrmit, demo data only, local in-browser state.</span>
          <span>Built for Malaysian private hospitals.</span>
        </div>
      </footer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-6 py-5">
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1.5 font-serif text-3xl tracking-tight text-foreground tabular-nums">
        {value}
      </p>
    </div>
  );
}

function PreviewRow({
  patient,
  insurer,
  tone,
}: {
  patient: string;
  insurer: string;
  tone: "signal" | "stone" | "calm";
}) {
  const dot =
    tone === "signal"
      ? "bg-signal animate-signal-pulse"
      : tone === "calm"
        ? "bg-calm"
        : "bg-stone";
  const label =
    tone === "signal" ? "Needs attention" : tone === "calm" ? "Approved" : "Pending";
  return (
    <div className="flex items-center gap-4 px-6 py-4 text-sm">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden />
      <span className="font-medium text-foreground">{patient}</span>
      <span className="text-muted-foreground">· {insurer}</span>
      <span className="ml-auto text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

function Step({
  n,
  icon,
  title,
  body,
}: {
  n: string;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <li className="bg-background p-8">
      <div className="flex items-center gap-3 text-muted-foreground">
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-foreground">
          {icon}
        </span>
        <span className="font-mono text-xs tracking-wider">{n}</span>
      </div>
      <h3 className="mt-6 font-serif text-2xl text-foreground">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{body}</p>
    </li>
  );
}
