import { int } from "../args.ts";
import { EDITIONS, FREE_SERVICE_MESSAGES, RATES_EFFECTIVE, RATES_READ, tieredCost } from "../data/whatsapp-rates.ts";
import { PURE, type Tool } from "../types.ts";

const count = (description: string) => ({ type: "integer", minimum: 0, maximum: 100_000_000, default: 0, description });
const round2 = (n: number) => Math.round(n * 100) / 100;

export const compareWhatsappCosts: Tool = {
  name: "compare_whatsapp_costs",
  title: "Compare WhatsApp message cost across countries",
  description:
    "Takes one monthly message volume and prices it in every market we have Meta's rate card for (Singapore, Malaysia, Hong Kong, Indonesia, India, United Kingdom, United States, Canada), cheapest first, each in its own currency. Use it to see where a campaign costs least. Meta's bill only. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      service_messages: count("Free-form replies a month."),
      utility_messages: count("Utility templates a month."),
      marketing_messages: count("Marketing templates a month."),
      authentication_messages: count("Authentication templates a month."),
    },
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const opts = { min: 0, max: 100_000_000, fallback: 0 };
    const service = int(input, "service_messages", opts);
    const utility = int(input, "utility_messages", opts);
    const marketing = int(input, "marketing_messages", opts);
    const auth = int(input, "authentication_messages", opts);
    const rows = Object.entries(EDITIONS).map(([code, e]) => {
      const billableService = Math.max(0, service - FREE_SERVICE_MESSAGES);
      const total = billableService * e.utility + tieredCost(utility, e.utilityTiers) + marketing * e.marketing + tieredCost(auth, e.authTiers);
      return { country: code, market: e.market, currency: e.currency, total_per_month: round2(total), per_message_average: round2((total / Math.max(1, service + utility + marketing + auth)) * 10000) / 10000 };
    });
    // Currencies differ, so the order is only a guide when both SGD and MYR appear.
    rows.sort((a, b) => a.total_per_month - b.total_per_month);
    return {
      rates_effective: RATES_EFFECTIVE,
      rates_read_on: RATES_READ,
      note: "Totals are in each market's own currency (SGD, MYR or USD), so the order is a guide, not an exact ranking.",
      markets: rows,
    };
  },
};
