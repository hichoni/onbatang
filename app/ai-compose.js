// Native authoring: the host supplies AI; this UI creates normal editable slides.
import {el} from './ui.js';
import {settings} from '../src/model.js';
import {COMPOSE_LIMITS,cleanComposeRequest,nativeComposeCatalog,validateComposition,compositionSlides} from '../src/ai-compose.js';
import {readStoryFile} from './story-source.js';
import {readStoryPhoto,ACCEPT_IMAGES} from './story-photos.js';
import {aiDraftStore,draftResults,withResults} from './ai-draft-store.js';

/** 다른 창이 먼저 넣었거나 버린 결과를 거둘 때의 안내. */
export const TAKEN='다른 창에서 이 결과를 이미 넣었거나 버렸어요.',DONE='이미 넣은 결과라 거두었어요.';
export function createAiCompose({provider,draftKey,view,onCreate,onClose,inline=false,aspect=()=>16/9,capture=()=>null,blocked=()=>'',onApplied=()=>{},onDraft=()=>{},destination=()=>'',startTask=null,dropTask=async()=>{},handled=async()=>false,taskBusy=()=>false,clearTask=async()=>{},onIdle=()=>{},look=()=>''}){
 let asking=null,disposed=false,reading=false,saving=false,initializing=true,photos=[],proposal=null,offered=false;      // offered: 아직 넣지도 버리지도 않은 것을 아는 결과(작업 이름표가 없는 예전 초안이 아니다)
 const dropped=new Map();                // 다른 창이 먼저 넣었거나 버린 작업과 그때의 안내
 const tag=p=>p?.taskId||'',looks=()=>{try{return look();}catch(error){console.warn(error);return '';}};
 const store=aiDraftStore(draftKey);
 const status=el('p',{role:'status','aria-live':'polite',class:'cv-down-note'});
 const draftError=el('p',{role:'alert',hidden:true});
 const prompt=el('textarea',{rows:4,maxLength:COMPOSE_LIMITS.prompt,'aria-label':'만들 발표',placeholder:'누구에게 어떤 이야기를 전할까요? 주제, 듣는 사람, 발표 시간과 원하는 분위기를 적어 주세요.'});
 const count=el('input',{type:'number',min:1,max:24,step:1,value:'10','aria-label':'발표 장 수'});
 const reference=el('textarea',{rows:5,maxLength:COMPOSE_LIMITS.reference,'aria-label':'참고 원고',placeholder:'꼭 담을 내용이나 원고를 붙여 넣어 주세요.'});
 const photoList=el('div',{class:'onba-compose-photos'});
 const file=el('input',{type:'file',accept:'.hwpx,.txt,.md','aria-label':'참고 원고 파일',onChange:async()=>{
  if(asking||reading||saving||!file.files?.[0])return;
  reading=true;lock();try{const text=await readStoryFile(file.files[0]);if(disposed)return;if(text.length>COMPOSE_LIMITS.reference)throw Error('참고 원고는 16,000자까지 넣을 수 있어요. 필요한 부분을 골라 주세요.');reference.value=text;save('reference');status.textContent='원고를 읽었어요. 포함할 내용과 장 수를 확인해 주세요.';}catch(e){if(!disposed)status.textContent=e.message;}finally{reading=false;file.value='';if(!disposed)lock();}
 }});
 const photoFile=el('input',{type:'file',accept:ACCEPT_IMAGES,'aria-label':'발표 사진 추가',onChange:async()=>{
  if(asking||reading||saving||photos.length>=3||!photoFile.files?.[0])return;
  reading=true;lock();try{const photo=await readStoryPhoto(photoFile.files[0]);if(disposed)return;const id=[1,2,3].map(n=>'photo'+n).find(id=>!photos.some(p=>p.id===id));photos.push({...photo,id,alt:photoFile.files[0].name.replace(/\.[^.]+$/,'').slice(0,160)});drawPhotos();save('photos');}catch(e){if(!disposed)status.textContent=e.message;}finally{reading=false;photoFile.value='';if(!disposed)lock();}
 }});
 const ask=el('button',{class:'btn btn-primary',type:'button',dataset:{composeAsk:''},onClick:generate},'AI로 구성·디자인하기 · 질문권 1회');
 const stop=el('button',{class:'btn',type:'button',hidden:true,onClick:()=>asking?.abort()},'기다리기 중단');
 const create=el('button',{class:'btn btn-primary',type:'button',dataset:{composeApply:''},disabled:true,onClick:async()=>{
  if(!proposal||asking||reading||saving||disposed)return;saving=true;lock();
  try{const made=proposal,id=made.taskId;if(await handled(id)){await taken();return;}
   const result=await onCreate({title:made.title,slides:structuredClone(made.slides),context:made.context}),stored=await clearTask(id)!==false;
   // 장에는 들어갔지만 자료를 저장하지 못했으면 초안에는 남긴다(이대로 창이 닫히면 이것만 남는다). 넣은 뒤의 모습을 함께 적어, 정말 저장됐으면 다시 내밀지 않는다.
   if(inline){proposal=null;offered=false;draw();if(stored)await forget(id);else{const left={...pack(made),applied:looks()};void write(row=>add(row,left));}onApplied(result,stored,()=>forget(id));}else await store.write(null);}
  catch(e){if(!disposed)status.textContent=e.message;}finally{saving=false;if(!disposed){lock();onIdle();}}
 }},inline?'이 발표에 장 넣기':'이 발표를 온바탕에서 편집하기');
 // 넣지 않을 결과를 버린다. 넣지 않은 결과가 있는 동안에는 다른 창과 다른 기기에서 고친 것을 받지 않는다(ai-helper.js holding).
 /** 다른 창이 이 결과를 이미 넣었거나 버렸다: 여기서도 거둔다(또 넣으면 같은 장이 두 번 들어간다). */
 const taken=async()=>{const id=proposal.taskId;proposal=null;offered=false;draw();await forget(id);if(!disposed)status.textContent=dropped.get(id)||TAKEN;};
 let sure=0;
 const calm=()=>{clearTimeout(sure);sure=0;discard.textContent='결과 버리기';};
 const discard=el('button',{class:'btn btn-ghost',type:'button',dataset:{composeDrop:''},hidden:true,onClick:async()=>{
  if(!proposal||asking||reading||saving||disposed)return;
  if(!sure){discard.textContent='한 번 더 누르면 버려요';sure=setTimeout(calm,5000);return;}
  const id=proposal.taskId;saving=true;lock();
  try{proposal=null;offered=false;draw();await forget(id);if(id)await dropTask(id);if(!disposed)status.textContent='만든 결과를 버렸어요. 부탁한 글은 남아 있어요.';}
  catch(e){if(!disposed)status.textContent=e.message;}finally{saving=false;if(!disposed){lock();onIdle();}}
 }},'결과 버리기');
 const previews=el('div',{class:'onba-compose-previews','aria-label':'생성한 발표 전체'});
 const resultTitle=el('h3',{text:'만들어진 모든 장을 여기서 확인하세요.'});
 const fields=el('fieldset',{class:'onba-compose-fields'},
  el('label',{},'만들 발표',prompt),el('label',{},'장 수 · 1~24장',count),
  el('details',{},el('summary',{text:'참고 원고와 사진 넣기'}),el('label',{},'HWPX / TXT 원고',file),reference,
   el('label',{},'사진 · 최대 3장',photoFile),photoList,el('p',{class:'cv-down-note',text:'사진 원본은 AI에 보내지 않습니다. 아래 사진 설명을 보고 장에 배치합니다.'})),
  el('p',{class:'cv-down-note',text:'아래 생성 버튼을 누르면 접수 1건에 질문권 1회를 사용합니다. 접수 후 실패·중단도 포함됩니다. 미리보기·직접 편집·저장·발표에는 질문권을 쓰지 않습니다.'}),ask);
 const placement=el('p',{class:'cv-down-note',text:destination()});
 const node=el('section',{class:'onba-compose'+(inline?' onba-compose-inline':''),'aria-label':'온바탕 AI 발표 만들기'},
  el('h2',{text:'어떤 발표를 만들까요?'}),el('p',{class:'cv-down-note',text:'이야기 흐름부터 디자인과 움직임까지 구성합니다. 완성된 모든 장은 온바탕에서 글·도형·사진을 눌러 직접 고칠 수 있어요.'}),
  placement,el('div',{class:'onba-compose-columns'},fields,el('section',{},resultTitle,previews)),draftError,status,
  el('div',{class:'story-actions'},stop,create,discard,...(inline?[]:[el('button',{class:'btn',type:'button',onClick:onClose},'닫기')])));
 function lock(){const busy=initializing||!!asking||reading||saving||taskBusy();fields.disabled=busy;ask.disabled=!provider;stop.hidden=!asking;create.disabled=busy||!proposal;discard.hidden=!proposal;discard.disabled=busy;photoFile.disabled=photos.length>=3;if(!busy&&!disposed&&proposal&&dropped.has(proposal.taskId))void taken();}
 // 초안은 같은 자료를 연 창들이 함께 쓴다: 이 창에서 바꾼 것만 적는다. 글은 고친 칸만, 결과는 이 창의 것만 넣고 뺀다.
 const pack=({title,request,result,photos,context,taskId})=>({title,request,result,photos,context,taskId});
 /** 초안에 결과 하나를 넣는다. replaces: 그것을 보고 나서 새로 부탁한 결과(새 결과가 처음 들어갈 때 뺀다). */
 const add=(row,made,replaces=[])=>{const list=draftResults(row),fresh=!list.some(p=>tag(p)===tag(made));return withResults(row,[made,...list.filter(p=>tag(p)!==tag(made)&&!(fresh&&replaces.includes(tag(p))))]);};
 const write=change=>store.amend(change).catch(error=>console.warn(error));
 /** 초안에서 그 결과만 뺀다. 다른 창이 받아 둔 결과와 부탁 글은 그대로 둔다. */
 const forget=id=>{owed.delete('result');warn();return write(row=>{const list=draftResults(row),left=list.filter(p=>tag(p)!==(id||''));return left.length===list.length?undefined:withResults(row,left);});};
 const now={prompt:()=>prompt.value,count:()=>count.value,reference:()=>reference.value,photos:()=>structuredClone(photos)};
 const save=field=>{const value=now[field]();return put(field,row=>({...row,[field]:value}));};
 const keep=replaces=>{const made=pack(proposal);return put('result',row=>add(row,made,replaces));};
 const owed=new Map();                   // 적지 못한 것: 다음에 적을 때 함께 적고, 모두 적을 때까지 알린다
 const all=jobs=>row=>[...jobs.values()].reduce((made,job)=>job(made||{}),row);
 const warn=()=>{if(!disposed){draftError.hidden=!owed.size;draftError.textContent='이 기기에 초안을 저장하지 못했어요. 창을 닫기 전에 온바탕 발표로 저장해 주세요.';}};
 async function put(field,change){
  if(disposed||initializing||!draftKey)return;
  const jobs=new Map(owed);if(field)jobs.set(field,change);if(!jobs.size)return;
  if(prompt.value.trim()||reference.value.trim()||photos.length||proposal)onDraft();
  try{await store.amend(all(jobs));for(const name of jobs.keys())owed.delete(name);}
  catch(error){console.warn(error);for(const [name,job] of jobs)owed.set(name,job);}
  warn();
 }
 function drawPhotos(){photoList.replaceChildren(...photos.map(p=>el('div',{class:'onba-compose-photo'},el('img',{src:p.url,alt:p.alt}),el('label',{},'사진 설명',el('input',{value:p.alt,maxLength:160,onInput:e=>{p.alt=e.target.value;save('photos');}})),el('button',{class:'btn',type:'button',onClick:()=>{photos=photos.filter(v=>v!==p);drawPhotos();lock();save('photos');}},'빼기'))));}
 function draw(){calm();previews.replaceChildren();resultTitle.textContent=proposal?`${proposal.title} · ${proposal.slides.length}장`:'만들어진 모든 장을 여기서 확인하세요.';if(proposal){proposal.slides.forEach((slide,i)=>previews.append(el('article',{},view(slide),el('b',{text:`${i+1}. ${slide.topic}`}),el('details',{},el('summary',{text:'발표 원고'}),el('p',{text:slide.notes||'발화 없음'})))));}lock();}
 async function generate(){
  if(!provider||initializing||asking||reading||saving||disposed||taskBusy())return;let request,context;
  try{const why=blocked();if(why)throw Error(why);request=cleanComposeRequest({kind:'slides',task:'compose',prompt:prompt.value,count:Number(count.value),reference:reference.value,aspect:aspect(),fonts:nativeComposeCatalog(settings().fonts).fonts,photos:photos.map(p=>({id:p.id,alt:p.alt,aspect:p.ratio}))});context=capture(request);}catch(e){status.textContent=e.message;return;}
  if(startTask){const replaces=proposal?[tag(proposal)]:[];saving=true;lock();try{await put();await startTask(request,{request,context,photos:structuredClone(photos),replaces});}catch(e){status.textContent=e.message;}finally{saving=false;if(!disposed){lock();onIdle();}}return;}
  const control=asking=new AbortController();lock();put();status.textContent='AI 연결을 확인하고 있어요.';
  try{
   await provider.connect();control.signal.throwIfAborted();
   const result=await provider.generate(request,{signal:control.signal,onProgress:p=>{if(!disposed)status.textContent=p?.message||'이야기와 장별 디자인을 구성하고 있어요.';}});
   if(disposed||asking!==control)return;control.signal.throwIfAborted();
   const checked=validateComposition(result,request),slides=compositionSlides(checked,request,photos);
   proposal={title:checked.title,slides,request,result:checked,photos:structuredClone(photos),context};offered=true;draw();keep();status.textContent=`${checked.say} ${result.receipt||''} · ${slides.length}장 모두 받았어요. 전체 구성을 확인한 뒤 편집해 주세요.`;
   if(inline)requestAnimationFrame(()=>{if(!disposed)resultTitle.scrollIntoView({block:'start',behavior:'smooth'});});
  }catch(e){if(!disposed)status.textContent=e.name==='AbortError'?'기다리기를 중단했어요. 접수된 요청의 사용 내역을 확인해 주세요.':e.message;}
  finally{if(asking===control)asking=null;if(!disposed)lock();}
 }
 for(const [field,input] of [['prompt',prompt],['count',count],['reference',reference]])input.addEventListener('input',()=>save(field));
 const restored=(async()=>{try{const draft=await store.read();if(disposed)return;if(draft){prompt.value=String(draft.prompt||'').slice(0,1800);count.value=String(draft.count||10);reference.value=String(draft.reference||'').slice(0,16000);photos=Array.isArray(draft.photos)?draft.photos.slice(0,3):[];
  let left=null;
  for(const made of draftResults(draft)){      // 넣거나 버린 다음 초안을 비우기 전에 창이 닫혔으면 그것은 빼고 다음 것을 본다
   const id=made.taskId;
   if((id&&(await handled(id)||dropped.has(id)))||(made.applied&&made.applied===looks()))await forget(id);else{left=made;break;}
  }
  if(disposed)return;
  if(left){const checked=validateComposition(left.result,left.request);offered=!!left.taskId;proposal={...left,title:checked.title,slides:compositionSlides(checked,left.request,left.photos||photos)};}
  status.textContent='저장해 둔 초안을 이어서 열었어요. AI를 다시 호출하지 않았어요.';}}catch{if(!disposed){status.textContent='이전 초안을 읽지 못했어요. 저장된 발표는 그대로 있습니다.';proposal=null;offered=false;}}finally{initializing=false;if(!disposed){drawPhotos();draw();}}})();
 drawPhotos();draw();return {node,focus:()=>prompt.focus(),busy:()=>!!asking||reading||saving,offer:()=>offered?proposal:null,drop(id,why=TAKEN){dropped.set(id,why);if(proposal?.taskId===id&&!saving&&!disposed)void taken();},tell(text){status.textContent=text;},refresh(){placement.textContent=destination();lock();},async acceptTask(task){
  await restored;if(disposed||dropped.has(task.id))return;
  const {request,context,photos:images,replaces}=task.meta,checked=validateComposition(task.answer,request);
  proposal={title:checked.title,request,result:checked,photos:images,context,taskId:task.id,slides:compositionSlides(checked,request,images)};offered=true;
  draw();await keep(replaces);if(disposed||!proposal)return;status.textContent=`${proposal.slides.length}장 모두 받았어요. 전체 구성을 확인한 뒤 적용해 주세요.`;
 },destroy(){
  // 보여 주던 결과가 초안에 없으면(다른 창이 새로 부탁하며 뺐다) 되살려 적는다: 이 창에서는 넣지도 버리지도 않았다. 새로 받은 것을 가리지 않게 맨 뒤에 둔다.
  if(!initializing&&offered&&proposal&&!dropped.has(proposal.taskId)){const made=pack(proposal);void write(row=>draftResults(row).some(p=>tag(p)===tag(made))?undefined:withResults(row,[...draftResults(row),made]));}
  if(owed.size)void write(all(new Map(owed)));
  disposed=true;clearTimeout(sure);asking?.abort();}};
}
