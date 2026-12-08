import { createHash } from "node:crypto";
import { instant, int, str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

/** RFC 5545 text escaping. */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Fold lines to 75 octets, continuation lines start with a space (RFC 5545 section 3.1). */
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > (out.length === 0 ? 75 : 74)) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function eventTimes(input: Record<string, unknown>): { start: number; end: number } {
  const start = instant(input, "start", { required: true })!;
  const end = instant(input, "end") ?? start + int(input, "duration_minutes", { min: 1, max: 24 * 60 * 14, fallback: 60 }) * 60000;
  if (end <= start) throw new ToolError("The end must be after the start.");
  return { start, end };
}

export const makeIcsEvent: Tool = {
  name: "make_ics_event",
  title: "Make a calendar file for a booking",
  description:
    "Creates the text of an .ics calendar file (RFC 5545) for an appointment, with a 30-minute reminder, so a customer can add a booking to Apple, Google or Outlook calendar. The event id is derived from the details, so the same booking always gives the same file. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      title: { type: "string" },
      start: { type: "string", description: "ISO 8601 with a zone, e.g. 2026-12-10T15:00:00+08:00." },
      end: { type: "string", description: "ISO 8601 with a zone. Or give duration_minutes." },
      duration_minutes: { type: "integer", minimum: 1, description: "Default 60." },
      location: { type: "string" },
      description: { type: "string" },
      organizer_email: { type: "string" },
      created_at: { type: "string", description: "Stamp for DTSTAMP, ISO 8601 with a zone. Default: the start time, so the file is repeatable." },
    },
    required: ["title", "start"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const title = str(input, "title", { required: true, max: 200 })!;
    const { start, end } = eventTimes(input);
    const location = str(input, "location", { max: 300 });
    const description = str(input, "description", { max: 2000 });
    const email = str(input, "organizer_email", { max: 200 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ToolError("'organizer_email' is not an email address.");
    const stamp = instant(input, "created_at") ?? start;
    const uid = `${createHash("sha256").update(`${title}|${start}|${end}|${location ?? ""}`).digest("hex").slice(0, 32)}@chatfairy.chat`;
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ChatFairy//chatfairy-mcp//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${utc(stamp)}`,
      `DTSTART:${utc(start)}`,
      `DTEND:${utc(end)}`,
      `SUMMARY:${esc(title)}`,
      ...(location ? [`LOCATION:${esc(location)}`] : []),
      ...(description ? [`DESCRIPTION:${esc(description)}`] : []),
      ...(email ? [`ORGANIZER:mailto:${email}`] : []),
      "STATUS:CONFIRMED",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(title)}`,
      "TRIGGER:-PT30M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    return { filename: "booking.ics", mime_type: "text/calendar", uid, ics: `${lines.map(fold).join("\r\n")}\r\n` };
  },
};
