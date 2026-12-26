// 표와 A4 문서 한 바퀴(브라우저): 표 넣기 → 칸 쓰기(Tab, 세 줄이면 줄이 자란다) → 칸 꾸미기 → 줄 넣기 → 합치기 → 엑셀 표 붙여넣기 → 되돌리기 → 다시 열어도 그대로.
// 학교 문서: 첫 화면에서 틀을 열면 A4 이고, 글자 크기는 pt 로 보이고, 인쇄는 여백 없이가 기본이다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {openTool} from './open-tool.mjs';

const root=resolve(fileURLToPath(new URL('../../',import.meta.url)));
const options={skip:!process.env.MINICAN_PLAYWRIGHT_PATH,timeout:150000};
const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
async function start(t,viewport={width:1366,height:860}){
 const server=createServer(async(req,res)=>{
  try{let path=new URL(req.url,'http://localhost').pathname;if(path.endsWith('/'))path+='index.html';const file=resolve(root,'.'+decodeURIComponent(path));if(!file.startsWith(root+sep))throw Error();
   res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.writeHead(404);res.end();}
 });
 await new Promise(done=>server.listen(0,'127.0.0.1',done));t.after(()=>new Promise(done=>server.close(done)));
 const {chromium}=await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href),browser=await chromium.launch({channel:process.env.MINICAN_BROWSER||'msedge',headless:true});t.after(()=>browser.close());
 const origin=`http://127.0.0.1:${server.address().port}`,context=await browser.newContext({viewport}),errors=[];
 await context.addInitScript(()=>{try{for(const k of ['editor','home','news-0.45'])localStorage.setItem('onbatang-tour-seen-v1:'+k,'1');}catch{}});
 await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
 const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/app/');
 return{page,errors};
}
const table=page=>page.locator('.cv-canvas .fi-table').last();
const grid=page=>table(page).evaluate(n=>[...n.querySelectorAll('tr')].map(r=>[...r.children].map(c=>c.innerText.trim())));
const cell=(page,r,c)=>table(page).locator(`[data-r="${r}"][data-c="${c}"]`);
const middle=async(page,r,c)=>{const b=await cell(page,r,c).boundingBox();return[b.x+b.width/2,b.y+b.height/2];};
const height=page=>table(page).evaluate(n=>n.firstElementChild.getBoundingClientRect().height);
const paste=(page,text)=>page.evaluate(text=>{const d=new DataTransfer();d.setData('text/plain',text);document.activeElement.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}));},text);

test('table: insert, write, grow, style, insert a row, merge, paste from a sheet, undo, reopen',options,async t=>{
 const {page,errors}=await start(t);
 await page.locator('.cv-hero .cv-new-btn').click();
 await openTool(page,'element');
 await page.getByLabel('꾸미기 종류').selectOption('표');
 await page.locator('[data-add-table="4x3"]').click();
 assert.deepEqual((await grid(page)).map(r=>r.length),[3,3,3,3]);
 // 넣자마자 첫 칸에 쓴다. Tab 은 다음 칸
 await page.keyboard.type('요일');await page.keyboard.press('Tab');await page.keyboard.type('과목');
 assert.deepEqual((await grid(page))[0].slice(0,2),['요일','과목']);
 // 글이 늘면 그 줄이 자라고, 지우면 돌아온다
 const before=await height(page);
 await page.keyboard.press('Tab');await page.keyboard.type('하나\n둘\n셋\n넷');
 const grown=await height(page);assert.ok(grown>before+10,`${before} -> ${grown}`);
 for(let i=0;i<6;i++)await page.keyboard.press('Backspace');
 assert.ok(Math.abs(await height(page)-before)<1);
 // 굵게를 눌러도 쓰던 칸으로 돌아와 이어 쓴다
 await page.mouse.click(...await middle(page,2,1));await page.keyboard.type('점심');
 await page.locator('.fe-tb.b').click();await page.keyboard.type('시간');
 assert.equal(await cell(page,2,1).innerText(),'점심시간');
 assert.ok(Number(await cell(page,2,1).evaluate(n=>getComputedStyle(n).fontWeight))>=700);
 // 오른쪽 누르기: 위에 줄 넣기
 await page.mouse.click(...await middle(page,2,1),{button:'right'});
 await page.getByRole('menuitem',{name:'위에 줄 넣기'}).click();
 assert.equal((await grid(page)).length,5);
 assert.equal(await cell(page,3,1).innerText(),'점심시간');
 // 칸의 글자를 잡고 끌어도 여러 칸이 골라진다
 await page.mouse.dblclick(...await middle(page,3,1));
 {const [x,y]=await middle(page,3,1),[x2,y2]=await middle(page,4,2);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move((x+x2)/2,(y+y2)/2,{steps:4});await page.mouse.move(x2,y2,{steps:4});await page.mouse.up();}
 assert.ok(await page.locator('.fe-tbar').locator('[data-table-quick="merge"]').isVisible());
 // 끌어서 두 칸을 골라 합친다
 const [ax,ay]=await middle(page,1,1),[bx,by]=await middle(page,1,2);
 await page.mouse.move(ax,ay);await page.mouse.down();await page.mouse.move((ax+bx)/2,ay,{steps:4});await page.mouse.move(bx,by,{steps:4});await page.mouse.up();
 await page.locator('.fe-tbar').locator('[data-table-quick="merge"]').click();
 assert.equal(await cell(page,1,1).getAttribute('colspan'),'2');
 // 엑셀에서 복사한 칸들을 그 칸부터 채우고, 한 번에 되돌린다
 const saved=await grid(page);
 await page.mouse.click(...await middle(page,2,0));await paste(page,'가\t나\n다\t라');
 assert.deepEqual((await grid(page)).slice(2,4).map(r=>r.slice(0,2)),[['가','나'],['다','라']]);
 await page.keyboard.press('Control+z');
 assert.deepEqual(await grid(page),saved);
 // 표 밖에서 붙여 넣으면 새 표
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 await page.locator('.cv-canvas .fe-stage').focus();await paste(page,'이름\t점수\n김\t90\n이\t85');
 assert.equal(await page.locator('.cv-canvas .fi-table').count(),2);
 assert.deepEqual(await grid(page),[['이름','점수'],['김','90'],['이','85']]);
 // 저장하고 다시 열어도 그대로
 await page.locator('.cv-status.ok').waitFor();
 await page.reload();
 // 고치던 그림이 바로 열리거나, 목록이 나오면 목록에서 연다
 await page.locator('.cv-item-open, .cv-canvas .fi-table').first().waitFor();
 if(await page.locator('.cv-item-open').count())await page.locator('.cv-item-open').first().click();
 await page.locator('.cv-canvas .fi-table').first().waitFor();
 assert.equal(await page.locator('.cv-canvas .fi-table').count(),2);
 assert.deepEqual(await page.locator('.cv-canvas .fi-table').first().evaluate(n=>[...n.querySelectorAll('tr')].map(r=>[...r.children].map(c=>c.innerText.trim()))),saved);
 assert.deepEqual(errors,[]);
});

