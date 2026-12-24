import {reducedMotion} from './motion-preference.js';
import {newId} from './document.js';

// A finite process on native pieces. The sixteen marks inside the editable
// dots shape are the water throughout: no bitmap, canvas or extra slide items.
export const WATER_PHASE = 'waterphase';
export const WATER_TIME = 9400;

export function waterParts(items = []) {
  const pick = shape => items.filter(it => it.t === 'shape' && it.shape === shape && !it.hollow);
  const pools = pick('blob'), gases = pick('dots'), drops = pick('drop');
  if (pools.length !== 1 || gases.length !== 1 || !drops.length || drops.length > 4) return null;
  const cloud = pick('cloud');
  const participants = [...pools, ...gases, ...drops, ...(cloud.length === 1 ? cloud : [])];
  if (participants.some(it => it.aw || it.ex || it.em || it.effect)) return null;
  return {pool:pools[0], gas:gases[0], drops, cloud:cloud.length === 1 ? cloud[0] : null, participants};
}

const smooth = (t, start, end) => {
  const u = Math.min(1, Math.max(0, (t-start)/(end-start)));
  return u*u*(3-2*u);
};
const mix = (a,b,t) => a+(b-a)*t;
const WATER_STEPS = 48;

// A curved lift out of the surface, a spread in the air, then convergence.
// Distances are relative to the authored anchors, including on portrait slides.
function particlePose(t, i, pool, gas, drop) {
  const seed = (i*7%17)/16, side = (i*11%17)/8-1;
  const rise = smooth(t, .04+seed*.16, .42+seed*.09);
  const gather = smooth(t, .53+seed*.10, .83+seed*.08);
  const drift = Math.sin(t*6+i*2.4);
  const startX = pool.x + side*pool.w*.35, startY = pool.y-pool.h*.12;
  const airX = gas.x + side*gas.w*.59;
  const airY = gas.y + ((i*5%17)/16-.5)*gas.h*1.15;
  const spread = rise*(1-gather);
  return {
    x:mix(mix(startX,airX,rise),drop.x,gather)+drift*spread*gas.w*.08,
    y:mix(mix(startY,airY,rise),drop.y-drop.h*.22,gather)
      - Math.sin(rise*Math.PI)*Math.min(19,Math.abs(gas.x-pool.x)*.44+pool.h*.4)
      - Math.sin(gather*Math.PI)*Math.min(12,Math.abs(gas.x-drop.x)*.24+drop.h*.4),
    opacity:smooth(t,.01+seed*.15,.09+seed*.15)*(1-smooth(t,.81+seed*.08,.86+seed*.08)),
    scale:.54+.48*spread
  };
}

// Slide percentages. Use the player's keyframes, including the return to the
// static gas symbol, so a caption can be checked once at composition time.
export function waterPathBounds({pool, gas, drops}, aspect) {
  const angle=(gas.rot || 0)*Math.PI/180;
  const cos=Math.abs(Math.cos(angle)), sin=Math.abs(Math.sin(angle));
  const w=cos*gas.w+sin*gas.h/aspect, h=sin*gas.w*aspect+cos*gas.h;
  const padX=w*.08+1/aspect, padY=h*.08+1;
  const boxes=[];
  for(let i=0;i<16;i++){
    const drop=drops[i%drops.length];
    let prev=particlePose(0,i,pool,gas,drop);
    for(let step=1;step<=WATER_STEPS;step++){
      const pose=particlePose(step/WATER_STEPS,i,pool,gas,drop);
      if(prev.opacity>0 || pose.opacity>0)boxes.push({
        left:Math.min(prev.x,pose.x)-padX, right:Math.max(prev.x,pose.x)+padX,
        top:Math.min(prev.y,pose.y)-padY, bottom:Math.max(prev.y,pose.y)+padY
      });
      prev=pose;
    }
  }
  // During the last fade the particles travel back from each drop to their
  // dots in the editable gas symbol. Include rotated or mirrored symbols.
  for(const drop of drops)boxes.push({
    left:Math.min(gas.x-w/2,drop.x-padX)-1/aspect, right:Math.max(gas.x+w/2,drop.x+padX)+1/aspect,
    top:Math.min(gas.y-h/2,drop.y-drop.h*.22-padY)-1, bottom:Math.max(gas.y+h/2,drop.y-drop.h*.22+padY)+1
  });
  return boxes;
}

