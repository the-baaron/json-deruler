// json-deruler
// Strip, flatten, and liberate JSON. No more rules.

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export type JsonObject = { [key: string]: JsonValue };
export type JsonArray = JsonValue[];

// ─── flatten ────────────────────────────────────────────────────────────────

export interface FlattenOptions {
  /** Delimiter between key segments. Default: "." */
  delimiter?: string;
  /** Maximum depth to flatten. Default: Infinity */
  maxDepth?: number;
}

/**
 * Collapse a nested object into a flat map of dot-notation keys.
 *
 * @example
 * flatten({ user: { name: "Jason", address: { city: "Miami" } } })
 * // { "user.name": "Jason", "user.address.city": "Miami" }
 */
export function flatten(obj: JsonObject, options: FlattenOptions = {}): Record<string, JsonPrimitive> {
  const delimiter = options.delimiter ?? '.';
  const maxDepth = options.maxDepth ?? Infinity;
  const result: Record<string, JsonPrimitive> = {};

  function recurse(current: JsonValue, prefix: string, depth: number): void {
    if (depth > maxDepth || current === null || typeof current !== 'object' || Array.isArray(current)) {
      result[prefix] = current as JsonPrimitive;
      return;
    }

    for (const [key, value] of Object.entries(current as JsonObject)) {
      const newKey = prefix ? `${prefix}${delimiter}${key}` : key;

      if (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        depth < maxDepth
      ) {
        recurse(value, newKey, depth + 1);
      } else {
        result[newKey] = value as JsonPrimitive;
      }
    }
  }

  recurse(obj, '', 0);
  return result;
}

// ─── unflatten ──────────────────────────────────────────────────────────────

/**
 * Reverse of flatten. Expand a flat dot-notation map back into a nested object.
 *
 * @example
 * unflatten({ "user.name": "Jason", "user.address.city": "Miami" })
 * // { user: { name: "Jason", address: { city: "Miami" } } }
 */
export function unflatten(obj: Record<string, JsonPrimitive>, options: { delimiter?: string } = {}): JsonObject {
  const delimiter = options.delimiter ?? '.';
  const result: JsonObject = {};

  for (const [key, value] of Object.entries(obj)) {
    const parts = key.split(delimiter);
    let current = result;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!(part in current) || typeof current[part] !== 'object') {
        current[part] = {};
      }
      current = current[part] as JsonObject;
    }

    current[parts[parts.length - 1]] = value;
  }

  return result;
}

// ─── stripSchema ────────────────────────────────────────────────────────────

interface JsonSchema {
  properties?: Record<string, { type: string; default?: JsonValue }>;
  [key: string]: unknown;
}

/**
 * Strip a JSON Schema down to a bare scaffold — just the shape, no rules.
 *
 * @example
 * stripSchema({ type: "object", required: ["name"], properties: { name: { type: "string" } } })
 * // { name: "" }
 */
export function stripSchema(schema: JsonSchema): JsonObject {
  if (!schema.properties) return {};

  const result: JsonObject = {};

  for (const [key, prop] of Object.entries(schema.properties)) {
    if (prop.default !== undefined) {
      result[key] = prop.default;
    } else {
      switch (prop.type) {
        case 'string': result[key] = ''; break;
        case 'number': result[key] = 0; break;
        case 'boolean': result[key] = false; break;
        case 'array': result[key] = []; break;
        case 'object': result[key] = {}; break;
        default: result[key] = null;
      }
    }
  }

  return result;
}

// ─── scrub ──────────────────────────────────────────────────────────────────

export interface ScrubOptions {
  /**
   * List of key substrings to scrub. Case-insensitive.
   * Default: ['password', 'secret', 'token', 'key', 'auth', 'credential', 'private']
   */
  blocklist?: string[];
  /** Whether to recurse into nested objects. Default: true */
  deep?: boolean;
  /** Replacement value for scrubbed fields. Default: "[REDACTED]" */
  replacement?: JsonValue;
}

const DEFAULT_BLOCKLIST = ['password', 'secret', 'token', 'key', 'auth', 'credential', 'private'];

/**
 * Remove sensitive fields from an object by key name matching.
 *
 * @example
 * scrub({ username: "jderulo", password: "hunter2", age: 34 })
 * // { username: "jderulo", age: 34 }
 */
