import * as XLSX from "xlsx";

/**
 * Extract raw text from a user-uploaded file.
 * Supports text-based PDF (crude string scan) and Excel (xlsx/xls).
 * Returns the concatenated plaintext or an empty string when unreadable.
 */
export async function extractFileText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".csv")) {
    return extractExcelText(file);
  }
  if (name.endsWith(".pdf")) {
    return extractPdfText(file);
  }
  // Fallback: try to read as plain text.
  try {
    return await file.text();
  } catch {
    return "";
  }
}

async function extractExcelText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const chunks: string[] = [];
  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    const csv = XLSX.utils.sheet_to_csv(sheet);
    chunks.push(`# ${sheetName}\n${csv}`);
  }
  return chunks.join("\n\n");
}

/**
 * Crude text-PDF extractor: pulls out parenthesised string literals from the
 * raw PDF stream. Works for unencrypted, non-image PDFs. Good enough to feed
 * into a downstream LLM call for field extraction.
 */
async function extractPdfText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let raw = "";
  // Decode as latin1 so byte values map 1:1 to chars.
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    raw += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunkSize, bytes.length)));
  }
  const out: string[] = [];
  const re = /\(((?:\\.|[^\\()])*)\)\s*Tj/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    out.push(m[1].replace(/\\(\d{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8))));
  }
  if (out.length === 0) {
    // Fallback: grab any parenthesised printable runs.
    const re2 = /\(([\x20-\x7E]{3,})\)/g;
    while ((m = re2.exec(raw)) !== null) out.push(m[1]);
  }
  return out.join(" ");
}
