const words = document.getElementById('words')
const status = document.getElementById('status')
const demoRow = document.getElementById('demo')
const demoWords = document.getElementById('demo-words')
const hint = document.getElementById('hint')
const stop = document.getElementById('stop')
const disconnect = document.getElementById('disconnect')

async function render() {
  const { token } = await chrome.storage.local.get('token')
  const { status: state } = await chrome.storage.session.get('status')
  const connected = !!state?.connected
  status.className = `row${connected ? ' on' : ''}`
  words.textContent = !token ? 'Not connected' : connected ? 'Connected' : 'Reconnecting...'
  hint.textContent = token
    ? 'Colleagues can share one tab of this browser in their calls. Only the tab they open is ever shown.'
    : "To connect, open a colleague's Meetings tab in the Pintella™ app and choose Connect browser."
  demoRow.hidden = !state?.demo
  if (state?.demo) {
    demoWords.textContent = `${state.demo.name} is presenting a tab`
  }
  stop.hidden = !state?.demo
  disconnect.hidden = !token
}

stop.addEventListener('click', () => chrome.runtime.sendMessage({ type: 'stop-demo' }, render))
disconnect.addEventListener('click', () =>
  chrome.runtime.sendMessage({ type: 'disconnect' }, render)
)
chrome.storage.onChanged.addListener(render)
void render()
