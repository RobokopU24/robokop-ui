import axios from 'axios';
import fs from 'fs/promises';
import path from 'path';
import {
  ROBOKOP_SCHEMA_CACHE_FILE,
  ROBOKOP_SCHEMA_CACHE_TTL_MS,
  ROBOKOP_SCHEMA_TIMEOUT_MS,
  ROBOKOP_SCHEMA_URL,
} from '../config';
import {
  BiolinkHierarchyIndex,
  isCategoryCompatible,
  isPredicateCompatible,
} from './biolinkHierarchyService';

interface RobokopSchemaEdge {
  subject_category: string[];
  predicate: string;
  object_category: string[];
  count: number;
}

interface RobokopSchemaResponse {
  '@id'?: string;
  schema: {
    edges: RobokopSchemaEdge[];
  };
}

export interface SupportedTriple {
  subject: string;
  predicate: string;
  object: string;
  count: number;
}

export interface RobokopSchemaIndex {
  schemaId: string | null;
  fetchedAt: string;
  categories: Set<string>;
  predicates: Set<string>;
  supportedTriples: Set<string>;
  triples: SupportedTriple[];
  predicatesByEndpoints: Map<string, Set<string>>;
  objectsBySubjectPredicate: Map<string, Set<string>>;
  subjectsByPredicateObject: Map<string, Set<string>>;
}

const KEY_SEPARATOR = '\u001f';

let cachedIndex: RobokopSchemaIndex | null = null;
let cacheExpiresAt = 0;
let refreshPromise: Promise<RobokopSchemaIndex> | null = null;
let hydrationPromise: Promise<void> | null = null;

const schemaCachePath = path.resolve(ROBOKOP_SCHEMA_CACHE_FILE);

function key(...parts: string[]): string {
  return parts.join(KEY_SEPARATOR);
}

function addToSetMap(map: Map<string, Set<string>>, mapKey: string, value: string): void {
  const values = map.get(mapKey) ?? new Set<string>();
  values.add(value);
  map.set(mapKey, values);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : [];
}

function parseSchemaResponse(value: unknown): RobokopSchemaResponse {
  if (!isRecord(value) || !isRecord(value.schema) || !Array.isArray(value.schema.edges)) {
    throw new Error('ROBOKOP schema response is missing schema.edges');
  }

  const edges: RobokopSchemaEdge[] = value.schema.edges
    .map((item) => {
      if (!isRecord(item)) return null;
      const subjectCategory = stringArray(item.subject_category);
      const objectCategory = stringArray(item.object_category);
      const predicate = typeof item.predicate === 'string' ? item.predicate : '';
      if (!subjectCategory.length || !objectCategory.length || !predicate) return null;
      return {
        subject_category: subjectCategory,
        predicate,
        object_category: objectCategory,
        count: typeof item.count === 'number' && Number.isFinite(item.count) ? item.count : 0,
      };
    })
    .filter((edge): edge is RobokopSchemaEdge => edge !== null);

  if (!edges.length) {
    throw new Error('ROBOKOP schema response contains no valid edges');
  }

  return {
    '@id': typeof value['@id'] === 'string' ? value['@id'] : undefined,
    schema: { edges },
  };
}

export function buildRobokopSchemaIndex(
  rawSchema: unknown,
  fetchedAt = new Date(),
): RobokopSchemaIndex {
  const schema = parseSchemaResponse(rawSchema);
  const categories = new Set<string>();
  const predicates = new Set<string>();
  const supportedTriples = new Set<string>();
  const triplesByKey = new Map<string, SupportedTriple>();
  const predicatesByEndpoints = new Map<string, Set<string>>();
  const objectsBySubjectPredicate = new Map<string, Set<string>>();
  const subjectsByPredicateObject = new Map<string, Set<string>>();

  for (const edge of schema.schema.edges) {
    predicates.add(edge.predicate);
    for (const subject of edge.subject_category) {
      categories.add(subject);
      for (const object of edge.object_category) {
        categories.add(object);
        const tripleKey = key(subject, edge.predicate, object);
        supportedTriples.add(tripleKey);

        const existing = triplesByKey.get(tripleKey);
        if (!existing || edge.count > existing.count) {
          triplesByKey.set(tripleKey, {
            subject,
            predicate: edge.predicate,
            object,
            count: edge.count,
          });
        }

        addToSetMap(predicatesByEndpoints, key(subject, object), edge.predicate);
        addToSetMap(objectsBySubjectPredicate, key(subject, edge.predicate), object);
        addToSetMap(subjectsByPredicateObject, key(edge.predicate, object), subject);
      }
    }
  }

  return {
    schemaId: schema['@id'] ?? null,
    fetchedAt: fetchedAt.toISOString(),
    categories,
    predicates,
    supportedTriples,
    triples: [...triplesByKey.values()],
    predicatesByEndpoints,
    objectsBySubjectPredicate,
    subjectsByPredicateObject,
  };
}

