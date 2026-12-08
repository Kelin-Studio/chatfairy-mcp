import { oneOf, str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

/** Same limits as ChatFairy's FAQ fields, so every item returned can be added as is. */
const MAX_QUESTION = 500;
const MAX_ANSWER = 4000;
const MAX_CATEGORY = 60;

export type Faq = { question: string; answer: string; category?: string };
export type Result = { faqs: Faq[]; skipped: { item: number; reason: string }[]; duplicates: number };

/** Minimal RFC 4180 parser: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

function fromCsv(text: string): { question: string; answer: string; category?: string }[] {
  const rows = parseCsv(text);
  if (rows.length === 0) return [];
  const header = rows[0]!.map((h) => h.trim().toLowerCase());
  const named = header.includes("question") && header.includes("answer");
  const q = named ? header.indexOf("question") : 0;
  const a = named ? header.indexOf("answer") : 1;
  const c = named ? header.indexOf("category") : 2;
  return (named ? rows.slice(1) : rows).map((r) => ({ question: r[q]?.trim() ?? "", answer: r[a]?.trim() ?? "", category: c >= 0 ? r[c]?.trim() : undefined }));
}

/** Markdown: `Q: ... / A: ...` pairs, or a heading (or bold line) per question with the answer below it. */
function fromMarkdown(text: string): { question: string; answer: string }[] {
  const items: { question: string; answer: string }[] = [];
  let current: { question: string; lines: string[] } | null = null;
  const flush = () => {
    if (current) items.push({ question: current.question, answer: current.lines.join("\n").trim() });
    current = null;
  };
  for (const line of text.split(/\r?\n/)) {
    const q = line.match(/^\s*(?:#{1,6}\s+|\*\*\s*)?(?:Q(?:uestion)?\s*[:.)]\s*)(.+?)\**\s*$/i) ?? line.match(/^\s*#{1,6}\s+(.+?)\s*$/);
    if (q) { flush(); current = { question: q[1]!.replace(/\*+/g, "").trim(), lines: [] }; continue; }
    if (!current) continue;
    current.lines.push(line.replace(/^\s*(?:\*\*)?A(?:nswer)?\s*[:.)]\s*(?:\*\*)?\s*/i, ""));
  }
  flush();
  return items;
}

const normal = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function faqToKnowledge(text: string, format: "csv" | "markdown", category?: string): Result {
  const raw: { question: string; answer: string; category?: string }[] = format === "csv" ? fromCsv(text) : fromMarkdown(text);
  const faqs: Faq[] = [];
  const skipped: Result["skipped"] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  for (const [i, item] of raw.entries()) {
    const question = item.question.trim();
    const answer = item.answer.trim();
    const cat = (item.category || category || "").trim();
    const problem =
      !question ? "Empty question."
      : !answer ? `No answer for "${question.slice(0, 40)}".`
      : question.length > MAX_QUESTION ? `Question is over ${MAX_QUESTION} characters.`
      : answer.length > MAX_ANSWER ? `Answer is over ${MAX_ANSWER} characters. Split it into two FAQs.`
      : cat.length > MAX_CATEGORY ? `Category is over ${MAX_CATEGORY} characters.`
      : null;
    if (problem) {
      skipped.push({ item: i + 1, reason: problem });
      continue;
    }
    const key = normal(question);
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    faqs.push(cat ? { question, answer, category: cat } : { question, answer });
  }
  return { faqs, skipped, duplicates };
}

export const faqToKnowledgeTool: Tool = {
  name: "convert_faq_to_knowledge",
  title: "Turn a FAQ document into ChatFairy FAQ entries",
  description:
    "Converts a FAQ written as CSV (columns question, answer, optional category) or Markdown (Q:/A: pairs, or a heading per question) into clean entries for ChatFairy's knowledge base. Trims, removes duplicate questions and flags entries over ChatFairy's length limits. Returns JSON only: with a ChatFairy account connected, pass each entry to upsert_faq. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      text: { type: "string", description: "The FAQ document text." },
      format: { type: "string", enum: ["csv", "markdown"], default: "markdown" },
      category: { type: "string", description: "Category for every entry that has none of its own." },
    },
    required: ["text"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const text = str(input, "text", { required: true, max: 1_000_000 })!;
    return faqToKnowledge(text, oneOf(input, "format", ["csv", "markdown"] as const, "markdown"), str(input, "category", { max: MAX_CATEGORY }));
  },
};
