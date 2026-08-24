import { describe, expect, it } from "vitest";
import { assessOcrResult, extractDocumentFields } from "@/lib/document-ocr";

describe("document OCR extraction", () => {
  it("extracts labeled fields while keeping human review mandatory", () => {
    const fields = extractDocumentFields("DRIVER LICENSE\nFull Name: THIRENE SAMPLE\nLicense No: N01-23-456789\nExpiration Date: 12/31/2030", "drivers_license");
    expect(fields.fullName).toBe("THIRENE SAMPLE"); expect(fields.licenseNumber).toBe("N01-23-456789"); expect(fields.expiryDate).toBe("2030-12-31");
    expect(assessOcrResult("A".repeat(80), 92, fields, new Date("2026-01-01T00:00:00Z")).requiresHumanReview).toBe(true);
  });
  it("flags expired and low-confidence scans", () => {
    const fields = extractDocumentFields("VALID ID\nExpiration: 01/01/2020\nSome additional visible document text for assessment", "valid_id");
    expect(assessOcrResult("A".repeat(80), 42, fields, new Date("2026-01-01T00:00:00Z")).flags).toEqual(expect.arrayContaining(["low_confidence", "expired_document"]));
  });
});

\n