import { str } from "../args.ts";
import { PURE, type Tool } from "../types.ts";

/** Luhn check, so a long number is only called a card number if the check digit works. */
export function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/** Singapore NRIC or FIN check letter. S/T and F/G use different tables, T and G add 4 to the sum. M is matched by shape only. */
export function validNric(id: string): boolean {
  const m = /^([STFGM])(\d{7})([A-Z])$/.exec(id.toUpperCase());
  if (!m) return false;
  const [, prefix, digits, letter] = m as unknown as [string, string, string, string];
  if (prefix === "M") return true;
  const weights = [2, 7, 6, 5, 4, 3, 2];
  let sum = [...digits].reduce((s, d, i) => s + Number(d) * weights[i]!, 0);
  if (prefix === "T" || prefix === "G") sum += 4;
  const table = prefix === "S" || prefix === "T" ? "JZIHGFEDCBA" : "XWUTRQPNMLK";
  return table[sum % 11] === letter.toUpperCase();
}

type Kind = "email" | "card" | "nric" | "phone";
const LABEL: Record<Kind, string> = { email: "[email]", card: "[card number]", nric: "[ID number]", phone: "[phone]" };

export function redact(text: string): { text: string; counts: Record<Kind, number> } {
  const counts: Record<Kind, number> = { email: 0, card: 0, nric: 0, phone: 0 };
  const hit = (kind: Kind) => {
    counts[kind]++;
    return LABEL[kind];
  };
  let t = text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, () => hit("email"));
  t = t.replace(/\b[STFGMstfgm]\d{7}[A-Za-z]\b/g, (m) => (validNric(m) ? hit("nric") : m));
  t = t.replace(/\b\d(?:[ -]?\d){12,18}\b/g, (m) => (luhn(m.replace(/\D/g, "")) ? hit("card") : m));
  t = t.replace(/(?<![\w])(?:\+\d{1,3}[ -]?)?(?:\(\d{1,4}\)[ -]?)?\d{3,4}[ -]?\d{3,4}(?:[ -]?\d{2,4})?(?![\w])/g, (m) => {
    const digits = m.replace(/\D/g, "");
    return digits.length >= 8 && digits.length <= 15 ? hit("phone") : m;
  });
  return { text: t, counts };
}

export const redactPii: Tool = {
  name: "redact_personal_data",
  title: "Hide personal data in a chat",
  description:
    "Replaces email addresses, phone numbers, card numbers (only if the Luhn check digit is valid) and Singapore NRIC or FIN numbers (only if the check letter is valid) with labels such as [phone], and counts what it hid. Use it before sending a chat to a model, a log or a colleague. It finds patterns only: names and addresses are not detected, so it does not make a chat anonymous. Runs on your machine.",
  inputSchema: {
    type: "object",
    properties: { text: { type: "string", description: "The text to clean." } },
    required: ["text"],
    additionalProperties: false,
  },
  annotations: PURE,
  run(input) {
    const text = str(input, "text", { required: true, max: 500_000 })!;
    const r = redact(text);
    return { text: r.text, hidden: r.counts, total_hidden: Object.values(r.counts).reduce((a, b) => a + b, 0), limits: "Names, addresses and free-text details are not detected." };
  },
};
