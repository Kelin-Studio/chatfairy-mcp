import type { Tool } from "../types.ts";
import { estimateWhatsappCost } from "./estimate-whatsapp-cost.ts";
import { faqToKnowledgeTool } from "./faq-to-knowledge.ts";
import { formatE164 } from "./format-e164.ts";
import { validateTemplateTool } from "./validate-template.ts";
import { verifyWebhookSignature } from "./verify-webhook-signature.ts";
import { waLink } from "./wa-link.ts";

/** Add a tool here and it is served, listed and callable from the CLI. */
export const TOOLS: Tool[] = [
  estimateWhatsappCost,
  validateTemplateTool,
  verifyWebhookSignature,
  waLink,
  formatE164,
  faqToKnowledgeTool,
];
