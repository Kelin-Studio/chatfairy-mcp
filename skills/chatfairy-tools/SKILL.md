---
name: chatfairy-tools
description: Free WhatsApp helper tools that run locally, no account and no network. Use to estimate monthly WhatsApp Business fees by country, check a message template against Meta's rules before submitting it, verify a webhook signature (ChatFairy, Meta or Standard Webhooks), build a wa.me click-to-chat link, format a phone number to E.164, or turn a CSV or Markdown FAQ list into ChatFairy knowledge entries.
license: MIT
---

# ChatFairy free tools

Six pure functions. They never call the network, never need a sign-in and never change anything. Use them whenever a user's question is one of the jobs below, even if they have no ChatFairy account.

## How to run them

If the `chatfairy-tools` MCP server is connected, call its tools directly. Otherwise run the command line from this repository (Node 22.6 or newer):

```
npx -y chatfairy-mcp run <tool> '<json arguments>'
```

Every command prints one JSON object. Exit code 0 means the tool answered (read `valid` or `error` inside), 1 means the arguments were wrong and the message says how.

| Job | Tool | Example |
| --- | --- | --- |
| Monthly WhatsApp fees | `estimate_whatsapp_cost` | `'{"country":"SG","service_messages":3000,"utility_messages":200000,"marketing_messages":1000}'` |
| Check a template | `validate_whatsapp_template` | `'{"name":"booking_reminder","category":"utility","language":"en","body":"Hi {{1}}, your appointment is on {{2}}. Reply to change it."}'` |
| Check a webhook | `verify_webhook_signature` | `'{"scheme":"chatfairy","secret":"whsec_...","body":"<raw body>","signature":"t=...,v1=..."}'` |
| Click-to-chat link | `make_whatsapp_link` | `'{"phone":"9123 4567","default_country":"SG","message":"Hi"}'` |
| Phone to E.164 | `format_phone_e164` | `'{"number":"012-345 6789","default_country":"MY"}'` |
| FAQ import | `convert_faq_to_knowledge` | `'{"text":"Q: Hours?\nA: 9 to 6.","format":"markdown"}'` |

## Rules

- **Fees.** Say which date the rates were read (`rates_read_on` in the result) and that Meta changes them each quarter. Free service messages (1,000 a month) apply per business number. Marketing messages have no volume discount. Never present an estimate as a quote.
- **Templates.** Fix every item in `errors` before the user submits. Treat `warnings` as advice: Meta may still re-categorise a template.
- **Webhooks.** Pass the raw request body exactly as received, before any JSON parsing. A parsed and re-serialised body will not match. Do not paste real secrets into chat: say to read the secret from an environment variable and pass it in the command.
- **Phone numbers.** Without `default_country` a number needs a leading `+`. Do not guess a country.
- **FAQ import.** The result lists `skipped` rows with the reason. Show them to the user instead of dropping them silently. To load the entries into ChatFairy, use `upsert_faq` on the account server.
