// A narrow patch vocabulary shared by the host and the native editor.
export const STYLE_KEYS=['x','y','w','h','size','color','align','bold','rot','op','font'];
export function stylePatch(raw,item,aspect=16/9,fonts=[]){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!item||item.lock||!['text','shape','image','emoji','art'].includes(item.t))return null;
 if(Object.keys(raw).some(k=>!STYLE_KEYS.includes(k)))return null;
 const out={},limits={x:[0,100],y:[0,100],w:[item.t==='text'?10:item.t==='image'?5:2,100],h:[item.t==='image'?5:.6,100],size:[1.8,18],rot:[-180,180],op:[10,100]};
 for(const [k,v] of Object.entries(raw)){
  if(k==='h'&&item.t==='text'||['size','align','bold','font'].includes(k)&&item.t!=='text'||k==='color'&&!['text','shape'].includes(item.t))return null;
  if(limits[k]){if(!Number.isFinite(v)||v<limits[k][0]||v>limits[k][1])return null;out[k]=Math.round(v*100)/100;}
  else if(k==='color'){if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))return null;out[k]=v;}
  else if(k==='align'){if(!['l','c','r'].includes(v))return null;out[k]=v;}
  else if(k==='bold'){if(typeof v!=='boolean')return null;out[k]=v;}
  else if(k==='font'){if(!fonts.some(f=>f[0]===v))return null;out[k]=v;}
 }
 const next={...item,...out};
 // 틀에는 장 밖으로 조금 나가게 놓은 조각이 있다. 지금보다 더 나가지만 않으면 받는다(색만 바꾸는 지시까지 버리지 않게).
 const past=(at,size)=>Math.min(at(next)-size(next)/2,0)<Math.min(at(item)-size(item)/2,0)-.01||Math.max(at(next)+size(next)/2,100)>Math.max(at(item)+size(item)/2,100)+.01;
 if(past(o=>o.x,o=>o.w)||Number.isFinite(next.h)&&past(o=>o.y,o=>o.h))return null;
 return Object.keys(out).length?out:null;
}
