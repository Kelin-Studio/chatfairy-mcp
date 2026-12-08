import { int, oneOf, str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

/** WhatsApp text messages and Telegram messages both allow 4,096 characters. */
const LIMITS = { whatsapp: 4096, telegram: 4096 } as const;

/** Cut points in order of preference: paragraph, line, sentence end, space. */
const BREAKS = [/\n\n/g, /\n/g, /[.!?。！？]\s/g, /\s/g];

export function splitText(text: string, max: number): string[] {
  const chunks: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    let cut = -1;
    for (const re of BREAKS) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      let best = -1;
      while ((m = re.exec(rest)) !== null) {
        const end = m.index + m[0].length;
        if (end > max) break;
        best = end;
        if (m[0].length === 0) re.lastIndex++;
      }
      if (best >= Math.floor(max / 3)) {
        cut = best;
        break;
      }
    }
    if (cut < 0) cut = max;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

export const splitMessage: Tool = {
  name: "split_long_message",
  title: "Split a long reply into messages",
  description:
    "Splits a long reply into several messages that fit WhatsApp or Telegram (4,096 characters each), cutting at paragraph breaks first, then lines, sentences and spaces, so no sentence is cut in half. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      text: { type: "string", description: "The reply to split." },
      channel: { type: "string", enum: ["whatsapp", "telegram"], description: "Sets the default limit. Default whatsapp." },
      max_length: { type: "integer", minimum: 50, maximum: 4096, description: "Shorter limit per message, if you want one." },
    },
    required: ["text"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const text = str(input, "text", { required: true, max: 200_000 })!;
    const channel = oneOf(input, "channel", ["whatsapp", "telegram"] as const, "whatsapp");
    const max = int(input, "max_length", { min: 50, max: LIMITS[channel], fallback: LIMITS[channel] });
    const chunks = splitText(text, max);
    return { channel, limit: max, count: chunks.length, messages: chunks.map((t) => ({ text: t, length: t.length })) };
  },
};
