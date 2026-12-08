import { str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";
import { parsePhone } from "./format-e164.ts";

export const waLink: Tool = {
  name: "make_whatsapp_link",
  title: "Make a click-to-chat WhatsApp link",
  description:
    "Builds a wa.me link that opens a WhatsApp chat with a business number, with an optional message already typed in. Use it for website buttons, QR codes, email signatures and ads. Runs on your machine and sends nothing.",
  inputSchema: {
    type: "object",
    properties: {
      phone: { type: "string", description: "The WhatsApp number, with + or with default_country." },
      default_country: { type: "string", description: "Two-letter country code for numbers without +." },
      message: { type: "string", description: "Text typed into the chat box for the customer. Up to 1,000 characters." },
    },
    required: ["phone"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const phone = str(input, "phone", { required: true, max: 40 })!;
    const message = str(input, "message", { max: 1000 });
    const parsed = parsePhone(phone, str(input, "default_country", { max: 2 }));
    if (!parsed.valid || !parsed.e164) throw new ToolError(parsed.reason ?? "Not a valid phone number.");
    const digits = parsed.e164.slice(1);
    const link = message ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : `https://wa.me/${digits}`;
    return { link, e164: parsed.e164, message: message ?? null };
  },
};
