---
name: chatfairy-webhooks
description: Receive and verify ChatFairy webhooks from code, and call ChatFairy's REST API with an organisation API key. Use when writing a server or script that must react to WhatsApp or Telegram conversations in ChatFairy, check the X-ChatFairy-Signature header, or send an approved WhatsApp template.
---

# ChatFairy webhooks and API from code

Human guide: https://chatfairy.chat/developers

## Webhooks

An owner or admin sets an HTTPS endpoint under Settings, Webhooks and picks events. Saving the first time issues a signing secret (`whsec_...`). Events: `message.created`, `conversation.updated` and `ping`.

Each event is a JSON POST with these headers:

- `X-ChatFairy-Event`: the event type.
- `X-ChatFairy-Delivery`: the event id. Delivery is at least once, so ignore an id you have already handled.
- `X-ChatFairy-Signature`: `t=<unix seconds>,v1=<hex>`.

`v1` is the hex HMAC-SHA256 of `"<t>.<raw body>"` with the signing secret as the key. Verify against the raw body bytes, never a re-serialised object, and reject a `t` more than 300 seconds from your clock.

```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verify(secret: string, rawBody: string, header: string | null, now = Date.now() / 1000) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  const t = Number(parts.t);
  if (!Number.isInteger(t) || Math.abs(now - t) > 300 || !parts.v1) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
```

Answer with any 2xx within 5 seconds. Timeouts, network errors and 5xx are retried, up to 3 attempts.

## REST API

Authenticate with an organisation API key (`cfk_...`, issued by ChatFairy support on request) as `Authorization: Bearer <key>`.

- `POST /api/v1/messages/template`: send an approved Meta template to one number.
- `GET /api/v1/messages`: messages since a timestamp.
- `GET /api/v1/whatsapp/templates`: templates with review status.
- `POST /api/v1/whatsapp/templates`: submit a template to Meta.

Limits: 30 requests a minute on the template endpoint, 120 on the list endpoints. No broadcast endpoint exists.
