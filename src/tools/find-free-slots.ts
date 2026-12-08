import { int, list, str } from "../args.ts";
import { parseRanges } from "./check-business-hours.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export const findFreeSlots: Tool = {
  name: "find_free_slots",
  title: "Find free appointment slots",
  description:
    "Lists the bookable start times in one day, from opening hours, appointment length, a gap between appointments and the bookings already made. Times are plain clock times in the business's own time zone. Use it to offer a customer three times to pick from. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      date: { type: "string", description: "YYYY-MM-DD, only echoed back." },
      hours: { type: "string", description: "Opening hours that day: '09:00-18:00' or '09:00-12:00,13:00-18:00'." },
      duration_minutes: { type: "integer", minimum: 5, maximum: 720 },
      buffer_minutes: { type: "integer", minimum: 0, maximum: 240, description: "Gap kept free after each booking. Default 0." },
      step_minutes: { type: "integer", minimum: 5, maximum: 240, description: "How often a slot may start. Default 15." },
      booked: { type: "array", items: { type: "string" }, description: "Existing bookings as '10:00-11:00'." },
      earliest: { type: "string", description: "Skip slots starting before this time, e.g. 14:30 (use for today)." },
      limit: { type: "integer", minimum: 1, maximum: 100, description: "Most slots to return. Default 20." },
    },
    required: ["date", "hours", "duration_minutes"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const date = str(input, "date", { required: true })!;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new ToolError("'date' must be YYYY-MM-DD.");
    const open = parseRanges(str(input, "hours", { required: true })!, "hours");
    const duration = int(input, "duration_minutes", { min: 5, max: 720, fallback: 30 });
    const buffer = int(input, "buffer_minutes", { min: 0, max: 240, fallback: 0 });
    const step = int(input, "step_minutes", { min: 5, max: 240, fallback: 15 });
    const limit = int(input, "limit", { min: 1, max: 100, fallback: 20 });
    const booked = (list(input, "booked", { max: 500 }) ?? []).flatMap((b, i) => parseRanges(String(b), `booked[${i}]`));
    const earliestText = str(input, "earliest");
    const earliest = earliestText ? parseRanges(`${earliestText}-23:59`, "earliest")[0]![0] : 0;

    const slots: string[] = [];
    for (const [from, to] of open) {
      for (let start = Math.max(from, Math.ceil(from / step) * step); start + duration <= to && slots.length < limit; start += step) {
        if (start < earliest) continue;
        const end = start + duration;
        const clash = booked.some(([bs, be]) => start < be + buffer && end + buffer > bs);
        if (!clash) slots.push(`${hhmm(start)}-${hhmm(end)}`);
      }
    }
    return { date, duration_minutes: duration, count: slots.length, slots };
  },
};
