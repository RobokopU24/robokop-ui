import * as d3 from 'd3'
import createDrag from './drag.js'
import createHighlighter from './highlighter.js'
import createNodes from './nodes.js'
import createEdges from './edges.js'
export function createHelpers(root: () => SVGSVGElement | null, prefix: string) {
  const scoped = {
    ...d3,
    select: (selector: any) =>
      typeof selector === 'string' ? d3.select(root()).select(selector) : d3.select(selector),
    selectAll: (selector: any) => d3.select(root()).selectAll(selector),
  } as typeof d3
  const highlighter = createHighlighter(scoped, {}, prefix)
  const dragUtils = createDrag(scoped, {}, prefix)
  const deps = { highlighter, dragUtils }
  return {
    nodeUtils: createNodes(scoped, deps, prefix),
    edgeUtils: createEdges(scoped, deps, prefix),
    highlighter,
    scoped,
  }
}
