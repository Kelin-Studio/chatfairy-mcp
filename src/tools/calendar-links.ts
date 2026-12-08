import { str } from "../args.ts";
import { eventTimes } from "./make-ics-event.ts";
import { PURE, type Tool } from "../types.ts";

const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const q = (pairs: [string, string | undefined][]) =>
  pairs.filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join("&");

export const calendarLinks: Tool = {
  name: "make_calendar_links",
  title: "Make add-to-calendar links",
  description:
    "Builds one-tap 'add to calendar' links for Google Calendar and Outlook (web) from a booking, to put at the end of a WhatsApp or Telegram confirmation. For Apple Calendar use make_ics_event. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      title: { type: "string" },
      start: { type: "string", description: "ISO 8601 with a zone." },
      end: { type: "string", description: "ISO 8601 with a zone. Or give duration_minutes." },
      duration_minutes: { type: "integer", minimum: 1 },
      location: { type: "string" },
      details: { type: "string" },
    },
    required: ["title", "start"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const title = str(input, "title", { required: true, max: 200 })!;
    const { start, end } = eventTimes(input);
    const location = str(input, "location", { max: 300 });
    const details = str(input, "details", { max: 2000 });
    return {
      google: `https://calendar.google.com/calendar/render?${q([["action", "TEMPLATE"], ["text", title], ["dates", `${utc(start)}/${utc(end)}`], ["details", details], ["location", location]])}`,
      outlook: `https://outlook.live.com/calendar/0/deeplink/compose?${q([["path", "/calendar/action/compose"], ["rru", "addevent"], ["subject", title], ["startdt", new Date(start).toISOString()], ["enddt", new Date(end).toISOString()], ["body", details], ["location", location]])}`,
    };
  },
};
