import { ToolError } from "../types.ts";

/** A number input, whole or not. Kept here because only two tools need it. */
export function num(input: Record<string, unknown>, key: string, opts: { min: number; max: number; fallback: number }): number {
  const v = input[key];
  if (v === undefined || v === null) return opts.fallback;
  if (typeof v !== "number" || !Number.isFinite(v)) throw new ToolError(`'${key}' must be a number.`);
  if (v < opts.min || v > opts.max) throw new ToolError(`'${key}' must be between ${opts.min} and ${opts.max}.`);
  return v;
}
