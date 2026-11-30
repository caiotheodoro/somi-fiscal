/**
 * Public entry points. Everything runs in the caller's JavaScript context:
 * this module performs no network I/O, no storage writes and no logging, and
 * the raw XML is never placed in a result, warning or error.
 */
import { domToXNode, getPlatformDomParser, type DomParserLike } from "./dom-adapter";
import { extractNfe } from "./extract";
import { messageFor, NfeReject, resolveLimits } from "./limits";
import type { NfeErrorCode, NfeLimits, NfeParseResult } from "./types";
import { preflight, scanXml } from "./xml-scan";

export interface ParseOptions {
  /** May only tighten the defaults. */
  limits?: Partial<NfeLimits>;
  /**
   * "auto" (default): scanner always; DOMParser cross-check when the platform has one.
   * "scanner": scanner only. An explicit `DomParserLike` forces the cross-check with it.
   */
  crossCheck?: "auto" | "scanner" | DomParserLike;
}

function fail(code: NfeErrorCode): NfeParseResult {
  return { ok: false, error: { code, message: messageFor(code) } };
}

/** Stable serialisation: key order is fixed by the extractor, so plain JSON suffices. */
function fingerprint(v: unknown): string {
  return JSON.stringify(v);
}

export function parseNfeXml(xml: string, options: ParseOptions = {}): NfeParseResult {
  try {
    if (options === null || typeof options !== "object") options = {};
    const limits = resolveLimits(options.limits);
    const tree = scanXml(xml, limits);
    const primary = extractNfe(tree, limits);

    const mode = options.crossCheck === undefined ? "auto" : options.crossCheck;
    const dom = mode === "scanner" ? null : mode === "auto" ? getPlatformDomParser() : mode;
    if (dom === null) return { ok: true, summary: primary.summary, warnings: primary.warnings, engine: "scanner" };

    // Hand DOMParser exactly the text the scanner accepted (BOM stripped, line endings normalised).
    const second = extractNfe(domToXNode(preflight(xml, limits), dom, limits), limits);
    if (fingerprint(second.summary) !== fingerprint(primary.summary)) return fail("PARSER_DISAGREEMENT");
    return { ok: true, summary: primary.summary, warnings: primary.warnings, engine: "scanner+dom" };
  } catch (e) {
    // Never surface arbitrary exception text: it could quote the document.
    return fail(e instanceof NfeReject ? e.code : "MALFORMED");
  }
}

/** Strict UTF-8 decoding of raw bytes, then `parseNfeXml`. UTF-16/32 and invalid UTF-8 are rejected. */
export function parseNfeBytes(bytes: Uint8Array, options: ParseOptions = {}): NfeParseResult {
  // Tag check instead of `instanceof`, so a Uint8Array from another realm (iframe, worker) is accepted.
  if (Object.prototype.toString.call(bytes) !== "[object Uint8Array]") return fail("READ_FAILED");
  let limits: NfeLimits;
  try {
    limits = resolveLimits(options === null ? undefined : options.limits);
  } catch {
    return fail("MALFORMED");
  }
  if (bytes.byteLength === 0) return fail("EMPTY");
  if (bytes.byteLength > limits.maxBytes) return fail("TOO_LARGE");
  const b0 = bytes[0];
  const b1 = bytes[1];
  if ((b0 === 0xfe && b1 === 0xff) || (b0 === 0xff && b1 === 0xfe) || b0 === 0x00 || b1 === 0x00) return fail("FORBIDDEN_ENCODING");
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return fail("FORBIDDEN_ENCODING");
  }
  return parseNfeXml(text, options);
}

/** Structural `File`/`Blob` subset, so this works with drag-and-drop, `<input type=file>` and tests. */
export interface FileLike {
  size: number;
  name?: string;
  type?: string;
  arrayBuffer(): Promise<ArrayBuffer>;
}

const XML_MIME = new Set(["", "text/xml", "application/xml", "application/octet-stream"]);

/**
 * Reads a user-selected file locally. Size is checked BEFORE any byte is read,
 * so an oversized file is never loaded into memory.
 */
export async function readNfeFile(file: FileLike, options: ParseOptions = {}): Promise<NfeParseResult> {
  let limits: NfeLimits;
  try {
    limits = resolveLimits(options === null ? undefined : options.limits);
  } catch {
    return fail("MALFORMED");
  }
  if (!file || typeof file.size !== "number" || typeof file.arrayBuffer !== "function") return fail("READ_FAILED");
  if (file.size === 0) return fail("EMPTY");
  if (file.size > limits.maxBytes) return fail("TOO_LARGE");
  if (typeof file.name === "string" && file.name !== "" && !/\.xml$/i.test(file.name)) return fail("FILE_TYPE");
  if (typeof file.type === "string" && !XML_MIME.has(file.type.toLowerCase().split(";")[0].trim())) return fail("FILE_TYPE");
  let buf: ArrayBuffer;
  try {
    buf = await file.arrayBuffer();
  } catch {
    return fail("READ_FAILED");
  }
  return parseNfeBytes(new Uint8Array(buf), options);
}
