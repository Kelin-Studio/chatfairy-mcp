import { list, oneOf, str } from "../args.ts";
import { parsePhone } from "./format-e164.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

/**
 * Limits for WhatsApp Cloud API interactive messages (non-template):
 * reply buttons: 1 to 3, title up to 20 characters, id up to 256; body up to 1,024.
 * list: button label up to 20, up to 10 rows in all, row title up to 24, description up to 72,
 * section title up to 24, header text up to 60, footer up to 60.
 */
const need = (ok: boolean, message: string) => {
  if (!ok) throw new ToolError(message);
};

type Row = { id: string; title: string; description?: string };

function rows(input: Record<string, unknown>, key: string, max: number): Row[] {
  const items = list(input, key, { required: true, max })!;
  need(items.length > 0, `'${key}' needs at least one item.`);
  return items.map((it, i) => {
    const o = (it ?? {}) as Record<string, unknown>;
    const id = typeof o.id === "string" ? o.id : String(i + 1);
    const title = typeof o.title === "string" ? o.title.trim() : "";
    need(title.length > 0, `${key}[${i}] needs a title.`);
    need(id.length <= 256, `${key}[${i}].id is longer than 256 characters.`);
    return { id, title, ...(typeof o.description === "string" && o.description ? { description: o.description } : {}) };
  });
}

export const buildInteractiveMessage: Tool = {
  name: "build_interactive_message",
  title: "Build a WhatsApp buttons, list or link message",
  description:
    "Builds the Cloud API JSON for an interactive WhatsApp message and checks Meta's limits first: up to 3 reply buttons (20 characters each), a list of up to 10 rows (24-character titles), or one link button. Returns a payload ready to POST to /messages, or says which limit you broke. Runs on your machine and sends nothing.",
  inputSchema: {
    type: "object",
    properties: {
      to: { type: "string", description: "Recipient number with + or default_country." },
      default_country: { type: "string", description: "Two-letter country for numbers without +." },
      kind: { type: "string", enum: ["buttons", "list", "link"] },
      body: { type: "string", description: "Message text, up to 1,024 characters." },
      header: { type: "string", description: "Optional text header, up to 60 characters." },
      footer: { type: "string", description: "Optional footer, up to 60 characters." },
      buttons: { type: "array", description: "kind buttons: up to 3 of { id, title }.", items: { type: "object" } },
      list_button: { type: "string", description: "kind list: the label that opens the list, up to 20 characters." },
      rows: { type: "array", description: "kind list: up to 10 of { id, title, description }.", items: { type: "object" } },
      link_label: { type: "string", description: "kind link: button text, up to 20 characters." },
      link_url: { type: "string", description: "kind link: https URL." },
    },
    required: ["to", "kind", "body"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const phone = parsePhone(str(input, "to", { required: true, max: 40 })!, str(input, "default_country", { max: 2 }));
    if (!phone.valid || !phone.e164) throw new ToolError(phone.reason ?? "Not a valid phone number.");
    const kind = oneOf(input, "kind", ["buttons", "list", "link"] as const);
    const body = str(input, "body", { required: true })!;
    need(body.length <= 1024, "'body' is longer than 1,024 characters.");
    const header = str(input, "header");
    const footer = str(input, "footer");
    if (header) need(header.length <= 60, "'header' is longer than 60 characters.");
    if (footer) need(footer.length <= 60, "'footer' is longer than 60 characters.");

    let action: Record<string, unknown>;
    let type: string;
    if (kind === "buttons") {
      const items = rows(input, "buttons", 3);
      items.forEach((b, i) => need(b.title.length <= 20, `buttons[${i}].title is longer than 20 characters.`));
      need(new Set(items.map((b) => b.id)).size === items.length, "Button ids must be different.");
      type = "button";
      action = { buttons: items.map((b) => ({ type: "reply", reply: { id: b.id, title: b.title } })) };
    } else if (kind === "list") {
      const items = rows(input, "rows", 10);
      const label = str(input, "list_button", { required: true })!;
      need(label.length <= 20, "'list_button' is longer than 20 characters.");
      items.forEach((r, i) => {
        need(r.title.length <= 24, `rows[${i}].title is longer than 24 characters.`);
        if (r.description) need(r.description.length <= 72, `rows[${i}].description is longer than 72 characters.`);
      });
      type = "list";
      action = { button: label, sections: [{ rows: items }] };
    } else {
      const label = str(input, "link_label", { required: true })!;
      const url = str(input, "link_url", { required: true })!;
      need(label.length <= 20, "'link_label' is longer than 20 characters.");
      need(/^https:\/\/[^\s]+$/.test(url), "'link_url' must start with https://.");
      type = "cta_url";
      action = { name: "cta_url", parameters: { display_text: label, url } };
    }
    const interactive: Record<string, unknown> = { type, body: { text: body }, action };
    if (header) interactive.header = { type: "text", text: header };
    if (footer) interactive.footer = { text: footer };
    return {
      endpoint: "POST https://graph.facebook.com/<version>/<phone-number-id>/messages",
      payload: { messaging_product: "whatsapp", recipient_type: "individual", to: phone.e164.slice(1), type: "interactive", interactive },
      note: "Interactive messages are free-form: they work only inside the 24-hour window.",
    };
  },
};
