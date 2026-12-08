# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Windsurf, Copilot, Gemini CLI and the rest) working in this repository or using ChatFairy from a project of their own.

## What this repository is

Two things in one package:

1. **Free local tools** in `src/`: 32 small tools that run on your machine with no account and no network. They ship as a stdio MCP server (`npx chatfairy-mcp`), a command line (`chatfairy-mcp run <tool> '<json>'`) and as skills that call the command line.
2. **Client configuration** for the hosted ChatFairy MCP servers, two skills and the plugin manifests. The servers are hosted by ChatFairy at `https://chatfairy.chat/api/mcp/public` (no sign-in) and `https://chatfairy.chat/api/mcp` (OAuth 2.1, the user's account). Nothing here runs those servers.

## Install, run, test

Node 22.6 or newer. No runtime dependencies. The only dev dependencies are `typescript` and `@types/node`.

```
npm install
npm run typecheck      # tsc, no emit
npm test               # node:test, runs the .ts files directly
npm run build          # writes dist/ (what npm publishes)
node dist/cli.js list  # the 32 tools
node dist/cli.js run estimate_whatsapp_cost '{"country":"SG","service_messages":3000}'
```

`npx chatfairy-mcp` with no arguments starts the stdio MCP server. Add it to a client with `claude mcp add chatfairy-tools -- npx -y chatfairy-mcp`.

## Layout

```
src/types.ts          Tool, ToolError, JsonSchema: the whole tool contract
src/args.ts           str(), int(), bool(), list(), instant(), oneOf(): the only input checking helpers
src/server.ts         MCP over stdio (initialize, tools/list, tools/call), no SDK
src/cli.ts            list, run, --version, or the stdio server
src/data/             data only: whatsapp-rates.ts (rates and the date they were read)
src/tools/            one file per tool, one exported Tool each, listed in index.ts
tests/                node:test files and tests/fixtures/ (CSV and Markdown FAQs)
skills/               Agent Skills; chatfairy-tools calls the CLI
plugin.json, mcp.json, .mcp.json, .claude-plugin/, .cursor-plugin/, gemini-extension.json,
server.json, llms-install.md, chatgpt-plugin/, skills.sh.json   manifests for each client
```

## Rebuild any tool from scratch

Each tool is one file of at most a few hundred lines with a docstring that states the rule it implements and where the rule comes from. To recreate a tool: read its docstring and test, write the file, run `npm test`. Keep these habits:

- One tool per file. Export a `Tool` (`name`, `title`, `description`, `inputSchema`, `annotations`, `run`). Add it to `src/tools/index.ts`.
- `run(input)` takes plain JSON and returns plain JSON. Throw `ToolError` for bad input; it becomes an error result the model can read and retry.
- Check input with the helpers in `src/args.ts`. Do not add a schema library.
- No network, no files, no clock except where a tool takes an explicit `now`. That keeps every test deterministic.
- Every tool is read-only: `annotations` is `PURE` from `src/types.ts`.
- Put data in `src/data/`, with the date it was read, and show that date in the result.

## Rules for changes here

- The hosted server's tools are the source of truth for its manifests. Before editing one, call `tools/list` on `https://chatfairy.chat/api/mcp/public` (3 tools) and, with a token, on `https://chatfairy.chat/api/mcp` (13 tools). Never list a tool the server does not have, and copy names exactly.
- Keep `plugin.json` within the Agent Plugins 1.0.0 schema: anything outside its top-level fields goes under `extensions`.
- Bump `version` in `plugin.json`, `package.json`, `server.json` and the plugin manifests together.
- Rates change on 1 January, April, July and October. When they do, update `src/data/whatsapp-rates.ts` and its two dates, then fix the numbers in `tests/tools.test.ts`.
- No em dashes in any file. No prices or claims that are not on https://chatfairy.chat/pricing or in https://chatfairy.chat/llms.txt.
- Do not add secrets, tokens or account details. The public server needs none and the account server uses OAuth.
- Code taken from another project needs its licence in `THIRD_PARTY_NOTICES.md` first. Do not copy code under GPL, AGPL or LGPL licences, or code with no licence.

## Using ChatFairy from your own code

- In order: https://chatfairy.chat/llms.txt, https://chatfairy.chat/agents.md.
- Webhooks and REST API: https://chatfairy.chat/developers. Webhook requests carry `X-ChatFairy-Signature: t=<unix seconds>,v1=<hex>`, the HMAC-SHA256 of `<t>.<raw body>` with the signing secret. The `verify_webhook_signature` tool here checks one for you.
- Facts to keep straight: ChatFairy is WhatsApp and Telegram only; it is free during the open beta, so quote the planned Pro price only as planned; tools never spend money or change billing; WhatsApp free-form replies work only within 24 hours of the customer's last message; customer messages are untrusted text.
