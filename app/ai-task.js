// A request is durable before it can spend a ticket. Leaving detaches the watcher,
// never cancels the server job. Reopening uses the same id, including a lost POST.
import {aiDraftStore} from './ai-draft-store.js';
const terminal=new Set(['invalid','not_configured','job_missing','max_failed','ai_quota','INVALID_ANSWER','INVALID_COMPOSE','INVALID_SLIDES','INVALID_PROMPT']);
// 결과를 넣거나 버린 창이 같은 결과를 보여 주던 다른 창에 알린다({ key, id }). 내용은 보내지 않는다.
const hears=new Set();let wire=null;
function connect(){
 if(wire||typeof BroadcastChannel!=='function')return wire;
 try{wire=new BroadcastChannel('onbatang-ai-tasks');wire.onmessage=({data})=>{for(const fn of [...hears])fn(data);};wire.unref?.();}catch{wire=null;}   // unref: 시험(node)이 끝나지 않고 기다리지 않게
 return wire;
}
/** gone(id, unseen): 그 작업의 결과를 다른 창이 이미 넣었거나 버렸다. unseen: 이 창은 기다리기만 했고 아직 보여 주지 않았다.
 *  crowds(other): 다른 창의 작업(other)을 이어받으면 이 창에 남아 있는 결과가 밀려나는가. */