test('school documents: an A4 template opens as A4, type sizes read in pt, printing fills the sheet',options,async t=>{
 const {page,errors}=await start(t);
 await page.locator('[data-starts="paper"]').click();
 assert.deepEqual(await page.locator('[data-blank-paper]').evaluateAll(n=>n.map(x=>x.dataset.blankPaper)),['210:297','297:210']);
 await page.locator('[data-layout="doc-letter"]').click();
 const stage=page.locator('.cv-canvas .fe-stage');await page.locator('.cv-canvas .fi-table').first().waitFor();
 const box=await stage.boundingBox();assert.ok(Math.abs(box.width/box.height-210/297)<.004,`${box.width}x${box.height}`);
 await page.locator('.cv-canvas .fi-text',{hasText:'온바탕초등학교장'}).click();
 assert.match(await page.locator('.fe-inspector, .cv-inspector, .fe-panel').allInnerTexts().then(v=>v.join(' ')),/18pt/);
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'내려받기'}).first().click();
 await page.getByRole('button',{name:/PDF·인쇄/}).first().click();
 assert.equal(await page.locator('[data-print-edge="full"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(errors,[]);
});

test('table: what other programs copy, trailing lines, keys and focus while a cell is picked',options,async t=>{
 const {page,errors}=await start(t);
 // 엑셀 · 한글 · 웹의 HTML 을 읽는 규칙(브라우저의 DOMParser 가 있어야 한다)
 const read=await page.evaluate(async()=>{
  const {gridFromHtml,pastedTable}=await import('/src/table.js'),texts=g=>g&&!g.over?g.cells.map(c=>c.text||''):g;
  const wide=gridFromHtml('<table><tr><td colspan=2 rowspan=2>제목</td></tr><tr></tr><tr><td>a</td><td>b</td></tr></table>');
  const long=Array.from({length:70},(_,i)=>`<tr><td>${i}</td><td>x</td></tr>`).join('');
  return{
   wide:[wide.R,wide.C,texts(wide),wide.cells[0].rs],
   blank:texts(gridFromHtml('<table><tr><td>a</td></tr><tr></tr><tr><td>b</td></tr></table>')),
   nested:texts(gridFromHtml('<table><tr><td>밖<table><tr><td>안1</td><td>안2</td></tr></table></td><td>옆</td></tr></table>')),
   mixedOver:pastedTable({text:'긴 글',html:`<p>앞의 글</p><table>${long}</table>`}),
   over:!!pastedTable({text:'x',html:`<table>${long}</table>`}).grid.over,
   one:pastedTable({text:'"첫 줄\n둘째 ""줄"""\r\n',html:'<table><tr><td>첫 줄<br>둘째 "줄"</td></tr></table>'}),
   oneLong:pastedTable({text:'가'.repeat(1200),html:`<table><tr><td>${'가'.repeat(1200)}</td></tr></table>`}).grid,
  };
 });
 assert.deepEqual(read.wide,[3,2,['제목','','','','a','b'],2]);
 assert.deepEqual(read.blank,['a','b']);
 assert.deepEqual(read.nested,['밖\n안1 안2','옆']);
 assert.deepEqual(read.mixedOver,{grid:null,text:'긴 글'});
 assert.equal(read.over,true);
 assert.deepEqual(read.one,{grid:null,text:'첫 줄\n둘째 "줄"'});
 assert.equal(read.oneLong,null);

 await page.locator('.cv-hero .cv-new-btn').click();
 await openTool(page,'element');
 await page.getByLabel('꾸미기 종류').selectOption('표');
 await page.locator('[data-add-table="4x3"]').click();
 const before=await height(page),top=()=>table(page).evaluate(n=>n.firstElementChild.getBoundingClientRect().top);
 const y=await top();
 // 끝에 남은 빈 줄은 빼고, 그 빈 줄 때문에 자란 높이도 돌아온다
 await page.keyboard.type('하나');for(let i=0;i<5;i++)await page.keyboard.press('Enter');
 assert.ok(await height(page)>before+10);
 await page.keyboard.press('Tab');
 assert.equal(await cell(page,0,0).innerText(),'하나');
 assert.ok(Math.abs(await height(page)-before)<1,`${await height(page)} / ${before}`);
 assert.ok(Math.abs(await top()-y)<1);
 // 칸을 고른 채 Ctrl+화살표: 표는 그대로 있고 그 줄의 끝 칸으로 간다
 {const [ax,ay]=await middle(page,1,0),[bx]=await middle(page,1,1);await page.mouse.click(ax,ay);await page.mouse.move(ax,ay);await page.mouse.down();await page.mouse.move((ax+bx)/2,ay,{steps:4});await page.mouse.move(bx,ay,{steps:4});await page.mouse.up();}
 const place=()=>table(page).evaluate(n=>[n.style.left,n.style.top].join());
 const at=await place();
 await page.keyboard.press('Control+ArrowRight');await page.keyboard.press('Alt+ArrowDown');
 assert.equal(await place(),at);
 await page.keyboard.type('end');
 assert.equal(await cell(page,2,2).innerText(),'end');
 // 받을 수 없는 붙여넣기 뒤에도 쓰던 칸으로 돌아온다
 await page.mouse.click(...await middle(page,3,2));
 await page.evaluate(()=>{const d=new DataTransfer();d.setData('text/plain','x');d.setData('text/html',`<table>${'<tr><td>1</td><td>2</td></tr>'.repeat(58)}</table>`);document.activeElement.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}));});
 await page.keyboard.type('이어서');
 assert.equal(await cell(page,3,2).innerText(),'이어서');
 // 다른 창에 다녀와도 쓰던 칸에서 이어 쓴다
 await page.evaluate(()=>document.activeElement.dispatchEvent(new FocusEvent('focusout',{bubbles:true,relatedTarget:null})));
 await page.keyboard.type(' 쓴다');
 assert.equal(await cell(page,3,2).innerText(),'이어서 쓴다');
 // 찾아 바꾸기로 글이 길어진 표는 열지 않은 장에서도 높이가 맞는다 · 영상도 넘친 줄까지 잰다
 const grown=await page.evaluate(async()=>{
  const {growTables,tableNodeHeight}=await import('/src/table-fit.js'),{newTable}=await import('/src/model.js'),{itemView,paintCard}=await import('/src/render.js');
  const it={...newTable({cols:[1,1],rows:[1,1],cells:[{text:'긴 글 '.repeat(60)},{},{},{}]},{}),id:'etable123456',h:12};
  const [out]=growTables([it],16/9);
  const card=paintCard(document.createElement('div'),'paper');card.className='fe-card';card.style.cssText='position:fixed;left:-9999px;top:0;width:960px;height:540px';card.style.setProperty('--fe-ratio',String(16/9));
  const node=itemView(it);card.append(node);document.body.append(card);
  const inside=node.firstElementChild.getBoundingClientRect(),own=node.getBoundingClientRect(),mid=own.top+own.height/2;
  const all={span:tableNodeHeight(node),own:own.height,need:2*Math.max(inside.bottom-mid,mid-inside.top,own.height/2)};card.remove();
  return{from:it.h,to:out.h,top:[it.y-it.h/2,out.y-out.h/2],same:growTables([out],16/9)[0]===out,...all};
 });
 assert.ok(grown.to>grown.from+5);assert.ok(Math.abs(grown.top[0]-grown.top[1])<.01);assert.equal(grown.same,true);
 assert.ok(grown.span>grown.own&&Math.abs(grown.span-grown.need)<2,JSON.stringify(grown));
 assert.deepEqual(errors,[]);
});

