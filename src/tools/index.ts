import type { Tool } from "../types.ts";
import { buildInteractiveMessage } from "./build-interactive-message.ts";
import { buildTemplatePayload } from "./build-template-payload.ts";
import { calendarLinks } from "./calendar-links.ts";
import { checkBusinessHours } from "./check-business-hours.ts";
import { checkMediaLimits } from "./check-media-limits.ts";
import { checkServiceWindow } from "./service-window.ts";
import { chunkKnowledgeText } from "./chunk-knowledge-text.ts";
import { compareWhatsappCosts } from "./compare-whatsapp-costs.ts";
import { convertTimezone } from "./convert-timezone.ts";
import { detectOptOut } from "./detect-opt-out.ts";
import { escapeTelegram } from "./escape-telegram.ts";
import { estimateTokens } from "./estimate-tokens.ts";
import { estimateWhatsappCost } from "./estimate-whatsapp-cost.ts";
import { faqToJsonld } from "./faq-to-jsonld.ts";
import { faqToKnowledgeTool } from "./faq-to-knowledge.ts";
import { findDuplicateFaqs } from "./find-duplicate-faqs.ts";
import { findFreeSlots } from "./find-free-slots.ts";
import { formatE164 } from "./format-e164.ts";
import { makeIcsEvent } from "./make-ics-event.ts";
import { markdownToWhatsappTool } from "./markdown-to-whatsapp.ts";
import { metaVerifyChallenge } from "./meta-verify-challenge.ts";
import { parseTelegramUpdate } from "./parse-telegram-update.ts";
import { parseWhatsappWebhook } from "./parse-whatsapp-webhook.ts";
import { redactPii } from "./redact-pii.ts";
import { renderWhatsappText } from "./render-whatsapp-text.ts";
import { scanPromptInjection } from "./scan-prompt-injection.ts";
import { signWebhook } from "./sign-webhook.ts";
import { splitMessage } from "./split-message.ts";
import { telegramLink } from "./telegram-link.ts";
import { validateTemplateTool } from "./validate-template.ts";
import { verifyWebhookSignature } from "./verify-webhook-signature.ts";
import { waLink } from "./wa-link.ts";

/** Add a tool here and it is served, listed and callable from the CLI. Grouped by job. */
export const TOOLS: Tool[] = [
  // Cost
  estimateWhatsappCost,
  compareWhatsappCosts,
  // Templates and message building
  validateTemplateTool,
  buildTemplatePayload,
  buildInteractiveMessage,
  checkMediaLimits,
  checkServiceWindow,
  // Formatting and splitting replies
  markdownToWhatsappTool,
  renderWhatsappText,
  escapeTelegram,
  splitMessage,
  // Webhooks and incoming messages
  verifyWebhookSignature,
  signWebhook,
  metaVerifyChallenge,
  parseWhatsappWebhook,
  parseTelegramUpdate,
  // Links and phone numbers
  waLink,
  telegramLink,
  formatE164,
  // Bookings and opening hours
  checkBusinessHours,
  findFreeSlots,
  makeIcsEvent,
  calendarLinks,
  convertTimezone,
  // Knowledge base
  faqToKnowledgeTool,
  faqToJsonld,
  findDuplicateFaqs,
  chunkKnowledgeText,
  estimateTokens,
  // Safety and compliance
  redactPii,
  scanPromptInjection,
  detectOptOut,
];
