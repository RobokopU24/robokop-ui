import { llmCompleteJson } from './llmServices';
import { lookupEntities, NameResolverHit } from './nameResolverService';
import { BiolinkHierarchyIndex, getBiolinkHierarchyIndex } from './biolinkHierarchyService';
import {
  findSupportedTriples,
  getRobokopSchemaIndex,
  isSupportedTriple,
  RobokopSchemaIndex,
  SupportedTriple,
} from './robokopSchemaService';

export interface ExtractedNode {
  key: string;
  mention: string | null;
  category: string;
  pinned: boolean;
}

export interface ExtractedEdge {
  subject: string;
  object: string;
  predicate: string;
}

export interface ExtractedQuery {
  nodes: ExtractedNode[];
  edges: ExtractedEdge[];
}

export interface QueryGraphNode {
  name: string;
  categories: string[];
  ids?: string[];
  taxa?: string[];
}

export interface QueryGraph {
  nodes: Record<string, QueryGraphNode>;
  edges: Record<string, { subject: string; object: string; predicates: string[] }>;
}

export interface GroundedNode {
  key: string;
  mention: string | null;
  node: QueryGraphNode;
  alternatives: QueryGraphNode[];
  ambiguous: boolean;
  unresolved: boolean;
}

export interface NlToQueryResult {
  query_graph: QueryGraph;
  grounded: GroundedNode[];
  source: 'llm';
  schema_validation?: {
    schema_id: string | null;
    fetched_at: string;
    valid: boolean;
    inheritance_aware: boolean;
    grounded_categories_adjusted: number;
    warnings: string[];
  };
}

const DEFAULT_CATEGORY = 'biolink:NamedThing';
const DEFAULT_PREDICATE = 'biolink:related_to';

const ALLOWED_CATEGORIES = new Set([
  'biolink:NamedThing',
  'biolink:ChemicalEntity',
  'biolink:Drug',
  'biolink:SmallMolecule',
  'biolink:MolecularEntity',
  'biolink:ComplexMolecularMixture',
  'biolink:ChemicalMixture',
  'biolink:Gene',
  'biolink:Protein',
  'biolink:Disease',
  'biolink:DiseaseOrPhenotypicFeature',
  'biolink:PhenotypicFeature',
  'biolink:BiologicalProcess',
  'biolink:BiologicalProcessOrActivity',
  'biolink:Pathway',
  'biolink:AnatomicalEntity',
  'biolink:Cell',
  'biolink:GrossAnatomicalStructure',
]);

const ALLOWED_PREDICATES = new Set([
  'biolink:related_to',
  'biolink:treats',
  'biolink:interacts_with',
  'biolink:associated_with',
  'biolink:regulates',
  'biolink:causes',
  'biolink:affects',
  'biolink:genetically_associated_with',
  'biolink:contributes_to',
  'biolink:biomarker_for',
  'biolink:located_in',
  'biolink:expressed_in',
  'biolink:gene_associated_with_condition',
  'biolink:has_phenotype',
  'biolink:treats_or_applied_or_studied_to_treat',
]);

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

function normalizeCategory(raw?: string | null, allowed = ALLOWED_CATEGORIES): string {
  if (!raw) return DEFAULT_CATEGORY;
  const value = raw.replace(/^biolink:/i, '').trim();
  if (!value) return DEFAULT_CATEGORY;
  const prefixed = `biolink:${toPascalCase(value)}`;
  return allowed.has(prefixed) ? prefixed : DEFAULT_CATEGORY;
}

