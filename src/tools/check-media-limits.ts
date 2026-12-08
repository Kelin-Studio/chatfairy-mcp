import { int, str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

const MB = 1024 * 1024;

/** WhatsApp Cloud API supported media types and size limits (Meta's media documentation). */
const KINDS: { kind: string; mimes: string[]; max: number }[] = [
  { kind: "image", mimes: ["image/jpeg", "image/png"], max: 5 * MB },
  { kind: "video", mimes: ["video/mp4", "video/3gpp"], max: 16 * MB },
  { kind: "audio", mimes: ["audio/aac", "audio/mp4", "audio/mpeg", "audio/amr", "audio/ogg"], max: 16 * MB },
  {
    kind: "document",
    mimes: [
      "application/pdf",
      "text/plain",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
    max: 100 * MB,
  },
  { kind: "sticker", mimes: ["image/webp"], max: 500 * 1024 },
];

export const checkMediaLimits: Tool = {
  name: "check_whatsapp_media",
  title: "Check a file against WhatsApp media limits",
  description:
    "Says whether a file can be sent on WhatsApp, from its MIME type and size: images JPEG or PNG up to 5 MB, video MP4 or 3GPP up to 16 MB, audio up to 16 MB, documents up to 100 MB, stickers WebP up to 500 KB (100 KB if not animated). Returns what to change if it does not fit. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      mime_type: { type: "string", description: "e.g. image/jpeg, application/pdf." },
      size_bytes: { type: "integer", minimum: 0, description: "File size in bytes." },
      animated_sticker: { type: "boolean", description: "For image/webp stickers: true if animated (500 KB limit instead of 100 KB)." },
    },
    required: ["mime_type", "size_bytes"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const mime = str(input, "mime_type", { required: true, max: 120 })!.toLowerCase().split(";")[0]!.trim();
    const size = int(input, "size_bytes", { min: 0, fallback: 0 });
    const match = KINDS.find((k) => k.mimes.includes(mime));
    if (!match) {
      const known = KINDS.flatMap((k) => k.mimes).join(", ");
      throw new ToolError(`WhatsApp does not accept ${mime}. Supported types: ${known}.`);
    }
    let limit = match.max;
    if (match.kind === "sticker" && input.animated_sticker !== true) limit = 100 * 1024;
    const ok = size <= limit;
    return {
      kind: match.kind,
      mime_type: mime,
      size_bytes: size,
      limit_bytes: limit,
      fits: ok,
      advice: ok ? "Fits." : `Too large by ${((size - limit) / MB).toFixed(2)} MB. Compress it or send a link instead.`,
    };
  },
};
