import { instant } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

const WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * WhatsApp customer service window: after a customer's last message you may send
 * free-form replies for 24 hours. After that only approved templates can start the chat again.
 */
export const checkServiceWindow: Tool = {
  name: "check_service_window",
  title: "Check the WhatsApp 24-hour window",
  description:
    "Says whether you can still send a free-form WhatsApp reply to a customer, given the time of their last message. After 24 hours only an approved template can be sent. Give 'now' for a repeatable answer, or leave it out to use the clock. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      last_customer_message_at: { type: "string", description: "When the customer last wrote, ISO 8601 with a zone, e.g. 2026-12-10T15:00:00+08:00." },
      now: { type: "string", description: "Current time, ISO 8601 with a zone. Defaults to the clock." },
    },
    required: ["last_customer_message_at"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const last = instant(input, "last_customer_message_at", { required: true })!;
    const now = instant(input, "now") ?? Date.now();
    const expires = last + WINDOW_MS;
    const open = now >= last && now < expires;
    return {
      window_open: open,
      expires_at: new Date(expires).toISOString(),
      minutes_left: open ? Math.floor((expires - now) / 60000) : 0,
      can_send_free_form: open,
      advice: open
        ? "You can reply with free-form text, media and interactive messages until the window closes."
        : now < last
          ? "The last message is in the future. Check the time zone."
          : "The window is closed. Send an approved template, or wait for the customer to write again.",
    };
  },
};
