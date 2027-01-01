// 사진과 생성 결과가 든 발표 초안은 작은 localStorage 대신 IndexedDB에 둔다.
// key에는 호스트가 정한 계정·문서 이름표가 포함된다. 다른 작업/로그인 자료는 건드리지 않는다.
const pending=new Map();
let database;
const open=()=>database||=new Promise((resolve,reject)=>{
 const q=indexedDB.open('onbatang-native-ai-drafts-v1',1);let failed=false;
 q.onupgradeneeded=()=>q.result.createObjectStore('drafts');
 q.onsuccess=()=>{if(failed){q.result.close();return;}q.result.onversionchange=()=>{q.result.close();database=null;};resolve(q.result);};
 q.onerror=q.onblocked=()=>{failed=true;reject(q.error||Error('draft storage unavailable'));};
}).catch(e=>{database=null;throw e;});
async function run(key,mode,value){
 const db=await open();return new Promise((resolve,reject)=>{
  const tx=db.transaction('drafts',mode),store=tx.objectStore('drafts');
  const q=mode==='readonly'?store.get(key):store.put(value,key);
  tx.oncomplete=()=>resolve(q.result);tx.onabort=tx.onerror=()=>reject(tx.error||q.error||Error('draft storage failed'));
 });
}
function legacy(key){try{return localStorage.getItem(key);}catch{return null;}}
function removeLegacy(key,value){try{if(localStorage.getItem(key)===value)localStorage.removeItem(key);}catch{}}
export function aiDraftStore(key){
 const write=value=>{
  if(!key)return Promise.resolve();
  const copy=structuredClone(value),old=legacy(key);
  const job=(pending.get(key)||Promise.resolve()).catch(()=>{}).then(()=>run(key,'readwrite',copy)).then(()=>removeLegacy(key,old));
  pending.set(key,job);void job.finally(()=>{if(pending.get(key)===job)pending.delete(key);}).catch(()=>{});return job;
 };
 // 한 묶음(transaction) 안에서 읽고 적는다: 다른 창이 그 사이에 끼어들 수 없다. step 이 say 로 돌려줄 것을 정한다.
 const turn=step=>{
  let answer;
  const job=(pending.get(key)||Promise.resolve()).catch(()=>{}).then(()=>open()).then(db=>new Promise((resolve,reject)=>{
   const tx=db.transaction('drafts','readwrite');
   step(tx.objectStore('drafts'),value=>{answer=value;});
   tx.oncomplete=()=>resolve(answer);tx.onabort=tx.onerror=()=>reject(tx.error||Error('draft storage failed'));
  }));
  pending.set(key,job);void job.finally(()=>{if(pending.get(key)===job)pending.delete(key);}).catch(()=>{});return job;
 };
 /** 그 작업의 기록일 때만 value 로 바꾼다(그 작업의 기록이었으면 참). 다른 창이 그사이 새로 접수한 작업의 기록은 건드리지 않고, 먼저 받은 답을 답이 없는 것(기다리는 중, 실패)으로 바꾸지도 않는다. */
 const release=(id,value=null)=>{
  if(!key)return Promise.resolve(true);
  const copy=structuredClone(value);
  return turn((rows,say)=>{say(false);const q=rows.get(key);q.onsuccess=()=>{if(q.result?.id!==id)return;say(true);if(!(q.result.answer&&copy&&!copy.answer))rows.put(copy,key);};});
 };
 /** 지금 적혀 있는 것을 바탕으로 고쳐 적는다. change 가 아무것도 돌려주지 않으면 그대로 둔다. */
 const amend=change=>key?turn(rows=>{const q=rows.get(key);q.onsuccess=()=>{const next=change(q.result);if(next!==undefined)rows.put(next,key);};}):Promise.resolve();
 /** 새로 접수한 작업을 적는다. 덮으면 안 되는 기록(held)이 있으면 적지 않고 그것을 돌려준다. */
 const claim=(value,held)=>{
  if(!key)return Promise.resolve(null);
  const copy=structuredClone(value);
  return turn((rows,say)=>{say(null);const q=rows.get(key);q.onsuccess=()=>{if(held(q.result))say(q.result);else rows.put(copy,key);};});
 };
 /** 결과를 넣었거나 버렸다: 그 작업의 기록이면 비우고, 끝난 작업의 이름표를 따로 적는다(다른 창이 같은 결과를 또 넣지 않게). 가까운 것 20개만 둔다. */
 const finish=id=>{
  if(!key)return Promise.resolve();
  return turn(rows=>{
   const q=rows.get(key),done=rows.get(key+'.done');
   q.onsuccess=()=>{if(q.result?.id===id)rows.put(null,key);};
   done.onsuccess=()=>{rows.put([...(Array.isArray(done.result)?done.result:[]).filter(v=>v!==id),id].slice(-20),key+'.done');};
  });
 };
 const finished=async id=>{if(!key)return false;await pending.get(key)?.catch(()=>{});const done=await run(key+'.done','readonly');return Array.isArray(done)&&done.includes(id);};
 return {write,amend,release,claim,finish,finished,async read(){
  if(!key)return null;
  await pending.get(key)?.catch(()=>{});
  const stored=await run(key,'readonly');if(stored!==undefined)return stored;
  const text=legacy(key);if(!text)return null;
  const value=JSON.parse(text);await write(value);return value;
 }};
}
// 발표 초안에는 받은 결과를 셋까지 둔다: 같은 자료를 연 창마다 다른 결과를 쥐고 있을 수 있다. proposal 이 가장 최근 것, more 가 나머지다(앞 판은 proposal 만 읽는다).
export const draftResults=row=>[row?.proposal,...(Array.isArray(row?.more)?row.more:[])].filter(Boolean);
export function withResults(row,list){
 const [proposal=null,...more]=list.slice(0,3),next={...row,proposal};
 if(more.length)next.more=more;else delete next.more;
 return next;
}
export async function listAiTasks(prefix){
 const db=await open();return new Promise((resolve,reject)=>{
  const tx=db.transaction('drafts'),s=tx.objectStore('drafts'),keys=s.getAllKeys(),values=s.getAll();
  tx.oncomplete=()=>resolve(keys.result.flatMap((key,i)=>typeof key==='string'&&key.startsWith(prefix)&&key.endsWith('.task')&&['pending','ready'].includes(values.result[i]?.state)?[{key,task:values.result[i]}]:[]));
  tx.onabort=tx.onerror=()=>reject(tx.error);
 });
}
