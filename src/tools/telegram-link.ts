import { oneOf, str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

export const telegramLink: Tool = {
  name: "make_telegram_link",
  title: "Make a Telegram bot deep link",
  description:
    "Builds a t.me link that opens your Telegram bot, optionally with a /start payload (up to 64 characters of A to Z, a to z, 0 to 9, underscore and hyphen) so you know which campaign or page a customer came from. Can also add the bot to a group. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      bot_username: { type: "string", description: "The bot's username, with or without @. Telegram requires it to end in 'bot'." },
      payload: { type: "string", description: "Optional start parameter, up to 64 characters of A-Z a-z 0-9 _ -." },
      kind: { type: "string", enum: ["start", "startgroup"], description: "start opens a chat; startgroup lets the user pick a group to add the bot to. Default start." },
    },
    required: ["bot_username"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const name = str(input, "bot_username", { required: true, max: 40 })!.replace(/^@/, "");
    if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(name)) throw new ToolError("A Telegram username is 5 to 32 letters, digits or underscores, starting with a letter.");
    if (!/bot$/i.test(name)) throw new ToolError("A bot's username must end in 'bot'.");
    const payload = str(input, "payload");
    if (payload !== undefined && !/^[A-Za-z0-9_-]{1,64}$/.test(payload)) throw new ToolError("'payload' may only use A-Z, a-z, 0-9, _ and -, up to 64 characters.");
    const kind = oneOf(input, "kind", ["start", "startgroup"] as const, "start");
    const link = payload ? `https://t.me/${name}?${kind}=${payload}` : kind === "startgroup" ? `https://t.me/${name}?startgroup=` : `https://t.me/${name}`;
    return { link, bot: `@${name}`, payload: payload ?? null };
  },
};
