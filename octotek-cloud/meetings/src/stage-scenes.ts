import { demoUrl } from './browser-link'

// What a colleague shows on its Stage (the screen it shares in a call): slides, docs, code, diffs,
// images and charts it draws itself, and later a live browser tab. Every scene is checked here and
// turned into safe HTML whose parts carry ids (data-el) the pointer can aim at.

export type StageScene =
  | { kind: 'title'; title: string; subtitle?: string }
  | { kind: 'markdown'; title?: string; markdown: string }
  | { kind: 'code'; title?: string; path?: string; code: string; startLine?: number }
  | { kind: 'diff'; title?: string; path?: string; diff: string }
  | { kind: 'image'; title?: string; url: string; caption?: string }
  | {
      kind: 'chart'
      title?: string
      type: 'bar' | 'line'
      labels: string[]
      series: { name: string; values: number[] }[]
      unit?: string
    }
  /** The user's own browser tab, streamed by the Pintella™ extension. */
  | { kind: 'browser'; title?: string; url?: string; allow?: string[] }

export type StageKind = StageScene['kind']

export const MAX_SCENES = 40
const MAX_TEXT = 40_000
const MAX_LINES = 400
const MAX_TITLE = 140
const MAX_IMAGE_URL = 1_400_000
const MAX_POINTS = 60
const MAX_SERIES = 6

function text(value: unknown, max: number): string | null {
  return typeof value === 'string' && value.trim()
    ? value.replace(/\r\n?/g, '\n').slice(0, max)
    : null
}

function optionalText(value: unknown, max: number): string | undefined {
  return text(value, max)?.trim() || undefined
}

function safeImageUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > MAX_IMAGE_URL) {
    return null
  }
  if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    return value
  }
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : null
  } catch {
    return null
  }
}

/** One scene from the desktop or a colleague's tool call, or null when it is not one. */
export function parseScene(raw: unknown): StageScene | null {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  const input = raw as Record<string, unknown>
  const title = optionalText(input.title, MAX_TITLE)
  const withTitle = title ? { title } : {}
  switch (input.kind) {
    case 'title': {
      const main = optionalText(input.title, MAX_TITLE)
      const subtitle = optionalText(input.subtitle, 280)
      return main ? { kind: 'title', title: main, ...(subtitle ? { subtitle } : {}) } : null
    }
    case 'markdown': {
      const markdown = text(input.markdown, MAX_TEXT)
      return markdown ? { kind: 'markdown', ...withTitle, markdown } : null
    }
    case 'code': {
      const code = text(input.code, MAX_TEXT)
      if (!code) {
        return null
      }
      const path = optionalText(input.path, 300)
      const start = Number(input.startLine)
      return {
        kind: 'code',
        ...withTitle,
        ...(path ? { path } : {}),
        code: code.split('\n').slice(0, MAX_LINES).join('\n'),
        ...(Number.isInteger(start) && start > 1 && start < 1_000_000 ? { startLine: start } : {})
      }
    }
    case 'diff': {
      const diff = text(input.diff, MAX_TEXT)
      const path = optionalText(input.path, 300)
      return diff
        ? {
            kind: 'diff',
            ...withTitle,
            ...(path ? { path } : {}),
            diff: diff.split('\n').slice(0, MAX_LINES).join('\n')
          }
        : null
    }
    case 'image': {
      const url = safeImageUrl(input.url)
      const caption = optionalText(input.caption, 280)
      return url ? { kind: 'image', ...withTitle, url, ...(caption ? { caption } : {}) } : null
    }
    case 'chart': {
      const labels = Array.isArray(input.labels)
        ? input.labels.slice(0, MAX_POINTS).map((label) => String(label).slice(0, 40))
        : []
      const series = Array.isArray(input.series)
        ? input.series.slice(0, MAX_SERIES).flatMap((entry) => {
            const item = entry as { name?: unknown; values?: unknown }
            const values = Array.isArray(item.values)
              ? item.values.slice(0, labels.length).map(Number)
              : []
            return values.length === labels.length && values.every(Number.isFinite)
              ? [{ name: String(item.name ?? '').slice(0, 40), values }]
              : []
          })
        : []
      const unit = optionalText(input.unit, 12)
      return labels.length > 0 && series.length > 0
        ? {
            kind: 'chart',
            ...withTitle,
            type: input.type === 'line' ? 'line' : 'bar',
            labels,
            series,
            ...(unit ? { unit } : {})
          }
        : null
    }
    case 'browser': {
      const url = demoUrl(input.url)
      const allow = Array.isArray(input.allow)
        ? input.allow
            .filter((host): host is string => typeof host === 'string' && host.length <= 253)
            .slice(0, 20)
        : []
      return {
        kind: 'browser',
        ...withTitle,
        ...(url ? { url } : {}),
        ...(allow.length ? { allow } : {})
      }
    }
    default:
      return null
  }
}

