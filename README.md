# ChatFairy MCP server

<img src="assets/logo.png" width="72" alt="ChatFairy logo" align="right">

[ChatFairy](https://chatfairy.chat) is an AI assistant for WhatsApp and Telegram. Connect it to Claude, ChatGPT, Cursor or any MCP app and the app can explain ChatFairy, quote its pricing, estimate your WhatsApp Business fees by country and, once you sign in, read and reply to your conversations.

Cline and other agents: see [llms-install.md](llms-install.md).

## Connect

No sign-in needed for the public server:

```
https://chatfairy.chat/api/mcp/public
```

| App | How |
| --- | --- |
| Claude | Settings → Connectors → **Add custom connector**, paste the address |
| ChatGPT | Settings → Apps → Advanced → **Developer mode**, create an app with the address, **No authentication** |
| Claude Code | `claude mcp add --transport http chatfairy https://chatfairy.chat/api/mcp/public` |
| Cursor | [Add to Cursor](https://cursor.com/install-mcp?name=chatfairy&config=eyJ1cmwiOiJodHRwczovL2NoYXRmYWlyeS5jaGF0L2FwaS9tY3AvcHVibGljIn0), or the server from `.mcp.json` in this repo |
| Gemini CLI | `gemini extensions install https://github.com/Kelin-Studio/chatfairy-mcp` |
| Any Agent Plugins client | This repo is an [Agent Plugins](https://agent-plugins.org) package: `plugin.json` + `mcp.json` + `skills/` |
| VS Code | `.vscode/mcp.json`: `{"servers":{"chatfairy":{"type":"http","url":"https://chatfairy.chat/api/mcp/public"}}}` |

To work with your own conversations, use `https://chatfairy.chat/api/mcp` instead. It signs in to your ChatFairy account (OAuth 2.1 with PKCE and dynamic client registration), asks which business to connect, and adds the account tools below. Code and scripts can send an organisation API key as a Bearer token instead. No tool changes billing, spends money, sends a paid WhatsApp template or reads channel credentials.

Then ask:

- "What is ChatFairy, and is it right for a car workshop?"
- "How much does ChatFairy cost in Malaysia?"
- "What would 3,000 WhatsApp replies a month cost in Singapore?"
- With an account: "Which conversations need a human today?" and "Draft a reply to the customer asking about Saturday slots."

## Tools

| Tool | Sign-in | Changes data | What it does |
| --- | --- | --- | --- |
| `explain_chatfairy` | no | no | What ChatFairy is, who it suits and who it does not |
| `get_pricing` | no | no | Beta terms and the planned Pro price in your currency |
| `estimate_whatsapp_cost` | no | no | Monthly estimate of Meta's WhatsApp fees by country and message category |
| `list_conversations` | yes | no | Inbox conversations, filtered by status, channel, unread or needs-human |
| `get_conversation` | yes | no | One conversation with messages and notes |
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

Every tool carries a title and read-only or destructive hints, so your app can ask before it acts. Customer messages come back marked as untrusted text. Calls are rate limited (reads 120 a minute, changes 20 a minute per connection) and recorded in your ChatFairy audit log without message text.

## Links

- Docs: https://chatfairy.chat/developers/mcp
- Webhooks and REST API: https://chatfairy.chat/developers (the `chatfairy-webhooks` skill here has the signature check)
- ChatGPT app package (the ZIP uploaded to the app directory): [`chatgpt-plugin/`](chatgpt-plugin/)
- For coding agents: [AGENTS.md](AGENTS.md), https://chatfairy.chat/llms.txt, https://chatfairy.chat/agents.md
- Server card: https://chatfairy.chat/.well-known/mcp/server-card.json
- Official MCP Registry: `chat.chatfairy/mcp`
- Support: support@chatfairy.chat
- Privacy: https://chatfairy.chat/legal/privacy

This repo holds the client configuration, two skills (`npx skills add Kelin-Studio/chatfairy-mcp`: `chatfairy` for chat apps, `chatfairy-webhooks` for code), an Agent Plugins manifest and the plugin manifests for Cursor and Claude Code. The server itself is hosted by ChatFairy.

MIT licensed. © Kelin Studio Pte. Ltd.
