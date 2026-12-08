import * as D3 from 'd3'
import graphUtils from './graph.js'

export default function createHighlighter(d3: typeof D3, graphHelpers: any, prefix: string) {
  const { dragUtils, highlighter } = graphHelpers

  const orangeHighlight = 'rgb(255, 172, 30)'
  const opaqueOrangeHighlight = 'rgba(255, 172, 30, 0.4)'

  function highlightTextEditorNode(nodeId: any) {
    d3.selectAll(`.nodeSelector-${nodeId} > fieldset`)
      .style('border-width', '3px')
      .style('border-color', orangeHighlight)
    d3.selectAll(`.highlight-${nodeId}:not(.referenceNode) > .nodeDropdown`).style(
      'background-color',
      opaqueOrangeHighlight,
    )
  }

  function clearTextEditorNode(nodeId: any) {
    d3.selectAll(`.nodeSelector-${nodeId} > fieldset`)
      .style('border-width', null)
      .style('border-color', null)
    d3.selectAll(`.highlight-${nodeId}:not(.referenceNode) > .nodeDropdown`).style(
      'background-color',
      null,
    )
  }

  function highlightGraphNode(nodeId: any) {
    d3.selectAll(`.node-${nodeId}`).attr('stroke-width', '3px').attr('stroke', orangeHighlight)
  }

  function clearGraphNode(nodeId: any) {
    d3.selectAll(`.node-${nodeId}`).attr('stroke-width', '0px')
  }

  function clearAllNodes() {
    d3.selectAll('.nodeCircle').attr('stroke-width', '0px')
    d3.selectAll('.nodeDropdown').style('background-color', null)
    d3.selectAll('.nodeSelector > fieldset').style('border-width', null).style('border-color', null)
  }

  function highlightTextEditorEdge(edgeId: any) {
    d3.selectAll(`.edgeSelector-${edgeId} > fieldset`)
      .style('border-width', '3px')
      .style('border-color', orangeHighlight)
    d3.selectAll(`.highlight-${edgeId} > .edgeDropdown`).style(
      'background-color',
      opaqueOrangeHighlight,
    )
  }

  function clearTextEditorEdge(edgeId: any) {
    d3.selectAll(`.edgeSelector-${edgeId} > fieldset`)
      .style('border-width', null)
      .style('border-color', null)
    d3.selectAll(`.highlight-${edgeId} > .edgeDropdown`).style('background-color', null)
  }

  function highlightGraphEdge(edgeId: any) {
    d3.selectAll(`.edge-${edgeId}`).attr('stroke', opaqueOrangeHighlight)
  }

  function clearGraphEdge(edgeId: any) {
    d3.selectAll(`.edge-${edgeId}`).attr('stroke', 'transparent')
  }

  function clearAllEdges() {
    d3.selectAll('.edgeTransparent').attr('stroke', 'transparent')
    d3.selectAll('.edgeSelector > fieldset').style('border-width', null).style('border-color', null)
    d3.selectAll('.edgeDropdown').style('background-color', null)
  }

  return {
    highlightTextEditorNode,
    highlightGraphNode,
    clearTextEditorNode,
    clearGraphNode,
    clearAllNodes,

    highlightTextEditorEdge,
    highlightGraphEdge,
    clearTextEditorEdge,
    clearGraphEdge,
    clearAllEdges,
  }
}
