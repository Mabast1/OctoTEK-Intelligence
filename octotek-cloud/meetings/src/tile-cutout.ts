// A colleague's picture as two layers for its call tile: the character, and the background it was
// drawn on. A picture is one flat image (an octopus on its colored square, or an upload), so the
// background is found here, once, when the tile loads: the plain area that reaches the picture's edge,
// grown from the edge pixel by pixel while the color stays close, plus enclosed pockets of exactly
// that color (between tentacles). Its edge is softened and the background's tint taken out of the
// border pixels, so the character sits cleanly on the tile's own backdrop. A picture whose edge is
// not plain (a photo of a room) is kept whole, in a round frame, rather than cut badly.
// Plain ES5-style script: it runs in the bot's browser with nothing loaded around it.

export const CUTOUT_SCRIPT = `
function cutout(data,w,h){
 var n=w*h,i,x,y,p;
 function dist(a,r,g,b){var dr=data[a]-r,dg=data[a+1]-g,db=data[a+2]-b;return Math.sqrt(dr*dr+dg*dg+db*db)}
 // The edge: how much is already clear, and the color most of the rest shares.
 var edge=[],clear=0,buckets={},best=null;
 for(x=0;x<w;x+=2){edge.push(x,(h-1)*w+x)}for(y=0;y<h;y+=2){edge.push(y*w,y*w+w-1)}
 for(i=0;i<edge.length;i++){p=edge[i]*4;if(data[p+3]<16){clear++;continue}
  var key=(data[p]>>4)+','+(data[p+1]>>4)+','+(data[p+2]>>4),bk=buckets[key]||(buckets[key]={n:0,r:0,g:0,b:0});
  bk.n++;bk.r+=data[p];bk.g+=data[p+1];bk.b+=data[p+2];if(!best||bk.n>best.n)best=bk}
 var solid=edge.length-clear;
 if(clear>=edge.length*.6&&!best)return{mode:'clear'};
 var bg=best?[best.r/best.n,best.g/best.n,best.b/best.n]:[0,0,0];
 if(solid>0){var close=0;for(i=0;i<edge.length;i++){p=edge[i]*4;if(data[p+3]>=16&&dist(p,bg[0],bg[1],bg[2])<34)close++}
  if(clear+close<edge.length*.85)return{mode:'whole'}}
 // Grow the background in from the edge: near the background color, and smooth from pixel to pixel.
 var NEAR=30,STEP=6,mask=new Uint8Array(n),stack=[];
 function isBg(q){var a=q*4;return data[a+3]<16||dist(a,bg[0],bg[1],bg[2])<NEAR}
 for(i=0;i<edge.length;i++){p=edge[i];if(!mask[p]&&isBg(p)){mask[p]=1;stack.push(p)}}
 while(stack.length){p=stack.pop();var px=p%w,a0=p*4;
  var nb=[px>0?p-1:-1,px<w-1?p+1:-1,p-w,p+w];
  for(var k=0;k<4;k++){var q=nb[k];if(q<0||q>=n||mask[q])continue;var qa=q*4;
   if(data[qa+3]<16||(isBg(q)&&(data[a0+3]<16||Math.abs(data[qa]-data[a0])+Math.abs(data[qa+1]-data[a0+1])+Math.abs(data[qa+2]-data[a0+2])<STEP*3))){mask[q]=1;stack.push(q)}}}
 // Enclosed pockets of the very same color, big enough to be background showing through.
 var seen=new Uint8Array(n),pocket=[];
 for(p=0;p<n;p++){if(mask[p]||seen[p]||data[p*4+3]<16||dist(p*4,bg[0],bg[1],bg[2])>=5)continue;
  pocket.length=0;stack.push(p);seen[p]=1;
  while(stack.length){var c=stack.pop(),cx=c%w;pocket.push(c);
   var cn=[cx>0?c-1:-1,cx<w-1?c+1:-1,c-w,c+w];
   for(var m=0;m<4;m++){var d=cn[m];if(d<0||d>=n||seen[d]||mask[d])continue;
    if(data[d*4+3]>=16&&dist(d*4,bg[0],bg[1],bg[2])<5){seen[d]=1;stack.push(d)}}}
  if(pocket.length>=n*.004)for(m=0;m<pocket.length;m++)mask[pocket[m]]=1}
 // A character the same color as its background would be cut away with it: then keep it whole.
 var inner=0,gone=0;for(y=Math.round(h*.25);y<h*.75;y+=2)for(x=Math.round(w*.3);x<w*.7;x+=2){inner++;if(mask[y*w+x])gone++}
 if(gone>inner*.06)return{mode:'whole'};
 // The cut: background clear; along the border, partly clear by how close the color is, with the
 // background's tint taken back out so no colored fringe is left.
 var alpha=new Float32Array(n);
 for(p=0;p<n;p++){if(mask[p]){alpha[p]=0;continue}
  var a=data[p*4+3]/255,px2=p%w,touch=false;
  for(var oy=-1;oy<=1&&!touch;oy++)for(var ox=-1;ox<=1;ox++){var q2=p+oy*w+ox;
   if((ox||oy)&&q2>=0&&q2<n&&Math.abs((q2%w)-px2)<=1&&mask[q2]){touch=true;break}}
  if(touch)a*=Math.max(0,Math.min(1,(dist(p*4,bg[0],bg[1],bg[2])-10)/(NEAR*1.8)));
  alpha[p]=a}
 var soft=new Float32Array(n);
 for(p=0;p<n;p++){var sum=0,cnt=0,mixed=false,qx=p%w;
  for(oy=-1;oy<=1;oy++)for(ox=-1;ox<=1;ox++){var q3=p+oy*w+ox;
   if(q3<0||q3>=n||Math.abs((q3%w)-qx)>1)continue;sum+=alpha[q3];cnt++;if(mask[q3]!==mask[p])mixed=true}
  soft[p]=mixed?Math.min(alpha[p],sum/cnt)*.35+alpha[p]*.65:alpha[p]}
 var kept=0,top=h,bottom=0,left=w,right=0;
 for(p=0;p<n;p++){var s=soft[p],o=p*4;
  if(s<1&&s>0){for(var ch=0;ch<3;ch++)data[o+ch]=Math.max(0,Math.min(255,(data[o+ch]-(1-s)*bg[ch])/s))}
  data[o+3]=Math.round(s*255);
  if(s>.5){kept++;y=(p-(p%w))/w;x=p%w;if(y<top)top=y;if(y>bottom)bottom=y;if(x<left)left=x;if(x>right)right=x}}
 if(kept<n*.04)return{mode:'whole'};
 return{mode:'cut',box:{x:left/w,y:top/h,w:(right-left+1)/w,h:(bottom-top+1)/h},bg:'rgb('+bg.map(Math.round).join(',')+')'};
}
// The picture's layers: the character (cut out, already clear, or the whole picture in a round frame)
// on a canvas of its own, and where the character stands, for its shadow.
function layers(img,size){
 var c=document.createElement('canvas');c.width=c.height=size;var x=c.getContext('2d');x.drawImage(img,0,0,size,size);
 var data=x.getImageData(0,0,size,size),orig=new Uint8ClampedArray(data.data),res=cutout(data.data,size,size);
 if(res.mode==='cut'){x.putImageData(data,0,0)}
 else if(res.mode==='whole'){x.clearRect(0,0,size,size);x.save();x.beginPath();x.arc(size/2,size/2,size*.46,0,Math.PI*2);x.clip();
  x.drawImage(img,0,0,size,size);x.restore();x.lineWidth=size*.012;x.strokeStyle='rgba(255,255,255,.18)';
  x.beginPath();x.arc(size/2,size/2,size*.46,0,Math.PI*2);x.stroke();res.box={x:.04,y:.04,w:.92,h:.92}}
 if(!res.box){var d=x.getImageData(0,0,size,size).data,t=size,b=0,l=size,r=0;
  for(var p=0;p<size*size;p++)if(d[p*4+3]>128){var py=(p-p%size)/size,px=p%size;if(py<t)t=py;if(py>b)b=py;if(px<l)l=px;if(px>r)r=px}
  res.box=b>t?{x:l/size,y:t/size,w:(r-l+1)/size,h:(b-t+1)/size}:{x:0,y:0,w:1,h:1}}
 return{canvas:c,original:orig,mode:res.mode,box:res.box};
}
`