export function parseScenes(raw: unknown): StageScene[] {
  return Array.isArray(raw)
    ? raw.slice(0, MAX_SCENES).flatMap((scene) => parseScene(scene) ?? [])
    : []
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
}

// ---- markdown --------------------------------------------------------------------------------

/** Bold, italic, inline code and links (shown as their words: nobody clicks in a call). */
function inline(source: string): string {
  const codes: string[] = []
  let out = escapeHtml(source).replace(/`([^`]+)`/g, (_, code: string) => {
    codes.push(code)
    return `\u0000${codes.length - 1}\u0000`
  })
  out = out
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, '<u>$1</u>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
    .replace(/(^|[\s(])_([^_\s][^_]*)_/g, '$1<i>$2</i>')
  return out.replace(
    /\u0000(\d+)\u0000/g,
    (_, index: string) => `<code>${codes[Number(index)]}</code>`
  )
}

/** A small, strict markdown: headings, paragraphs, lists, quotes, code blocks, rules. */
export function renderMarkdown(markdown: string): string {
  const lines = markdown.split('\n')
  const out: string[] = []
  let block = 0
  let item = 0
  let index = 0
  const id = () => `b${++block}`
  while (index < lines.length) {
    const line = lines[index]!
    if (!line.trim()) {
      index++
      continue
    }
    const fence = /^```/.exec(line)
    if (fence) {
      const body: string[] = []
      index++
      while (index < lines.length && !/^```/.test(lines[index]!)) {
        body.push(lines[index]!)
        index++
      }
      index++
      out.push(`<pre data-el="${id()}"><code>${highlight(body.join('\n'))}</code></pre>`)
      continue
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line)
    if (heading) {
      const level = heading[1]!.length
      out.push(`<h${level} data-el="${id()}">${inline(heading[2]!)}</h${level}>`)
      index++
      continue
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push('<hr>')
      index++
      continue
    }
    const listMatch = /^\s*([-*+]|\d+[.)])\s+/.exec(line)
    if (listMatch) {
      const ordered = /\d/.test(listMatch[1]!)
      const items: string[] = []
      while (index < lines.length) {
        const entry = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(lines[index]!)
        if (!entry || /\d/.test(entry[1]!) !== ordered) {
          break
        }
        items.push(`<li data-el="i${++item}">${inline(entry[2]!)}</li>`)
        index++
      }
      const tag = ordered ? 'ol' : 'ul'
      out.push(`<${tag} data-el="${id()}">${items.join('')}</${tag}>`)
      continue
    }
    if (/^>\s?/.test(line)) {
      const quote: string[] = []
      while (index < lines.length && /^>\s?/.test(lines[index]!)) {
        quote.push(lines[index]!.replace(/^>\s?/, ''))
        index++
      }
      out.push(`<blockquote data-el="${id()}">${inline(quote.join(' '))}</blockquote>`)
      continue
    }
    const paragraph: string[] = []
    while (
      index < lines.length &&
      lines[index]!.trim() &&
      !/^(#{1,3}\s|```|>|\s*([-*+]|\d+[.)])\s+)/.test(lines[index]!)
    ) {
      paragraph.push(lines[index]!.trim())
      index++
    }
    out.push(`<p data-el="${id()}">${inline(paragraph.join(' '))}</p>`)
  }
  return out.join('')
}

