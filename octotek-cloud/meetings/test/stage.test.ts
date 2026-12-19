import { describe, expect, it } from 'vitest'
import { MemoryKv } from '../src/kv'
import { Stage, type StageFrame } from '../src/stage'
import { splitCues } from '../src/stage-cues'
import { parseScene, renderScene } from '../src/stage-scenes'

const ALLOWED_TAGS =
  'section header h1 h2 h3 span p article ul ol li b i u code pre blockquote hr div s figure img figcaption svg line text rect polyline circle canvas'.split(
    ' '
  )

describe('Stage scenes', () => {
  it('never lets scene text become markup or script', () => {
    const evil = '<img src=x onerror=alert(1)>"\'`<script>alert(2)</script>'
    const scenes = [
      { kind: 'title', title: evil, subtitle: evil },
      {
        kind: 'markdown',
        title: evil,
        markdown: `# ${evil}\n\n- **${evil}**\n\n\`${evil}\`\n\n[${evil}](javascript:alert(3))\n\n\`\`\`\n${evil}\n\`\`\``
      },
      { kind: 'code', path: evil, code: `/* ${evil}\n${evil} */ "${evil}"` },
      { kind: 'diff', path: evil, diff: `+${evil}\n-${evil}` },
      {
        kind: 'chart',
        title: evil,
        labels: [evil],
        series: [{ name: evil, values: [1] }],
        unit: evil
      },
      { kind: 'image', url: 'https://example.com/a.png', caption: evil }
    ]
    for (const raw of scenes) {
      const scene = parseScene(raw)
      expect(scene).not.toBeNull()
      const html = renderScene(scene!)
      const tags = [...html.matchAll(/<([a-z][a-z0-9]*)([^>]*)>/gi)]
      for (const [, name, attributes] of tags) {
        expect(ALLOWED_TAGS).toContain(name!.toLowerCase())
        expect(attributes).not.toMatch(/\son\w+=|javascript:|src=x/i)
      }
    }
  })

  it('only shows https and inline images', () => {
    expect(parseScene({ kind: 'image', url: 'javascript:alert(1)' })).toBeNull()
    expect(parseScene({ kind: 'image', url: 'http://example.com/a.png' })).toBeNull()
    expect(parseScene({ kind: 'image', url: 'https://user:pw@example.com/a.png' })).toBeNull()
    expect(parseScene({ kind: 'image', url: 'data:text/html;base64,PHNjcmlwdD4=' })).toBeNull()
    expect(parseScene({ kind: 'image', url: 'data:image/png;base64,iVBORw0KGgo=' })).not.toBeNull()
  })
})

describe('pointer cues', () => {
  it('takes cues out of the words and keeps where each falls', () => {
    const { text, cues } = splitCues(
      'The retry lives here [[highlight l24-l30]] and backs off [[zoom l28]] each time. [[bogus x]]'
    )
    expect(text).toBe('The retry lives here and backs off each time.')
    expect(cues.map((entry) => entry.cue)).toEqual([
      { action: 'highlight', target: { el: 'l24', to: 'l30' } },
      { action: 'zoom', target: { el: 'l28' } }
    ])
    expect(cues[0]!.at).toBeCloseTo(20 / text.length)
    expect(splitCues('[[next]]')).toEqual({ text: '', cues: [{ cue: { action: 'next' }, at: 0 }] })
    expect(splitCues('Here [[point 30%,60%]].').cues[0]!.cue).toEqual({
      action: 'point',
      target: { x: 0.3, y: 0.6 }
    })
  })
})

describe('the Stage', () => {
  it('shares once, moves between scenes within bounds and says why sharing failed', async () => {
    const sent: StageFrame[] = []
    const shared: string[] = []
    let fail = false
    const stage = new Stage({
      store: new MemoryKv(),
      now: () => 1,
      recallBot: async () => 'recall-1',
      stageUrl: async () => 'https://meet.example/stage/t',
      share: async (bot) => {
        if (fail) throw new Error('403')
        shared.push(bot)
      },
      unshare: async () => undefined,
      send: (_m, _b, frame) => sent.push(frame),
      changed: () => undefined,
      log: () => undefined
    })
    const shown = await stage.show('m1', 'nova', [
      { kind: 'title', title: 'Hi' },
      { kind: 'markdown', markdown: 'x' }
    ])
    expect('sharing' in shown && shown.sharing).toBe('on')
    await stage.show('m1', 'nova', [{ kind: 'title', title: 'More' }], 'append')
    expect(shared).toEqual(['recall-1'])
    expect((await stage.state('m1', 'nova'))?.index).toBe(2)
    expect((await stage.go('m1', 'nova', 99))?.index).toBe(2)
    expect(await stage.show('m1', 'nova', [{ kind: 'nonsense' }], 'replace')).toMatchObject({
      sharing: 'on'
    })
    fail = true
    const failed = await stage.show('m2', 'nova', [{ kind: 'title', title: 'Hi' }])
    expect('problem' in failed && failed.problem).toMatch(/host/)
    expect(sent.some((frame) => frame.type === 'stage')).toBe(true)
  })
})
