// 같은 자료를 두 곳에서 열었을 때: 같은 브라우저의 다른 창, 그리고 같은 계정을 쓰는 다른 기기.
// 예전에는 열어 둔 화면이 다른 곳에서 고친 것을 모른 채 저장해서, 나중에 저장한 쪽이 먼저 고친 것을 알림 없이 지웠다.
//   1) 이 창에서 고치던 것이 없으면: 다른 곳에서 고친 것을 받아 화면을 바꿔 끼운다(settle · look).
//   2) 양쪽에서 고쳤으면: 이 창의 것이 이름표를 지키고, 다른 곳의 것은 사본으로 따로 남긴 뒤에 저장한다(write · clash).
// 사본을 남기지 못하면 덮지 않는다. 화면을 그리고 알리는 일은 앱(app.js)이 한다.
//
// 지키는 것 두 가지
//   - 다른 곳의 것이 얽힌 쓰기는 모두 '저장소의 것이 내가 읽은 그 판일 때만' 적는다(putDesignIf). 읽고 적는 사이에 끼어든 저장을 덮지 않는다.
//   - 그런 저장이 끝나기 전에 온 다음 저장은 그 뒤에 줄을 선다(O.keeping). 늦게 끝난 앞 저장이 새 글을 덮지 않는다.
// 보통의 저장은 창을 닫는 순간에도 남게 묻지 않고 곧바로 적는다. 알림이 오기 전에 다른 창의 것을 덮었으면 저장소가 덮은 것을 돌려주므로 그것을 사본으로 남긴다(rescue).
// 그 창이 사본을 남기기 전에 닫혔으면, 덮인 것을 적은 창이 남긴다(settle · guardLate).
//
// 열어 둔 그림 O 에 적는 것:
//   O.behind('' · 'window' · 'device')  이 기기의 저장소에 다른 곳에서 온 새것이 있다
//   O.owing       덮었는데 아직 사본으로 남기지 못한 것들(자리가 모자랐다). 다음 저장 때 이것부터 남긴다
//   O.waiting     settle 을 다시 부를 때까지 재는 시계
//   O.issued      적으라고 넘긴 마지막 판(끝나면 비운다) · O.keeping 줄을 서서 적고 있는 저장의 수 · O.queued 그 가운데 마지막 것(다 적히기 전에 창을 닫으면 앱이 임시본으로 남긴다) · O.putting 마지막 저장이 끝나는 약속 · O.lookedAt 계정에 마지막으로 물은 때
import { getDesign, putDesign, putDesignIf, readRaw, onStored, tellAgain, sameStamp as same } from './store.js';
import { twinOf, sameContent, apartOf, follows, knownIn } from './sync.js';
import { cleanRecord } from './designs.js';

const LABEL = { window: '다른 창 것', device: '다른 기기 것', here: '이 창 것', mine: '이 기기 것', before: '바꾸기 전 것' };
const TWIN_FOR = 10 * 60 * 1000;       // 두 곳에서 함께 고치는 동안 이만큼은 사본 하나를 고쳐 쓴다(사본이 쌓이지 않게)
const TWINS = 3;                       // 그동안 새로 만드는 사본의 수. 넘으면 마지막 사본에 이어 적고, 앞의 모습은 그 사본의 버전 기록에 남긴다
const HOLD_FOR = 8000;                 // 받는 데 이보다 오래 걸리면 화면을 풀어 준다(그사이 고치면 받은 것으로 바꾸지 않는다)
const AGAIN = 700;                     // 지금 바꿔 끼울 수 없으면(창을 열었거나 발표 중) 이만큼 뒤에 다시 본다
const TRIES = 6;                       // 적으려는 동안 다른 창이 또 저장하면 이만큼까지 다시 읽고 적는다
const HERE = { getDesign, putDesign, putDesignIf, readRaw, onStored, tellAgain };
const sameName = (a, b) => a?.name === b?.name;
const keyOf = (r) => `${r?.updatedAt || 0}:${r?.revision || 0}`;
const LINE_MAX = 2000;                 // 기억하는 판의 수
const LATELY = 5000;                   // 방금 적은 것을 이만큼 쥐고 있는다: 그 그림을 열어 두지 않았는데 다른 창이 모르고 덮으면 사본으로 남긴다

