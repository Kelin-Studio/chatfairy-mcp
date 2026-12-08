import { str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

type Obj = Record<string, any>;
const iso = (unix: unknown) => (unix ? new Date(Number(unix) * 1000).toISOString() : null);

/** What a customer sent, reduced to one line a human or a model can read. */
function summarise(m: Obj): { text: string | null; media_id?: string; location?: Obj; reply_to?: string; button_id?: string } {
  switch (m.type) {
    case "text":
      return { text: m.text?.body ?? "" };
    case "button":
      return { text: m.button?.text ?? "", button_id: m.button?.payload };
    case "interactive": {
      const r = m.interactive?.button_reply ?? m.interactive?.list_reply;
      return { text: r?.title ?? "", button_id: r?.id };
    }
    case "image":
    case "video":
    case "audio":
    case "document":
    case "sticker":
      return { text: m[m.type]?.caption ?? null, media_id: m[m.type]?.id };
    case "location":
      return { text: m.location?.name ?? null, location: { latitude: m.location?.latitude, longitude: m.location?.longitude } };
    case "reaction":
      return { text: m.reaction?.emoji ?? null, reply_to: m.reaction?.message_id };
    default:
      return { text: null };
  }
}

export const parseWhatsappWebhook: Tool = {
  name: "parse_whatsapp_webhook",
  title: "Read a WhatsApp webhook payload",
  description:
    "Flattens the nested JSON Meta posts to your webhook into a simple list: each customer message (sender, type, text, media id, button choice, time) and each delivery status (sent, delivered, read, failed with Meta's error). Pass the raw JSON body. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: { body: { type: "string", description: "The webhook request body, as JSON text." } },
    required: ["body"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const raw = str(input, "body", { required: true, max: 1_000_000 })!;
    let doc: Obj;
    try {
      doc = JSON.parse(raw);
    } catch {
      throw new ToolError("'body' is not valid JSON.");
    }
    if (doc.object !== "whatsapp_business_account" || !Array.isArray(doc.entry)) {
      throw new ToolError("This is not a WhatsApp Business webhook (expected object 'whatsapp_business_account').");
    }
    const messages: Obj[] = [];
    const statuses: Obj[] = [];
    for (const entry of doc.entry) {
      for (const change of entry.changes ?? []) {
        const v: Obj = change.value ?? {};
        const names = new Map<string, string>((v.contacts ?? []).map((c: Obj) => [c.wa_id, c.profile?.name]));
        const phoneNumberId = v.metadata?.phone_number_id ?? null;
        for (const m of v.messages ?? []) {
          messages.push({
            id: m.id,
            from: `+${m.from}`,
            name: names.get(m.from) ?? null,
            type: m.type,
            sent_at: iso(m.timestamp),
            business_phone_number_id: phoneNumberId,
            ...summarise(m),
            ...(m.context?.id ? { in_reply_to: m.context.id } : {}),
          });
        }
        for (const s of v.statuses ?? []) {
          statuses.push({
            message_id: s.id,
            to: `+${s.recipient_id}`,
            status: s.status,
            at: iso(s.timestamp),
            business_phone_number_id: phoneNumberId,
            ...(s.errors?.length ? { errors: s.errors.map((e: Obj) => ({ code: e.code, title: e.title, detail: e.error_data?.details ?? e.message })) } : {}),
          });
        }
      }
    }
    return { message_count: messages.length, status_count: statuses.length, messages, statuses };
  },
};
