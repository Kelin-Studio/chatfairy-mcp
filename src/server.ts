import { TOOLS } from "./tools/index.ts";
import { ToolError } from "./types.ts";

export const SERVER_INFO = { name: "chatfairy-free-tools", title: "ChatFairy free tools", version: "1.2.0" };
const PROTOCOL = "2025-06-18";

type Request = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
type Response = { jsonrpc: "2.0"; id: string | number | null; result?: unknown; error?: { code: number; message: string } };

export function callTool(name: unknown, args: unknown): { content: { type: "text"; text: string }[]; structuredContent?: unknown; isError?: boolean } {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return { content: [{ type: "text", text: `Unknown tool: ${String(name)}` }], isError: true };
  try {
    const out = tool.run((args ?? {}) as Record<string, unknown>);
    return { content: [{ type: "text", text: JSON.stringify(out, null, 2) }], structuredContent: out };
  } catch (e) {
    if (e instanceof ToolError) return { content: [{ type: "text", text: e.message }], isError: true };
    throw e;
  }
}

/** Handles one JSON-RPC message. Returns null for notifications, which get no reply. */
export function handle(msg: Request): Response | null {
  const id = msg.id;
  if (id === undefined) return null;
  const reply = (result: unknown): Response => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string): Response => ({ jsonrpc: "2.0", id, error: { code, message } });
  switch (msg.method) {
    case "initialize":
      return reply({ protocolVersion: PROTOCOL, capabilities: { tools: {} }, serverInfo: SERVER_INFO });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS.map(({ run: _run, ...descriptor }) => descriptor) });
    case "tools/call":
      try {
        return reply(callTool(msg.params?.name, msg.params?.arguments));
      } catch {
        return fail(-32603, "Tool failed unexpectedly.");
      }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

/** Newline-delimited JSON-RPC over stdio, the transport every local MCP client speaks. */
export function serveStdio(): void {
  let buffer = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk: string) => {
    buffer += chunk;
    let newline: number;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let out: Response | null;
      try {
        out = handle(JSON.parse(line) as Request);
      } catch {
        out = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } };
      }
      if (out) process.stdout.write(`${JSON.stringify(out)}\n`);
    }
  });
}