async function persistSchema(rawSchema: unknown, fetchedAt: string): Promise<void> {
  const directory = path.dirname(schemaCachePath);
  const temporaryPath = `${schemaCachePath}.${process.pid}.tmp`;
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(temporaryPath, JSON.stringify({ fetchedAt, schema: rawSchema }), 'utf8');
  await fs.rename(temporaryPath, schemaCachePath);
}

async function hydrateSchemaCache(): Promise<void> {
  try {
    const persisted = JSON.parse(await fs.readFile(schemaCachePath, 'utf8')) as unknown;
    if (!isRecord(persisted) || !('schema' in persisted)) {
      throw new Error('Persisted ROBOKOP schema cache has an invalid envelope');
    }

    const parsedFetchedAt =
      typeof persisted.fetchedAt === 'string' ? new Date(persisted.fetchedAt) : new Date(0);
    const fetchedAt = Number.isNaN(parsedFetchedAt.getTime()) ? new Date(0) : parsedFetchedAt;
    cachedIndex = buildRobokopSchemaIndex(persisted.schema, fetchedAt);
    cacheExpiresAt = fetchedAt.getTime() + ROBOKOP_SCHEMA_CACHE_TTL_MS;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn('[robokop-schema] failed to load persisted schema cache', error);
    }
  }
}

async function refreshSchemaIndex(): Promise<RobokopSchemaIndex> {
  try {
    const response = await axios.get<unknown>(ROBOKOP_SCHEMA_URL, {
      timeout: ROBOKOP_SCHEMA_TIMEOUT_MS,
      headers: { Accept: 'application/json' },
    });
    const index = buildRobokopSchemaIndex(response.data);
    cachedIndex = index;
    cacheExpiresAt = Date.now() + ROBOKOP_SCHEMA_CACHE_TTL_MS;
    try {
      await persistSchema(response.data, index.fetchedAt);
    } catch (error) {
      console.warn('[robokop-schema] failed to persist schema cache', error);
    }
    return index;
  } catch (error) {
    if (cachedIndex) {
      console.warn('[robokop-schema] refresh failed; using stale schema cache', error);
      cacheExpiresAt = Date.now() + Math.min(ROBOKOP_SCHEMA_CACHE_TTL_MS, 60 * 1000);
      return cachedIndex;
    }
    throw error;
  }
}

export async function getRobokopSchemaIndex(): Promise<RobokopSchemaIndex> {
  if (!hydrationPromise) hydrationPromise = hydrateSchemaCache();
  await hydrationPromise;

  if (cachedIndex && Date.now() < cacheExpiresAt) return cachedIndex;
  if (refreshPromise) return refreshPromise;

  refreshPromise = refreshSchemaIndex();
  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export function isSupportedTriple(
  index: RobokopSchemaIndex,
  subject: string,
  predicate: string,
  object: string,
  hierarchy?: BiolinkHierarchyIndex | null,
): boolean {
  if (index.supportedTriples.has(key(subject, predicate, object))) return true;
  if (!hierarchy) return false;

  return index.triples.some(
    (triple) =>
      isCategoryCompatible(hierarchy, subject, triple.subject) &&
      isPredicateCompatible(hierarchy, predicate, triple.predicate) &&
      isCategoryCompatible(hierarchy, object, triple.object),
  );
}

export function findSupportedTriples(
  index: RobokopSchemaIndex,
  requested: Pick<SupportedTriple, 'subject' | 'predicate' | 'object'>,
  limit = 12,
  hierarchy?: BiolinkHierarchyIndex | null,
): SupportedTriple[] {
  return index.triples
    .map((triple) => {
      let score = 0;
      if (triple.subject === requested.subject) score += 8;
      else if (hierarchy && isCategoryCompatible(hierarchy, requested.subject, triple.subject))
        score += 4;
      if (triple.object === requested.object) score += 8;
      else if (hierarchy && isCategoryCompatible(hierarchy, requested.object, triple.object))
        score += 4;
      if (triple.predicate === requested.predicate) score += 6;
      else if (hierarchy && isPredicateCompatible(hierarchy, requested.predicate, triple.predicate))
        score += 3;
      return { triple, score };
    })
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score || right.triple.count - left.triple.count)
    .slice(0, limit)
    .map(({ triple }) => triple);
}
