import "server-only";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { BUSINESS } from "@/lib/catalog";

export const AGREEMENT_VERSION = "rent2go-operational-v1";
const terms = [
  "The renter confirms that submitted identity and license information is accurate and current.",
  "The vehicle may be used only for the approved dates, route, purpose, and authorized driver arrangement.",
  "The renter must follow traffic laws, protect the vehicle, and report incidents, damage, or material schedule changes promptly.",
  "Charges shown in the approved booking, including any security deposit, delivery fee, documented damage, extension, or other authorized adjustment, are recorded against the booking.",
  "Pre-rental and post-rental condition reports, photographs, mileage, fuel readings, and GPS events may be used to document the service and resolve disputes.",
  "VSME will process personal information only for legitimate booking, identity verification, safety, payment, legal, and operational purposes described in the privacy notice.",
];

function wrap(text: string, max = 86) {
  const words = text.split(" "); const lines: string[] = []; let line = "";
  for (const word of words) { const next = line ? `${line} ${word}` : word; if (next.length > max) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line); return lines;
}

export async function createAgreementPdf(input: { reference: string; renterName: string; renterEmail: string; kind: string; startDate: string; endDate: string; totalAmountCents: number; itemDescription: string; pickup: string }) {
  const pdf = await PDFDocument.create(); const regular = await pdf.embedFont(StandardFonts.Helvetica); const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595.28, 841.89]); let y = 788;
  const draw = (text: string, size = 10, x = 54, font = regular, color = rgb(.15, .22, .19)) => { page.drawText(text, { x, y, size, font, color }); y -= size + 7; };
  const ensure = (height = 70) => { if (y < height) { page = pdf.addPage([595.28, 841.89]); y = 788; } };
  draw("RENT2GO RENTAL / TOUR SERVICE AGREEMENT", 16, 54, bold, rgb(.09, .28, .22)); draw(BUSINESS.name, 10, 54, bold); draw(`${BUSINESS.address} | ${BUSINESS.phone} | ${BUSINESS.email}`, 8); y -= 12;
  draw(`Agreement version: ${AGREEMENT_VERSION}`, 8); draw(`Booking reference: ${input.reference}`, 11, 54, bold); draw(`Customer: ${input.renterName} <${input.renterEmail}>`); draw(`Service: ${input.kind} - ${input.itemDescription}`); draw(`Schedule: ${input.startDate} to ${input.endDate}`); draw(`Pickup / route: ${input.pickup}`); draw(`Approved booking total: PHP ${(input.totalAmountCents / 100).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`, 10, 54, bold); y -= 18;
  draw("SERVICE TERMS", 11, 54, bold);
  terms.forEach((term, index) => { ensure(); wrap(`${index + 1}. ${term}`).forEach((line) => draw(line, 9)); y -= 5; });
  ensure(150); y -= 12; draw("ELECTRONIC CONSENT", 11, 54, bold); wrap("By applying an electronic signature, the authenticated customer confirms that they reviewed this agreement, intend to sign it, and consent to electronic records and signatures. The system records the signer, time, agreement version, document hash, and security metadata.").forEach((line) => draw(line, 9));
  y -= 36; page.drawLine({ start: { x: 54, y }, end: { x: 270, y }, thickness: 1, color: rgb(.25,.35,.31) }); page.drawLine({ start: { x: 325, y }, end: { x: 541, y }, thickness: 1, color: rgb(.25,.35,.31) }); y -= 16; page.drawText("Customer signature", { x: 54, y, size: 8, font: regular }); page.drawText("VSME authorized representative", { x: 325, y, size: 8, font: regular });
  return pdf.save();
}

export async function applySignatureToPdf(bytes: Uint8Array, signaturePng: Uint8Array, signerName: string, signedAt: Date) {
  const pdf = await PDFDocument.load(bytes); const page = pdf.getPages().at(-1)!; const signature = await pdf.embedPng(signaturePng); const font = await pdf.embedFont(StandardFonts.Helvetica);
  const ratio = signature.width / signature.height; const height = Math.min(54, signature.height); const width = Math.min(200, height * ratio);
  page.drawImage(signature, { x: 58, y: 65, width, height }); page.drawText(`Signed by ${signerName} on ${signedAt.toISOString()}`, { x: 54, y: 44, size: 7.5, font, color: rgb(.15,.22,.19) });
  return pdf.save();
}
