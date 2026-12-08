# Shared query graph

A local React/D3 component cloned from `app-frontend` for use in `agentic-frontend`.
The original frontend is unchanged and does not depend on this package.

## Setup

From the repository root:

```sh
npm ci --prefix packages/query-graph
npm run build --prefix packages/query-graph
npm ci --prefix agentic-frontend
npm run dev --prefix agentic-frontend
```

The agentic frontend consumes this package via a local `file:` dependency. Its `predev`
and `prebuild` scripts rebuild the library. After changing library source while Vite is
running, run `npm run build --prefix packages/query-graph` again.
No root workspace or published npm package is required.

## Usage

```tsx
import { QueryGraph } from '@robokop/query-graph'
import type { GraphData } from '@robokop/query-graph'

const [graph, setGraph] = useState<GraphData>({
  nodes: { n0: { name: 'Chemical' }, n1: { name: 'Disease' } },
  edges: { e0: { subject: 'n0', object: 'n1', predicates: ['biolink:treats'] } },
})

<QueryGraph graph={graph} onChange={setGraph} onEdit={(id, kind) => openEditor(id, kind)} />
```

`graph` and `onChange` are required. The host owns the data. Delete and endpoint-drag
interactions emit new graph data; editing calls `onEdit(id, 'node' | 'edge')` so the host
can supply its own form. Node dragging changes visual positions only. Add nodes and edges
through host controls by updating `graph`.

Optional `colorMap(categories)` returns `[label, fillColor]`. `symmetricPredicates` controls
which relationships omit arrowheads. `height` defaults to 440; width follows the container
with an initial `width` fallback of 800. Treat graph data as immutable React state.

D3 selections are scoped to each SVG, displayed IDs are unique per instance, and simulations
are stopped on unmount. Invalid edges with missing endpoints are omitted from display.
The package does not import query-builder context, Biolink context, authentication, or MUI.

```sh
npm test --prefix packages/query-graph
```
