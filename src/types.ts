/** Shapes shared by every tool and the stdio server. */

export type JsonSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties?: boolean;
};

export type ToolAnnotations = {
  readOnlyHint: true;
  destructiveHint: false;
  idempotentHint: true;
  openWorldHint: false;
};

/** Every free tool is pure: no network, no files, no account. */
export const PURE: ToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

export type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: JsonSchema;
  annotations: ToolAnnotations;
  run(input: Record<string, unknown>): unknown;
};

/** Thrown for bad input. The server turns it into an isError tool result. */
export class ToolError extends Error {}
