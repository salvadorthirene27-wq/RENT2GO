export type ExtractedDocumentFields = {
  fullName?: string;
  licenseNumber?: string;
  idNumber?: string;
  plateNumber?: string;
  birthDate?: string;
  issuedDate?: string;
  expiryDate?: string;
};

function normalizedDate(value: string) {
  const text = value.trim().replace(/[.]/g, "/").replace(/-/g, "/");
  const numeric = text.match(/^(\d{1,4})\/(\d{1,2})\/(\d{1,4})$/);
  if (numeric) {
    const [, a, b, c] = numeric; let year: number; let month: number; let day: number;
    if (a.length === 4) { year = Number(a); month = Number(b); day = Number(c); } else { month = Number(a); day = Number(b); year = Number(c.length === 2 ? `20${c}` : c); }
    const result = new Date(Date.UTC(year, month - 1, day));
    if (result.getUTCFullYear() === year && result.getUTCMonth() === month - 1 && result.getUTCDate() === day) return result.toISOString().slice(0, 10);
  }
  const named = new Date(value);
  return Number.isNaN(named.getTime()) ? undefined : named.toISOString().slice(0, 10);
}

function labeledValue(lines: string[], labels: RegExp) {
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]; const match = line.match(labels);
    if (!match) continue;
    const inline = line.slice((match.index || 0) + match[0].length).replace(/^\s*[:#-]?\s*/, "").trim();
    if (inline) return inline;
    if (lines[index + 1]) return lines[index + 1].trim();
  }
}

function labeledDate(lines: string[], labels: RegExp) {
  const value = labeledValue(lines, labels); if (!value) return undefined;
  const match = value.match(/(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4})/i);
  return match ? normalizedDate(match[0]) : undefined;
}

export function extractDocumentFields(text: string, documentType: string) {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const fullName = labeledValue(lines, /(?:full\s*name|name of (?:driver|insured|owner)|surname\s*,?\s*first\s*name)\b/i);
  const licenseNumber = labeledValue(lines, /(?:license|licence)\s*(?:no\.?|number|#)\b/i)?.match(/[A-Z0-9-]{5,30}/i)?.[0];
  const idNumber = labeledValue(lines, /(?:id|identification|card)\s*(?:no\.?|number|#)\b/i)?.match(/[A-Z0-9-]{5,30}/i)?.[0];
  const plateNumber = labeledValue(lines, /(?:plate|registration)\s*(?:no\.?|number|#)\b/i)?.match(/[A-Z0-9-]{4,12}/i)?.[0];
  const fields: ExtractedDocumentFields = {
    fullName: fullName?.slice(0, 180),
    licenseNumber: documentType === "drivers_license" ? licenseNumber : undefined,
    idNumber,
    plateNumber: ["or_cr", "insurance"].includes(documentType) ? plateNumber : undefined,
    birthDate: labeledDate(lines, /(?:date of birth|birth\s*date|dob)\b/i),
    issuedDate: labeledDate(lines, /(?:date issued|issue date|issued on)\b/i),
    expiryDate: labeledDate(lines, /(?:expiry|expiration|expires|valid until|valid thru|valid through)\s*(?:date)?\b/i),
  };
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value)) as ExtractedDocumentFields;
}

export function assessOcrResult(text: string, confidence: number | null, fields: ExtractedDocumentFields, today = new Date()) {
  const flags: string[] = [];
  if (text.trim().length < 40) flags.push("unreadable_or_insufficient_text");
  if (confidence == null) flags.push("confidence_unavailable");
  else if (confidence < 65) flags.push("low_confidence");
  if (fields.expiryDate && fields.expiryDate < today.toISOString().slice(0, 10)) flags.push("expired_document");
  if (!fields.expiryDate) flags.push("expiry_not_detected");
  return { flags, requiresHumanReview: true, readable: !flags.includes("unreadable_or_insufficient_text") && !flags.includes("low_confidence"), expired: flags.includes("expired_document") };
}