test('table: copying cells through the real clipboard, and opening a cell while joining lines',options,async t=>{
 const {page,errors}=await start(t);
 await page.context().grantPermissions(['clipboard-read','clipboard-write']);
 await page.locator('.cv-hero .cv-new-btn').click();
 await openTool(page,'element');
 await page.getByLabel('꾸미기 종류').selectOption('표');
 await page.locator('[data-add-table="4x3"]').click();
 // 앞의 띄어쓰기와 따옴표가 복사와 붙여넣기 뒤에도 그대로다(진짜 클립보드)
 await page.keyboard.type('  가. 들여쓰기');await page.keyboard.press('Tab');await page.keyboard.type('"인용"');
 const box=(r,c)=>middle(page,r,c);
 const pick=async(a,b)=>{const [x,y]=await box(...a),[x2,y2]=await box(...b);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move((x+x2)/2,(y+y2)/2,{steps:4});await page.mouse.move(x2,y2,{steps:4});await page.mouse.up();};
 await pick([0,0],[0,1]);await page.keyboard.press('Control+c');await page.waitForTimeout(200);
 await page.mouse.click(...await box(2,0));await page.keyboard.press('Control+v');
 await page.waitForFunction(()=>[...document.querySelectorAll('.cv-canvas .fi-table [data-r="2"][data-c="1"]')].some(n=>n.textContent==='"인용"'));
 assert.equal(await cell(page,2,0).evaluate(n=>n.textContent),'  가. 들여쓰기');
 const quoted=await page.evaluate(async()=>{const {pastedTable,rangeText}=await import('/src/table.js');const t={cols:[1],rows:[1],cells:[{text:'"안녕\n하세요"'}]};return [pastedTable(rangeText(t,{r1:0,c1:0,r2:0,c2:0})).text,pastedTable({text:'"""가""\n""나"""',html:'<table><tr><td>"가"<br>"나"</td></tr></table>'}).text];});
 assert.deepEqual(quoted,['"안녕\n하세요"','"가"\n"나"']);
 // 선 잇기 중에 칸을 열면 잇기가 끝나고, Backspace 는 칸의 글만 지운다
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 // 이을 조각이 둘은 있어야 한다: 글을 장의 빈 곳에 붙여 넣는다
 await page.keyboard.press('Escape');await page.locator('.cv-canvas .fe-stage').focus();await paste(page,'이을 글');
 await page.waitForFunction(()=>document.querySelectorAll('.cv-canvas .fi-text').length>0);
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 {const [x,y]=await middle(page,3,2);await page.mouse.click(x,y);}
 await openTool(page,'element');await page.getByLabel('꾸미기 종류').selectOption('잇기');
 await page.locator('[data-start-link]').click();
 await page.locator('.fe-linking').waitFor();
 await page.keyboard.press('Enter');await page.keyboard.type('ab');await page.keyboard.press('Backspace');
 assert.equal(await page.locator('.cv-canvas .fi-table').count(),1);
 assert.equal(await page.locator('.fe-linking').count(),0);
 assert.equal(await cell(page,0,0).evaluate(n=>n.textContent),'a');
 assert.deepEqual(errors,[]);
});

