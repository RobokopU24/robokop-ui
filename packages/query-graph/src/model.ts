export interface GraphNode {
  name?: string
  ids?: string[]
  categories?: string[]
  is_set?: boolean
}
export interface GraphEdge {
  subject: string
  object: string
  predicates?: string[]
}
export interface GraphData {
  nodes: Record<string, GraphNode>
  edges: Record<string, GraphEdge>
}
export type GraphAction =
  | { type: 'deleteNode' | 'deleteEdge'; payload: { id: string } }
  | { type: 'editEdge'; payload: { edgeId: string; endpoint: string; nodeId: string } }

// Encode IDs so CURIEs and other application IDs are safe in SVG selectors.
const safeId = (id: string) => Array.from(id, (c) => c.codePointAt(0)!.toString(16)).join('-')
export function displayGraph(graph: GraphData, prefix: string) {
  const originalIds: Record<string, string> = {}
  const nodeId = (id: string) => `${prefix}-n-${safeId(id)}`
  const nodes = Object.entries(graph.nodes).map(([id, node]) => {
    const displayId = nodeId(id)
    originalIds[displayId] = id
    return {
      ...node,
      categories: node.categories ? [...node.categories] : [],
      id: displayId,
      name:
        node.name ||
        node.ids?.join(', ') ||
        node.categories
          ?.map((c) => c.replace(/^biolink:/, '').replace(/([a-z])([A-Z])/g, '$1 $2'))
          .join(', ') ||
        'Something',
    }
  })
  const edges = Object.entries(graph.edges)
    .filter(
      ([, edge]) =>
        Object.hasOwn(graph.nodes, edge.subject) && Object.hasOwn(graph.nodes, edge.object),
    )
    .map(([id, edge]) => {
      const displayId = `${prefix}-e-${safeId(id)}`
      originalIds[displayId] = id
      return {
        ...edge,
        predicates: edge.predicates ? [...edge.predicates] : [],
        id: displayId,
        source: nodeId(edge.subject),
        target: nodeId(edge.object),
      }
    })
  return { nodes, edges, originalIds }
}

export function applyGraphAction(
  graph: GraphData,
  action: GraphAction,
  ids: Record<string, string>,
): GraphData {
  const nodes = { ...graph.nodes }
  const edges = { ...graph.edges }
  if (action.type === 'deleteNode') {
    const id = ids[action.payload.id]
    delete nodes[id]
    for (const [edgeId, edge] of Object.entries(edges)) {
      if (edge.subject === id || edge.object === id) delete edges[edgeId]
    }
  } else if (action.type === 'deleteEdge') {
    delete edges[ids[action.payload.id]]
  } else if (action.type === 'editEdge') {
    const { edgeId, nodeId, endpoint } = action.payload
    if (
      (endpoint === 'subject' || endpoint === 'object') &&
      edges[ids[edgeId]] &&
      nodes[ids[nodeId]]
    ) {
      edges[ids[edgeId]] = { ...edges[ids[edgeId]], [endpoint]: ids[nodeId] }
    }
  }
  return { nodes, edges }
}
