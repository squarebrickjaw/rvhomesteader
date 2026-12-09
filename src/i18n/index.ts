import { ITEMS } from '../sim/data';
import { EN_COPY } from './en';

/**
 * ============================================================================
 * ZERO-DOM LOCALE, SPARSE OVERRIDE LAYER & TOKEN VALIDATION
 * ============================================================================
 * Merged evaluation priority:
 *   localDraftOverrides (browser scratchpad) -> publishedCloudOverrides -> EN_COPY
 * Safe for both SimCore (headless/Godot-portable) and live React UI.
 */

type WidenedStrings<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
  ? readonly WidenedStrings<U>[]
  : T extends Record<string, unknown>
  ? { [K in keyof T]: WidenedStrings<T[K]> }
  : T;

export type LocaleDictionary = WidenedStrings<typeof EN_COPY>;
export type LocaleCode = keyof typeof LOCALES;
export type CopyOverrideMap = Record<string, unknown>;

export const LOCALES = {
  en: EN_COPY,
} as const;

let activeLocale: LocaleCode = 'en';
let publishedOverrides: CopyOverrideMap = {};
let draftOverrides: CopyOverrideMap = {};
let cachedMerged: LocaleDictionary | null = null;
const copyListeners = new Set<() => void>();

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function deepMergeCopy(base: unknown, over: unknown): unknown {
  if (typeof base === 'string') {
    return typeof over === 'string' ? over : base;
  }
  if (Array.isArray(base)) {
    if (Array.isArray(over)) {
      return base.map((item, idx) => deepMergeCopy(item, over[idx]));
    }
    if (isPlainObject(over)) {
      return base.map((item, idx) => deepMergeCopy(item, over[String(idx)]));
    }
    return base.map((item) => deepMergeCopy(item, undefined));
  }
  if (isPlainObject(base)) {
    const out: Record<string, unknown> = {};
    const overObj = isPlainObject(over) ? over : {};
    for (const key of Object.keys(base)) {
      out[key] = deepMergeCopy(base[key], overObj[key]);
    }
    return out;
  }
  return base;
}

function notifyCopyListeners(): void {
  cachedMerged = null;
  for (const listener of copyListeners) {
    listener();
  }
}

export function subscribeCopyUpdates(listener: () => void): () => void {
  copyListeners.add(listener);
  return () => copyListeners.delete(listener);
}

export function setLocale(code: LocaleCode): void {
  activeLocale = LOCALES[code] ? code : 'en';
  notifyCopyListeners();
}

export function getLocale(): LocaleCode {
  return activeLocale;
}

export function setPublishedCopyOverrides(overrides: CopyOverrideMap): void {
  publishedOverrides = isPlainObject(overrides) ? overrides : {};
  notifyCopyListeners();
}

export function getPublishedCopyOverrides(): CopyOverrideMap {
  return publishedOverrides;
}

export function setDraftCopyOverrides(overrides: CopyOverrideMap): void {
  draftOverrides = isPlainObject(overrides) ? overrides : {};
  notifyCopyListeners();
}

export function getDraftCopyOverrides(): CopyOverrideMap {
  return draftOverrides;
}

export function getEffectiveCopyOverrides(): CopyOverrideMap {
  return deepMergeSparse(publishedOverrides, draftOverrides);
}

function deepMergeSparse(a: CopyOverrideMap, b: CopyOverrideMap): CopyOverrideMap {
  const out: CopyOverrideMap = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (isPlainObject(v) && isPlainObject(out[k])) {
      out[k] = deepMergeSparse(out[k] as CopyOverrideMap, v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export function getCopy(): LocaleDictionary {
  if (cachedMerged) return cachedMerged;
  const base = LOCALES[activeLocale] ?? EN_COPY;
  const withCloud = deepMergeCopy(base, publishedOverrides);
  cachedMerged = deepMergeCopy(withCloud, draftOverrides) as LocaleDictionary;
  return cachedMerged;
}

export function getBaselineCopy(): LocaleDictionary {
  return LOCALES[activeLocale] ?? EN_COPY;
}

export function getItemName(itemId: keyof typeof ITEMS): string {
  const copy = getCopy();
  return copy.items[itemId] ?? ITEMS[itemId].name;
}

/**
 * Replaces `{token}` placeholders inside any catalog string.
 */
export function t(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`
  );
}

export function extractPlaceholderTokens(text: string): string[] {
  const matches = text.match(/\{(\w+)\}/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1, -1)))).sort();
}

export function findMissingPlaceholderTokens(baseline: string, candidate: string): string[] {
  const req = extractPlaceholderTokens(baseline);
  if (req.length === 0) return [];
  const present = new Set(extractPlaceholderTokens(candidate));
  return req.filter((tok) => !present.has(tok));
}

export interface FlatCopyEntry {
  path: string;
  section: string;
  baseline: string;
  tokens: string[];
}

export function flattenBaselineCopy(): FlatCopyEntry[] {
  const out: FlatCopyEntry[] = [];
  const walk = (node: unknown, prefix: string, section: string) => {
    if (typeof node === 'string') {
      out.push({
        path: prefix,
        section,
        baseline: node,
        tokens: extractPlaceholderTokens(node),
      });
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${prefix}.${idx}`, section));
      return;
    }
    if (isPlainObject(node)) {
      for (const [key, val] of Object.entries(node)) {
        const nextPath = prefix ? `${prefix}.${key}` : key;
        const nextSection = prefix ? section : key;
        walk(val, nextPath, nextSection);
      }
    }
  };
  walk(EN_COPY, '', 'root');
  return out;
}

export function getValueAtPath(obj: unknown, path: string): string | undefined {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (Array.isArray(cur)) {
      const idx = Number(part);
      cur = Number.isInteger(idx) ? cur[idx] : undefined;
    } else if (isPlainObject(cur)) {
      cur = cur[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

export function setSparsePathValue(
  root: CopyOverrideMap,
  path: string,
  value: string,
  baseline: string
): CopyOverrideMap {
  const clone: CopyOverrideMap = structuredClone(root);
  const parts = path.split('.');
  if (value === baseline) {
    deleteSparsePath(clone, parts);
    return clone;
  }
  let cur: Record<string, unknown> = clone;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!isPlainObject(cur[part])) {
      cur[part] = {};
    }
    cur = cur[part] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = value;
  return clone;
}

function deleteSparsePath(cur: Record<string, unknown>, parts: string[], idx = 0): boolean {
  const part = parts[idx];
  if (!(part in cur)) return false;
  if (idx === parts.length - 1) {
    delete cur[part];
  } else if (isPlainObject(cur[part])) {
    deleteSparsePath(cur[part] as Record<string, unknown>, parts, idx + 1);
    if (Object.keys(cur[part] as Record<string, unknown>).length === 0) {
      delete cur[part];
    }
  }
  return Object.keys(cur).length === 0;
}

export function flattenOverridesToMap(overrides: CopyOverrideMap): Record<string, string> {
  const flat: Record<string, string> = {};
  const walk = (node: unknown, prefix: string) => {
    if (typeof node === 'string') {
      flat[prefix] = node;
      return;
    }
    if (isPlainObject(node)) {
      for (const [k, v] of Object.entries(node)) {
        walk(v, prefix ? `${prefix}.${k}` : k);
      }
    }
  };
  walk(overrides, '');
  return flat;
}
