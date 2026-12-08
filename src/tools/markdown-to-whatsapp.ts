import { str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

/**
 * WhatsApp's own markup: *bold*, _italic_, ~strike~, `code`, ```block```, "- " lists, "> " quotes.
 * AI models write Markdown (**bold**, # headings, [text](url)). WhatsApp shows those symbols as plain text.
 */
export function markdownToWhatsapp(md: string): string {
  const keep: string[] = [];
  const stash = (s: string) => `\u0000${keep.push(s) - 1}\u0000`;
  let t = md.replace(/\r\n?/g, "\n");
  t = t.replace(/```[\s\S]*?```/g, stash);
  t = t.replace(/`[^`\n]+`/g, stash);
  t = t.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, (_m, label: string, url: string) => (label === url ? url : `${label} (${url})`));
  t = t.replace(/^#{1,6}\s+(.+?)\s*#*$/gm, (_m, h: string) => stash(`*${h.replace(/\*+/g, "")}*`));
  t = t.replace(/\*\*\*(.+?)\*\*\*/g, (_m, s: string) => stash(`*_${s}_*`));
  t = t.replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_m, a: string | undefined, b: string | undefined) => stash(`*${a ?? b}*`));
  t = t.replace(/~~(.+?)~~/g, "~$1~");
  t = t.replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?![*\w])/g, "$1_$2_");
  t = t.replace(/^(\s*)[*+]\s+/gm, "$1- ");
  t = t.replace(/^[-*_]{3,}$/gm, "");
  t = t.replace(/\n{3,}/g, "\n\n");
  t = t.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => keep[Number(i)]!);
  return t.trim();
}

export const markdownToWhatsappTool: Tool = {
  name: "markdown_to_whatsapp",
  title: "Convert Markdown to WhatsApp formatting",
  description:
    "Rewrites Markdown (**bold**, # headings, [links](url), * bullets) into WhatsApp formatting (*bold*, _italic_, ~strike~, plain links, - bullets). Use it on AI replies before sending them to WhatsApp, which would otherwise show the raw symbols. Code blocks are kept. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: { markdown: { type: "string", description: "Markdown text." } },
    required: ["markdown"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const md = str(input, "markdown", { required: true, max: 100_000 })!;
    const text = markdownToWhatsapp(md);
    return { text, length: text.length };
  },
};
