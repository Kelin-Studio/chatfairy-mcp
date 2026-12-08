import { int, str } from "../args.ts";
import { EDITIONS, FREE_SERVICE_MESSAGES, RATES_EFFECTIVE, RATES_READ, RATE_CARDS_URL, editionFor, tieredCost } from "../data/whatsapp-rates.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

const count = (description: string) => ({ type: "integer", minimum: 0, maximum: 100_000_000, default: 0, description });
const round2 = (n: number) => Math.round(n * 100) / 100;

export const estimateWhatsappCost: Tool = {
  name: "estimate_whatsapp_cost",
  title: "Estimate monthly WhatsApp message cost",
  description:
    "Estimates what Meta bills for WhatsApp Business API messages in a month, from Meta's rate cards effective 1 October 2026. Give the recipient country and monthly volumes per category. Applies 1,000 free service replies per business number and Singapore and Malaysia volume tiers. Countries: Singapore, Malaysia, Hong Kong, Indonesia, India, United Kingdom, United States, Canada. Meta's bill only, no software fee. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      country: { type: "string", description: "Where the customers are: SG, MY, HK, ID, IN, GB, US, CA or the country name." },
      service_messages: count("Free-form replies a month (human or AI) inside the 24-hour window."),
      utility_messages: count("Utility templates a month, such as order or booking updates."),
      marketing_messages: count("Marketing templates a month."),
      authentication_messages: count("Authentication (one-time passcode) templates a month."),
      business_numbers: { type: "integer", minimum: 1, maximum: 1000, default: 1, description: "Business phone numbers the service replies are spread across." },
    },
    required: ["country"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const country = str(input, "country", { required: true, max: 40 })!;
    const edition = editionFor(country);
    if (!edition) {
      throw new ToolError(`No rate table for "${country}". Supported: ${Object.keys(EDITIONS).join(", ")}. Meta's rate cards: ${RATE_CARDS_URL}`);
    }
    const opts = { min: 0, max: 100_000_000, fallback: 0 };
    const service = int(input, "service_messages", opts);
    const utility = int(input, "utility_messages", opts);
    const marketing = int(input, "marketing_messages", opts);
    const auth = int(input, "authentication_messages", opts);
    const numbers = int(input, "business_numbers", { min: 1, max: 1000, fallback: 1 });

    const freeService = Math.min(service, FREE_SERVICE_MESSAGES * numbers);
    const billableService = service - freeService;
    const lines = [
      { category: "Service replies", billable_messages: billableService, cost: billableService * edition.utility },
      { category: "Utility templates", billable_messages: utility, cost: tieredCost(utility, edition.utilityTiers) },
      { category: "Marketing templates", billable_messages: marketing, cost: marketing * edition.marketing },
      { category: "Authentication templates", billable_messages: auth, cost: tieredCost(auth, edition.authTiers) },
    ];
    const total = lines.reduce((sum, l) => sum + l.cost, 0);
    return {
      market: edition.market,
      currency: edition.currency,
      total_per_month: round2(total),
      free_service_messages_applied: freeService,
      lines: lines.map((l) => ({ ...l, cost: round2(l.cost) })),
      rates_effective: RATES_EFFECTIVE,
      rates_read_on: RATES_READ,
      assumptions: [
        "Every message goes to recipients in the market above.",
        "No message falls inside a free entry point window.",
        `Service replies are spread evenly over ${numbers} number(s), each with ${FREE_SERVICE_MESSAGES.toLocaleString("en-US")} free a month.`,
        edition.currency === "USD" ? "Flat list rates, no volume tiers applied." : "Utility and authentication use Meta's volume tiers.",
        "Excludes taxes. Messages customers send you are free.",
      ],
      source: RATE_CARDS_URL,
    };
  },
};
