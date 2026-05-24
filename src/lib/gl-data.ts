import rawCases from "./cases.json";

export type InsurerName = "AIA" | "Etiqa Takaful" | "Great Eastern";

export interface InsurerRule {
  tpa: string;
  needs: string[];
}

export const RULEBOOK: Record<InsurerName, InsurerRule> = {
  AIA: { tpa: "MediExpress", needs: ["Diagnosis code", "Doctor note", "Patient IC"] },
  "Etiqa Takaful": {
    tpa: "PMCare",
    needs: ["Diagnosis code", "Doctor note", "Patient IC", "Shariah-compliance field"],
  },
  "Great Eastern": {
    tpa: "MediLink",
    needs: ["Diagnosis code", "Doctor note", "Patient IC", "Pre-existing history check"],
  },
};

/** UI-facing status. `awaiting_patient` is used when Tabby has messaged the patient (WhatsApp or Telegram). */
export type CaseStatus =
  | "pending"
  | "flagged"
  | "resolving"
  | "awaiting_patient"
  | "approved";

export interface AgentLogEntry {
  id: string;
  at: number;
  text: string;
  kind?: "info" | "match" | "miss" | "resolve";
}

export interface Case {
  id: string;
  caseRef: string;
  patient: string;
  insurer: InsurerName;
  tpa: string;
  diagnosis: string;
  admissionDate: string;
  procedureName: string;
  procedureSite: string;
  attendingDoctor: string;
  present: string[];
  status: CaseStatus;
  query?: string;
  createdAt: number;
  resolvedAt?: number;
  agentLog: AgentLogEntry[];
  /** Reserved for Google auth + per-clerk filtering. */
  assignedClerk: string | null;
  summary: string;
  patientPhone: string;
  /** Fields the hospital records system can supply if Tabby checks. */
  recordsHave: string[];
  /** Patient's preferred messaging channel for OpenClaw escalation. */
  preferredChannel: "WhatsApp" | "Telegram";
}

/** Sort order: flagged first, then resolving, awaiting_patient, pending, approved. */
export const STATUS_ORDER: Record<CaseStatus, number> = {
  flagged: 0,
  resolving: 1,
  awaiting_patient: 2,
  pending: 3,
  approved: 4,
};

/** Format ms as a live "Xh Ym" wait label. */
export function formatWait(ms: number): string {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

// ----------------------------------------------------------------------------
// JSON seed → Case mapping
// ----------------------------------------------------------------------------

interface SeedRow {
  id: string;
  caseRef: string;
  patient: string;
  insurer: InsurerName;
  tpa: string;
  diagnosis: string;
  admissionDate: string;
  procedureName: string;
  procedureSite: string;
  attendingDoctor: string;
  createdOffsetMin: number;
  resolvedOffsetMin: number | null;
  status: CaseStatus;
  present: string[];
  query?: string;
  summary: string;
  patientPhone: string;
  recordsHave: string[];
  preferredChannel: "WhatsApp" | "Telegram";
}

/** Build a fresh in-memory case list from the bundled JSON seed. */
export function loadSeedCases(): Case[] {
  const now = Date.now();
  const seed = rawCases as SeedRow[];
  return seed.map((s) => ({
    id: s.id,
    caseRef: s.caseRef,
    patient: s.patient,
    insurer: s.insurer,
    tpa: s.tpa,
    diagnosis: s.diagnosis,
    admissionDate: s.admissionDate,
    procedureName: s.procedureName,
    procedureSite: s.procedureSite,
    attendingDoctor: s.attendingDoctor,
    present: [...s.present],
    status: s.status,
    query: s.query,
    createdAt: now - s.createdOffsetMin * 60_000,
    resolvedAt:
      s.resolvedOffsetMin == null ? undefined : now - s.resolvedOffsetMin * 60_000,
    agentLog: [],
    assignedClerk: null,
    summary: s.summary,
    patientPhone: s.patientPhone,
    recordsHave: [...s.recordsHave],
    preferredChannel: s.preferredChannel,
  }));
}
