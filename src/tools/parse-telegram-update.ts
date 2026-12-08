import { str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

type Obj = Record<string, any>;

export const parseTelegramUpdate: Tool = {
  name: "parse_telegram_update",
  title: "Read a Telegram bot update",
  description:
    "Flattens a Telegram Bot API update (what Telegram posts to your webhook) into: chat id, sender, message text or caption, kind of content, slash command and its argument, the /start deep-link payload, and button presses. Pass the JSON body. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: { update: { type: "string", description: "The update, as JSON text." } },
    required: ["update"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const raw = str(input, "update", { required: true, max: 1_000_000 })!;
    let u: Obj;
    try {
      u = JSON.parse(raw);
    } catch {
      throw new ToolError("'update' is not valid JSON.");
    }
    if (typeof u.update_id !== "number") throw new ToolError("This is not a Telegram update (no update_id).");
    const cb: Obj | undefined = u.callback_query;
    const m: Obj | undefined = u.message ?? u.edited_message ?? u.channel_post ?? cb?.message;
    const from: Obj | undefined = cb?.from ?? m?.from;
    const text: string | null = cb ? (cb.data ?? null) : (m?.text ?? m?.caption ?? null);
    const kinds = ["photo", "voice", "audio", "video", "document", "sticker", "location", "contact", "video_note", "animation"];
    const kind = cb ? "button_press" : m?.text !== undefined ? "text" : (kinds.find((k) => m?.[k] !== undefined) ?? "other");
    const command = !cb && typeof m?.text === "string" ? /^\/([A-Za-z0-9_]{1,32})(?:@([A-Za-z0-9_]+))?(?:\s+([\s\S]*))?$/.exec(m.text) : null;
    return {
      update_id: u.update_id,
      event: u.edited_message ? "edited_message" : u.channel_post ? "channel_post" : cb ? "callback_query" : m ? "message" : Object.keys(u).find((k) => k !== "update_id") ?? "unknown",
      chat_id: m?.chat?.id ?? null,
      chat_type: m?.chat?.type ?? null,
      message_id: m?.message_id ?? null,
      sent_at: m?.date ? new Date(m.date * 1000).toISOString() : null,
      from: from ? { id: from.id, name: [from.first_name, from.last_name].filter(Boolean).join(" "), username: from.username ?? null, language: from.language_code ?? null, is_bot: from.is_bot === true } : null,
      kind,
      text,
      command: command ? { name: command[1], bot: command[2] ?? null, argument: command[3]?.trim() || null } : null,
      start_payload: command && command[1] === "start" ? command[3]?.trim() || null : null,
      callback_query_id: cb?.id ?? null,
    };
  },
};