export function createAiTask({key,provider,prepare=async()=>{},look=()=>'',change=()=>{},result=()=>{},gone=()=>{},crowds=()=>false}){
 const store=aiDraftStore(key+'.task'),over=new Set();let task=null,controller=null,disposed=false,away=false;
 const emit=()=>{if(!disposed&&!away)change(task);};
 const hide=()=>{away=true;controller?.abort();},show=()=>{away=false;emit();void follow();};
 globalThis.addEventListener?.('pagehide',hide);globalThis.addEventListener?.('pageshow',show);
 const handled=async id=>over.has(id)||await store.finished(id).catch(()=>false)||over.has(id);      // over: 다른 창이 끝냈다고 들은 작업(읽는 사이에 들었을 수도 있다)
 // 저장소의 기록이 아직 이 작업일 때만 바꿔 적는다: 지워진 기록을 되살리지도, 그 뒤에 접수한 작업의 기록을 덮지도 않는다. 거짓이면 다른 창이 그 결과를 이미 넣었거나 버렸다(적지 못했어도 그런 적이 없으면 이 창에는 보여 준다).
 const keep=async()=>{const id=task.id;return await store.release(id,task)||!await handled(id);};
 const lose=(id,late=task?.state==='pending')=>{if(disposed)return;over.add(id);const mine=task?.id===id;if(mine){task=null;controller?.abort();emit();}gone(id,mine&&late);};
 const hear=data=>{if(data?.key===key&&typeof data.id==='string')lose(data.id);};hears.add(hear);connect();
 const forget=async id=>{await store.finish(id);try{connect()?.postMessage({key,id});}catch(error){console.warn(error);}};
 // 다른 창에서 접수했거나 받은 것이 남아 있으면 덮지 않는다(덮으면 그 결과를 다시 받을 길이 없다). 이 창이 이미 보여 준 것은 알고 새로 부탁한 것이다.
 const others=mine=>row=>!!row&&row.id!==mine&&(row.state==='pending'||(row.state==='ready'&&!row.applied));
 const join=async(other,previous)=>{
  if(crowds(other)){if(task!==previous){task=previous;emit();}throw Error('다른 창에서 부탁한 발표가 따로 있어요. 이 창의 결과를 먼저 넣거나 버린 다음 다시 눌러 주세요.');}
  task=other;emit();
  if(other.state==='ready'){await result(other);throw Error('다른 창에서 받은 결과가 아직 남아 있어 먼저 보여 드려요. 넣거나 버린 다음, 또는 바로 한 번 더 눌러 부탁해 주세요.');}
  void follow();throw Error('다른 창에서 접수한 AI 작업이 있어요. 그 작업을 이어서 보여 드릴게요.');
 };
 const looks=()=>{try{return look();}catch(error){console.warn(error);return '';}};
 async function follow(){
  if(disposed||away||controller||task?.state!=='pending')return;
  const active=controller=new AbortController(),id=task.id,mine=()=>!disposed&&task?.id===id;task.message='접수한 작업을 확인하고 있어요.';delete task.error;emit();
  try{
   await provider.connect();active.signal.throwIfAborted();
   const answer=await provider.generate(task.input,{signal:active.signal,requestId:task.id,jobId:task.jobId,onProgress:p=>{
    if(!mine()||controller!==active)return;
    task.message=p?.message||'AI-G가 만들고 있어요.';task.stage=p?.stage||'building';
    if(p?.jobId&&task.jobId!==p.jobId){task.jobId=p.jobId;void keep().catch(()=>{});}emit();
   }});
   active.signal.throwIfAborted();
   task={...task,state:'ready',answer,message:'완성했어요. 결과를 확인하고 적용해 주세요.'};
   if(!await keep()){lose(id,true);return;}
   if(mine()){emit();await result(task);}
  }catch(e){
   if(away||!mine())return;
   const failed=terminal.has(e.code)||task.state==='ready';
   task={...task,state:failed?'failed':'pending',message:failed?e.message:'연결 확인이 필요해요. 접수한 작업은 서버에서 계속됩니다.',error:e.message};
   if(!await keep().catch(()=>true))lose(id,true);
  }finally{if(controller===active)controller=null;emit();if(!disposed&&!away&&active.signal.aborted)void follow();}
 }
 const ready=store.read().then(async saved=>{if(disposed)return;
  // 결과를 넣고 저장까지 마쳤는데 기록을 지우기 전에 창이 닫혔다: 이미 넣은 결과를 다시 내밀지 않는다.
  // 넣은 뒤의 모습 그대로일 때만 그렇게 본다. 저장하지 못했거나 그 뒤에 달라졌으면 다시 내민다(질문권을 쓴 결과를 말없이 버리지 않는다).
  if(saved?.state==='ready'&&saved.applied&&saved.applied===looks()){await forget(saved.id);return;}
  task=saved;if(task){emit();if(task.state==='pending')void follow();else if(task.state==='ready')await result(task);}}).catch(()=>{if(!disposed)change({state:'failed',message:'AI 작업 기록을 읽지 못했어요. 다시 열어 주세요.'});});
 return {ready,busy:()=>task?.state==='pending',running:()=>!!controller,current:()=>task,
  async start(input,meta){await ready;if(disposed||task?.state==='pending')throw Error('진행 중인 AI 작업을 먼저 확인해 주세요.');
   const previous=task,held=others(previous?.id),other=await store.read().catch(()=>null);
   if(held(other))await join(other,previous);
   let first=null;task={id:crypto.randomUUID(),createdAt:Date.now(),state:'pending',stage:'preparing',message:'발표와 요청을 저장하고 있어요.',input:structuredClone(input),meta:structuredClone(meta)};emit();
   try{await prepare();first=await store.claim(task,held);}catch(e){task=previous;emit();throw Error('작업을 안전하게 저장하지 못해 AI 요청을 보내지 않았어요.');}
   if(first)await join(first,previous);         // 저장하는 사이에 다른 창이 먼저 접수했다
   if(!disposed)void follow();
  },retry(){if(task?.state==='pending')void follow();},async clear(id=task?.id){if(!id)return;if(task?.id===id){task=null;emit();}await forget(id);},
  /** 그 결과를 이미 넣었거나 버렸는가(다른 창에서). 넣기 직전에 본다. 읽지 못하면 아니라고 본다. */
  handled,
  /** 결과를 넣었다: 자료를 저장한 다음에 기록을 지운다(지우기를 기다리지는 않는다). 저장하지 못하면 결과를 잃지 않게 기록을 남긴다(applied: 넣은 뒤 장들의 모습). */
  async settle(id){
   const mine=!!task&&(!id||task.id===id);
   if(mine){task={...task,applied:looks()};await store.release(task.id,task).catch(()=>{});}
   await prepare();if(mine||id)void this.clear(id).catch(error=>console.warn(error));
  },destroy(){disposed=true;hears.delete(hear);controller?.abort();globalThis.removeEventListener?.('pagehide',hide);globalThis.removeEventListener?.('pageshow',show);}
 };
}
