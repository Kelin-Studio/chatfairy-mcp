import { int, str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

/**
 * Splits a document into pieces for a knowledge base: at headings first, then paragraphs,
 * never mid-sentence unless one sentence is longer than the limit. Each piece after the first
 * starts with the last `overlap` characters of the one before, cut at a word boundary.
 */
export function chunkText(text: string, max: number, overlap: number): { heading: string | null; text: string }[] {
  const sections: { heading: string | null; body: string }[] = [];
  let heading: string | null = null;
  let body: string[] = [];
  const flush = () => {
    const b = body.join("\n").trim();
    if (b) sections.push({ heading, body: b });
    body = [];
  };
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const h = /^#{1,6}\s+(.+?)\s*$/.exec(line);
    if (h) {
      flush();
      heading = h[1]!;
    } else body.push(line);
  }
  flush();

  const out: { heading: string | null; text: string }[] = [];
  for (const s of sections) {
    const paragraphs = s.body.split(/\n{2,}/).flatMap((p) => (p.length <= max ? [p] : p.match(/[^.!?。！？\n]+[.!?。！？]*\s*|\S+/g) ?? [p]));
    let cur = "";
    const push = () => {
      if (cur.trim()) out.push({ heading: s.heading, text: cur.trim() });
    };
    for (const p of paragraphs) {
      if (cur && cur.length + p.length + 2 > max) {
        push();
        const tail = cur.slice(-overlap);
        cur = overlap > 0 ? tail.slice(tail.indexOf(" ") + 1) + "\n\n" : "";
      }
      cur = cur ? `${cur}${cur.endsWith("\n\n") ? "" : "\n\n"}${p}` : p;
      while (cur.length > max) {
        out.push({ heading: s.heading, text: cur.slice(0, max).trim() });
        cur = cur.slice(max - overlap);
      }
    }
    push();
  }
  return out;
}

export const chunkKnowledgeText: Tool = {
  name: "chunk_knowledge_text",
  title: "Split a document into knowledge base chunks",
  description:
    "Splits a long document (Markdown or plain text) into pieces of at most N characters for a bot's knowledge base, cutting at headings and paragraphs, keeping each piece's heading, with optional overlap between pieces. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      text: { type: "string" },
      max_chars: { type: "integer", minimum: 200, maximum: 8000, description: "Largest piece. Default 1,000." },
      overlap_chars: { type: "integer", minimum: 0, maximum: 500, description: "Characters repeated at the start of the next piece. Default 100." },
    },
    required: ["text"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const text = str(input, "text", { required: true, max: 2_000_000 })!;
    const max = int(input, "max_chars", { min: 200, max: 8000, fallback: 1000 });
    const overlap = Math.min(int(input, "overlap_chars", { min: 0, max: 500, fallback: 100 }), Math.floor(max / 2));
    const chunks = chunkText(text, max, overlap).map((c, i) => ({ index: i, heading: c.heading, length: c.text.length, text: c.text }));
    return { count: chunks.length, max_chars: max, overlap_chars: overlap, chunks };
  },
};
