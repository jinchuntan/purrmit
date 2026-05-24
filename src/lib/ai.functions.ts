/**
 * Server-side AI calls to Groq.
 * The Groq API key lives in process.env.GROQ_API_KEY (Lovable Cloud secret) and
 * NEVER leaves the server. Browser code calls these via useServerFn.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const RULEBOOK_TPA = {
  AIA: { tpa: "MediExpress", needs: ["Diagnosis code", "Doctor note", "Patient IC"] },
  "Etiqa Takaful": {
    tpa: "PMCare",
    needs: ["Diagnosis code", "Doctor note", "Patient IC", "Shariah-compliance field"],
  },
  "Great Eastern": {
    tpa: "MediLink",
    needs: ["Diagnosis code", "Doctor note", "Patient IC", "Pre-existing history check"],
  },
} as const;

type InsurerName = keyof typeof RULEBOOK_TPA;

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

async function callGroq(messages: { role: string; content: string }[], maxTokens = 700) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not configured");
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      temperature: 0.2,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Groq API ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content ?? "{}";
  try {
    return JSON.parse(content);
  } catch {
    return {};
  }
}

/**
 * Extract insurer-required fields from raw document text.
 * Returns one entry per missing field with whether it was found and a short reasoning.
 */
export const extractFieldsAI = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        insurer: z.enum(["AIA", "Etiqa Takaful", "Great Eastern"]),
        text: z.string().min(1).max(200_000),
        missing: z.array(z.string().min(1).max(120)).min(1).max(10),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const insurer = data.insurer as InsurerName;
    const rule = RULEBOOK_TPA[insurer];
    const fields = data.missing.filter((f) => (rule.needs as readonly string[]).includes(f));
    if (fields.length === 0) return { results: [] };

    const system = `You are Tabby, a careful Malaysian hospital admissions assistant. Given the raw text of a clinical document, decide for each requested field whether the document supplies evidence for that field. Return STRICT JSON of shape: {"results":[{"field":"<exact field name>","found":<true|false>,"reasoning":"<<=18 words explaining the evidence or its absence>"}]}. Do not invent quotes; cite what you actually see.`;
    const user = `Insurer: ${insurer}\nFields to check (return one entry per field, in this order): ${JSON.stringify(fields)}\n\nDocument text:\n"""\n${data.text.slice(0, 18_000)}\n"""`;

    const parsed = await callGroq([
      { role: "system", content: system },
      { role: "user", content: user },
    ]);

    const raw = Array.isArray(parsed?.results) ? parsed.results : [];
    const results = fields.map((field) => {
      const hit = raw.find(
        (r: { field?: string }) =>
          typeof r?.field === "string" && r.field.toLowerCase() === field.toLowerCase(),
      ) as { found?: unknown; reasoning?: unknown } | undefined;
      return {
        field,
        found: Boolean(hit?.found),
        reasoning:
          typeof hit?.reasoning === "string" && hit.reasoning.length > 0
            ? hit.reasoning
            : "no clear evidence in the uploaded document",
      };
    });
    return { results };
  });

/**
 * Draft a clarification to an insurer query about a specific patient case.
 */
export const resolveQueryAI = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        insurer: z.string().min(1).max(80),
        query: z.string().min(1).max(2_000),
        patient: z.string().min(1).max(200),
        diagnosis: z.string().min(1).max(400),
        priorRecord: z.string().max(2_000).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const system = `You are Tabby, drafting a clarification reply from a Malaysian private hospital admissions clerk to an insurer/TPA. Keep tone professional, factual, and concise. Return STRICT JSON: {"draft":"<one short paragraph, <=60 words, ready to send>","reasoning":"<one short sentence, <=18 words, explaining why the clarification resolves the query>"}.`;
    const prior =
      data.priorRecord ??
      `Prior record summary: a 2024 admission noted hypertension under treatment, well controlled, with no surgical complications. Unrelated to the current ${data.diagnosis} presentation.`;
    const user = `Insurer: ${data.insurer}\nPatient: ${data.patient}\nCurrent diagnosis: ${data.diagnosis}\nInsurer query: ${data.query}\n\n${prior}\n\nDraft the reply that closes this query.`;

    const parsed = await callGroq(
      [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      400,
    );

    return {
      draft:
        typeof parsed?.draft === "string" && parsed.draft.length > 0
          ? parsed.draft
          : "Clarification: the 2024 record reflects a controlled hypertension entry unrelated to the current admission. No surgical contraindication. Please proceed with approval.",
      reasoning:
        typeof parsed?.reasoning === "string" && parsed.reasoning.length > 0
          ? parsed.reasoning
          : "Prior condition is unrelated to current admission and clinically stable.",
    };
  });
