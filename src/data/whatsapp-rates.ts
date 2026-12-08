/**
 * Meta's WhatsApp Business Platform list rates, effective 1 October 2026,
 * read from Meta's published rate cards on 18 October 2026.
 * Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
 *
 * Meta may reprice on 1 January, 1 April, 1 July and 1 October. Never edit a
 * number without re-reading the rate card, and update RATES_READ with it.
 *
 * Rules priced in (1 October 2026):
 * - Service replies (free-form, inside the 24-hour window) are charged at the
 *   utility rate after 1,000 free per business phone number per month.
 * - Marketing has no volume tiers. Utility and authentication do, and each
 *   tier applies only to the messages inside it.
 */

export const RATES_READ = "18 October 2026";
export const RATES_EFFECTIVE = "1 October 2026";
export const RATE_CARDS_URL =
  "https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing#rate-cards-and-volume-tiers";
export const FREE_SERVICE_MESSAGES = 1000;

export type Tier = { from: number; to: number | null; rate: number };

export type Edition = {
  market: string;
  currency: "SGD" | "MYR" | "USD";
  symbol: string;
  marketing: number;
  /** Service replies and utility templates share one list rate. */
  utility: number;
  utilityTiers: Tier[];
  authTiers: Tier[];
};

const flat = (rate: number): Tier[] => [{ from: 1, to: null, rate }];

const SG_UTILITY: Tier[] = [
  { from: 1, to: 150_000, rate: 0.0205 },
  { from: 150_001, to: 1_000_000, rate: 0.0195 },
  { from: 1_000_001, to: 4_000_000, rate: 0.0185 },
  { from: 4_000_001, to: 25_000_000, rate: 0.0174 },
  { from: 25_000_001, to: 50_000_000, rate: 0.0164 },
  { from: 50_000_001, to: null, rate: 0.0154 },
];
const SG_AUTH: Tier[] = [
  { from: 1, to: 100_000, rate: 0.0205 },
  { from: 100_001, to: 300_000, rate: 0.0195 },
  { from: 300_001, to: 1_000_000, rate: 0.0185 },
  { from: 1_000_001, to: 10_000_000, rate: 0.0174 },
  { from: 10_000_001, to: 20_000_000, rate: 0.0164 },
  { from: 20_000_001, to: null, rate: 0.0154 },
];
const MY_UTILITY: Tier[] = [
  { from: 1, to: 150_000, rate: 0.0564 },
  { from: 150_001, to: 1_000_000, rate: 0.0536 },
  { from: 1_000_001, to: 4_000_000, rate: 0.0508 },
  { from: 4_000_001, to: 25_000_000, rate: 0.0479 },
  { from: 25_000_001, to: 50_000_000, rate: 0.0451 },
  { from: 50_000_001, to: null, rate: 0.0423 },
];
const MY_AUTH: Tier[] = [
  { from: 1, to: 100_000, rate: 0.0564 },
  { from: 100_001, to: 300_000, rate: 0.0536 },
  { from: 300_001, to: 1_000_000, rate: 0.0508 },
  { from: 1_000_001, to: 10_000_000, rate: 0.0479 },
  { from: 10_000_001, to: 20_000_000, rate: 0.0451 },
  { from: 20_000_001, to: null, rate: 0.0423 },
];

/** USD list rates (marketing, utility) for markets without a local-currency card here. */
const USD_MARKETS: Record<string, [number, number]> = {
  "Hong Kong": [0.0732, 0.026],
  Indonesia: [0.0411, 0.025],
  India: [0.0118, 0.0014],
  "United Kingdom": [0.0635, 0.022],
  "North America": [0.025, 0.0034],
};

export const EDITIONS: Record<string, Edition> = {
  Singapore: { market: "Singapore", currency: "SGD", symbol: "S$", marketing: 0.0937, utility: 0.0205, utilityTiers: SG_UTILITY, authTiers: SG_AUTH },
  Malaysia: { market: "Malaysia", currency: "MYR", symbol: "RM", marketing: 0.3467, utility: 0.0564, utilityTiers: MY_UTILITY, authTiers: MY_AUTH },
  ...Object.fromEntries(
    Object.entries(USD_MARKETS).map(([market, [marketing, utility]]) => [
      market,
      { market, currency: "USD", symbol: "US$", marketing, utility, utilityTiers: flat(utility), authTiers: flat(utility) } satisfies Edition,
    ]),
  ),
};

const ALIASES: Record<string, string> = {
  sg: "Singapore", singapore: "Singapore",
  my: "Malaysia", malaysia: "Malaysia",
  hk: "Hong Kong", "hong kong": "Hong Kong",
  id: "Indonesia", indonesia: "Indonesia",
  in: "India", india: "India",
  gb: "United Kingdom", uk: "United Kingdom", "united kingdom": "United Kingdom",
  us: "North America", ca: "North America", usa: "North America",
  "united states": "North America", canada: "North America", "north america": "North America",
};

export function editionFor(country: string): Edition | null {
  const name = ALIASES[country.trim().toLowerCase()];
  return name ? (EDITIONS[name] ?? null) : null;
}

/** Cost of `count` messages on a volume ladder, each tier at its own rate. */
export function tieredCost(count: number, tiers: Tier[]): number {
  let total = 0;
  for (const { from, to, rate } of tiers) {
    if (count < from) break;
    const end = to === null ? count : Math.min(count, to);
    total += (end - from + 1) * rate;
  }
  return total;
}
