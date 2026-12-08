import { timingSafeEqual } from "node:crypto";
import { str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Meta's webhook subscription handshake: GET with hub.mode=subscribe, hub.verify_token, hub.challenge.
 * If the token matches, answer 200 and put the challenge, unchanged, in the body. Otherwise 403.
 */
export const metaVerifyChallenge: Tool = {
  name: "answer_meta_webhook_challenge",
  title: "Answer Meta's webhook verification request",
  description:
    "Works out the reply your webhook must give when Meta first checks it (the GET with hub.mode, hub.verify_token and hub.challenge). Returns the status code and body to send: 200 with the challenge when the token matches, 403 when it does not. Compares in constant time. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      mode: { type: "string", description: "The hub.mode query value." },
      token: { type: "string", description: "The hub.verify_token query value." },
      challenge: { type: "string", description: "The hub.challenge query value." },
      expected_token: { type: "string", description: "The verify token you set in the Meta app dashboard." },
    },
    required: ["mode", "token", "challenge", "expected_token"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const mode = str(input, "mode", { required: true })!;
    const token = str(input, "token", { required: true })!;
    const challenge = str(input, "challenge", { required: true })!;
    const expected = str(input, "expected_token", { required: true })!;
    if (mode !== "subscribe") return { status: 403, body: "Forbidden", reason: "hub.mode must be 'subscribe'." };
    if (!same(token, expected)) return { status: 403, body: "Forbidden", reason: "The verify token does not match." };
    return { status: 200, body: challenge, content_type: "text/plain", reason: "Token matches. Return the challenge as plain text, unchanged." };
  },
};
