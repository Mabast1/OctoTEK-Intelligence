// A colleague's picture as layers for its call tile: the character on a canvas of its own. The app sends
// the character already cut out (it is then clear around the edge and used as it is); a picture sent
// whole is cut here, once, as the tile loads (see src/shared/octotek/avatar-cutout.ts).
import { cutAvatarBackground } from '../../../src/shared/octotek/avatar-cutout'

// The bundler may wrap inner functions in __name() to keep their names; the page has no such helper.
export const CUTOUT_SCRIPT = `
var __name=function(f){return f};
var cutout=(${cutAvatarBackground.toString()});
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
