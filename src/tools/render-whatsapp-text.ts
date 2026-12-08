import { oneOf, str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Inline WhatsApp markup on one already-escaped line. Pairs must hug their text, as in WhatsApp. */
function inline(line: string, html: boolean): string {
  const wrap = (tag: string) => (_m: string, a: string, s: string) => (html ? `${a}<${tag}>${s}</${tag}>` : `${a}${s}`);
  let t = line;
  t = t.replace(/(^|[^`])`([^`\n]+)`/g, (_m, a: string, s: string) => (html ? `${a}<code>${s}</code>` : `${a}${s}`));
  t = t.replace(/(^|[\s(])\*(?!\s)([^*\n]+?)(?<!\s)\*(?=$|[\s).,!?:;])/g, wrap("b"));
  t = t.replace(/(^|[\s(])_(?!\s)([^_\n]+?)(?<!\s)_(?=$|[\s).,!?:;])/g, wrap("i"));
  t = t.replace(/(^|[\s(])~(?!\s)([^~\n]+?)(?<!\s)~(?=$|[\s).,!?:;])/g, wrap("s"));
  return t;
}

export function renderWhatsapp(text: string, html: boolean): string {
  const blocks: string[] = [];
  const src = text.replace(/\r\n?/g, "\n").replace(/```\n?([\s\S]*?)```/g, (_m, code: string) => {
    blocks.push(html ? `<pre>${escapeHtml(code.replace(/\n$/, ""))}</pre>` : code.replace(/\n$/, ""));
    return `\u0000${blocks.length - 1}\u0000`;
  });
  const out = src.split("\n").map((raw) => {
    const line = html ? escapeHtml(raw) : raw;
    const quote = /^(?:&gt;|>)\s?(.*)$/.exec(line);
    if (quote) return html ? `<blockquote>${inline(quote[1]!, true)}</blockquote>` : inline(quote[1]!, false);
    return inline(line, html);
  });
  let result = out.join(html ? "<br>\n" : "\n");
  result = result.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => blocks[Number(i)]!);
  return result;
}

export const renderWhatsappText: Tool = {
  name: "render_whatsapp_text",
  title: "Preview WhatsApp formatting as HTML or plain text",
  description:
    "Shows how a WhatsApp message with *bold*, _italic_, ~strike~, `code`, ```code blocks``` and > quotes will look, as safe HTML (everything else escaped) or as plain text with the symbols removed. Use it for previews, dashboards and email copies of chats. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      text: { type: "string", description: "A message written with WhatsApp formatting." },
      format: { type: "string", enum: ["html", "plain"], description: "Default html." },
    },
    required: ["text"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const text = str(input, "text", { required: true, max: 100_000 })!;
    const format = oneOf(input, "format", ["html", "plain"] as const, "html");
    return { format, output: renderWhatsapp(text, format === "html") };
  },
};
