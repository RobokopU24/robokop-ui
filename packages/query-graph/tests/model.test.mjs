import { test } from 'node:test'
import assert from 'node:assert/strict'
import { displayGraph, applyGraphAction } from '../dist/model.js'
const graph = {
  nodes: { 'CHEBI:1': { name: 'Chemical' }, disease: { name: 'Disease' }, other: {} },
  edges: { 'edge:1': { subject: 'CHEBI:1', object: 'disease', predicates: ['biolink:treats'] } },
}
test('display data is isolated, uses safe instance IDs, and skips dangling edges', () => {
  const input = structuredClone(graph)
  input.edges.invalid = { subject: 'missing', object: 'disease' }
  const a = displayGraph(input, 'one')
  const b = displayGraph(input, 'two')
  assert.equal(a.edges.length, 1)
  assert.notEqual(a.nodes[0].id, b.nodes[0].id)
  assert.match(a.nodes[0].id, /^[a-z0-9-]+$/)
  a.nodes[0].name = 'Changed'
  a.edges[0].predicates.push('test')
  assert.equal(input.nodes['CHEBI:1'].name, 'Chemical')
  assert.deepEqual(input.edges['edge:1'].predicates, ['biolink:treats'])
})
test('deleting a node removes its edges without mutating the input', () => {
  const { nodes, originalIds } = displayGraph(graph, 'one')
  const result = applyGraphAction(
    graph,
    { type: 'deleteNode', payload: { id: nodes[0].id } },
    originalIds,
  )
  assert.equal(Object.keys(result.nodes).length, 2)
  assert.deepEqual(result.edges, {})
  assert.equal(Object.keys(graph.nodes).length, 3)
  assert.equal(Object.keys(graph.edges).length, 1)
})
test('edge reconnection translates internal IDs back to application IDs', () => {
  const { nodes, edges, originalIds } = displayGraph(graph, 'one')
  const result = applyGraphAction(
    graph,
    { type: 'editEdge', payload: { edgeId: edges[0].id, endpoint: 'object', nodeId: nodes[2].id } },
    originalIds,
  )
  assert.equal(result.edges['edge:1'].object, 'other')
  assert.equal(graph.edges['edge:1'].object, 'disease')
})
