// The page a colleague's bot shows as its camera (1280x720, about 15 fps, no WebGL): its avatar,
// alive. It floats while idle, leans in and glows while people talk, and says plainly that it is
// taking notes. Everything is drawn here; nothing from the meeting service shows.

export type TileView = {
  name: string
  role: string
  color: string
  productName: string
  avatarUrl: string | null
  liveUrl: string
  fontUrl: string
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
}

const SAFE_COLOR = /^#[0-9a-f]{6}$/i

export function tilePage(view: TileView): Response {
  const color = SAFE_COLOR.test(view.color) ? view.color : '#ff5c8a'
  const initial = escapeHtml((view.name.trim()[0] ?? '?').toUpperCase())
  const config = JSON.stringify({ live: view.liveUrl }).replace(/</g, '\\u003c')
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=1280,height=720">
<title>${escapeHtml(view.name)}</title>
<style>
@font-face{font-family:Outfit;src:url(${escapeHtml(view.fontUrl)}) format("woff2");font-weight:300 800;font-display:block}
:root{--c:${color}}
*{box-sizing:border-box;margin:0}
html,body{width:1280px;height:720px;overflow:hidden;background:#0d0d14;font-family:Outfit,system-ui,sans-serif;color:#f4f2f8}
.stage{position:absolute;inset:0;background:
 radial-gradient(60% 75% at 50% 62%,color-mix(in srgb,var(--c) 34%,transparent) 0%,transparent 70%),
 radial-gradient(120% 90% at 50% 120%,color-mix(in srgb,var(--c) 22%,#0d0d14) 0%,#0d0d14 60%)}
.grain{position:absolute;inset:0;opacity:.05;background-image:radial-gradient(#fff 1px,transparent 1px);background-size:3px 3px}
.aura{position:absolute;left:50%;top:54%;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;
 background:radial-gradient(circle,color-mix(in srgb,var(--c) 55%,transparent) 0%,transparent 66%);
 opacity:.35;transform:scale(.9);transition:opacity .6s ease,transform .6s ease;animation:breathe 5.5s ease-in-out infinite}
.ring{position:absolute;left:50%;top:54%;width:470px;height:470px;margin:-235px 0 0 -235px;border-radius:50%;
 border:3px solid color-mix(in srgb,var(--c) 70%,#fff);opacity:0;transform:scale(.92)}
.avatar{position:absolute;left:50%;top:54%;width:440px;height:440px;margin:-220px 0 0 -220px;
 transition:transform .7s cubic-bezier(.3,1.4,.5,1);transform-origin:50% 80%}
.float{width:100%;height:100%;animation:float 4.8s ease-in-out infinite}
.avatar img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 28px 40px rgba(0,0,0,.45));animation:squash 4.8s ease-in-out infinite;transform-origin:50% 90%}
.initial{width:100%;height:100%;border-radius:50%;display:grid;place-items:center;font-size:190px;font-weight:700;
 background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 75%,#fff),var(--c));box-shadow:0 30px 60px rgba(0,0,0,.4)}
.shadow{position:absolute;left:50%;top:86%;width:300px;height:36px;margin-left:-150px;border-radius:50%;
 background:radial-gradient(closest-side,rgba(0,0,0,.55),transparent);animation:shadow 4.8s ease-in-out infinite}
.pill{position:absolute;top:34px;right:38px;display:flex;align-items:center;gap:12px;padding:11px 20px 11px 16px;
 border-radius:999px;background:rgba(13,13,20,.62);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.12);
 font-size:22px;font-weight:500;letter-spacing:.01em}
.dot{width:12px;height:12px;border-radius:50%;background:#ff4d6d;box-shadow:0 0 0 0 rgba(255,77,109,.6);animation:pulse 2s infinite}
.plate{position:absolute;left:40px;bottom:34px;display:flex;flex-direction:column;gap:2px}
.plate b{font-size:40px;font-weight:700;letter-spacing:-.01em}
.plate span{font-size:22px;font-weight:400;opacity:.72}
.hear{position:absolute;left:50%;bottom:40px;transform:translateX(-50%);display:flex;gap:7px;align-items:flex-end;height:34px;opacity:0;transition:opacity .4s}
.hear i{display:block;width:7px;border-radius:4px;background:color-mix(in srgb,var(--c) 80%,#fff);height:8px}
body.listening .aura{opacity:.85;transform:scale(1.04)}
body.listening .ring{animation:ripple 1.6s ease-out infinite}
body.listening .avatar{transform:rotate(-4deg) scale(1.03)}
body.listening .hear{opacity:1}
body.listening .hear i{animation:bars 1s ease-in-out infinite}
.hear i:nth-child(2){animation-delay:.15s!important}.hear i:nth-child(3){animation-delay:.3s!important}.hear i:nth-child(4){animation-delay:.45s!important}
body.away .avatar{opacity:.55;filter:saturate(.4)}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-16px)}}
@keyframes squash{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,.985)}}
@keyframes shadow{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.86);opacity:.7}}
@keyframes breathe{0%,100%{filter:brightness(1)}50%{filter:brightness(1.25)}}
@keyframes ripple{0%{opacity:.7;transform:scale(.92)}100%{opacity:0;transform:scale(1.18)}}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(255,77,109,.6)}70%{box-shadow:0 0 0 12px rgba(255,77,109,0)}100%{box-shadow:0 0 0 0 rgba(255,77,109,0)}}
@keyframes bars{0%,100%{height:8px}50%{height:30px}}
</style></head><body>
<div class="stage"></div><div class="grain"></div>
<div class="aura"></div><div class="ring"></div><div class="shadow"></div>
<div class="avatar"><div class="float">${
    view.avatarUrl
      ? `<img src="${escapeHtml(view.avatarUrl)}" alt="">`
      : `<div class="initial">${initial}</div>`
  }</div></div>
<div class="pill"><span class="dot"></span><span id="status">Taking notes</span></div>
<div class="plate"><b>${escapeHtml(view.name)}</b><span>${escapeHtml([view.role, view.productName].filter(Boolean).join(' · '))}</span></div>
<div class="hear"><i></i><i></i><i></i><i></i></div>
<script>
(function(){
var cfg=${config};var body=document.body;var quiet=null;var speakers={};var tries=0;
function listening(on){if(on){clearTimeout(quiet);body.classList.add('listening')}else{clearTimeout(quiet);quiet=setTimeout(function(){body.classList.remove('listening')},1400)}}
function onEvent(e){
 if(e.type==='speaking'){if(e.speaking){speakers[e.speaker]=1}else{delete speakers[e.speaker]}listening(Object.keys(speakers).length>0)}
 else if(e.type==='partial'||e.type==='line'){listening(true);listening(false)}
 else if(e.type==='meeting'&&e.meeting){var s=e.meeting.state;document.getElementById('status').textContent=s==='in_call'?'Taking notes':s==='waiting_room'?'Waiting to be let in':'Joining';body.classList.toggle('away',s!=='in_call')}
}
function connect(){
 var ws;try{ws=new WebSocket(cfg.live)}catch(_){return retry()}
 ws.onopen=function(){tries=0};
 ws.onmessage=function(m){try{onEvent(JSON.parse(m.data))}catch(_){}};
 ws.onclose=retry;
}
function retry(){tries++;setTimeout(connect,Math.min(15000,500*Math.pow(2,tries)))}
connect();
})();
</script></body></html>`
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'content-security-policy':
        "default-src 'none'; img-src 'self' data:; font-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' wss: ; base-uri 'none'"
    }
  })
}