test('type sizes of several pieces on A4 are read and stepped in pt',options,async t=>{
 const {page,errors}=await start(t);
 await page.getByRole('button',{name:'학교 문서',exact:true}).click();
 await page.locator('.cv-start[data-layout="doc-letter"]').click();
 await page.locator('.cv-canvas .fe-stage').waitFor();
 await page.locator('.cv-canvas .fe-stage').focus();await page.keyboard.press('Control+a');
 const exact=page.locator('.fe-size-exact').last();await exact.waitFor();
 await exact.fill('12');await exact.press('Enter');
 await page.waitForFunction(()=>[...document.querySelectorAll('.fe-size-exact')].some(n=>n.value==='12'));
 const sizes=()=>page.locator('.cv-canvas .fi-text').evaluateAll(list=>list.map(n=>Math.round(parseFloat(getComputedStyle(n).fontSize)/n.closest('.fe-card').getBoundingClientRect().width*210/25.4*72*10)/10));
 assert.ok((await sizes()).every(v=>Math.abs(v-12)<.3),JSON.stringify(await sizes()));
 await page.getByRole('button',{name:'글자 모두 크게'}).last().click();
 await page.waitForFunction(()=>[...document.querySelectorAll('.fe-size-exact')].some(n=>n.value==='13'));
 assert.deepEqual(errors,[]);
});