export function playWaterPhase(card, nodes, items, parts, delay) {
  const nodeOf = it => nodes[items.indexOf(it)];
  const gasNode = nodeOf(parts.gas), svg = gasNode?.querySelector('svg');
  const circles = [...(svg?.querySelectorAll('circle') || [])];
  if (!circles.length || !svg.animate) return null;
  // The rendered percentages include the current camera crop. They stay valid
  // as the card resizes; no per-frame layout reads or physical-pixel buffers.
  const box = it => {
    const {style} = nodeOf(it);
    return {x:parseFloat(style.left),y:parseFloat(style.top),w:parseFloat(style.width),h:parseFloat(style.height)};
  };
  if (parts.participants.some(it => !nodeOf(it))) return null;
  const pool = box(parts.pool), gas = box(parts.gas), drops = parts.drops.map(box);
  if (!(gas.w>0 && gas.h>0)) return null;
  const ratio = card.offsetWidth / card.offsetHeight;
  if (!Number.isFinite(ratio) || ratio <= 0) return null;
  const angle = -(parts.gas.rot || 0)*Math.PI/180, cos = Math.cos(angle), sin = Math.sin(angle);
  const flipX = parts.gas.fx ? -1 : 1, flipY = parts.gas.fy ? -1 : 1;
  const animations = [];
  const timing = {duration:WATER_TIME,delay,fill:'both',easing:'linear'};
  const add = (target, frames) => {
    if (!target) return;
    const anim = target.animate(frames,timing);
    animations.push(anim);
  };
  const oldOverflow = svg.style.overflow;
  svg.style.overflow = 'visible';
  // Shade only the fill of a native water shape. Its outline and the small
  // existing specular stroke on a drop still belong to the editable piece.
  const inks=[];
  for(const it of [parts.pool,...parts.drops]){
    const art=nodeOf(it).querySelector('svg');
    const face=art?.querySelector('path');
    if(!face || !/^#[0-9a-f]{6}$/i.test(it.color))continue;
    const ns='http://www.w3.org/2000/svg', gradient=card.ownerDocument.createElementNS(ns,'linearGradient');
    gradient.id=newId('water');
    gradient.setAttribute('x2','25%');gradient.setAttribute('y2','100%');
    for(const [offset,light] of [[0,.65],[.32,.21],[.62,0],[1,-.32]]){
      const stop=card.ownerDocument.createElementNS(ns,'stop');
      const rgb=it.color.slice(1).match(/../g).map(v=>Math.round(mix(parseInt(v,16),light<0?0:255,Math.abs(light))));
      stop.setAttribute('offset',String(offset));stop.setAttribute('stop-color','rgb('+rgb.join(',')+')');gradient.append(stop);
    }
    const old=face.style.fill;
    art.prepend(gradient);face.style.fill='url(#'+gradient.id+')';
    inks.push(()=>{face.style.fill=old;gradient.remove();});
  }
  const extent = svg.viewBox.baseVal;
  for (const [i,circle] of circles.entries()) {
    const cx = circle.cx.baseVal.value, cy = circle.cy.baseVal.value;
    const frames = Array.from({length:WATER_STEPS+1},(_,step) => {
      const t=step/WATER_STEPS, pose=particlePose(t,i,pool,gas,drops[i%drops.length]);
      const dx=pose.x-gas.x, dy=(pose.y-gas.y)/ratio;
      const x=extent.width*(.5 + flipX*(dx*cos-dy*sin)/gas.w)-cx;
      const y=extent.height*(.5 + flipY*(dx*sin+dy*cos)*ratio/gas.h)-cy;
      // Regain the static molecular key only after the drops have formed.
      const key=smooth(t,.94,1);
      return {offset:t,transformOrigin:cx+'px '+cy+'px',transformBox:'view-box',
        transform:'translate('+mix(x,0,key)+'px,'+mix(y,0,key)+'px) scale('+mix(pose.scale,1,key)+')',
        fill:t<.32 ? parts.pool.color : t<.65 ? parts.gas.color : t<.94 ? parts.drops[i%drops.length].color : parts.gas.color,
        opacity:Math.max(key,pose.opacity)};
    });
    add(circle,frames);
  }
  function shapeTrack(it, steps, origin) {
    // Keep the native element's centering, rotation and editable geometry.
    add(nodeOf(it)?.querySelector('svg'),steps.map(([offset,scale,opacity])=>({
      offset,transform:'scale('+scale+')',transformOrigin:origin,opacity,easing:'ease-in-out'
    })));
  }
  shapeTrack(parts.pool,[[0,'1,1',1],[.14,'1.03,1',1],[.53,'.63,.65',1],[1,'.63,.65',1]],'50% 80%');
  if (parts.cloud) shapeTrack(parts.cloud,[[0,'.92',.12],[.50,'.92',.12],[.80,'1',1],[1,'1',1]],'50% 65%');
  parts.drops.forEach((it,i)=>{
    const lag=.03*i;
    shapeTrack(it,[[0,'.08',0],[.57+lag,'.08',0],[.73+lag,'.41',.85],[.89+lag,'1',1],[1,'1',1]],'50% 20%');
  });
  // Existing arrows can carry the handoff without competing with the moving
  // water. Only use an arrow on the segment between the two named states.
  for (const it of items) {
    if (it.t!=='shape' || it.shape!=='arrow' || it.aw || it.em || it.ex || it.effect) continue;
    const nearMiddle=(a,b)=>Math.hypot((it.x-(a.x+b.x)/2)*ratio,it.y-(a.y+b.y)/2)
      < Math.hypot((a.x-b.x)*ratio,a.y-b.y)*.24;
    const heating=nearMiddle(parts.pool,parts.gas);
    if (!heating && !parts.drops.some(drop=>nearMiddle(parts.gas,drop))) continue;
    const active=heating ? .25 : .70;
    add(nodeOf(it)?.querySelector('svg'),[
      {offset:0,opacity:.18},{offset:active-.14,opacity:.18},{offset:active,opacity:.86},
      {offset:active+.16,opacity:.35},{offset:1,opacity:.5}
    ]);
  }
  const doc=card.ownerDocument, media=doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');
  let disposed=false;
  const syncVisibility=()=>animations.forEach(a=>{
    if (doc.hidden && a.playState==='running') a.pause();
    else if (!doc.hidden && a.playState==='paused') a.play();
  });
  function stop(freeze){
      doc.removeEventListener('visibilitychange',syncVisibility);
      media?.removeEventListener('change',motionChanged);
      if (freeze) {for(const a of animations)if(a.playState==='running')a.pause();}
      else {disposed=true; for(const a of animations)a.cancel(); svg.style.overflow=oldOverflow;for(const restore of inks.splice(0))restore();}
  }
  function motionChanged(){if(reducedMotion(card))stop(false);}
  doc.addEventListener('visibilitychange',syncVisibility);
  media?.addEventListener('change',motionChanged);
  syncVisibility();
  return {finish(){if(!disposed)for(const a of animations)a.finish();},stop};
}
