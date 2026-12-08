import { list } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";
import { num } from "./_num.ts";

const STOP = new Set("a an the is are do does can i you we my your to of for in on at and or it be how what when where which who why please".split(" "));

/** Lowercase words without punctuation or filler. Letters from any script count; CJK is split per character. */
export function words(s: string): string[] {
  const out: string[] = [];
  for (const w of s.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]+/gu) ?? []) {
    if (/[㐀-鿿]/.test(w)) out.push(...w);
    else if (!STOP.has(w)) out.push(w);
  }
  return out;
}

export function jaccard(a: string[], b: string[]): number {
  const x = new Set(a);
  const y = new Set(b);
  if (x.size === 0 && y.size === 0) return 1;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / (x.size + y.size - both);
}

export const findDuplicateFaqs: Tool = {
  name: "find_duplicate_faqs",
  title: "Find duplicate or overlapping FAQ questions",
  description:
    "Compares the questions in a FAQ list and reports pairs that ask the same thing (word overlap above a threshold, default 0.6), so you can merge them before the bot gives two different answers. Works for English and Chinese. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      questions: { type: "array", items: { type: "string" }, description: "Up to 500 questions." },
      threshold: { type: "number", minimum: 0.3, maximum: 1, description: "Overlap from 0.3 to 1. Default 0.6." },
    },
    required: ["questions"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const qs = list(input, "questions", { required: true, max: 500 })!.map((q) => String(q));
    const threshold = num(input, "threshold", { min: 0.3, max: 1, fallback: 0.6 });
    if (qs.length < 2) throw new ToolError("Give at least two questions to compare.");
    const tokens = qs.map(words);
    const pairs: { a: number; b: number; question_a: string; question_b: string; similarity: number }[] = [];
    for (let i = 0; i < qs.length; i++) {
      for (let j = i + 1; j < qs.length; j++) {
        const s = jaccard(tokens[i]!, tokens[j]!);
        if (s >= threshold) pairs.push({ a: i, b: j, question_a: qs[i]!, question_b: qs[j]!, similarity: Math.round(s * 100) / 100 });
      }
    }
    pairs.sort((p, q) => q.similarity - p.similarity);
    return { compared: qs.length, threshold, duplicate_pairs: pairs.length, pairs };
  },
};
