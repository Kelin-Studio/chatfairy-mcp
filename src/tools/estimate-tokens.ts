import { str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

/** Rough rule used by most tokenizers: about 4 characters of English per token, about 1 token per CJK character. */
export function roughTokens(text: string): number {
  let cjk = 0;
  for (const ch of text) if (/[㐀-鿿豈-﫿぀-ヿ가-힯]/.test(ch)) cjk++;
  const rest = text.length - cjk;
  return Math.ceil(rest / 4 + cjk);
}

export const estimateTokens: Tool = {
  name: "estimate_tokens",
  title: "Estimate how many tokens a text uses",
  description:
    "Gives a quick estimate of how many AI model tokens a text will use (about 4 characters of English per token, one per Chinese, Japanese or Korean character). Use it to check that a knowledge base chunk or chat history fits a model's context. It is within about 20 percent, not exact. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: { text: { type: "string" } },
    required: ["text"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const text = str(input, "text", { required: true, max: 5_000_000 })!;
    return { characters: text.length, estimated_tokens: roughTokens(text), accuracy: "Rough: about 20 percent either way. Use the model's own tokenizer for exact counts." };
  },
};
