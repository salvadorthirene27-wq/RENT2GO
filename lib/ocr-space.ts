export type OcrSpacePage = {
  ParsedText?: string | null;
  FileParseExitCode?: number | string;
  ErrorMessage?: string | null;
  ErrorDetails?: string | null;
};

export type OcrSpaceResponse = {
  ParsedResults?: OcrSpacePage[];
  OCRExitCode?: number | string;
  IsErroredOnProcessing?: boolean;
  ErrorMessage?: string | string[] | null;
  ErrorDetails?: string | string[] | null;
  ProcessingTimeInMilliseconds?: string;
};

function message(value: string | string[] | null | undefined) {
  return Array.isArray(value) ? value.filter(Boolean).join(" ") : value || "";
}

export function parseOcrSpaceResponse(result: OcrSpaceResponse) {
  const pages = result.ParsedResults || [];
  const pageErrors = pages
    .filter((page) => Number(page.FileParseExitCode) !== 1)
    .map((page) => page.ErrorMessage || page.ErrorDetails)
    .filter((value): value is string => Boolean(value));
  const error = [message(result.ErrorMessage), message(result.ErrorDetails), ...pageErrors].filter(Boolean).join(" ").slice(0, 500);
  const text = pages.map((page) => page.ParsedText?.trim() || "").filter(Boolean).join("\n\n");
  const exitCode = Number(result.OCRExitCode || 0);

  if (result.IsErroredOnProcessing || exitCode >= 3) throw new Error(error || "OCR.Space could not process this document.");
  if (!text) throw new Error(error || "OCR.Space did not detect readable text in this document.");

  return {
    text,
    pagesProcessed: pages.filter((page) => page.ParsedText?.trim()).length,
    partial: exitCode === 2 || pageErrors.length > 0,
    processingTimeMs: Number(result.ProcessingTimeInMilliseconds || 0) || null,
  };
}

export async function extractWithOcrSpace(input: { bytes: Uint8Array; contentType: string; filename: string }) {
  const apiKey = process.env.OCR_SPACE_API_KEY;
  if (!apiKey) throw new Error("OCR.Space is not configured.");

  const bytes = new Uint8Array(input.bytes.byteLength);
  bytes.set(input.bytes);
  const form = new FormData();
  form.set("file", new Blob([bytes.buffer], { type: input.contentType }), input.filename);
  form.set("language", process.env.OCR_SPACE_LANGUAGE || "auto");
  form.set("OCREngine", process.env.OCR_SPACE_ENGINE || "2");
  form.set("detectOrientation", "true");
  form.set("scale", "true");
  form.set("isOverlayRequired", "false");

  const endpoint = process.env.OCR_SPACE_API_URL || "https://api.ocr.space/parse/image";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { apikey: apiKey },
    body: form,
    signal: AbortSignal.timeout(60_000),
  });
  let result: OcrSpaceResponse;
  try {
    result = await response.json() as OcrSpaceResponse;
  } catch {
    throw new Error(`OCR.Space returned an invalid response (${response.status}).`);
  }
  if (!response.ok) throw new Error(message(result.ErrorMessage) || `OCR.Space request failed (${response.status}).`);
  return parseOcrSpaceResponse(result);
}
