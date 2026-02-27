/**
 * Maps source data to target payload using path-style keys
 */

import type { DataMapping } from './types.js';

function getByPath(obj: unknown, path: string): unknown {
  if (!path) return obj;
  const parts = path.replace(/^\./, '').split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function setByPath(target: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.replace(/^\./, '').split('.');
  let current = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    const nextKey = parts[i + 1];
    const nextIsNum = /^\d+$/.test(nextKey);
    if (!(key in current) || typeof (current as Record<string, unknown>)[key] !== 'object') {
      (current as Record<string, unknown>)[key] = nextIsNum ? [] : {};
    }
    current = (current as Record<string, unknown>)[key] as Record<string, unknown>;
  }
  (current as Record<string, unknown>)[parts[parts.length - 1]] = value;
}

function transformValue(value: unknown, transform?: DataMapping['transform']): unknown {
  if (value === undefined || value === null) return value;
  switch (transform) {
    case 'string':
      return String(value);
    case 'number':
      return Number(value);
    case 'json':
      return typeof value === 'string' ? JSON.parse(value) : value;
    case 'passthrough':
    default:
      return value;
  }
}

export function applyMapping(
  source: Record<string, unknown>,
  mapping: DataMapping[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const m of mapping) {
    const value = getByPath(source, m.sourcePath);
    const transformed = transformValue(value, m.transform);
    setByPath(result, m.targetKey, transformed);
  }
  return result;
}

/**
 * Build request body/query for a step from flow input and previous step outputs
 */
export function buildStepInput(
  flowInput: Record<string, unknown>,
  stepOutputs: Record<string, unknown>,
  mapping?: DataMapping[]
): Record<string, unknown> {
  const source = { ...flowInput, ...stepOutputs };
  if (!mapping || mapping.length === 0) return source;
  return applyMapping(source, mapping);
}
