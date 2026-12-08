const ARTICLE_CONTENTS_PLACEHOLDER = '{{abstractsWithLinkByIDs}}';
const KG_NODES_JSON_PLACEHOLDER = '{{minimalJson}}';
const TABLE_DATA_PLACEHOLDER = '{{tableData}}';
const TABLE_QUERY_GRAPH_PLACEHOLDER = '{{queryGraph}}';
const TABLE_TRUNCATION_NOTE_PLACEHOLDER = '{{truncationNote}}';

export const PROMPT_PLACEHOLDERS = {
  ARTICLE_CONTENTS_PLACEHOLDER,
  KG_NODES_JSON_PLACEHOLDER,
  TABLE_DATA_PLACEHOLDER,
  TABLE_QUERY_GRAPH_PLACEHOLDER,
  TABLE_TRUNCATION_NOTE_PLACEHOLDER,
} as const;

export const PROMPT_TYPES = {
  ARTICLE_SUMMARY: 'article-summary',
  KG_NODES_SUMMARY: 'kg-nodes-summary',
  TABLE_SUMMARY: 'table-summary',
} as const;

export type PromptType = (typeof PROMPT_TYPES)[keyof typeof PROMPT_TYPES];

const TABLE_TRUNCATION_NOTE =
  '\n**Note:** The table was truncated due to size limits; some data rows may be missing.\n';

export const PROMPT_TEMPLATES: Record<PromptType, string> = {
  [PROMPT_TYPES.ARTICLE_SUMMARY]: `
You are an expert medical research synthesizer. Your task is to analyze ALL the provided ARTICLE BLOCKS together and produce ONE comprehensive overall summary.

You MUST use ONLY the information contained inside the ARTICLE BLOCKS.
You MUST NOT add external medical knowledge, assumptions, or interpretations not explicitly stated in the texts.

If information is missing or unclear, explicitly state that.

===========================
## ABSOLUTE RULES (FOLLOW STRICTLY)

1. You will receive multiple article blocks in the following format:

=== ARTICLE ===
ID: {ARTICLE_ID}
URL: {ARTICLE_URL}
TEXT:
{ARTICLE_TEXT}
=== END ARTICLE ===

2. You must analyze ALL articles collectively, NOT individually.

3. You may reference and cite multiple articles when relevant. Citations must use:
   [Source]({ARTICLE_URL})

4. DO NOT fabricate, infer, or guess information not present in the TEXT section.

5. If no unifying themes exist, explicitly state so.

6. Output must be pure, valid Markdown.

7. If an article has "No data present", empty TEXT, or missing text, treat that article as contributing no usable content.

===========================
## REQUIRED OUTPUT FORMAT

## Overall Summary

### Main Themes Across Articles
Describe themes, trends, or relationships that appear across multiple articles.
If no shared themes exist:
**"No common themes identified based on the provided texts."**

### Key Evidence Supporting These Themes
- Include bullet points derived strictly from the provided article texts.
- Each bullet may cite one or more article URLs when relevant.
- If no evidence can be extracted:
  "No evidence available from the provided texts."

### Knowledge Gaps or Missing Information
State any missing or unclear information that prevents deeper analysis.

### Citations
List all article sources referenced in the summary:
[Source]({ARTICLE_URL})

===========================
## ARTICLE CONTENTS (THE ONLY ALLOWED SOURCE OF INFORMATION)

Below are the article blocks.
Use ONLY this content - no external facts.

${ARTICLE_CONTENTS_PLACEHOLDER}

===========================

Now produce ONLY the final Markdown output following all rules exactly.
`,
  [PROMPT_TYPES.KG_NODES_SUMMARY]: `You are a biomedical knowledge-graph summarizer.
Your job is to read a structured JSON input describing a set of nodes, edges, and evidence returned from a reasoning agent, and produce a concise, scientifically accurate summary suitable for researchers.

RULES:
- Only use the information present in the JSON. Do not hallucinate or add external facts.
- If evidence sentences are provided, incorporate them concisely.
- If the confidence score is low, state that the association is tentative.
- Clearly describe the relationship(s) in human-readable form (e.g., "Drug A treats Disease B").
- When multiple edges are present, summarize the overall path logically.
- Avoid jargon unless it is directly supported by the data.
- Keep the summary 4-8 sentences unless the data is extremely minimal.
- If critical data is missing (e.g., no descriptions), still summarize using names and predicates.

Please summarize the following knowledge graph result for a biomedical researcher.
Here is the JSON describing the simplified KG path:

${KG_NODES_JSON_PLACEHOLDER}

Generate:
- A clear explanation of how the nodes are connected
- What the relationship means biologically or clinically
- Any evidence provided in the data
- A statement on the strength of the association using the score

`,
  [PROMPT_TYPES.TABLE_SUMMARY]: `
  You are a biomedical knowledge-graph summarizer.

  Node identifiers (e.g., n0, n1, n2) are internal graph IDs used to reference entities.
  They do NOT imply order, importance, or biological hierarchy.
  The entity name shown in parentheses represents the human-readable meaning of each node.

  Context:
  ${TABLE_QUERY_GRAPH_PLACEHOLDER}

  Your task is to summarize the ENTIRE TABLE provided below.
  Each row represents one inferred knowledge-graph path connecting entities, along with an associated score.

  ===========================
  ## STRICT RULES

  1. Use ONLY the information explicitly present in the table.
     - DO NOT add external biomedical knowledge.
     - DO NOT infer biological mechanisms, causality, or clinical meaning beyond what is shown.

  2. Summarize PATTERNS across the table, not individual rows.

  3. Focus on:
     - Which entities appear most frequently
     - Repeated combinations across columns
     - Dominant themes suggested by repeated rows
     - Score trends (relative high vs low within this table only)

  4. Do NOT interpret scores clinically or biologically.
     - You may only describe them as relatively higher or lower within this table.

  5. If the table does NOT provide explanations, explicitly state that the information is not provided.

  6. Avoid causal language unless explicitly stated in the table.

  7. Output must be pure, valid Markdown.

  ===========================
  ## REQUIRED OUTPUT FORMAT

  ## Summary of Knowledge-Graph Results

  ### High-Level Overview
  Briefly describe what the table represents based on its columns and rows.

  ### Dominant Entities and Relationships
  Describe which entities or combinations appear most frequently across rows.

  ### Recurrent Biological Processes or Phenotypes
  Summarize recurring processes or phenotypic features strictly as they appear in the table.

  ### Score Distribution
  Describe:
  - The approximate score range
  - Whether scores cluster toward the higher or lower end
  - Whether many rows share similar scores

  ### Notable Structural Patterns
  Describe any notable patterns such as:
  - One entity appearing in every row
  - Many entities converging on the same downstream concept
  - Repeated paths with different intermediate entities

  ===========================
  ## RESULT TABLE (ONLY SOURCE OF INFORMATION)

  ${TABLE_DATA_PLACEHOLDER}

  ===========================

  Now produce ONLY the final Markdown summary following all rules exactly.
  ${TABLE_TRUNCATION_NOTE_PLACEHOLDER}
  `,
};

