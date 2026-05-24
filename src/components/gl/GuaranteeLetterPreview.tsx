import { CatMark } from "@/components/gl/CatMark";
import type { Case } from "@/lib/gl-data";

/**
 * Static rendering of the finished guarantee letter, built entirely from
 * data already in state. Shown inside the expanded detail panel once a
 * case is approved, so Tabby's output is tangible rather than abstract.
 */
export function GuaranteeLetterPreview({ c }: { c: Case }) {
  const issuedAt = c.resolvedAt ?? Date.now();
  const issued = new Date(issuedAt);
  const dateLong = issued.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const timeShort = issued.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const letterRef = `${c.caseRef}-GL`;

  return (
    <div className="animate-marble-in mt-8">
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        Guarantee letter issued
      </p>
      <article
        aria-label={`Guarantee letter ${letterRef}`}
        className="relative mt-2 overflow-hidden rounded-lg border border-border/70 bg-background px-7 py-7 text-foreground shadow-[0_1px_0_rgba(0,0,0,0.02),0_30px_60px_-30px_rgba(0,0,0,0.18)]"
      >
        {/* Letterhead */}
        <header className="flex items-start justify-between gap-6 border-b border-border/60 pb-5">
          <div className="flex items-center gap-3">
            <CatMark className="h-6 w-6 text-foreground" />
            <div>
              <p className="font-serif text-lg leading-none tracking-tight">
                Purrmit Admissions
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                On behalf of {c.insurer}, via {c.tpa}
              </p>
            </div>
          </div>
          <dl className="text-right text-[11px] leading-snug text-muted-foreground">
            <div className="flex justify-end gap-2">
              <dt>Ref</dt>
              <dd className="font-mono text-foreground">{letterRef}</dd>
            </div>
            <div className="mt-0.5 flex justify-end gap-2">
              <dt>Issued</dt>
              <dd className="text-foreground">{dateLong}</dd>
            </div>
          </dl>
        </header>

        {/* Title */}
        <h2 className="mt-6 text-center font-serif text-2xl tracking-tight">
          Guarantee Letter
        </h2>
        <p className="mt-1 text-center text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Authorisation of payment for inpatient admission
        </p>

        {/* Body */}
        <section className="mt-7 grid grid-cols-1 gap-x-8 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          <span className="text-muted-foreground">Patient</span>
          <span className="font-medium">{c.patient}</span>

          <span className="mt-1 text-muted-foreground">Admission date</span>
          <span className="mt-1">{c.admissionDate}</span>

          <span className="mt-1 text-muted-foreground">Attending</span>
          <span className="mt-1">{c.attendingDoctor}</span>

          <span className="mt-1 text-muted-foreground">Diagnosis</span>
          <span className="mt-1">{c.diagnosis}</span>

          <span className="mt-1 text-muted-foreground">Procedure</span>
          <span className="mt-1">{c.procedureName}</span>

          <span className="mt-1 text-muted-foreground">Location</span>
          <span className="mt-1">{c.procedureSite}</span>

          <span className="mt-1 text-muted-foreground">Insurer</span>
          <span className="mt-1">
            {c.insurer} (TPA {c.tpa})
          </span>
        </section>

        <p className="mt-7 max-w-prose text-sm leading-relaxed text-foreground/90">
          This letter confirms that {c.insurer} has approved coverage for the
          admission described above, subject to the standard policy terms. It
          serves as the insurer's written guarantee of payment for the procedure
          listed. The treating doctor retains full clinical responsibility for
          the admission.
        </p>

        {/* Approval line + stamp */}
        <footer className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-border/60 pt-5">
          <div className="text-[11px] leading-relaxed text-muted-foreground">
            <p>
              Authorised on{" "}
              <span className="text-foreground">
                {dateLong} at {timeShort}
              </span>
            </p>
            <p className="mt-0.5">Transmitted via {c.tpa}, acknowledged.</p>
          </div>
          <div
            className="animate-stamp-in relative select-none rounded-md border-2 border-calm/70 px-4 py-1.5 font-serif text-lg uppercase tracking-[0.22em] text-calm"
            aria-label="Approved"
            style={{ transform: "rotate(-8deg)" }}
          >
            Approved
            <span className="mt-0.5 block text-center text-[9px] font-sans uppercase tracking-[0.2em] text-calm/80">
              {dateLong}
            </span>
          </div>
        </footer>
      </article>
    </div>
  );
}
