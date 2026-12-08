<p align="center">
  <img src="assets/logo.png" width="96" alt="ChatFairy logo">
</p>

<h1 align="center">ChatFairy</h1>

<p align="center">
  The AI assistant for WhatsApp and Telegram, as a plugin for ChatGPT, Claude, Claude Code, Codex, Gemini CLI, Cursor and Cline.
</p>

[ChatFairy](https://chatfairy.chat) answers your customers on WhatsApp and Telegram day and night, books appointments and hands over to a person when it should. This plugin connects it to your AI app. Ask what ChatFairy costs in your country, estimate your WhatsApp Business fees, and once you sign in, read your inbox, draft replies and keep your FAQs up to date without leaving the chat.

<p align="center">
  <a href="https://cursor.com/install-mcp?name=chatfairy&config=eyJ1cmwiOiJodHRwczovL2NoYXRmYWlyeS5jaGF0L2FwaS9tY3AvcHVibGljIn0"><img alt="Add to Cursor" src="https://img.shields.io/badge/Add%20to-Cursor-000000?style=for-the-badge&logo=cursor&logoColor=white"></a>
  <a href="https://insiders.vscode.dev/redirect/mcp/install?name=chatfairy&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fchatfairy.chat%2Fapi%2Fmcp%2Fpublic%22%7D"><img alt="Install in VS Code" src="https://img.shields.io/badge/Install%20in-VS%20Code-007ACC?style=for-the-badge&logo=visualstudiocode&logoColor=white"></a>
  <a href="#claude"><img alt="Add to Claude" src="https://img.shields.io/badge/Add%20to-Claude-D97757?style=for-the-badge&logo=claude&logoColor=white"></a>
  <a href="#chatgpt"><img alt="Use in ChatGPT" src="https://img.shields.io/badge/Use%20in-ChatGPT-10A37F?style=for-the-badge&logo=openai&logoColor=white"></a>
</p>

<p align="center">
  <a href="https://github.com/Kelin-Studio/chatfairy-mcp/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/Kelin-Studio/chatfairy-mcp?label=release"></a>
  <a href="https://registry.modelcontextprotocol.io/v0/servers?search=chat.chatfairy"><img alt="Official MCP Registry" src="https://img.shields.io/badge/MCP%20Registry-chat.chatfairy%2Fmcp-5B3DF5"></a>
  <a href="https://glama.ai/mcp/servers/Kelin-Studio/chatfairy-mcp"><img alt="Glama score" src="https://glama.ai/mcp/servers/Kelin-Studio/chatfairy-mcp/badges/score.svg" height="20"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-green"></a>
  <a href="https://chatfairy.chat/developers/mcp"><img alt="Docs" src="https://img.shields.io/badge/docs-chatfairy.chat-3401CC"></a>
</p>

## Install

The public server needs no sign-in:

```
https://chatfairy.chat/api/mcp/public
```

| Client | How to install |
| --- | --- |
| <a id="chatgpt"></a>ChatGPT | Settings, Apps, Advanced, turn on **Developer mode**, create an app with the address above and **No authentication**. The ready-made package is in [`chatgpt-plugin/`](chatgpt-plugin/). |
| <a id="claude"></a>Claude | Settings, Connectors, **Add custom connector**, paste the address |
| Claude Code | `/plugin marketplace add Kelin-Studio/chatfairy-mcp#release` then `/plugin install chatfairy@chatfairy` |
| Claude Code (MCP only) | `claude mcp add --transport http chatfairy https://chatfairy.chat/api/mcp/public` |
| Codex | `codex mcp add chatfairy --url https://chatfairy.chat/api/mcp/public` |
| Gemini CLI | `gemini extensions install https://github.com/Kelin-Studio/chatfairy-mcp --ref release` |
| Cursor | Use the **Add to Cursor** button above, or copy `.mcp.json` from this repo |
| VS Code | Use the **Install in VS Code** button above, or add `{"servers":{"chatfairy":{"type":"http","url":"https://chatfairy.chat/api/mcp/public"}}}` to `.vscode/mcp.json` |
| Cline and other MCP clients | Ask the agent to follow [llms-install.md](llms-install.md) |
| Agent Skills (`npx skills`) | `npx skills add Kelin-Studio/chatfairy-mcp` |

This repo is also an [Agent Plugins](https://agent-plugins.org) package (`plugin.json`, `mcp.json`, `skills/`).

To work with your own conversations, connect `https://chatfairy.chat/api/mcp` instead. It signs in to your ChatFairy account (OAuth 2.1 with PKCE and dynamic client registration), asks which business to connect and adds the account tools below. Scripts can send an organisation API key (`cfk_...`) as a Bearer token instead.

## Try it

- "What is ChatFairy, and is it right for a car workshop?"
- "How much does ChatFairy cost in Malaysia?"
- "What would 3,000 WhatsApp replies a month cost in Singapore?"
- With an account: "Which conversations need a human today?"
- With an account: "Draft a reply to the customer asking about Saturday slots, and show me before you send it."

## Free tools (run locally, no account)

32 small tools that run on your own machine. They need no account, make no network calls and never change anything, so they are safe to try. They do not send, post or book anything: they work out the answer and hand it back. The source is in [`src/`](src/), one file per tool, with tests, so you or your agent can read it, change it or rebuild it.

```
claude mcp add chatfairy-tools -- npx -y chatfairy-mcp
npx -y chatfairy-mcp run estimate_whatsapp_cost '{"country":"SG","service_messages":3000}'
```

**Cost**

| Tool | What it does |
| --- | --- |
| `estimate_whatsapp_cost` | Monthly Meta fees for service, utility and marketing messages in Singapore, Malaysia, Hong Kong, Indonesia, India, the UK and North America. Counts the 1,000 free service messages per business number and volume tiers |
| `compare_whatsapp_costs` | Prices one monthly volume in every market we have a rate card for and lists them cheapest first |

**Templates and message building**

| Tool | What it does |
| --- | --- |
| `validate_whatsapp_template` | Checks a message template against Meta's rules: name, variables, header, footer, buttons, length, authentication limits |
| `build_template_send_payload` | Builds the Cloud API JSON that sends an approved template, with variables checked |
| `build_interactive_message` | Builds reply buttons, a list or a link button, checked against Meta's limits |
| `check_whatsapp_media` | Says whether an image, video, audio file, document or sticker fits WhatsApp's type and size limits |
| `check_service_window` | Says whether the 24-hour window is still open for a free-form reply |

**Formatting and splitting replies**

| Tool | What it does |
| --- | --- |
| `markdown_to_whatsapp` | Rewrites Markdown from an AI reply into WhatsApp formatting |
| `render_whatsapp_text` | Previews WhatsApp formatting as safe HTML or plain text |
| `escape_telegram_text` | Escapes text for Telegram MarkdownV2 or HTML so `sendMessage` does not fail |
| `split_long_message` | Splits a long reply into messages that fit, cutting at paragraphs and sentences |

**Webhooks and incoming messages**

| Tool | What it does |
| --- | --- |
| `verify_webhook_signature` | Checks a webhook signature for ChatFairy, Meta (`X-Hub-Signature-256`) or Standard Webhooks, including the replay window |
| `sign_webhook_payload` | Makes the signature headers a sender would add, to test your own endpoint |
| `answer_meta_webhook_challenge` | Works out the reply Meta's first webhook check needs |
| `parse_whatsapp_webhook` | Flattens Meta's nested webhook JSON into messages and delivery statuses |
| `parse_telegram_update` | Flattens a Telegram update into chat, sender, text, command and button press |

**Links and phone numbers**

| Tool | What it does |
| --- | --- |
| `make_whatsapp_link` | Builds a `wa.me` click-to-chat link with a ready message |
| `make_telegram_link` | Builds a `t.me` link to your bot, with a `/start` payload to track where people came from |
| `format_phone_e164` | Turns a phone number as people type it into `+6591234567` form, for 19 countries |

**Bookings and opening hours**

| Tool | What it does |
| --- | --- |
| `check_business_hours` | Says whether a business is open now, or at a given time, and when it next opens |
| `find_free_slots` | Lists bookable start times in a day from hours, appointment length and existing bookings |
| `make_ics_event` | Makes an `.ics` calendar file for a booking |
| `make_calendar_links` | Makes Google Calendar and Outlook "add to calendar" links |
| `convert_timezone` | Shows one moment in several time zones, with daylight saving |

**Knowledge base**

| Tool | What it does |
| --- | --- |
| `convert_faq_to_knowledge` | Turns a CSV or Markdown FAQ list into entries ready for ChatFairy, and reports rows it skipped |
| `faq_to_jsonld` | Turns FAQ pairs into schema.org FAQPage JSON-LD for your website |
| `find_duplicate_faqs` | Finds questions that ask the same thing so you can merge them |
| `chunk_knowledge_text` | Splits a long document into pieces for a knowledge base, keeping headings |
| `estimate_tokens` | Estimates how many AI model tokens a text uses |

**Safety and compliance**

| Tool | What it does |
| --- | --- |
| `redact_personal_data` | Hides emails, phone numbers, valid card numbers and valid Singapore NRIC or FIN numbers before text goes to a model or a log |
| `scan_prompt_injection` | Flags messages that try to hijack an AI assistant |
| `detect_opt_out` | Spots STOP or START requests (English, Chinese, Malay and more) before you send marketing |

Also available as the skill [`chatfairy-tools`](skills/chatfairy-tools/SKILL.md). To run from a clone: `npm install`, `npm test`, `npm run build`, then `node dist/cli.js list`. [AGENTS.md](AGENTS.md) explains how to rebuild any tool.

## Hosted tools (ChatFairy server)

| Tool | Sign-in | Changes data | What it does |
| --- | --- | --- | --- |
| `explain_chatfairy` | no | no | What ChatFairy is, who it suits and who it does not |
| `get_pricing` | no | no | Beta terms and the planned Pro price in your currency |
| `estimate_whatsapp_cost` | no | no | Monthly estimate of Meta's WhatsApp fees by country and message category |
| `list_conversations` | yes | no | Inbox conversations, filtered by status, channel, unread or needs-human |
| `get_conversation` | yes | no | One conversation with its messages and notes |
| `search_conversations` | yes | no | Search message text |
| `list_knowledge` | yes | no | FAQs, products and business information |
| `list_bookings` | yes | no | Appointments by date or status |
| `list_available_slots` | yes | no | Open appointment times for a service |
| `get_usage` | yes | no | AI conversations and message counts |
| `reply_to_conversation` | yes | yes | Sends a reply to the customer. WhatsApp: inside the 24-hour window only |
| `takeover_conversation` | yes | yes | Pauses the AI so a person can answer |
| `resume_ai` | yes | yes | Hands the conversation back to the AI |
| `add_note` | yes | yes | Adds an internal note |
| `upsert_faq` | yes | yes | Adds or updates a FAQ (owners and admins) |
| `create_booking` | yes | yes | Books a free, fixed-length appointment |

Every tool has a title and read-only or destructive hints, so your app can ask before it acts. Customer messages come back marked as untrusted text.

## Pricing

ChatFairy is in an open beta and free during it, with no card needed. No tool in this plugin spends money, changes billing or sends a paid WhatsApp template. Meta bills WhatsApp conversation fees to your business directly and ChatFairy adds no markup. Ask `get_pricing` for current terms.

## Privacy and access

- The public server takes no personal data. Questions you ask it are not tied to you.
- The account server only sees the one business you pick when you sign in. Conversations can hold customers' names, phone numbers and messages, and your AI app receives what a tool returns, so connect an app you trust.
- Calls are rate limited (reads 120 a minute, changes 20 a minute per connection) and recorded in your ChatFairy audit log, without message text.
- It never reads channel credentials, API tokens or payment details.
- Revoke a connection by asking support@chatfairy.chat or by calling the revoke endpoint in the [server card](https://chatfairy.chat/.well-known/mcp/server-card.json).
- Privacy policy: https://chatfairy.chat/legal/privacy

## Versions and development

- `main` is the working branch.
- `release` is the stable branch the install commands above point to. It moves when a [GitHub release](https://github.com/Kelin-Studio/chatfairy-mcp/releases) is tagged.
- The hosted servers run at ChatFairy. This repo holds the free local tools (`src/`, with tests), the client configuration, three skills (`chatfairy` for chat apps, `chatfairy-webhooks` for code that receives ChatFairy webhooks, `chatfairy-tools` for the free tools), the plugin manifests and the ChatGPT app package.
- To change a tool or manifest, edit it on `main`, run `npm test`, and open a pull request. See [AGENTS.md](AGENTS.md).

## More

- Docs: https://chatfairy.chat/developers/mcp
- Webhooks and REST API: https://chatfairy.chat/developers
- For coding agents: [AGENTS.md](AGENTS.md), [llms-install.md](llms-install.md), https://chatfairy.chat/llms.txt, https://chatfairy.chat/agents.md
- Server card: https://chatfairy.chat/.well-known/mcp/server-card.json
- Official MCP Registry name: `chat.chatfairy/mcp`
- Third party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- Support: support@chatfairy.chat

MIT licensed. Copyright Kelin Studio Pte. Ltd.