/**
 * host: {
 *   current()               지금 열어 둔 그림 O(없으면 null)
 *   free(O)                 화면을 바꿔 끼워도 되는가(고치던 것 · 창 · 발표 · 녹화가 없다)
 *   swap(O, record, why, logged)  화면을 이 기록으로 바꿔 끼운다. logged: 바꾸기 전 모습을 버전 기록에 남겼다
 *   hold(O)                 계정에서 받는 동안 고치지 못하게 한다. 풀어 주는 함수를 돌려준다
 *   sync() · ledger()       계정 저장과 판 장부(없으면 null)
 *   gap()                   계정에 다시 묻기까지 두는 간격(ms)
 *   mine(record)            계정에 저장하는 그림인가
 *   queue(record)           계정에 올리기를 줄 세운다 · cancel(id) 기다리던 올리기를 그만둔다 · holds(id) 올리는 중인가
 *   sent(record)            지금 올린다(끝날 때까지 기다린다). 올렸으면 참, 계정이 받아 주지 않으면 'refused'
 *   keep(record, reason)    버전 기록에 받기 전 판을 남긴다(오류를 내지 않고, 남기지 못했으면 false 를 돌려준다). reason: 'pulled'(계정에서, 기본) · 'window'(다른 창의 것을) · 'file'(파일 것으로)
 *   took(record)            받은 것을 목록에 넣는다
 *   told(id, twin, why)     사본을 남겼다고 알린다. why: 'window' · 'device' · 'own'(이 창의 것이 사본이 되었다)
 * }
 * windows: 다른 창의 저장을 살피는가. 들여 쓰는 화면(embed)은 부른 쪽이 원본을 주므로 살피지 않는다(같은 그림을 다른 탭에서 열면 원본으로 바뀐다).
 */
