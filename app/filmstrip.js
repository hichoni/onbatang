// Native horizontal scrolling stays separate from slide sorting. A thumbnail
// can be dragged with a mouse; its grip also supports touch/pointer sorting.
/** 장 목록은 넓은 화면에서는 아래의 가로 띠, 좁은 화면(899px 이하)에서는 옆에서 나오는 세로 서랍이다. */
export const stripVertical=()=>!!globalThis.matchMedia?.('(max-width:899px)').matches;
/** 목록을 넘겨 둔 자리: 지금 방향의 것을 읽고 적는다. */
export const stripScroll=list=>list?(stripVertical()?list.scrollTop:list.scrollLeft):0;
export const setStripScroll=(list,to)=>{if(stripVertical())list.scrollTop=to;else list.scrollLeft=to;};
/** 장이 목록 밖에 있으면 보일 만큼만 목록을 넘긴다(쪽은 움직이지 않는다). */
export function revealTile(list,tile){
  if(!list?.clientHeight||!tile)return;
  const box=list.getBoundingClientRect(),r=tile.getBoundingClientRect(),[from,to]=stripVertical()?['top','bottom']:['left','right'];
  const by=r[from]<box[from]+8?r[from]-box[from]-8:r[to]>box[to]-8?r[to]-box[to]+8:0;
  if(by)setStripScroll(list,stripScroll(list)+by);
}
export function bindFilmstrip(list,{reorder,busy=()=>false}={}){
  const point=event=>stripVertical()?event.clientY:event.clientX;
  let job=null,frame=0;
  const controller=new AbortController(),on=(node,type,fn,options={})=>node.addEventListener(type,fn,{...options,signal:controller.signal});
  const tiles=()=>[...list.querySelectorAll('.cv-slide:not(.add)')];
  const clearMark=()=>list.querySelectorAll('.drop-before,.drop-after').forEach(node=>node.classList.remove('drop-before','drop-after'));
  function mark(x){
    if(!job)return;job.x=x;clearMark();
    const nodes=tiles(),[edge,length]=stripVertical()?['top','height']:['left','width'];let slot=nodes.length;
    for(let i=0;i<nodes.length;i++){const box=nodes[i].getBoundingClientRect();if(x<box[edge]+box[length]/2){slot=i;break;}}
    job.to=Math.max(0,Math.min(nodes.length-1,slot-(slot>job.from?1:0)));
    if(slot<nodes.length)nodes[slot].classList.add('drop-before');else nodes.at(-1)?.classList.add('drop-after');
  }
  function autoScroll(){
    if(!job||!list.isConnected){stop();return;}
    const box=list.getBoundingClientRect(),[edge,end]=stripVertical()?['top','bottom']:['left','right'],delta=job.x<box[edge]+38?-12:job.x>box[end]-38?12:0;
    if(delta){setStripScroll(list,stripScroll(list)+delta);mark(job.x);}frame=requestAnimationFrame(autoScroll);
  }
  function start(node,x){if(busy())return false;stop();job={from:tiles().indexOf(node),to:tiles().indexOf(node),x,node};node.classList.add('sorting');list.classList.add('is-sorting');frame=requestAnimationFrame(autoScroll);return true;}
  function stop(){cancelAnimationFrame(frame);clearMark();job?.node.classList.remove('sorting');job=null;list.classList.remove('is-sorting');}
  function finish(){const value=job;stop();if(value&&value.from!==value.to)reorder(value.from,value.to);}
  for(const node of tiles()){
    node.draggable=true;
    on(node,'dragstart',event=>{if(!start(node,point(event))){event.preventDefault();return;}event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain','onbatang-slide');});
    on(node,'dragend',stop);
    on(node,'keydown',async event=>{
      if(!event.altKey||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();event.stopPropagation();
      const from=tiles().indexOf(node),to=from+(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1),rail=list.closest('.cv-strip');
      if(busy()||to<0||to>=tiles().length)return;
      await reorder(from,to);
      // Rebuilding thumbnails must not strand the keyboard on document.body.
      if(rail?.isConnected&&(document.activeElement===document.body||document.activeElement===node))rail.querySelectorAll('.cv-slide:not(.add)')[to]?.focus({preventScroll:true});
    });
    const grip=document.createElement('span');grip.className='cv-slide-grip';grip.textContent='⠿';grip.title='끌어서 순서 변경 · Alt+방향키';grip.setAttribute('aria-hidden','true');node.append(grip);
    on(grip,'click',event=>{event.preventDefault();event.stopPropagation();});
    on(grip,'pointerdown',event=>{
      if(event.button>0||!start(node,point(event)))return;
      event.preventDefault();event.stopPropagation();grip.setPointerCapture(event.pointerId);
      // Browsers may enlarge a touch hit onto this grip. A tap still selects
      // its slide; only an intentional movement sorts it.
      let moved=false;
      const move=e=>{if(e.pointerId!==event.pointerId)return;if(Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)>=6)moved=true;if(moved)mark(point(e));};
      const end=e=>{if(e.pointerId!==event.pointerId)return;cleanup();if(e.type==='pointercancel')stop();else if(moved)finish();else{stop();node.click();}};
      const cleanup=()=>{grip.removeEventListener('pointermove',move);grip.removeEventListener('pointerup',end);grip.removeEventListener('pointercancel',end);};
      on(grip,'pointermove',move);on(grip,'pointerup',end);on(grip,'pointercancel',end);
    });
  }
  on(list,'dragover',event=>{if(!job)return;event.preventDefault();event.dataTransfer.dropEffect='move';mark(point(event));});
  on(list,'drop',event=>{if(!job)return;event.preventDefault();mark(point(event));finish();});
  on(list,'keydown',event=>{if(event.key==='Escape')stop();});
  on(list,'wheel',event=>{
    if(stripVertical()||event.ctrlKey||list.scrollWidth<=list.clientWidth)return;
    const by=(Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY)*(event.deltaMode===1?16:event.deltaMode===2?list.clientWidth:1);
    const old=list.scrollLeft;list.scrollLeft+=by;if(list.scrollLeft!==old)event.preventDefault();
  },{passive:false});
  on(list,'pointerdown',event=>{
    if(event.button>0||event.target.closest('.cv-slide'))return;
    if(stripVertical()||event.pointerType!=='mouse')return; // 손가락으로는 목록을 그대로 민다.
    if(event.clientY>=list.getBoundingClientRect().top+list.clientTop+list.clientHeight)return; // 스크롤 막대를 누른 것
    const x=event.clientX,left=list.scrollLeft;list.setPointerCapture(event.pointerId);
    const move=e=>{if(e.pointerId===event.pointerId)list.scrollLeft=left+x-e.clientX;};
    const end=()=>{list.removeEventListener('pointermove',move);list.removeEventListener('pointerup',end);list.removeEventListener('pointercancel',end);};
    on(list,'pointermove',move);on(list,'pointerup',end);on(list,'pointercancel',end);
  });
  return {stop,destroy(){stop();controller.abort();}};
}

/** 고른 장이 목록에서 안 보이면 그 장까지 목록만 넘긴다(쪽은 움직이지 않는다). 접어 두거나 서랍을 닫아 둔 사이에
 * 이전 · 다음으로 넘긴 뒤 다시 펼칠 때 쓴다: 숨겨 둔 목록은 크기가 없어 그동안의 넘김 계산이 소용없다. */
export function revealSelected(strip){
  const list=strip?.querySelector('.cv-slide-list');
  revealTile(list,list?.querySelector('.cv-slide.on'));
}

const STRIP_FOLDED=36,STRIP_MIN=68,STRIP_MAX=200;
/** 아래의 장 목록: 접기 · 높이 조절 · 이전과 다음. 고른 높이는 이 기기에만 적고 그림에는 남기지 않는다.
 * 좁은 화면에서는 같은 목록이 옆 서랍으로 나온다(높이는 쓰지 않는다). */
export function bindPageStrip(strip,{key,navigation=()=>({}),step=()=>{}}={}){
  const shell=strip.closest('.cv-page-workspace'),controller=new AbortController();
  const on=(node,type,fn,options={})=>node.addEventListener(type,fn,{...options,signal:controller.signal});
  // 창이 낮을수록 장에 자리를 더 준다. 직접 고른 높이가 있으면 그것을 쓴다.
  const low=window.matchMedia('(max-height:560px)'),laptop=window.matchMedia('(max-height:820px)'),usual=()=>low.matches?STRIP_MIN:laptop.matches?80:92;
  const clamp=value=>Math.round(Math.max(STRIP_MIN,Math.min(STRIP_MAX,value)));
  let chosen=0,height=usual(),collapsed=false,drag=null;
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved){if(Number(saved.height))chosen=height=clamp(Number(saved.height));collapsed=!!saved.collapsed;}}catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify({...(chosen?{height:chosen}:{}),collapsed}));}catch{}};
  for(const query of [low,laptop])on(query,'change',()=>{if(!chosen){height=usual();refresh();}});
  const closeMenu=()=>{const menu=strip.querySelector('.cv-tray-menu');if(menu)menu.open=false;};
  function refresh(){
    const wasCollapsed=strip.classList.contains('cv-tray-collapsed');
    shell.style.setProperty('--cv-strip-height',`${collapsed?STRIP_FOLDED:height}px`);
    shell.classList.toggle('pages-collapsed',collapsed);
    strip.classList.toggle('cv-tray-collapsed',collapsed);
    const body=strip.querySelector('.cv-tray-body'),toggle=strip.querySelector('.cv-tray-toggle');
    if(collapsed&&body?.contains(document.activeElement))toggle?.focus({preventScroll:true});
    if(body)body.hidden=collapsed;
    if(toggle){toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',`장 목록 ${collapsed?'펼치기':'접기'}`);toggle.querySelector('span').textContent='장 목록';}
    const grip=strip.querySelector('.cv-tray-grip');
    if(grip){grip.setAttribute('aria-valuenow',String(collapsed?STRIP_FOLDED:height));grip.setAttribute('aria-valuetext',collapsed?'접힘':`목록 높이 ${height}px`);}
    const size=strip.querySelector('[data-tray-size]');if(size)size.value=String(height);
    const state=navigation();
    for(const button of shell.querySelectorAll('[data-tray-step]'))button.disabled=Number(button.dataset.trayStep)<0?!state.previous:!state.next;
    const count=strip.querySelector('.cv-slide-count');
    const label=shell.querySelector('.cv-canvas-label');if(label&&count)label.textContent=`${count.textContent} · ${shell.classList.contains('cv-html-mode')?'HTML 원본':'편집 캔버스'}`;
    if(wasCollapsed&&!collapsed)revealSelected(strip);
  }
  // 가로 띠의 높이가 바뀌면 장 그림의 너비가 모두 바뀌고, 도우미 칸을 열면 띠가 짧아진다: 보던 장이 밀려나지 않게 다시 보인다.
  let seen='';
  const watcher=typeof ResizeObserver==='function'?new ResizeObserver(()=>{
    const now=`${strip.clientWidth}x${strip.clientHeight}`,changed=seen&&seen!==now;seen=now;
    if(changed&&!collapsed&&!stripVertical())revealSelected(strip);
  }):null;
  watcher?.observe(strip);controller.signal.addEventListener('abort',()=>watcher?.disconnect(),{once:true});
  const fold=value=>{collapsed=value;closeMenu();refresh();save();};
  on(strip,'click',event=>{
    if(event.target.closest('.cv-tray-toggle'))fold(!collapsed);
    if(event.target.closest('[data-tray-reset]')){chosen=0;height=usual();collapsed=false;refresh();save();}
    if(event.target.closest('.cv-slide-tool,.cv-activity-add,.cv-activity-edit'))closeMenu();
  });
  // 장 넘기기 단추는 목록과 캔버스 머리에 있다.
  on(shell,'click',event=>{const button=event.target.closest('[data-tray-step]');if(button&&!button.disabled)step(Number(button.dataset.trayStep));});
  on(strip,'input',event=>{if(event.target.matches('[data-tray-size]')){chosen=height=clamp(Number(event.target.value));collapsed=false;refresh();save();}});
  on(strip,'keydown',event=>{
    if(event.key==='Escape'&&strip.querySelector('.cv-tray-menu[open]')){event.preventDefault();closeMenu();strip.querySelector('.cv-tray-menu>summary').focus();return;}
    if(!event.target.closest('.cv-tray-grip')||!['ArrowUp','ArrowDown','Home','End','Enter',' '].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    if(['Enter',' '].includes(event.key))collapsed=!collapsed;
    else if(event.key==='Home')collapsed=true;
    else if(collapsed&&event.key!=='End'){if(event.key==='ArrowUp')collapsed=false;}      // 접힌 목록은 전에 쓰던 높이로 펴진다
    else if(event.key==='ArrowDown'&&height<=STRIP_MIN)collapsed=true;
    else{chosen=height=event.key==='End'?STRIP_MAX:clamp(height+(event.key==='ArrowUp'?16:-16));collapsed=false;}
    refresh();save();
  });
  on(strip,'pointerdown',event=>{
    if(event.button>0||!event.target.closest('.cv-tray-grip'))return;
    event.preventDefault();closeMenu();drag={id:event.pointerId,y:event.clientY,from:collapsed?STRIP_FOLDED:height,height,collapsed,chosen};strip.setPointerCapture(event.pointerId);
  });
  on(strip,'pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    const wanted=drag.from+drag.y-event.clientY;
    if(Math.abs(drag.y-event.clientY)<4&&!drag.moved)return;
    drag.moved=true;collapsed=wanted<52;
    if(collapsed){height=drag.height;chosen=drag.chosen;}else chosen=height=clamp(wanted);     // 끌어서 접어도 전에 쓰던 높이로 다시 펴진다
    refresh();
  });
  const finish=cancel=>{if(!drag)return;const before=drag;drag=null;if(cancel){height=before.height;collapsed=before.collapsed;chosen=before.chosen;}refresh();save();try{strip.releasePointerCapture(before.id);}catch{}};
  on(strip,'pointerup',()=>finish(false));on(strip,'pointercancel',()=>finish(true));on(strip,'lostpointercapture',()=>finish(true));on(window,'blur',()=>finish(true));
  on(document,'pointerdown',event=>{if(!strip.contains(event.target))closeMenu();},{capture:true});
  return {refresh,destroy(){finish(true);controller.abort();}};
}
