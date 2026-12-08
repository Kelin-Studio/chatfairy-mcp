# Third party notices

All source code in this repository is original work released under the MIT licence in [LICENSE](LICENSE). No code was copied from another project. The free tools in `src/` were written fresh from public specifications and from ChatFairy's own rate data. The open source projects we studied first are listed below so you can see where each idea came from.

## Used as a source of test data

### Standard Webhooks

- Project: https://github.com/standard-webhooks/standard-webhooks
- Licence: Apache License 2.0
- What we took: one published example (secret, message id, timestamp, body and the expected `v1` signature) from the specification, used as the test case "Standard Webhooks published vector" in `tests/tools.test.ts`. The signing method in `src/tools/verify-webhook-signature.ts` follows the written specification (HMAC-SHA256 over `id.timestamp.body`, base64, `v1,` prefix). We wrote the verifier ourselves and changed the shape completely: one function with three schemes (ChatFairy, Meta and Standard Webhooks) and a plain result object.
- Licence text: https://www.apache.org/licenses/LICENSE-2.0

## Public specifications and documents we followed

These are documents, not code. Nothing from them is redistributed here.

- Meta's WhatsApp Business Platform pricing and rate cards (message fees in `src/data/whatsapp-rates.ts`; the date they were read is in that file and in every estimate).
- Meta's WhatsApp message template guidelines (checks in `src/tools/validate-template.ts`).
- WhatsApp's click-to-chat link format `https://wa.me/<number>?text=<message>` (`src/tools/wa-link.ts`).
- ITU-T E.164 and the national numbering plans for the countries in `src/tools/format-e164.ts`.
- RFC 4180 for the CSV reader in `src/tools/faq-to-knowledge.ts`.
- Model Context Protocol specification, revision 2025-06-18 (`src/server.ts`).

## Projects we studied and did not copy from

Projects such as tongtree/walink-kit, snxstudio/lit-pigeon-whatsapp, talqui-oss/template-builder, libphonenumber-js, PapaParse and octokit/webhooks.js are MIT or Apache licensed and showed which edge cases matter (country codes with a leading zero, button limits, replay windows). Projects under GPL, AGPL or LGPL licences, such as whatsmeow and wppconnect, were not read for code. The full research list is in the ChatFairy agent notes, not in this repository.

If a future release adapts code from an open source project, its licence text, the changes made and the file that holds it will be listed here, one section per project.

The hosted ChatFairy server is a separate product and is not part of this repository.
