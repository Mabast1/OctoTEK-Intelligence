// The page a colleague's bot shows as its camera (1280x720 at 15 fps, which the call then compresses):
// its picture, alive. The mouth moves with its voice, the eyes blink and the tentacles flow, typing on
// a keyboard while it looks something up. The status shows when people
// talk and when it is thinking or checking something, and a caption shows what it says. Drawn for
// video: one flat background and a still head, which the call's encoder keeps sharp.
import { FACE_SCRIPT } from './tile-face'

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
html,body{width:1280px;height:720px;overflow:hidden;font-family:Outfit,system-ui,sans-serif;color:#f6f4fa}
body{background:color-mix(in srgb,var(--c) 16%,#12121a)}
.avatar{position:absolute;left:50%;top:50%;width:600px;height:600px;margin:-318px 0 0 -300px;transition:margin .3s ease}
.avatar canvas,.avatar .initial{display:block;width:600px;height:600px}
.initial{border-radius:50%;display:grid;place-items:center;font-size:240px;font-weight:700;background:var(--c)}
.pill{position:absolute;top:32px;right:36px;display:flex;align-items:center;gap:12px;padding:12px 24px 12px 20px;
 border-radius:999px;background:#1d1d27;border:2px solid rgba(255,255,255,.12);font-size:26px;font-weight:600}
.dot{width:14px;height:14px;border-radius:50%;background:#ff4d6d}
body.thinking .dot,body.checking .dot{background:#ffc24b}
body.speaking .dot{background:#5be49b}
.plate{position:absolute;left:40px;bottom:34px;display:flex;flex-direction:column;gap:2px;padding:14px 26px 16px;border-radius:20px;background:#1d1d27}
.plate b{font-size:44px;font-weight:700;letter-spacing:-.01em;line-height:1.1}
.plate span{font-size:25px;font-weight:500;color:#c9c6d6}
.bars{position:absolute;right:44px;bottom:46px;display:flex;gap:8px;align-items:flex-end;height:46px;opacity:0}
.bars i{display:block;width:10px;border-radius:5px;background:#5be49b;height:10px}
body.speaking .bars{opacity:1}
.think{position:absolute;left:50%;top:40px;transform:translateX(-50%);display:flex;gap:14px;opacity:0}
.think i{width:18px;height:18px;border-radius:50%;background:#fff;opacity:.3}
body.thinking .think,body.checking .think{opacity:1}
body.thinking .think i,body.checking .think i{animation:think 1.2s ease-in-out infinite}
.think i:nth-child(2){animation-delay:.2s}.think i:nth-child(3){animation-delay:.4s}
.caption{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);width:max-content;max-width:500px;padding:12px 24px;border-radius:20px;
 background:#1d1d27;border:2px solid rgba(255,255,255,.1);font-size:25px;line-height:1.3;font-weight:500;text-align:center;opacity:0}
body.captioned .caption{opacity:1}
body.captioned .avatar{margin-top:-350px}
body.away .avatar{opacity:.55;filter:saturate(.4)}
.desk{position:absolute;left:50%;bottom:28px;width:520px;margin-left:-260px;perspective:700px;opacity:0;transform:translateY(60px);transition:opacity .35s ease,transform .45s cubic-bezier(.2,1.4,.4,1)}
body.checking .desk{opacity:1;transform:translateY(0)}
.keyboard{display:grid;grid-template-columns:repeat(13,1fr);gap:7px;padding:16px 18px 18px;border-radius:22px;background:#262633;border:3px solid #3a3a4a;transform:rotateX(48deg);transform-origin:50% 100%}
.keyboard i{height:26px;border-radius:7px;background:#3d3d4f;transition:background .09s linear,transform .09s linear}
.keyboard i.s{grid-column:span 5}
.keyboard i.on{background:var(--c);transform:translateY(3px)}
body.checking.captioned .caption{bottom:190px}
@keyframes think{0%,100%{opacity:.3}50%{opacity:1}}
`

// Plain ES5-style script: it runs in the bot's browser with nothing loaded around it.
const SCRIPT = `
var body=document.body,canvas=document.querySelector('.avatar canvas'),bars=[].slice.call(document.querySelectorAll('.bars i'));
var statusEl=document.getElementById('status'),captionEl=document.querySelector('.caption');
var quiet=null,speakers={},tries=0,inCall=false,thinking=false,voice='idle';
var audio=null,analyser=null,levels=null,wave=null,peak=.05,playing=[],endsAt=0,captionTimer=null;
var face=null,picture=null,shownOpen=-1,shownBlink=-1,blinkAt=Date.now()+2500,mouthOpen=0;
var keys=[].slice.call(document.querySelectorAll('.keyboard i')),typedAt=0;
var sway={amp:6,speed:1.5,phase:0},flowAt=0,arms=null;
function label(){statusEl.textContent=!inCall?statusEl.dataset.away:body.classList.contains('speaking')?'Speaking':body.classList.contains('checking')?'Checking':thinking?'Thinking':body.classList.contains('listening')?'Listening':'Taking notes'}
if(canvas){picture=new Image();picture.onload=function(){
 try{var probe=document.createElement('canvas');probe.width=probe.height=512;var p=probe.getContext('2d');p.drawImage(picture,0,0,512,512);
  var px=p.getImageData(0,0,512,512).data;face=findFace(px,512,512);if(face)face.size=512;arms=findTentacles(px,512,512,face)}catch(_){face=null;arms=null}
 shownOpen=-1};picture.src=canvas.dataset.src}
function listening(on){clearTimeout(quiet);if(on){body.classList.add('listening');label()}else{quiet=setTimeout(function(){body.classList.remove('listening');label()},1400)}}
function ensureAudio(){
 if(audio)return audio;
 var Ctx=window.AudioContext||window.webkitAudioContext;audio=new Ctx();
 analyser=audio.createAnalyser();analyser.fftSize=512;analyser.smoothingTimeConstant=.5;wave=new Float32Array(analyser.fftSize);analyser.connect(audio.destination);
 levels=new Uint8Array(analyser.frequencyBinCount);return audio;
}
function bytes(b64){var s=atob(b64),out=new Uint8Array(s.length);for(var i=0;i<s.length;i++)out[i]=s.charCodeAt(i);return out.buffer}
function speaking(on){body.classList.toggle('speaking',on);if(!on){bars.forEach(function(b){b.style.height=''})}mood()}
// Between its sentences and until its answer is done, it still shows it is working on it.
function mood(){var quietNow=!playing.length;thinking=quietNow&&(voice==='thinking'||voice==='speaking');body.classList.toggle('thinking',thinking);body.classList.toggle('checking',quietNow&&voice==='checking');label()}
function say(e){
 var ctx=ensureAudio();if(ctx.state==='suspended')ctx.resume();
 ctx.decodeAudioData(bytes(e.audio)).then(function(buffer){
  var source=ctx.createBufferSource();source.buffer=buffer;source.connect(analyser);
  var at=Math.max(ctx.currentTime+.05,endsAt);source.start(at);endsAt=at+buffer.duration;playing.push(source);
  setTimeout(function(){caption(e.text,buffer.duration)},Math.max(0,(at-ctx.currentTime)*1000));
  source.onended=function(){playing=playing.filter(function(p){return p!==source});if(!playing.length){speaking(false);captionTimer=setTimeout(function(){body.classList.remove('captioned')},900)}};
  speaking(true);
 }).catch(function(){});
}
function caption(text,seconds){clearTimeout(captionTimer);captionEl.textContent=text;body.classList.add('captioned')}
function hush(){voice='idle';playing.forEach(function(p){try{p.stop()}catch(_){}});playing=[];endsAt=0;speaking(false);body.classList.remove('captioned')}
function frame(){
 var target=0;
 if(analyser&&playing.length){
  analyser.getByteFrequencyData(levels);analyser.getFloatTimeDomainData(wave);
  var sq=0;for(var i=0;i<wave.length;i++)sq+=wave[i]*wave[i];var rms=Math.sqrt(sq/wave.length);
  // Loudness against the voice's own recent peak, so every voice opens fully on its stressed syllables.
  peak=Math.max(rms,peak*.993,.02);target=rms<.012?0:Math.max(0,Math.min(1,(rms/peak-.2)/.7));
  bars.forEach(function(b,k){var v=levels[4+k*7]/255;b.style.height=(10+v*34).toFixed(0)+'px'});
 }
 // Opens fast and closes a little slower, like a mouth; the video only changes when the face does.
 mouthOpen+=(target-mouthOpen)*(target>mouthOpen?.6:.35);if(mouthOpen<.03)mouthOpen=0;
 var now=Date.now(),blink=0;
 if(inCall&&now>=blinkAt){blink=1;if(now>=blinkAt+140){blinkAt=now+2800+Math.random()*3600;blink=0}}
 flow(now);
 var open=Math.round(mouthOpen*12)/12;
 if(canvas&&picture&&picture.complete){
  var c2=canvas.getContext('2d');drawBody(c2,picture,arms,sway.phase,sway.amp);drawFace(c2,picture,face,open,blink)}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Only the tentacles move: a slow, soft sway always, livelier while it talks, quick little ripples
// while it types. The head and face stay put, so the face stays sharp in the call's video.
function flow(now){
 var dt=Math.min(.1,(now-(flowAt||now))/1000);flowAt=now;
 var talking=playing.length>0,typing=body.classList.contains('checking')&&!talking;
 typeKeys(now,typing);
 var want=typing?{amp:9,speed:5.2}:talking?{amp:7+mouthOpen*5,speed:2.6}:{amp:6,speed:1.5};
 sway.amp+=(want.amp-sway.amp)*.05;sway.speed+=(want.speed-sway.speed)*.05;sway.phase+=dt*sway.speed;
}
// Hands busy on the keyboard while it looks something up: a few keys at a time, fast, like typing.
function typeKeys(now,on){
 if(!keys.length)return;
 if(!on){if(typedAt){keys.forEach(function(k){k.classList.remove('on')});typedAt=0}return}
 if(now-typedAt<90)return;typedAt=now;
 keys.forEach(function(k){if(Math.random()<.5)k.classList.remove('on')});
 var n=1+Math.floor(Math.random()*2);for(var i=0;i<n;i++){keys[Math.floor(Math.random()*keys.length)].classList.add('on')}
}
function onEvent(e){
 if(e.type==='speaking'){if(e.speaking){speakers[e.speaker]=1}else{delete speakers[e.speaker]}listening(Object.keys(speakers).length>0)}
 else if(e.type==='partial'){listening(true);listening(false)}
 else if(e.type==='voice'){voice=e.state;mood()}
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
<div class="think"><i></i><i></i><i></i></div>
<div class="avatar">${
    view.avatarUrl
      ? `<canvas width="600" height="600" data-src="${escapeHtml(view.avatarUrl)}"></canvas>`
      : `<div class="initial">${initial}</div>`
  }</div>
<div class="desk"><div class="keyboard"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i class="s"></i><i></i><i></i><i></i><i></i></div></div>
<div class="pill"><span class="dot"></span><span id="status" data-away="Joining">Joining</span></div>
<div class="caption"></div>
<div class="plate"><b>${escapeHtml(view.name)}</b><span>${escapeHtml([view.role, view.productName].filter(Boolean).join(' · '))}</span></div>
<div class="bars"><i></i><i></i><i></i><i></i></div>
<script>
(function(){var CONFIG=${config};${FACE_SCRIPT}${SCRIPT}})();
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