export function scrub(obj: JsonObject, options: ScrubOptions = {}): JsonObject {
  const blocklist = (options.blocklist ?? DEFAULT_BLOCKLIST).map(b => b.toLowerCase());
  const deep = options.deep ?? true;
  const replacement = options.hasOwnProperty('replacement') ? options.replacement : undefined;

  function shouldScrub(key: string): boolean {
    const lower = key.toLowerCase();
    return blocklist.some(b => lower.includes(b));
  }

  function recurse(current: JsonObject): JsonObject {
    const result: JsonObject = {};

    for (const [key, value] of Object.entries(current)) {
      if (shouldScrub(key)) {
        if (replacement !== undefined) {
          result[key] = replacement;
        }
        // else: omit the field entirely
        continue;
      }

      if (deep && value !== null && typeof value === 'object' && !Array.isArray(value)) {
        result[key] = recurse(value as JsonObject);
      } else {
        result[key] = value;
      }
    }

    return result;
  }

  return recurse(obj);
}

// ─── pruneDepth ─────────────────────────────────────────────────────────────

export interface PruneDepthOptions {
  /** Maximum depth to keep. Nodes deeper than this are removed. */
  maxDepth: number;
  /** Value to substitute for pruned nodes. Default: omit */
  replacement?: JsonValue;
}

/**
 * Truncate an object at a maximum depth.
 *
 * @example
 * pruneDepth({ a: { b: { c: { d: 1 } } } }, { maxDepth: 2 })
 * // { a: { b: {} } }
 */
export function pruneDepth(obj: JsonObject, options: PruneDepthOptions): JsonObject {
  function recurse(current: JsonValue, depth: number): JsonValue {
    if (current === null || typeof current !== 'object') return current;

    if (Array.isArray(current)) {
      return current.map(item => recurse(item, depth + 1));
    }

    const result: JsonObject = {};
    for (const [key, value] of Object.entries(current as JsonObject)) {
      if (typeof value === 'object' && value !== null && depth + 1 >= options.maxDepth) {
        // This child is an object at the depth limit — prune it
        if (options.replacement !== undefined) {
          result[key] = options.replacement;
        }
        // else: omit
      } else {
        result[key] = recurse(value, depth + 1);
      }
    }
    return result;
  }

  return recurse(obj, 0) as JsonObject;
}

// ─── minify ─────────────────────────────────────────────────────────────────

export interface MinifyOptions {
  /** Remove null values. Default: true */
  removeNull?: boolean;
  /** Remove empty arrays []. Default: true */
  removeEmptyArrays?: boolean;
  /** Remove empty objects {}. Default: true */
  removeEmptyObjects?: boolean;
  /** Remove empty strings "". Default: false */
  removeEmptyStrings?: boolean;
  /** Recurse into nested objects. Default: true */
  deep?: boolean;
}

/**
 * Strip empty, null, and redundant values from an object.
 *
 * @example
 * minify({ name: "Jason", nickname: null, aliases: [], meta: {} })
 * // { name: "Jason" }
 */
export function minify(obj: JsonObject, options: MinifyOptions = {}): JsonObject {
  const removeNull = options.removeNull ?? true;
  const removeEmptyArrays = options.removeEmptyArrays ?? true;
  const removeEmptyObjects = options.removeEmptyObjects ?? true;
  const removeEmptyStrings = options.removeEmptyStrings ?? false;
  const deep = options.deep ?? true;

  function recurse(current: JsonObject): JsonObject {
    const result: JsonObject = {};

    for (const [key, value] of Object.entries(current)) {
      if (removeNull && value === null) continue;
      if (removeEmptyStrings && value === '') continue;
      if (removeEmptyArrays && Array.isArray(value) && value.length === 0) continue;
      if (
        removeEmptyObjects &&
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        Object.keys(value).length === 0
      ) continue;

      if (deep && value !== null && typeof value === 'object' && !Array.isArray(value)) {
        const nested = recurse(value as JsonObject);
        if (removeEmptyObjects && Object.keys(nested).length === 0) continue;
        result[key] = nested;
      } else {
        result[key] = value;
      }
    }

    return result;
  }

  return recurse(obj);
}