export function createTwoPlaces(host, { windows = true, store = HERE, again = AGAIN, most = TWINS, holdFor = HOLD_FOR } = {}) {
  const twins = new Map();             // 그림:까닭 → 이 창에서 남긴 사본 { id, updatedAt, at, count, of, apart }
  const owed = new Map();              // 그림 → 그 그림보다 먼저 계정에 올려야 할 사본의 이름표
  const line = new Map();              // 판 → 그 판이 이어 쓴 앞의 판(이 창의 저장과 다른 창의 알림에서)
  const latest = new Map();            // 그림 → 이 저장소에 마지막으로 들어온 것으로 아는 판 { updatedAt, revision, why }
  const lately = new Map();            // 그림 → 이 창이 방금 적은 것 { record, why }(LATELY 동안만)

  /** record 는 after 에 이어 쓴 판이다. 저장(write)을 거치지 않고 앱이 저장소의 것을 고쳐 적었을 때도 부른다: 그래야 계정에 올릴 때 어느 판에 이어 쓴 것인지 안다. */
  const remember = (record, after) => { if (after) { line.set(keyOf(record), keyOf(after)); if (line.size > LINE_MAX) line.delete(line.keys().next().value); } };
  /**
   * stored 가 basis 에 이어 쓴 판인가. 앞의 판을 거슬러 올라가 basis 를 만나면 그렇고, basis 보다 앞의 판을 먼저 만나면 갈라진 것이다
   * (두 창이 거의 함께 저장했거나, 옛것에서 고쳐 적었다). 알림이 아직 오지 않아 알 수 없으면 undefined.
   */
  function grown(stored, basis) {
    const mine = keyOf(basis), before = new Set(), seen = new Set();
    for (let k = line.get(mine); k && !before.has(k); k = line.get(k)) before.add(k);
    for (let k = keyOf(stored); k && !seen.has(k); k = line.get(k)) {
      if (k === mine) return true;
      if (before.has(k)) return false;
      seen.add(k);
    }
    return undefined;
  }

  /** record 의 판에서 거슬러 올라가며 앞의 판을 본다. fn 이 참을 돌려주면 그친다. */
  function back(record, fn) {
    const seen = new Set();
    let last = '';
    for (let k = keyOf(record); k && !seen.has(k); k = line.get(k)) { seen.add(k); last = k; if (fn(k)) return k; }
    fn(null);
    return last;
  }
  const comesFrom = (record, there) => { let yes = false; back(record, (k) => (yes = k === keyOf(there))); return yes; };
  /** 이 창에서 처음 연 그 그림의 판(고친 때). sync.js createPusher 의 from. */
  const from = (record) => Number(back(record, () => false).split(':')[0]);
  function holdLately(record, why) {
    const held = { record, why };
    lately.set(record.id, held);
    setTimeout(() => { if (lately.get(record.id) === held) lately.delete(record.id); }, LATELY).unref?.();
  }

  /**
   * record 를 사본으로 이 기기에 적는다. 적지 못하면 오류를 낸다. ours: 이제 그 이름표에 적으려는 이 창의 것.
   * 두 곳에서 함께 고치는 동안에는 앞서 남긴 사본을 고쳐 쓴다. 다만 이번 것이 그 사본에서 이어 쓴 것일 때만 그렇게 한다:
   * 저쪽이 그사이 이쪽 것을 받아 그 위에 썼으면, 이번 것에는 사본의 글이 없으므로 새로 남긴다.
   */
  async function aside(record, why, ours) {
    const key = `${record.id}:${why}`, last = twins.get(key), now = Date.now();
    const there = last && now - last.at < TWIN_FOR ? await store.getDesign(last.id).catch(() => null) : null;
    const whole = there && there.updatedAt === last.updatedAt;                 // 그 사본을 사람이 고치지 않았다
    if (whole && last.of === record.updatedAt) return there;                   // 방금 남긴 바로 그것이다
    const count = last && now - last.at < TWIN_FOR ? last.count : 0;
    const goesOn = whole && follows(record, last.apart);                       // 이 글이 그 사본의 글을 이어 쓴 것이다
    let made = twinOf(record, LABEL[why]), reuse = goesOn || (whole && count >= most);
    // 앞의 모습은 그 사본의 버전 기록에 남는다. 남기지 못했는데 이어 쓴 것도 아니면 새 사본을 만든다.
    if (reuse) reuse = await host.keep(there) !== false || goesOn;
    if (reuse) {
      made = { ...made, id: there.id, revision: (there.revision || 0) + 1, updatedAt: Math.max(made.updatedAt, there.updatedAt + 1) };
      reuse = await store.putDesignIf(made, there);
    }
    const twin = reuse || await store.putDesign(twinOf(record, LABEL[why]));
    twins.set(key, { id: twin.id, updatedAt: twin.updatedAt, at: count ? last.at : now, count: reuse ? count : count + 1, of: record.updatedAt, apart: apartOf(record, ours) });
    host.took(twin);
    if (host.mine(twin)) owed.set(record.id, twin.id);
    return twin;
  }
  /**
   * 이 기기의 것(record)을 다른 것(by)으로 덮기 전에 부른다: 버전 기록에 남기고, 남기지 못하면 사본으로 남긴다. 그것도 못 하면 오류를 낸다(그러면 덮지 않는다).
   * 기록에 남겼으면 참. why: 사본에 붙일 이름 · reason: 버전 기록에 적을 까닭 · told(사본): 사본으로 남겼다고 알린다
   */
  async function saveBefore(record, by, why = 'before', reason = 'pulled', told = (twin) => host.told(record.id, twin, why === 'mine' ? 'here' : why)) {
    if (await host.keep(record, reason) !== false) return true;
    if (!sameContent(record, by)) told(await aside(record, why, by));
    return false;
  }
  /**
   * 사람이 고른 것(온바탕 파일 · 계정에서 가져온 것)으로 이 기기의 것을 바꿔 적는다. 없던 것이면 새로 적는다.
   * 저장소의 것이 방금 남긴 바로 그 판일 때만 덮는다. 그사이 바뀌었으면(계정에서 받았다 · 다른 창이 저장했다) 그것도 남기고 다시 한다.
   */
  async function replace(record, reason = 'pulled', told) {
    for (let i = 0; i < TRIES; i++) {
      const there = await store.getDesign(record.id).catch(() => null);          // 읽을 수 없는 그림은 없는 것으로 보고 되살린다
      if (there) await saveBefore(there, record, 'before', reason, told);
      const kept = await store.putDesignIf(record, there);
      if (kept) return kept;
    }
    throw Error('STORE_BUSY');
  }
  /** 그림을 계정에 올리기 직전에 부른다(sync.js createPusher 의 ready): 사본이 쓰는 파일이 계정에서 치워지기 전에 사본부터 올린다. 못 올리면 오류를 낸다. */
  async function twinFirst(record) {
    const id = owed.get(record.id);
    if (!id) return;
    const twin = await store.getDesign(id).catch(() => null);
    // 계정이 사본을 받아 주지 않으면(둘 수 있는 수가 찼다) 본래 그림은 그대로 올린다: 사본은 이 기기에 있고, 다음에 맞출 때 다시 올려 본다.
    if (twin && !(await host.sent(twin))) throw Error('TWIN_NOT_SENT');
    if (owed.get(record.id) === id) owed.delete(record.id);
  }

  const waitFor = (O, ms = again) => { clearTimeout(O.waiting); O.waiting = setTimeout(() => { settle(O).catch((error) => console.warn(error)); }, ms); };
  /** 이 기기의 저장소에 다른 곳에서 온 새것이 있다고 적어 두고, 할 수 있으면 곧 바꿔 끼운다. */
  function mark(O, why, ms = Math.min(120, again)) {
    if (why === 'window' && !windows) return;
    if (O.behind !== 'device') O.behind = why;
    waitFor(O, ms);
  }
  async function settle(O) {
    const left = () => O.closed || host.current() !== O;
    // 바꿔 끼우기 전에 나갔다. 이 창에서 저장한 글이 덮였는지만 본다.
    if (O.behind && left()) { await guardLate(O.record.id); return; }
    if (O.putting) await O.putting;
    if (!O.behind || left()) return;
    if (!host.free(O)) { waitFor(O); return; }
    // 읽는 동안 이 창에서 저장을 시작했으면(putting 이 바뀐다) 읽은 것은 옛것이다. 저장이 알아서 가리므로 여기서는 물러난다.
    const id = O.record.id, basis = O.persistedRecord, putting = O.putting, stored = await store.getDesign(id);
    const still = () => O.behind && !O.closed && host.current() === O && O.record.id === id && O.persistedRecord === basis && O.putting === putting;
    if (!still()) { if (O.behind) waitFor(O); return; }
    if (!stored || same(stored, basis)) { O.behind = ''; return; }
    if (!host.free(O)) { waitFor(O); return; }
    const why = O.behind;
    const news = latest.get(id);
    let onTop = grown(stored, basis), logged = same(news, stored) && !!news.logged;       // 계정에서 받을 때 이미 남겼다(bring)
    if (!onTop && !sameContent(stored, basis)) {
      // 저장소가 알림보다 먼저 바뀌어 보일 수 있고, 이 창의 것을 덮은 창이 그것을 사본으로 남기고 다시 알려 줄 수도 있다(rescue).
      // 한 번 기다려 보고, 그래도 모르면(멈춰 있던 창이라 알림을 놓쳤다) 차례 번호로 본다.
      if (O.unsure?.key !== keyOf(stored)) O.unsure = { key: keyOf(stored), at: Date.now() };
      const left = O.unsure.at + again - Date.now();
      if (left > 0) { waitFor(O, left); return; }
      if (onTop === undefined && (onTop = (stored.revision || 0) > (basis?.revision || 0))) {
        // 번호가 앞선다고 이 창의 글이 그 안에 있다는 뜻은 아니다(가져온 자료 · 새 판이 나오기 전부터 열려 있던 창). 바꾸기 전에 이 창의 것을 버전 기록에 남긴다.
        // 이름이 다르면 사본으로 남긴다: 기록에서 되돌려도 이름은 지금 것 그대로라, 이 창에서 고친 이름을 되찾을 수 없다.
        logged = sameName(stored, basis) && await host.keep(basis, why === 'device' ? 'pulled' : 'window') !== false;
        if (!logged) onTop = false;        // 기록에 남기지 못했으면 아래에서 사본으로 남긴다. 그것도 못 하면 바꾸지 않는다
        if (!still()) { if (O.behind) waitFor(O); return; }
        if (!host.free(O)) { waitFor(O); return; }
      }
    }
    if (!onTop && !sameContent(stored, basis)) {
      // 저장소의 것에는 이 창에서 저장한 글이 없다. 바꿔 끼우기 전에 이 창의 것을 사본으로 남긴다(남기지 못하면 바꾸지 않는다).
      const twin = await aside(basis, 'here', stored);
      lately.delete(id);
      host.told(id, twin, 'own');
      if (!still()) { if (O.behind) waitFor(O); return; }
      if (!host.free(O)) { waitFor(O); return; }
    }
    O.behind = '';
    host.swap(O, stored, why, logged);
  }

  /** 다른 곳의 것이 저장소에 있을 수 있을 때 적는 길. 있으면 사본으로 남긴 다음에 적는다. 남기지 못하면 오류를 내고 적지 않는다. */
  async function over(O, record) {
    for (let i = 0; i < TRIES; i++) {
      const why = O.behind || 'window';
      O.behind = '';
      try {
        while (O.owing?.length) { host.told(record.id, await aside(O.owing[0], whyOf(O.owing[0]), record), whyOf(O.owing[0])); O.owing.shift(); }
        // 저장소의 것이 망가져 읽을 수 없으면(브라우저가 따로 둔 파일이 지워졌다) 없는 것으로 보고 적는다. 이 창에 있는 글이라도 남긴다.
        const there = await store.getDesign(record.id).catch((error) => { if (error?.name === 'NotReadableError') return null; throw error; });
        if (there && !same(there, O.persistedRecord) && !sameContent(there, record)) host.told(record.id, await aside(there, why, record), why);
        const kept = await store.putDesignIf({ ...record, revision: Math.max(record.revision || 0, (there?.revision || 0) + 1) }, there);
        if (kept) { remember(kept, there); O.record.revision = Math.max(O.record.revision || 0, kept.revision); return kept; }
        O.behind ||= why;              // 읽고 적는 사이에 다른 창이 또 저장했다: 다시 읽는다
      } catch (error) { O.behind ||= why; throw error; }
    }
    throw Error('STORE_BUSY');
  }
  const whyOf = (record) => (same(latest.get(record.id), record) ? latest.get(record.id).why : 'window');
  /** 곧바로 적으면서 덮은 것(there)을 사본으로 남긴다. 남기지 못하면 쥐고 있다가 다음 저장 때 남기고, 이번 저장은 실패로 알린다. */
  async function rescue(O, there, kept) {
    if (comesFrom(kept, there) || sameContent(there, kept)) return;
    const why = whyOf(there);
    try { host.told(kept.id, await aside(there, why, kept), why); }
    catch (error) { O.behind ||= 'window'; (O.owing ||= []).push(there); throw error; }
    remember(kept, there); store.tellAgain?.(kept, there);          // 덮인 창에 알린다: 여기서 사본을 남겼다
  }
  /**
   * 이 창의 것을 이 기기에 적는다. 적은 것을 돌려준다(O.persistedRecord 도 바꿔 둔다).
   * 보통은 곧바로 적는다(창을 닫는 순간의 저장도 남게). 다른 곳의 것이 얽혀 있으면 앞의 저장이 끝난 뒤에 비교해 보고 적는다.
   */
  function write(O, record) {
    const queued = !!(O.behind || O.keeping), after = O.issued || O.persistedRecord;
    if (!queued) { remember(record, after); O.issued = { updatedAt: record.updatedAt, revision: record.revision }; }
    const issued = O.issued;
    let under = null;
    const job = (queued ? Promise.resolve(O.putting).then(() => over(O, record)) : store.putDesign(record, after, windows ? (there) => { under = there; } : null))
      .then(async (kept) => {
        O.persistedRecord = structuredClone(kept);
        latest.set(kept.id, { updatedAt: kept.updatedAt, revision: kept.revision, why: 'window' }); holdLately(O.persistedRecord, 'here');
        if (under) await rescue(O, under, kept);
        return kept;
      });
    if (queued) { O.keeping = (O.keeping || 0) + 1; O.queued = record; }
    const done = () => { if (queued) { O.keeping -= 1; if (O.queued === record) O.queued = null; } else if (O.issued === issued) O.issued = null; };
    O.putting = job.then(done, done);  // 나갈 때 이 저장이 끝났는지 기다릴 수 있게 둔다
    return job;
  }

  /**
   * 그림을 막 열었다. 저장소에서 읽고 화면을 여는 사이에 들어온 것이 있으면(다른 창의 저장, 계정에서 받은 것) 그때는 열어 둔 창이 없어 아무도 표시하지 못했다.
   */
  function opened(O) {
    const last = latest.get(O.record.id);
    if (last && !same(last, O.persistedRecord)) mark(O, last.why, 0);
  }

  const openOf = (id) => { const O = host.current(); return O && !O.closed && O.record.id === id ? O : null; };
  /**
   * 계정에서 받은 것(record)을 이 기기에 적는다. 저장소의 것이 아직 basis 일 때만 적고, 그사이 바뀌었으면 적지 않고 null 을 돌려준다.
   * 덮기 전의 모습은 버전 기록에 남긴다(saveBefore). 마침 열어 둔 그림이면 화면도 바꿔 끼운다(고치던 중이면 저장할 때 둘 다 남긴다).
   */
  async function bring(record, basis) {
    // 이 기기의 것이 계정과 맞춘 판이면 받는 것이 그 뒤에 이어 쓴 것이라, 기록에 남기지 못해도 잃는 글이 없다. 모르면 사본으로라도 남긴다.
    const known = !!basis && host.ledger()?.base(record.id) === Math.round(basis.updatedAt);
    const logged = !!basis && (known ? await host.keep(basis) !== false : await saveBefore(basis, record, 'mine'));
    let O = openOf(record.id);
    if (O) { O.behind = 'device'; if (O.putting) await O.putting; }   // 적기 전에 표시한다: 이제부터의 저장은 비교해 보고 적는다
    let saved;
    try { saved = await store.putDesignIf(record, basis); }
    catch (error) { O = openOf(record.id); if (O?.behind === 'device') { O.behind = ''; mark(O, 'window'); } throw error; }     // 적지 못했다: 다음에 다시 받게 표시를 푼다
    if (saved) latest.set(saved.id, { updatedAt: saved.updatedAt, revision: saved.revision, why: 'device', logged });
    if (saved && basis) { remember(saved, basis); holdLately(saved, 'device'); }
    if (saved) host.cancel(record.id);                                  // 기다리던 올리기는 받기 전의 것이다
    O = openOf(record.id);
    if (O && saved) mark(O, 'device');
    else if (O && O.behind === 'device') { O.behind = ''; mark(O, 'window'); }
    return saved;
  }

  /**
   * 첫 화면에서 맞추며 받은 것을 적는다(bring 과 같다). 열어 둔 그림인데 창(퀴즈 넣기 같은)을 열었거나 발표 중이면 적지 않고 null 을 돌려준다. 닫은 다음에 다시 본다.
   */
  function take(record, basis) {
    const O = openOf(record.id);
    if (!O || O.dirty || host.free(O)) return bring(record, basis);
    lookLater(O);
    return Promise.resolve(null);
  }

  /** 올리려는데 계정의 것이 내가 아는 판이 아니다: 계정의 것을 받아 사본으로 두 곳에 남기고 장부에 적는다. 그다음에 올리기(sync.js)가 다시 올린다. */
  async function clash(record) {
    const sync = host.sync(), ledger = host.ledger(), id = record.id;
    const found = await sync.stamp(id);
    if (!found || found.deleted) return;                               // 다른 기기에서 지운 그림: 여기서 고치고 있으니 다시 올린다
    // 이 기기에서 올린 판이면(답을 받지 못했거나 · 다른 창이 올렸거나 · 장부가 없던 그림) 사본을 남기지 않고 장부에만 적는다.
    const at = Math.round(found.updatedAt);
    const known = ledger.get(id);
    let ours = knownIn(known, at);
    if (!ours && !(known?.[0] > 0)) back(record, (k) => (ours ||= !!k && Math.round(Number(k.split(':')[0])) === at));
    if (ours || Math.round((await store.getDesign(id))?.updatedAt || 0) === at) { ledger.settle(id, at); return; }
    const other = cleanRecord(await sync.load({ id, updatedAt: found.updatedAt, listed: true }));
    if (!other || other.id !== id) throw Error('ACCOUNT_LOAD');
    if (!sameContent(other, record)) {
      host.told(id, await aside(other, 'device', record), 'device');
      await twinFirst(record);
    }
    ledger.settle(id, other.updatedAt);
  }

  /**
   * 열어 둔 그림이 다른 곳에서 바뀌었는지 본다: 이 기기의 저장소는 늘, 계정은 간격(gap)을 두고 한 번씩.
   * 창으로 돌아올 때 · 그림을 열 때 · 인터넷이 다시 이어졌을 때 부른다. 주기적으로 묻지 않는다.
   */
  async function look(O, { force = false } = {}) {
    if (!O || O.closed || O.looking || host.current() !== O || !O.saved) return;
    O.looking = true;
    try {
      const id = O.record.id, here = () => host.current() === O && !O.closed && O.record.id === id;
      if (O.putting) await O.putting;
      if (windows) {
        const raw = await store.readRaw(id);
        if (!here()) return;
        if (raw && !same(raw, O.persistedRecord)) { mark(O, 'window', 0); return; }
      }
      const sync = host.sync(), ledger = host.ledger();
      if (!ledger || typeof sync?.stamp !== 'function' || O.co || !host.mine(O.record)) return;
      if (!force && Date.now() - (O.lookedAt || 0) < host.gap()) return;
      O.lookedAt = Date.now();
      const found = await sync.stamp(id);
      if (!here() || !found || found.deleted) return;
      const at = Math.round(found.updatedAt), basis = O.persistedRecord, known = ledger.get(id);
      if (known ? knownIn(known, at) : at <= Math.round(basis.updatedAt)) { if (!known && at === Math.round(basis.updatedAt)) ledger.settle(id, at); return; }
      if (O.dirty || O.behind || O.keeping || host.holds(id)) return;  // 고치던 것이 있다: 올릴 때 가려진다(clash)
      if (known && Math.round(basis.updatedAt) !== known[0]) { host.queue(basis); return; }      // 올리지 못한 것이 있다: 올리면서 가려진다
      // 창(퀴즈 넣기 같은)을 열었거나 발표 중이면 받지 않는다. 그 창은 열 때의 판에 대고 저장하므로, 저장소의 것이 바뀌면 적은 것을 넣지 못한다. 닫은 다음에 다시 본다.
      if (!host.free(O)) { lookLater(O); return; }
      let release = host.hold(O), freed = false;
      const letGo = setTimeout(() => { freed = true; release(); }, holdFor);
      try {
        const full = cleanRecord(await sync.load({ id, updatedAt: at, listed: true }));
        if (!full || full.id !== id) throw Error('ACCOUNT_LOAD');
        if (O.putting) await O.putting;
        await ledger.alone(id, async () => {
          // 받는 사이에 고쳤거나 올렸으면 적지 않는다
          if (!here() || O.dirty || O.timer || O.persistedRecord !== basis || (known && ledger.base(id) !== known[0])) return;
          // 오래 걸려 화면을 풀어 준 사이에 창을 열었거나 발표를 시작했으면 적지 않는다(위와 같은 까닭). 아니면 적는 동안만 다시 멈춰 둔다.
          if (freed) { if (!host.free(O)) { lookLater(O); return; } release = host.hold(O); }
          clearTimeout(letGo);
          const saved = await bring(full, basis);
          if (!saved) return;
          ledger.settle(id, full.updatedAt);
          host.took(saved);
        });
      } finally { clearTimeout(letGo); release(); }
      await settle(O);
    } finally { O.looking = false; }
  }

  /** 화면을 바꿔 끼울 수 있게 되면 계정을 다시 본다. 기다리는 동안 서버에는 묻지 않고, 고치기 시작했으면 그만둔다(올릴 때 가려진다). */
  let later = 0;
  function lookLater(O) {
    clearTimeout(later);
    later = setTimeout(() => {
      if (O.closed || host.current() !== O || O.dirty || O.behind || O.keeping) return;
      if (host.free(O)) look(O, { force: true }).catch((error) => console.warn(error)); else lookLater(O);
    }, again);
  }

  const stop = windows ? store.onStored((note) => {
    const O = openOf(note.id);
    remember(note, note.after);
    latest.set(note.id, { updatedAt: note.updatedAt, revision: note.revision, why: 'window' });
    if (O) { if (!same(note, O.persistedRecord)) mark(O, 'window'); } else if (lately.has(note.id)) setTimeout(() => { guardLate(note.id).catch((error) => console.warn(error)); }, again);
  }) : () => {};
  /** 이 창이 방금 적고 떠난(또는 첫 화면에서 받아 적은) 그림을 다른 창이 모르고 덮었는데 사본도 남기지 않았으면(그 창이 닫혔다) 여기서 남긴다. */
  async function guardLate(id) {
    const held = lately.get(id), O = openOf(id);
    if (!held || (O && same(O.persistedRecord, held.record))) return;      // 아직 그 판을 열어 두고 있으면 settle 이 한다
    const { record, why } = held, stored = await store.getDesign(id);
    if (!stored || same(stored, record) || grown(stored, record) !== false || sameContent(stored, record) || lately.get(id) !== held) return;
    lately.delete(id);
    host.told(id, await aside(record, why, stored), why === 'here' ? 'own' : why);
  }
  return { settle, mark, write, bring, take, opened, from, remember, saveBefore, replace, ready: twinFirst, clash, look, stop: () => { stop(); clearTimeout(host.current()?.waiting); clearTimeout(later); } };
}
