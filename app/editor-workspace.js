import {el} from './ui.js';
import {revealSelected} from './filmstrip.js';

/** Move the existing controls, with their original handlers and host guards. */
export function documentMenu(groups) {
  return el('details', {class:'cv-document-menu'},
    el('summary', {'aria-label':'문서 메뉴'}, '문서', el('span', {'aria-hidden':'true'}, '⌄')),
    el('div', {class:'cv-document-options'}, ...groups.map(([label,...controls]) =>
      el('section', {}, el('h3', {text:label}), ...controls.filter(Boolean)))));
}

/** Only local view state lives here; drawing data and commands stay in editor.js. */
export function bindEditorWorkspace(shell) {
  const controller=new AbortController();
  const on=(node,type,fn,options={})=>node.addEventListener(type,fn,{...options,signal:controller.signal});
  const pageToggle=shell.querySelector('.cv-pages-toggle'),propToggle=shell.querySelector('.cv-properties-toggle');
  const pages=shell.querySelector('.cv-strip'),properties=shell.querySelector('.cv-properties');
  const compact=window.matchMedia('(max-width:899px)');
  const setDrawer=(kind,open)=>{
    shell.classList.toggle(`${kind}-open`,open);
    (kind==='pages'?pageToggle:propToggle).setAttribute('aria-expanded',String(open));
  };
  // 넓은 화면에서 열린 칸은 장 목록을 덮는다: 가려진 목록으로는 Tab 이 들어가지 않게 한다(파일을 가져오는 동안에는 칸이 숨는다).
  // 목록 자체의 inert 는 AI 작업의 잠금이 쓰므로 그 안의 것들에 붙인다. 목록을 다시 그려도 이어진다.
  const sync=()=>{const covered=!compact.matches&&!shell.classList.contains('folded')&&!shell.classList.contains('inline-importing');for(const part of pages.children)part.inert=covered;};
  const watcher=new MutationObserver(sync);watcher.observe(shell,{attributes:true,attributeFilter:['class']});watcher.observe(pages,{childList:true});
  const closeTools=(focus=false)=>{
    if(focus&&shell.querySelector('.fe-tabbody')?.contains(document.activeElement))shell.querySelector('.fe-tool-group.on')?.focus({preventScroll:true});
    shell.classList.add('folded');sync();
    shell.querySelector('.fe-tool-group.on')?.setAttribute('aria-expanded','false');
  };
  const openTools=()=>{shell.classList.remove('folded');sync();shell.querySelector('.fe-tool-group.on')?.setAttribute('aria-expanded','true');if(compact.matches){setDrawer('pages',false);setDrawer('properties',false);}};
  on(pageToggle,'click',()=>{const open=!shell.classList.contains('pages-open');closeTools();setDrawer('properties',false);setDrawer('pages',open);if(open){if(pages.classList.contains('cv-tray-collapsed'))pages.querySelector('.cv-tray-toggle')?.click();revealSelected(pages);pages.querySelector('.cv-slide.on')?.focus({preventScroll:true});}});
  on(propToggle,'click',()=>{const open=!shell.classList.contains('properties-open');closeTools();setDrawer('pages',false);setDrawer('properties',open);if(open)properties.querySelector('.cv-properties-close')?.focus({preventScroll:true});});
  on(properties.querySelector('.cv-properties-close'),'click',()=>{setDrawer('properties',false);propToggle.focus({preventScroll:true});});
  on(pages,'click',event=>{if(compact.matches&&event.target.closest('.cv-slide:not(.add)'))setDrawer('pages',false);});
  on(shell.querySelector('.cv-canvas'),'pointerdown',()=>{setDrawer('pages',false);setDrawer('properties',false);});
  const menus=()=>[...shell.querySelectorAll('.cv-document-menu[open]')];
  on(document,'pointerdown',event=>{for(const menu of menus())if(!menu.contains(event.target))menu.open=false;});
  on(shell,'click',event=>{
    // Let a shape picker stay open for comparison; commands open their own UI.
    const menu=event.target.closest('.cv-document-menu');
    if(menu&&event.target.closest('button')&&!event.target.closest('.cv-shapes'))menu.open=false;
  });
  // 칸을 열어 둔 채 꾸미므로, 조각을 고른 채 누른 Esc 는 고르기만 푼다(칸은 한 번 더 누르면 닫힌다).
  let releasing=false;
  on(shell,'keydown',event=>{
    if(event.key==='Escape')releasing=!compact.matches&&!!event.target.closest?.('.fe-stage')&&[...shell.querySelectorAll('.fe-stage :is(.fe-sel,.fe-groupbox,.fe-link-end)')].some(node=>!node.hidden);
  },{capture:true});
  on(shell,'keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented)return;
    const menu=menus()[0];
    if(menu){menu.open=false;menu.querySelector('summary').focus();event.preventDefault();return;}
    if(releasing)return;
    if(!shell.classList.contains('folded')){closeTools(true);event.preventDefault();return;}
    for(const kind of ['pages','properties'])if(shell.classList.contains(`${kind}-open`)){
      setDrawer(kind,false);(kind==='pages'?pageToggle:propToggle).focus();event.preventDefault();return;
    }
  });
  on(compact,'change',()=>{
    // Do not leave focus in a drawer that becomes hidden after resizing.
    if(compact.matches){if(pages.contains(document.activeElement))pageToggle.focus();if(properties.contains(document.activeElement))propToggle.focus();}
    setDrawer('pages',false);setDrawer('properties',false);sync();
  });
  const showCanvas=()=>{closeTools();setDrawer('pages',false);setDrawer('properties',false);};
  // 미리 보기처럼 장을 봐야 하는 때: 좁은 화면이거나 칸이 장을 가릴 때만 닫는다.
  // box 를 주면(막 넣은 조각) 그 조각의 손잡이가 가려질 때만 닫는다.
  const canvas=shell.querySelector('.cv-canvas');
  const uncover=(box=canvas.querySelector('.fe-stage').getBoundingClientRect(),edge=0)=>{
    if(!box)return;
    if(compact.matches){closeTools();return;}
    const a=shell.querySelector('.fe-tabbody')?.getBoundingClientRect(),c=canvas.getBoundingClientRect();
    // 확대한 장은 캔버스 밖으로 잘려 있으므로 보이는 부분만 견준다.
    if(a?.width&&c.width&&a.right>Math.max(box.left-edge,c.left)+1&&a.bottom>Math.max(box.top-edge,c.top)&&a.top<Math.min(box.bottom+edge,c.bottom))closeTools();
  };
  /** 열린 도구 칸에 가려지지 않은 캔버스의 네모. */
  const clearCanvas=()=>{
    const {left,top,right,bottom}=canvas.getBoundingClientRect(),a=shell.classList.contains('folded')?null:shell.querySelector('.fe-tabbody')?.getBoundingClientRect();
    if(!a?.width)return {left,top,right,bottom};
    return compact.matches?{left,right,bottom,top:Math.min(bottom,Math.max(top,a.bottom))}:{top,right,bottom,left:Math.min(right,Math.max(left,a.right))};
  };
  // 넓은 화면에서는 도구 칸과 장 목록이 한 열을 쓴다: 장 목록을 보여야 할 때 칸을 닫는다.
  const showPages=()=>{if(!compact.matches)closeTools();};
  return {openTools,showCanvas,showPages,uncover,clearCanvas,closeTools:()=>closeTools(true),inserted:()=>{if(compact.matches)closeTools();},destroy:()=>{controller.abort();watcher.disconnect();}};
}
