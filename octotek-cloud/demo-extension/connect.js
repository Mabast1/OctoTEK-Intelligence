// Runs only on meet.pintella.ai/connect: hands the link's token (after #, never sent to a server)
// to the extension, then tells the page how it went.
;(() => {
  const token = location.hash.slice(1)
  if (!/^[\w-]+\.[\w-]+$/.test(token)) return
  chrome.runtime.sendMessage({ type: 'pair', token }, (reply) => {
    const ok = !chrome.runtime.lastError && reply?.ok
    document.dispatchEvent(new CustomEvent(ok ? 'pintella-demo-connected' : 'pintella-demo-failed'))
  })
})()
