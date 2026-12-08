import { ToolError } from "./types.ts";

type Input = Record<string, unknown>;

export function str(input: Input, key: string, opts: { required?: boolean; max?: number } = {}): string | undefined {
  const v = input[key];
  if (v === undefined || v === null || v === "") {
    if (opts.required) throw new ToolError(`'${key}' is required.`);
    return undefined;
  }
  if (typeof v !== "string") throw new ToolError(`'${key}' must be a string.`);
  if (opts.max !== undefined && v.length > opts.max) throw new ToolError(`'${key}' is longer than ${opts.max} characters.`);
  return v;
}

export function int(input: Input, key: string, opts: { min?: number; max?: number; fallback: number }): number {
  const v = input[key];
  if (v === undefined || v === null) return opts.fallback;
  if (typeof v !== "number" || !Number.isInteger(v)) throw new ToolError(`'${key}' must be a whole number.`);
  if (opts.min !== undefined && v < opts.min) throw new ToolError(`'${key}' must be at least ${opts.min}.`);
  if (opts.max !== undefined && v > opts.max) throw new ToolError(`'${key}' must be at most ${opts.max}.`);
  return v;
}

export function oneOf<T extends string>(input: Input, key: string, allowed: readonly T[], fallback?: T): T {
  const v = input[key];
  if (v === undefined || v === null) {
    if (fallback !== undefined) return fallback;
    throw new ToolError(`'${key}' is required (one of ${allowed.join(", ")}).`);
  }
  if (typeof v !== "string" || !allowed.includes(v as T)) throw new ToolError(`'${key}' must be one of ${allowed.join(", ")}.`);
  return v as T;
}
