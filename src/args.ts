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

export function bool(input: Input, key: string, fallback: boolean): boolean {
  const v = input[key];
  if (v === undefined || v === null) return fallback;
  if (typeof v !== "boolean") throw new ToolError(`'${key}' must be true or false.`);
  return v;
}

export function list(input: Input, key: string, opts: { required?: boolean; max?: number } = {}): unknown[] | undefined {
  const v = input[key];
  if (v === undefined || v === null) {
    if (opts.required) throw new ToolError(`'${key}' is required.`);
    return undefined;
  }
  if (!Array.isArray(v)) throw new ToolError(`'${key}' must be a list.`);
  if (opts.max !== undefined && v.length > opts.max) throw new ToolError(`'${key}' has more than ${opts.max} items.`);
  return v;
}

/** A timestamp as an ISO 8601 string with a zone (Z or +08:00). Returns epoch milliseconds. */
export function instant(input: Input, key: string, opts: { required?: boolean } = {}): number | undefined {
  const v = str(input, key, { required: opts.required, max: 40 });
  if (v === undefined) return undefined;
  if (!/[zZ]$|[+-]\d{2}:?\d{2}$/.test(v)) throw new ToolError(`'${key}' needs a time zone, for example 2026-12-10T15:00:00+08:00.`);
  const ms = Date.parse(v);
  if (Number.isNaN(ms)) throw new ToolError(`'${key}' is not a valid date and time.`);
  return ms;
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
