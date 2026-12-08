import { oneOf, str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

const CATEGORIES = ["marketing", "utility", "authentication"] as const;

/** Limits from Meta's message template documentation. Meta's review has the final say. */
const LIMITS = { name: 512, header: 60, body: 1024, footer: 60, buttonText: 25, buttons: 10, urlButtons: 2, phoneButtons: 1 };

type Button = { type?: unknown; text?: unknown; url?: unknown; phone_number?: unknown };

export type Report = { valid: boolean; errors: string[]; warnings: string[] };

const variablesIn = (text: string): number[] => [...text.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map((m) => Number(m[1]));

function checkVariables(label: string, text: string, errors: string[], warnings: string[]): void {
  const found = variablesIn(text);
  if (/\{\{(?!\s*\d+\s*\}\})/.test(text)) errors.push(`${label}: variables must be numbers like {{1}}, not names.`);
  const unique = [...new Set(found)];
  unique.forEach((n, i) => {
    if (n !== i + 1) errors.push(`${label}: variables must run {{1}}, {{2}}, {{3}} in order with none missing.`);
  });
  if (/\}\}\s*\{\{/.test(text)) errors.push(`${label}: two variables side by side are not allowed. Put words between them.`);
  if (label === "Body") {
    if (/^\s*\{\{/.test(text)) errors.push("Body: a variable cannot be the first thing in the body.");
    if (/\}\}[\s.!?]*$/.test(text)) errors.push("Body: a variable cannot be the last thing in the body. End with words.");
    const words = text.replace(/\{\{\s*\d+\s*\}\}/g, " ").split(/\s+/).filter(Boolean).length;
    if (found.length > 0 && words < found.length * 3) warnings.push("Body: many variables for so few words. Meta tends to reject templates where variables outnumber the text.");
  }
}

export function validateTemplate(t: {
  name: string; category: (typeof CATEGORIES)[number]; language: string;
  header?: string; body: string; footer?: string; buttons: Button[];
}): Report {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!/^[a-z0-9_]+$/.test(t.name)) errors.push("Name: use lowercase letters, numbers and underscores only.");
  if (t.name.length > LIMITS.name) errors.push(`Name: over ${LIMITS.name} characters.`);
  if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(t.language)) errors.push("Language: use a Meta code such as en, en_US or zh_CN.");

  if (t.body.length === 0) errors.push("Body: required.");
  if (t.body.length > LIMITS.body) errors.push(`Body: ${t.body.length} characters, the limit is ${LIMITS.body}.`);
  checkVariables("Body", t.body, errors, warnings);

  if (t.header !== undefined) {
    if (t.header.length > LIMITS.header) errors.push(`Header: ${t.header.length} characters, the limit is ${LIMITS.header}.`);
    if (variablesIn(t.header).length > 1) errors.push("Header: at most one variable.");
    checkVariables("Header", t.header, errors, warnings);
    if (/[*_~\n]/.test(t.header)) errors.push("Header: no formatting characters or line breaks.");
  }
  if (t.footer !== undefined) {
    if (t.footer.length > LIMITS.footer) errors.push(`Footer: ${t.footer.length} characters, the limit is ${LIMITS.footer}.`);
    if (variablesIn(t.footer).length > 0) errors.push("Footer: no variables allowed.");
  }

  if (t.buttons.length > LIMITS.buttons) errors.push(`Buttons: ${t.buttons.length} is over the limit of ${LIMITS.buttons}.`);
  let urls = 0;
  let phones = 0;
  t.buttons.forEach((b, i) => {
    const n = i + 1;
    const type = b.type;
    const text = typeof b.text === "string" ? b.text : "";
    if (type !== "quick_reply" && type !== "url" && type !== "phone") errors.push(`Button ${n}: type must be quick_reply, url or phone.`);
    if (!text) errors.push(`Button ${n}: text is required.`);
    if (text.length > LIMITS.buttonText) errors.push(`Button ${n}: text is ${text.length} characters, the limit is ${LIMITS.buttonText}.`);
    if (type === "url") {
      urls++;
      if (typeof b.url !== "string" || !/^https:\/\//.test(b.url)) errors.push(`Button ${n}: url must start with https://.`);
    }
    if (type === "phone") {
      phones++;
      if (typeof b.phone_number !== "string" || !/^\+\d{7,15}$/.test(b.phone_number)) errors.push(`Button ${n}: phone_number must be E.164 like +6591234567.`);
    }
  });
  if (urls > LIMITS.urlButtons) errors.push(`Buttons: at most ${LIMITS.urlButtons} URL buttons.`);
  if (phones > LIMITS.phoneButtons) errors.push(`Buttons: at most ${LIMITS.phoneButtons} phone button.`);

  if (t.category === "authentication" && /https?:\/\//i.test(t.body)) errors.push("Authentication templates cannot contain links.");
  if (t.category !== "marketing" && /\b(sale|discount|% off|limited time|buy now|promo)\b/i.test(t.body)) {
    warnings.push(`Body reads like a promotion but the category is ${t.category}. Meta reclassifies such templates as marketing, which costs more.`);
  }
  return { valid: errors.length === 0, errors, warnings };
}

export const validateTemplateTool: Tool = {
  name: "validate_whatsapp_template",
  title: "Check a WhatsApp message template",
  description:
    "Checks a WhatsApp message template against Meta's documented rules before you submit it: name format, length limits, variable order and placement, button counts, and promotional wording in a non-marketing category. Meta's own review decides approval, so a clean report is a good sign, not a guarantee. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      name: { type: "string", description: "Template name: lowercase letters, numbers and underscores." },
      category: { type: "string", enum: [...CATEGORIES] },
      language: { type: "string", description: "Meta language code, for example en or en_US." },
      header: { type: "string", description: "Optional text header." },
      body: { type: "string", description: "Body text with variables as {{1}}, {{2}}." },
      footer: { type: "string", description: "Optional footer." },
      buttons: {
        type: "array",
        description: "Up to 10 buttons.",
        items: {
          type: "object",
          properties: {
            type: { type: "string", enum: ["quick_reply", "url", "phone"] },
            text: { type: "string" },
            url: { type: "string" },
            phone_number: { type: "string" },
          },
          required: ["type", "text"],
        },
      },
    },
    required: ["name", "category", "language", "body"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const buttons = input.buttons ?? [];
    if (!Array.isArray(buttons)) throw new ToolError("'buttons' must be a list.");
    return validateTemplate({
      name: str(input, "name", { required: true, max: 600 })!,
      category: oneOf(input, "category", CATEGORIES),
      language: str(input, "language", { required: true, max: 10 })!,
      header: str(input, "header", { max: 500 }),
      body: str(input, "body", { required: true, max: 5000 })!,
      footer: str(input, "footer", { max: 500 }),
      buttons: buttons as Button[],
    });
  },
};
