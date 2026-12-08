import { createHmac, timingSafeEqual } from "node:crypto";
import { int, oneOf, str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

const SCHEMES = ["chatfairy", "meta", "standard-webhooks"] as const;
type Scheme = (typeof SCHEMES)[number];

export type Verdict = { valid: boolean; reason: string };

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function fresh(timestamp: number, now: number, tolerance: number): boolean {
  return Number.isInteger(timestamp) && Math.abs(now - timestamp) <= tolerance;
}

/** ChatFairy: header `t=<unix>,v1=<hex>`, HMAC-SHA256 of `<t>.<raw body>`, key is the whsec_ secret as text. */
function chatfairy(secret: string, body: string, header: string, now: number, tolerance: number): Verdict {
  const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  const t = Number(parts.t);
  if (!parts.v1 || !Number.isInteger(t)) return { valid: false, reason: "Header must look like t=<unix seconds>,v1=<hex>." };
  if (!fresh(t, now, tolerance)) return { valid: false, reason: `Timestamp is more than ${tolerance} seconds from now (replay protection).` };
  const expected = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return safeEqual(expected, parts.v1) ? { valid: true, reason: "Signature matches." } : { valid: false, reason: "Signature does not match. Check the secret and that body is the raw request body." };
}

/** Meta's own webhooks (WhatsApp Cloud API): header `sha256=<hex>`, HMAC-SHA256 of the raw body with the app secret. */
function meta(secret: string, body: string, header: string): Verdict {
  const hex = header.replace(/^sha256=/, "");
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  return safeEqual(expected, hex) ? { valid: true, reason: "Signature matches." } : { valid: false, reason: "Signature does not match. Use the app secret and the raw body." };
}

/** Standard Webhooks spec (standardwebhooks.com): signs `<id>.<timestamp>.<body>`, key is base64 after the whsec_ prefix, header lists `v1,<base64>` entries. */
function standardWebhooks(secret: string, body: string, header: string, id: string, timestamp: number, now: number, tolerance: number): Verdict {
  if (!fresh(timestamp, now, tolerance)) return { valid: false, reason: `Timestamp is more than ${tolerance} seconds from now (replay protection).` };
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
  const ok = header.split(" ").some((entry) => {
    const [version, sig] = entry.split(",", 2);
    return version === "v1" && sig !== undefined && safeEqual(expected, sig);
  });
  return ok ? { valid: true, reason: "Signature matches." } : { valid: false, reason: "No v1 signature matches. Check the secret, id, timestamp and raw body." };
}

export const verifyWebhookSignature: Tool = {
  name: "verify_webhook_signature",
  title: "Verify a webhook signature",
  description:
    "Checks the signature of a webhook request: ChatFairy (X-ChatFairy-Signature), Meta WhatsApp Cloud API (X-Hub-Signature-256) or the Standard Webhooks spec (webhook-signature). Pass the raw request body, the header and the signing secret. The secret is used only in this process and is never sent anywhere. Use a throwaway or test secret when pasting into a chat.",
  inputSchema: {
    type: "object",
    properties: {
      scheme: { type: "string", enum: [...SCHEMES], description: "Which signing scheme the sender uses." },
      secret: { type: "string", description: "The signing secret (whsec_... for ChatFairy, the app secret for Meta)." },
      body: { type: "string", description: "The raw request body, exactly as received." },
      signature: { type: "string", description: "The signature header value." },
      timestamp: { type: "integer", description: "Standard Webhooks only: the webhook-timestamp header (unix seconds)." },
      id: { type: "string", description: "Standard Webhooks only: the webhook-id header." },
      now: { type: "integer", description: "Unix seconds to treat as the current time. Defaults to the clock. For tests." },
      tolerance_seconds: { type: "integer", minimum: 1, default: 300, description: "How far the timestamp may be from now." },
    },
    required: ["scheme", "secret", "body", "signature"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const scheme: Scheme = oneOf(input, "scheme", SCHEMES);
    const secret = str(input, "secret", { required: true })!;
    const signature = str(input, "signature", { required: true })!;
    if (typeof input.body !== "string") throw new ToolError("'body' must be the raw request body as a string.");
    const body = input.body;
    const now = int(input, "now", { fallback: Math.floor(Date.now() / 1000) });
    const tolerance = int(input, "tolerance_seconds", { min: 1, fallback: 300 });
    if (scheme === "chatfairy") return chatfairy(secret, body, signature, now, tolerance);
    if (scheme === "meta") return meta(secret, body, signature);
    const id = str(input, "id", { required: true })!;
    if (input.timestamp === undefined) throw new ToolError("'timestamp' is required for standard-webhooks.");
    const timestamp = int(input, "timestamp", { fallback: 0 });
    return standardWebhooks(secret, body, signature, id, timestamp, now, tolerance);
  },
};
