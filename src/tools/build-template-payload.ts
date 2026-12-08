import { list, str } from "../args.ts";
import { parsePhone } from "./format-e164.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

const text = (value: unknown) => ({ type: "text", text: String(value) });

export const buildTemplatePayload: Tool = {
  name: "build_template_send_payload",
  title: "Build a WhatsApp template send request",
  description:
    "Builds the Cloud API JSON that sends an approved template: recipient, template name, language, body variables, an optional header variable and URL-button variables. Checks the name and that no variable is empty. Runs on your machine and sends nothing.",
  inputSchema: {
    type: "object",
    properties: {
      to: { type: "string", description: "Recipient number with + or default_country." },
      default_country: { type: "string" },
      template_name: { type: "string", description: "Lowercase letters, digits and underscores, as approved in WhatsApp Manager." },
      language: { type: "string", description: "Template language code, e.g. en, en_GB, zh_CN, ms." },
      body_variables: { type: "array", items: { type: "string" }, description: "Values for {{1}}, {{2}} and so on, in order." },
      header_variable: { type: "string", description: "Value for a text header variable {{1}}." },
      header_image_url: { type: "string", description: "https link for an image header." },
      button_url_variables: { type: "array", items: { type: "string" }, description: "One value per URL button that has a {{1}} suffix, in button order." },
    },
    required: ["to", "template_name", "language"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const phone = parsePhone(str(input, "to", { required: true, max: 40 })!, str(input, "default_country", { max: 2 }));
    if (!phone.valid || !phone.e164) throw new ToolError(phone.reason ?? "Not a valid phone number.");
    const name = str(input, "template_name", { required: true })!;
    if (!/^[a-z0-9_]{1,512}$/.test(name)) throw new ToolError("'template_name' may only use lowercase letters, digits and underscores.");
    const language = str(input, "language", { required: true })!;
    if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(language)) throw new ToolError("'language' must look like en, en_GB or zh_CN.");

    const strings = (key: string) =>
      (list(input, key, { max: 20 }) ?? []).map((v, i) => {
        if (v === null || v === undefined || String(v).trim() === "") throw new ToolError(`${key}[${i}] is empty. Meta rejects empty variables.`);
        if (/[\n\t]| {5,}/.test(String(v)) && key === "body_variables") throw new ToolError(`${key}[${i}] has a new line, tab or 5 spaces in a row, which Meta rejects in variables.`);
        return String(v);
      });

    const components: unknown[] = [];
    const header = str(input, "header_variable");
    const image = str(input, "header_image_url");
    if (header && image) throw new ToolError("Give either header_variable or header_image_url, not both.");
    if (header) components.push({ type: "header", parameters: [text(header)] });
    if (image) {
      if (!/^https:\/\//.test(image)) throw new ToolError("'header_image_url' must start with https://.");
      components.push({ type: "header", parameters: [{ type: "image", image: { link: image } }] });
    }
    const body = strings("body_variables");
    if (body.length) components.push({ type: "body", parameters: body.map(text) });
    strings("button_url_variables").forEach((v, index) =>
      components.push({ type: "button", sub_type: "url", index: String(index), parameters: [text(v)] }),
    );
    return {
      endpoint: "POST https://graph.facebook.com/<version>/<phone-number-id>/messages",
      payload: {
        messaging_product: "whatsapp",
        to: phone.e164.slice(1),
        type: "template",
        template: { name, language: { code: language }, ...(components.length ? { components } : {}) },
      },
      note: "Marketing, utility and authentication templates are billed per message. See estimate_whatsapp_cost.",
    };
  },
};
