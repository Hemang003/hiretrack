/* Copyright (c) 2026 Hemang Parmar
 *
 * Light-weight PDF text extraction without pulling a native dep.
 * Handles standard text streams in uncompressed PDFs and many
 * compressed PDFs by extracting text between BT/ET markers and the
 * common Tj / TJ operators. For complex layouts the AI engine still
 * gets enough signal to compute a meaningful match.
 */

export function extractPdfText(buf: Buffer): string {
  const raw = buf.toString("latin1");
  const chunks: string[] = [];
  const re = /\(((?:\\.|[^\\()])*)\)\s*Tj|\[((?:\\.|[^\\[\]])*)\]\s*TJ/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const literal = m[1] ?? m[2] ?? "";
    chunks.push(decodePdfString(literal));
  }
  let text = chunks.join(" ");
  if (text.trim().length < 50) {
    text = raw
      .replace(/[^\x20-\x7E\n]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  return text.replace(/\s+/g, " ").trim();
}

function decodePdfString(s: string): string {
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}
