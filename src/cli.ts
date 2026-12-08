#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { callTool, SERVER_INFO, serveStdio } from "./server.ts";
import { TOOLS } from "./tools/index.ts";

const [command, name, json] = process.argv.slice(2);

const USAGE = `chatfairy-mcp ${SERVER_INFO.version}

  chatfairy-mcp                    Serve the free tools over stdio (MCP)
  chatfairy-mcp list               List the tools
  chatfairy-mcp run <tool> [json]  Run one tool; JSON arguments as an argument or on stdin
`;

if (command === undefined) {
  serveStdio();
} else if (command === "list") {
  for (const t of TOOLS) console.log(`${t.name}\t${t.title}`);
} else if (command === "run" && name) {
  const raw = json ?? (process.stdin.isTTY ? "{}" : readFileSync(0, "utf8") || "{}");
  let args: Record<string, unknown>;
  try {
    args = JSON.parse(raw);
  } catch {
    console.error(`The arguments are not valid JSON: ${raw.slice(0, 80)}`);
    process.exit(1);
  }
  const result = callTool(name, args);
  console.log(result.content[0]!.text);
  process.exitCode = result.isError ? 1 : 0;
} else if (command === "--version" || command === "-v") {
  console.log(SERVER_INFO.version);
} else {
  console.error(USAGE);
  process.exitCode = command === "--help" || command === "-h" ? 0 : 1;
}
