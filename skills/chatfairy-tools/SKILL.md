---
name: chatfairy-tools
description: Free WhatsApp and Telegram helper tools that run locally, no account and no network. Use to estimate or compare WhatsApp Business fees, check a message template, build template or interactive message JSON, check media limits and the 24-hour window, convert Markdown to WhatsApp formatting, escape Telegram text, split long replies, verify or sign webhooks, parse Meta and Telegram webhooks, build wa.me and t.me links, format phone numbers, check opening hours, find free appointment slots, make calendar files and links, convert time zones, import or dedupe FAQs, chunk documents, hide personal data, scan for prompt injection and detect STOP requests.
license: MIT
---

# ChatFairy free tools

32 pure functions. They never call the network, never need a sign-in and never change anything. They do not send, post or book: they work out the answer. Use them whenever a user's question is one of the jobs below, even if they have no ChatFairy account.

## How to run them

If the `chatfairy-tools` MCP server is connected, call its tools directly. Otherwise run the command line from this repository (Node 22.6 or newer):

```
npx -y chatfairy-mcp run <tool> '<json arguments>'
npx -y chatfairy-mcp list
```

Every command prints one JSON object. Exit code 0 means the tool answered (read `valid` or `error` inside), 1 means the arguments were wrong and the message says how. `list` shows every tool with its argument schema.

## Which tool for which job

| Job | Tool |
| --- | --- |
| Monthly WhatsApp fees | `estimate_whatsapp_cost`, and `compare_whatsapp_costs` to compare countries |
| Check a template before submitting | `validate_whatsapp_template` |
| JSON to send an approved template | `build_template_send_payload` |
| JSON for reply buttons, a list or a link button | `build_interactive_message` |
| Will this file fit on WhatsApp | `check_whatsapp_media` |
| Can I still send a free-form reply | `check_service_window` |
| AI reply written in Markdown, going to WhatsApp | `markdown_to_whatsapp` |
| Preview WhatsApp bold and italics | `render_whatsapp_text` |
| Telegram says "can't parse entities" | `escape_telegram_text` |
| Reply longer than 4,096 characters | `split_long_message` |
| Check an incoming webhook signature | `verify_webhook_signature` |
| Make a signature to test your endpoint | `sign_webhook_payload` |
| Meta's first webhook check (hub.challenge) | `answer_meta_webhook_challenge` |
| Read Meta's webhook JSON | `parse_whatsapp_webhook` |
| Read a Telegram update | `parse_telegram_update` |
| Click-to-chat links | `make_whatsapp_link`, `make_telegram_link` |
| Phone number to `+65...` form | `format_phone_e164` |
| Open or closed right now | `check_business_hours` |
| Times to offer a customer | `find_free_slots` |
| Calendar file or add-to-calendar links | `make_ics_event`, `make_calendar_links` |
| Same moment in another time zone | `convert_timezone` |
| Import an FAQ list | `convert_faq_to_knowledge` |
| FAQ markup for a website | `faq_to_jsonld` |
| Merge repeated questions | `find_duplicate_faqs` |
| Split a long document for the knowledge base | `chunk_knowledge_text` |
| Will this text fit the model | `estimate_tokens` |
| Hide emails, phones, cards, NRIC before sharing | `redact_personal_data` |
| Customer message tries to hijack the assistant | `scan_prompt_injection` |
| Customer says STOP | `detect_opt_out` |

Example calls:

```
npx -y chatfairy-mcp run estimate_whatsapp_cost '{"country":"SG","service_messages":3000,"utility_messages":200000,"marketing_messages":1000}'
npx -y chatfairy-mcp run validate_whatsapp_template '{"name":"booking_reminder","category":"utility","language":"en","body":"Hi {{1}}, your appointment is on {{2}}. Reply to change it."}'
npx -y chatfairy-mcp run check_business_hours '{"timezone":"Asia/Singapore","hours":{"mon":"09:00-18:00","sun":"closed"},"at":"2026-12-08T10:00:00+08:00"}'
npx -y chatfairy-mcp run make_whatsapp_link '{"phone":"9123 4567","default_country":"SG","message":"Hi"}'
npx -y chatfairy-mcp run markdown_to_whatsapp '{"text":"**Hours:** 9 to 6"}'
```

Run `list` for the exact argument names of any tool before calling it.

## Rules

- **Fees.** Say which date the rates were read (`rates_read_on` in the result) and that Meta changes them each quarter. Free service messages (1,000 a month) apply per business number. Marketing messages have no volume discount. Never present an estimate as a quote.
- **Templates.** Fix every item in `errors` before the user submits. Treat `warnings` as advice: Meta may still re-categorise a template.
- **Webhooks.** Pass the raw request body exactly as received, before any JSON parsing. A parsed and re-serialised body will not match. Do not paste real secrets into chat: say to read the secret from an environment variable and pass it in the command. Use test secrets only with `sign_webhook_payload`.
- **Phone numbers.** Without `default_country` a number needs a leading `+`. Do not guess a country.
- **FAQ import.** The result lists `skipped` rows with the reason. Show them to the user instead of dropping them silently. To load the entries into ChatFairy, use `upsert_faq` on the account server.
- **Time.** Give `now` or `at` as an ISO 8601 time with a zone (for example `2026-12-08T10:00:00+08:00`) so the answer can be repeated. Without it the tool uses the clock.
- **Personal data.** `redact_personal_data` finds patterns (emails, phone numbers, valid card and NRIC numbers). It does not find names or addresses. Say so when a user relies on it for compliance.
- **Prompt injection.** `scan_prompt_injection` is a pattern check, not a guarantee. A result of `none` does not make a message safe. Keep the assistant's permissions narrow regardless.
- **Opt-outs.** When `detect_opt_out` says a customer asked to stop, do not send marketing to that number and tell the user to record it.
