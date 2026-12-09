import { NextResponse } from "next/server";

const MAX_MULTIPLAYER_REQUEST_BODY_BYTES = 8 * 1024;

type JsonRequestError = "invalid_request" | "request_too_large";
type JsonRequestResult = { ok: true; value: unknown } | { ok: false; reason: JsonRequestError };
type JsonObjectRequestResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; response: NextResponse };

/** Read a small JSON body without buffering an attacker-controlled payload in full. */
async function readMultiplayerJsonRequest(request: Request): Promise<JsonRequestResult> {
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) return { ok: false, reason: "invalid_request" };
    if (Number(contentLength) > MAX_MULTIPLAYER_REQUEST_BODY_BYTES) {
      await request.body?.cancel().catch(() => undefined);
      return { ok: false, reason: "request_too_large" };
    }
  }

  if (!request.body) return { ok: false, reason: "invalid_request" };

  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_MULTIPLAYER_REQUEST_BODY_BYTES);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > MAX_MULTIPLAYER_REQUEST_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: "request_too_large" };
      }
      bytes.set(value, length);
      length += value.byteLength;
    }

    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length));
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, reason: "invalid_request" };
  } finally {
    reader.releaseLock();
  }
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function multiplayerJsonRequestError(reason: JsonRequestError): NextResponse {
  return NextResponse.json(
    { error: reason },
    {
      status: reason === "request_too_large" ? 413 : 400,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function readMultiplayerJsonObjectRequest(
  request: Request,
): Promise<JsonObjectRequestResult> {
  const parsed = await readMultiplayerJsonRequest(request);
  if (!parsed.ok) {
    return { ok: false, response: multiplayerJsonRequestError(parsed.reason) };
  }
  if (!isJsonObject(parsed.value)) {
    return { ok: false, response: multiplayerJsonRequestError("invalid_request") };
  }
  return { ok: true, value: parsed.value };
}
