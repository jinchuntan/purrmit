import rawClerks from "./clerks.json";
import rawCases from "./cases.json";

// NOTE(auth): All clerk + role state here is MOCKED for the demo.
// Production would use Supabase Auth (Google sign-in) with row-level
// security on `cases.assigned_clerk = auth.uid()`. No credentials are
// validated and no data is persisted across reloads.

export type ClerkStatus = "active" | "away";

export interface Clerk {
  id: string;
  name: string;
  status: ClerkStatus;
}

export function loadSeedClerks(): Clerk[] {
  return (rawClerks as Clerk[]).map((c) => ({ ...c }));
}

/**
 * Mock case-assignment counts. Real assignment would come from
 * `cases.assigned_clerk`. For the demo we distribute the bundled seed
 * cases across clerks deterministically so the admin view shows a
 * plausible workload distribution.
 */
export function mockAssignedCounts(clerkIds: string[]): Record<string, number> {
  const counts: Record<string, number> = Object.fromEntries(
    clerkIds.map((id) => [id, 0]),
  );
  if (clerkIds.length === 0) return counts;
  (rawCases as Array<{ id: string }>).forEach((c, i) => {
    const clerkId = clerkIds[i % clerkIds.length];
    counts[clerkId] += 1;
  });
  return counts;
}
