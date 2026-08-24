import { describe, expect, it } from "vitest";

import { parseOcrSpaceResponse } from "@/lib/ocr-space";

describe("OCR.Space response handling", () => {
  it("combines successful PDF pages without fabricating confidence", () => {
    expect(parseOcrSpaceResponse({
      OCRExitCode: 1,
      ParsedResults: [
        { FileParseExitCode: 1, ParsedText: "Name: Rina Mercado" },
        { FileParseExitCode: 1, ParsedText: "Expiry: 2030-08-24" },
      ],
      ProcessingTimeInMilliseconds: "712",
    })).toEqual({ text: "Name: Rina Mercado\n\nExpiry: 2030-08-24", pagesProcessed: 2, partial: false, processingTimeMs: 712 });
  });

  it("surfaces provider failures", () => {
    expect(() => parseOcrSpaceResponse({ OCRExitCode: 4, IsErroredOnProcessing: true, ErrorMessage: ["Invalid API key"] })).toThrow("Invalid API key");
  });
});