// ---- code ------------------------------------------------------------------------------------

const KEYWORDS = new Set(
  (
    'abstract as async await break case catch class const continue def default defer del delete do elif else enum ' +
    'except export extends false final finally fn for from func function go if impl import in instanceof interface ' +
    'is let match mod module mut new nil none not null of or package private protected pub public raise readonly ' +
    'return self static struct super switch this throw throws trait true try type typeof undefined use var void ' +
    'when where while with yield True False None'
  ).split(' ')
)

/** Generic colors for any language: comments, strings, numbers, keywords, calls and types. */
export function highlight(code: string): string {
  const token =
    /(\/\/[^\n]*|#(?![!{\[])[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`|\b\d[\d_.]*(?:e[+-]?\d+)?\b|\b[A-Za-z_$][\w$]*\b)/g
  let out = ''
  let last = 0
  for (let match = token.exec(code); match; match = token.exec(code)) {
    out += escapeHtml(code.slice(last, match.index))
    const word = match[0]
    const safe = escapeHtml(word)
    const after = code.slice(match.index + word.length)
    let kind = ''
    if (/^(\/\/|#|\/\*)/.test(word)) kind = 'c'
    else if (/^["'`]/.test(word)) kind = 's'
    else if (/^\d/.test(word)) kind = 'n'
    else if (KEYWORDS.has(word)) kind = 'k'
    else if (/^\s*\(/.test(after)) kind = 'f'
    else if (/^[A-Z][a-z]/.test(word)) kind = 't'
    out += kind ? `<span class="t${kind}">${safe}</span>` : safe
    last = match.index + word.length
  }
  return out + escapeHtml(code.slice(last))
}

function codeLines(code: string, startLine: number): string {
  // Highlight the whole file so comments and strings spanning lines stay colored, then split.
  const lines = highlight(code).split('\n')
  let open: string[] = []
  return lines
    .map((html, offset) => {
      const number = startLine + offset
      const prefix = open.join('')
      for (const tag of html.matchAll(/<span class="t\w">|<\/span>/g)) {
        if (tag[0] === '</span>') open.pop()
        else open.push(tag[0])
      }
      const suffix = '</span>'.repeat(open.length)
      // Indentation sits outside the code's own box, so pointing and lighting start at the words.
      const indent = /^[ \t]*/.exec(html)![0]
      const body = html.slice(indent.length)
      return `<div class="ln" data-el="l${number}"><i>${number}</i>${indent ? `<s>${indent}</s>` : ''}<span>${prefix}${body || ' '}${suffix}</span></div>`
    })
    .join('')
}

function diffLines(diff: string): string {
  let row = 0
  return diff
    .split('\n')
    .map((line) => {
      const kind = line.startsWith('@@')
        ? 'hunk'
        : line.startsWith('+') && !line.startsWith('+++')
          ? 'add'
          : line.startsWith('-') && !line.startsWith('---')
            ? 'del'
            : line.startsWith('+++') || line.startsWith('---') || line.startsWith('diff ')
              ? 'meta'
              : ''
      return `<div class="ln ${kind}" data-el="d${++row}"><span>${escapeHtml(line) || ' '}</span></div>`
    })
    .join('')
}

// ---- charts ----------------------------------------------------------------------------------

const SERIES_COLORS = ['var(--c)', '#7aa7ff', '#5be49b', '#ffc24b', '#c38bff', '#ff8f6b']

function formatValue(value: number, unit = ''): string {
  const abs = Math.abs(value)
  const short =
    abs >= 1e9
      ? `${(value / 1e9).toFixed(1)}B`
      : abs >= 1e6
        ? `${(value / 1e6).toFixed(1)}M`
        : abs >= 1e4
          ? `${(value / 1e3).toFixed(1)}K`
          : Number.isInteger(value)
            ? String(value)
            : value.toFixed(1)
  return unit === '$' || unit === '€' || unit === '£' ? `${unit}${short}` : `${short}${unit}`
}

export function renderChart(scene: Extract<StageScene, { kind: 'chart' }>): string {
  const width = 1080
  const height = 470
  const left = 70
  const bottom = 46
  const top = 20
  const plotW = width - left - 20
  const plotH = height - top - bottom
  const values = scene.series.flatMap((series) => series.values)
  const max = Math.max(0, ...values)
  const min = Math.min(0, ...values)
  const span = max - min || 1
  const y = (value: number) => top + plotH - ((value - min) / span) * plotH
  const step = plotW / scene.labels.length
  const parts: string[] = []
  for (let tick = 0; tick <= 4; tick++) {
    const value = min + (span * tick) / 4
    const ty = y(value)
    parts.push(
      `<line x1="${left}" x2="${width - 20}" y1="${ty.toFixed(1)}" y2="${ty.toFixed(1)}" class="grid"/>`,
      `<text x="${left - 12}" y="${(ty + 6).toFixed(1)}" class="ax" text-anchor="end">${escapeHtml(formatValue(value, scene.unit))}</text>`
    )
  }
  scene.labels.forEach((label, index) => {
    parts.push(
      `<text x="${(left + step * (index + 0.5)).toFixed(1)}" y="${height - 14}" class="ax" text-anchor="middle">${escapeHtml(label)}</text>`
    )
  })
  if (scene.type === 'bar') {
    const groupW = step * 0.72
    const barW = groupW / scene.series.length
    scene.series.forEach((series, s) => {
      series.values.forEach((value, index) => {
        const x = left + step * index + (step - groupW) / 2 + barW * s
        const y0 = y(Math.max(0, value))
        const h = Math.abs(y(value) - y(0))
        parts.push(
          `<rect data-el="s${s}-${index}" x="${(x + 2).toFixed(1)}" y="${y0.toFixed(1)}" width="${Math.max(2, barW - 4).toFixed(1)}" height="${Math.max(1, h).toFixed(1)}" rx="6" fill="${SERIES_COLORS[s % SERIES_COLORS.length]}"/>`
        )
      })
    })
  } else {
    scene.series.forEach((series, s) => {
      const color = SERIES_COLORS[s % SERIES_COLORS.length]
      const points = series.values.map(
        (value, index) => [left + step * (index + 0.5), y(value)] as const
      )
      parts.push(
        `<polyline fill="none" stroke="${color}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" points="${points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ')}"/>`
      )
      points.forEach(([px, py], index) => {
        parts.push(
          `<circle data-el="s${s}-${index}" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="8" fill="#15151d" stroke="${color}" stroke-width="4"/>`
        )
      })
    })
  }
  const legend =
    scene.series.length > 1
      ? `<div class="legend">${scene.series
          .map(
            (series, s) =>
              `<span><i style="background:${SERIES_COLORS[s % SERIES_COLORS.length]}"></i>${escapeHtml(series.name)}</span>`
          )
          .join('')}</div>`
      : ''
  return `${legend}<svg class="chart" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${parts.join('')}</svg>`
}

// ---- scenes ----------------------------------------------------------------------------------

function heading(scene: { title?: string; path?: string }): string {
  if (!scene.title && !scene.path) {
    return ''
  }
  return `<header data-el="h">${scene.title ? `<h1>${escapeHtml(scene.title)}</h1>` : ''}${scene.path ? `<span class="path">${escapeHtml(scene.path)}</span>` : ''}</header>`
}

/** The inside of the Stage for one scene. */
export function renderScene(scene: StageScene): string {
  switch (scene.kind) {
    case 'title':
      return `<section class="scene title"><h1 data-el="t">${escapeHtml(scene.title)}</h1>${scene.subtitle ? `<p data-el="st">${escapeHtml(scene.subtitle)}</p>` : ''}</section>`
    case 'markdown':
      return `<section class="scene doc">${heading(scene)}<article>${renderMarkdown(scene.markdown)}</article></section>`
    case 'code':
      return `<section class="scene code">${heading(scene)}<div class="lines">${codeLines(scene.code, scene.startLine ?? 1)}</div></section>`
    case 'diff':
      return `<section class="scene code diff">${heading(scene)}<div class="lines">${diffLines(scene.diff)}</div></section>`
    case 'image':
      return `<section class="scene image">${heading(scene)}<figure><img data-el="img" src="${escapeHtml(scene.url)}" alt="">${scene.caption ? `<figcaption data-el="cap">${escapeHtml(scene.caption)}</figcaption>` : ''}</figure></section>`
    case 'chart':
      return `<section class="scene chart">${heading(scene)}${renderChart(scene)}</section>`
    case 'browser':
      return `<section class="scene browser"><div class="frame"><canvas class="shot" width="1280" height="720"></canvas><div class="els"></div><div class="waiting"><span class="dot"></span><span class="note">Opening the browser tab</span></div></div></section>`
  }
}

/** What a colleague is told about the scene on screen, so it can point at its parts. */
export function describeScene(scene: StageScene, index: number, count: number): string {
  const where = `Scene ${index + 1} of ${count}`
  switch (scene.kind) {
    case 'title':
      return `${where}: title slide "${scene.title}". Parts: t (title)${scene.subtitle ? ', st (subtitle)' : ''}.`
    case 'markdown': {
      const blocks = (renderMarkdown(scene.markdown).match(/data-el="b\d+"/g) ?? []).length
      const items = (renderMarkdown(scene.markdown).match(/data-el="i\d+"/g) ?? []).length
      return `${where}: document${scene.title ? ` "${scene.title}"` : ''}. Parts: b1..b${blocks} (blocks in order)${items ? `, i1..i${items} (list items in order)` : ''}.\n${scene.markdown.slice(0, 3000)}`
    }
    case 'code': {
      const start = scene.startLine ?? 1
      const end = start + scene.code.split('\n').length - 1
      const numbered = scene.code
        .split('\n')
        .slice(0, 160)
        .map((line, offset) => `${start + offset}: ${line}`)
        .join('\n')
      return `${where}: code${scene.path ? ` ${scene.path}` : ''}, lines ${start} to ${end}. Parts: l${start}..l${end} (lines; a range is l12-l18).\n${numbered}`
    }
    case 'diff': {
      const rows = scene.diff.split('\n')
      return `${where}: diff${scene.path ? ` of ${scene.path}` : ''}. Parts: d1..d${rows.length} (rows; a range is d3-d9).\n${rows
        .slice(0, 160)
        .map((line, offset) => `d${offset + 1}: ${line}`)
        .join('\n')}`
    }
    case 'image':
      return `${where}: image${scene.title ? ` "${scene.title}"` : ''}. Parts: img${scene.caption ? ', cap' : ''}.`
    case 'chart':
      return `${where}: ${scene.type} chart${scene.title ? ` "${scene.title}"` : ''}. Labels: ${scene.labels.join(', ')}. Series: ${scene.series
        .map(
          (series, s) =>
            `${series.name || `series ${s}`} (s${s}-0..s${s}-${series.values.length - 1}: ${series.values.join(', ')})`
        )
        .join('; ')}.`
    case 'browser':
      return `${where}: a live browser tab${scene.url ? ` (started at ${scene.url})` : ''}.`
  }
}
