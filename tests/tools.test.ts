import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { callTool, handle } from "../src/server.ts";
import { TOOLS } from "../src/tools/index.ts";

const run = (name: string, args: Record<string, unknown>) => {
  const r = callTool(name, args);
  return { error: r.isError === true, out: r.structuredContent as any, text: r.content[0]!.text };
};
const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

test("every tool has a title, a schema and read-only hints", () => {
  for (const t of TOOLS) {
    assert.ok(t.title.length > 0 && t.description.length > 40, t.name);
    assert.equal(t.inputSchema.type, "object");
    assert.equal(t.annotations.readOnlyHint, true);
    assert.match(t.name, /^[a-z0-9_]+$/);
  }
  assert.equal(new Set(TOOLS.map((t) => t.name)).size, TOOLS.length);
});

test("estimate_whatsapp_cost: Singapore with free tier, tiers and marketing", () => {
  const { out } = run("estimate_whatsapp_cost", { country: "SG", service_messages: 3000, utility_messages: 200_000, marketing_messages: 1000 });
  assert.equal(out.currency, "SGD");
  assert.equal(out.free_service_messages_applied, 1000);
  assert.deepEqual(out.lines.map((l: any) => l.cost), [41, 4050, 93.7, 0]);
  assert.equal(out.total_per_month, 4184.7);
});

test("estimate_whatsapp_cost: free tier is per business number", () => {
  const one = run("estimate_whatsapp_cost", { country: "Singapore", service_messages: 2500 }).out.total_per_month;
  const three = run("estimate_whatsapp_cost", { country: "Singapore", service_messages: 2500, business_numbers: 3 }).out.total_per_month;
  assert.equal(one, 30.75);
  assert.equal(three, 0);
});

test("estimate_whatsapp_cost: flat USD market and unknown country", () => {
  assert.equal(run("estimate_whatsapp_cost", { country: "UK", marketing_messages: 100 }).out.total_per_month, 6.35);
  const bad = run("estimate_whatsapp_cost", { country: "Narnia" });
  assert.equal(bad.error, true);
  assert.match(bad.text, /Supported:/);
});

test("format_phone_e164", () => {
  assert.equal(run("format_phone_e164", { number: "9123 4567", default_country: "SG" }).out.e164, "+6591234567");
  assert.equal(run("format_phone_e164", { number: "012-345 6789", default_country: "MY" }).out.e164, "+60123456789");
  assert.equal(run("format_phone_e164", { number: "+65 9123-4567" }).out.e164, "+6591234567");
  assert.equal(run("format_phone_e164", { number: "0065 91234567" }).out.e164, "+6591234567");
  assert.equal(run("format_phone_e164", { number: "(415) 555-2671", default_country: "US" }).out.e164, "+14155552671");
  const short = run("format_phone_e164", { number: "+65 123" }).out;
  assert.equal(short.valid, false);
  assert.match(short.reason, /8 digits/);
  assert.equal(run("format_phone_e164", { number: "91234567" }).out.valid, false);
  assert.equal(run("format_phone_e164", { number: "abc", default_country: "SG" }).out.valid, false);
});

test("make_whatsapp_link", () => {
  const { out } = run("make_whatsapp_link", { phone: "9123 4567", default_country: "SG", message: "Hi, I'd like to book" });
  assert.equal(out.link, "https://wa.me/6591234567?text=Hi%2C%20I'd%20like%20to%20book");
  assert.equal(run("make_whatsapp_link", { phone: "+60123456789" }).out.link, "https://wa.me/60123456789");
  assert.equal(run("make_whatsapp_link", { phone: "123", default_country: "SG" }).error, true);
});

const NOW = 1_765_000_000;
const BODY = '{"event":"message.created","id":"evt_1"}';

test("verify_webhook_signature: ChatFairy", () => {
  const secret = "whsec_test_secret";
  const sig = createHmac("sha256", secret).update(`${NOW}.${BODY}`).digest("hex");
  const args = { scheme: "chatfairy", secret, body: BODY, signature: `t=${NOW},v1=${sig}`, now: NOW + 10 };
  assert.equal(run("verify_webhook_signature", args).out.valid, true);
  assert.equal(run("verify_webhook_signature", { ...args, body: BODY + " " }).out.valid, false);
  assert.equal(run("verify_webhook_signature", { ...args, secret: "whsec_other" }).out.valid, false);
  const stale = run("verify_webhook_signature", { ...args, now: NOW + 301 }).out;
  assert.equal(stale.valid, false);
  assert.match(stale.reason, /replay/);
  assert.equal(run("verify_webhook_signature", { ...args, signature: "garbage" }).out.valid, false);
});

test("verify_webhook_signature: Meta", () => {
  const secret = "app_secret";
  const sig = `sha256=${createHmac("sha256", secret).update(BODY).digest("hex")}`;
  assert.equal(run("verify_webhook_signature", { scheme: "meta", secret, body: BODY, signature: sig }).out.valid, true);
  assert.equal(run("verify_webhook_signature", { scheme: "meta", secret, body: BODY, signature: "sha256=00" }).out.valid, false);
});

