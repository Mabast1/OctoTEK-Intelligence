// The desk scene on a colleague's tile while it looks something up: a silver laptop slides in, the
// colleague moves over to it, and two of its own tentacles reach out and type, soft and rounded, in the
// colleague's own color. The screen shows the search filling in. Drawn on one full-size canvas behind the
// picture, in a fixed three-quarter view, so every shape is crisp at the call's 1280x720.
// Plain ES5-style script: it runs in the bot's browser with nothing loaded around it. It uses the
// tile's own `canvas`, `arms`, `sway` and `body` from the page script.

export const SCENE_SCRIPT = `
var scene=document.querySelector('canvas.scene'),sx=scene?scene.getContext('2d'):null,avatarEl=document.querySelector('.avatar');
var desk={e:0,drawn:false,at:0},pressed={},typedCount=0,lineAt=0,lines=[];
var LAP={W:330,D:215,H:11,L:205,open:106*Math.PI/180,beta:36*Math.PI/180,x:870,y:585,drop:0};
var tint=[236,118,150],accent=getComputedStyle(document.documentElement).getPropertyValue('--c').trim()||'#ff6f9c';
var KEYS=(function(){var out=[],rows=5,cols=12;
 for(var r=0;r<rows;r++)for(var c=0;c<cols;c++)out.push({r:r,c:c,u0:-.44+c*(.88/cols),u1:-.44+(c+1)*(.88/cols),v0:.92-(r+1)*(.42/(rows+1)),v1:.92-r*(.42/(rows+1))});
 out.push({r:5,c:-1,space:1,u0:-.2,u1:.2,v0:.92-6*(.42/6),v1:.92-5*(.42/6)});
 return out})();
// A point on the laptop (u across it, v from the front edge to the hinge, h up), seen from a camera a
// little above and in front of the desk.
function lap(u,v,h){
 var cb=Math.cos(LAP.beta),sb=Math.sin(LAP.beta),vv=v-LAP.D/2;
 var X=u*sb+vv*cb,Z=u*cb-vv*sb,Y=h,ph=.5,cp=Math.cos(ph),sp=Math.sin(ph),dist=1500,F=1500;
 var Ry=Y-dist*sp,Rz=Z-dist*cp,yc=Ry*cp-Rz*sp,zc=-Ry*sp-Rz*cp;
 return{x:LAP.x+F*X/zc,y:LAP.y+LAP.drop-F*(yc+0)/zc}}
function lid(u,s){var a=LAP.open;return lap(u,LAP.D-LAP.L*s*Math.cos(a),LAP.H+LAP.L*s*Math.sin(a))}
function poly(pts,fill){sx.beginPath();sx.moveTo(pts[0].x,pts[0].y);for(var i=1;i<pts.length;i++)sx.lineTo(pts[i].x,pts[i].y);sx.closePath();sx.fillStyle=fill;sx.fill()}
function grad(a,b,stops){var g=sx.createLinearGradient(a.x,a.y,b.x,b.y);for(var i=0;i<stops.length;i+=2)g.addColorStop(stops[i],stops[i+1]);return g}
function rgb(c,m,lift){lift=lift||0;return 'rgb('+c.map(function(v){return Math.round(Math.min(255,v*m+(255-v*m)*lift))}).join(',')+')'}
function keyQuad(k,h){var W=LAP.W,D=LAP.D,iu=(k.u1-k.u0)*.12,iv=(k.v1-k.v0)*.14;
 return[lap((k.u0+iu)*W,(k.v0+iv)*D,h),lap((k.u1-iu)*W,(k.v0+iv)*D,h),lap((k.u1-iu)*W,(k.v1-iv)*D,h),lap((k.u0+iu)*W,(k.v1-iv)*D,h)]}
function keyTop(i,h){var k=KEYS[i];return lap((k.u0+k.u1)/2*LAP.W,(k.v0+k.v1)/2*LAP.D,LAP.H+(h||0))}
function drawLaptop(now){
 var W=LAP.W/2,D=LAP.D,H=LAP.H;
 var c=lap(0,D/2,0);sx.save();sx.translate(c.x,c.y+6);sx.scale(1,.3);
 var sh=sx.createRadialGradient(0,0,10,0,0,W*1.25);sh.addColorStop(0,'rgba(0,0,0,.42)');sh.addColorStop(1,'rgba(0,0,0,0)');
 sx.fillStyle=sh;sx.beginPath();sx.arc(0,0,W*1.25,0,Math.PI*2);sx.fill();sx.restore();
 // Lid: its edge, the black bezel, then the lit screen.
 var l0=lid(-W,0),l1=lid(W,0),l2=lid(W,1),l3=lid(-W,1);
 poly([l1,l2,lap(W,D-LAP.L*Math.cos(LAP.open)+5,H+LAP.L*Math.sin(LAP.open)),lap(W,D+5,H)],'#8d9099');
 poly([l0,l1,l2,l3],'#0c0d11');
 var m=.055,s0=lid(-W*(1-m),.93),s1=lid(W*(1-m),.93),s3=lid(-W*(1-m),.05);
 screen(s0,s1,s3,now);
 sx.save();sx.globalAlpha=.18;poly([l0,l1,l2,l3],grad(l3,l1,[0,'rgba(255,255,255,.5)',.45,'rgba(255,255,255,0)',1,'rgba(255,255,255,0)']));sx.restore();
 // Deck: front and side edges, then the brushed top.
 var f0=lap(-W,0,0),f1=lap(W,0,0),b1=lap(W,D,0),t0=lap(-W,0,H),t1=lap(W,0,H),t2=lap(W,D,H),t3=lap(-W,D,H);
 poly([f0,f1,t1,t0],grad(f0,f1,[0,'#a9acb4',1,'#c6c9d0']));
 poly([f1,b1,t2,t1],grad(f1,b1,[0,'#b4b7bf',1,'#8e929b']));
 poly([t0,t1,t2,t3],grad(t3,t1,[0,'#c9ccd3',.55,'#e4e6ea',1,'#f3f4f6']));
 sx.save();sx.strokeStyle='rgba(255,255,255,.75)';sx.lineWidth=1.2;sx.beginPath();sx.moveTo(t0.x,t0.y);sx.lineTo(t1.x,t1.y);sx.lineTo(t2.x,t2.y);sx.stroke();sx.restore();
 // Keyboard well, keys and trackpad.
 poly([lap(-W*.92,D*.5,H+.2),lap(W*.92,D*.5,H+.2),lap(W*.92,D*.95,H+.2),lap(-W*.92,D*.95,H+.2)],'rgba(60,62,72,.22)');
 for(var i=0;i<KEYS.length;i++){var on=now-(pressed[i]||0)<150,q=keyQuad(KEYS[i],on?H+.4:H+1.6);
  poly(keyQuad(KEYS[i],H+.3),'#17181d');poly(q,on?accent:'#2b2d35');
  if(on){sx.save();sx.globalAlpha=.55;sx.filter='blur(6px)';poly(q,accent);sx.restore()}}
 poly([lap(-W*.3,D*.06,H+.2),lap(W*.3,D*.06,H+.2),lap(W*.3,D*.4,H+.2),lap(-W*.3,D*.4,H+.2)],'rgba(150,154,164,.35)');
}
// What it is looking at: a search being typed and results coming in, drawn in the screen's own plane.
function screen(o,xa,ya,now){
 var w=300,h=190;sx.save();
 sx.setTransform((xa.x-o.x)/w,(xa.y-o.y)/w,(ya.x-o.x)/h,(ya.y-o.y)/h,o.x,o.y);
 var g=sx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#1b1e2e');g.addColorStop(1,'#10121c');sx.fillStyle=g;sx.fillRect(0,0,w,h);
 sx.fillStyle='rgba(255,255,255,.08)';sx.fillRect(0,0,w,20);
 ['#ff6b6b','#ffc24b','#5be49b'].forEach(function(cl,i){sx.fillStyle=cl;sx.beginPath();sx.arc(12+i*11,10,3.2,0,Math.PI*2);sx.fill()});
 sx.fillStyle='rgba(255,255,255,.12)';round(52,32,196,22,11);
 var typed=Math.min(150,(typedCount%34)*5.5);sx.fillStyle='rgba(255,255,255,.7)';round(64,40,typed,6,3);
 if(Math.floor(now/450)%2){sx.fillRect(66+typed,37,2,12)}
 if(now-lineAt>650){lineAt=now;lines.push({w:.45+Math.random()*.5,c:Math.random()<.3,at:now});if(lines.length>5)lines.shift()}
 for(var i=0;i<lines.length;i++){var L=lines[i],a=Math.min(1,(now-L.at)/300),y=68+i*24;
  sx.globalAlpha=a;sx.fillStyle=L.c?accent:'rgba(255,255,255,.16)';round(20,y,10,10,3);
  sx.fillStyle='rgba(255,255,255,.55)';round(38,y,(w-60)*L.w*.6,4,2);sx.fillStyle='rgba(255,255,255,.22)';round(38,y+8,(w-60)*L.w,3,1.5)}
 sx.restore();
 // Its light, falling softly toward the colleague.
 var c=lid(0,.5);sx.save();sx.globalCompositeOperation='lighter';
 var gl=sx.createRadialGradient(c.x-40,c.y,10,c.x-120,c.y+20,260);gl.addColorStop(0,'rgba(140,170,255,.10)');gl.addColorStop(1,'rgba(140,170,255,0)');
 sx.fillStyle=gl;sx.fillRect(c.x-420,c.y-260,520,520);sx.restore();
}
function round(x,y,w,h,r){if(w<=0)return;rounded(sx,x,y,w,h,r);sx.fill()}
// Two tentacles that type: each hops from key to key in a soft arc, the two taking turns.
var hands=[{from:3,to:15,t:0,dur:.2,side:-1},{from:20,to:32,t:.5,dur:.2,side:1}];
function nextKey(i,side){var k=KEYS[i],pick=[];
 for(var j=0;j<KEYS.length;j++){var q=KEYS[j];if(j===i||q.space)continue;
  var mid=(q.u0+q.u1)/2;if(side<0?mid>.04:mid<-.04)continue;if(Math.abs(q.r-k.r)<=1&&Math.abs(q.c-k.c)<=3)pick.push(j)}
 if(Math.random()<.08)return KEYS.length-1;
 return pick.length?pick[Math.floor(Math.random()*pick.length)]:(side<0?14:28)}
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
// A soft, rounded tentacle: shade, body and a sheen, each a dense run of discs so the edges stay smooth.
function tube(pts,r0,r1){
 var dense=[pts[0]];for(var i=1;i<pts.length;i++){var a=pts[i-1],b=pts[i],d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/1.2));
  for(var j=1;j<=n;j++)dense.push({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n})}
 var n=dense.length,steps=9;
 for(var p=0;p<steps;p++){var f=p/(steps-1),P=[.64+.36*Math.min(1,f*1.8),Math.max(0,f-.55)*1.25,1-.8*f,.03-.36*f,.08-.52*f];sx.fillStyle=rgb(tint,P[0],P[1]);
  for(var i=0;i<n;i++){var s=i/(n-1),r=r0+(r1-r0)*Math.pow(s,1.3);if((p===0&&s<.15)||(f>.6&&(s<.1||s>.93)))continue;
   sx.beginPath();sx.arc(dense[i].x+r*P[3],dense[i].y+r*P[4],r*P[2],0,Math.PI*2);sx.fill()}}
}
function bez(a,b,c,d,t){var u=1-t;return{x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y}}
function drawHands(now,dt,e,typingNow){
 if(!arms||!canvas)return;
 var rect=canvas.getBoundingClientRect(),k=rect.width/arms.size,bw=(arms.right-arms.left)*k,mid=arms.from+(arms.bottom-arms.from)*.5;
 // They start inside the body, which is drawn over them, so they grow out from behind the other tentacles.
 var roots=[{x:rect.left+(arms.right-(arms.right-arms.left)*.3)*k,y:rect.top+(mid-(arms.bottom-arms.from)*.12)*k},
  {x:rect.left+(arms.right-(arms.right-arms.left)*.4)*k,y:rect.top+(mid+(arms.bottom-arms.from)*.12)*k}];
 for(var a=0;a<2;a++){var hd=hands[a];
  if(typingNow){hd.t+=dt/hd.dur;if(hd.t>=1){pressed[hd.to]=now;typedCount++;hd.from=hd.to;hd.to=nextKey(hd.to,hd.side);hd.t=0;hd.dur=.17+Math.random()*.12}}
  var t=ease(Math.min(1,hd.t)),A=keyTop(hd.from,0),B=keyTop(hd.to,0),lift=Math.sin(Math.PI*Math.min(1,hd.t))*(16+4*a);
  var tip={x:A.x+(B.x-A.x)*t,y:A.y+(B.y-A.y)*t-lift-5};
  var R=roots[a],rest={x:R.x+10,y:R.y+10},E=e*e*(3-2*e);
  tip={x:rest.x+(tip.x-rest.x)*E,y:rest.y+(tip.y-rest.y)*E};
  var ripple=Math.sin(sway.phase*1.3+a*2)*7;
  var c1={x:R.x+60*E,y:R.y-95*E+ripple},c2={x:tip.x-55*E,y:tip.y-105*E-ripple*.6},pts=[];
  for(var i=0;i<=34;i++)pts.push(bez(R,c1,c2,tip,i/34));
  if(E>.5){sx.save();sx.globalAlpha=(.28-lift*.01)*E;sx.fillStyle='#000';sx.beginPath();sx.ellipse(tip.x+4,tip.y+lift+9,12,4,0,0,Math.PI*2);sx.fill();sx.restore()}
  tube(pts,Math.max(20,bw*.11),Math.max(9,bw*.05));
 }
}
function drawScene(now,typingNow){
 if(!sx)return;
 var dt=Math.min(.1,(now-(desk.at||now))/1000);desk.at=now;
 desk.e+=((typingNow?1:0)-desk.e)*(1-Math.exp(-dt*(typingNow?5:4)));if(desk.e<.002)desk.e=0;if(desk.e>.998)desk.e=1;
 var E=desk.e*desk.e*(3-2*desk.e);
 if(avatarEl)avatarEl.style.transform=E?'translateX('+(-105*E).toFixed(1)+'px)':'';
 if(!E){if(desk.drawn){sx.clearRect(0,0,scene.width,scene.height);desk.drawn=false}return}
 desk.drawn=true;sx.clearRect(0,0,scene.width,scene.height);
 LAP.drop=(1-E)*300;sx.globalAlpha=Math.min(1,E*1.6);
 drawLaptop(now);sx.globalAlpha=1;
 drawHands(now,dt,E,typingNow);
}
`
