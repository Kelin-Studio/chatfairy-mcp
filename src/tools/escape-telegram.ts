import { oneOf, str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

/** Telegram Bot API, MarkdownV2: these characters must be escaped with a backslash outside code. */
const MARKDOWN_V2 = /[_*[\]()~`>#+\-=|{}.!\\]/g;

export const escapeTelegram: Tool = {
  name: "escape_telegram_text",
  title: "Escape text for the Telegram Bot API",
  description:
    "Escapes plain text so Telegram shows it exactly as written, in MarkdownV2 (backslash before _ * [ ] ( ) ~ ` > # + - = | { } . !) or HTML (&lt; &gt; &amp;). Without it a reply containing a full stop or a dash makes sendMessage fail with 'can't parse entities'. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      text: { type: "string", description: "Plain text to send." },
      parse_mode: { type: "string", enum: ["MarkdownV2", "HTML"], description: "Default MarkdownV2." },
    },
    required: ["text"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const text = str(input, "text", { required: true, max: 100_000 })!;
    const mode = oneOf(input, "parse_mode", ["MarkdownV2", "HTML"] as const, "MarkdownV2");
    const escaped = mode === "HTML" ? text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") : text.replace(MARKDOWN_V2, "\\$&");
    return { parse_mode: mode, text: escaped, length: escaped.length, fits_one_message: escaped.length <= 4096 };
  },
};
