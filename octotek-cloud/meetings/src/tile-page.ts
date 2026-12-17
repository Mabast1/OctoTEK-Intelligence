// The page a colleague's bot shows as its camera (1280x720): its avatar, alive. It floats while idle,
// leans in while people talk, thinks when asked something, and speaks: the page plays the answer's
// audio (which the call hears as the bot's voice), moves with it and captions it. Drawn for video:
// flat color fields and few moving pixels, since noise and big animated glows blur in the call.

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

const STYLE = `
*{box-sizing:border-box;margin:0}
html,body{width:1280px;height:720px;overflow:hidden;background:#101018;font-family:Outfit,system-ui,sans-serif;color:#f6f4fa}
.stage{position:absolute;inset:0;background:radial-gradient(70% 90% at 50% 58%,color-mix(in srgb,var(--c) 30%,#101018) 0%,#101018 72%)}
.halo{position:absolute;left:50%;top:50%;width:600px;height:600px;margin:-300px 0 0 -300px;border-radius:50%;
 background:radial-gradient(circle,color-mix(in srgb,var(--c) 42%,transparent) 0%,transparent 68%);opacity:.45;transition:opacity .5s ease}
.avatar{position:absolute;left:50%;top:50%;width:512px;height:512px;margin:-268px 0 0 -256px;transition:transform .6s cubic-bezier(.3,1.4,.5,1);transform-origin:50% 85%}
.float{width:100%;height:100%;animation:float 6s ease-in-out infinite}
.voice{width:100%;height:100%;transform-origin:50% 90%;will-change:transform}
.avatar img{display:block;width:512px;height:512px;object-fit:contain;filter:drop-shadow(0 26px 34px rgba(0,0,0,.42))}
.initial{width:100%;height:100%;border-radius:50%;display:grid;place-items:center;font-size:210px;font-weight:700;
 background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 70%,#fff),var(--c));box-shadow:0 30px 60px rgba(0,0,0,.38)}
.pill{position:absolute;top:34px;right:38px;display:flex;align-items:center;gap:12px;padding:12px 22px 12px 18px;
 border-radius:999px;background:#1b1b26;border:1px solid rgba(255,255,255,.1);font-size:23px;font-weight:500}
.dot{width:12px;height:12px;border-radius:50%;background:#ff4d6d}
body.thinking .dot{background:#ffc24b}
body.speaking .dot{background:color-mix(in srgb,var(--c) 70%,#fff)}
.plate{position:absolute;left:42px;bottom:36px;display:flex;flex-direction:column;gap:2px}
.plate b{font-size:42px;font-weight:700;letter-spacing:-.01em}
.plate span{font-size:23px;font-weight:400;opacity:.7}
.bars{position:absolute;right:46px;bottom:48px;display:flex;gap:7px;align-items:flex-end;height:40px;opacity:0;transition:opacity .3s}
.bars i{display:block;width:8px;border-radius:4px;background:color-mix(in srgb,var(--c) 75%,#fff);height:8px}
body.listening .bars,body.speaking .bars{opacity:1}
body.listening .bars i{animation:bars 1.1s ease-in-out infinite}
.bars i:nth-child(2){animation-delay:.15s}.bars i:nth-child(3){animation-delay:.3s}.bars i:nth-child(4){animation-delay:.45s}
body.listening .avatar{transform:rotate(-3deg)}
body.listening .halo{opacity:.7}
body.thinking .avatar{transform:rotate(4deg) translateY(-6px)}
body.thinking .halo{opacity:.75}
body.speaking .halo{opacity:.9}
.think{position:absolute;left:50%;top:92px;transform:translateX(-50%);display:flex;gap:12px;opacity:0;transition:opacity .3s}
.think i{width:16px;height:16px;border-radius:50%;background:#fff;opacity:.35}
body.thinking .think{opacity:1}
body.thinking .think i{animation:think 1.2s ease-in-out infinite}
.think i:nth-child(2){animation-delay:.2s}.think i:nth-child(3){animation-delay:.4s}
.caption{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);width:max-content;max-width:700px;padding:14px 24px;border-radius:18px;
 background:#16161f;border:1px solid rgba(255,255,255,.08);font-size:26px;line-height:1.3;font-weight:500;text-align:center;
 opacity:0;transition:opacity .25s}
body.captioned .caption{opacity:1}
body.captioned .avatar{margin-top:-292px}
body.away .avatar{opacity:.55;filter:saturate(.4)}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes bars{0%,100%{height:8px}50%{height:34px}}
@keyframes think{0%,100%{opacity:.3;transform:translateY(0)}50%{opacity:1;transform:translateY(-8px)}}
`

