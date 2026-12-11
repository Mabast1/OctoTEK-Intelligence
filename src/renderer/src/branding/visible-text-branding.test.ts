// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { installVisibleTextBranding } from './visible-text-branding'

// Branding is off under Vitest so upstream copy tests pass; this test turns the rewrite on.
vi.mock('../../../shared/branding/product-brand', () => ({
  brandProductCopy: (text: string) => text.replace(/\bOrca\b/g, 'OctoTEK')
}))

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('installVisibleTextBranding', () => {
  let stop: (() => void) | undefined
  afterEach(() => {
    stop?.()
    document.body.innerHTML = ''
  })

  it('brands text and tooltips already on screen and added later, but not code or typing', async () => {
    document.body.innerHTML = `
      <p id="reply">The first pass used Orca's Chromium browser.</p>
      <button id="button" title="Restart Orca" aria-label="Quit Orca">x</button>
      <pre id="code">const app = 'Orca'</pre>
      <textarea id="typed">Orca</textarea>
      <input id="field" placeholder="Search Orca" />`
    stop = installVisibleTextBranding(document)
    expect(document.getElementById('reply')?.textContent).toBe(
      "The first pass used OctoTEK's Chromium browser."
    )
    expect(document.getElementById('button')?.getAttribute('title')).toBe('Restart OctoTEK')
    expect(document.getElementById('button')?.getAttribute('aria-label')).toBe('Quit OctoTEK')
    expect(document.getElementById('code')?.textContent).toBe("const app = 'Orca'")
    expect((document.getElementById('typed') as HTMLTextAreaElement).value).toBe('Orca')

    const later = document.createElement('div')
    later.innerHTML = '<span>Orca could not start</span><code>orca status</code>'
    document.body.append(later)
    const reply = document.getElementById('reply')?.firstChild as Text
    reply.nodeValue = 'Streaming: Orca is ready'
    await flush()
    expect(later.textContent).toBe('OctoTEK could not startorca status')
    expect(reply.nodeValue).toBe('Streaming: OctoTEK is ready')
  })
})
