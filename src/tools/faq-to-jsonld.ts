import { list } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

export const faqToJsonld: Tool = {
  name: "faq_to_jsonld",
  title: "Turn FAQ entries into FAQPage structured data",
  description:
    "Converts question and answer pairs into schema.org FAQPage JSON-LD, ready to paste into a <script type=\"application/ld+json\"> tag so the same FAQ that feeds your WhatsApp bot can also appear on your website for search and AI answers. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      entries: {
        type: "array",
        description: "Up to 200 items of { question, answer }.",
        items: { type: "object", properties: { question: { type: "string" }, answer: { type: "string" } }, required: ["question", "answer"] },
      },
    },
    required: ["entries"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const entries = list(input, "entries", { required: true, max: 200 })!;
    if (entries.length === 0) throw new ToolError("'entries' needs at least one question.");
    const main = entries.map((e, i) => {
      const o = (e ?? {}) as Record<string, unknown>;
      const q = typeof o.question === "string" ? o.question.trim() : "";
      const a = typeof o.answer === "string" ? o.answer.trim() : "";
      if (!q || !a) throw new ToolError(`entries[${i}] needs both a question and an answer.`);
      return { "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } };
    });
    const jsonld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: main };
    // "</" inside a script tag would end it early, so escape the slash.
    const script = `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>`;
    return { jsonld, script_tag: script, count: main.length };
  },
};
