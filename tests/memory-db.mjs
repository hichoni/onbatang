// 시험용 IndexedDB: 초안과 작업 기록(ai-draft-store.js)이 쓰는 만큼만 흉내 낸다.
// 묶음(transaction)은 연 차례대로 하나씩 돌고, 값은 적을 때와 읽을 때 베껴 준다. 진짜 저장소처럼 여러 창이 같은 것을 본다.
const tick = () => new Promise((done) => setTimeout(done, 0));
export function memoryDB() {
  const bases = new Map();
  const memory = {
    broken: false,                       // 참이면 읽지도 적지도 못한다
    open(name) {
      const request = { result: null, error: null }, fresh = !bases.has(name), base = bases.get(name) || { stores: new Map(), line: Promise.resolve() };
      bases.set(name, base);
      request.result = {
        createObjectStore: (store) => { base.stores.set(store, new Map()); },
        close() {},
        transaction(store) {
          if (memory.broken) throw Error('저장소를 쓸 수 없다');
          const rows = base.stores.get(store), jobs = [], tx = {};
          const ask = (work) => { const job = { result: undefined, work }; jobs.push(job); return job; };
          tx.objectStore = () => ({
            get: (key) => ask(() => structuredClone(rows.get(key))),
            put: (value, key) => { const copy = structuredClone(value); return ask(() => { rows.set(key, copy); return key; }); },
            delete: (key) => ask(() => { rows.delete(key); }),
            getAllKeys: () => ask(() => [...rows.keys()]),
            getAll: () => ask(() => structuredClone([...rows.values()])),
          });
          base.line = base.line.then(async () => {
            await tick();
            while (jobs.length) { const job = jobs.shift(); job.result = job.work(); job.onsuccess?.({ target: job }); await tick(); }
            tx.oncomplete?.();
          });
          return tx;
        },
      };
      setTimeout(() => { if (fresh) request.onupgradeneeded?.(); request.onsuccess?.(); }, 0);
      return request;
    },
  };
  return memory;
}