// Plain ES5-style script: it runs in the bot's browser with nothing loaded around it.
const SCRIPT = `
var body=document.body,voice=document.querySelector('.voice'),bars=[].slice.call(document.querySelectorAll('.bars i'));
var statusEl=document.getElementById('status'),captionEl=document.querySelector('.caption');
var quiet=null,speakers={},tries=0,inCall=false,thinking=false;
var audio=null,analyser=null,levels=null,playing=[],endsAt=0,captionTimer=null;
function label(){statusEl.textContent=!inCall?statusEl.dataset.away:body.classList.contains('speaking')?'Speaking':thinking?'Thinking':body.classList.contains('listening')?'Listening':'Taking notes'}
function listening(on){clearTimeout(quiet);if(on){body.classList.add('listening');label()}else{quiet=setTimeout(function(){body.classList.remove('listening');label()},1400)}}
function ensureAudio(){
 if(audio)return audio;
 var Ctx=window.AudioContext||window.webkitAudioContext;audio=new Ctx();
 analyser=audio.createAnalyser();analyser.fftSize=256;analyser.smoothingTimeConstant=.55;analyser.connect(audio.destination);
 levels=new Uint8Array(analyser.frequencyBinCount);return audio;
}
function bytes(b64){var s=atob(b64),out=new Uint8Array(s.length);for(var i=0;i<s.length;i++)out[i]=s.charCodeAt(i);return out.buffer}
function speaking(on){body.classList.toggle('speaking',on);if(!on){voice.style.transform='';bars.forEach(function(b){b.style.height=''})}label()}
function say(e){
 var ctx=ensureAudio();if(ctx.state==='suspended')ctx.resume();
 ctx.decodeAudioData(bytes(e.audio)).then(function(buffer){
  var source=ctx.createBufferSource();source.buffer=buffer;source.connect(analyser);
  var at=Math.max(ctx.currentTime+.05,endsAt);source.start(at);endsAt=at+buffer.duration;playing.push(source);
  setTimeout(function(){caption(e.text,buffer.duration)},Math.max(0,(at-ctx.currentTime)*1000));
  source.onended=function(){playing=playing.filter(function(p){return p!==source});if(!playing.length){speaking(false);captionTimer=setTimeout(function(){body.classList.remove('captioned')},900)}};
  thinking=false;body.classList.remove('thinking');speaking(true);
 }).catch(function(){});
}
function caption(text,seconds){clearTimeout(captionTimer);captionEl.textContent=text;body.classList.add('captioned')}
function hush(){playing.forEach(function(p){try{p.stop()}catch(_){}});playing=[];endsAt=0;speaking(false);body.classList.remove('captioned')}
function frame(){
 if(analyser&&playing.length){
  analyser.getByteFrequencyData(levels);var sum=0;for(var i=2;i<40;i++)sum+=levels[i];var level=Math.min(1,sum/(38*150));
  voice.style.transform='translateY('+(-level*14).toFixed(1)+'px) scale('+(1+level*.05).toFixed(3)+','+(1+level*.07).toFixed(3)+')';
  bars.forEach(function(b,k){var v=levels[4+k*7]/255;b.style.height=(8+v*30).toFixed(0)+'px'});
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function onEvent(e){
 if(e.type==='speaking'){if(e.speaking){speakers[e.speaker]=1}else{delete speakers[e.speaker]}listening(Object.keys(speakers).length>0)}
 else if(e.type==='partial'){listening(true);listening(false)}
 else if(e.type==='voice'){thinking=e.state==='thinking';body.classList.toggle('thinking',thinking);label()}
 else if(e.type==='say'&&e.audio){say(e)}
 else if(e.type==='hush'){hush()}
 else if(e.type==='meeting'&&e.meeting){var s=e.meeting.state;inCall=s==='in_call';statusEl.dataset.away=s==='waiting_room'?'Waiting to be let in':'Joining';body.classList.toggle('away',!inCall);label()}
}
function connect(){
 var ws;try{ws=new WebSocket(CONFIG.live)}catch(_){return retry()}
 ws.onopen=function(){tries=0};
 ws.onmessage=function(m){try{onEvent(JSON.parse(m.data))}catch(_){}};
 ws.onclose=retry;
}
function retry(){tries++;setTimeout(connect,Math.min(15000,500*Math.pow(2,tries)))}
connect();
`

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
${STYLE}
</style></head><body>
<div class="stage"></div><div class="halo"></div>
<div class="think"><i></i><i></i><i></i></div>
<div class="avatar"><div class="float"><div class="voice">${
    view.avatarUrl
      ? `<img src="${escapeHtml(view.avatarUrl)}" alt="">`
      : `<div class="initial">${initial}</div>`
  }</div></div></div>
<div class="pill"><span class="dot"></span><span id="status" data-away="Joining">Joining</span></div>
<div class="caption"></div>
<div class="plate"><b>${escapeHtml(view.name)}</b><span>${escapeHtml([view.role, view.productName].filter(Boolean).join(' · '))}</span></div>
<div class="bars"><i></i><i></i><i></i><i></i></div>
<script>
(function(){var CONFIG=${config};${SCRIPT}})();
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
