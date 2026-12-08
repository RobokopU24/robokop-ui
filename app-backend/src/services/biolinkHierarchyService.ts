import axios from 'axios';
import yaml from 'js-yaml';
import {
  BIOLINK_MODEL_URL,
  ROBOKOP_SCHEMA_CACHE_TTL_MS,
  ROBOKOP_SCHEMA_TIMEOUT_MS,
} from '../config';

interface BiolinkElement {
  is_a?: string;
  mixins?: string[];
}

interface BiolinkModel {
  classes: Record<string, BiolinkElement>;
  slots: Record<string, BiolinkElement>;
}

export interface BiolinkHierarchyIndex {
  categoryAncestors: Map<string, Set<string>>;
  predicateAncestors: Map<string, Set<string>>;
}

let cachedHierarchy: BiolinkHierarchyIndex | null = null;
let cacheExpiresAt = 0;
let refreshPromise: Promise<BiolinkHierarchyIndex> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toPascalCase(value: string): string {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function toSnakeCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase();
}

function parseElements(value: unknown): Record<string, BiolinkElement> {
  if (!isRecord(value)) return {};
  const elements: Record<string, BiolinkElement> = {};
  for (const [name, rawElement] of Object.entries(value)) {
    if (!isRecord(rawElement)) continue;
    elements[name] = {
      is_a: typeof rawElement.is_a === 'string' ? rawElement.is_a : undefined,
      mixins: Array.isArray(rawElement.mixins)
        ? rawElement.mixins.filter((item): item is string => typeof item === 'string')
        : undefined,
    };
  }
  return elements;
}

function parseBiolinkModel(value: unknown): BiolinkModel {
  const parsed = typeof value === 'string' ? yaml.load(value) : value;
  if (!isRecord(parsed)) throw new Error('Biolink model is not an object');
  const classes = parseElements(parsed.classes);
  const slots = parseElements(parsed.slots);
  if (!Object.keys(classes).length || !Object.keys(slots).length) {
    throw new Error('Biolink model is missing classes or slots');
  }
  return { classes, slots };
}

function buildAncestors(
  elements: Record<string, BiolinkElement>,
  toCurie: (name: string) => string,
): Map<string, Set<string>> {
  const ancestorsByCurie = new Map<string, Set<string>>();
  const visiting = new Set<string>();

  function collect(name: string): Set<string> {
    const curie = toCurie(name);
    const existing = ancestorsByCurie.get(curie);
    if (existing) return existing;
    if (visiting.has(name)) return new Set([curie]);

    visiting.add(name);
    const ancestors = new Set<string>([curie]);
    const element = elements[name];
    const parentNames = [element?.is_a, ...(element?.mixins ?? [])].filter(
      (parent): parent is string => Boolean(parent),
    );
    for (const parentName of parentNames) {
      ancestors.add(toCurie(parentName));
      if (elements[parentName]) {
        for (const ancestor of collect(parentName)) ancestors.add(ancestor);
      }
    }
    visiting.delete(name);
    ancestorsByCurie.set(curie, ancestors);
    return ancestors;
  }

  for (const name of Object.keys(elements)) collect(name);
  return ancestorsByCurie;
}

export function buildBiolinkHierarchyIndex(rawModel: unknown): BiolinkHierarchyIndex {
  const model = parseBiolinkModel(rawModel);
  return {
    categoryAncestors: buildAncestors(model.classes, (name) => `biolink:${toPascalCase(name)}`),
    predicateAncestors: buildAncestors(model.slots, (name) => `biolink:${toSnakeCase(name)}`),
  };
}

async function refreshHierarchy(): Promise<BiolinkHierarchyIndex> {
  if (!BIOLINK_MODEL_URL) throw new Error('BIOLINK is not configured');
  try {
    const response = await axios.get<unknown>(BIOLINK_MODEL_URL, {
      timeout: ROBOKOP_SCHEMA_TIMEOUT_MS,
      headers: { Accept: 'application/yaml, text/yaml, application/json' },
    });
    cachedHierarchy = buildBiolinkHierarchyIndex(response.data);
    cacheExpiresAt = Date.now() + ROBOKOP_SCHEMA_CACHE_TTL_MS;
    return cachedHierarchy;
  } catch (error) {
    if (cachedHierarchy) {
      console.warn('[biolink-hierarchy] refresh failed; using stale hierarchy cache', error);
      cacheExpiresAt = Date.now() + Math.min(ROBOKOP_SCHEMA_CACHE_TTL_MS, 60 * 1000);
      return cachedHierarchy;
    }
    throw error;
  }
}

export async function getBiolinkHierarchyIndex(): Promise<BiolinkHierarchyIndex> {
  if (cachedHierarchy && Date.now() < cacheExpiresAt) return cachedHierarchy;
  if (refreshPromise) return refreshPromise;

  refreshPromise = refreshHierarchy();
  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

function isCompatible(
  ancestorsBySupportedValue: Map<string, Set<string>>,
  requestedValue: string,
  supportedValue: string,
): boolean {
  if (requestedValue === supportedValue) return true;
  return ancestorsBySupportedValue.get(supportedValue)?.has(requestedValue) ?? false;
}

export function isCategoryCompatible(
  index: BiolinkHierarchyIndex,
  requestedCategory: string,
  supportedCategory: string,
): boolean {
  return isCompatible(index.categoryAncestors, requestedCategory, supportedCategory);
}

export function isPredicateCompatible(
  index: BiolinkHierarchyIndex,
  requestedPredicate: string,
  supportedPredicate: string,
): boolean {
  return isCompatible(index.predicateAncestors, requestedPredicate, supportedPredicate);
}
