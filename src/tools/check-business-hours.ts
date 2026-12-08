import { instant, str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
type Ranges = [number, number][];

const toMinutes = (hhmm: string, where: string): number => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m || Number(m[1]) > 24 || Number(m[2]) > 59) throw new ToolError(`${where}: '${hhmm}' is not a time like 09:00.`);
  return Number(m[1]) * 60 + Number(m[2]);
};

/** "09:00-12:00,13:00-18:00" to minute ranges. Empty or "closed" means closed all day. */
export function parseRanges(spec: string, where: string): Ranges {
  const s = spec.trim().toLowerCase();
  if (s === "" || s === "closed") return [];
  return s.split(",").map((part) => {
    const [a, b] = part.split("-");
    if (a === undefined || b === undefined) throw new ToolError(`${where}: '${part}' must look like 09:00-18:00.`);
    const start = toMinutes(a, where);
    const end = toMinutes(b, where);
    if (end <= start) throw new ToolError(`${where}: '${part}' ends before it starts.`);
    return [start, end] as [number, number];
  });
}

/** Weekday and minutes since midnight in an IANA time zone. */
function localParts(ms: number, timeZone: string): { day: number; minutes: number; label: string } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms);
  } catch {
    throw new ToolError(`'${timeZone}' is not a time zone name. Use one like Asia/Singapore.`);
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = DAYS.indexOf(get("weekday").slice(0, 3).toLowerCase() as (typeof DAYS)[number]);
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  return { day, minutes, label: `${get("weekday")} ${get("hour")}:${get("minute")}` };
}

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export const checkBusinessHours: Tool = {
  name: "check_business_hours",
  title: "Check if the business is open",
  description:
    "Says whether a business is open right now (or at a given time) from its weekly hours and time zone, and when it next opens. Hours are given per weekday as '09:00-18:00', split shifts as '09:00-12:00,13:00-18:00', or 'closed'. Use it to choose between a normal reply and an 'we are closed, back at 9am' reply. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      timezone: { type: "string", description: "IANA name, e.g. Asia/Singapore." },
      hours: {
        type: "object",
        description: "Keys mon, tue, wed, thu, fri, sat, sun. Missing days count as closed.",
        properties: Object.fromEntries(DAYS.map((d) => [d, { type: "string" }])),
        additionalProperties: false,
      },
      at: { type: "string", description: "Time to check, ISO 8601 with a zone. Defaults to the clock." },
    },
    required: ["timezone", "hours"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const timezone = str(input, "timezone", { required: true, max: 60 })!;
    const hours = input.hours;
    if (typeof hours !== "object" || hours === null || Array.isArray(hours)) throw new ToolError("'hours' must be an object like { \"mon\": \"09:00-18:00\" }.");
    const week: Ranges[] = DAYS.map((d) => {
      const v = (hours as Record<string, unknown>)[d];
      if (v !== undefined && typeof v !== "string") throw new ToolError(`hours.${d} must be text like 09:00-18:00.`);
      return parseRanges(v ?? "closed", `hours.${d}`);
    });
    for (const key of Object.keys(hours)) if (!DAYS.includes(key as (typeof DAYS)[number])) throw new ToolError(`Unknown day '${key}'. Use ${DAYS.join(", ")}.`);

    const ms = instant(input, "at") ?? Date.now();
    const now = localParts(ms, timezone);
    const today = week[now.day]!.find(([s, e]) => now.minutes >= s && now.minutes < e);
    let next: { day: string; time: string; minutes_from_now: number } | null = null;
    for (let d = 0; d <= 7 && !next; d++) {
      const idx = (now.day + d) % 7;
      const start = week[idx]!.map(([s]) => s).find((s) => d > 0 || s > now.minutes);
      if (start !== undefined) next = { day: DAYS[idx]!, time: hhmm(start), minutes_from_now: d * 1440 + start - now.minutes };
    }
    return {
      open: today !== undefined,
      local_time: now.label,
      timezone,
      closes_at: today ? hhmm(today[1]) : null,
      next_opening: today ? null : next,
      note: "minutes_from_now ignores a daylight saving change inside the period.",
    };
  },
};
