// Visuals a lesson or tutor answer can carry, drawn from panel components (no images): an
// execution trace (in the style of Online Python Tutor), a flowchart, or a side-by-side compare.
// Model output is untrusted: anything malformed or too big is dropped, never shown half-built.

export type TraceRow = { step: number; line: string; what: string; values: string }
export type FlowNodeKind = 'step' | 'decision' | 'end'
export type FlowNode = { id: string; label: string; kind: FlowNodeKind }
export type FlowEdge = { from: string; to: string; label?: string }
export type CodePane = { label: string; code: string; language?: string }

export type Visual =
  | { kind: 'trace'; title?: string; rows: TraceRow[] }
  | { kind: 'flow'; title?: string; nodes: FlowNode[]; edges: FlowEdge[] }
  | { kind: 'compare'; title?: string; left: CodePane; right: CodePane }

export const MAX_TRACE_ROWS = 12
export const MAX_FLOW_NODES = 8
const MAX_FLOW_EDGES = 12
const MAX_COMPARE_LINES = 40
const NODE_KINDS: readonly FlowNodeKind[] = ['step', 'decision', 'end']

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function text(value: unknown, max: number): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function title(data: Record<string, unknown>): { title?: string } {
  // Titles show as plain text (table labels), so Markdown code marks are dropped.
  const value = text(data.title, 80).replace(/`/g, '')
  return value ? { title: value } : {}
}

function parseTrace(data: Record<string, unknown>): Visual | undefined {
  const raw = data.rows ?? data.steps
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_TRACE_ROWS) {
    return undefined
  }
  const rows: TraceRow[] = []
  for (const [i, item] of raw.entries()) {
    const row = record(item)
    const what = row ? text(row.what, 160) : ''
    if (!row || !what) {
      return undefined
    }
    rows.push({ step: i + 1, line: text(row.line, 12), what, values: text(row.values, 160) })
  }
  return { kind: 'trace', ...title(data), rows }
}

function parseFlow(data: Record<string, unknown>): Visual | undefined {
  const rawNodes = data.nodes
  const rawEdges = Array.isArray(data.edges) ? data.edges : []
  if (!Array.isArray(rawNodes) || rawNodes.length < 2 || rawNodes.length > MAX_FLOW_NODES) {
    return undefined
  }
  if (rawEdges.length > MAX_FLOW_EDGES) {
    return undefined
  }
  const nodes: FlowNode[] = []
  for (const item of rawNodes) {
    const node = record(item)
    const id = node ? text(node.id, 40) : ''
    const label = node ? text(node.label, 80) : ''
    if (!node || !id || !label || nodes.some((n) => n.id === id)) {
      return undefined
    }
    const kind = NODE_KINDS.includes(node.kind as FlowNodeKind)
      ? (node.kind as FlowNodeKind)
      : 'step'
    nodes.push({ id, label, kind })
  }
  const ids = new Set(nodes.map((n) => n.id))
  const edges: FlowEdge[] = []
  for (const item of rawEdges) {
    const edge = record(item)
    const from = edge ? text(edge.from, 40) : ''
    const to = edge ? text(edge.to, 40) : ''
    if (!ids.has(from) || !ids.has(to)) {
      return undefined
    }
    const label = text(edge!.label, 40)
    edges.push(label ? { from, to, label } : { from, to })
  }
  return { kind: 'flow', ...title(data), nodes, edges }
}

function parsePane(value: unknown): CodePane | undefined {
  const pane = record(value)
  const code = pane ? text(pane.code, 4000) : ''
  if (!pane || !code || code.split('\n').length > MAX_COMPARE_LINES) {
    return undefined
  }
  const language = text(pane.language, 30)
  return { label: text(pane.label, 60) || 'Code', code, ...(language ? { language } : {}) }
}

function parseCompare(data: Record<string, unknown>): Visual | undefined {
  const left = parsePane(data.left ?? data.before)
  const right = parsePane(data.right ?? data.after)
  return left && right ? { kind: 'compare', ...title(data), left, right } : undefined
}

/** A valid visual from model JSON (an object or a JSON string), or undefined for "none" or junk. */
export function parseVisual(value: unknown): Visual | undefined {
  let data: unknown = value
  if (typeof value === 'string') {
    try {
      data = JSON.parse(value)
    } catch {
      return undefined
    }
  }
  const visual = record(data)
  if (!visual) {
    return undefined
  }
  switch (visual.kind) {
    case 'trace':
      return parseTrace(visual)
    case 'flow':
      return parseFlow(visual)
    case 'compare':
      return parseCompare(visual)
    default:
      return undefined
  }
}

export type FlowBranch = { label?: string; to: string; step: number }
/** One box in the drawn chart, top to bottom. `continues` draws ↓ to the next row; `branches`
 *  name every other way out (a decision's yes/no, or a jump back for a loop). */
export type FlowRow = FlowNode & { continues: boolean; branches: FlowBranch[] }

/**
 * Orders a flowchart for a vertical drawing. Starts at the first node that leads somewhere and
 * that nothing points to (else the first listed), walks edges breadth-first in the order given, then adds unreachable nodes
 * in listed order. The same input always gives the same rows.
 */
export function layoutFlow(nodes: readonly FlowNode[], edges: readonly FlowEdge[]): FlowRow[] {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const targets = new Set(edges.map((e) => e.to))
  const sources = new Set(edges.map((e) => e.from))
  const start = nodes.find((n) => !targets.has(n.id) && sources.has(n.id)) ?? nodes[0]
  const order: FlowNode[] = []
  const seen = new Set<string>()
  const queue = start ? [start] : []
  while (queue.length > 0) {
    const node = queue.shift()!
    if (seen.has(node.id)) {
      continue
    }
    seen.add(node.id)
    order.push(node)
    for (const edge of edges) {
      const next = edge.from === node.id ? byId.get(edge.to) : undefined
      if (next && !seen.has(next.id)) {
        queue.push(next)
      }
    }
  }
  for (const node of nodes) {
    if (!seen.has(node.id)) {
      order.push(node)
    }
  }
  return order.map((node, i) => {
    const out = edges.filter((e) => e.from === node.id)
    const below = order[i + 1]?.id
    const plainNext = node.kind !== 'decision' && out.length === 1 && out[0]!.to === below
    const branches = plainNext
      ? []
      : out.map((e) => ({
          ...(e.label ? { label: e.label } : {}),
          to: byId.get(e.to)?.label ?? e.to,
          step: order.findIndex((n) => n.id === e.to) + 1
        }))
    return { ...node, continues: plainNext, branches }
  })
}

/** What the prompts tell the model about visuals. */
export const VISUAL_GUIDE = `"visual": optional, ONE of these, or {"kind":"none"}. Prefer none over a forced picture: add one only when the code has a shape a picture explains better than words.
- {"kind":"trace","title":"...","rows":[{"line":"5","what":"what happens, short","values":"attempt=2, delay=400"}]}: step-by-step execution for loops, recursion, state changes or async order. At most ${MAX_TRACE_ROWS} rows; values are the variables that matter at that step.
- {"kind":"flow","title":"...","nodes":[{"id":"a","label":"short","kind":"step|decision|end"}],"edges":[{"from":"a","to":"b","label":"yes"}]}: branching, retries, request/response. At most ${MAX_FLOW_NODES} nodes; label a decision's edges.
- {"kind":"compare","title":"...","left":{"label":"Before","code":"..."},"right":{"label":"After","code":"..."}}: before vs after, or this way vs that way. Under ${MAX_COMPARE_LINES} lines each.`
