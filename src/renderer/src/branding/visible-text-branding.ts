// OctoTEK: a last safety net for "Orca" in what people see. Most copy is branded where it is translated, but
// some reaches the screen another way: errors from the main process, host and server replies, plugin text and
// agents' own chat replies. This rewrites "Orca" in visible text and in tooltip, label and placeholder
// attributes as it appears. Code, editors, terminals and anything a person types are left exactly as they are.
import { brandProductCopy } from '../../../shared/branding/product-brand'

const UPSTREAM = 'Orca'
const BRANDED_ATTRIBUTES = [
  'title',
  'aria-label',
  'placeholder',
  'alt',
  'aria-description'
] as const
// Where the text is someone's code, a file, a terminal or their own typing, it must stay byte for byte.
const UNTOUCHED =
  'pre, code, kbd, samp, textarea, input, select, script, style, [contenteditable=""], [contenteditable="true"], ' +
  '.xterm, .monaco-editor, .cm-editor, .ProseMirror, [data-keep-upstream-name]'

function brand(text: string): string {
  return brandProductCopy(text, { english: false })
}

function isUntouched(element: Element | null): boolean {
  return element !== null && element.closest(UNTOUCHED) !== null
}

function brandTextNode(node: Text): void {
  const value = node.nodeValue
  if (!value || !value.includes(UPSTREAM) || isUntouched(node.parentElement)) {
    return
  }
  const branded = brand(value)
  if (branded !== value) {
    node.nodeValue = branded
  }
}

function brandAttributes(element: Element): void {
  for (const name of BRANDED_ATTRIBUTES) {
    const value = element.getAttribute(name)
    if (value && value.includes(UPSTREAM)) {
      const branded = brand(value)
      if (branded !== value && !isUntouched(element)) {
        element.setAttribute(name, branded)
      }
    }
  }
}

const ATTRIBUTE_SELECTOR = BRANDED_ATTRIBUTES.map((name) => `[${name}*="${UPSTREAM}"]`).join(',')

function brandSubtree(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    brandTextNode(root as Text)
    return
  }
  if (!(root instanceof Element) && !(root instanceof DocumentFragment)) {
    return
  }
  if (root instanceof Element) {
    if (isUntouched(root)) {
      return
    }
    brandAttributes(root)
  }
  for (const element of root.querySelectorAll(ATTRIBUTE_SELECTOR)) {
    brandAttributes(element)
  }
  // One string read first: most added subtrees never mention the old name.
  if (!root.textContent?.includes(UPSTREAM)) {
    return
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    brandTextNode(node as Text)
  }
}

/** Starts branding the document's visible text; returns a stop function. */
export function installVisibleTextBranding(target: Document = document): () => void {
  const body = target.body
  if (!body || typeof MutationObserver === 'undefined') {
    return () => {}
  }
  brandSubtree(body)
  if (target.title.includes(UPSTREAM)) {
    target.title = brand(target.title)
  }
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') {
        brandTextNode(record.target as Text)
      } else if (record.type === 'attributes') {
        if (record.target instanceof Element) {
          brandAttributes(record.target)
        }
      } else {
        for (const node of record.addedNodes) {
          brandSubtree(node)
        }
      }
    }
  })
  observer.observe(body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...BRANDED_ATTRIBUTES]
  })
  const titleElement = target.querySelector('title')
  const titleObserver = new MutationObserver(() => {
    if (target.title.includes(UPSTREAM)) {
      target.title = brand(target.title)
    }
  })
  if (titleElement) {
    titleObserver.observe(titleElement, { childList: true, characterData: true, subtree: true })
  }
  return () => {
    observer.disconnect()
    titleObserver.disconnect()
  }
}
