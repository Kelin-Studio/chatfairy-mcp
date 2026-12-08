import { createHmac } from "node:crypto";
import { int, oneOf, str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

export const signWebhook: Tool = {
  name: "sign_webhook_payload",
  title: "Sign a test webhook payload",
  description:
    "Produces the signature headers a webhook sender would add, so you can test your own endpoint: ChatFairy (X-ChatFairy-Signature), Meta (X-Hub-Signature-256) or Standard Webhooks (webhook-id, webhook-timestamp, webhook-signature). Use test secrets only. The result verifies with verify_webhook_signature. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      scheme: { type: "string", enum: ["chatfairy", "meta", "standard-webhooks"] },
      secret: { type: "string", description: "A test signing secret. whsec_ prefix for standard-webhooks (base64 after it)." },
      body: { type: "string", description: "The exact request body." },
      timestamp: { type: "integer", description: "Unix seconds. Default: the clock." },
      message_id: { type: "string", description: "standard-webhooks only: the webhook-id. Default msg_test." },
    },
    required: ["scheme", "secret", "body"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const scheme = oneOf(input, "scheme", ["chatfairy", "meta", "standard-webhooks"] as const);
    const secret = str(input, "secret", { required: true })!;
    const body = str(input, "body", { required: true, max: 1_000_000 })!;
    const t = int(input, "timestamp", { min: 0, fallback: Math.floor(Date.now() / 1000) });
    if (scheme === "meta") {
      return { headers: { "X-Hub-Signature-256": `sha256=${createHmac("sha256", secret).update(body).digest("hex")}` } };
    }
    if (scheme === "chatfairy") {
      return { headers: { "X-ChatFairy-Signature": `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}` } };
    }
    const id = str(input, "message_id", { max: 200 }) ?? "msg_test";
    const key = secret.startsWith("whsec_") ? secret.slice(6) : secret;
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(key)) throw new ToolError("A standard-webhooks secret must be base64 after the whsec_ prefix.");
    const sig = createHmac("sha256", Buffer.from(key, "base64")).update(`${id}.${t}.${body}`).digest("base64");
    return { headers: { "webhook-id": id, "webhook-timestamp": String(t), "webhook-signature": `v1,${sig}` } };
  },
};
