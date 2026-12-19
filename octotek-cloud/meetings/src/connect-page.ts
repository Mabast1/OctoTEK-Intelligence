// The page the desktop opens to connect a browser for demos. The Pintella™ demo extension reads the
// token from the address (after #, so it never reaches a server) and says so on the page; without
// the extension the page says how to add it. Nothing on the page comes from the request.
import { PRODUCT_NAME } from './product-name'
import { escapeHtml } from './stage-scenes'

const STYLE = `
*{box-sizing:border-box;margin:0}
body{min-height:100vh;display:grid;place-items:center;background:#0e0e14;color:#f4f2fb;font:400 17px/1.55 Outfit,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
main{width:min(520px,calc(100vw - 48px));padding:40px 40px 36px;border-radius:24px;background:#17161f;border:1px solid rgba(255,255,255,.08);box-shadow:0 30px 80px rgba(0,0,0,.45)}
.mark{font-size:14px;font-weight:600;letter-spacing:.02em;color:#a9a6bb;margin-bottom:28px}
h1{font-size:28px;line-height:1.2;font-weight:600;margin-bottom:12px}
p{color:#c4c1d3}
.state{display:flex;align-items:center;gap:12px;margin-top:26px;padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.04);font-weight:500}
.dot{width:10px;height:10px;border-radius:50%;background:#77748a;flex:none}
.ok .dot{background:#3ddc97;box-shadow:0 0 12px #3ddc97}
.wait .dot{animation:pulse 1.3s ease-in-out infinite;background:#8b7bff}
@keyframes pulse{0%,100%{opacity:.4}50%{opacity:1}}
ol{margin:18px 0 0 20px;color:#c4c1d3}
li{margin:6px 0}
.hide{display:none}
small{display:block;margin-top:24px;color:#77748a;font-size:14px}
`

const SCRIPT = `
var state=document.getElementById('state'),words=document.getElementById('words'),steps=document.getElementById('steps');
var hasToken=/^#[\\w-]+\\.[\\w-]+$/.test(location.hash),done=false;
function show(kind,text){state.className='state '+kind;words.textContent=text}
if(!hasToken){show('','This link is not complete. Open it again from the Meetings tab of a colleague.')}
document.addEventListener('pintella-demo-connected',function(e){done=true;
 show('ok','Connected. Colleagues can now give demos in this browser.');steps.classList.add('hide');
 history.replaceState(null,'',location.pathname)});
document.addEventListener('pintella-demo-failed',function(){done=true;show('','The extension could not connect. Open the link again from the app.')});
if(hasToken)setTimeout(function(){if(!done){show('','The ${PRODUCT_NAME} demo extension is not in this browser yet.');steps.classList.remove('hide')}},2500);
`

export function connectPage(publicUrl: string): Response {
  const product = escapeHtml(PRODUCT_NAME)
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connect this browser - ${product}</title>
<style>@font-face{font-family:Outfit;src:url(${escapeHtml(publicUrl)}/stage/font.woff2) format('woff2');font-weight:100 900}${STYLE}</style></head>
<body><main>
<div class="mark">${product}</div>
<h1>Connect this browser for demos</h1>
<p>Your colleagues can share one tab of this browser in calls and walk people through your product, signed in as you. They only ever see and use the tab they open, in its own tab group, and you can close it any time.</p>
<div id="state" class="state wait"><span class="dot"></span><span id="words">Connecting...</span></div>
<div id="steps" class="hide"><ol>
<li>Add the ${product} demo extension to this browser (Chrome, Edge, Brave or Arc).</li>
<li>Open this link again from the app.</li></ol></div>
<small>You can remove this browser any time from a colleague's Meetings tab.</small>
</main><script>${SCRIPT}</script></body></html>`
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'content-security-policy':
        "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    }
  })
}
