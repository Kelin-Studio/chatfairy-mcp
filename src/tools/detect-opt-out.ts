import { str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

/** Whole-message keywords. Matching is on the full trimmed message so "please don't stop" does not count. */
const OPT_OUT = [
  "stop", "stop all", "unsubscribe", "cancel", "end", "quit", "optout", "opt out", "opt-out", "remove me", "no more messages",
  "berhenti", "henti", "batal", "tidak mahu lagi", // Malay, Indonesian
  "退订", "取消订阅", "停止", "不要再发", "td", // Chinese ("td" is the usual SMS reply)
  "baja", "cancelar suscripción", "parar", // Spanish, Portuguese
  "tigil", // Filipino
];
const OPT_IN = ["start", "subscribe", "unstop", "opt in", "opt-in", "yes subscribe", "订阅", "mula", "sertai"];

const clean = (s: string) => s.trim().toLowerCase().replace(/[.!?。！？\s]+$/g, "").replace(/\s+/g, " ");

export const detectOptOut: Tool = {
  name: "detect_opt_out",
  title: "Detect an unsubscribe or opt-in message",
  description:
    "Checks whether a customer's message is a request to stop (STOP, UNSUBSCRIBE, 退订, berhenti and similar) or to start again (START, SUBSCRIBE). Matches the whole message only, so a sentence that merely contains 'stop' is not treated as an opt-out. Use it before sending marketing messages. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: { message: { type: "string", description: "The customer's message." } },
    required: ["message"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const message = str(input, "message", { required: true, max: 2000 })!;
    const c = clean(message);
    const out = OPT_OUT.find((k) => k === c);
    const inn = OPT_IN.find((k) => k === c);
    return {
      intent: out ? "opt_out" : inn ? "opt_in" : "none",
      matched: out ?? inn ?? null,
      advice: out
        ? "Stop all marketing messages to this number, record the time, and send one short confirmation."
        : inn
          ? "Record the opt-in with the time and wording before sending marketing messages."
          : "Not an opt-out or opt-in. A longer message such as 'please stop sending offers' still needs a human or model to read it.",
    };
  },
};