function normalizePredicate(raw?: string | null, allowed = ALLOWED_PREDICATES): string {
  if (!raw) return DEFAULT_PREDICATE;
  const value = raw.replace(/^biolink:/i, '').trim();
  if (!value) return DEFAULT_PREDICATE;
  const prefixed = `biolink:${toSnakeCase(value)}`;
  return allowed.has(prefixed) ? prefixed : DEFAULT_PREDICATE;
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseExtractedQuery(
  raw: string,
  allowedCategories = ALLOWED_CATEGORIES,
  allowedPredicates = ALLOWED_PREDICATES,
): ExtractedQuery | null {
  const obj = parseJsonObject(raw);
  if (!obj) return null;
  const nodeList = Array.isArray(obj.nodes) ? obj.nodes : [];
  const edgeList = Array.isArray(obj.edges) ? obj.edges : [];
  if (!nodeList.length || !edgeList.length) return null;

  const nodes: ExtractedNode[] = nodeList.map((item, index) => {
    const node = asRecord(item) || {};
    const mentionRaw = node.mention ?? node.name;
    const mention =
      typeof mentionRaw === 'string' &&
      mentionRaw.trim() &&
      mentionRaw.trim().toLowerCase() !== 'null'
        ? mentionRaw.trim()
        : null;
    return {
      key: typeof node.key === 'string' && node.key ? node.key : `n${index}`,
      mention,
      category: normalizeCategory(
        typeof node.category === 'string' ? node.category : undefined,
        allowedCategories,
      ),
      pinned: typeof node.pinned === 'boolean' ? node.pinned : Boolean(mention),
    };
  });

  const keys = new Set(nodes.map((node) => node.key));
  const edges: ExtractedEdge[] = edgeList
    .map((item) => {
      const edge = asRecord(item) || {};
      return {
        subject: typeof edge.subject === 'string' ? edge.subject : '',
        object: typeof edge.object === 'string' ? edge.object : '',
        predicate: normalizePredicate(
          typeof edge.predicate === 'string' ? edge.predicate : undefined,
          allowedPredicates,
        ),
      };
    })
    .filter(
      (edge) => keys.has(edge.subject) && keys.has(edge.object) && edge.subject !== edge.object,
    );

  if (!nodes.length || !edges.length) return null;
  return { nodes, edges };
}

function extractPrompt(
  question: string,
  allowedCategories = ALLOWED_CATEGORIES,
  allowedPredicates = ALLOWED_PREDICATES,
): string {
  const categoryList = [...allowedCategories].sort().join(', ');
  const predicateList = [...allowedPredicates].sort().join(', ');

  return `Compile this biomedical question into a ROBOKOP TRAPI query graph skeleton.

ROBOKOP queries are graphs. Nodes are either:
- PINNED: the user named a specific entity (mention = their text, pinned = true)
- UNBOUND: a class of things to find (mention = null, pinned = false). This is usually the answer set.

Never invent CURIEs, MONDO, CHEBI, MESH, NCBIGene, or any identifiers. Mentions stay as the user wrote them.

Allowed categories:
${categoryList}

Allowed predicates:
${predicateList}
Default predicate: biolink:related_to

Topology rules:
- COP / "clinical outcome pathway" is NEVER a Pathway node. It is the 5-hop chain:
  Drug --related_to--> Gene --related_to--> BiologicalProcessOrActivity --related_to--> PhenotypicFeature --related_to--> DiseaseOrPhenotypicFeature
- AOP / "adverse outcome pathway" is the same chain starting from ChemicalEntity instead of Drug.
- Do not insert biolink:Pathway for COP or AOP questions.
- "Xs that treat/ameliorate Y" → unbound X --treats--> pinned Y
- "Diseases associated with Y" / "Xs associated with Y" → pinned Y --associated_with--> unbound X
- "What genes relate X and Y" → pinned X --related_to--> unbound Gene --related_to--> pinned Y
- "Chemicals that interact with a gene related to Y" → unbound Chemical --interacts_with--> unbound Gene --related_to--> pinned Y
- Only add intermediate hops when the sentence implies them, except COP/AOP which always use the 5-hop chain.
- Keys must be n0, n1, n2, ...

Examples:

Q: Chemicals that treat Huntington's Disease
{"nodes":[{"key":"n0","mention":null,"category":"biolink:ChemicalEntity","pinned":false},{"key":"n1","mention":"Huntington's Disease","category":"biolink:Disease","pinned":true}],"edges":[{"subject":"n0","object":"n1","predicate":"biolink:treats"}]}

Q: What clinical outcome pathways (COPs) might explain the relation between drugs and diseases
{"nodes":[{"key":"n0","mention":null,"category":"biolink:Drug","pinned":false},{"key":"n1","mention":null,"category":"biolink:Gene","pinned":false},{"key":"n2","mention":null,"category":"biolink:BiologicalProcessOrActivity","pinned":false},{"key":"n3","mention":null,"category":"biolink:PhenotypicFeature","pinned":false},{"key":"n4","mention":null,"category":"biolink:DiseaseOrPhenotypicFeature","pinned":false}],"edges":[{"subject":"n0","object":"n1","predicate":"biolink:related_to"},{"subject":"n1","object":"n2","predicate":"biolink:related_to"},{"subject":"n2","object":"n3","predicate":"biolink:related_to"},{"subject":"n3","object":"n4","predicate":"biolink:related_to"}]}

Q: What adverse outcome pathways may explain the relationship between particulate matter and cardiovascular disorder
{"nodes":[{"key":"n0","mention":"particulate matter","category":"biolink:ChemicalEntity","pinned":true},{"key":"n1","mention":null,"category":"biolink:Gene","pinned":false},{"key":"n2","mention":null,"category":"biolink:BiologicalProcessOrActivity","pinned":false},{"key":"n3","mention":null,"category":"biolink:PhenotypicFeature","pinned":false},{"key":"n4","mention":"cardiovascular disorder","category":"biolink:DiseaseOrPhenotypicFeature","pinned":true}],"edges":[{"subject":"n0","object":"n1","predicate":"biolink:related_to"},{"subject":"n1","object":"n2","predicate":"biolink:related_to"},{"subject":"n2","object":"n3","predicate":"biolink:related_to"},{"subject":"n3","object":"n4","predicate":"biolink:related_to"}]}

Q: Diseases associated with 2,3,7,8-tetrachlorodibenzo-p-dioxin
{"nodes":[{"key":"n0","mention":"2,3,7,8-tetrachlorodibenzo-p-dioxin","category":"biolink:MolecularEntity","pinned":true},{"key":"n1","mention":null,"category":"biolink:Disease","pinned":false}],"edges":[{"subject":"n0","object":"n1","predicate":"biolink:associated_with"}]}

Q: What genes may relate nifedipine and cardiovascular disorder
{"nodes":[{"key":"n0","mention":"nifedipine","category":"biolink:Drug","pinned":true},{"key":"n1","mention":null,"category":"biolink:Gene","pinned":false},{"key":"n2","mention":"cardiovascular disorder","category":"biolink:DiseaseOrPhenotypicFeature","pinned":true}],"edges":[{"subject":"n0","object":"n1","predicate":"biolink:related_to"},{"subject":"n1","object":"n2","predicate":"biolink:related_to"}]}

Q: Chemicals that interact with a gene related to Castleman disease
{"nodes":[{"key":"n0","mention":null,"category":"biolink:ChemicalEntity","pinned":false},{"key":"n1","mention":null,"category":"biolink:Gene","pinned":false},{"key":"n2","mention":"Castleman disease","category":"biolink:DiseaseOrPhenotypicFeature","pinned":true}],"edges":[{"subject":"n0","object":"n1","predicate":"biolink:interacts_with"},{"subject":"n1","object":"n2","predicate":"biolink:related_to"}]}

Now compile this question. JSON only, keys "nodes" and "edges".

Question:
"""
${question}
"""`;
}

function pickPrompt(
  question: string,
  unresolved: Array<{ key: string; mention: string; category: string; hits: NameResolverHit[] }>,
): string {
  const blocks = unresolved
    .map((item) => {
      const options = item.hits
        .map(
          (hit, index) =>
            `  ${index + 1}. ${hit.name} | ${hit.ids[0]} | ${(hit.categories[0] || '').replace('biolink:', '')}`,
        )
        .join('\n');
      return `Node ${item.key} mention="${item.mention}" wanted_category=${item.category}\n${options}`;
    })
    .join('\n\n');

  return `The original question was:
"""
${question}
"""

For each node, pick the name-resolver hit that is the same real-world entity the user meant.
Prefer exact or closest official label. Prefer the wanted Biolink category. Never invent a CURIE.
If several disease subtypes exist and the user named the parent disease, pick the parent.

Return JSON:
{"picks":[{"key":"n1","curie":"MONDO:0007739"}]}

Candidates:
${blocks}`;
}

function unboundNode(category: string, mention?: string | null): QueryGraphNode {
  const label = mention || category.replace('biolink:', '').replace(/([a-z])([A-Z])/g, '$1 $2');
  return { name: label, categories: [category] };
}

function namesMatch(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

interface UnsupportedEdge {
  edge: ExtractedEdge;
  subjectCategory: string;
  objectCategory: string;
  candidates: SupportedTriple[];
}

function schemaVocabulary(index: RobokopSchemaIndex): {
  categories: Set<string>;
  predicates: Set<string>;
} {
  return {
    categories: new Set([...ALLOWED_CATEGORIES, ...index.categories]),
    predicates: new Set([...ALLOWED_PREDICATES, ...index.predicates]),
  };
}

function unsupportedEdges(
  query: ExtractedQuery,
  index: RobokopSchemaIndex,
  hierarchy?: BiolinkHierarchyIndex | null,
): UnsupportedEdge[] {
  const nodesByKey = new Map(query.nodes.map((node) => [node.key, node]));

  return query.edges.flatMap((edge) => {
    const subjectCategory = nodesByKey.get(edge.subject)?.category;
    const objectCategory = nodesByKey.get(edge.object)?.category;
    if (!subjectCategory || !objectCategory) return [];
    if (isSupportedTriple(index, subjectCategory, edge.predicate, objectCategory, hierarchy)) {
      return [];
    }

    return [
      {
        edge,
        subjectCategory,
        objectCategory,
        candidates: findSupportedTriples(
          index,
          {
            subject: subjectCategory,
            predicate: edge.predicate,
            object: objectCategory,
          },
          12,
          hierarchy,
        ),
      },
    ];
  });
}

function repairPrompt(
  question: string,
  query: ExtractedQuery,
  violations: UnsupportedEdge[],
  schemaId: string | null,
): string {
  const violationBlocks = violations
    .map((violation, index) => {
      const candidates = violation.candidates.length
        ? violation.candidates
            .map(
              (candidate) =>
                `- ${candidate.subject} --${candidate.predicate}--> ${candidate.object} (count: ${candidate.count})`,
            )
            .join('\n')
        : '- No close supported triples were found.';

      return `Unsupported edge ${index + 1}:
${violation.edge.subject} (${violation.subjectCategory}) --${violation.edge.predicate}--> ${violation.edge.object} (${violation.objectCategory})

Supported candidates:
${candidates}`;
    })
    .join('\n\n');

  return `Repair this ROBOKOP query so every edge uses one of the supported schema triples supplied below.

Preserve the user's intent, node keys, mentions, pinned values, and graph topology. You may change node categories and predicates. Never invent identifiers or supported triples. Return JSON only with keys "nodes" and "edges".

Schema: ${schemaId || 'ROBOKOP schema'}

Original question:
"""
${question}
"""

Tentative query:
${JSON.stringify(query)}

${violationBlocks}`;
}

async function repairQueryAgainstSchema(
  question: string,
  query: ExtractedQuery,
  index: RobokopSchemaIndex,
  hierarchy?: BiolinkHierarchyIndex | null,
): Promise<ExtractedQuery | null> {
  const violations = unsupportedEdges(query, index, hierarchy);
  if (!violations.length) return query;

  try {
    const vocabulary = schemaVocabulary(index);
    const raw = await llmCompleteJson(repairPrompt(question, query, violations, index.schemaId));
    const repaired = parseExtractedQuery(raw, vocabulary.categories, vocabulary.predicates);
    if (!repaired) return null;

    const remainingViolations = unsupportedEdges(repaired, index, hierarchy);
    if (remainingViolations.length) {
      console.warn(
        `[nl-to-query] schema repair left ${remainingViolations.length} unsupported edge(s)`,
      );
      return null;
    }
    return repaired;
  } catch (error) {
    console.error('[nl-to-query] schema repair failed', error);
    return null;
  }
}

async function extractSlots(question: string): Promise<ExtractedQuery> {
  let schemaIndex: RobokopSchemaIndex | null = null;
  let hierarchyIndex: BiolinkHierarchyIndex | null = null;
  const [schemaResult, hierarchyResult] = await Promise.allSettled([
    getRobokopSchemaIndex(),
    getBiolinkHierarchyIndex(),
  ]);
  if (schemaResult.status === 'fulfilled') {
    schemaIndex = schemaResult.value;
  } else {
    console.warn(
      '[nl-to-query] ROBOKOP schema unavailable; skipping schema validation',
      schemaResult.reason,
    );
  }
  if (hierarchyResult.status === 'fulfilled') {
    hierarchyIndex = hierarchyResult.value;
  } else {
    console.warn(
      '[nl-to-query] Biolink hierarchy unavailable; using exact schema validation',
      hierarchyResult.reason,
    );
  }

  const vocabulary = schemaIndex ? schemaVocabulary(schemaIndex) : null;
  const raw = await llmCompleteJson(
    extractPrompt(question, vocabulary?.categories, vocabulary?.predicates),
  );
  const parsed = parseExtractedQuery(raw, vocabulary?.categories, vocabulary?.predicates);
  if (!parsed) {
    throw new Error('The LLM returned an invalid query graph');
  }

  if (!schemaIndex) return parsed;

  const schemaSupported = await repairQueryAgainstSchema(
    question,
    parsed,
    schemaIndex,
    hierarchyIndex,
  );
  if (!schemaSupported) {
    throw new Error('The LLM query graph could not be matched to the ROBOKOP schema');
  }

  return schemaSupported;
}

async function pickCuries(
  question: string,
  pending: Array<{ key: string; mention: string; category: string; hits: NameResolverHit[] }>,
): Promise<Map<string, string>> {
  const chosen = new Map<string, string>();
  if (!pending.length) return chosen;

  try {
    const raw = await llmCompleteJson(pickPrompt(question, pending));
    const obj = parseJsonObject(raw);
    const picks = Array.isArray(obj?.picks) ? obj.picks : [];
    for (const item of picks) {
      const rec = asRecord(item);
      if (!rec) continue;
      const key = typeof rec.key === 'string' ? rec.key : '';
      const curie = typeof rec.curie === 'string' ? rec.curie : '';
      const match = pending.find((p) => p.key === key);
      if (match && match.hits.some((hit) => hit.ids[0] === curie)) {
        chosen.set(key, curie);
      }
    }
  } catch (error) {
    console.error('[nl-to-query] pick failed', error);
  }
  return chosen;
}

interface QueryGraphViolation {
  edgeId: string;
  subject: string;
  object: string;
}

function buildQueryGraph(grounded: GroundedNode[], extracted: ExtractedQuery): QueryGraph {
  const nodes: QueryGraph['nodes'] = {};
  grounded.forEach((item) => {
    nodes[item.key] = item.node;
  });
  const edges: QueryGraph['edges'] = {};
  extracted.edges.forEach((edge, index) => {
    edges[`e${index}`] = {
      subject: edge.subject,
      object: edge.object,
      predicates: [edge.predicate],
    };
  });
  return { nodes, edges };
}

function unsupportedQueryGraphEdges(
  queryGraph: QueryGraph,
  index: RobokopSchemaIndex,
  hierarchy?: BiolinkHierarchyIndex | null,
): QueryGraphViolation[] {
  return Object.entries(queryGraph.edges).flatMap(([edgeId, edge]) => {
    const subjectCategories = queryGraph.nodes[edge.subject]?.categories ?? [];
    const objectCategories = queryGraph.nodes[edge.object]?.categories ?? [];
    const supported = subjectCategories.some((subjectCategory) =>
      edge.predicates.some((predicate) =>
        objectCategories.some((objectCategory) =>
          isSupportedTriple(index, subjectCategory, predicate, objectCategory, hierarchy),
        ),
      ),
    );

    return supported ? [] : [{ edgeId, subject: edge.subject, object: edge.object }];
  });
}

async function validateGroundedQuery(
  extracted: ExtractedQuery,
  grounded: GroundedNode[],
): Promise<{
  grounded: GroundedNode[];
  queryGraph: QueryGraph;
  schemaValidation?: NlToQueryResult['schema_validation'];
}> {
  let queryGraph = buildQueryGraph(grounded, extracted);
  let schemaIndex: RobokopSchemaIndex;
  try {
    schemaIndex = await getRobokopSchemaIndex();
  } catch (error) {
    console.warn('[nl-to-query] final schema validation skipped; schema unavailable', error);
    return { grounded, queryGraph };
  }

  let hierarchyIndex: BiolinkHierarchyIndex | null = null;
  const warnings: string[] = [];
  try {
    hierarchyIndex = await getBiolinkHierarchyIndex();
  } catch (error) {
    console.warn('[nl-to-query] final validation is using exact category matching', error);
    warnings.push('Biolink hierarchy was unavailable; exact category matching was used.');
  }

  let violations = unsupportedQueryGraphEdges(queryGraph, schemaIndex, hierarchyIndex);
  let groundedCategoriesAdjusted = 0;
  let validatedGrounded = grounded;

  if (violations.length) {
    const affectedNodeKeys = new Set(
      violations.flatMap((violation) => [violation.subject, violation.object]),
    );
    const intendedCategories = new Map(extracted.nodes.map((node) => [node.key, node.category]));

    validatedGrounded = grounded.map((item) => {
      const intendedCategory = intendedCategories.get(item.key);
      if (!affectedNodeKeys.has(item.key) || !intendedCategory) return item;
      if (item.node.categories.length === 1 && item.node.categories[0] === intendedCategory) {
        return item;
      }
      groundedCategoriesAdjusted += 1;
      return {
        ...item,
        node: { ...item.node, categories: [intendedCategory] },
      };
    });

    queryGraph = buildQueryGraph(validatedGrounded, extracted);
    violations = unsupportedQueryGraphEdges(queryGraph, schemaIndex, hierarchyIndex);
    if (groundedCategoriesAdjusted) {
      warnings.push(
        `Restored intended categories for ${groundedCategoriesAdjusted} grounded node(s) to preserve schema compatibility.`,
      );
    }
  }

  if (violations.length) {
    warnings.push(
      `Final graph contains unsupported schema edge(s): ${violations
        .map((violation) => violation.edgeId)
        .join(', ')}.`,
    );
  }

  return {
    grounded: validatedGrounded,
    queryGraph,
    schemaValidation: {
      schema_id: schemaIndex.schemaId,
      fetched_at: schemaIndex.fetchedAt,
      valid: violations.length === 0,
      inheritance_aware: Boolean(hierarchyIndex),
      grounded_categories_adjusted: groundedCategoriesAdjusted,
      warnings,
    },
  };
}

export async function buildQueryFromEnglish(question: string): Promise<NlToQueryResult> {
  const extracted = await extractSlots(question);

  const lookupResults = await Promise.all(
    extracted.nodes.map(async (node) => {
      if (!node.pinned || !node.mention) {
        return { node, hits: [] as NameResolverHit[] };
      }
      try {
        const hits = await lookupEntities(node.mention, node.category, 15);
        return { node, hits };
      } catch (error) {
        console.error('[nl-to-query] name resolver failed', node.mention, error);
        return { node, hits: [] as NameResolverHit[] };
      }
    }),
  );

  const needsPick = lookupResults.filter(({ node, hits }) => {
    if (!node.pinned || !node.mention || !hits.length) return false;
    return !hits.some((hit) => namesMatch(hit.name, node.mention as string));
  });

  const picks = await pickCuries(
    question,
    needsPick.map(({ node, hits }) => ({
      key: node.key,
      mention: node.mention as string,
      category: node.category,
      hits,
    })),
  );

  const grounded: GroundedNode[] = lookupResults.map(({ node, hits }) => {
    if (!node.pinned || !node.mention) {
      return {
        key: node.key,
        mention: node.mention,
        node: unboundNode(node.category, node.mention),
        alternatives: [],
        ambiguous: false,
        unresolved: false,
      };
    }

    if (!hits.length) {
      return {
        key: node.key,
        mention: node.mention,
        node: unboundNode(node.category, node.mention),
        alternatives: [],
        ambiguous: false,
        unresolved: true,
      };
    }

    const exact = hits.find((hit) => namesMatch(hit.name, node.mention as string));
    const pickedCurie = picks.get(node.key);
    const picked = pickedCurie ? hits.find((hit) => hit.ids[0] === pickedCurie) : undefined;
    const chosen = exact || picked || hits[0];
    const alternatives = hits.filter((hit) => hit.ids[0] !== chosen.ids[0]).slice(0, 4);
    const ambiguous = !exact && alternatives.length > 0;

    return {
      key: node.key,
      mention: node.mention,
      node: chosen,
      alternatives,
      ambiguous,
      unresolved: false,
    };
  });

  const validated = await validateGroundedQuery(extracted, grounded);

  return {
    query_graph: validated.queryGraph,
    grounded: validated.grounded,
    source: 'llm',
    ...(validated.schemaValidation ? { schema_validation: validated.schemaValidation } : {}),
  };
}
