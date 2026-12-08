import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryGraph } from '../dist/index.js'

const dom = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true })
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  ResizeObserver: class {
    observe() {}
    disconnect() {}
  },
  IS_REACT_ACT_ENVIRONMENT: true,
})
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
dom.window.SVGElement.prototype.getComputedTextLength = function () {
  return (this.textContent?.length || 0) * 7
}
dom.window.SVGElement.prototype.transform = { baseVal: { consolidate: () => null } }
const graph = {
  nodes: { 'CHEBI:1': { name: 'Aspirin' }, disease: { name: 'Headache' } },
  edges: { 'edge:1': { subject: 'CHEBI:1', object: 'disease', predicates: ['biolink:treats'] } },
}

test('strict-mode rendering, isolated selection, callbacks, updates and unmount', async () => {
  const container = document.getElementById('root')
  const root = createRoot(container)
  const changes = []
  const edits = []
  const tree = (data) =>
    React.createElement(
      React.StrictMode,
      null,
      React.createElement(QueryGraph, {
        graph: data,
        onChange: (next) => changes.push(next),
        onEdit: (...args) => edits.push(args),
      }),
      React.createElement(QueryGraph, {
        graph,
        onChange: () => assert.fail('Second graph was modified'),
      }),
    )
  try {
    await act(async () => root.render(tree(graph)))
    const [first, second] = container.querySelectorAll('svg')
    assert.equal(first.querySelectorAll('.nodeCircle').length, 2)
    assert.equal(first.querySelectorAll('.edgePath').length, 1)
    const ids = [...container.querySelectorAll('[id]')].map((el) => el.id)
    assert.equal(new Set(ids).size, ids.length, 'SVG IDs must be unique across instances')
    const click = async (element) =>
      act(async () => element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })))
    const firstNode = first.querySelector('.node')
    await click(firstNode.querySelector('.nodeCircle'))
    assert.equal(second.querySelector('.deleteRect').style.display, 'none')
    await click(firstNode.querySelector('.editRect'))
    assert.deepEqual(edits.at(-1), ['CHEBI:1', 'node'])
    await click(first.querySelector('.edgeTransparent'))
    await click(first.querySelector('.edge .editRect'))
    assert.deepEqual(edits.at(-1), ['edge:1', 'edge'])
    await click(firstNode.querySelector('.deleteRect'))
    assert.equal(Object.keys(changes.at(-1).nodes).length, 1)
    assert.deepEqual(changes.at(-1).edges, {})
    await act(async () => root.render(tree(changes.at(-1))))
    // The cloned renderer animates node removal over one second.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 1100)))
    assert.equal(first.querySelectorAll('.nodeCircle').length, 1)
    assert.equal(second.querySelectorAll('.nodeCircle').length, 2)
  } finally {
    await act(async () => root.unmount())
  }
  assert.equal(container.querySelectorAll('svg').length, 0)
})
