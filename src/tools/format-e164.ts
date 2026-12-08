import { str } from "../args.ts";
import { PURE, ToolError, type Tool } from "../types.ts";

type Country = {
  code: string;
  /** Allowed national number lengths, after any trunk prefix is removed. */
  lengths: number[];
  /** True when national dialling starts with a 0 that is not part of the number. */
  trunkZero: boolean;
};

/** A deliberately short table: the markets ChatFairy customers are in. Lengths follow ITU-T E.164 national plans. */
const COUNTRIES: Record<string, Country> = {
  SG: { code: "65", lengths: [8], trunkZero: false },
  MY: { code: "60", lengths: [8, 9, 10], trunkZero: true },
  HK: { code: "852", lengths: [8], trunkZero: false },
  ID: { code: "62", lengths: [8, 9, 10, 11, 12], trunkZero: true },
  IN: { code: "91", lengths: [10], trunkZero: true },
  GB: { code: "44", lengths: [9, 10], trunkZero: true },
  US: { code: "1", lengths: [10], trunkZero: false },
  CA: { code: "1", lengths: [10], trunkZero: false },
  PH: { code: "63", lengths: [10], trunkZero: true },
  TH: { code: "66", lengths: [8, 9], trunkZero: true },
  AU: { code: "61", lengths: [9], trunkZero: true },
  NZ: { code: "64", lengths: [8, 9, 10], trunkZero: true },
  CN: { code: "86", lengths: [11], trunkZero: false },
  JP: { code: "81", lengths: [9, 10], trunkZero: true },
  KR: { code: "82", lengths: [9, 10], trunkZero: true },
  VN: { code: "84", lengths: [9, 10], trunkZero: true },
  AE: { code: "971", lengths: [8, 9], trunkZero: true },
  DE: { code: "49", lengths: [10, 11], trunkZero: true },
  FR: { code: "33", lengths: [9], trunkZero: true },
};

const BY_CODE_LENGTH_DESC = [...new Set(Object.values(COUNTRIES).map((c) => c.code))].sort((a, b) => b.length - a.length);

export type Parsed = {
  valid: boolean;
  e164: string | null;
  country_calling_code: string | null;
  country: string | null;
  national_number: string | null;
  reason?: string;
};

/** Parses a phone number into E.164. Pure, so other tools can reuse it. */
export function parsePhone(raw: string, defaultCountry?: string): Parsed {
  const bad = (reason: string): Parsed => ({ valid: false, e164: null, country_calling_code: null, country: null, national_number: null, reason });
  let digits = raw.replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(digits)) return bad("Only digits, spaces, dashes, brackets and a leading + are allowed.");

  let code: string | undefined;
  let national: string;
  if (digits.startsWith("+") || digits.startsWith("00")) {
    digits = digits.replace(/^\+|^00/, "");
    code = BY_CODE_LENGTH_DESC.find((c) => digits.startsWith(c));
    if (!code) return bad("Unknown country calling code. This tool covers SG, MY, HK, ID, IN, GB, US, CA, PH, TH, AU, NZ, CN, JP, KR, VN, AE, DE and FR.");
    national = digits.slice(code.length);
  } else {
    const country = defaultCountry ? COUNTRIES[defaultCountry.toUpperCase()] : undefined;
    if (!country) return bad("No country calling code. Start with + or give default_country (for example SG).");
    code = country.code;
    national = country.trunkZero ? digits.replace(/^0/, "") : digits;
  }

  const candidates = Object.entries(COUNTRIES).filter(([, c]) => c.code === code);
  const hint = defaultCountry?.toUpperCase();
  const match = candidates.find(([iso]) => iso === hint) ?? candidates.find(([, c]) => c.lengths.includes(national.length)) ?? candidates[0]!;
  const [iso, country] = match;
  const trunk = country.trunkZero ? national.replace(/^0/, "") : national;
  if (!country.lengths.includes(trunk.length)) {
    return { ...bad(`A ${iso} number has ${country.lengths.join(" or ")} digits after +${code}, this has ${trunk.length}.`), country_calling_code: code, country: iso };
  }
  return { valid: true, e164: `+${code}${trunk}`, country_calling_code: code, country: code === "1" && !hint ? "US/CA" : iso, national_number: trunk };
}

export const formatE164: Tool = {
  name: "format_phone_e164",
  title: "Format a phone number as E.164",
  description:
    "Cleans a phone number into E.164 (+6591234567), the form WhatsApp and ChatFairy expect. Pass default_country (SG, MY, HK, ID, IN, GB, US...) for local numbers. Checks the length against the country's numbering plan, not whether the line exists. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: {
      number: { type: "string", description: "The number as typed, for example '9123 4567' or '+60 12-345 6789'." },
      default_country: { type: "string", description: "Two-letter country code used when the number has no + prefix." },
    },
    required: ["number"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const number = str(input, "number", { required: true, max: 40 })!;
    const defaultCountry = str(input, "default_country", { max: 2 });
    if (defaultCountry && !COUNTRIES[defaultCountry.toUpperCase()]) throw new ToolError(`default_country '${defaultCountry}' is not supported.`);
    return parsePhone(number, defaultCountry);
  },
};