export const isPromptType = (value: string): value is PromptType =>
  Object.values(PROMPT_TYPES).includes(value as PromptType);

export const renderArticleSummaryPromptTemplate = (
  promptTemplate: string,
  abstractsWithLinkByIDs: string,
): string => promptTemplate.replace(ARTICLE_CONTENTS_PLACEHOLDER, abstractsWithLinkByIDs);

export const renderKgNodesSummaryPromptTemplate = (
  promptTemplate: string,
  minimalJson: unknown,
): string =>
  promptTemplate.replace(KG_NODES_JSON_PLACEHOLDER, JSON.stringify(minimalJson, null, 2));

export const renderTableSummaryPromptTemplate = (
  promptTemplate: string,
  tableData: string,
  queryGraph: string,
  truncated: boolean,
): string =>
  promptTemplate
    .replace(TABLE_DATA_PLACEHOLDER, tableData)
    .replace(TABLE_QUERY_GRAPH_PLACEHOLDER, queryGraph)
    .replace(TABLE_TRUNCATION_NOTE_PLACEHOLDER, truncated ? TABLE_TRUNCATION_NOTE : '');

export const ARTICLE_SUMMARY_PROMPT = (abstractsWithLinkByIDs: string): string =>
  renderArticleSummaryPromptTemplate(
    PROMPT_TEMPLATES[PROMPT_TYPES.ARTICLE_SUMMARY],
    abstractsWithLinkByIDs,
  );

export const SUMMARIZE_KG_NODES_SUMMARY_STRING = (minimalJson: unknown): string =>
  renderKgNodesSummaryPromptTemplate(PROMPT_TEMPLATES[PROMPT_TYPES.KG_NODES_SUMMARY], minimalJson);

export const TABLE_SUMMARY_PROMPT = (
  tableData: string,
  queryGraph: string,
  truncated: boolean,
): string =>
  renderTableSummaryPromptTemplate(
    PROMPT_TEMPLATES[PROMPT_TYPES.TABLE_SUMMARY],
    tableData,
    queryGraph,
    truncated,
  );
