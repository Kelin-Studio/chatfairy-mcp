import { instant, list } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

const pad = (n: number) => String(n).padStart(2, "0");

/** Local date, time and UTC offset of one moment in an IANA time zone. */
function show(ms: number, timeZone: string): { time: string; offset: string } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms);
  } catch {
    throw new ToolError(`'${timeZone}' is not a time zone name. Use one like Asia/Singapore.`);
  }
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const minuteOfInstant = Math.floor(ms / 60000);
  const offsetMinutes = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute")) / 60000 - minuteOfInstant;
  const sign = offsetMinutes < 0 ? "-" : "+";
  const abs = Math.abs(offsetMinutes);
  return {
    time: `${n("year")}-${pad(n("month"))}-${pad(n("day"))} ${pad(n("hour"))}:${pad(n("minute"))}`,
    offset: `UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`,
  };
}

export const convertTimezone: Tool = {
  name: "convert_timezone",
  title: "Show a time in several time zones",
  description:
    "Takes one moment (ISO 8601 with a zone) and shows it as local date and time in each time zone you list, with the UTC offset. Use it to confirm a booking for a customer in another country, with daylight saving applied. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      at: { type: "string", description: "The moment, e.g. 2026-12-10T15:00:00+08:00." },
      timezones: { type: "array", items: { type: "string" }, description: "IANA names, e.g. [\"Asia/Singapore\", \"Europe/London\"]." },
    },
    required: ["at", "timezones"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const ms = instant(input, "at", { required: true })!;
    const zones = list(input, "timezones", { required: true, max: 30 })!.map(String);
    if (zones.length === 0) throw new ToolError("'timezones' needs at least one name.");
    return { utc: new Date(ms).toISOString(), times: zones.map((z) => ({ timezone: z, ...show(ms, z) })) };
  },
};