test("verify_webhook_signature: Standard Webhooks published vector", () => {
  const args = {
    scheme: "standard-webhooks",
    secret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw",
    id: "msg_p5jXN8AQM9LWM0D4loKWxJek",
    timestamp: 1_614_265_330,
    body: '{"test": 2432232314}',
    signature: "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
    now: 1_614_265_330,
  };
  assert.equal(run("verify_webhook_signature", args).out.valid, true);
  assert.equal(run("verify_webhook_signature", { ...args, signature: `v1,AAAA ${args.signature}` }).out.valid, true, "any listed v1 signature may match");
  assert.equal(run("verify_webhook_signature", { ...args, id: "msg_other" }).out.valid, false);
  assert.equal(run("verify_webhook_signature", { ...args, timestamp: undefined }).error, true);
});

const GOOD = { name: "booking_reminder", category: "utility", language: "en", body: "Hi {{1}}, your appointment is on {{2}}. Reply to change it.", footer: "Kelin Cars" };

test("validate_whatsapp_template: a good template", () => {
  const { out } = run("validate_whatsapp_template", GOOD);
  assert.deepEqual(out, { valid: true, errors: [], warnings: [] });
});

test("validate_whatsapp_template: errors", () => {
  const cases: [Record<string, unknown>, RegExp][] = [
    [{ ...GOOD, name: "Booking Reminder" }, /lowercase/],
    [{ ...GOOD, body: "{{1}} your booking is confirmed" }, /first thing/],
    [{ ...GOOD, body: "Your booking is confirmed for {{1}}" }, /last thing/],
    [{ ...GOOD, body: "Hi {{1}} {{2}} welcome" }, /side by side/],
    [{ ...GOOD, body: "Hi {{1}}, see you on {{3}}. Thanks." }, /in order/],
    [{ ...GOOD, body: "Hi {{name}}, welcome to the shop." }, /numbers/],
    [{ ...GOOD, body: "x".repeat(1025) }, /limit is 1024/],
    [{ ...GOOD, footer: "Hi {{1}}" }, /Footer: no variables/],
    [{ ...GOOD, header: "Hello *you*" }, /formatting/],
    [{ ...GOOD, buttons: [{ type: "url", text: "Open", url: "http://x.com" }] }, /https/],
    [{ ...GOOD, buttons: [{ type: "phone", text: "Call", phone_number: "91234567" }] }, /E\.164/],
    [{ ...GOOD, buttons: [1, 2, 3].map((n) => ({ type: "url", text: `L${n}`, url: "https://x.com" })) }, /at most 2 URL/],
    [{ ...GOOD, category: "authentication", body: "Your code is {{1}}. Visit https://x.com to learn more." }, /links/],
  ];
  for (const [args, expected] of cases) {
    const { out } = run("validate_whatsapp_template", args);
    assert.equal(out.valid, false, JSON.stringify(args));
    assert.ok(out.errors.some((e: string) => expected.test(e)), `${expected} not in ${out.errors}`);
  }
});

test("validate_whatsapp_template: promotion in a utility template is a warning", () => {
  const { out } = run("validate_whatsapp_template", { ...GOOD, body: "Hi {{1}}, enjoy 20% off, limited time only. See you soon." });
  assert.equal(out.valid, true);
  assert.match(out.warnings[0], /marketing/);
});

test("convert_faq_to_knowledge: CSV", () => {
  const { out } = run("convert_faq_to_knowledge", { text: fixture("faq.csv"), format: "csv" });
  assert.deepEqual(out.faqs, [
    { question: "What are your opening hours?", answer: "We open 9am to 6pm, Monday to Saturday.", category: "Hours" },
    { question: "Do you take walk-ins?", answer: 'Yes, but booking is faster. Reply "book" to start.', category: "Booking" },
  ]);
  assert.equal(out.duplicates, 1);
  assert.equal(out.skipped.length, 1);
  assert.match(out.skipped[0].reason, /No answer/);
});

test("convert_faq_to_knowledge: Markdown with a default category", () => {
  const { out } = run("convert_faq_to_knowledge", { text: fixture("faq.md"), format: "markdown", category: "General" });
  assert.deepEqual(out.faqs, [
    { question: "Opening hours", answer: "We open 9am to 6pm, Monday to Saturday.", category: "General" },
    { question: "Do you take walk-ins?", answer: "Yes, but booking is faster.", category: "General" },
    { question: "Is parking free?", answer: "Yes, for 2 hours.", category: "General" },
  ]);
});

test("convert_faq_to_knowledge: too long answers are skipped, not cut", () => {
  const { out } = run("convert_faq_to_knowledge", { text: `Q: Long?\nA: ${"a".repeat(4001)}`, format: "markdown" });
  assert.equal(out.faqs.length, 0);
  assert.match(out.skipped[0].reason, /over 4000/);
});

test("server: initialize, list, call, notification, errors", () => {
  assert.equal((handle({ jsonrpc: "2.0", id: 1, method: "initialize" })!.result as any).serverInfo.name, "chatfairy-free-tools");
  const list = handle({ jsonrpc: "2.0", id: 2, method: "tools/list" })!.result as any;
  assert.equal(list.tools.length, 32);
  assert.ok(list.tools.every((t: any) => t.run === undefined && t.title));
  const call = handle({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "make_whatsapp_link", arguments: { phone: "+6591234567" } } })!.result as any;
  assert.match(call.content[0].text, /wa\.me\/6591234567/);
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  assert.equal(handle({ jsonrpc: "2.0", id: 4, method: "nope" })!.error!.code, -32601);
  assert.equal((handle({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "nope" } })!.result as any).isError, true);
});
