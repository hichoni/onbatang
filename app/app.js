// 미니캔 앱: 내 그림들 → 새 그림 → 꾸미기(그림의 모양은 꾸미는 화면에서 언제든 바꾼다) → 그림·영상 파일로 내려받기.
// 편집기는 모듈(src/)의 것을 쓴다. 그림은 기기에 저장하며, 선택적 계정/AI-G 연결은 호스트가 제공한다.
// 들여 쓰는 곳은 startMinican({ fonts, titleFont, storage, onView, brand, sync })로 시작한다(index.html 이 그 예다).
// 화면의 짜임: 첫 화면(소개·새로 만들기 + 템플릿 + 내 그림), 편집 화면(상단 문서·도구, 그 아래 고른 조각의 속성 줄, 가운데 캔버스, 맨 아래 장 목록).
//             편집 화면은 창을 채우고, 좁은 화면에서는 장 목록·속성·삽입 칸을 필요할 때 연다(app.css).
import { el, toast, hideToast, openModal, closeModal } from './ui.js';
import { onbatangLogo,gaiOwl } from './brand.js';
import { onbatangLoading,deferredOnbatangLoading } from './loading.js';
import {bindFilmstrip,bindPageStrip,revealTile,stripScroll,setStripScroll} from './filmstrip.js';
import {bindSlideDrop, guardedHtml} from './slide-drop.js';
import {documentMenu,bindEditorWorkspace} from './editor-workspace.js';
import {bindCanvasView} from './canvas-view.js';
import {orderPages,movePage} from './page-order.js';
import {createLocalPalettes} from './palettes.js';
import {newId,legacyId,cleanSize,nameTexts,SEAT_WORD,slideNotes,slideDur,shownTopics,cleanTopic,TOPIC_LIMIT,DUR_LIMIT} from '../src/document.js';
import {newPixelActivity,pixelArtCover,pixelArtResult} from '../src/pixel-art.js';
import {mountPixelArt,createPixelArtSetup,pixelArtImage} from './pixel-art.js';
import {photoStudySetup,studyBitmap} from './photo-study.js';
import {quizCover,createQuizBoard,quizzesFromAnswer} from '../src/quiz.js';
import {createQuizSetup,mountQuiz} from './quiz.js';
import {wallCover} from '../src/wall.js';
import {createWallSetup,mountWall} from './wall.js';
import {createHtmlLesson} from './html-lesson.js';
import {htmlFlowPages} from './html-lesson-flow.js';
import {designToHtmlFlow} from '../src/export.js';
import {fitTables,growTables} from '../src/table-fit.js';
import {fitRooms} from '../src/text-fit.js';
import {cleanItems, shaped} from '../src/model.js';
import {activityDefinitionHash} from './lesson-results.js';
import {openLessonResults} from './lesson-results-ui.js';
import {cleanGaiActivity,gaiAppCover,gaiAppResult} from '../src/gai-app.js';
import {mountGaiApp} from './gai-app.js';
import {createShowTools} from './show-tools.js';
import {startVoice,canRecordVoice,voiceSlides} from './voice-record.js';
import {spokenNotes} from './show-keys.js';
import {webFrame, liveWebBoxes} from '../src/render.js';
import {createHtmlWorkspace, editHtmlText} from './html-workspace.js';
import {connectHtmlPresentation} from '../src/html-presentation.js';
import {blockedSite, webHost} from '../src/web.js';
import {PRINT_LAYOUTS,PRINT_EDGES,printHtml,cardSheet,cardPixels} from './print.js';
import {printCards} from './print-cards.js';
import { BLANK_PAPERS } from './doc-layouts.js';
import { deckOf, BLANK_POSTERS } from './layouts.js';
import { plansFor } from './fit-page.js';
import { sourcesOf, refitDeck, sameSlides } from './refit.js';
import { loadFonts } from './deck-fit.js';
import {encodeGif,GIF_LIMITS} from './gif.js';
import {findText,replaceText} from './find-replace.js';
import {parseOutline,outlineSlides,outlineFromAnswer,drawingText,OUTLINE_STYLES} from './outline.js';
import { pollResultPage } from './poll-result.js';
import {ONBATANG_VERSION} from './version.js';
import {createGaiMaker,gaiLessonContext} from './gai-maker.js';
import {createAiHelper} from './ai-helper.js';
import {listAiTasks} from './ai-draft-store.js';
import {aiProgress} from './ai-progress.js';
import {createStoryAuthor,storyAuditView} from './story-author.js';
import {emptyAiPage,insertAiPages} from './ai-insert.js';
import {createStoryPhotoManager} from './story-photos.js';
import {createStoryBoard} from './story-board.js';
import {editCost,editStamp,pageStamp,samePages} from './ai-edits.js';
import {
  createEditor, designView, designToBlob, designToCanvas, configure, settings, reshapeItems, layoutList, layoutItems, icon, cleanDesign, hasMotion, playDesign, playTransition,
  COMBOS, TRANSITIONS, designsToVideo, canMakeVideo, canFilmScenes, filmPlan, readCheck, READ, liveBackdrops, leaveLooks, morphs, MAX_FILM_SECONDS, videoSize, STAYS, DEFAULT_STAY, scenePlayer, dropScene, sceneUrl, sceneBlob, youTubePlayers,
  fontList, textLimit, planMotion, registerFonts,
} from '../src/index.js';
import { ONBATANG_FONTS } from './fonts.js';
import { listFileFonts, putFileFont, fontEntry, readFontAsset } from './file-fonts.js';
import { HERO_ART, HERO_VIEW } from './hero-art.js';
import { startTour, stopTour, tourSeen, markTourSeen, HOME_STEPS, EDITOR_STEPS, NEWS_STEPS, NEWS_KEY } from './tour.js';
import { WHATS_NEW, latestFeature, hasUnseenFeatures, markFeaturesSeen } from './whats-new.js';
// 브라우저가 녹화한 WebM 에는 길이가 적혀 있지 않다. 영상 내려받기에 "길이 적어 넣기"를 쓴다.
import { fixWebmBlob } from './webm.js';
// 영상 장면을 카메라로 찍을 때 쓰는 카메라(찍기 · 멈추기 · 앞뒤 카메라 바꾸기).
import { createCamera, canRecord } from './camera.js';
import {
  RATIOS, DEFAULT_RATIO, NOTES_OPEN_KEY, MAX_DESIGNS, MAX_SLIDES, MAX_NAME, EXPORT_SIZES, exportSizesFor, isBanner, DEFAULT_EXPORT, EXPORT_KEY, VIDEO_SIZES, DEFAULT_VIDEO, exportSize, isPaper, cardPaper, ratioOf, ratioName, presetOf, newRecord, nextNumber,
  isBlank, fileName, whenText, sortRecords, homeEntries, cloudEntries, cleanListed, arrangeEntries, createdOf, HOME_SORTS, HOME_KINDS, addSlide, copySlide, removeSlide, moveSlide,
  libraryOf, dropPhoto, slideMotion, slideVideo, slideExtra, hasVideo, deckVideos, deckVoices, unusedVideos, cleanBrand, cardOf, isCard, pagesOf, videosOf, voicesOf,
  migrateRecord, cleanRecord, aspectOf, canvasRatioOf, copyRecord, withSlideMotion, recordWeight, partFits,
} from './designs.js';
import { saveVideo, listVideos, removeVideos, placeVideo, ownVideos } from './videos.js';
import { saveVoice, loadVoice, listVoices, removeVoices, ownVoices } from './voices.js';
import { moveToTrash, restoreRecords, listTrash, readTrashed, dropTrash, sweepTrash, shownRows } from './trash.js';
import { openTrashPanel, askWithoutTrash } from './trash-panel.js';
import { openStylePanel } from './style-panel.js';
import { carryMarks, hasMarks, isMark, numberPages, reseatMarks, withoutCount } from './page-marks.js';
import { goesToPage, goIndex } from '../src/go.js';
import { liveLinks, goNode, openAddress, watchGo } from '../src/go-live.js';
import { openMyTemplates } from './my-templates-panel.js';
import { freshSlides, listTemplates, readTemplate, readTemplateCover, saveTemplate } from './my-shelf.js';
import { zipStore } from './zip.js';
import { createPptx } from './pptx.js';
import { htmlTooBig, listDesigns, listCards, getDesign, putDesign, putDesignIf, replaceDesignIfUnchanged, replaceDesignsIfUnchanged, removeDesign, setStorageName, storageName, listDesignIssues, designIds, getOriginalDesign, sameStamp } from './store.js';
import { setupApp, sheetOf, useFonts, photoToData } from './setup.js';
import { applyMotionSet, createMotionSequence, MOTION_SETS } from './motion-sets.js';
import {WATER_PHASE,WATER_TIME} from '../src/water-phase.js';
import { openMotionSetPanel } from './motion-set-panel.js';
import {openSlideFlowPanel} from './slide-flow-panel.js';
import {flowState,withFlow} from '../src/slide-flow.js';
import { COLLECTIONS, createCollectionSlides } from './design-collections.js';
import { questionEffect,steppedEffect } from '../src/effect-assets.js';
import { stepOpenQuestion,cinemaRemoteState,panelMark } from '../src/effect-player.js';
import { withoutCinemaNotes } from '../src/cinema-layout.js';
import { addVersion, listVersions, packRecord, readVersion, dropHistory, pruneHistory, moveHistory, restoredRecord, whenLabel, HISTORY_REASONS, HISTORY_GAP } from './history.js';
import { mergeAccount, takeListed, createPusher, createLedger, twinOf, syncsRecord } from './sync.js';
import { createTwoPlaces } from './two-places.js';
import { createLeaveDrafts } from './leave-drafts.js';

let app = null;
let onView = () => {};
let resumeOpen = false;       // 새로 고침한 뒤 꾸미던 그림을 다시 열지(startMinican 의 resume)
let onBrandClick = null;
let importAction = null;
let materialAction = null;
let lessonAction = null;
let accountAction = null;
let shareAction = null;
let linkManagerAction = null;      // 계정의 모든 공유 링크를 첫 화면에서 관리한다(자료를 열거나 다시 올리지 않는다).
let copyAction = null;             // 내보내기의 "링크 공유": 받은 사람이 링크를 열어 자기 브라우저에 사본을 받아 고친다(GBE-AI Lab 회원만 만든다). 호스트가 맡는다.
let copyLink = null;               // 공용 온바탕: 복사 링크(?copy=코드)를 받는 곳(app/copy-link.js). 없으면 링크를 열지 않는다.
let showRemote = null;             // 발표의 휴대폰 리모컨(호스트가 연결 · QR 을 맡는다). 없으면 단추도 없다.
let showAudience = null;           // 발표의 실시간 질문 · 반응(호스트가 연결 · QR · 질문 판을 맡는다). 없으면 단추도 없다.
let showFollow = null;             // 발표의 함께 보기(참가자 휴대폰이 보기 링크로 발표를 따라온다. 호스트가 링크 · QR · 통로를 맡는다). 없으면 단추도 없다.
let wallAction = null;             // 한바탕 장(호스트가 한바탕 만들기 · 목록 · 발표의 실시간 판을 맡는다, app/wall.js). 없으면 넣기 단추가 없고 발표는 표지만 보인다.
let coEdit = null;                 // 같이 고치기의 통로 { open(code) → { send, on, close, qr? }, link?(code) }(app/co-edit.js). 없으면 단추도 없다.
let accountBridge = null;          // 공용 온바탕: GBE-AI Lab 계정으로 이어 쓰기(연결 창 주소 등). 계정 저장(sync)이 있으면 쓰지 않는다.
let bridge = null;
let accountHome = null;
let cloudAction = null;   // 호스트의 "내 클라우드"(계정에 백업한 자료). 첫 화면에 따로 둔다.
let materialNavigation = null;
let appMaker = null;
// 들여쓰기(embed.html): 다른 앱이 부른 온바탕. { done(id), close() } — 위 막대가 "닫기" · "다 했어요"가 되고, 첫 화면 · 모양 바꾸기 · 발표 · 내려받기 · 영상 · 카메라가 없다.
let embedMode = null;
let activityAuthoring = false; // Host opt-in; playback/result saving never depends on this.
let presentationAction = null; // Authenticated host owns AI, billing and Studio.
let colorPalettes=null;
let brand = null;                // 들여 쓰는 곳의 표시 { name, logo } (없으면 표시하지 않는다)
let sync = null;                 // 들여 쓰는 곳의 계정 저장(sync.js). 없으면 이 기기에만 저장한다
let pusher = null;
let ledger = null;               // 계정과 마지막으로 맞춘 판을 적어 두는 장부(sync.js createLedger)
let places = null;               // 같은 자료를 두 곳에서 열었을 때(two-places.js)
const accountFor = record => !!pusher && syncsRecord(sync, record);
const SAVE_DELAY = 500;       // 마지막으로 고친 뒤 이만큼 지나면 이 기기에 저장한다(ms)
const S = {
  phase: 'boot',              // 'boot'(그림을 읽는 중) · 'home'
  list: null,                 // 내 그림들(null 이면 불러오는 중)
  trash: [],                  // 휴지통의 가벼운 줄들(trash.js). 첫 화면은 몇 개인지만 보여 준다
  open: null,
  error: '',                  // 이 창에서는 기기에 저장할 수 없다
  account: '',                // 계정과 맞추기: '' · 'syncing' · 'ok' · 'bad'
  pulling: null,              // 계정에서 그림을 받는 중이면 { done, total }
  cloud: [],                  // 계정에만 있는 그림들(목록만 받았다, designs.js 의 cleanListed). 고르면 그때 내려받는다
};
let homeRail = null;
/** 지금 무슨 화면인지 적어 둔다(app.css 가 이것을 보고 짜임을 바꾼다): 'home' · 'edit'. 들여 쓰는 곳에도 알린다(onView). */
function setView(view) {
  stopTour();
  if (view !== 'home' && homeRail) {
    startScroll = homeRail.track.scrollLeft;
    homeRail.dispose();
    homeRail = null;
  }
  app.dataset.view = view;
  document.body.classList.toggle('cv-editing', view === 'edit');
  document.documentElement.classList.toggle('cv-editing', view === 'edit');      // 꾸미는 동안에는 당겨서 새로 고침이 되지 않게(app.css)
  try { onView(view); } catch (ex) { console.warn(ex); }
}
// 꾸미는 화면이 창을 꽉 채우는 앱 짜임인지(app.css 의 넓은 화면 조건과 같다). 아니면 위에서 아래로 쌓인다.

// ---------- 움직임: 화면이 바뀔 때 뚝 끊기지 않게 ----------
// 움직임을 줄이도록 설정한 기기에서는 아무것도 움직이지 않는다(바로 바뀐다).
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)');
let moving = false;           // 화면을 넘기는 중(그동안은 또 넘기지 않는다)
let moveNo = 0;
/**
 * 화면을 통째로 바꾼다(첫 화면 ↔ 꾸미는 화면). 브라우저가 할 수 있으면 앞 화면에서 뒤 화면으로 부드럽게 넘긴다(View Transitions).
 * kind: 'open'(그림을 연다) · 'close'(목록으로 돌아간다) · 'page'(그 밖). 어떻게 움직이는지는 app.css 에 있다.
 * from: 앞 화면에서 뒤 화면의 그림으로 이어질 작은 그림(목록의 그 그림이 커지면서 꾸미는 화면의 그림이 된다).
 */
function transit(update, kind = 'page', from = null) {
  if (!document.startViewTransition || CALM.matches || document.visibilityState !== 'visible') { update(); return; }
  const root = document.documentElement;
  const no = ++moveNo;
  const done = () => {
    if (no !== moveNo) return;             // 그 사이 다른 화면으로 또 넘어갔다: 그쪽이 치운다
    delete root.dataset.cvMove;
    for (const n of document.querySelectorAll('.cv-moving')) n.classList.remove('cv-moving');
  };
  moving = true;
  root.dataset.cvMove = kind;
  if (from) from.classList.add('cv-moving');
  let move = null;
  try {
    move = document.startViewTransition(() => {
      try { update(); } catch (ex) { console.error(ex); throw ex; } finally { moving = false; }
    });
  } catch (ex) {
    console.warn(ex);                      // 넘기기를 시작하지 못했으면 그냥 바꾼다
    moving = false;
    done();
    update();
    return;
  }
  move.ready.catch(() => {});              // 넘기기를 건너뛰어도(창이 가려지는 등) 화면은 바뀐다
  move.finished.then(done, done);
}
/** 화면의 한 조각이 바뀌었을 때 살짝 움직여 보여 준다(끝나면 흔적이 남지 않는다). */
function ease(node, frames, ms = 220) {
  if (!node || !node.animate || CALM.matches) return;
  node.animate(frames, { duration: ms, easing: 'cubic-bezier(.2, .7, .2, 1)' });
}
/** 그림이 바뀌었다: dir 1 이면 오른쪽에서, -1 이면 왼쪽에서 들어오고, 0 이면 제자리에서 나타난다. */
const slideIn = (node, dir = 0) => ease(node, [
  { opacity: dir ? 0 : 0.3, transform: dir ? `translateX(${dir * 24}px)` : 'scale(.985)' },
  { opacity: 1, transform: 'none' },
]);
const stageCard = (O) => O.editor.stage.querySelector('.fe-card');
// 단추에 쓰는 작은 그림: 편집기 모듈의 아이콘 한 세트를 화면 전체가 함께 쓴다(src/icons.js. 선 그림, 글자 색을 따라간다).
const ic = (name) => icon(name, 'cv-ic');
/** 단추의 속: 작은 그림 + 글. 글만 바꿀 때는 relabel 을 쓴다(작은 그림은 그대로 둔다). */
const face = (icon, text) => [ic(icon), el('span', { class: 'cv-lbl', text })];
const labelOf = (btn) => (btn.querySelector('.cv-lbl') || btn).textContent;
const relabel = (btn, text) => { (btn.querySelector('.cv-lbl') || btn).textContent = text; };

// 계정이 바탕 영상 파일도 옮겨 주면(sync.videoMB: 영상 한 개의 크기 한도 MB) 안내 글이 그것을 알린다. 아니면 0.
const videoMB = () => (Number.isFinite(sync?.videoMB) && sync.videoMB > 0 ? Math.round(sync.videoMB) : 0);
/** 첫 화면의 저장 안내(계정이 있으면 계정 상태). */
function accountNote() {
  if (!sync) return [el('b', { text: '이 기기에 저장돼요.' }), ' 완성한 그림은 내려받아 두세요.'];
  if (S.account === 'bad') return [el('b', { text: '계정에 연결하지 못했어요.' }), ' 이 기기에는 저장돼요. 새로 고침하면 다시 맞춰요.'];
  if (S.account === 'syncing') return S.pulling?.total
    ? [el('b', { text: `계정에서 그림을 받는 중이에요 (${S.pulling.done}/${S.pulling.total})` }), ' 받은 그림부터 바로 열 수 있어요.']
    : [el('b', { text: '계정과 맞추는 중이에요…' })];
  if (S.cloud.length) return [el('b', { text: '내 계정에 저장돼요.' }), " '계정에 있어요' 표시가 붙은 그림은 누르면 내려받아요."];
  return [el('b', { text: '내 계정에 저장돼요.' }), videoMB() ? ` 다른 기기에서도 움직임까지 그대로 열려요. 바탕 영상도 한 개 ${videoMB()}MB까지 함께 올라가요.` : ' 다른 기기에서도 열려요. 바탕에 깐 영상은 이 기기에만 있어요.'];
}
// ---------- 시작 ----------
/** 내 그림들을 이 기기에서 다시 모은다. */
// S.list 는 그림 전체가 아니라 가벼운 기록(카드: 이름 · 고친 때 · 첫 장, designs.js cardOf)이다. 그림이 많아도 첫 화면이 메모리를 조금만 쓴다.
// 그림을 열거나 복사하거나 올릴 때는 그 그림만 이 기기에서 다시 읽는다(getDesign).
async function refresh() {
  const resume = S.phase === 'boot' && resumeOpen ? readOpen() : null;
  const copyAt = S.phase === 'boot' && copyLink ? copyParam() : '';
  const coAt = S.phase === 'boot' && coEdit && !copyAt ? coParam() : '';
  S.list = null;
  render();
  const left = S.phase === 'boot' ? await drafts.recover() : [];
  if (S.phase === 'boot') await loadFileFonts();
  if (left.length) toast(`지난번에 저장하지 못한 것이 있어 "${left[0].name}"에 따로 남겨 두었어요.`, 7000);
  try {
    S.list = await listCards();
    S.error = '';
    // 휴지통을 정리하고, 이 기기에 없는 그림(다른 기기에서 지운 그림)의 버전 기록을 치운다. 읽지 못한 그림(listDesignIssues)과 휴지통에 있는 그림의 기록은 둔다.
    if (S.phase === 'boot') bootTrash([...S.list.map((r) => r.id), ...listDesignIssues().map((x) => x.id)]).catch((error) => console.warn(error));
  } catch (ex) {
    console.error(ex);
    S.list = [];
    S.error = '이 창에서는 기기에 저장할 수 없어요. 그림을 만들 수는 있지만 새로 고침하면 사라져요. 다 만들면 바로 내려받아요.';
  }
  S.phase = 'home';
  // 복사 링크로 열었으면 그 자료를 이 브라우저에 사본으로 받아 바로 연다.
  // 여는 화면을 오래 붙잡지 않게 첫 화면을 먼저 그리고, 받는 동안은 따로 진행 화면을 띄운다.
  // 방금 읽은 목록을 계정 맞추기가 그대로 쓴다(이 기기의 그림을 또 한 번 다 읽지 않게).
  const fresh = S.error ? null : S.list;
  if (copyAt) { render(); syncAccount({ fresh }); openCopyLink(copyAt).catch((error) => console.warn(error)); return; }
  // 같이 고치기 링크(?co=코드): 첫 화면을 그린 뒤 이름을 묻고 들어간다(시작한 사람의 그림을 이 기기에 사본으로 받아 함께 고친다).
  if (coAt) { render(); syncAccount({ fresh }); joinCo(coAt).catch((error) => console.warn(error)); return; }
  // 새로 고침하기 전에 꾸미던 그림이 있으면 첫 화면을 거치지 않고 그 그림 · 그 장을 다시 연다.
  const again = resume && S.list.some((r) => r.id === resume.id) ? await getDesign(resume.id).catch((error) => { console.warn(error); return null; }) : null;
  if (again && !S.open) {
    try {
      openDesign(again, false);
      if (Number.isSafeInteger(resume.at) && resume.at > 0 && resume.at < S.open.slides.length) goSlide(S.open, resume.at);
      syncAccount({ fresh });
      return;
    } catch (ex) {
      console.warn(ex);
      forgetOpen();
    }
  }
  refreshHomeLinks(true);
  render();
  syncAccount({ fresh });
}
function refreshHomeLinks(force=false){
  if(!linkManagerAction?.refresh)return;
  Promise.resolve().then(()=>linkManagerAction.refresh({force})).catch(error=>console.warn(error));
}
/** 계정이 있으면 이 기기의 그림과 계정의 그림을 맞춘다(sync.js). 첫 화면에 있을 때만 목록을 다시 그린다. */
// 한 번에 하나만 돈다(도는 중에 또 부르면 그 약속을 그대로 돌려준다).
// quiet: 새로 고침 없이 다시 맞출 때(resync). 받을 것이 생기기 전에는 '맞추는 중' 표시도, 첫 화면 다시 그리기도 하지 않고, 못 맞췄어도 표시를 바꾸지 않는다.
let syncing = null, syncedAt = 0;
function syncAccount(options) { return syncing ||= syncAccountNow(options).finally(() => { syncing = null; syncedAt = Date.now(); }); }
// fresh: 방금 읽은 이 기기의 목록(카드). 있으면 다시 읽지 않고 그것으로 맞춘다.
async function syncAccountNow({ quiet = false, fresh = null } = {}) {
  if (S.error) return;
  if (!sync) { await shareFileDecks(); return; }
  const was = S.account;
  let changed = false;
  if (!quiet) { S.account = 'syncing'; if (!S.open) render(); }
  // 받는 대로 첫 화면에 더한다. 첫 화면을 다시 그리는 것은 잠깐씩 모아서(그사이에는 받은 수만 바꾼다).
  let paint = 0;
  const got = (record, done, total) => {
    if (quiet && S.account !== 'syncing') { S.account = 'syncing'; if (!S.open) render(); }   // 받을 것이 있다: 이제부터는 보여 준다
    S.pulling = { done, total };
    if (record) upsert(record);
    if (S.open) return;
    app.querySelector('.cv-account-text')?.replaceChildren(...accountNote());
    if (record && !paint) paint = setTimeout(() => { paint = 0; if (!S.open && S.account === 'syncing') render(); }, 700);
  };
  // 계정에만 있는 그림은 목록만 받아 바로 보여 준다(내용은 고를 때 받는다).
  const cloud = (rows) => {
    const next = rows.map(cleanListed).filter(Boolean);
    const same = JSON.stringify(next) === JSON.stringify(S.cloud);
    S.cloud = next;
    if (!same && !S.open && S.phase === 'home') render();
  };
  try {
    // 이 기기의 그림은 카드로만 견준다. 계정에 올릴 그림은 그때 하나씩 읽고(get), 받은 그림은 받는 대로 목록에 더한다(got).
    // 다른 기기에서 지워 이 기기에서도 지운 그림은 목록에서 뺀다. 그래서 맞춘 뒤에 이 기기의 그림을 다시 다 읽지 않는다.
    const gone = new Set();
    const remove = async (id) => { await removeDesign(id); gone.add(id); };
    // 덮기 전의 모습은 버전 기록에 남기고, 읽은 뒤에 바뀌었으면 덮지 않는다(places.take).
    const put = (record, basis = null) => places.take(record, basis);
    const aside = (twin, label, id) => { upsert(twin); tellTwin(twin, label === '이 기기 것' ? 'here' : 'device', id); };
    const out = await mergeAccount(sync, { list: async () => fresh || listCards(), get: getDesign, put, remove, got, cloud, ledger, aside });
    changed = (out?.got || 0) + (out?.removed || 0) + (out?.twins || 0) > 0;
    S.account = 'ok';
    if (gone.size && S.list) S.list = S.list.filter((r) => !gone.has(r.id));
    // 읽을 수 없던 그림(listDesignIssues)을 계정의 것으로 덮어썼을 수 있다. 그때만 이 기기의 목록을 다시 읽어 그 알림을 고친다.
    if (out?.got && listDesignIssues().length && !S.open) S.list = await listCards();
  } catch (ex) {
    console.warn(ex);
    S.account = quiet && S.account !== 'syncing' ? was : 'bad';
  } finally {
    clearTimeout(paint); S.pulling = null;
  }
  if (!S.open && (!quiet || changed || S.account !== was)) render();
  if (S.account === 'ok') await shareFileDecks();
}
// 다시 맞추기: 다른 기기에서 고친 것을 새로 고침 없이 받는다. 첫 화면('내 그림')을 보고 있고, 마지막으로 맞춘 지 resyncGap 이 지났을 때만 한다.
// 창으로 돌아올 때(보이게 될 때 · 초점을 받을 때)와 꾸미기를 마치고 내 그림으로 돌아올 때 부른다. 서버에 주기적으로 묻지는 않는다(계정 서버의 짐을 늘리지 않게).
let resyncGap = 30000;
function resync() {
  if (!sync || S.error || S.open || S.phase !== 'home' || syncing || taking.size || Date.now() - syncedAt < resyncGap) return;
  if (document.visibilityState !== 'visible' || document.querySelector('.modal-backdrop')) return;
  void syncAccount({ quiet: true });
}
/** 계정에 다 올렸을 때 꾸미는 화면의 저장 상태를 알린다. */
function pushed(id, ok) {
  const O = S.open;
  if (!O || O.record.id !== id || !accountFor(O.record)) return;
  O.accountOk = ok;
  if (ok) O.lookedAt = Date.now();        // 방금 계정과 맞췄다
  if (O.dirty) return;
  setStatus(O, ok ? '계정에 저장했어요' : navigator.onLine === false ? '인터넷이 끊겨 계정에는 아직 올리지 못했어요 · 이 기기에는 저장됐어요' : '계정에 올리지 못했어요 · 이 기기에는 저장됐어요', ok ? 'ok' : '');
}

/** 저장소에서 읽은 것(basis)을 고쳐 적는다. 어느 판에 이어 쓴 것인지 다른 창과 계정 맞추기에 알린다. */
async function putAfter(record, basis) { const saved = await putDesign(record, basis); places?.remember(saved, basis); return saved; }

// ---------- 같은 자료를 두 곳에서(다른 창 · 다른 기기): two-places.js 가 정하고, 여기서는 화면을 바꾸고 알린다 ----------
/** 받기 전 모습을 버전 기록에 남긴다. 남겼으면(또는 이미 있으면) 참, 자리가 없으면 거짓. */
const keepPulled = (record, reason = 'pulled') => addVersion(record, reason).then(() => true, (error) => { console.warn(error); return false; });
/** 지금 화면의 그림을 다른 것으로 바꿔 끼워도 되는가: 고치던 것이 없고, 창 · 발표 · 글쓰기 · 끌기 · 녹화 · 같이 고치기를 하고 있지 않다. */
let pressing = false;
function swapReady(O) {
  if (S.open !== O || O.closed || O.dirty || O.timer || !O.saved || O.leaving || O.keeping || O.recoveryRequired || O.inlineImport || O.co || O.coBusy || O.aiWorking || O.assistBusy
    || O.activityBusy || O.motionAll || O.undoBusy || O.htmlEditing || O.htmlPresenting || moving || pressing || app.inert || hostFlush || O.editor.busy()) return false;
  // AI 가 일하는 중이거나, 받은 결과를 아직 넣지 않았다: 장이 바뀌면 그 결과를 넣을 수 없게 된다
  if (O.assist?.busy() || holdsResult(O)) return false;
  if (document.querySelector('.modal-backdrop, .cv-show, .cv-activity-config, dialog[open]')) return false;      // dialog: 차트 · 수식 · 장면 편집처럼 고른 요소에 적용하는 창
  const at = document.activeElement;
  // 칸을 벗어날 때에야 자료에 적히는 칸(그림 설명 · 선 위의 글 · 크기와 자리 숫자)에 쓰다 만 것이 있으면 바꾸지 않는다: 쓰던 것이 칸과 함께 사라진다. 커서만 남아 있으면 바꾼다.
  return !(at?.isContentEditable || (at?.matches?.('.fe-alt-input, .fe-size-exact, .fe-frame-input') && at.value.trim() !== (at.dataset.shown || '').trim()) || (at === O.nameInput && at.value !== O.record.name));
}
/** 받은 AI 결과를 아직 넣지 않았고 지금 장들에 넣을 수 있는가. 그동안에는 다른 곳에서 고친 것을 받지 않는다. */
const holdsResult = (O) => !!O.assist?.holding?.([O.record.id, O.record.revision, O.persistedRecord?.updatedAt, ...(O.materialDeck?.documents || []).map((row) => row.updatedAt)].join());
/** 화면을 이 기록으로 바꿔 끼운다(보던 장은 그대로). 되돌리기 기록은 앞의 모습에 딸린 것이라 비운다. */
function swapOpen(O, record, why, logged = false) {
  const fresh = migrateRecord(record), page = O.slides[O.at]?.id;
  clearTimeout(O.timer); clearTimeout(O.thumbTimer); O.timer = 0;
  O.editor.quiet();
  dropUndo(O);
  O.persistedRecord = structuredClone(fresh); O.record = { ...fresh }; delete O.record.slides;
  const at = fresh.slides.findIndex((d) => d.id === page);
  O.slides = fresh.slides; O.at = at >= 0 ? at : Math.min(O.at, fresh.slides.length - 1);
  O.reshaped = null; O.dirty = false; O.localOk = true; O.accountOk = null; O.nameInput.value = fresh.name;
  if (O.materialDeck) O.materialDeck.documents = O.materialDeck.documents.map((row) => (row.id === fresh.id ? structuredClone(fresh) : row));
  setupApp(fresh); markRatio(O, O.shapes); O.editor.setUploads(libraryOf(fresh.uploads, fresh.slides)); showSlide(O);
  upsert(fresh); renderStrip(O); drafts.stored(fresh);
  setStatus(O, why === 'device' ? '다른 기기에서 고친 것을 받았어요' : '다른 창에서 고친 것을 받았어요', 'ok');
  if (why === 'device' || logged) toast(`${why === 'device' ? '다른 기기에서' : '다른 창에서'} 고친 것을 받아 왔어요.${logged ? ' 받기 전 모습은 "기록"에 있어요.' : ''}`, 5000);
}
/** 양쪽에서 고쳐 사본을 남겼다고 알린다. 그 그림을 꾸미는 중이면 위에 띠로(닫을 때까지), 아니면 잠깐 알린다.
 *  why: 'window' · 'device' · 'here'(이 기기의 것이 사본이 되었다) · 'own'(이 창의 것이 사본이 되었다) · 'before'(파일이나 계정의 것으로 바꾸기 전 모습) */
function tellTwin(twin, why, id = '') {
  const O = S.open, where = ['window', 'own'].includes(why) ? '다른 창에서도' : '다른 기기에서도';
  const left = `${why === 'own' ? '이 창에서' : why === 'here' ? '이 기기에서' : '그쪽에서'} 고친 것은 "${twin.name}"에 따로 남겨 두었어요.`;
  if (O && !O.closed && id && O.record.id === id) {
    O.twinNote = `${where} 고친 자료예요. ${left}`;                       // 띠를 읽기 전에 나가면 첫 화면에서 알린다(leaveEditor)
    O.notice.replaceChildren(el('span', { text: `${where} 이 자료를 고쳤어요. ${left}` }),
      el('span', { class: 'cv-notice-tools' },
        el('button', { class: 'btn', type: 'button', dataset: { twinOpen: '' }, onClick: () => { void openTwin(O, twin.id); } }, '그것 열어 보기'),
        el('button', { class: 'btn btn-ghost', type: 'button', dataset: { twinClose: '' }, onClick: () => { O.notice.hidden = true; O.twinNote = ''; } }, '알겠어요')));
    O.notice.hidden = false;
    return;
  }
  toast(why === 'before' ? `바꾸기 전 모습은 "${twin.name}"에 따로 남겨 두었어요.` : `${where} 고친 자료예요. ${left}`, 8000);
}
async function openTwin(O, id) {
  if (S.open !== O || O.closed || O.leaving || moving || app.inert || videoBusy(O) || O.inlineImport) return;
  O.leaving = true; O.twinNote = '';
  try {
    if (!await leaveEditor(O, { requireSaved: true })) { toast(`지금 것을 저장하지 못해 이동하지 않았어요.${trashHint()}`, 5000); return; }
    S.phase = 'home';
    await openSavedDesign(id);
  } catch (error) { console.warn(error); if (!S.open) { S.phase = 'home'; render(); } toast('그 자료를 열지 못했어요. 내 그림에서 찾아 열어 주세요.', 5000); }
  finally { O.leaving = false; }
}
function bindPlaces() {
  places = createTwoPlaces({
    current: () => S.open, free: swapReady, swap: swapOpen, sync: () => sync, ledger: () => ledger, gap: () => resyncGap,
    hold: (O) => {
      if (!swapReady(O)) return () => {};
      app.inert = O.held = true;
      setStatus(O, '다른 기기에서 고친 것을 받는 중이에요…', 'busy');
      return () => {
        if (!O.held) return;
        O.held = false;
        if (S.open !== O || O.closed) return;
        app.inert = !!(O.flushing || O.going);      // 그사이 나가거나 저장하고 있으면 그쪽이 푼다
        if (!O.dirty) setStatus(O, '저장돼 있어요');
      };
    },
    mine: accountFor, queue: (record) => pusher?.queue(record), cancel: (id) => pusher?.cancel(id), holds: (id) => !!pusher?.holds(id),
    sent: async (record) => { if (!accountFor(record)) return true; pusher.queue(record); return await pusher.flush(record.id) !== false || (pusher.refused(record.id) ? 'refused' : false); },
    keep: keepPulled, told: (id, twin, why) => tellTwin(twin, why, id),
    took: (record) => { upsert(record); if (!S.open && S.phase === 'home') render(); },
  }, { windows: !embedMode });
}
const lookAgain = (options) => { if (S.open) places?.look(S.open, options).catch((error) => console.warn(error)); };
/** 쓰다가 자리를 비웠다 돌아온 것 같으면(5분 넘게 누르지 않음) 처음 누를 때 한 번 본다. 창이 앞에 있는 채로 화면만 잠갔던 PC 에서는 '창으로 돌아옴'이 오지 않는다. */
const AWAY = 5 * 60 * 1000;
let pressedAt = Date.now();
function notePress(down) {
  pressing = down;
  if (down && Date.now() - pressedAt > AWAY) lookAgain();
  pressedAt = Date.now();
}
/** 목록의 그 그림을 새 기록으로 바꿔 끼운다(없으면 맨 앞에 더한다). */
function upsert(record) {
  if (!S.list) return;
  record = cardOf(record);
  const at = S.list.findIndex((r) => r.id === record.id);
  if (at >= 0) S.list[at] = record; else S.list.unshift(record);
  S.list = sortRecords(S.list);
}

// ---------- 첫 화면: 소개 + 새로 만들기(빈 그림 · 템플릿) 띠 · 내 그림 ----------
// 첫 화면의 "틀로 시작하기": 기본 틀과 주제 테마는 표지를 고르면 그 벌의 장이 모두 들어간 자료로 시작한다(layouts.js 의 deckOf).
// 학교 문서와 포스터·현수막은 인쇄하는 것이라 빈 종이를 맨 앞에 둔다.
const STARTS = [['studio', '기본 틀'], ['mine', '내 틀'], ['theme', '주제 테마'], ['occasion', '행사·연수'], ['paper', '학교 문서'], ['poster', '포스터·현수막'], ['collection', '디자인 세트']];
let startTab = 'studio';
let startGroup = '';                // 학교 문서에서 고른 묶음(빈 글: 모두). 틀이 쉰 벌이 넘어 묶음으로 좁혀 본다.
const paperGroup = (l) => l.group.split(' · ').at(-1);
let startScroll = 0;
/** 한 줄 템플릿: 터치·트랙패드·키보드는 브라우저의 가로 스크롤을 그대로 쓴다. */
function mountStartRail(track, previous, next) {
  let frame = 0;
  const update = () => {
    frame = 0;
    if (!track.isConnected) return;
    const edge = Math.max(0, track.scrollWidth - track.clientWidth);
    previous.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= edge - 1;
    startScroll = track.scrollLeft;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  const scroll = (direction) => {
    track.scrollBy({ left: direction * Math.max(150, track.clientWidth * .8), behavior: CALM.matches ? 'auto' : 'smooth' });
  };
  previous.addEventListener('click', () => scroll(-1));
  next.addEventListener('click', () => scroll(1));
  track.addEventListener('scroll', schedule, { passive: true });
  track.addEventListener('focusin', (event) => {
    const card = event.target.closest('.cv-start');
    // A mouse press also focuses a tile. Moving the rail before pointerup
    // moves a different tile underneath the pointer and swallows that click.
    // Only keyboard focus needs this automatic reveal.
    if (!card || !card.matches(':focus-visible')) return;
    const bounds = track.getBoundingClientRect();
    const item = card.getBoundingClientRect();
    const shift = item.left < bounds.left + 4 ? item.left - bounds.left - 4
      : item.right > bounds.right - 4 ? item.right - bounds.right + 4 : 0;
    // 초점을 옮길 때는 즉시 노출한다. 위아래 페이지 위치는 바꾸지 않는다.
    if (shift) track.scrollBy({ left: shift, behavior: 'auto' });
    schedule();
  });
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
  if (observer) observer.observe(track);
  else window.addEventListener('resize', schedule);
  track.scrollLeft = startScroll;
  update();
  return { track, dispose() {
    observer?.disconnect();
    window.removeEventListener('resize', schedule);
    if (frame) cancelAnimationFrame(frame);
  } };
}
// 첫 화면의 미리보기와 그 틀에서 만든 그림은 같은 비율을 쓴다.
const thumbAspect = (layout) => ratioOf(layout?.ratio || DEFAULT_RATIO).aspect;
/** 첫 화면의 틀 표지: 옆으로 밀거나 아래로 내려 보일 때 그린다. 안 보이는 표지의 그림까지 미리 받지 않는다. */
let startWatch = null;
function startView(layout) {
  const view = el('span', { class: 'cv-start-view', 'aria-hidden': 'true' });
  view.drawStart = () => { view.drawStart = null; view.append(layoutThumb(layout)); };
  return watchStart(view);
}
function watchStart(view) {
  if (!window.IntersectionObserver) { view.drawStart(); return view; }
  startWatch ||= new IntersectionObserver((rows) => { for (const row of rows) if (row.isIntersecting && row.target.isConnected && !S.open) { startWatch.unobserve(row.target); row.target.drawStart?.(); } }, { rootMargin: '160px 320px' });
  startWatch.observe(view);
  return view;
}
function layoutThumb(layout) {
  const aspect = thumbAspect(layout);
  configure({ aspect, sheet: null });
  return fitView(designView({ bg: layout.bg, items: layoutItems(layout.id) }), aspect, START_BOX);
}
/**
 * 새 그림을 연다. 지정된 틀의 비율을 따르고, 빈 그림과 비율 없는 틀은 16:9로 시작한다.
 * tile 은 누른 템플릿 단추(그 작은 그림이 커지면서 열린다).
 */
let startWaiting = false;
async function startNew(layoutId = '', tile = null, ratio = '') {
  if (S.open || !S.list || moving) return;
  const layout = layoutId ? layoutList().find((l) => l.id === layoutId) : null;
  if (layout?.collection && layout.cover) { void startCollection(layout.collection); return; }
  const record = newRecord(layout?.ratio || ratio || DEFAULT_RATIO, nextNumber(S.list || []));
  if (layout) {
    setupApp(record.ratio);          // 템플릿의 도형 높이는 그림의 모양에 맞춰 만들어진다
    // 한 벌로 쓰는 틀의 표지를 고르면 그 벌의 장이 모두 들어간 자료로 시작한다.
    const slides = () => { setupApp(record.ratio); return deckOf(layout, layoutList()).map((l) => ({ bg: l.bg, items: layoutItems(l.id) })); };
    record.slides = slides();
    // 틀의 그림은 먼저 받아서 자료 안에 담는다(그림이 있는 틀에서만 기다린다).
    const ready = settings().readyLayout?.(record.slides.flatMap((slide) => slide.items));
    if (ready) {
      if (startWaiting) return;
      startWaiting = true;
      tile?.setAttribute('aria-busy', 'true');
      try { await ready; } catch (error) { console.warn(error); toast('틀의 그림을 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', 4500); return; } finally { startWaiting = false; tile?.removeAttribute('aria-busy'); }
      if (S.open || moving) return;
      record.slides = slides();
    }
  }
  // 작은 그림과 새 그림의 모양이 같을 때에만 그 그림을 키워서 연다(모양이 다르면 찌그러져 보인다).
  const from = Math.abs(aspectOf(record) - thumbAspect(layout)) < 0.01 ? tile?.querySelector('.fe-card') : null;
  transit(() => {
    if (S.open) return;
    openDesign(record, true);
    // 좁은 화면에서는 장 목록이 접혀 있어 표지 한 장뿐인 것처럼 보인다
    if (record.slides.length > 1 && window.matchMedia?.('(max-width: 899px)').matches) toast(`${record.slides.length}장이 들어 있어요. 장 목록에서 모두 볼 수 있어요.`, 3500);
  }, 'open', from);
}

/** 첫 화면에서 내 틀로 새 자료를 시작한다: 틀에 담긴 장이 모두 들어간다. */
async function startMine(row, tile = null) {
  if (S.open || !S.list || moving || startWaiting) return;
  if (homeEntries(S.list, homeGroups(S.list)).length >= MAX_DESIGNS) { toast('새 그림을 둘 공간이 없어요. 내 그림 목록을 확인해 주세요.'); return; }
  startWaiting = true;
  tile?.setAttribute('aria-busy', 'true');
  let slides = null;
  try { slides = await readTemplate(row.id); } catch (error) { console.warn(error); } finally { startWaiting = false; tile?.removeAttribute('aria-busy'); }
  if (S.open || moving) return;
  if (!slides?.length) { toast('이 틀을 불러오지 못했어요. 다시 눌러 주세요.', 4000); return; }
  const record = newRecord(row.ratio, nextNumber(S.list));
  setupApp(record.ratio);
  record.slides = freshSlides(slides);
  transit(() => { if (!S.open) openDesign(record, true); }, 'open', tile?.querySelector('.fe-card'));
}
/** 첫 화면의 내 틀 목록. 다 읽으면 그 줄만 다시 그린다. */
let mineRows = null, mineFailed = false;
async function loadMine(track, full) {
  const was = JSON.stringify([mineRows, mineFailed]);
  try { mineRows = await listTemplates(); mineFailed = false; } catch (error) { console.warn(error); mineRows = []; mineFailed = true; }
  if (!track.isConnected || startTab !== 'mine' || was === JSON.stringify([mineRows, mineFailed])) return;
  const left = track.scrollLeft, id = track.contains(document.activeElement) ? document.activeElement.dataset.myTemplate : '';
  paintMine(track, full);
  track.scrollLeft = left;
  if (id) track.querySelector(`[data-my-template="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
}
function paintMine(track, full) {
  if (!mineRows) { track.replaceChildren(el('p', { class: 'cv-mine-empty muted', role: 'status', text: '내 틀을 불러오고 있어요.' })); return; }
  if (!mineRows.length) {
    track.replaceChildren(el('p', { class: 'cv-mine-empty muted', role: 'status', text: mineFailed ? '이 브라우저에서는 내 틀을 불러올 수 없어요.' : '아직 저장한 틀이 없어요. 꾸미는 화면의 틀 칸에서 내 틀을 누르면 지금 장이나 자료 전체를 저장할 수 있어요.' }));
  } else track.replaceChildren(...mineRows.map((row) => {
    const view = el('span', { class: 'cv-start-view', 'aria-hidden': 'true' });
    view.drawStart = async () => { view.drawStart = null; try { const cover = await readTemplateCover(row.id); if (cover) view.append(fitView(templateView(cover, row.ratio), ratioOf(row.ratio).aspect, START_BOX)); } catch (error) { console.warn(error); } };
    return el('button', { class: 'cv-start', type: 'button', disabled: full, dataset: { myTemplate: row.id }, onClick: (e) => void startMine(row, e.currentTarget) }, watchStart(view), el('b', { text: row.pages > 1 ? `${row.name} ${row.pages}장` : row.name }));
  }));
  track.dispatchEvent(new Event('scroll'));          // 줄의 좌우 단추를 새 너비에 맞춘다
}

async function startCollection(id) {
  if (S.open || !S.list || moving) return;
  const collection = COLLECTIONS.find(value => value.id === id);
  if (!collection) return;
  if (homeEntries(S.list, homeGroups(S.list)).length >= MAX_DESIGNS) { toast('새 그림을 둘 공간이 없어요. 내 그림 목록을 확인해 주세요.'); return; }
  app.inert = true;
  try {
    const record = newRecord('16:9', nextNumber(S.list));
    record.name = collection.name;
    record.slides = createCollectionSlides(id, { aspect: 16 / 9 });
    const saved = await putDesign(record);
    upsert(saved);
    if (accountFor(saved)) pusher.queue(saved);
    openDesign(saved, false);
  } catch (error) {
    console.warn(error);
    toast('디자인 세트를 저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.', 5000);
  } finally { app.inert = false; }
}

// 대문 오른쪽의 그림: 꾸미는 화면을 본뜬 창(가운데는 주제 테마의 표지, 오른쪽은 다른 표지들)과 둘레에 떠 있는 카드들.
// 장식이라 화면 읽기 프로그램에는 감춘다. 그림 묶음(art.js)의 그림은 불러온 뒤에 채운다.
// ---------- 사용법 안내(tour.js) ----------
// 첫 화면: "사용법 보기" 단추(처음 온 기기에서는 살짝 반짝인다). 꾸미는 화면: 위 막대의 ? 단추.
// 처음 온 기기: 안내를 본 적이 없고, 이 기기에 만든 그림도 없다(mine: 지금 여는 그림 · 같은 PPT 의 파트들은 세지 않는다).
// 그림이 이미 있는 기기는 봤다는 표시를 잃었어도(저장 공간이 막힌 기기 등) 안내를 저절로 띄우지 않는다. ? 단추로는 언제든 본다.
function firstVisit(mine = new Set()) {
  return !tourSeen('home') && !tourSeen('editor') && !(S.list || []).some((r) => !mine.has(r.id));
}
function tourButton(where, O = null) {
  const home = where === 'home';
  const btn = el('button', {
    class: `btn ${home ? 'btn-ghost cv-tour-btn' : 'btn-ghost cv-tour-btn icon'}${home && firstVisit() ? ' invite' : ''}`, type: 'button',
    title: '사용법 보기', 'aria-label': '사용법 보기', dataset: { onbaTour: where },
    onClick: () => {
      markTourSeen(where);
      btn.classList.remove('invite');
      if (home) startTour({ steps: HOME_STEPS }); else editorTour(O);
    },
  }, el('span', { class: 'cv-tour-q', 'aria-hidden': 'true', text: '?' }), home ? el('span', { text: '사용법 보기' }) : null);
  return btn;
}
// "새 기능" 단추(첫 화면): 이 기기에서 아직 보지 않은 새 기능이 있으면 점을 찍는다.
function newsButton() {
  const btn = el('button', {
    class: `btn btn-ghost cv-news-btn${hasUnseenFeatures() ? ' unseen' : ''}`, type: 'button', dataset: { whatsNew: '' }, title: '온바탕에 새로 생긴 기능 보기',
    onClick: () => { btn.classList.remove('unseen'); openWhatsNew(); },
  }, el('span', { class: 'cv-news-dot', 'aria-hidden': 'true' }), el('span', { text: '새 기능' }));
  return btn;
}
// 새로 생긴 기능: 기능마다 무엇인지 · 언제 쓰는지 · 어떻게 하는지(whats-new.js).
function openWhatsNew() {
  markFeaturesSeen();
  const newest = latestFeature();
  const box = el('section', { class: 'cv-news-box', tabindex: '-1', 'aria-labelledby': 'cv-news-title', onKeydown: escCloses },
    el('h2', { id: 'cv-news-title', text: '온바탕에 새로 생긴 기능' }),
    el('p', { class: 'cv-down-note', text: '무엇인지 · 언제 쓰는지 · 어떻게 하는지 차례로 적었어요. 꾸미는 화면의 ? 단추로 사용법 안내도 볼 수 있어요.' }),
    // AI-G를 이어 주지 않은 독립 온바탕은 AI를 뺀 설명(standalone)을 보여 준다.
    el('div', { class: 'cv-news-list' }, ...WHATS_NEW.map((f) => activityAuthoring && appMaker || !f.standalone ? f : { ...f, ...f.standalone }).map((f) => el('article', { class: 'cv-news-item', dataset: { feature: f.id } },
      el('h3', {}, el('span', { text: f.name }), f.since === newest ? el('small', { class: 'cv-news-new', text: '새로' }) : null),
      el('p', { class: 'cv-news-what', text: f.what }),
      el('p', { class: 'cv-news-when' }, el('b', { text: '이럴 때 · ' }), f.when),
      el('ol', { class: 'cv-news-how' }, ...f.how.map((t) => el('li', { text: t })))))),
    el('div', { class: 'row cv-news-foot' }, el('button', { class: 'btn btn-primary', type: 'button', onClick: closeModal }, '닫기')));
  openModal(box, { wide: true });
  requestAnimationFrame(() => box.focus({ preventScroll: true }));
}
// 꾸미는 화면의 안내: 단계마다 옆 칸에 그 도구를 펼친다(접혀 있으면 편다).
function editorTour(O, { news = false } = {}) {
  startTour({
    steps: news ? NEWS_STEPS : EDITOR_STEPS,
    ...(news ? { title: '온바탕 새 기능' } : {}),
    show: (view) => {
      if (O.closed) return;
      const menu=O.shell.querySelector('.cv-document-menu');
      if(menu)menu.open=view==='document';
      if(view==='pages'){O.workspace.closeTools();if(getComputedStyle(O.strip).display==='none')O.shell.querySelector('.cv-pages-toggle').click();if(O.strip.classList.contains('cv-tray-collapsed'))O.strip.querySelector('.cv-tray-toggle').click();return;}
      if(!view||view==='document'||view==='canvas'){O.workspace.closeTools();return;}
      O.editor.openTab(view);
    },
  });
}

function heroShowcase() {
  const covers = layoutList().filter((l) => l.cover);
  if (!covers.length) return null;
  const sheets = covers.slice(0, 2).reverse().map(layout =>
    el('div', { class: 'cv-cover-sheet' }, layoutThumb(layout)));
  return el('div', { class: 'cv-cover-stack', 'aria-hidden': 'true' }, ...sheets,
    el('span', { class: 'cv-cover-sticker', html: `<svg viewBox="${HERO_VIEW}" aria-hidden="true">${HERO_ART.seedling}</svg>` }));
}

// 처음 불러온 그림들은 살짝 떠오르며 나타난다(그 뒤에 다시 그릴 때는 움직이지 않는다).
let wasLoading = true;
let mobileLibraryLimit = 8;
function positionHomeMenu(menu) {
  if (!menu?.open) return;
  const panel = menu.querySelector('.cv-home-menu-items');
  const anchor = panel.offsetParent;
  if (!anchor) return;
  const bounds = anchor.getBoundingClientRect();
  const below = Math.max(0, document.documentElement.clientHeight - bounds.bottom - 12);
  const above = Math.max(0, bounds.top - 12);
  const upwards = below < panel.scrollHeight + 2 && above > below;
  menu.toggleAttribute('data-opens-up', upwards);
  panel.style.setProperty('--home-menu-space', (upwards ? above : below) + 'px');
}

function render() {
  if (S.open || accountHome) return;
  const oldRail = app.querySelector('.cv-start-list');
  if (oldRail?.dataset.starts === startTab && (oldRail.dataset.group || '') === startGroup) startScroll = oldRail.scrollLeft;
  const focused = document.activeElement?.closest('.cv-start');
  const focusedLayout = oldRail?.contains(focused) ? focused.dataset.layout : '', focusedMine = oldRail?.contains(focused) ? focused.dataset.myTemplate : '';
  const focusedControl = document.activeElement?.closest('.cv-start-arrow, .cv-seg-btn');
  const focusedSelector = app.contains(focusedControl) ? focusedControl.classList.contains('cv-start-prev') ? '.cv-start-prev'
    : focusedControl.classList.contains('cv-start-next') ? '.cv-start-next'
      : `.cv-seg-btn[data-starts="${CSS.escape(focusedControl.dataset.starts)}"]` : '';
  homeRail?.dispose();
  homeRail = null;
  setView('home');
  const loading = S.list === null;
  const list = S.list || [];
  // 한도는 칸 수로 센다: PPT 한 번 가져온 것은 파트가 몇 개든 한 칸이다.
  const entries = loading ? [] : homeEntries(list, homeGroups(list));
  const full = entries.length >= MAX_DESIGNS;
  // 계정에만 있는 그림(목록만 받았다): 이 기기의 그림과 한 목록에 섞어 보여 준다. 한도에는 넣지 않는다(받을 때 센다).
  const here = new Set(list.map((r) => r.id));
  const away = loading ? [] : cloudEntries(S.cloud.filter((r) => !here.has(r.id)));
  // 주제 테마는 표지만 보여 준다(내용 장은 꾸미는 화면의 템플릿 칸에서 넣는다). 이름은 테마의 이름.
  const papers = startTab === 'paper' ? layoutList().filter(l => l.paper) : [], paperGroups = [...new Set(papers.map(paperGroup))];
  if (papers.length && !paperGroups.includes(startGroup)) startGroup = '';
  const starts = startTab === 'mine' ? []
    : startTab === 'theme'
    ? layoutList().filter((l) => l.cover && l.kind === '주제 테마').map((l) => [l, `${l.group} ${deckOf(l, layoutList()).length}장`])
    : startTab === 'collection' ? layoutList().filter(l => l.collection && l.cover)
      .sort((a,b) => Number(b.animated) - Number(a.animated))
      .map(l => [l, `${l.collectionName} · ${l.animated ? '모션 ' : ''}5장`])
    : startTab === 'paper' ? papers.filter(l => !startGroup || paperGroup(l) === startGroup).map(l => [l, l.name])
    : startTab === 'poster' ? layoutList().filter(l => l.poster).map(l => [l, l.name])
    : startTab === 'occasion' ? layoutList().filter(l => l.kind === '행사·연수' && (l.cover || !l.set)).map(l => [l, l.set ? `${l.group} ${deckOf(l, layoutList()).length}장` : l.name])
    : layoutList().filter((l) => l.studio && l.cover).map((l) => [l, `${l.group} ${deckOf(l, layoutList()).length}장`]);
  const newBtn = (cls) => el('button', { class: `btn ${cls}`, type: 'button', disabled: loading || full, onClick: () => startNew() }, ic('plus'), el('span', { text: '새 그림 만들기' }));

  // ① 대문: 왼쪽은 이름 · 한 줄 소개 · 만들 수 있는 것 · 시작 단추, 오른쪽은 꾸미는 화면을 본뜬 그림(실제 템플릿과 그림 묶음으로 그린다).
  const title = el('h1', { id: 'onba-title', class: 'cv-home-title' }, onbatangLogo());
  const start = el('button', { class: 'btn cv-cta cv-new-btn', type: 'button', disabled: loading || full, onClick: () => startNew() },
    ic('plus'), el('span', { text: '새 그림 만들기' }));
  const pptFile = importAction?.homeFile ? el('input', {type:'file', accept:'.pptx',hidden:true,
    'aria-label':'시작 화면에서 PPTX 선택', onChange:event=>{
      const file = event.target.files?.[0];
      event.target.value = '';
      if (file) void openHomeWorkspace(importAction, file);
    }}) : null;
  const pptStart = pptFile && el('button', {type:'button',class:'btn cv-ppt-start',disabled:loading||full,
    onClick:()=>pptFile.click()},ic('upload'),'PPT 가져오기');
  // Keep the active group open if the library redraws while loading local or cloud data.
  const homeMenu = (id, label, ...actions) => el('details', {
    class: 'cv-home-menu', name: 'home-actions', dataset: { homeMenu: id },
    open: !!app.querySelector(`[data-home-menu="${id}"][open]`),
    onToggle: event => positionHomeMenu(event.currentTarget),
    onKeydown: event => {
      if (event.key !== 'Escape') return;
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary').focus();
    },
  }, el('summary', { 'aria-label': label, title: label },
    el('span', { class: 'cv-home-menu-label', text: label })),
    el('div', { class: 'cv-home-menu-items', onClick: event => {
      const action = event.target.closest('button');
      if (!action || action.disabled) return;
      const menu = event.currentTarget.parentElement;
      menu.open = false;
      if (menu.contains(document.activeElement)) menu.querySelector('summary').focus({preventScroll:true});
    } }, ...actions));
  const imports = homeMenu('import', '파일 가져오기', pptStart, pptFile,
        importAction && !importAction.hideHome ? el('button', { class: 'btn cv-import-btn', type: 'button', disabled: loading, onClick: async (event) => {
          const button = event.currentTarget; button.disabled = true;
          try { await importAction.open(); } catch (error) { console.warn(error); toast('가져오기 화면을 열지 못했어요. 다시 시도해주세요.'); }
          finally { button.disabled = false; }
        } }, importAction.label) : null, ...fileOpenButton(loading), ...pdfOpenButton(loading), ...htmlOpenButton(loading || full), ...htmlEditButton(loading || full));
  const tools = homeMenu('more', '더보기', tourButton('home'), newsButton(),
        cloudAction ? el('button',{class:'btn cv-cloud-btn',type:'button',disabled:loading,dataset:{cloudAction:''},title:cloudAction.title||'',onClick:()=>openHomeWorkspace(cloudAction)},...face('cloud',cloudAction.label)) : null,
        accountAction ? el('button',{class:'btn cv-account-btn',type:'button',disabled:loading,dataset:{accountAction:''},onClick:()=>openHomeWorkspace(accountAction)},accountAction.label) : null,
        accountBridge && !sync ? el('button', { class: 'btn cv-bridge-btn', type: 'button', disabled: loading, dataset: { accountBridge: '' }, title: '집에서 만든 그림을 학교에서: GBE-AI Lab 선생님 계정에 올리고 가져와요', onClick: () => openBridgeFromHome() }, ...face('cloud', 'GBE-AI Lab 계정으로 이어 쓰기')) : null);
  const hero = el('section', { class: 'cv-hero', 'aria-labelledby': 'onba-title' }, el('div', { class: 'cv-hero-in' },
    el('div', { class: 'cv-hero-text' },
      el('div', { class: 'cv-home-heading' }, title),
      el('p', { class: 'cv-hero-lead', text: '카드와 포스터, 수업 발표 자료를 만들어요.' }),
      el('div', { class: 'cv-start-paths', role: 'group', 'aria-label': '자료 시작' }, start,
        activityAuthoring&&appMaker&&el('button',{class:'btn',type:'button',disabled:loading||full,dataset:{presentationStart:''},onClick:()=>openNativeCompose()},'AI로 발표 만들기'),
        el('button',{class:'btn',type:'button',disabled:loading||full,dataset:{storyStart:''},onClick:openStoryMaker},'원고로 이야기 만들기'), imports,
        linkManagerAction ? el('button', { class: 'btn cv-link-manager-btn', type: 'button', dataset: { linkManager: '' }, onClick: async event => {
          const button = event.currentTarget; button.disabled = true;
          try { await linkManagerAction.open({opener:button}); }
          catch (error) { console.warn(error); toast('링크 관리를 열지 못했어요. 잠시 뒤 다시 시도해 주세요.'); }
          finally { button.disabled = false; }
        } }, ...face('link', '링크 관리')) : null, tools),
      full ? el('p', { class: 'cv-hero-full', text: `그림은 ${MAX_DESIGNS}개까지 저장돼요(PPT 하나는 파트가 여럿이어도 1개). 안 쓰는 그림을 지워 주세요.` }) : null),
    heroShowcase()));

  // 템플릿은 소개 카드 아래의 같은 본문 폭에서 골라 바로 시작한다.
  startWatch?.disconnect();          // 다시 그리면 지난 표지는 그만 지켜본다
  const track = el('div', { id: 'onba-template-list', class: `cv-start-list ${startTab}`, dataset: { starts: startTab, group: startTab === 'paper' ? startGroup : '' }, role: 'group', 'aria-label': startTab === 'studio' ? '기본 틀' : `${STARTS.find(([id]) => id === startTab)[1]} 틀` }, ...(startTab === 'paper' ? (startGroup ? [] : BLANK_PAPERS) : startTab === 'poster' ? BLANK_POSTERS : []).map((p) => {
    const sheet = el('span', { class: 'cv-blank-paper' }, ic('plus'));
    sheet.style.aspectRatio = String(ratioOf(p.ratio).aspect);
    if (ratioOf(p.ratio).aspect >= START_BOX) sheet.classList.add('is-wide');
    return el('button', { class: 'cv-start', type: 'button', disabled: loading || full, dataset: { blankPaper: p.ratio }, onClick: () => startNew('', null, p.ratio) },
      el('span', { class: 'cv-start-view', 'aria-hidden': 'true' }, sheet), el('b', { text: p.name }));
  }), ...starts.map(([l, name]) => el('button', {
    class: 'cv-start', type: 'button', disabled: loading || full, dataset: { layout: l.id }, onClick: (e) => startNew(l.id, e.currentTarget),
  }, startView(l), el('b', { text: name }))));
  const previous = el('button', { class: 'cv-start-arrow cv-start-prev', type: 'button', disabled: true, 'aria-label': '이전 틀 보기', 'aria-controls': 'onba-template-list', title: '이전 틀 보기' }, ic('left'));
  const next = el('button', { class: 'cv-start-arrow cv-start-next', type: 'button', 'aria-label': '다음 틀 보기', 'aria-controls': 'onba-template-list', title: '다음 틀 보기' }, ic('right'));
  const templates = el('section', { class: 'cv-starts', 'aria-labelledby': 'onba-templates' },
      el('div', { class: 'cv-starts-head' }, el('h2', { id: 'onba-templates', text: '틀로 시작하기' }),
        el('div', { class: 'cv-starts-tools' },
        el('div', { class: 'cv-seg', role: 'group', 'aria-label': '틀 종류' }, ...STARTS.map(([id, name]) => el('button', {
          class: `cv-seg-btn${startTab === id ? ' on' : ''}`, type: 'button', 'aria-pressed': String(startTab === id), dataset: { starts: id },
          onClick: () => {
            if (startTab === id) return;
            startTab = id;
            startScroll = 0;
            render();
            document.querySelector('.cv-seg-btn.on')?.focus({ preventScroll: true });   // 다시 그리면서 사라진 초점을 고른 단추에 돌려놓는다
          },
        }, name))),
          el('div', { class: 'cv-start-arrows', role: 'group', 'aria-label': '틀 좌우 이동' }, previous, next))),
      paperGroups.length > 1 ? el('div', { class: 'cv-start-groups', role: 'group', 'aria-label': '학교 문서의 묶음' }, ...['', ...paperGroups].map((name) => el('button', {
        class: `cv-start-group${startGroup === name ? ' on' : ''}`, type: 'button', 'aria-pressed': String(startGroup === name), dataset: { startGroup: name },
        onClick: () => {
          if (startGroup === name) return;
          startGroup = name;
          startScroll = 0;
          const at = document.querySelector('.cv-start-groups')?.scrollLeft || 0;
          render();
          const row = document.querySelector('.cv-start-groups');
          if (row) { row.scrollLeft = at; row.querySelector('.on')?.focus({ preventScroll: true }); }
        },
      }, name || '모두'))) : null,
      track, startTab === 'collection' ? el('a', {class:'cv-collection-preview',target:'_blank',rel:'noopener',
        href:new URL('./effects.html#motion-stories', import.meta.url).href,
        text:'세트를 고르기 전에 움직임 미리 보기 ↗',title:'새 창에서 디자인 세트 미리 보기'}) : null);

  // ② 내 그림: 불러온다 → 없으면 없다고 알리고 새로 만들게 한다. 그림은 이 기기에만 저장된다.
  // 한 PPT 를 나눠 담은 파트들은 한 칸으로 묶어 보여 준다(homeEntries). 거르기 · 찾기 · 늘어놓기는 목록 위 막대에서.
  const arrive = wasLoading && !loading;
  wasLoading = loading;
  const mine = el('section', { class: `cv-mine${arrive ? ' cv-arrive' : ''}` },
    el('div', { class: 'cv-sec-head' },
      el('h2', { text: loading || !(list.length + away.length) ? '내 그림' : `내 그림 ${entries.length + away.length}개` }),
      loading ? null : el('div', { class: 'cv-account solo' },
        el('span', { class: 'cv-account-icon', 'aria-hidden': 'true' }, ic(sync ? 'cloud' : 'screen')),
        el('span', { class: 'cv-account-text' }, ...accountNote())), loading || S.error ? null : trashButton()));
  if (loading) {
    mine.append(onbatangLoading({title:'내 그림을 불러오고 있어요',detail:sync?'이 기기와 계정의 저장 자료를 확인해요.':'이 기기에 저장된 그림을 확인해요.'}).node);
  } else if (!list.length && !away.length) {
    mine.append(el('div', { class: 'cv-state cv-empty', role: 'status' },
      el('span', { class: 'cv-state-icon', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')),
      el('b', { text: sync ? (S.account === 'syncing' ? '계정의 그림을 맞추는 중이에요…' : '저장된 그림이 없어요') : '이 기기에 저장된 그림이 없어요' }),
      el('span', { class: 'muted', text: '새 그림을 만들면 여기에 저절로 저장돼요. 아래에서 틀을 골라 시작할 수도 있어요.' }),
      newBtn('btn-primary cv-empty-btn')));
  } else {
    const grid = el('div', { class: 'cv-list' });
    const paint = () => {
      const shown = arrangeEntries([...entries, ...away], homeView);
      const visible = window.matchMedia?.('(max-width: 700px), (max-height: 480px)')?.matches ? shown.slice(0, mobileLibraryLimit) : shown;
      grid.replaceChildren(...visible.flatMap((e) => (e.cloud ? [cloudCard(e)] : e.deck ? deckCards(e, paint) : [itemCard(e.records[0])])));
      if (visible.length < shown.length) grid.append(el('button', {type:'button', class:'btn', onClick:() => { mobileLibraryLimit += 8; paint(); }}, '그림 더 보기'));
      if (!shown.length) grid.append(el('p', { class: 'cv-list-none muted', role: 'status', text: '맞는 그림이 없어요. 찾는 말이나 거르기를 바꿔 보세요.' }));
    };
    if (entries.length + away.length > 1) mine.append(homeTools(paint));
    mine.append(grid);
    paint();
  }
  if (S.error) mine.append(el('p', { class: 'warn-box', text: S.error }));
  // 브라우저가 따로 둔 저장 파일이 지워져 읽을 수 없는 그림(store.js): 하나씩 알리지 않고 한 번에. 계정이 있으면 계정 맞추기가 다시 받아 덮어쓴다.
  const lost = listDesignIssues().filter((issue) => issue.code === 'unreadable').length;
  if (lost) mine.append(el('p', { class: 'warn-box', role: 'status', dataset: { unreadable: String(lost) },
    text: `이 기기에 저장된 그림 ${lost}개를 읽을 수 없어요. 브라우저가 따로 두는 저장 파일이 지워졌어요(청소 프로그램 등). ${sync ? '계정에 올라가 있던 그림은 계정에서 다시 받아 와요.' : '내려받아 둔 온바탕 파일이 있으면 다시 열어 주세요.'}` }));
  for (const issue of listDesignIssues().filter((issue) => issue.code !== 'unreadable')) mine.append(el('div', { class: 'warn-box', role: 'status' },
    el('p', { text: ['UNSUPPORTED_SCHEMA', 'UNSUPPORTED_ELEMENT', 'TABLE_LIMIT'].includes(issue.code)
      ? `${issue.name || '그림'}: 더 새 온바탕에서 만든 자료예요. 새로 고침해서 최신 온바탕으로 열어 주세요. 원본은 그대로 남아 있어요.`
      : `${issue.name || '그림'}: 지금 열 수 없는 자료예요 (${issue.code}). 원본은 그대로 남아 있어요.` }),
    el('button', { class: 'btn', type: 'button', onClick: async () => {
      try { saveBlob(new Blob([JSON.stringify(await getOriginalDesign(issue.id), null, 2)], { type: 'application/json' }), 'onbatang-original.json'); }
      catch { toast('원본을 읽지 못했어요. 다시 시도해 주세요.'); }
    } }, '원본 내려받기')));

  app.replaceChildren(hero, el('div', { class: 'cv-home' }, mine, templates,
    el('p', { class: 'cv-note', text: `${sync ? `그림은 이 기기에 먼저 저장한 뒤 내 계정에도 저장돼요. ${videoMB() ? `바탕 영상도 한 개 ${videoMB()}MB까지 올라가요(더 큰 영상은 이 기기에만 있어요).` : '바탕에 깐 영상만 이 기기에 남아요.'}` : '그림은 이 기기(이 브라우저)에만 저장돼요(서버로 올라가지 않아요). 다른 기기에서는 보이지 않으니, 다 만든 그림은 내려받아 두세요.'} 그림의 모양(정사각형·세로·가로·길게)은 꾸미는 화면에서 언제든 바꿀 수 있어요.` }),
    // 지금 쓰는 온바탕의 버전: 맨 아래에 작고 옅게(새 배포가 들어왔는지 알 수 있게).
    el('p', { class: 'cv-version', dataset: { onbatangVersion: ONBATANG_VERSION }, text: `온바탕 v${ONBATANG_VERSION}` })));
  if (startTab === 'mine') paintMine(track, loading || full);          // 줄을 먼저 채워야 보던 자리로 돌아간다
  homeRail = mountStartRail(track, previous, next);
  if (startTab === 'mine') void loadMine(track, loading || full);
  if(activityAuthoring&&appMaker){
    const prefix=storageName()+'.native-helper-v1.';
    void listAiTasks(prefix).then(rows=>{if(!hero.isConnected)return;
      const jobs=el('section',{class:'onba-ai-home','aria-label':'AI-G 제작 중인 발표'});
      for(const {key,task} of rows){const id=key.slice(prefix.length,-5),record=S.list?.find(r=>r.id===id);if(!record)continue;
        jobs.append(el('button',{class:'btn',type:'button',onClick:()=>{void openEntry(record);}},`${task.state==='ready'?'AI-G 결과 확인':'AI-G 작업 이어보기'} · ${record.name||'새 발표'}`));
      }if(jobs.childElementCount)hero.append(jobs);
    }).catch(()=>{});
  }
  if (focusedLayout) track.querySelector(`[data-layout="${CSS.escape(focusedLayout)}"]`)?.focus({ preventScroll: true });
  else if (focusedMine) track.querySelector(`[data-my-template="${CSS.escape(focusedMine)}"]`)?.focus({ preventScroll: true });
  else if (focusedSelector) templates.querySelector(focusedSelector)?.focus({ preventScroll: true });
}

// 작은 그림을 칸 안에 찌그러지지 않게 넣는다: 칸보다 납작한 그림은 너비에, 아니면 높이에 맞춘다(app.css 의 .is-wide).
const THUMB_BOX = 4 / 3, START_BOX = 16 / 9;      // 내 그림 목록의 칸 · 첫 화면 "틀로 시작하기"의 칸
function fitView(view, aspect, box = THUMB_BOX) {
  view.style.setProperty('--fe-ratio', String(aspect));
  view.style.aspectRatio = String(aspect);
  view.classList.toggle('is-wide', aspect >= box);
  return view;
}
function thumb(record) {
  setupApp();
  return fitView(designView(record.slides[0], { empty: '빈 그림' }), aspectOf(record));
}
function itemCard(record) {
  const del = el('button', {
    class: 'cv-item-del', type: 'button', title: '이 그림을 휴지통으로 옮기기',
    onClick: async () => {
      if (del.dataset.armed !== '1') {
        del.dataset.armed = '1';
        relabel(del, '한 번 더 눌러 휴지통으로');
        del.classList.add('armed');
        card.classList.add('arming');        // 그동안 다른 단추를 감춘다(같은 자리를 한 번 더 눌렀을 때 "꾸미기"가 눌리지 않게)
        setTimeout(() => { if (del.isConnected) { del.dataset.armed = ''; relabel(del, '지우기'); del.classList.remove('armed'); card.classList.remove('arming'); } }, 4000);
        return;
      }
      busy(true);
      if (await discard([record])) render(); else busy(false);
    },
  }, ...face('trash', '지우기'));
  const open = (btn) => openEntry(record, btn);
  const edit = el('button', { class: 'btn btn-primary small cv-item-open', type: 'button', onClick: () => open(edit) }, '꾸미기');
  const copy = el('button', { class: 'btn small', type: 'button', disabled: homeEntries(S.list || [], groupsKnown).length >= MAX_DESIGNS, onClick: async () => {
    copy.disabled = true;
    try {
      const made = await putDesign({ ...copyRecord(await getDesign(record.id)), updatedAt: Date.now() });
      upsert(made); if (accountFor(made)) pusher.queue(made); render();
    } catch (ex) { toast(`복사하지 못했어요 (${ex.code || '저장소 오류'}).`); copy.disabled = false; }
  } }, '복사');
  const busy = (on) => { for (const b of [edit, del, card.querySelector('.cv-thumb')]) if (b) b.disabled = on; };
  const pages = pagesOf(record);
  const card = el('article', { class: 'cv-item', dataset: { id: record.id } },
    el('button', { class: 'cv-thumb', type: 'button', 'aria-label': `${record.name} 열기`, onClick: () => open(edit) }, thumb(record),
      pages > 1 ? el('span', { class: 'cv-pages', text: `${pages}장` }) : null),
    el('div', { class: 'cv-item-body' },
      el('span', { class: 'cv-item-name', text: record.name }),
      el('span', { class: 'cv-item-when' }, el('span', { text: ratioName(record) }), whenText(record.updatedAt || createdOf(record)) ? el('span', { text: whenText(record.updatedAt || createdOf(record)) }) : null),
      cardLinks([record.id],record.name),
      el('div', { class: 'cv-item-row' }, edit, copy, del)));
  return card;
}
// 한 번 읽은 계정 링크 상태를 모든 카드가 나눠 쓴다. 상태 변경 시 단추만 갱신해 초점을 유지한다.
function paintCardLinks(button){
  const value=linkManagerAction.status(button.linkDesignIds);
  const create=value.state==='none'&&copyAction;
  const label=create?'공유 링크 만들기':value.label;
  button.dataset.linkState=value.state;
  button.dataset.linkCreate=String(!!create);
  button.querySelector('.cv-card-links-label').textContent=label;
  button.title=value.detail+(create?' 눌러서 보기·고치기 링크를 만들어요.':' 눌러서 이 자료의 링크를 관리해요.');
  button.setAttribute('aria-label',`${button.linkTitle}: ${label}. ${value.detail}${create?'':' 링크 관리'}`);
  button.linkCopyControls?.paint();
}
// Copy synchronously from the shared snapshot so Safari keeps the click's clipboard permission.
// Clipboard denial exposes a selected address here, without opening link management.
function cardLinkCopy(designIds,title){
  if(typeof linkManagerAction?.links!=='function')return null;
  let signature='',selectedKey='',busy=false;
  const status=el('span',{class:'cv-card-copy-message',role:'status','aria-live':'polite'});
  const address=el('input',{class:'cv-card-copy-address',type:'text',readonly:true,hidden:true,'aria-label':`${title} 복사할 공유 주소`,onClick:()=>address.select()});
  const select=el('select',{class:'cv-card-copy-select','aria-label':`${title} 공유 링크 선택`,onChange:()=>{selectedKey=select.value;status.textContent='';address.hidden=true;lock();}});
  const chosenLink=()=>linkManagerAction.links(designIds).find(link=>link.key===select.value);
  const copy=el('button',{class:'cv-card-copy-btn',type:'button',dataset:{cardCopy:''},'aria-label':`${title} 링크 복사`,onClick:async()=>{
    if(busy)return;
    const chosen=chosenLink();
    if(!chosen){paint();return;}
    if(chosen.pending)return;
    busy='copy';lock();
    try{
      await navigator.clipboard.writeText(chosen.url);
      address.hidden=true;status.textContent=chosen.enabled?'링크를 복사했어요.':'꺼진 링크를 복사했어요. 사용하려면 공유를 켜 주세요.';
    }catch{
      address.value=chosen.url;address.hidden=false;address.focus();address.select();
      status.textContent='주소를 선택했어요. 길게 누르거나 복사 단축키로 복사해 주세요.'+(chosen.enabled?'':' 현재 꺼진 링크예요.');
    }finally{busy=false;lock();}
  }},'링크 복사');
  const toggle=el('button',{class:'cv-card-copy-btn cv-card-link-toggle',type:'button',role:'switch',dataset:{cardLinkToggle:''},onClick:async()=>{
    const chosen=chosenLink();
    if(busy||!chosen||chosen.pending)return;
    const enabled=!chosen.enabled;
    busy='toggle';address.hidden=true;status.textContent='';lock();
    try{
      await linkManagerAction.setEnabled({designIds,key:chosen.key,enabled});
      status.textContent=enabled?'같은 주소로 공유를 켰어요.':'공유를 껐어요. 이 링크로는 열 수 없어요.';
    }catch(error){status.textContent=String(error?.message||'공유 상태를 바꾸지 못했어요. 다시 시도해 주세요.');toast(status.textContent,4500);}
    finally{busy=false;paint();if(row.isConnected)(row.hidden?row.parentNode.querySelector('[data-card-links]'):toggle)?.focus({preventScroll:true});}
  }});
  const row=el('div',{class:'cv-card-copy',hidden:true,dataset:{cardCopyRow:''}},el('div',{class:'cv-card-copy-row'},select,copy),toggle,address,status);
  function lock(){
    const chosen=chosenLink(),disabled=!!busy||!chosen||!!chosen.pending;
    copy.disabled=select.disabled=toggle.disabled=disabled;
    toggle.hidden=typeof linkManagerAction.setEnabled!=='function';
    if(chosen){toggle.setAttribute('aria-checked',String(chosen.enabled));toggle.setAttribute('aria-label',`${title} ${chosen.label.replace(/ · 끔$/,'')} 켬/끔`);toggle.title=chosen.enabled?'누르면 선택한 링크를 꺼요.':'누르면 선택한 링크를 켜요.';}
    toggle.textContent=busy==='toggle'||chosen?.pending?'변경 중…':chosen?.enabled?'공유 켬':'공유 끔';
    toggle.setAttribute('aria-busy',String(busy==='toggle'||!!chosen?.pending));
  }
  function paint(){
    const links=linkManagerAction.links(designIds),next=JSON.stringify(links);
    row.hidden=!links.length&&!busy;
    if(!busy||links.length)select.hidden=links.length<2;
    if(next!==signature&&(!busy||links.length)){
      signature=next;if(!busy)status.textContent='';address.hidden=true;
      select.replaceChildren(...links.map(link=>el('option',{value:link.key},link.label)));
      if(links.length){selectedKey=links.some(link=>link.key===selectedKey)?selectedKey:links[0].key;select.value=selectedKey;}
      copy.title=links.length===1?links[0].label:'선택한 링크 주소 복사';
    }
    lock();
  }
  return {row,paint};
}
async function openCopyFromCard(button){
  if(!copyAction||S.open||S.phase!=='home')return;
  button.disabled=true;
  try{
    const ids=button.linkDesignIds;
    const first=[];for(const id of ids)first.push(...((await getDesign(id))?.slides||[]));      // 읽지 못하면 올리지도 않는다
    const agreed=new Set(namesOf(first));      // 묻고 나서 다른 창이나 기기에서 새로 들어온 이름은 올리지 않는다
    if(!await askNamed(first.filter(showsNames).length)||S.open||S.phase!=='home')return;
    const session=await copyAction.open({designId:ids[0],title:button.linkTitle,autoRefresh:false,
      records:async()=>{
        // Always read the saved contents at upload time, including every PPT part.
        // A missing/unreadable part must stop the whole upload, never publish a subset.
        const records=[];
        for(const id of ids){
          const record=await getDesign(id);
          if(!record)throw Error('자료가 삭제되었거나 바뀌었어요. 목록을 새로 고친 뒤 다시 만들어 주세요.');
          records.push(record);
        }
        if(namesOf(records.flatMap(row=>row.slides)).some(word=>!agreed.has(word)))throw Error('그사이에 학생 이름이 새로 들어왔어요. 이 창을 닫고 링크 공유를 다시 눌러 주세요.');
        return countedParts(records);
      },onChange:()=>refreshHomeLinks(true)});
    if(session?.closed)await session.closed;
  }catch(error){console.warn(error);toast(String(error?.message||'링크 만들기를 열지 못했어요. 잠시 뒤 다시 시도해 주세요.').slice(0,200),4500);}
  finally{button.disabled=false;refreshHomeLinks(true);if(button.isConnected)button.focus({preventScroll:true});}
}
function cardLinks(designIds,title){
  if(typeof linkManagerAction?.status!=='function')return null;
  const button=el('button',{class:'cv-card-links',type:'button',dataset:{cardLinks:''},onClick:async()=>{
    button.disabled=true;
    try{
      const onCreate=copyAction?()=>openCopyFromCard(button):null;
      if(onCreate&&linkManagerAction.status(designIds).state==='none')await onCreate();
      else await linkManagerAction.open({opener:button,designIds,title,onCreate});
    }
    catch(error){console.warn(error);toast('링크 관리를 열지 못했어요. 잠시 뒤 다시 시도해 주세요.');}
    finally{button.disabled=false;}
  }},el('span',{class:'cv-card-links-label'}),ic('right'));
  button.linkDesignIds=designIds;button.linkTitle=title;
  button.linkCopyControls=cardLinkCopy(designIds,title);
  paintCardLinks(button);return el('div',{class:'cv-card-sharing'},button,button.linkCopyControls?.row);
}
// ---------- 내 그림 목록: 묶기 · 거르기 · 찾기 · 늘어놓기 ----------
const HOME_VIEW_KEY = 'onbatang-home-view-v1';
const homeView = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(HOME_VIEW_KEY) || '{}');
    return { kind: HOME_KINDS.some(([id]) => id === v.kind) ? v.kind : 'all', sort: HOME_SORTS.some(([id]) => id === v.sort) ? v.sort : 'recent', query: '' };
  } catch { return { kind: 'all', sort: 'recent', query: '' }; }
})();
const keepHomeView = () => { try { localStorage.setItem(HOME_VIEW_KEY, JSON.stringify({ kind: homeView.kind, sort: homeView.sort })); } catch { /* 기억하지 못하는 창 */ } };
let openDeck = '';                 // 파트를 펼쳐 둔 PPT 묶음(한 번에 하나)
// 호스트가 아는 PPT 묶음(가져온 한 번 = 한 묶음, materialNavigation.groups). 목록이 바뀔 때 한 번 묻고, 답이 오면 다시 그린다.
let groupsFor = null, groupsKnown = [];
function homeGroups(list) {
  const mine = fileDecks(list);
  if (typeof materialNavigation?.groups !== 'function') return mine;
  if (groupsFor !== list) {
    groupsFor = list;
    Promise.resolve().then(() => materialNavigation.groups({ ids: list.map((r) => r.id) })).then((groups) => {
      if (groupsFor !== list || JSON.stringify(groups || []) === JSON.stringify(groupsKnown)) return;
      groupsKnown = Array.isArray(groups) ? groups : [];
      if (!S.open && S.phase === 'home') render();
    }, (error) => console.warn(error));
  }
  return mine.length ? [...groupsKnown, ...mine] : groupsKnown;
}
// 온바탕 파일로 연 여러 파트 PPT 의 묶음(이름 · 파트 · 쪽 차례). 이 기기에 PPT 원본(전체 자료)이 없어도 처음 기기와 같은 이름 · 차례로 묶어 보여 준다.
// [{ id, title, documents: [그림 id…], pageOrder?, createdAt }]. 그 그림들이 지워지면 묶음은 저절로 쓰이지 않는다(homeEntries 가 파트 둘 이상만 묶는다).
const fileDecksKey = () => `onbatang-file-decks-v1:${storageName()}`;
function localFileDecks() {
  try { const v = JSON.parse(localStorage.getItem(fileDecksKey()) || '[]'); return Array.isArray(v) ? v.filter((d) => d && typeof d.id === 'string' && Array.isArray(d.documents)) : []; }
  catch { return []; }
}
// 묶음은 파트 그림 기록에도 적혀(fileDeck, designs.js) 계정을 거쳐 다른 기기로 간다. 그 기기에서는 기록으로 다시 묶는다.
// 파트 번호가 겹치거나 빠진 것이 있으면 묶지 않는다(사본 · 일부만 받은 경우).
function recordFileDecks(list) {
  const byDeck = new Map();
  for (const r of list || []) if (r?.fileDeck) (byDeck.get(r.fileDeck.id) || byDeck.set(r.fileDeck.id, []).get(r.fileDeck.id)).push(r);
  const out = [];
  for (const [id, parts] of byDeck) {
    parts.sort((a, b) => a.fileDeck.part - b.fileDeck.part);
    if (parts.length < 2 || new Set(parts.map((r) => r.fileDeck.part)).size !== parts.length) continue;
    const head = parts.reduce((a, b) => ((b.updatedAt || 0) > (a.updatedAt || 0) ? b : a)).fileDeck;
    out.push({ id, title: head.title || '', documents: parts.map((r) => r.id), ...(head.pageOrder ? { pageOrder: head.pageOrder } : {}), createdAt: 0 });
  }
  return out;
}
// 이 기기에 적힌 묶음이 먼저다(이 기기에서 바꾼 쪽 차례를 지킨다). 이 기기에 없는 묶음은 그림 기록으로 채운다.
function fileDecks(list = S.list || []) {
  const mine = localFileDecks(), known = new Set(mine.flatMap((d) => d.documents));
  return [...mine, ...recordFileDecks(list).filter((d) => !d.documents.some((id) => known.has(id)))];
}
const fileDeckFor = (deck, part) => ({ id: deck.id, title: deck.title || '', part, parts: deck.documents.length, ...(Array.isArray(deck.pageOrder) ? { pageOrder: deck.pageOrder } : {}) });
// 0.141.0 전에 온바탕 파일로 연 묶음은 이 기기(localStorage)에만 있었다. 그 파트 기록에도 묶음을 적어 계정에 올린다.
// 고친 때는 1ms 만 늦춘다: 내 그림의 차례는 그대로이고, 다른 기기는 새것으로 알아 받는다.
// 꾸미는 중에는 하지 않는다. 계정 맞추기가 끝날 때와 꾸미기를 마치고 첫 화면으로 돌아올 때(closeDesign) 한다:
// 새로 고침하면 첫 화면을 거치지 않고 하던 그림을 다시 여는 탭은 맞추기 때 꾸미는 중이라 건너뛰었기 때문이다.
let sharingDecks = null;
function shareFileDecks() {
  sharingDecks ||= shareFileDecksNow().finally(() => { sharingDecks = null; });
  return sharingDecks;
}
const sameFileDeck = (r, deck, part) => r.fileDeck?.id === deck.id && r.fileDeck.part === part && r.fileDeck.parts === deck.documents.length;
async function shareFileDecksNow() {
  if (S.open || !S.list) return;
  const byId = new Map(S.list.map((r) => [r.id, r]));
  for (const deck of localFileDecks()) {
    // fileDeckOf(designs.js)가 받는 모양만: 이름표 모양 · 파트 2~100개
    if (!/^[a-z][a-z0-9]{5,31}$/.test(deck.id) || deck.documents.length < 2 || deck.documents.length > 100) continue;
    for (const [part, id] of deck.documents.entries()) {
      const listed = byId.get(id);
      if (!listed || sameFileDeck(listed, deck, part)) continue;
      if (S.open) return;
      try {
        // 목록을 읽은 뒤에 고쳐졌을 수 있으니 저장소의 것을 다시 읽어 그 위에 묶음만 더한다(방금 고친 것을 덮지 않게).
        const r = await getDesign(id);
        if (!r || sameFileDeck(r, deck, part)) continue;
        if (S.open) return;
        const saved = await putAfter({ ...r, fileDeck: fileDeckFor(deck, part), updatedAt: (r.updatedAt || 0) + 1 }, r);
        upsert(saved);
        if (accountFor(saved)) pusher.queue(saved);
      } catch (error) { console.warn(error); }
    }
  }
}
function keepFileDeck(deck) {
  try {
    const known = new Set(deck.documents), rest = localFileDecks().filter((d) => !d.documents.some((id) => known.has(id)));
    localStorage.setItem(fileDecksKey(), JSON.stringify([...rest, deck].slice(-MAX_DESIGNS)));
  } catch (error) { console.warn(error); }
}
function homeTools(paint) {
  const seg = (items, now, pick, label) => el('div', { class: 'cv-seg cv-list-seg', role: 'group', 'aria-label': label }, ...items.map(([id, name]) => el('button', {
    class: `cv-seg-btn${now === id ? ' on' : ''}`, type: 'button', 'aria-pressed': String(now === id), dataset: { homeKind: id },
    onClick: (e) => { pick(id); for (const b of e.currentTarget.parentNode.children) { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } keepHomeView(); paint(); },
  }, name)));
  const find = el('input', { class: 'cv-list-find', type: 'search', placeholder: '이름으로 찾기', 'aria-label': '내 그림 이름으로 찾기', value: homeView.query,
    onInput: (e) => { homeView.query = e.target.value; paint(); } });
  const order = el('select', { class: 'cv-list-sort', 'aria-label': '늘어놓는 차례', dataset: { homeSort: '' },
    onChange: (e) => { homeView.sort = e.target.value; keepHomeView(); paint(); } },
    ...HOME_SORTS.map(([id, name]) => el('option', { value: id, selected: homeView.sort === id }, name)));
  return el('div', { class: 'cv-list-tools' }, seg(HOME_KINDS, homeView.kind, (id) => { homeView.kind = id; }, '보여 줄 그림'), find, order);
}
// 한 PPT 의 파트들: 한 칸(첫 파트의 첫 장 · 모두 몇 쪽 · 파트 몇 개). 열면 첫 파트를 연다(전체 자료가 있으면 편집기가 모든 파트를 잇는다).
// "파트 보기"를 누르면 바로 아래에 파트 칸들이 펼쳐진다. 지우기는 파트를 모두 휴지통에 한 묶음으로 옮긴다(계정에서는 지운다).
function deckCards(entry, paint) {
  const first = entry.records[0], open = openDeck === entry.key;
  const edit = el('button', { class: 'btn btn-primary small cv-item-open', type: 'button', onClick: () => openEntry(first, edit) }, '꾸미기');
  const parts = el('button', { class: 'btn small cv-deck-parts', type: 'button', 'aria-expanded': String(open), onClick: () => { openDeck = open ? '' : entry.key; paint(); } }, open ? '파트 접기' : `파트 ${entry.records.length}개`);
  const del = el('button', { class: 'cv-item-del', type: 'button', title: '이 PPT 의 파트를 모두 휴지통으로 옮기기', onClick: async () => {
    if (del.dataset.armed !== '1') {
      del.dataset.armed = '1'; relabel(del, `파트 ${entry.records.length}개 모두 휴지통으로?`); del.classList.add('armed'); card.classList.add('arming');
      setTimeout(() => { if (del.isConnected) { del.dataset.armed = ''; relabel(del, '지우기'); del.classList.remove('armed'); card.classList.remove('arming'); } }, 4000);
      return;
    }
    for (const b of [edit, parts, del]) b.disabled = true;
    if (await discard(entry.records, { name: entry.name, deck: homeGroups(S.list || []).find((g) => `g:${g.id}` === entry.key) || null })) render();
    else for (const b of [edit, parts, del]) b.disabled = false;
  } }, ...face('trash', '지우기'));
  const when = whenText(entry.updatedAt || entry.createdAt);
  const card = el('article', { class: 'cv-item cv-deck', dataset: { id: first.id, deck: entry.key } },
    el('button', { class: 'cv-thumb', type: 'button', 'aria-label': `${entry.name} 열기`, onClick: () => openEntry(first, edit) }, thumb(first),
      el('span', { class: 'cv-pages', text: `${entry.pages}장` }), el('span', { class: 'cv-deck-badge', text: first.source?.kind === 'pdf' ? 'PDF' : 'PPT' })),
    el('div', { class: 'cv-item-body' },
      el('span', { class: 'cv-item-name', text: entry.name, title: entry.name }),
      el('span', { class: 'cv-item-when' }, el('span', { text: `파트 ${entry.records.length}개` }), when ? el('span', { text: when }) : null),
      cardLinks(entry.records.map(record=>record.id),entry.name),
      el('div', { class: 'cv-item-row' }, edit, parts, del)));
  if (!open) return [card];
  return [card, el('div', { class: 'cv-deck-open', role: 'group', 'aria-label': `${entry.name} 파트` }, ...entry.records.map((r) => itemCard(r)))];
}
// 계정에만 있는 그림(목록 먼저, sync.js): 이름과 고친 때만 알고 내용은 아직 계정에 있다. 고르면 그때 내려받아 이 기기에 적고 연다.
// 작은 그림은 계정이 첫 장을 따로 주면(sync.cover) 그것으로, 아니면 이름 첫 글자로 그린다.
const taking = new Map();          // 지금 내려받는 칸 → 받은 수(그동안은 다시 맞추지 않는다)
const covers = new Map();          // 그림 이름표:고친 때 → 첫 장만 든 작은 기록 | null | 받는 중인 약속
let coverLane = Promise.resolve();
function cloudCover(row) {
  const key = `${row.id}:${row.updatedAt}`;
  if (covers.has(key)) return covers.get(key);
  if (typeof sync?.cover !== 'function') { covers.set(key, null); return null; }
  const job = coverLane = coverLane.then(async () => {
    let mini = null;
    try {
      const slide = await sync.cover(row);
      if (slide) mini = migrateRecord({ id: row.id, name: row.name, ratio: row.ratio, ...(row.size ? { size: row.size } : {}), slides: [slide], updatedAt: row.updatedAt });
    } catch (error) { console.warn(error); }
    covers.set(key, mini);
    return mini;
  });
  covers.set(key, job);
  return job;
}
function cloudThumb(entry) {
  const cover = cloudCover(entry.rows[0]);
  if (cover && typeof cover.then !== 'function') { try { return thumb(cover); } catch (error) { console.warn(error); } }
  const blank = el('span', { class: 'cv-cloud-cover', 'aria-hidden': 'true', text: entry.name.slice(0, 1) });
  if (cover) cover.then((mini) => { if (mini && blank.isConnected) { try { blank.replaceWith(thumb(mini)); } catch (error) { console.warn(error); } } });
  return blank;
}
function cloudCard(entry) {
  const rows = entry.rows, many = rows.length > 1;
  const busy = (on) => { for (const b of [take, del, card.querySelector('.cv-thumb')]) if (b) b.disabled = on; };
  const takingText = () => (many ? `받는 중 ${taking.get(entry.key) || 0}/${rows.length}` : '받는 중…');
  const go = async () => {
    if (S.open || moving || taking.has(entry.key)) return;
    if (homeEntries(S.list || [], homeGroups(S.list || [])).length >= MAX_DESIGNS) { toast(`이 브라우저에는 그림을 ${MAX_DESIGNS}개까지 둘 수 있어요. 안 쓰는 그림을 지우고 다시 받아 주세요.`, 7000); return; }
    // 받는 동안 첫 화면이 다시 그려져도(다른 맞추기) 그 칸의 단추에 몇 개째인지 이어서 적는다.
    const label = (done) => { taking.set(entry.key, done); const now = app.querySelector(`.cv-cloud[data-cloud="${CSS.escape(entry.key)}"] .cv-item-open`); if (now) now.textContent = takingText(); };
    label(0); busy(true);
    let saved = null;
    try { saved = await takeListed(sync, { put: async (r) => await putDesignIf(r, null) || getDesign(r.id), ledger }, rows, label); }
    catch (ex) { console.warn(ex); toast('계정에서 받지 못했어요. 잠시 뒤 다시 눌러 주세요.', 5000); }
    finally { taking.delete(entry.key); }
    // 받은 것은 이 기기의 목록으로 옮긴다(일부만 받았으면 못 받은 파트만 계정 칸으로 남는다). 그사이 다른 그림을 꾸미고 있어도 목록에는 넣어 둔다.
    try {
      const stored = new Map((await listCards()).map((r) => [r.id, r])), got = new Set();
      for (const r of rows) if (stored.has(r.id)) { upsert(stored.get(r.id)); got.add(r.id); }
      S.cloud = S.cloud.filter((r) => !got.has(r.id));
    } catch (ex) { console.warn(ex); }
    if (S.open || S.phase !== 'home') return;
    render();
    if (saved?.[0]) openEntry(saved[0], app.querySelector(`.cv-item[data-id="${saved[0].id}"] .cv-item-open`));
  };
  const take = el('button', { class: 'btn btn-primary small cv-item-open', type: 'button', onClick: go }, '받아서 열기');
  const del = el('button', { class: 'cv-item-del', type: 'button', title: many ? '이 PPT 의 파트를 계정에서 모두 지우기(휴지통에 남지 않아요)' : '이 그림을 계정에서 지우기(휴지통에 남지 않아요)', onClick: async () => {
    if (del.dataset.armed !== '1') {
      del.dataset.armed = '1'; relabel(del, many ? `${rows.length}개 파트 모두 지울까요?` : '한 번 더 누르면 지워져요'); del.classList.add('armed'); card.classList.add('arming');
      setTimeout(() => { if (del.isConnected) { del.dataset.armed = ''; relabel(del, '지우기'); del.classList.remove('armed'); card.classList.remove('arming'); } }, 4000);
      return;
    }
    busy(true);
    const gone = new Set();
    for (const r of rows) { try { await sync.drop(r.id); ledger?.forget(r.id); gone.add(r.id); } catch (ex) { console.warn(ex); } }
    S.cloud = S.cloud.filter((r) => !gone.has(r.id));
    toast(gone.size === rows.length ? (many ? `PPT 파트 ${gone.size}개를 계정에서 지웠어요.` : '그림을 계정에서 지웠어요.') : '계정에서 다 지우지 못했어요. 새로 고침하고 다시 해 봐요.', 4000);
    if (!S.open && S.phase === 'home') render();
  } }, ...face('trash', '지우기'));
  const when = whenText(entry.updatedAt);
  const kind = rows[0].source?.kind === 'pdf' ? 'PDF' : entry.ppt ? 'PPT' : '';
  const card = el('article', { class: `cv-item cv-cloud${many ? ' cv-deck' : ''}`, dataset: { cloud: entry.key } },
    el('button', { class: 'cv-thumb', type: 'button', 'aria-label': `${entry.name} 계정에서 받아서 열기`, onClick: go }, cloudThumb(entry),
      el('span', { class: 'cv-cloud-badge' }, ic('cloud'), el('span', { text: '계정에 있어요' })), kind ? el('span', { class: 'cv-deck-badge', text: kind }) : null),
    el('div', { class: 'cv-item-body' },
      el('span', { class: 'cv-item-name', text: entry.name, title: entry.name }),
      el('span', { class: 'cv-item-when' }, el('span', { text: many ? `파트 ${rows.length}개` : ratioName(rows[0]) }), when ? el('span', { text: when }) : null),
      el('div', { class: 'cv-item-row' }, take, del)));
  if (taking.has(entry.key)) { take.textContent = takingText(); busy(true); }
  return card;
}
// 지운 그림을 계정에서도 지운다(기다리던 올리기도 그만둔다).
function dropFromAccount(record) {
  if (pusher) pusher.cancel(record.id);
  if (sync && syncsRecord(sync, record)) sync.drop(record.id).catch((ex) => { console.warn(ex); toast('계정에서는 지우지 못했어요. 새로 고침하면 다시 나타날 수 있어요.', 5000); });
  ledger?.forget(record.id);
}
// 그림 하나를 휴지통에 두지 않고 이 기기(와 계정)에서 지운다. 지웠으면 true. 보통은 discard 로 휴지통에 옮긴다.
async function dropRecord(record) {
  try {
    await removeDesign(record.id);
    dropFromAccount(record);
  } catch (ex) {
    console.error(ex);
    return false;
  }
  if (S.list) S.list = S.list.filter((r) => r.id !== record.id);
  tidyVideos(record.id, [], videosOf(record));      // 그 그림에 딸린 영상 파일도 이 기기에서 지운다
  tidyVoices(record.id, [], voicesOf(record));      // 녹음 파일도
  dropHistory(record.id).catch((error) => console.warn(error));   // 그 그림의 버전 기록도
  return true;
}
// ---------- 휴지통(app/trash.js · app/trash-panel.js) ----------
// 지운 그림은 이 기기에 30일 동안 둔다. 계정에서 지우는 일은 예전 그대로다.
function trashButton() {
  const n = S.trash.length;
  return el('button', { class: 'btn small cv-trash-open', type: 'button', hidden: !n, dataset: { trashOpen: '' }, title: '지운 그림을 보고 되살려요', onClick: openTrash }, ...face('trash', `휴지통 ${n}개`));
}
async function loadTrash(rows = null) {
  S.trash = shownRows(rows || await listTrash(), await designIds());
  app.querySelector('.cv-trash-open')?.replaceWith(trashButton());
  return S.trash;
}
async function bootTrash(ids) {
  const rows = await sweepTrash(purgeTrash);
  await loadTrash(rows);
  await pruneHistory([...ids, ...rows.flatMap((row) => row.parts.map((p) => p.id))]);
}
// 저장 공간이 모자랄 때 덧붙이는 말: 지운 그림도 휴지통에 있는 동안은 자리를 차지한다.
const trashHint = () => (S.trash.length ? ' 첫 화면의 휴지통을 비우면 자리가 생겨요.' : '');
/** 그림들을 한 묶음으로 휴지통에 옮긴다(records: 카드). 휴지통에 담지 못하면 바로 완전히 지울지 묻는다. 내 그림 목록이 바뀌었으면 true. */
async function discard(records, { name = '', deck = null } = {}) {
  const many = records.length > 1, synced = records.some((r) => !!sync && syncsRecord(sync, r));
  try { await moveToTrash(records, { synced, name, deck }); }
  catch (ex) {
    console.warn(ex);
    if (ex.code === 'TRASH_MISSING') {
      try { S.list = await listCards(); } catch (error) { console.warn(error); return false; }
      toast('다른 창에서 먼저 지운 그림이 있어 목록을 새로 맞췄어요.', 4000);
      return true;
    }
    if (ex.code !== 'TRASH_WRITE') { toast('지우지 못했어요. 새로 고침하고 다시 해 봐요.', 4000); return false; }
    if (!await askWithoutTrash(records.length)) return false;
    let gone = 0;
    for (const record of records) if (await dropRecord(record)) gone++;
    toast(gone === records.length ? '완전히 지웠어요.' : gone ? `파트 ${gone}개만 지웠어요. 새로 고침하고 다시 해 봐요.` : '지우지 못했어요. 새로 고침하고 다시 해 봐요.', 4000);
    return gone > 0;
  }
  const ids = new Set(records.map((r) => r.id));
  if (S.list) S.list = S.list.filter((r) => !ids.has(r.id));
  toast(`${many ? `파트 ${records.length}개를` : '그림을'} 휴지통으로 옮겼어요. 30일 안에 되살릴 수 있어요.${synced ? ' 계정에서는 지웠어요.' : ''}`, 4500);
  for (const record of records) dropFromAccount(record);
  await loadTrash().catch((error) => console.warn(error));
  return true;
}
/** 휴지통의 줄들을 완전히 지운다: 담긴 그림과, 다른 그림(휴지통의 다른 그림 포함)이 쓰지 않는 딸린 영상 · 녹음, 버전 기록까지. */
async function purgeTrash(rows) {
  const keys = new Set(rows.map((r) => r.key)), rest = (await listTrash()).filter((r) => !keys.has(r.key));
  const cards = [...(await listCards()), ...(S.list || [])], videos = await listVideos(), voices = await listVoices();
  const kept = new Set([...await designIds(), ...rest.flatMap((r) => r.parts.map((p) => p.id))]);
  const gone = new Set(rows.flatMap((r) => r.parts.map((p) => p.id)).filter((id) => !kept.has(id)));
  for (const row of rows) await dropTrash(row);
  // 되살린 사본이나 계정에서 다시 받은 같은 그림이 있으면(kept) 그 그림에 딸린 것은 두고, 이 줄이 쓰던 것만 살핀다.
  const unused = (files, used, more) => unusedVideos(files.map((f) => (gone.has(f.design) ? { ...f, design: '-' } : f)), '-', used, more);
  try {
    const lost = unused(videos, [...cards.flatMap(videosOf), ...rest.flatMap((r) => r.videos)], rows.flatMap((r) => r.videos));
    await removeVideos(lost);
    for (const key of lost) dropScene(key);
    await removeVoices(unused(voices, [...cards.flatMap(voicesOf), ...rest.flatMap((r) => r.voices)], rows.flatMap((r) => r.voices)));
    for (const id of gone) await dropHistory(id);
  } catch (error) { console.warn(error); }
}
/** 휴지통의 한 줄을 내 그림으로 되살린다. 계정에서 지운 그림은 새 이름표로 되살린다(지웠다는 표시 때문에 도로 지워지지 않게). */
async function restoreTrashed(row) {
  const say = (text, cause) => Object.assign(new Error(text, { cause }), { userMessage: text });
  if (homeEntries(S.list || [], homeGroups(S.list || [])).length >= MAX_DESIGNS) throw say(`내 그림은 ${MAX_DESIGNS}개까지 둘 수 있어요. 안 쓰는 그림을 지운 뒤 되살려 주세요.`);
  const before = new Set(await designIds());
  let made;
  try {
    const first = sync && !row.synced ? await readTrashed(row) : null;
    made = await restoreRecords(row, { fresh: row.synced || !!(first && syncsRecord(sync, first)) });
  } catch (error) { throw say('되살리지 못했어요. 휴지통에 그대로 있어요. 저장 공간을 확인한 뒤 다시 해 주세요.', error); }
  if (made.changed) {
    // 딸린 것들도 새 이름표를 따라간다. 여기서 하나를 못 해도 그림은 이미 온전히 되살아났다.
    try {
      for (const [from, to] of made.ids) if (!before.has(from)) await moveHistory(from, to);
      const owners = new Map([...made.ids].filter(([from]) => !before.has(from)));
      await ownVideos(row.videos, owners); await ownVoices(row.voices, owners);
    } catch (error) { console.warn(error); }
    // 묶음에서 한 파트만 지웠다 되살린 것: 이 기기에 적어 둔 묶음의 그 자리를 새 이름표로 바꾼다.
    if (!row.deck) for (const deck of localFileDecks()) if (deck.documents.some((id) => made.ids.has(id))) keepFileDeck({ ...deck, documents: deck.documents.map((id) => made.ids.get(id) || id) });
  }
  await dropTrash(row).catch((error) => console.warn(error));
  for (const id of made.ids.values()) upsert(await getDesign(id));
  render();
  // 계정에는 그림을 하나씩 읽어 올린다(맞추기). 이미 맞추는 중이면 끝난 뒤에 다시 맞춘다.
  if (sync && !S.error) void Promise.resolve(syncing).then(() => syncAccount({ quiet: true })).catch((error) => console.warn(error));
}
function openTrash() {
  openTrashPanel({
    load: loadTrash, account: !!sync, purge: purgeTrash, restore: restoreTrashed,
    cover: async (row) => { const raw = await readTrashed(row); return raw ? thumb(cardOf(migrateRecord(raw))) : null; },
  });
}
// 목록의 그림을 연다. 이 기기에 저장된 가장 새것을 읽는다. 목록은 첫 장만 든 카드라 그것으로는 열 수 없다:
// 읽지 못했으면(다른 창에서 지운 그림) 알리고 목록을 다시 모은다. 그림 전체를 받았으면(방금 저장한 것) 그것을 연다.
async function openEntry(entry, btn) {
  if (S.open || moving) return;
  if (btn) btn.disabled = true;      // 계정에서 방금 받은 그림은 거르기에 가려 칸이 없을 수 있다(cloudCard)
  let record = null;
  try { record = (await getDesign(entry.id)) || (isCard(entry) ? null : entry); } catch (ex) { console.warn(ex); toast(`열지 못했어요 (${ex.code || '저장소 오류'}). 원본은 그대로 남아 있어요.`); if (btn) btn.disabled = false; return; }
  if (!record) {
    toast('이 그림이 이 기기에 없어요. 목록을 다시 불러올게요.', 4000);
    if (!S.open && S.phase === 'home') refresh();
    return;
  }
  const ready = () => !S.open && S.phase === 'home';
  if (!ready()) return;
  upsert(record);
  // 목록의 그 작은 그림이 커지면서 꾸미는 화면의 그림이 된다.
  transit(() => { if (ready()) openDesign(record, false); }, 'open', btn?.closest('.cv-item')?.querySelector('.cv-thumb .fe-card'));
}

// ---------- 꾸미기 ----------
function openDesign(record, isNew) {
  record = migrateRecord(record);
  setupApp(record);
  const O = {
    record: { ...record }, persistedRecord:structuredClone(record), timer: 0, dirty: false, saved: !isNew, closed: false, editor: null, status: null, nameInput: null,
    // 슬라이드: slides 는 모든 장, at 은 지금 꾸미는 장의 번호. 편집기는 한 번에 한 장만 꾸민다(장을 바꿀 때 바꿔 끼운다).
    slides: record.slides.map((d) => ({ bg: d.bg, items: d.items, ...slideExtra(d) })), at: 0, strip: null, thumbTimer: 0, shapes: null, shell: null, alert: null,
  };
  delete O.record.slides;                // 슬라이드는 O.slides 가 맡는다(저장할 때 다시 넣는다)
  S.open = O;
  if (!isNew) places?.opened(O);         // 읽고 여는 사이에 저장소가 바뀌었으면 새것으로 바꿔 끼운다
  rememberOpen(O);
  // 버전 기록: 열 때의 판(바로 앞 판과 같으면 남기지 않는다). 기록을 남기지 못해도 꾸미기는 그대로 한다.
  if (!isNew) keepVersion(record, 'open');
  // 방금 계정과 맞춘 것이 아니면, 다른 기기에서 고친 것이 있는지 열자마자 한 번 본다.
  if (!isNew && accountFor(record)) queueMicrotask(() => { if (S.open === O && !syncing && Date.now() - syncedAt > 3000) lookAgain({ force: true }); });
  const first = isNew ? '꾸미기 시작하면 저절로 저장돼요' : accountFor(record) ? '저장돼 있어요' : '이 기기에 저장돼 있어요';
  O.status = el('span', { class: 'cv-status', role: 'status', text: first, title: first });
  // 저장하지 못했을 때는 위 막대 아래에 띠로 한 번 더 알린다(위 막대의 글은 자리가 좁아 잘릴 수 있다).
  O.alertText = el('span', { 'aria-hidden': 'true' });
  // 이 기기에 저장하지 못했을 때(O.localOk === false)만 보이는 단추: 다시 저장 · 지금 화면을 온바탕 파일로 받아 두기
  O.alertTools = el('span', { class: 'cv-notice-tools', hidden: true },
    el('button', { class: 'btn', type: 'button', dataset: { saveFile: '' }, title: '지금 화면의 모습을 파일로 받아 둬요. 첫 화면의 "온바탕 파일 열기"로 다시 열어요', onClick: () => { void makeOnbatangFile(O, { live: true }); } }, '온바탕 파일로 받아 두기'),
    el('button', { class: 'btn', type: 'button', dataset: { saveAgain: '' }, onClick: () => { void saveAgain(O); } }, '다시 저장하기'));
  O.alert = el('div', { class: 'cv-alert', hidden: true }, O.alertText, O.alertTools);
  // 다른 창 · 다른 기기에서도 고쳐 사본을 남겼을 때의 띠(tellTwin)
  O.notice = el('div', { class: 'cv-alert cv-notice', role: 'status', hidden: true });
  const name = O.nameInput = el('input', {
    class: 'cv-name', type: 'text', value: record.name, maxlength: String(MAX_NAME), 'aria-label': '그림 이름', title: '그림 이름(눌러서 바꿔요)',
    onInput: () => { O.record.name = name.value; touched(O); },
    onKeydown: (e) => { if (e.key === 'Enter') name.blur(); },
  });
  O.editor = createEditor({
    inspector: true,
    onToolOpen: () => O.workspace?.openTools(),
    onToolClose: () => O.workspace?.closeTools(),
    onShowCanvas: () => O.workspace?.uncover(),
    // 넣은 조각이 보이게 하고, 장 목록을 접어 둔 화면에서 도구 칸이 그 조각을 가리면 칸을 닫는다.
    onInsert: () => { O.workspace?.inserted(); requestAnimationFrame(() => { if (O.closed) return; O.canvasView?.reveal(); O.workspace?.uncover(O.canvasView?.picked() || null, 14); }); },
    colorPalettes,
    design: O.slides[0],
    onChange: () => touched(O),
    // 되돌리기는 자료 전체의 차례로(다른 장의 일 · 장을 지운 일까지): 아래 '되돌리기(자료 전체)'.
    onRemember: () => noteEdit(O),
    onUnremember: () => dropEdit(O),
    hostHistory: { undo: () => stepUndo(O, true), redo: () => stepUndo(O, false), canUndo: () => canStep(O, true), canRedo: () => canStep(O, false) },
    uploadImage: photoToData,
    // 같이 고치기: 내가 고른 것을 알리고, 다른 사람이 고르고 있는 것은 고르지 못한다(그 사람의 색 테두리).
    onSelect: () => coSelect(O),
    lockedBy: (item) => (O.co && item?.id ? O.co.lockedBy(O.slides[O.at]?.id || '', item.id)?.name || '' : ''),
    documentImport: importAction?.editorLabel ? {
      label: importAction.editorLabel,
      description: importAction.editorDescription || '지금 그림을 저장한 뒤 PPT 자료를 가져와요.',
      open: () => importFromEditor(O),
    } : null,
    notify: toast,
    // 같이 고치는 사람의 온바탕이 표를 모르는 옛 판이면 표를 넣지 않는다(그 사람 화면에서 빠지거나, 시작한 사람의 그림으로 다시 맞출 때 사라진다)
    tableNote: () => (O.co?.lacks?.('table') ? TABLE_NOTE : ''),
    mayInsert: items => mayShow(O, [{ items }]),
    canPaste: item => [...(item.assetRefs || []), ...(item.source?.assetId ? [item.source.assetId] : [])]
      .every(id => O.record.assets.some(asset => asset.id === id)),
    // 올린 파일 목록: 이 그림에 올린 사진들(슬라이드가 여러 장이어도 목록은 하나다). 저장할 때 편집기에서 꺼내 기록에 넣는다.
    uploads: libraryOf(record.uploads, record.slides),
    // 지금 꾸미는 장 말고 다른 장에서 그 사진을 쓴 곳의 수("쓰는 중" 표시와, 지우기 전에 알려 줄 때 쓴다).
    usedElsewhere: (url) => O.slides.reduce((n, d, i) => n + (i === O.at ? 0 : d.items.filter((it) => it && it.t === 'image' && it.url === url).length), 0),
    // 올린 파일을 지웠다: 다른 장에서 쓴 것도 지운다(지금 장은 편집기가 지운다). 띠의 작은 그림을 다시 그린다.
    // 움직임 칸의 "모든 장에 똑같이"
    onMotionAll: (motion) => applyMotionAll(O, motion),
    onPhotoStudy: !embedMode ? item=>configureActivity(O,false,{x:item.x,y:item.y}) : null,
    motionSets: { open: () => offerMotionSets(O) },
    slideFlow: { open: () => offerSlideFlow(O) },
    // 카드의 빈 곳(과 그 둘레)을 우클릭하면 나오는 장(슬라이드) 메뉴
    slideMenu: () => slideMenuGroups(O),
    outline: { open: () => openOutline(O) },
    roster: { open: () => openRoster(O) },
    deckStyle: { open: () => openDeckStyle(O) },
    links: { pages: () => goPages(O) },
    myTemplates: { open: () => openMine(O) },
    // 영상 장면(그 장의 바탕에 까는 영상): 파일은 이 기기에 두고(videos.js), 어느 그림에 딸린 것인지 함께 적는다.
    // 저장하지 못하면 오류가 나고, 편집기가 영상을 넣지 않은 채 알린다(저장되지 않은 영상을 그림에 적어 두지 않는다).
    saveVideo: embedMode ? null : (made) => saveVideo({ blob: made.blob, design: O.record.id, seconds: made.seconds }),
    createCamera: !embedMode && canRecord() ? createCamera : null,
    videoNote: videoMB() && accountFor(record) ? `영상 파일도 내 계정에 올라가요(한 개 ${videoMB()}MB까지). 더 큰 영상은 이 기기에만 있으니 유튜브 주소로 넣으면 어디서나 틀어져요.` : '영상 파일은 이 기기에만 저장돼요. 다른 기기에서 이 그림을 열면 영상 자리가 비어 보여요.',
    videoHint: canFilmScenes() ? '영상은 "발표"할 때와 영상으로 내려받을 때 소리와 함께 틀어져요. 그림으로 내려받으면 첫 모습이 나와요.' : '',
    onRemoveUpload: (img) => {
      const next = dropPhoto(O.slides, img.url);
      if (next === O.slides) return;
      O.slides = next;
      dropUndo(O);                                // 다른 장에서도 지웠다: 되돌리면 앞뒤가 맞지 않는다
      renderStrip(O);
    },
    // 실행 취소·다시 실행으로 그림의 모양이 되돌아갔을 때: 고른 모양 표시와 기록을 맞춘다.
    onAspect: (aspect) => {
      // 정해진 모양(4:5 등)으로 되돌아왔으면 그 모양의 크기로 적는다(7.2:9 처럼 적히면 내 그림의 모양 이름을 알 수 없었다). PPT 는 원본 단위를 지킨다.
      const preset = O.record.source?.kind !== 'pptx' && presetOf(aspect);
      const [width, height] = preset ? preset.id.split(':').map(Number) : [aspect * O.record.size.height, O.record.size.height];
      O.record.size = { width, height, unit: preset ? 'px' : O.record.size.unit };
      O.record.ratio = `${width}:${height}`;
      configure({ sheet: sheetOf(O.record) });
      markRatio(O, shapes);
    },
  });
  // 편집기에 장을 끼우는 길 가운데 되돌리기 기록을 이어 가도 되는 것은 showSlide 뿐이다(장 넘기기 · 장 더하기/지우기 · 되돌리기).
  // 그 밖의 길(찾아 바꾸기 · 개요 · 가져오기 · 같이 고치기 · 다시 불러오기)은 다른 장까지 바꾸므로 기록을 비운다.
  const setRaw = O.editor.setDesign, forgetRaw = O.editor.forget;
  O.editor.setDesign = (next, opts) => { if (!opts?.kept) dropUndo(O); const result = setRaw(next, opts); syncHtmlWorkspace(O); return result; };
  O.editor.forget = () => { dropUndo(O); forgetRaw(); };
  const down = el('button', { class: 'btn btn-primary cv-down-btn', type: 'button', title: '그림·영상·PPTX로 내려받아요', onClick: () => askDownload(O, down) }, ...face('download', '내려받기'));
  let acceptsMaterial = false;
  try { acceptsMaterial = !!materialAction && (!materialAction.accepts || materialAction.accepts(record)); } catch { /* An optional host action must fail closed. */ }
  const material = acceptsMaterial ? el('button', {class: 'btn cv-material-btn', type: 'button', dataset: {materialAction: ''}, onClick: () => saveMaterialFromEditor(O)}, materialAction.label) : null;
  let acceptsLesson=false;try{acceptsLesson=!!lessonAction&&(!lessonAction.accepts||lessonAction.accepts(record));}catch{}
  const lesson=acceptsLesson?el('button',{class:'btn cv-lesson-btn',type:'button',dataset:{lessonAction:''},onClick:()=>openLessonFromEditor(O)},lessonAction.label):null;
  const accountLibrary=accountAction?el('button',{class:'btn cv-account-btn',type:'button',dataset:{accountAction:''},onClick:()=>openLessonFromEditor(O,accountAction)},accountAction.label):null;
  const share = shareAction ? el('button', { class: 'btn cv-share-btn', type: 'button', dataset: { shareAction: '' }, title: shareAction.title || '보기 전용 링크로 나눠요', onClick: () => openShareFromEditor(O) }, ...face('link', shareAction.label)) : null;
  const show = el('button', { class: 'btn cv-show-btn', type: 'button', title: '화면 가득 보여 줘요', onClick: () => present(O) }, ...face('play', '발표'));
  const co = O.coButton = coEdit && !embedMode ? el('button', { class: 'btn cv-co-btn', type: 'button', dataset: { coEdit: '' }, title: '링크를 받은 사람과 이 그림을 함께 고쳐요', 'aria-expanded': 'false', onClick: () => toggleCoPanel(O) }, ...face('people', '같이 고치기'), el('span', { class: 'cv-co-dots', 'aria-hidden': 'true' })) : null;
  // 그림의 모양: 꾸미는 화면 안에서 바로 바꾼다. 놓아 둔 도형과 사진은 찌그러지지 않게 편집기가 맞춰 준다.
  const shapes = el('div', { class: 'cv-shapes', role: 'group', 'aria-label': '그림의 모양' }, ...RATIOS.map((r) => {
    const icon = el('span', { class: 'cv-shape-icon', 'aria-hidden': 'true' });
    icon.style.aspectRatio = String(r.aspect);
    if (r.aspect > 2) Object.assign(icon.style, { width: '26px', height: 'auto', minHeight: '8px' });
    return el('button', {
      class: 'cv-shape', type: 'button', title: `${r.name} (${r.id}) · ${r.desc}`, 'aria-label': r.name, dataset: { ratio: r.id },
      onClick: () => setRatio(O, r.id),
    }, icon, el('span', { class: 'cv-shape-name', text: r.name }));
  }));
  O.shapes = shapes;
  const canvasRatio = O.ratioLabel = el('span', { class: 'cv-ratio-current', role: 'status', 'aria-live': 'polite', dataset: { canvasRatio: '' } });
  shapes.prepend(canvasRatio);
  // 위 막대: 나가기 · 이름 · 저장 상태 | 모양 · 발표 · 내려받기
  const mark = brand ? el(onBrandClick ? 'button' : 'span', onBrandClick ? {
    class: 'cv-brand cv-brand-link', type: 'button', title: `저장하고 ${brand.name} 홈으로`,
    'aria-label': `${brand.name} 홈으로`, onClick: (e) => closeToHost(O, e.currentTarget),
  } : { class: 'cv-brand', title: brand.name }, el('img', { src: brand.logo, alt: brand.name })) : null;
  // 들여쓰기: 닫기(초안은 이 기기에 남는다) · 다 했어요(저장을 마친 뒤 부른 앱에 그림과 원본을 넘긴다).
  // 단추 글은 부른 곳이 바꿀 수 있다(doneLabel · closeLabel, 받은함의 "선생님께 보내기" 등). close 를 주지 않으면 닫기 단추가 없다.
  const embedBar = embedMode ? (() => {
    const doneText = embedMode.doneLabel || '다 했어요';
    const done = el('button', { class: 'btn btn-primary cv-embed-done', type: 'button', dataset: { embedDone: '' }, title: embedMode.doneTitle || '다 만든 그림을 보내요', onClick: async () => {
      if (done.disabled) return;
      done.disabled = true; relabel(done, '보내는 중…');
      try { await embedMode.done(O.record.id); } catch (error) { toast(String(error?.message || '그림을 보내지 못했어요. 다시 눌러 주세요.').slice(0, 200), 4500); }
      finally { if (done.isConnected) { done.disabled = false; relabel(done, doneText); } }
    } }, ...face('check', doneText));
    const close = typeof embedMode.close === 'function' ? el('button', { class: 'btn btn-ghost cv-embed-close', type: 'button', dataset: { embedClose: '' }, title: embedMode.closeTitle || '보내지 않고 닫아요(꾸미던 것은 이 기기에 남아요)', onClick: () => embedMode.close(O.record.id) }, ...face('back', embedMode.closeLabel || '닫기')) : null;
    return { done, close };
  })() : null;
  const bar = el('header', { class: 'cv-bar' },
    el('span', { class: 'onba-editor-logo' }, onbatangLogo()),
    ...(mark ? [mark, el('span', { class: 'cv-bar-sep cv-brand-sep', 'aria-hidden': 'true' })] : []),
    el('button', { class: 'btn btn-ghost cv-back', type: 'button', title: '저장하고 내 그림으로 돌아가요', onClick: (e) => closeDesign(O, e.currentTarget) }, ...face('back', '내 그림')),
    el('span', { class: 'cv-bar-sep', 'aria-hidden': 'true' }),
    el('div', { class: 'cv-document-name' }, name, O.status),
    documentMenu([
      ['자료 관리', historyButton(O), O.record.story&&el('button',{class:'btn',type:'button',dataset:{storyPhotos:''},onClick:()=>openStoryPhotos(O)},'이야기 사진'), material, lesson, accountLibrary, share, co],
      ['화면 비율', shapes],
      ['도움말', tourButton('editor', O)],
    ]), el('span', { class: 'cv-bar-gap' }),
    O.record.story&&el('button',{class:'btn',type:'button',dataset:{storyBoard:''},onClick:()=>openStoryBoard(O)},'이야기 작업실'),
    O.record.story&&el('button',{class:'btn cv-story-audit',type:'button',dataset:{storyAudit:''},onClick:()=>openModal(storyAuditView(O.record.story,currentSlides(O)),{wide:true})},'원고 대조'), show, down);
  // 들여쓰기 막대는 보통 막대 뒤에 만든다(이름 칸 · 저장 상태는 한 곳에만 놓일 수 있다).
  const embedHeader = embedBar ? el('header', { class: 'cv-bar cv-embed-bar' },
    el('span', { class: 'onba-editor-logo' }, onbatangLogo()), ...(embedBar.close ? [embedBar.close, el('span', { class: 'cv-bar-sep', 'aria-hidden': 'true' })] : []),
    el('div', { class: 'cv-document-name' }, name, O.status), documentMenu([['자료 관리', historyButton(O)], ['도움말', tourButton('editor', O)]]), el('span', { class: 'cv-bar-gap' }), embedBar.done) : null;
  const shell = editorShell(O, embedHeader || bar);
  syncHtmlWorkspace(O);
  // ? : 꾸미는 화면 단축키 표(글을 쓰는 칸에서는 그냥 글자다). 아무 데도 누르지 않은 때에도 듣도록 문서에 단다.
  const onHelpKey = (e) => {
    if (!shell.isConnected) { document.removeEventListener('keydown', onHelpKey); return; }
    if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || document.querySelector('.modal-backdrop, .cv-show')
      || e.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    e.preventDefault();
    openShortcuts();
  };
  document.addEventListener('keydown', onHelpKey);
  markRatio(O, shapes);
  setView('edit');
  app.replaceChildren(shell);
  O.editor.refresh();                    // 화면에 놓은 뒤에 다시 그려서 테두리·손잡이의 자리를 맞춘다
  renderStrip(O);
  if(activityAuthoring&&appMaker){O.assist=createAiHelper(assistHost(O));O.assistBox.replaceChildren(O.assist.node);}
  O.materialLoadingPromise=loadMaterialNavigation(O);
  // 처음 꾸미는 화면을 열면 사용법 안내를 한 번 보여 준다(이 기기에서 한 번). 언제든 ? 단추로 다시 본다.
  // 안내를 이미 본 기기에는 새 기능이 들어온 뒤 처음 열 때 새 기능 안내를 한 번 보여 준다(처음 온 기기의 안내에는 이미 들어 있다).
  if (embedMode) { markTourSeen('editor'); markTourSeen(NEWS_KEY); }
  else if (O.slides[O.at]?.web?.html) { /* HTML은 원본 화면을 가리지 않는다. */ }
  else if (!tourSeen('editor')) {
    const first = firstVisit(new Set(O.materialDeck ? O.materialDeck.documents.map((r) => r.id) : [O.record.id]));
    markTourSeen('editor');
    markTourSeen(NEWS_KEY);
    if (first) setTimeout(() => { if (!O.closed && app.dataset.view === 'edit') editorTour(O); }, 700);
  } else if (!tourSeen(NEWS_KEY)) {
    markTourSeen(NEWS_KEY);
    setTimeout(() => { if (!O.closed && app.dataset.view === 'edit') editorTour(O, { news: true }); }, 700);
  }
  window.scrollTo({ top: 0 });
}

/**
 * 장 중심 편집 화면: 위 막대(bar)·도구, 속성 줄, 캔버스, 아래 장 목록(좁은 화면에서는 속성과 장 목록이 서랍). O.strip · O.shell 을 채운다.
 * O 에는 editor 와 alert(저장하지 못했을 때의 띠)가 있어야 한다.
 */
function editorShell(O, bar) {
  const side = el('aside', { class: 'cv-side', 'aria-label': '넣을 것 고르기' }, O.editor.panel);
  side.addEventListener('click', (e) => {
    if (e.target.closest('.fe-layer')) requestAnimationFrame(() => O.canvasView?.reveal());      // 확대한 화면 밖의 조각을 겹 순서에서 골랐을 때
    const tab = e.target.closest('.fe-tab');
    if (!tab) return;
    O.activityConfig?.remove();O.activityConfig=null;
    const same = tab.classList.contains('on');
    const wasFolded = shell.classList.contains('folded');
    if (!wasFolded && same && tab.dataset.toolGroup) O.workspace.closeTools(); else O.workspace.openTools();
  }, true);
  // 장 목록과 선택 속성은 서로 독립적이다. 편집 엔진의 도구 DOM은 한 번만 놓는다.
  O.strip = el('div', { class: 'cv-strip', role: 'group', 'aria-label': '슬라이드' });
  // 슬라이드 목록의 작은 그림을 우클릭: 그 장을 고르고 장 메뉴(새 장 · 복제 · 옮기기 · 이 장부터 발표 · 지우기)를 띄운다.
  // 전체 자료의 다른 파트에 있는 장은 먼저 그 파트를 연다(누른 것과 같다).
  O.strip.addEventListener('contextmenu', (e) => {
    const tile = e.target.closest?.('.cv-slide');
    if (!tile || tile.classList.contains('add') || tile.disabled || O.inlineImport || O.closed) return;
    e.preventDefault();
    if (tile.dataset.slide === undefined) { tile.click(); return; }
    const i = Number(tile.dataset.slide);
    if (i !== O.at) goSlide(O, i);
    if (i !== O.at) return;
    O.editor.showMenu(e.clientX, e.clientY, slideMenuGroups(O, { strip: true }), { label: `${i + 1}번째 장 메뉴` });
  });
  const canvasBox = el('div', { class: 'cv-canvas' }, O.editor.stage);
  O.editor.setSelectionSurface(canvasBox);
  O.canvasView = bindCanvasView({ canvas: canvasBox, stage: O.editor.stage, cancelGesture: O.editor.cancelGesture, clear: () => O.workspace?.clearCanvas() || canvasBox.getBoundingClientRect() });
  const pageStep = (by, text) => el('button', { class: 'cv-page-step', type: 'button', 'aria-label': text, title: text, dataset: { trayStep: String(by) } }, ic('back'));
  const work = el('section', { class: 'cv-work', 'aria-label': '그림' },
    el('div', { class: 'cv-work-head' },
      el('button', { class: 'btn cv-pages-toggle', type: 'button', 'aria-expanded': 'false' }, ...face('layers', '장 목록')),
      O.editor.historyTools,
      el('div', { class: 'cv-page-steps', role: 'group', 'aria-label': '장 넘기기' }, pageStep(-1, '이전 장으로'), pageStep(1, '다음 장으로')),
      el('span', { class: 'cv-canvas-label', text: '편집 캔버스' }),
      el('button', {class: 'btn cv-html-action', type: 'button', onClick: () => openHtmlTextEditor(O)}, '글 수정'),
      el('button', {class: 'btn cv-html-action', type: 'button', dataset: {htmlEdit: ''}, title: '글, 그림, 색, 위치를 화면에서 마음대로 고쳐요(시험판)', onClick: () => openHtmlFreeEditor(O)}, '마음대로 고치기'),
      presentationAction&&el('button',{class:'btn cv-html-action',type:'button',dataset:{presentationDesign:''},onClick:()=>openPresentationMaker(O,'design')},'화면 편집'),
      presentationAction&&el('button',{class:'btn cv-html-action',type:'button',dataset:{presentationEdit:''},onClick:()=>openPresentationMaker(O)},'AI로 이어 만들기'),
      el('button', {class: 'btn cv-html-action', type: 'button', onClick: () => { O.editor.openTab('upload'); O.workspace.openTools(); }}, 'HTML 설정'),
      // AI-G 도우미: 장을 다듬어 달라고 부탁하거나(AI-G 를 이어 준 곳), AI 없이 움직임을 자동으로 다듬는다. 캔버스 오른쪽에 열리고 그만큼 캔버스가 비킨다.
      // AI는 AI-G를 이어 준 곳(GBE-AI Lab)에서만 쓴다. 독립 온바탕에는 AI 이름 없이 '움직임 다듬기'만 보인다.
      activityAuthoring && appMaker
        ? el('button', { class: 'cv-assist-toggle', type: 'button', 'aria-expanded': 'false', dataset: { assistToggle: '' }, title: 'AI-G 도우미: 장을 다듬고 움직임을 입혀요', onClick: () => toggleAssist(O) }, gaiOwl(), el('span', { class: 'cv-lbl', text: 'AI-G 도우미' }))
        : el('button', { class: 'cv-assist-toggle', type: 'button', 'aria-expanded': 'false', dataset: { assistToggle: '' }, title: '움직임 다듬기: 장의 모양을 보고 움직임을 입혀요', onClick: () => toggleAssist(O) }, ...face('motion', '움직임 다듬기')),
      el('button', { class: 'btn cv-properties-toggle', type: 'button', 'aria-expanded': 'false' }, ...face('pencil', '속성'))),
    canvasBox, O.htmlHost = el('div', {class: 'cv-html-live', hidden: true, dataset: {htmlWorkspace: ''}}),
    O.editor.notes, O.canvasView.controls);
  const properties = el('aside', { class: 'cv-properties cv-tools', 'aria-label': '선택 속성' },
    el('button', { class: 'cv-properties-close', type: 'button', 'aria-label': '속성 닫기' }, ic('close')),
    O.editor.toolbar);
  // 노트 칸을 펴 두었는지는 이 기기에 기억한다(다음에 열 때도 그대로).
  try { O.editor.notes.open = localStorage.getItem(NOTES_OPEN_KEY) === '1'; } catch { /* 저장 공간이 막힌 기기: 접어 둔다 */ }
  O.editor.notes.addEventListener('toggle', () => { try { localStorage.setItem(NOTES_OPEN_KEY, O.editor.notes.open ? '1' : '0'); } catch { /* 기억하지 못해도 칸은 그대로 쓴다 */ } });
  O.assistBox = el('aside', { class: 'cv-assist', 'aria-label': activityAuthoring && appMaker ? 'AI-G 도우미' : '움직임 다듬기' });
  const shell = O.shell = el('div', { class: 'cv-app cv-page-workspace folded' }, bar, O.alert, O.notice, side, O.strip, work, properties, O.assistBox);
  O.workspace = bindEditorWorkspace(shell);
  O.htmlWorkspace = createHtmlWorkspace(O.htmlHost);
  // 좁은 화면에서 장 목록 · 속성 서랍을 열거나 Esc 를 누르면 도우미 칸은 닫는다(서랍이 겹치지 않게)
  shell.addEventListener('click', (e) => { if (e.target.closest?.('.cv-pages-toggle, .cv-properties-toggle')) toggleAssist(O, false); }, true);
  shell.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && shell.classList.contains('assist-open') && O.assistBox.contains(e.target)) { toggleAssist(O, false); e.preventDefault(); } });
  return shell;
}
function syncHtmlWorkspace(O) {
  if (!O.htmlWorkspace || O.closed || O.htmlPresenting || O.htmlEditing) return;
  const design = O.editor.getDesign(), html = !!design.web?.html;
  const changed = O.shell.classList.contains('cv-html-mode') !== html;
  O.shell.classList.toggle('cv-html-mode', html);
  const label = O.shell.querySelector('.cv-canvas-label');
  label.textContent = label.textContent.replace(/(HTML 원본|편집 캔버스)$/, html ? 'HTML 원본' : '편집 캔버스');      // 앞의 '1 / 12장'은 남긴다
  if (changed) O.workspace.showCanvas();
  O.htmlWorkspace.show(design);
  if(html&&O.htmlPosterSource!==design.web.html){
    O.htmlPosterSource=design.web.html;
    // 저장된 첫 화면이 없거나 한 가지 색뿐이면(움직이는 첫 장면이 나타나기 전에 찍힌 것) 다시 만든다.
    const saved=design.web.poster;
    import('./html-preview.js').then(async({htmlFirstScreen,blankPoster})=>saved&&!(await blankPoster(saved))?'':htmlFirstScreen(design.web.html,{aspect:aspectOf(O.record)})).then(poster=>{
      if(poster&&!O.closed&&!O.leaving&&O.editor.getDesign().id===design.id)O.editor.setHtmlPoster(design.web.html,poster);
    }).catch(console.warn);
  }
}
/** HTML 고치기는 여는 단추를 눌렀을 때 받는다. 첫 화면에서 받는 양이 늘지 않게 한다. */
const htmlEditKit = () => import('./html-edit/open.js').catch(error => { console.warn(error); throw Error('HTML 고치기를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'); });
const HTML_KEPT_HERE = '이 기기에는 저장했어요. 계정에는 아직 올리지 못했으니 인터넷 연결을 확인해 주세요.';
/** HTML 고치기(시험판, html-edit): 이 자료의 HTML 을 따로 여는 모드에서 고친다. 저장하면 이 자료의 HTML 이 바뀌고 실행 취소로 돌아온다. */
async function openHtmlFreeEditor(O) {
  if (O.closed || O.leaving || O.recoveryRequired || O.inlineImport || O.htmlEditing || videoBusy(O)) return;
  const design = O.editor.getDesign(); let source = design.web?.html;
  if (!source) return;
  O.htmlEditing = true; O.htmlWorkspace.pause();
  const done = () => { O.htmlEditing = false; syncHtmlWorkspace(O); };
  try {
    const { openHtmlEdit } = await htmlEditKit();
    if (O.closed || O.leaving || S.open !== O) { done(); return; }
    openHtmlEdit({ html: source, filename: design.web.filename, onClose: done, save: async html => {
      const current = O.editor.getDesign();
      if (O.closed || O.leaving || O.recoveryRequired || current.id !== design.id || current.web?.html !== source) throw Error('자료가 바뀌었어요. HTML로 내려받은 뒤 다시 열어 주세요.');
      if (O.editor.replaceHtml(html)) source = O.editor.getDesign().web.html;
      // 이 기기에(계정이 있으면 계정에도) 다 적힐 때까지 기다린다. 자료에 넣기만 하고 저장했다고 하지 않는다.
      try { await persistEditorAction(O); return true; } catch (error) {
        console.warn(error);
        if (error?.message === 'EDITOR_SYNC_FAILED') return HTML_KEPT_HERE;
        throw Error(error?.message === 'EDITOR_BUSY' ? '자료가 닫혀서 저장하지 못했어요. HTML로 내려받은 뒤 다시 열어 주세요.' : '이 기기에 저장하지 못했어요. 자리가 모자랄 수 있으니 HTML로 내려받아 두세요.');
      }
    } });
  } catch (error) { console.warn(error); done(); toast(/[\uac00-\ud7a3]/.test(error?.message) ? error.message : 'HTML 고치기를 열지 못했어요. 다시 시도해 주세요.', 5000); }
}
function openHtmlTextEditor(O) {
  if (O.closed || O.leaving || O.recoveryRequired || O.inlineImport || videoBusy(O)) return;
  const design = O.editor.getDesign(), source = design.web?.html;
  if (!source) return;
  if(presentationAction&&source.includes('id="gai-app-data"')){void openPresentationMaker(O,'design');return;}
  const trigger = document.activeElement;
  O.htmlEditing = true; O.htmlWorkspace.pause();
  editHtmlText(source, html => {
    const current = O.editor.getDesign();
    if (O.closed || O.leaving || O.recoveryRequired || current.id !== design.id || current.web?.html !== source) throw Error('자료가 바뀌었어요. 글 수정을 다시 열어 주세요.');
    const changed = O.editor.replaceHtml(html);
    if (changed) toast('글을 바꿨어요. 실행 취소로 되돌릴 수 있어요.');
    return changed;
  }, () => { O.htmlEditing = false; syncHtmlWorkspace(O); if (trigger?.isConnected) trigger.focus({preventScroll: true}); });
}
// ---------- AI-G 도우미(옆 칸) ----------
/** 도우미 칸을 열고 닫는다(open 을 주지 않으면 번갈아). 처음 열 때 칸을 만든다. */
function toggleAssist(O, open = !O.shell.classList.contains('assist-open')) {
  if (O.closed || !O.shell || open === O.shell.classList.contains('assist-open')) return;
  const button = O.shell.querySelector('.cv-assist-toggle');
  if (open) {
    if (O.inlineImport) return;
    if (!O.assist) { O.assist = createAiHelper(assistHost(O)); O.assistBox.replaceChildren(O.assist.node); }
    O.workspace.showCanvas();                          // 도구 칸 · 서랍을 닫고 그림 옆에 연다
    O.assist.refresh();
  }
  O.shell.classList.toggle('assist-open', open);
  button?.setAttribute('aria-expanded', String(open));
  if (open) O.assist.focus(); else if (O.assistBox.contains(document.activeElement)) button?.focus({ preventScroll: true });
}
function assistHost(O) {
  O.aiProgress??=aiProgress(O,{leave:e=>closeDesign(O,e.currentTarget),home:onBrandClick?e=>closeToHost(O,e.currentTarget):null});
  const host = {
    provider: appMaker,
    draftKey:storageName()+'.native-helper-v1.'+O.record.id,
    prepareAi:async()=>{O.aiDraft=true;if(!O.saved)touched(O);const ok=await save(O);if(O.putting)await O.putting;if(!ok||O.localOk===false)throw Error('발표 저장을 확인해 주세요.');},
    /** 지금 장들의 모습(ai-task.js): 이미 넣고 저장한 결과인지 가릴 때 쓴다. */
    look:()=>legacyId('v',(assistPages(O)?.map((row)=>row.page)||currentSlides(O)).map(pageStamp).join('\n')),
    aiState:(state,retry)=>{if(O.closed)return;O.aiProgress.update(state,retry);if(state&&(O.aiSeenId!==state.id||(state.state==='ready'&&O.aiSeenState!=='ready')))toggleAssist(O,true);O.aiSeenId=state?.id;O.aiSeenState=state?.state;},
    /** 도우미 칸을 닫아 두었을 때만 따로 알린다(열려 있으면 그 안에 적혀 있다). */
    tell:text=>{if(!O.closed&&!O.shell.classList.contains('assist-open'))toast(text,5000);},
    selectedId:()=>O.editor.selectedId(),
    preserveSpeech: !!O.record.story,
    // 여러 파트로 나뉜 자료(PPT 전체 자료 · 온바탕 파일의 묶음)는 모든 파트의 장을 쪽 차례대로 보여 준다(장 목록 띠와 같다)
    slides: () => assistPages(O)?.map((row) => row.page) || currentSlides(O),
    at: () => { const pages = assistPages(O); return pages ? Math.max(0, pages.findIndex((row) => row.record.id === O.record.id && row.index === O.at)) : O.at; },
    title: () => O.record.name || '',
    aspect: () => aspectOf(O.record),
    view: (slide) => slideView(slide, aspectOf(O.record), 320),
    // 작은 그림에서 그 장의 움직임을 한 번 튼다: 누를 때 나오는 것은 조금씩 사이를 두고 차례로 보여 준다
    play: (view, slide) => {
      const control = playDesign(view, slide, { delay: 150 });
      let timer = setInterval(() => { if (!control.next()) { clearInterval(timer); timer = 0; } }, 1400);
      return () => { clearInterval(timer); control.restore(); };
    },
    blocked: () => (O.closed || S.open !== O ? '편집 화면을 다시 열어 주세요.' : O.co ? '같이 고치기를 마친 뒤에 쓸 수 있어요.' : O.inlineImport ? '가져오기를 마친 뒤에 쓸 수 있어요.'
      : O.aiWorking?'AI-G가 만드는 동안에는 편집할 수 없어요.':O.editor.busy() ? '영상을 찍거나 넣는 일을 마친 뒤에 쓸 수 있어요.' : O.undoBusy || O.motionAll || O.assistBusy || O.leaving ? '앞의 일을 마친 뒤에 다시 눌러 주세요.' : ''),
    apply: (slides, base) => applyAssist(O, slides, base),
    canUndo: (entry) => !!entry && !O.closed && O.undo?.past[O.undo.past.length - 1] === entry,
    undo: async (entry) => { if (O.closed || O.undo?.past[O.undo.past.length - 1] !== entry) return false; await stepUndo(O, true); return O.undo?.future[O.undo.future.length - 1] === entry; },
    undone: (entry) => !!entry?.undone,
    cost: (count) => `질문권 ${editCost(count)}회`,
    close: () => toggleAssist(O, false),
  };
  if(activityAuthoring&&appMaker)host.compose={
    // 부탁 글을 적거나 결과를 받은 것은 그림을 고친 것이 아니다(초안은 따로 저장된다). 아직 저장하지 않은 새 자료만 저장해 둔다.
    // 고친 것으로 적으면, 그사이 다른 창이나 다른 기기에서 정말 고친 것이 사본으로 밀려난다.
    draftChanged:()=>{O.aiDraft=true;if(!O.saved)touched(O);},
    /** 부탁할 때의 장들과 화면 비율이 그대로인가(apply 가 보는 것과 같다). */
    unchanged:(context,slides=currentSlides(O))=>!context||(context.doc===O.record.id&&context.storage===storageName()&&context.ratio===O.record.ratio&&samePages(slides,context.base)),
    blocked:()=>host.blocked()||(O.materialDeck?'여러 파트로 된 자료는 새 발표에서 장을 만든 뒤 가져와 주세요.':O.record.story?'원고와 발화가 연결된 발표는 장을 자동 추가할 수 없어요. 요소 추가·수정은 그대로 쓸 수 있어요.':''),
    destination:()=>emptyAiPage(currentSlides(O)[O.at])?`비어 있는 ${O.at+1}장부터 채워요. 적용 뒤에도 글·도형·사진을 직접 고칠 수 있어요.`:`지금 ${O.at+1}장 뒤에 새 장을 넣어요. 기존 장과 원고는 그대로 두어요.`,
    capture:request=>{const base=structuredClone(currentSlides(O));if(base.length+request.count-(emptyAiPage(base[O.at])?1:0)>MAX_SLIDES)throw Error(`한 발표에는 ${MAX_SLIDES}장까지 넣을 수 있어요.`);return {base,at:O.at,doc:O.record.id,storage:storageName(),ratio:O.record.ratio};},
    apply:async({title,slides,context})=>{
      const why=host.compose.blocked();if(why)throw Error(why);
      if(!context||context.doc!==O.record.id||context.storage!==storageName()||context.ratio!==O.record.ratio)throw Error('생성할 때의 발표와 계정을 다시 확인해 주세요.');
      const before=deckState(O),after=insertAiPages(before.slides,context.base,context.at,slides,MAX_SLIDES);
      if(before.slides.length===1&&emptyAiPage(before.slides[0])){before.name=O.record.name;after.name=title.slice(0,MAX_NAME);}
      const entry={t:'deck',doc:O.record.id,before,after};noteUndo(O,entry);applyDeck(O,after);return entry;
    }
  };
  return host;
}
/** 도우미가 보는 장들: 여러 파트로 나뉜 자료이면 모든 파트의 쪽(쪽 차례대로. { record, page, index }), 아니면 null(지금 그림의 장들). */
function assistPages(O) {
  return O.materialDeck && !O.materialLoadError ? materialPages(O) : null;
}
/**
 * 도우미가 다듬은 장 목록(slides)을 적용한다. base 는 도우미가 다듬기 전에 받아 간 목록이다(달라진 장만 고른다).
 * 몇 장을 바꾸든 되돌리기 기록은 하나다(Ctrl+Z 한 번으로 통째로 되돌린다). 다른 파트의 장은 그 파트의 저장본에 바로 적는다.
 * 돌려주는 것: 그 기록(표), 못 했으면 null.
 */
async function applyAssist(O, slides, base) {
  if (O.closed || S.open !== O || O.co || O.inlineImport || O.undoBusy || O.assistBusy || O.leaving || O.editor.busy() || !Array.isArray(slides)) return null;
  const pages = assistPages(O), before = deckState(O);
  if (!pages) {
    if (slides.length !== O.slides.length) return null;
    const entry = { t: 'deck', doc: O.record.id, before, after: { slides: slides.slice(), at: before.at } };
    noteUndo(O, entry);
    applyDeck(O, entry.after);
    return entry;
  }
  if (!Array.isArray(base) || slides.length !== pages.length || base.length !== pages.length) return null;
  const mine = before.slides.slice(), others = new Map();
  let here = false;
  slides.forEach((page, i) => {
    if (page === base[i]) return;
    const row = pages[i];
    if (row.record.id === O.record.id) { mine[row.index] = page; here = true; }
    else (others.get(row.record.id) || others.set(row.record.id, []).get(row.record.id)).push({ before: row.page, after: page });
  });
  const parts = [...others].map(([id, rows]) => ({ id, rows }));
  if (!here && !parts.length) return null;
  if (parts.length) {
    O.assistBusy = true;
    try { await writeAssistParts(O, parts, 'after'); }
    catch (error) { toast(message(error, '다른 파트를 저장하지 못했어요. 아무것도 바꾸지 않았어요.'), 5000); return null; }
    finally { O.assistBusy = false; }
    if (O.closed || S.open !== O) return null;
  }
  const entry = { t: 'assist', doc: O.record.id, before, after: { slides: mine, at: before.at }, parts };
  noteUndo(O, entry);
  if (here) applyDeck(O, entry.after); else renderStrip(O);
  return entry;
}
const message = (error, fallback) => (/\p{Script=Hangul}/u.test(error?.message || '') ? String(error.message).slice(0, 200) : fallback);
/**
 * 다른 파트의 장들을 저장본에 적는다(to: 'after' 적용 · 'before' 되돌리기). 저장본의 그 장이 떠날 모습과 다르면(다른 창에서 고쳤으면)
 * 어느 파트도 바꾸지 않고 알린다. 파트들은 함께 바뀌거나 함께 그대로다(replaceDesignsIfUnchanged).
 */
async function writeAssistParts(O, parts, to) {
  const from = to === 'after' ? 'before' : 'after', plans = [];
  for (const { id, rows } of parts) {
    const record = await getDesign(id);
    if (!record) throw Error('다른 파트를 찾지 못했어요. 닫고 다시 열어 주세요.');
    const left = new Map(rows.map((row) => [row[from].id, row]));
    if (left.has(undefined) || left.size !== rows.length) throw Error('이름표가 없는 장이 있어 다른 파트는 바꾸지 못했어요.');
    const same = (a, b) => { try { return JSON.stringify(cleanDesign(withoutCount(a))) === JSON.stringify(cleanDesign(withoutCount(b))); } catch { return false; } };
    const next = record.slides.map((page) => {
      const row = left.get(page.id);
      if (!row) return page;
      if (!same(page, row[from])) throw Error('다른 창에서 고친 장이 있어요. 어느 파트도 덮어쓰지 않았어요.');
      left.delete(page.id);
      return row[to];
    });
    if (left.size) throw Error('다른 파트의 장이 그 사이 바뀌었어요. 어느 파트도 덮어쓰지 않았어요.');
    plans.push({ expected: record, record: { ...record, slides: next, synced: false } });
  }
  let saved;
  try { saved = await replaceDesignsIfUnchanged(plans); }
  catch (error) { throw Error(error.message === 'DRAFT_CHANGED' ? '다른 창에서 자료가 바뀌었어요. 어느 파트도 덮어쓰지 않았어요.' : '다른 파트를 저장하지 못했어요. 저장 공간을 확인해 주세요.'); }
  for (const kept of saved) {
    upsert(kept);
    if (O.materialDeck) O.materialDeck.documents = O.materialDeck.documents.map((row) => (row.id === kept.id ? migrateRecord(kept) : row));
    if (accountFor(kept)) pusher.queue(kept);
    shareSaved(kept);
  }
}

// ---------- 슬라이드 ----------
/**
 * 영상을 찍거나 넣는 중이면 알리고 true 를 돌려준다. 그동안 다른 장으로 가거나 나가면 찍던 것이 사라지므로,
 * 장을 바꾸는 일 · 발표 · 내려받기 · 나가기는 이것을 먼저 보고 미룬다.
 */
function videoBusy(O) {
  const why = O.editor?.busy() || '';
  if (!why) return false;
  toast(why === 'recording' ? '영상을 찍는 중이에요. 먼저 "멈추기"를 눌러요.' : '영상을 넣는 중이에요. 잠깐만 기다려요.', 3500);
  return true;
}
/** 지금 모든 장(꾸미는 중인 장은 편집기에서 꺼낸 것). */
function currentSlides(O) {
  return O.slides.map((d, i) => (i === O.at && !O.viewing ? O.editor.getDesign() : d));
}
// sceneEdge: 영상 장면의 첫 모습을 그릴 때의 긴 쪽(px). 띠의 작은 그림은 작게(목록 · 꾸미기 판과 같은 그림을 쓴다), 발표 화면은 크게.
function slideView(design, aspect, sceneEdge = 640) {
  const view = designView(design, { sceneEdge });
  view.style.setProperty('--fe-ratio', String(aspect));
  view.style.aspectRatio = String(aspect);
  return view;
}
// 띠의 작은 그림은 장(디자인 객체)이 그대로면 전에 그린 것을 다시 쓴다. 장은 고칠 때마다 새 객체가 되므로(편집기의 getDesign 도 새 객체)
// 바뀐 장만 새로 그린다. 장이 100장까지 되면서 장을 옮길 때마다 모든 장을 다시 그리면 화면이 눈에 띄게 멈춘다.
function stripView(O, design, aspect, used) {
  const hit = O.stripViews?.get(design);
  if (hit && hit.aspect === aspect && !used.has(hit.view)) { used.add(hit.view); return hit.view; }
  const view = slideView(design, aspect);
  (O.stripViews ||= new WeakMap()).set(design, { aspect, view });
  used.add(view);
  return view;
}
// 띠의 작은 그림에 붙이는 이름: 몇 번째 장인지 + 영상 장면 · 움직임이 있는지.
function slideLabel(i, design) {
  const marks = [design.topic ? `주제 ${design.topic}` : '', design.voice ? `녹음 ${voiceClock(design.voice.ms)}` : '', design.dur ? `리허설 ${design.dur}초` : '', design.hidden ? '발표에서 숨김' : '', hasVideo(design) ? '영상 있음' : '', design.web ? '웹사이트' : '', hasMotion(design) ? '움직임 있음' : ''].filter(Boolean);
  return `${i + 1}번째 장${marks.length ? ` (${marks.join(' · ')})` : ''}`;
}
function renderStrip(O) {
  if (!O.strip || O.closed) return;
  if (O.assist && O.shell?.classList.contains('assist-open')) queueMicrotask(() => { if (!O.closed) O.assist?.refresh(); });   // 도우미 칸의 '지금 장' · 장 고르기 목록을 맞춘다
  O.activityConfig?.remove();O.activityConfig=null;
  if(O.materialDeck&&O.strip.dataset.materialLayout==='1'){
    renderMaterialNavigation(O,stripScroll(O.strip.querySelector('.cv-slide-list')));
    const pages=materialPages(O),at=pages.findIndex(v=>v.record.id===O.record.id&&v.index===O.at),tools=O.strip.querySelectorAll('.cv-slide-tool');
    tools[0].disabled=at<=0;tools[1].disabled=at>=pages.length-1;tools[2].disabled=O.slides.length>=MAX_SLIDES;
    const del=tools[3];del.disabled=O.slides.length===1&&!O.editor.getDesign().items.length&&!hasVideo(O.editor.getDesign());
    if(O.stripSelection!==O.editor.getDesign().id){del.dataset.armed='0';del.classList.remove('danger');del.parentElement.classList.remove('arming');relabel(del,'지우기');}
    O.stripSelection=O.editor.getDesign().id;
    updateActivityTools(O);
    return;
  }
  O.stripDrag?.destroy();
  const aspect = aspectOf(O.record);
  const n = O.slides.length;
  const full = n >= MAX_SLIDES;
  const left = stripScroll(O.strip.querySelector('.cv-slide-list'));
  // 움직임(발표할 때)이 있는 장에는 작은 표시가 붙는다
  const used = new Set();
  const thumbs = O.slides.map((d, i) => {
    const design = i === O.at ? O.editor.getDesign() : d;
    const moves = hasMotion(design);
    return el('button', {
      class: `cv-slide${i === O.at ? ' on' : ''}${moves ? ' moves' : ''}${hasVideo(design) ? ' film' : ''}${design.hidden ? ' skip' : ''}`, type: 'button', 'aria-label': slideLabel(i, design),
      'aria-pressed': String(i === O.at), dataset: { slide: String(i) },
      onClick: () => goSlide(O, i),
    }, el('span', { class: 'cv-slide-no', text: String(i + 1) }), el('span', { class: 'cv-slide-view', 'aria-hidden': 'true' }, stripView(O, design, aspect, used)),
    el('span', { class: 'cv-slide-vd', 'aria-hidden': 'true' }, ic('video')),
    el('span', { class: 'cv-slide-fx', 'aria-hidden': 'true' }, ic('motion')),
    el('span', { class: 'cv-slide-skip', 'aria-hidden': 'true', text: '숨김' }),
    design.topic ? el('span', { class: 'cv-slide-topic', 'aria-hidden': 'true', text: design.topic }) : null);
  });
  const tool = (icon, label, title, onClick, disabled = false) => el('button', { class: 'cv-slide-tool', type: 'button', title, 'aria-label': title, disabled, onClick }, ...face(icon, label));
  const del = tool('trash', '지우기', '이 장 지우기', () => {
    if (del.dataset.armed !== '1') {
      del.dataset.armed = '1';
      relabel(del, '한 번 더 누르면 지워져요');
      del.classList.add('danger');
      del.parentElement.classList.add('arming');      // 그동안 다른 단추를 감춘다(같은 자리를 한 번 더 눌렀을 때 "복제"가 눌리지 않게)
      setTimeout(() => { if (del.isConnected) renderStrip(O); }, 4000);
      return;
    }
    changeSlides(O, removeSlide);
  }, n === 1 && !O.editor.getDesign().items.length && !hasVideo(O.editor.getDesign()));
  O.strip.replaceChildren(
    el('div', { class: 'cv-slide-list' }, ...thumbs,
      el('button', {
        class: 'cv-slide add', type: 'button', disabled: full, title: full ? `슬라이드는 ${MAX_SLIDES}장까지예요` : '새 장 더하기', 'aria-label': '새 장 더하기',
        // 새 장은 지금 장의 배경과 움직임(조합 효과 · 전환 효과)을 이어받는다
        onClick: () => changeSlides(O, (slides, at) => addSlide(slides, at, slides[at]?.bg, slides[at])),
      }, el('span', { class: 'cv-slide-plus', 'aria-hidden': 'true' }, ic('plus')), el('span', { class: 'cv-slide-add-text', text: '새 장' }))),
    el('div', { class: 'cv-slide-tools' },
      el('span', { class: 'cv-slide-count', text: `${O.at + 1} / ${n}장` }),
      tool('left', '앞으로', '이 장을 앞으로 옮기기', () => moveStripSelection(O,-1), O.materialDeck?materialPages(O).findIndex(v=>v.record.id===O.record.id&&v.index===O.at)===0:O.at===0),
      tool('right', '뒤로', '이 장을 뒤로 옮기기', () => moveStripSelection(O,1), O.materialDeck?materialPages(O).findIndex(v=>v.record.id===O.record.id&&v.index===O.at)===materialPages(O).length-1:O.at===n-1),
      tool('copy', '복제', '이 장을 복제하기', () => changeSlides(O, (all, at) => { const [next, to] = copySlide(all, at); return [next, to]; }), full),
      del,
      // 퀴즈 장(모든 곳): 직접 만들거나, AI-G 를 이어 준 곳에서는 AI-G 에게 부탁한다
      el('button',{class:'btn cv-activity-add',type:'button',dataset:{addQuiz:''},title:'지금 장 다음에 퀴즈 장을 넣어요(발표에서 시간을 재고 정답 · 순위를 보여 줘요)',onClick:()=>configureQuiz(O)},'퀴즈 넣기'),
      // 한바탕 장: 참여자가 주소 + 숫자 코드로 들어와 붙인 글 · 링크 · 사진이 발표 화면에 실시간으로 쌓인다(호스트가 판 · 서버를 맡을 때만)
      activityAuthoring&&wallAction&&el('button',{class:'btn cv-activity-add',type:'button',dataset:{addWall:''},title:'지금 장 다음에 한바탕 장을 넣어요(참여자가 주소 · 코드로 들어와 글 · 링크 · 사진을 붙여요)',onClick:()=>configureWall(O)},'한바탕 넣기'),
      activityAuthoring&&el('button',{class:'btn cv-activity-add',type:'button',dataset:{addActivity:''},title:'미리 준비된 픽셀아트 활동을 새 슬라이드로 넣어요',onClick:()=>configureActivity(O)},'픽셀아트 활동 넣기'),
      activityAuthoring&&appMaker&&el('button',{class:'btn cv-activity-add',type:'button',dataset:{addGaiApp:''},onClick:()=>configureGaiActivity(O)},gaiOwl(),'AI-G로 앱 만들기'),
      // AI-G 에게 개요를 부탁해 꾸민 장 여러 장을 만든다(개요로 장 만들기 창이 부탁 칸부터 열린다)
      activityAuthoring&&appMaker&&el('button',{class:'btn cv-activity-add',type:'button',dataset:{addGaiSlides:''},onClick:()=>openOutline(O)},gaiOwl(),'AI-G로 장 만들기'),
      el('button',{class:'btn cv-activity-add',type:'button',dataset:{addRoster:''},title:'지금 장을 본으로 삼아 학생마다 한 장씩 만들어요',onClick:()=>openRoster(O)},'명단으로 여러 장'),
      el('button',{class:'btn cv-activity-add',type:'button',dataset:{importLessonResults:''},onClick:()=>importLessonResults(O)},'HTML 수업 결과 가져오기'),
      el('button',{class:'btn cv-activity-edit',type:'button',dataset:{editActivity:''},onClick:()=>configureActivity(O,true)},'활동 설정')));
  updateActivityTools(O);
  if (O.co) paintCo(O);                  // 같이 고치는 중: 다른 사람이 보는 장에 그 사람의 색 점 · 내가 보는 장을 알린다
  // 띠를 다시 그려도 넘겨 둔 자리는 그대로 두고, 고른 장이 안 보일 때에만 그쪽으로 넘긴다.
  const list = O.strip.querySelector('.cv-slide-list');
  renderMaterialNavigation(O,left);
  decorateStrip(O);
  setStripScroll(list, left);
  revealTile(list, list.querySelector('.cv-slide.on'));
  if(O.materialDeck)O.strip.dataset.materialLayout='1';
}
// 장만 옮겼을 때(목록은 그대로): 띠를 통째로 다시 만들지 않고 고른 표시 · 떠난 장의 작은 그림과 표시 · 장 번호 · 도구만 맞춘다.
// 그림 한 편이 200장까지 되면서, 장을 옮길 때마다 모든 장을 다시 만들면 화면이 눈에 띄게 멈춘다. 맞출 수 없는 모양이면 false(다시 그린다).
function selectStripSlide(O, from) {
  if (!O.strip || O.closed || O.materialDeck || O.strip.dataset.materialLayout === '1') return false;
  const list = O.strip.querySelector('.cv-slide-list'), count = O.strip.querySelector('.cv-slide-count'), tools = O.strip.querySelectorAll('.cv-slide-tool');
  const tiles = list ? [...list.querySelectorAll('.cv-slide[data-slide]')] : [];
  if (!count || tools.length < 4 || tiles.length !== O.slides.length || tiles.some((t, k) => t.dataset.slide !== String(k))) return false;
  O.activityConfig?.remove(); O.activityConfig = null;
  const n = O.slides.length, left = tiles[from], design = O.slides[from];
  if (left && design) {
    left.querySelector('.cv-slide-view')?.replaceChildren(stripView(O, design, aspectOf(O.record), new Set()));
    left.classList.toggle('moves', hasMotion(design)); left.classList.toggle('film', hasVideo(design)); left.classList.toggle('skip', !!design.hidden);
    left.setAttribute('aria-label', slideLabel(from, design));
    left.querySelector('.cv-slide-topic')?.remove();
    if (design.topic) left.append(el('span', { class: 'cv-slide-topic', 'aria-hidden': 'true', text: design.topic }));
  }
  for (const k of [from, O.at]) { const tile = tiles[k]; if (tile) { tile.classList.toggle('on', k === O.at); tile.setAttribute('aria-pressed', String(k === O.at)); } }
  count.textContent = `${O.at + 1} / ${n}장`;
  tools[0].disabled = O.at === 0; tools[1].disabled = O.at === n - 1;
  const del = tools[3];
  del.disabled = n === 1 && !O.editor.getDesign().items.length && !hasVideo(O.editor.getDesign());
  if (del.dataset.armed === '1') { del.dataset.armed = '0'; del.classList.remove('danger'); del.parentElement?.classList.remove('arming'); relabel(del, '지우기'); }
  updateActivityTools(O);
  O.tray?.refresh();                      // 이전 · 다음 단추와 캔버스 머리의 장 번호
  if (O.co) paintCo(O);
  revealTile(list, tiles[O.at]);
  return true;
}
function moveStripSelection(O,delta){if(O.materialDeck){const pages=materialPages(O),from=pages.findIndex(v=>v.record.id===O.record.id&&v.index===O.at);reorderStrip(O,from,from+delta);}else changeSlides(O,(slides,at)=>moveSlide(slides,at,delta));}
// replay: 되돌리기 · 다시 실행으로 부른 것(기록에 또 적지 않는다). 전체 자료의 쪽 차례를 바꿨으면 true.
async function reorderStrip(O,from,to,{replay=false}={}){
  if(O.closed||O.leaving||O.inlineImport||app.inert||videoBusy(O))return;
  if(!O.materialDeck){changeSlides(O,(slides,at)=>{const next=[...slides];next.splice(to,0,...next.splice(from,1));const selected=slides[at];return [next,next.indexOf(selected)];});return;}
  if(O.materialDeck.fileDeck){
    // 온바탕 파일로 연 PPT: 보이는 쪽 차례만 바꿔 이 기기에 적는다(그림 기록은 그대로).
    const pages=materialPages(O);if(from<0||to<0||from>=pages.length||to>=pages.length||from===to)return;
    const pageOrder=movePage(pages.map(v=>v.page.id),from,to),deck=fileDecks().find(d=>d.id===O.materialDeck.fileDeck);
    if(deck)keepFileDeck({...deck,pageOrder});
    O.materialDeck={...O.materialDeck,pageOrder};countPages(O);renderStrip(O);
    if(!replay)noteUndo(O,{t:'order',doc:O.record.id,from,to});
    return true;
  }
  if(looseBlock(O))return;
  if(!materialNavigation.reorder){toast('이 자료의 순서를 저장하는 기능을 연결하지 못했어요.');return;}
  const pages=materialPages(O);if(from<0||to<0||from>=pages.length||to>=pages.length||from===to)return;
  O.leaving=true;app.inert=true;let done=false;
  try{await persistLocal(O);const deck=await materialNavigation.reorder({designId:O.record.id,materialRef:O.materialDeck.materialRef,pageIds:movePage(pages.map(v=>v.page.id),from,to)});
    if(!O.closed&&S.open===O){O.materialDeck={...deck,documents:deck.documents.map(migrateRecord)};countPages(O);renderStrip(O);done=true;if(!replay)noteUndo(O,{t:'order',doc:O.record.id,from,to});toast('슬라이드 순서를 저장했어요. 원본과 이전 저장본은 그대로예요.');}
  }catch(error){toast(error?.message||'순서를 저장하지 못했어요. 원래 순서와 편집은 유지돼요.',5000);}
  finally{O.leaving=false;if(!O.closed&&S.open===O)app.inert=false;}
  return done;
}
function decorateStrip(O){
  const list=O.strip.querySelector('.cv-slide-list'),count=O.strip.querySelector('.cv-slide-count');
  const size=el('input',{type:'range',min:'68',max:'200',step:'1',value:'92','aria-label':'장 목록 크기',dataset:{traySize:''}});
  const guide=window.matchMedia('(pointer: coarse)').matches?'손잡이로 순서 변경 · 목록을 밀어 이동':'끌어서 순서 변경 · Alt+방향키로도 옮겨요';
  const bodyId=O.trayId??=newId('u');
  const toggle=el('button',{class:'cv-tray-toggle',type:'button','aria-controls':bodyId,title:'슬라이드 목록 접기/펼치기'},el('span',{class:'cv-tray-toggle-label'},'목록 접기'),el('span',{class:'cv-tray-chevron','aria-hidden':'true'},'⌄'));
  const page=(dir,text)=>el('button',{class:'cv-slide-scroll cv-tray-page',type:'button',dataset:{trayStep:String(dir)},'aria-label':text},dir<0?'‹':'›');
  const options=el('div',{class:'cv-tray-options'},el('div',{class:'cv-tray-options-heading'},el('b',{},'장 도구'),el('button',{class:'cv-tray-reset',type:'button',dataset:{trayReset:''}},'크기 초기화')),
    O.strip.querySelector('.cv-slide-tools'),
    el('div',{class:'cv-tray-options-row'},el('label',{class:'cv-strip-size'},'목록 크기',size)),
    el('p',{class:'cv-strip-guide',text:guide}),O.strip.querySelector('.cv-material-hint'));
  const menu=el('details',{class:'cv-tray-menu'},el('summary',{'aria-label':'슬라이드 도구 열기',title:'장 복제·삭제·순서·크기·결과 가져오기'},'···'),options);
  const header=el('div',{class:'cv-strip-header'},toggle,count,page(-1,'이전 슬라이드'),page(1,'다음 슬라이드'),menu);
  const body=el('div',{class:'cv-tray-body',id:bodyId},list);
  const grip=el('div',{class:'cv-tray-grip',role:'separator',tabindex:'0','aria-orientation':'horizontal','aria-label':'장 목록 높이 조절','aria-controls':bodyId,'aria-valuemin':'36','aria-valuemax':'200',title:'위아래로 끌어 목록 높이 조절 · 방향키로도 조절'});
  O.strip.replaceChildren(grip,header,body);list.tabIndex=0;
  O.tray??=bindPageStrip(O.strip,{key:`onbatang.page-strip.v3.${storageName()}`,
    navigation:()=>{const at=O.materialDeck?materialPages(O).findIndex(v=>v.record.id===O.record.id&&v.index===O.at):O.at,n=O.materialDeck?materialPages(O).length:O.slides.length;return {previous:at>0,next:at<n-1};},
    step:delta=>{if(O.materialDeck){const pages=materialPages(O),at=pages.findIndex(v=>v.record.id===O.record.id&&v.index===O.at);if(pages[at+delta])navigateMaterialPage(O,pages[at+delta]);}else goSlide(O,O.at+delta);}});
  O.tray.refresh();
  O.stripDrag=bindFilmstrip(list,{reorder:(from,to)=>reorderStrip(O,from,to),busy:()=>O.closed||O.leaving||!!O.inlineImport||app.inert});
}

// Stored PPT parts stay independent. The editor shows their pages as one deck
// without exceeding per-document size limits or rewriting fixed revisions.
function materialLoading(O,options){
  O.materialLoading?.dispose();
  return O.materialLoading=deferredOnbatangLoading(O.shell.querySelector('.cv-canvas'),{...options,compact:true,className:'cv-material-loading',active:()=>!O.closed&&S.open===O});
}
async function loadMaterialNavigation(O) {
  if (O.record.source?.kind !== 'pptx') return;
  // 전체 자료를 모르는 곳(공용 온바탕 · GBE-AI Lab 계정에서 가져온 파트들): 같은 PPT 의 파트들을 이어 모든 쪽을 보여 준다.
  if (!materialNavigation) {
    const loose=await looseDeck(O).catch(()=>null);
    if(loose&&!O.closed&&S.open===O){O.materialDeck=loose;countPages(O);renderStrip(O);}
    return;
  }
  const loading=materialLoading(O,{title:'PPT 전체 슬라이드를 불러오고 있어요',detail:'저장된 모든 쪽을 순서대로 연결해요.'});
  try {
    const deck=await materialNavigation.load({designId:O.record.id});
    O.materialLoadError=null;
    if(O.closed||S.open!==O)return;
    if(deck?.documents?.some(record=>record.id===O.record.id)){
      O.materialDeck={...deck,documents:deck.documents.map(migrateRecord)};
      countPages(O);renderStrip(O);
    }else if(!deck){
      // 이 기기에 PPT 원본(전체 자료)이 없는 파트(다른 기기에서 계정으로 받아 온 것): 같은 PPT 의 파트들을 이어 모든 쪽을 보여 준다.
      const loose=await looseDeck(O);
      if(loose&&!O.closed&&S.open===O){O.materialDeck=loose;countPages(O);renderStrip(O);if(!loose.fileDeck)toast(LOOSE_NOTE,6500);}
    }
  }catch(error){O.materialLoadError=error;if(!O.closed&&S.open===O)toast('PPT 전체 목록을 열지 못했어요. 현재 편집과 저장 자료는 유지돼요. 내 자료에서 다시 열어주세요.',5000);}
  finally{loading.finish();}
}
// 원본이 없는 기기의 PPT: 보기 · 고치기 · 발표는 모든 쪽으로 하고, 쪽 차례 바꾸기 · 활동 결과처럼 전체 자료에 고정 저장하는 일만 막는다.
const LOOSE_NOTE='다른 기기에서 가져온 PPT라 이 기기에는 원본이 없어요. 모든 쪽을 보고 고칠 수 있어요(계정에 저장돼요). 쪽 차례 바꾸기 · 전체 자료 저장은 처음 기기에서 계정에 백업한 뒤 "내 클라우드"에서 열면 할 수 있어요.';
async function looseDeck(O){
  const list=await listCards(),entry=homeEntries(list,homeGroups(list)).find(e=>e.deck&&e.records.some(r=>r.id===O.record.id));
  if(!entry||entry.records.length<2)return null;
  // 목록은 카드다: 이 묶음의 다른 파트만 이 기기에서 통째로 읽는다. 그사이 사라진 파트가 있으면 묶지 않는다.
  const parts=[];
  for(const r of entry.records){const whole=r.id===O.record.id?r:await getDesign(r.id);if(!whole)return null;parts.push(whole);}
  // 온바탕 파일로 연 PPT: 첫 기기의 쪽 차례를 쓰고, 쪽 차례 바꾸기도 이 기기에 적어 둔다(fileDeck).
  const file=fileDecks(list).find(d=>d.documents.includes(O.record.id)&&entry.records.every(r=>d.documents.includes(r.id)));
  return {title:entry.name,documents:parts.map(r=>migrateRecord(r.id===O.record.id?{...O.record,slides:currentSlides(O)}:r)),materialRef:null,loose:true,...(file?{fileDeck:file.id,...(Array.isArray(file.pageOrder)?{pageOrder:file.pageOrder}:{})}:{})};
}
const LOOSE_PUBLIC='여러 파트로 나뉜 PPT라 쪽 차례 바꾸기는 한 파트 안에서만 돼요. 모든 쪽을 보고 고치는 것은 그대로 할 수 있어요.';
const looseBlock=O=>{if(O.materialDeck?.loose){toast(materialNavigation?LOOSE_NOTE:LOOSE_PUBLIC,6500);return true;}return false;};
// 번호가 그대로면 앞서 만든 장을 다시 쓴다(장 목록의 작은 그림은 장 객체로 기억해 둔다)
const counted=new WeakMap(),markWords=page=>page.items.filter(isMark).map(it=>it.text).join('\n');
const sameCount=(page,made)=>{const had=counted.get(page);if(had&&markWords(had)===markWords(made))return had;counted.set(page,made);return made;};
function materialPages(O){
  const pages=O.materialDeck.documents.flatMap(record=>(record.id===O.record.id?currentSlides(O):record.slides).map((page,index)=>({record,page,index})));
  const rows=orderPages(pages,withNewPages(O.materialDeck.pageOrder,O.materialDeck.documents.map(record=>record.id===O.record.id?currentSlides(O):record.slides)));
  // 다른 파트에 적혀 있는 쪽 번호는 그 파트를 마지막으로 열었을 때의 것이다: 보여 주고 내보낼 때는 지금 차례로 센다
  const all=rows.map(v=>v.page),rest=all.filter((_,i)=>rows[i].record.id!==O.record.id),now=hasMarks(rest)?numberPages(rest,all):rest;
  if(now===rest)return rows;
  let at=0;return rows.map(v=>{if(v.record.id===O.record.id)return v;const page=now[at++];return page===v.page?v:{...v,page:sameCount(v.page,page)};});
}
// 전체 자료에 새로 더하거나 복제한 장(고정본의 쪽 차례에 아직 없는 장)은 맨 끝이 아니라 그 파트에서 바로 앞 장의 뒤에 둔다
// (파트의 첫 장이면 그 파트의 다음 장 앞에). 쪽 차례(pageOrder)를 바꾸지 않고 보이는 차례만 정한다.
function withNewPages(order,parts){
  if(!Array.isArray(order))return order;
  const known=new Set(parts.flatMap(slides=>slides.map(page=>page.id))),ids=order.filter(id=>known.has(id));
  for(const slides of parts)slides.forEach((page,k)=>{
    if(ids.includes(page.id))return;
    const before=k>0?ids.indexOf(slides[k-1].id):-1,after=slides.slice(k+1).map(next=>ids.indexOf(next.id)).find(at=>at>=0);
    ids.splice(before>=0?before+1:after??ids.length,0,page.id);
  });
  return ids;
}
function renderMaterialNavigation(O,left=0) {
  if(!O.materialDeck)return;
  const pages=materialPages(O);
  const at=pages.findIndex(value=>value.record.id===O.record.id&&value.index===O.at);
  const rail=O.strip.querySelector('.cv-slide-list');
  rail.setAttribute('aria-label','PPT 전체 슬라이드');
  const existing=new Map([...rail.children].map(node=>[node.dataset.pageId,node]));
  const nodes=pages.map((value,index)=>{
   let node=existing.get(value.page.id);
   if(!node){node=el('button',{
    class:`cv-slide${index===at?' on':''}`,type:'button','aria-label':`전체 자료 ${index+1}쪽${value.page.source?.pageNumber?` · 원본 ${value.page.source.pageNumber}쪽`:''}`,
    dataset:{pageId:value.page.id},onClick:()=>navigateMaterialPage(O,node.materialValue)
   },el('span',{class:'cv-slide-no'}),el('span',{class:'cv-slide-view','aria-hidden':'true'}));}
   node.materialValue=value;node.classList.toggle('on',index===at);node.setAttribute('aria-pressed',String(index===at));node.classList.toggle('skip',!!value.page.hidden);
   if(!node.querySelector('.cv-slide-skip'))node.append(el('span',{class:'cv-slide-skip','aria-hidden':'true',text:'숨김'}));
   node.querySelector('.cv-slide-topic')?.remove();if(value.page.topic)node.append(el('span',{class:'cv-slide-topic','aria-hidden':'true',text:value.page.topic}));
   node.setAttribute('aria-label',`전체 자료 ${index+1}쪽${value.page.source?.pageNumber?` · 원본 ${value.page.source.pageNumber}쪽`:''}${value.page.topic?` · 주제 ${value.page.topic}`:''}${value.page.hidden?' · 발표에서 숨김':''}`);
   Object.assign(node.dataset,{materialPage:String(index),documentId:value.record.id});
   if(value.record.id===O.record.id)node.dataset.slide=String(value.index);else delete node.dataset.slide;
   node.querySelector('.cv-slide-no').textContent=String(index+1);
   if(node.materialRendered!==value.page){node.querySelector('.cv-slide-view').replaceChildren(slideView(value.page,aspectOf(value.record),240));node.materialRendered=value.page;}
   return node;
  });
  // 새 장 더하기: 지금 장 바로 뒤에(그 파트 안에). 파트가 꽉 찼으면 막는다.
  const full=O.slides.length>=MAX_SLIDES;
  O.materialAdd||=el('button',{class:'cv-slide add',type:'button','aria-label':'새 장 더하기',dataset:{materialAdd:''},
    onClick:()=>changeSlides(O,(slides,at)=>addSlide(slides,at,slides[at]?.bg,slides[at]))},
    el('span',{class:'cv-slide-plus','aria-hidden':'true'},ic('plus')),el('span',{class:'cv-slide-add-text',text:'새 장'}));
  O.materialAdd.disabled=full;O.materialAdd.title=full?`이 파트는 ${MAX_SLIDES}장까지예요. 다른 파트의 장을 고르고 더해요`:'지금 장 바로 뒤에 새 장 더하기';
  nodes.push(O.materialAdd);
  if(nodes.length!==rail.children.length||nodes.some((node,i)=>rail.children[i]!==node)){
   O.stripDrag?.destroy();rail.replaceChildren(...nodes);
   // Rebind only when the page set/order changes, never on selection.
   for(const grip of rail.querySelectorAll('.cv-slide-grip'))grip.remove();
   if(O.strip.dataset.materialLayout==='1')O.stripDrag=bindFilmstrip(rail,{reorder:(from,to)=>reorderStrip(O,from,to),busy:()=>O.closed||O.leaving||!!O.inlineImport||app.inert});
  }
  const count=O.strip.querySelector('.cv-slide-count');
  count.textContent=`${at+1} / ${pages.length}쪽 · 전체 PPT`;
  count.dataset.materialCount='';
  if(!O.strip.querySelector('.cv-material-hint'))O.strip.append(el('span',{class:'cv-material-hint',text:'모든 쪽을 이어서 편집할 수 있어요. 변경은 이 기기에 자동 저장돼요.'}));
  const selected=rail.querySelector('.on');
  const key=`${O.record.id}:${O.at}`;
  setStripScroll(rail,left);
  if(selected&&O.materialScrollTarget!==key)revealTile(rail,selected);
  O.materialScrollTarget=key;
  O.tray?.refresh();
}
async function navigateMaterialPage(O,value) {
  if(O.closed||O.leaving||O.inlineImport||moving||app.inert||hostFlush||videoBusy(O))return;
  if(value.record.id===O.record.id){goSlide(O,value.index);return;}
  O.leaving=true;app.inert=true;
  const loading=materialLoading(O,{title:`${value.page.source?.pageNumber||value.index+1}쪽을 여는 중이에요`,detail:'지금 편집한 내용을 이 기기에 저장해요.'});
  try{
    // 다른 파트의 장으로 갈 때: 이 기기에만 바로 적고(바뀐 것이 있을 때만) 넘어간다. 계정에 올리기는 뒤에서 이어서 한다
    // (전에는 계정에 다 올라갈 때까지 기다려 장을 넘길 때마다 오래 걸렸다).
    await persistLocal(O);
    const record=await getDesign(value.record.id);
    if(!record)throw Error('DOCUMENT_NOT_FOUND');
    const ready=migrateRecord(record);
    if(ready.slides[value.index]?.id!==value.page.id)throw Error('DOCUMENT_CHANGED');
    const leaving=O.record.id,kept=currentSlides(O);
    setTimeout(()=>{tidyVideos(leaving,kept).catch(()=>{});tidyVoices(leaving,kept).catch(()=>{});},0);
    // The editor's render normalization is not a saved draft. Keep the exact
    // snapshot written by this editor as the CAS basis when another part later
    // needs room for an activity/result. Foreign drafts must still conflict.
    O.materialDeck.documents=O.materialDeck.documents.map(row=>row.id===O.record.id?structuredClone(O.persistedRecord):row);
    clearTimeout(O.timer);clearTimeout(O.thumbTimer);O.editor.quiet();
    keepStack(O);                               // 다른 파트로 가도 이 장의 되돌리기 기록은 맡아 둔다
    O.persistedRecord=structuredClone(ready);O.record={...ready};delete O.record.slides;O.slides=ready.slides;O.at=value.index;
    O.dirty=false;O.saved=true;O.localOk=true;O.accountOk=null;O.nameInput.value=ready.name;
    setupApp(ready);markRatio(O,O.shapes);O.editor.setUploads(libraryOf(ready.uploads,ready.slides));showSlide(O);
    setStatus(O,accountFor(ready)?'저장돼 있어요':'이 기기에 저장돼 있어요');upsert(ready);countPages(O);renderStrip(O);
  }catch{
    if(!O.closed&&S.open===O){setStatus(O,'현재 쪽을 저장하거나 다음 쪽을 열지 못했어요. 편집은 그대로 유지돼요.','bad');toast('저장 상태를 확인한 뒤 다시 이동해주세요.',5000);}
  }finally{loading.finish();O.leaving=false;if(!O.closed&&S.open===O)app.inert=false;}
}
// 지금 장의 작은 그림만 다시 그린다(꾸미는 동안 띠를 통째로 다시 그리지 않는다).
function refreshThumb(O) {
  const box = O.strip?.querySelector(`.cv-slide[data-slide="${O.at}"] .cv-slide-view`);
  if (O.closed) return;
  if(O.materialDeck){renderStrip(O);return;}
  if (!box) return;
  const design = O.editor.getDesign();
  box.replaceChildren(slideView(design, aspectOf(O.record)));
  const tile = box.closest('.cv-slide');
  tile.classList.toggle('moves', hasMotion(design));
  tile.classList.toggle('film', hasVideo(design));
  tile.setAttribute('aria-label', slideLabel(O.at, design));
}
/** 다른 장으로 간다. 지금 장은 편집기에서 꺼내 두고, 그 장을 편집기에 끼운다(실행 취소 기록은 장마다 따로라 비워진다). */
// 꾸미는 화면에서 우클릭: 카드와 슬라이드 목록은 자기 메뉴를 먼저 띄운다(defaultPrevented).
// 그 밖의 곳(그림 둘레 · 옆 칸 · 도구 막대 · 노트 머리, 그리고 꾸미는 화면이 다 채우지 못한 페이지 바탕)은 브라우저 메뉴 대신 장 메뉴를 띄운다.
// 글을 쓰는 칸은 브라우저 메뉴(붙여넣기 · 맞춤법)를 그대로 둔다. 창(모달) · 발표 화면 · PPT 가져오기 · 활동 설정은 그 화면의 것이라 건드리지 않는다.
function onPageMenu(e) {
  const O = S.open;
  if (!O || O.closed || O.inlineImport || e.defaultPrevented || !O.editor || !O.shell) return;
  const t = e.target instanceof Element ? e.target : null;
  if (!t || O.editor.stage.contains(t) || document.body.classList.contains('modal-open')) return;
  const page = t === document.documentElement || t === document.body || t === app;
  if (!page && !O.shell.contains(t)) return;
  if (t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), a[href], iframe, .cv-activity-config')) return;
  e.preventDefault();
  O.editor.menuAt(e.clientX, e.clientY);
}
// 장(슬라이드) 메뉴: 카드의 빈 곳 · 그 둘레 · 슬라이드 목록에서 우클릭할 때 함께 쓴다.
// 옮기기 · 복제 · 지우기는 슬라이드 띠의 단추를 그대로 눌러서, 전체 자료(여러 파트)에서도 같은 저장 규칙을 따른다.
function slideMenuGroups(O, { strip = false } = {}) {
  const tools = [...(O.strip?.querySelectorAll('.cv-slide-tool') || [])], add = O.strip?.querySelector('.cv-slide.add');
  const [left, right, dup, del] = tools;
  const press = (node, times = 1) => () => { for (let k = 0; k < times && node?.isConnected && !node.disabled; k++) node.click(); };
  const off = (node) => !node || node.disabled;
  const openNotes = () => { O.editor.notes.open = true; O.editor.notes.querySelector('textarea')?.focus({ preventScroll: false }); };
  return [
    strip ? [] : [
      { icon: 'palette', label: '바탕색 바꾸기', run: () => O.editor.openTab('bg') },
      { icon: 'template', label: '틀 고르기', run: () => O.editor.openTab('layout') },
    ],
    [{ icon: 'pencil', label: '발표자 노트 적기', run: openNotes }, ...(O.editor.getDesign().activity?.kind === 'quiz' ? [{ icon: 'check', label: '퀴즈 고치기', run: () => configureQuiz(O, true) }] : []),
      ...(O.editor.getDesign().activity?.kind === 'wall' && activityAuthoring && wallAction ? [{ icon: 'check', label: '한바탕 바꾸기', run: () => configureWall(O, true) }] : [])],
    strip ? [] : [
      { icon: 'swap', label: '찾아 바꾸기', run: () => openFindReplace(O) },
      { icon: 'palette', label: '모양 한 번에 바꾸기', run: () => openDeckStyle(O) },
      { icon: 'number', label: '쪽 번호 넣기', run: () => openDeckStyle(O, 'marks') },
      { icon: 'template', label: '내 틀', run: () => openMine(O) },
      { icon: 'check', label: '단축키 보기', hint: '?', run: () => openShortcuts() },
      { icon: 'check', label: '새 기능 보기', run: () => openWhatsNew() },
    ],
    [
      { icon: 'plus', label: '새 장 더하기', run: press(add), disabled: off(add) },
      { icon: 'text', label: '개요로 장 만들기', run: () => openOutline(O), disabled: off(add) },
      { icon: 'people', label: '명단으로 여러 장 만들기', run: () => openRoster(O) },
      { icon: 'check', label: '퀴즈 넣기', run: () => configureQuiz(O), disabled: off(add) },
      ...(activityAuthoring && wallAction ? [{ icon: 'check', label: '한바탕 넣기', run: () => configureWall(O), disabled: off(add) }] : []),
      { icon: 'duplicate', label: '이 장 복제', run: press(dup), disabled: off(dup) },
      { icon: 'left', label: '앞으로 옮기기', hint: strip ? 'Alt+←' : '', run: press(left), disabled: off(left) },
      { icon: 'right', label: '뒤로 옮기기', hint: strip ? 'Alt+→' : '', run: press(right), disabled: off(right) },
    ],
    [
      { icon: 'play', label: '이 장부터 발표', run: () => present(O) },
      // 주제(구역): 이 장부터 새 주제. 발표의 전체 보기(G)가 주제로 묶이고, PPTX 에는 PowerPoint 의 구역으로 들어간다.
      { icon: 'template', label: O.editor.getDesign().topic ? '주제 이름 고치기' : '여기서 주제 시작', run: () => openTopic(O) },
      // 녹음한 목소리: 들어 보기 · 지우기(녹음 파일은 다른 장이 쓰지 않으면 이 기기에서도 지운다).
      ...(O.editor.getDesign().voice ? [
        { icon: 'sound', label: `녹음 듣기 (${voiceClock(O.editor.getDesign().voice.ms)})`, run: () => playVoice(O.editor.getDesign().voice) },
        { icon: 'trash', label: '녹음 지우기', run: () => { stopVoicePlay(); O.editor.patchSlide({ voice: null }); renderStrip(O); touched(O); toast('이 장의 녹음을 지웠어요. 영상에서는 고른 머무는 시간을 써요.'); } },
      ] : []),
      ...(O.editor.getDesign().dur ? [{ icon: 'trash', label: `리허설 시간 지우기 (${O.editor.getDesign().dur}초)`, run: () => { O.editor.patchSlide({ dur: null }); renderStrip(O); toast('이 장의 리허설 시간을 지웠어요. 자동 넘기기·영상에서 기본 시간을 써요.'); } }] : []),
      // 숨긴 장: 지우지 않고 발표 · HTML 수업 · PDF 에서만 건너뛴다(정답 장, 예비 앱 장 등). PPTX 에는 숨긴 슬라이드로 들어간다.
      O.editor.getDesign().hidden
        ? { icon: 'screen', label: '숨기기 풀기', run: () => setSlideHidden(O, false) }
        : { icon: 'screen', label: '발표에서 숨기기', run: () => setSlideHidden(O, true) },
    ],
    // 띠의 지우기는 두 번 눌러야 지워진다(실수 방지). 메뉴에서 고른 것은 이미 한 번 확인한 것이라 바로 지운다.
    [{ icon: 'trash', label: '이 장 지우기', run: press(del, 2), disabled: off(del), danger: true }],
  ];
}
// 꾸미는 화면의 단축키 표(? 로 연다). 발표 화면의 단축키는 발표 중에 ? 로 본다(show-keys.js).
const EDITOR_KEYS = [
  ['누르기 · Shift+누르기 · 빈 곳 끌기', '고르기 · 여럿 고르기'],
  ['화살표 (Shift: 크게)', '고른 것 옮기기'],
  ['Enter · 두 번 누르기', '글 고치기'],
  ['Esc', '고르기 풀기 · 글 고치기 끝내기'],
  ['Delete · Backspace', '고른 것 지우기(장 목록에서 장을 누른 뒤 Delete: 그 장 지우기)'],
  ['Ctrl+C · Ctrl+X · Ctrl+V', '복사 · 잘라내기 · 붙여넣기'],
  ['Ctrl+D', '복제'],
  ['Ctrl+Z · Ctrl+Y (Ctrl+Shift+Z)', '실행 취소 · 다시 실행(다른 장에서 한 일 · 장 지우기까지 차례대로)'],
  ['Ctrl+A', '모두 고르기'],
  ['Ctrl+G · Ctrl+Shift+G', '그룹으로 묶기 · 풀기'],
  ['두 조각 고르기 → 연결선', '두 조각을 화살표로 잇기(옮기면 따라와요)'],
  ['Ctrl+B', '굵게(글 · 여럿 고른 글)'],
  ['Ctrl+K', '링크(누르면 다른 장이나 주소로 가기)'],
  ['I', '스포이드: 화면에서 색 찍기'],
  ['Alt (끄는 동안)', '맞춤선에 붙지 않게 하기'],
  ['Ctrl+휠 · Ctrl+= · Ctrl+-', '장을 크게 · 작게 보기'],
  ['Ctrl+0', '장을 화면에 맞추기'],
  ['스페이스 바를 누르고 끌기', '크게 본 장 옮겨 다니기'],
  ['우클릭 · Shift+F10', '메뉴'],
  ['Alt+← · Alt+→ (슬라이드 목록)', '장 순서 옮기기'],
  ['?', '이 표 열기'],
];
const escCloses = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); } };
function openShortcuts() {
  const list = el('dl', { class: 'cv-keys' }, ...EDITOR_KEYS.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })]));
  const box = el('section', { class: 'cv-keys-box', tabindex: '-1', 'aria-labelledby': 'cv-keys-title', onKeydown: escCloses },
    el('h2', { id: 'cv-keys-title', text: '꾸미는 화면 단축키' }), list,
    el('p', { class: 'cv-down-note', text: '발표하는 동안의 단축키(번호로 가기 · 검은 화면 · 펜 · 발표자 화면 …)는 발표 화면에서 ? 를 눌러 봐요. Mac 에서는 Ctrl 대신 ⌘ 를 눌러요.' }));
  openModal(box);
  requestAnimationFrame(() => box.focus({ preventScroll: true }));
}
// 찾아 바꾸기: 지금 연 자료(여러 파트로 된 전체 자료면 지금 연 파트)의 모든 장 글상자와, 고르면 발표자 노트.
function openFindReplace(O) {
  if (O.closed || videoBusy(O) || O.inlineImport) return;
  const find = el('input', { class: 'cv-find-input', type: 'text', 'aria-label': '찾을 글', placeholder: '찾을 글', maxlength: '200' });
  const replace = el('input', { class: 'cv-find-input', type: 'text', 'aria-label': '바꿀 글', placeholder: '바꿀 글(비우면 지워요)', maxlength: '200' });
  const notes = el('input', { type: 'checkbox', checked: true }), cased = el('input', { type: 'checkbox' });
  const result = el('p', { class: 'cv-down-note', role: 'status', 'aria-live': 'polite' });
  const hits = el('div', { class: 'cv-find-hits' });
  const options = () => ({ find: find.value, replace: replace.value, notes: notes.checked, caseSensitive: cased.checked });
  const slides = () => { O.slides[O.at] = O.editor.getDesign(); return O.slides; };
  const update = () => {
    const found = findText(slides(), options());
    result.textContent = !find.value ? '찾을 글을 적어요.' : found.total ? `${found.slides.length}장에서 ${found.total}곳을 찾았어요. 장 번호를 누르면 그 장으로 가요.` : '찾은 곳이 없어요. 잠긴 조각은 찾지 않아요(글상자, 표, 연결선 위의 글을 찾아요).';
    hits.replaceChildren(...found.slides.map(({ index, count }) => el('button', { class: `btn chip${index === O.at ? ' on' : ''}`, type: 'button', onClick: () => { goSlide(O, index); update(); } }, `${index + 1}장 · ${count}곳`)));
    all.disabled = !found.total;
  };
  const all = el('button', { class: 'btn btn-primary', type: 'button', onClick: () => {
    const r = replaceText(slides(), { ...options(), limit: textLimit });
    if (!r.count && !r.skipped) { update(); return; }
    // 글이 길어진 표와 틀의 큰 글은 열지 않은 장에서도 크기를 맞춘다
    const was = O.slides, aspect = aspectOf(O.record);
    O.slides = r.slides.map((slide, i) => { if (slide === was[i] || !slide.items) return slide; const mine = (it) => !was[i].items.includes(it), items = fitRooms(growTables(slide.items, aspect, mine), aspect, mine); return items === slide.items ? slide : { ...slide, items: cleanItems(items, { keepSpaces: true, strict: !!slide.id }) }; });
    O.editor.setDesign(O.slides[O.at]);
    renderStrip(O);
    touched(O);
    update();
    result.textContent = `${r.count}곳을 바꿨어요.${r.skipped ? ` 글자 수가 넘치는 글상자 · 선 위의 글 ${r.skipped}개는 바꾸지 않았어요.` : ''} 되돌리려면 반대로 한 번 더 바꿔요.`;
  } }, '모두 바꾸기');
  for (const input of [find, replace]) input.addEventListener('input', update);
  for (const box of [notes, cased]) box.addEventListener('change', update);
  find.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const first = hits.querySelector('button'); first?.click(); } });
  openModal(el('section', { class: 'cv-find-box', 'aria-labelledby': 'cv-find-title', onKeydown: escCloses },
    el('h2', { id: 'cv-find-title', text: '찾아 바꾸기' }),
    O.materialDeck ? el('p', { class: 'cv-down-note', text: '여러 파트로 된 전체 자료는 지금 연 파트의 장에서 찾아요.' }) : null,
    el('label', { class: 'cv-find-row' }, el('span', { text: '찾기' }), find),
    el('label', { class: 'cv-find-row' }, el('span', { text: '바꾸기' }), replace),
    el('div', { class: 'cv-find-opts' }, el('label', {}, notes, ' 발표자 노트도'), el('label', {}, cased, ' 영어 대소문자 구분')),
    result, hits,
    el('div', { class: 'cv-find-actions' }, el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '닫기'), all)), { onClose: () => O.editor.refresh() });
  update();
  requestAnimationFrame(() => find.focus());
}
// 모양 한 번에 바꾸기: 지금 연 자료(여러 파트면 지금 연 파트)의 모든 장에 색 · 글꼴 · 학교 로고를 입힌다(style-panel.js).
function openDeckStyle(O, show = '') {
  if (O.closed || O.aiWorking || O.inlineImport || videoBusy(O)) return;
  const aspect = aspectOf(O.record);
  openStylePanel({
    show, slides: () => currentSlides(O), at: O.at, aspect, fonts: fontList(), view: (slide) => slideView(slide, aspect, 360),
    note: O.materialDeck ? '여러 파트로 된 전체 자료는 지금 연 파트의 장에만 입혀요.' : '',
    onApply: async (make, { one, isClosed }) => {
      O.slides[O.at] = O.editor.getDesign();
      const base = O.slides, now = base.slice(), next = await make(now);
      // 만드는 사이에 장이 바뀌었으면(같이 고치는 사람, 화면을 닫음) 그 일을 덮어쓰지 않게 그만둔다. 입히는 동안 창을 닫았을 때도 그만둔다
      if (isClosed() || O.closed || S.open !== O || O.slides !== base || base.length !== now.length || base.some((s, i) => s !== now[i])) return false;
      // 여러 파트로 된 자료는 파트 하나의 크기에 한도가 있다. 저장할 때 막히기 전에 여기서 알린다
      if (O.materialDeck && !partFits({ ...O.record, slides: next }) && partFits({ ...O.record, slides: now })) return '로고를 이만큼 넣으면 이 파트가 저장할 수 있는 크기를 넘어요. 한 장에만 넣거나 더 단순한 로고 그림을 골라 주세요.';
      const n = next.reduce((k, s, i) => k + (s === now[i] ? 0 : 1), 0);
      if (n) changeSlides(O, (_, at) => [next, at]);
      toast(!n ? '바뀐 곳이 없어요.' : `${one ? `${next.findIndex((s, i) => s !== now[i]) + 1}번째 장의` : `${n}장의`} 모양을 바꿨어요.${undoOn(O) ? ' 실행 취소로 한 번에 되돌릴 수 있어요.' : ''}`, 4000);
      return true;
    },
    onClose: () => O.editor.refresh(),
  });
}
// 명단으로 여러 장: 지금 장을 본으로 삼아 학생마다 한 장씩 만들거나, 표의 칸에 이름을 차례로 넣는다(roster-panel.js).
// 명단을 읽는 코드가 커서 창은 처음 쓸 때 받는다.
async function openRoster(O) {
  const free = () => !(O.closed || S.open !== O || O.aiWorking || O.inlineImport || videoBusy(O));
  if (O.rosterComing || !free()) return;
  let kit = null;
  O.rosterComing = true;
  try { kit = await import('./roster-panel.js'); }
  catch (error) { console.error(error); toast('명단 창을 열지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', 4000); return; }
  finally { O.rosterComing = false; }
  if (!free() || document.querySelector('.modal-backdrop, .cv-show')) return;      // 받는 사이에 다른 일을 시작했다
  const aspect = aspectOf(O.record), page = O.editor.getDesign(), was = JSON.stringify(page);
  kit.openRosterPanel({
    slide: page, aspect, view: (slide) => slideView(slide, aspect, 360), room: MAX_SLIDES - O.slides.length, account: accountFor(O.record),
    // 같이 고치는 중에는 자료 전체를 되돌릴 수 없어서 본으로 쓴 장을 남기는 쪽을 처음 값으로 둔다
    keep: !undoOn(O), note: undoOn(O) ? '' : '같이 고치는 중에는 만든 장을 한 번에 되돌릴 수 없어서 지금 장을 남겨 둬요.', live: () => !!O.co,
    onMake: ({ slides, keep, over, table }) => {
      if (O.closed || S.open !== O || O.aiWorking || videoBusy(O)) return false;
      const now = currentSlides(O), at = O.at, made = (s) => nameTexts(s).length > 0;
      // 이미 만든 학생들의 장에 더할 때는 그 장들 뒤에 이어 넣는다
      let end = at;
      if (keep && !table && made(now[at])) while (now[end + 1] && made(now[end + 1]) && kit.alike(now[end + 1], now[at])) end++;
      // 창을 띄운 사이에 본으로 쓴 장이 바뀌었으면(같이 고치는 사람) 그 일을 덮어쓰지 않게 그만둔다
      if (now[at]?.id !== page.id || JSON.stringify(now[at]) !== was) return '그사이에 지금 장이 바뀌었어요. 창을 닫고 다시 열어 주세요.';
      // 본으로 쓴 장을 갈음하는 첫 장은 그 장의 이름표를 그대로 쓴다: 여러 파트의 장을 섞어 놓은 차례가 이름표로 적혀 있다
      if (!keep) slides[0] = { ...slides[0], id: page.id };
      const next = now.slice(); next.splice(keep ? end + 1 : at, keep ? 0 : 1, ...slides);
      if (next.length > MAX_SLIDES) return `그사이에 장이 늘어서 지금은 ${Math.max(0, MAX_SLIDES - now.length + (keep ? 0 : 1))}장까지 만들 수 있어요. 창을 닫고 다시 열어 주세요.`;
      if (O.materialDeck && !partFits({ ...O.record, slides: next }) && partFits({ ...O.record, slides: now })) return '이만큼 만들면 이 파트가 저장할 수 있는 크기를 넘어요. 명단을 나눠서 만들거나 새 자료에서 만들어 주세요.';
      changeSlides(O, () => [next, keep ? end + 1 : at]);
      const long = !over.length ? '' : table ? ' 표가 길어져 아래로 늘어났어요.' : ` 글이 길어 아래로 늘어난 장이 ${over.length}장 있어요(${over.slice(0, 3).map((k) => (keep ? end + 1 : at) + k + 1).join(', ')}번째${over.length > 3 ? ' 등' : ''}).`;
      const held = typeof shareAction?.saved === 'function' && !namesAllowed(O.record.id, slides) && !linkOff(O.record.id) ? ` 공유 링크에는 “${shareAction.label}”에서 확인한 뒤에 반영돼요.` : '';
      if (held) heldTold.add(O.record.id);
      toast(`${table ? '표에 이름을 넣었어요.' : `${slides.length}장을 만들었어요.`}${long}${undoOn(O) ? ' 실행 취소로 한 번에 되돌릴 수 있어요.' : ''}${held}`, long || held ? 7000 : 4000);
      return true;
    },
    onClose: () => O.editor.refresh(),
  });
}
// 자동으로 반영되는 공유 링크(shareAction.saved): 학생 이름이 든 자료는 공유 단추에서 알림을 보고 계속하기를 누른 뒤에만 보낸다.
// 허락은 이름마다 적는다. 표를 붙여넣거나, 버전 기록에서 되돌리거나, 같이 고치는 사람이 명단을 넣거나, 창을 두 개 띄워 새 이름이 들어와도 그 이름은 다시 묻고,
// 이름을 지우거나 자리를 섞거나 장을 복제하거나 실행 취소로 돌아온 것은 묻지 않는다.
// 이 기기에 적는 것은 이름으로 만든 짧은 지문(해시)이고 이름은 적지 않는다: [[자료 이름표, '지문 지문 …'], …] 새것부터.
const NAMES_OK = 'onbatang-names-shared-v1', NAMES_ROOM = 40000;
let namesHere = null;      // 저장 공간이 막힌 브라우저에서는 이 화면을 닫기 전까지만 기억한다
function readAllowed() {
  if (namesHere) return namesHere;
  try { const v = JSON.parse(localStorage.getItem(NAMES_OK) || '[]'); return (Array.isArray(v) ? v : []).filter((row) => Array.isArray(row) && row.length === 2 && row.every((x) => typeof x === 'string')); } catch { return []; }
}
function writeAllowed(rows) {
  let room = NAMES_ROOM; const kept = rows.filter(([id, prints], i) => prints && ((room -= id.length + prints.length + 8) > 0 || !i));      // 방금 허락한 것은 커도 적는다
  try { localStorage.setItem(NAMES_OK, JSON.stringify(kept)); namesHere = null; } catch (error) { console.warn(error); namesHere = kept; }
}
// 이름 글의 낱말(숫자와 기호는 빼고). 띄어 쓴 성("김 나래")은 이어 붙인다: 허락한 성과 이름을 새로 짝지은 사람을 알아보게. 글자가 없으면 숫자(전화번호)를 본다.
function nameWords(text) {
  const out = [];
  let head = '';
  // '3학년 2반 김나래' 의 학년과 반은 이름이 아니다(틀을 바꾸면 이름만 남기도 한다)
  for (const word of text.normalize('NFC').replace(/\d+\s*(?:학년|반|번|모둠|조|호)(?![\uac00-\ud7a3])/gu, ' ').split(/\s+/).map((v) => v.replace(/[^\p{L}]/gu, '')).filter(Boolean)) { head += word; if (word.length > 1) { out.push(head); head = ''; } }
  if (head) out.push((out.pop() || '') + head);
  return out.length ? out : [text.replace(/\D/g, '')].filter((v) => v.length > 4);
}
// 장에 든 이름의 낱말. 자리표의 '빈자리', '교탁' 과 '○○○' 는 이름이 아니다
const namesOf = (slides) => [...new Set((slides || []).flatMap(nameTexts).filter((text) => !SEAT_WORD.test(text.replace(/\s/g, ''))).flatMap(nameWords))], showsNames = (slide) => namesOf([slide]).length > 0;
const printsOf = (key, slides) => namesOf(slides).map((word) => { let h = 2166136261; for (const ch of `${key} ${word}`) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return ((h >>> 0) % 60466176).toString(36); });
const allowedFor = (key) => (readAllowed().find(([id]) => id === key)?.[1] || '').split(' ');
const namesAllowed = (key, slides) => { const now = printsOf(key, slides); if (!now.length) return true; const ok = new Set(allowedFor(key)); return now.every((print) => ok.has(print)); };
/** list: [{ id, slides }]. 전에 허락한 이름도 남긴다(되돌려서 다시 나온 이름을 또 묻지 않게). */
function allowNames(list) {
  const next = list.map(({ id, slides }) => [id, [...new Set([...printsOf(id, slides), ...allowedFor(id)])].filter(Boolean).slice(0, 4000).join(' ')]).filter((row) => row[1]);
  writeAllowed([...next, ...readAllowed().filter((row) => !next.some(([id]) => id === row[0]))]);
}
const followKey = (id) => `follow:${id}`;      // 함께 보기의 허락은 공유 링크의 허락과 따로다
const heldTold = new Set();
// 켜진 공유 링크가 없다는 것이 분명한가(모르면 있다고 본다)
function linkOff(id) {
  // 공유 단추가 제 링크를 알고 있으면 그 답을 쓴다. 아래의 목록은 첫 화면에서 읽은 것이고, 저절로 반영되지 않는 링크도 함께 센다
  let live; try { live = shareAction?.live?.(id); } catch { /* 모르면 목록을 본다 */ }
  if (typeof live === 'boolean') return !live;
  const ids = S.open ? deckRecords(S.open).map((r) => r.id) : [];
  try { return linkManagerAction?.status?.(ids.includes(id) ? ids : [id])?.state === 'none'; } catch { return false; }
}
function shareSaved(record) {
  if (typeof shareAction?.saved !== 'function') return;
  if (!namesAllowed(record.id, record.slides)) {
    // 켜진 링크가 예전 모습으로 멈춰 있는 것을 모르고 지나가지 않게 자료마다 한 번 알린다
    if (!heldTold.has(record.id) && !linkOff(record.id)) { heldTold.add(record.id); toast(`학생 이름이 든 글이 새로 들어오거나 바뀌어서 공유 링크에는 아직 반영하지 않았어요. “${shareAction.label}”에서 확인하면 반영돼요.`, 7000); }
    return;
  }
  heldTold.delete(record.id);      // 이름을 되돌렸다가 다음에 또 새 이름이 들어오면 그때 다시 알린다
  try { shareAction.saved(record); } catch (error) { console.warn(error); }
}
// 여러 파트로 된 자료는 모든 파트를 본다
const deckRecords = (O) => (O.materialDeck?.documents || [O.record]).map((r) => (r.id === O.record.id ? { ...r, slides: currentSlides(O) } : r));
const countNamed = (records) => records.reduce((n, r) => n + r.slides.filter(showsNames).length, 0), namedPages = (O) => countNamed(deckRecords(O));
const namesNote = (n) => `학생 이름이 든 장이 ${n}장 있어요. 링크를 받은 사람은 모두 볼 수 있어요.`;
// 같이 고치는 중에 새 이름을 넣으면 들어온 사람에게 바로 보인다: 넣기 전에 묻는다. 이 자료에 이미 있는 이름이면 묻지 않는다.
const mayShow = (O, slides) => { if (!O.co) return true; const here = new Set(namesOf(currentSlides(O))); return namesOf(slides).every((word) => here.has(word)) || confirm('지금 같이 고치는 중이에요. 넣으면 들어온 사람에게 학생 이름이 바로 보여요. 넣을까요?'); };
// 나누기 전에 묻는다. 이름이 든 장이 없으면 묻지 않고 지나간다.
const askNames = (O) => askNamed(namedPages(O));
/** root 를 주면(발표 화면) 그 안에 띄운다: 전체 화면에서도 보이고, 누르기와 글쇠가 발표로 가지 않는다. */
function askNamed(n, root) {
  if (!n) return Promise.resolve(true);
  return new Promise((resolve) => {
    let answer = false, layer = null;
    const back = document.activeElement;
    const shut = () => { if (!root) return closeModal(); layer.remove(); document.removeEventListener('keydown', onKeys, true); if (back?.isConnected) back.focus({ preventScroll: true }); resolve(answer); };
    const onKeys = (e) => {
      if (!layer.isConnected) { document.removeEventListener('keydown', onKeys, true); resolve(false); return; }      // 그 사이 발표가 끝났다
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); shut(); }
      else if (e.key === 'Tab') { e.preventDefault(); const two = [...layer.querySelectorAll('button')]; two[(two.indexOf(document.activeElement) + 1) % two.length].focus(); }
      else if (!layer.contains(document.activeElement)) e.preventDefault();
    };
    const go = el('button', { class: 'btn btn-primary', type: 'button', dataset: { namesGo: '' }, onClick: () => { answer = true; shut(); } }, '계속하기');
    const box = el('section', { class: 'cv-file-clash', role: 'alertdialog', 'aria-labelledby': 'cv-names-title', 'aria-describedby': 'cv-names-note', dataset: { namesAsk: '' } },
      el('h2', { id: 'cv-names-title', text: '학생 이름이 들어 있어요' }), el('p', { id: 'cv-names-note', text: namesNote(n) }),
      el('div', { class: 'cv-file-choices' }, go, el('button', { class: 'btn btn-ghost', type: 'button', dataset: { namesStop: '' }, onClick: shut }, '그만두기')));
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    if (root) {
      layer = el('div', { class: 'modal-backdrop cv-show-ask' }, el('div', { class: 'modal-panel' }, box));
      for (const kind of ['click', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel']) layer.addEventListener(kind, (e) => e.stopPropagation(), { passive: true });
      root.append(layer); document.addEventListener('keydown', onKeys, true);
    } else openModal(box, { onClose: () => resolve(answer) });
    go.focus();
  });
}
// 내 틀: 지금 장이나 자료 전체를 이 기기에 저장해 두고, 다른 자료에서 지금 장 뒤에 넣는다(my-shelf.js).
const templateView = (slide, ratio) => { const aspect = ratioOf(ratio).aspect; if (Math.abs(settings().aspect - aspect) < 1e-6) return slideView(slide, aspect, 360);
  // 장의 모양이 지금 그림과 다르면 그리는 동안만 그 모양으로 둔다(연결선의 길이 이 모양에서 계산된다)
  const now = settings().aspect; configure({ aspect }); try { return slideView(slide, aspect, 360); } finally { configure({ aspect: now }); } };
const TABLE_NOTE = '같이 고치는 사람의 온바탕이 옛 판이라 지금은 표를 넣을 수 없어요. 모두 화면을 새로 고친 뒤 다시 들어와 주세요.';
function openMine(O) {
  if (O.closed || O.aiWorking || O.inlineImport || videoBusy(O)) return;
  openMyTemplates({
    view: templateView, applyText: '지금 장 뒤에 넣기', ...(O.materialDeck ? { allText: '지금 연 파트를 내 틀로' } : {}),
    onSave: async (what) => {
      const slides = currentSlides(O), list = what === 'page' ? [slides[O.at]] : slides;
      const saved = await saveTemplate({ name: what === 'page' && slides.length > 1 ? `${O.record.name} ${O.at + 1}번째 장` : O.record.name, ratio: canvasRatioOf(O.record).id, slides: list });
      const named = list.filter(showsNames).length;
      if (named) toast(`학생 이름이 든 장 ${named}장이 틀에 그대로 담겼어요. 다른 자료에 넣을 때 이름을 확인해 주세요.`, 6000);
      return { ...saved, dropped: list.some((s) => s.activity) };
    },
    onUse: (row, slides) => {
      if (O.closed || S.open !== O) return true;
      if (O.co?.lacks?.('table') && slides.some((s) => s.items.some((it) => it.t === 'table'))) { toast(TABLE_NOTE, 6000); return false; }
      if (!mayShow(O, slides)) return false;
      const aspect = aspectOf(O.record), from = ratioOf(row.ratio).aspect;
      const made = slides.map((s) => (Math.abs(from - aspect) < 1e-6 ? s : { ...s, items: reshapeItems(s.items, from, aspect, { fit: true }) }));
      let added = 0;
      changeSlides(O, (all, at) => {
        const here = all[at], empty = here.items.every(isMark) && !here.video && !here.web && !here.live && !here.activity && !here.notes;
        if (all.length + made.length - (empty ? 1 : 0) > MAX_SLIDES) return [all, -1];
        const next = all.slice(); next.splice(empty ? at : at + 1, empty ? 1 : 0, ...made); added = made.length;
        return [next, empty ? at : at + 1];
      });
      if (added) toast(`내 틀에서 ${added}장을 넣었어요.`, 3000);
      return added > 0;           // 장이 꽉 차서 넣지 못했으면 창을 그대로 둔다
    },
  });
}
// 개요로 장 만들기: 줄글 개요(제목 줄 · 들여 쓴 내용 줄 · > 노트)를 적으면 장마다 제목과 내용을 놓아 한꺼번에 만든다(outline.js).
// 지금 장이 비어 있으면 그 장부터 채우고, 아니면 지금 장 뒤에 넣는다. 바탕 · 글꼴 · 움직임은 지금 장을 따른다.
const OUTLINE_SAMPLE = '식물의 한살이\n  씨앗이 싹 터요\n  잎과 줄기가 자라요\n    햇빛을 받아 양분을 만들어요\n  꽃이 피고 열매를 맺어요\n> 씨앗을 직접 보여 주며 시작하기\n물의 순환\n  - 증발\n  - 구름\n  - 비\n정리해 볼까요?';
function openNativeCompose(){
 if(!activityAuthoring||!appMaker||S.open||!S.list||moving||homeEntries(S.list,homeGroups(S.list)).length>=MAX_DESIGNS)return;
 openDesign(newRecord('16:9',nextNumber(S.list)),true);
 if(S.open)toggleAssist(S.open,true);
}
function openStoryMaker(){
 if(S.open||!S.list||moving||homeEntries(S.list,homeGroups(S.list)).length>=MAX_DESIGNS)return;
 setupApp('16:9');
 const maker=createStoryAuthor({provider:activityAuthoring?appMaker:null,draftKey:storageName()+'.story-draft-v1',view:slide=>slideView(slide,16/9,360),onClose:closeModal,onCreate:async({title,story,slides})=>{
  if(S.open||moving||homeEntries(S.list,homeGroups(S.list)).length>=MAX_DESIGNS)throw Error('새 발표를 열 준비가 되지 않았어요. 잠시 뒤 다시 눌러 주세요.');
  const record={...newRecord('16:9',nextNumber(S.list)),name:title,story,slides};
  const saved=await putDesign(record);upsert(saved);if(accountFor(saved))pusher.queue(saved);
  closeModal();openDesign(saved,false);toast('발화를 원문 그대로 연결했어요. 글·배치·사진을 고치고 발표해 보세요.',4500);
 }});
 openModal(maker.node,{wide:true,onClose:()=>maker.destroy()});maker.focus();
}
function openStoryPhotos(O){
 if(!O.record.story||O.closed)return;
 const host=assistHost(O),manager=createStoryPhotoManager({...host,slides:()=>currentSlides(O)});
 openModal(manager.node,{wide:true,onClose:()=>manager.destroy()});
}
function openStoryBoard(O){
 if(!O.record.story||O.closed)return;
 const host=assistHost(O),state=O.storyBoardState||={drafts:new Map()};
 state.selected=O.record.story.scenes.flatMap(s=>s.cues).find(c=>c.pageId===O.slides[O.at]?.id)?.id||state.selected;
 const board=createStoryBoard({...host,state,story:()=>O.record.story,slides:()=>currentSlides(O),
  blocked:()=>host.blocked()||(O.materialDeck?'여러 파트로 나뉜 자료의 발화는 각 장의 발표자 노트에서 고쳐 주세요.':''),
  edit:pageId=>{const i=O.slides.findIndex(p=>p.id===pageId);if(i<0)return;closeModal();goSlide(O,i);}});
 openModal(board.node,{wide:true,onClose:()=>board.destroy()});
}

function openOutline(O) {
  if (O.closed || videoBusy(O) || O.inlineImport) return;
  const input = el('textarea', { class: 'cv-outline-input', rows: '11', 'aria-label': '개요', spellcheck: 'false', placeholder: `예)\n${OUTLINE_SAMPLE}` });
  const result = el('p', { class: 'cv-down-note', role: 'status', 'aria-live': 'polite' });
  const list = el('div', { class: 'cv-outline-thumbs' });
  const blank = (d) => d.items.every(isMark) && !d.video && !d.activity && !d.notes;
  // 장 모양: 테마 색 묶음(장마다 배치를 골라 꾸민다) 또는 "글만"(지금 바탕의 글 장). 고른 것은 이 기기에 기억한다.
  const STYLE_KEY = 'onbatang-outline-style-v1', known = (v) => v === 'plain' || OUTLINE_STYLES.some((t) => t.id === v);
  let style = (() => { try { const v = localStorage.getItem(STYLE_KEY); if (known(v)) return v; } catch { /* 기억하지 못해도 괜찮다 */ }
    const bg = O.editor.getDesign().bg; return OUTLINE_STYLES.find((t) => t.bg === bg)?.id || OUTLINE_STYLES[0].id; })();
  const styleChip = ({ id, name, bg, accent }) => el('button', { class: 'cv-outline-style', type: 'button', dataset: { outlineStyle: id }, 'aria-pressed': String(style === id), title: id === 'plain' ? '지금 장의 바탕색 그대로, 글만 놓아요' : `${name}: 장마다 배치를 골라 그림과 함께 꾸며요`,
    onClick: () => { style = id; try { localStorage.setItem(STYLE_KEY, id); } catch { /* 괜찮다 */ } for (const b of styles.children) b.setAttribute('aria-pressed', String(b.dataset.outlineStyle === id)); update(); } },
  el('span', { class: 'cv-outline-swatch', 'aria-hidden': 'true', style: `background:${bg};box-shadow:inset 0 0 0 4px ${bg},inset 0 0 0 10px ${accent}` }), el('span', { text: name }));
  const styles = el('div', { class: 'cv-outline-styles', role: 'group', 'aria-label': '장 모양' },
    ...OUTLINE_STYLES.map((t) => styleChip({ id: t.id, name: t.swatch, bg: t.bg, accent: t.accent })),
    styleChip({ id: 'plain', name: '글만', bg: '#ffffff', accent: '#9aa3b5' }));
  const plan = () => {
    O.slides[O.at] = O.editor.getDesign();
    const here = O.slides[O.at], empty = blank(here);
    const room = MAX_SLIDES - O.slides.length + (empty ? 1 : 0);
    const font = here.items.find((it) => it.t === 'text' && it.font)?.font;
    return { empty, ...outlineSlides(parseOutline(input.value), { bg: here.bg, font: font === 'gothic' ? undefined : font, like: here, room, style }) };
  };
  // 미리 보기: 만들어질 장의 작은 그림과 제목(글을 치는 동안에는 잠깐 기다렸다 그린다)
  let thumbTimer = 0;
  const thumbs = (slides, titles) => list.replaceChildren(...slides.map((d, i) => el('figure', { class: 'cv-outline-thumb' },
    slideView(d, aspectOf(O.record), 320), el('figcaption', {}, el('b', { text: titles[i] || '(제목 없음)' })))));
  const update = (now = true) => {
    const { slides, cut, empty, titles } = plan();
    make.disabled = !slides.length;
    make.textContent = slides.length ? `${slides.length}장 만들기` : '장 만들기';
    clearTimeout(thumbTimer);
    if (now) thumbs(slides, titles); else thumbTimer = setTimeout(() => thumbs(slides, titles), 250);
    result.textContent = !input.value.trim() ? '들여 쓰지 않은 줄은 장의 제목, 그 아래 들여 쓰거나 "-"로 시작하는 줄은 그 장의 내용이에요. 더 들여 쓰면 한 단계 아래, ">"로 시작하면 발표자 노트예요.'
      : !slides.length ? `슬라이드는 ${MAX_SLIDES}장까지예요. 장을 지운 뒤 다시 해 주세요.`
        : `${empty ? '비어 있는 지금 장부터' : '지금 장 뒤에'} ${slides.length}장을 만들어요.${cut ? ` ${MAX_SLIDES}장을 넘는 ${cut}장은 만들지 않아요.` : ''} 내용이 많으면 "(이어서)" 장으로 나눠요.`;
  };
  const make = el('button', { class: 'btn btn-primary', type: 'button', dataset: { outlineMake: '' }, onClick: () => {
    const { slides, cut, empty } = plan();
    if (!slides.length) return;
    changeSlides(O, (all, at) => { const next = all.slice(); next.splice(empty ? at : at + 1, empty ? 1 : 0, ...slides); return [next, empty ? at : at + 1]; });
    closeModal();
    toast(`${slides.length}장을 만들었어요.${cut ? ` (${cut}장은 ${MAX_SLIDES}장을 넘어 만들지 않았어요)` : ''} 글을 눌러 고치고, 틀 · 바탕색으로 꾸며요.`, 4500);
  } }, '장 만들기');
  const sample = el('button', { class: 'btn chip', type: 'button', dataset: { outlineSample: '' }, onClick: () => { input.value = OUTLINE_SAMPLE; update(); input.focus(); } }, '예시 넣어 보기');
  input.addEventListener('input', () => update(false));
  // AI-G 에게 개요 부탁하기(GBE-AI Lab처럼 AI-G 를 이어 준 곳에서만): 주제 · 장 수를 보내면 개요 글이 칸에 들어온다. 장은 확인 · 고친 뒤 직접 만든다.
  let asking = null, before = null;
  const ai = appMaker && activityAuthoring ? (() => {
    const topic = el('textarea', { class: 'cv-outline-topic', rows: '2', maxlength: '600', 'aria-label': 'AI-G에게 부탁할 주제', placeholder: '예) 초등 4학년 과학 — 식물의 한살이를 처음 배우는 시간. 씨앗 관찰부터 열매까지.' });
    const count = el('select', { class: 'cv-outline-count', 'aria-label': '만들 장 수' }, ...[4, 5, 6, 8, 10].map((n) => el('option', { value: String(n), text: `${n}장`, ...(n === 6 ? { selected: true } : {}) })));
    const say = el('p', { class: 'cv-down-note', role: 'status', 'aria-live': 'polite', text: '주제와 대상을 적으면 AI-G가 개요를 써 줘요. 써 준 개요는 아래 칸에서 고친 뒤 장으로 만들어요.' });
    const label = el('span', { text: 'AI-G에게 부탁하기' });
    // 지금 그림의 글을 참고로 보내기: 글이 있을 때만 보이고 처음엔 켜 둔다. 무엇을 보내는지 펼쳐 볼 수 있다.
    const reference = () => drawingText(O.slides, { title: O.record.name, at: O.at });
    const hasText = !!reference();
    const share = el('input', { type: 'checkbox', checked: hasText, dataset: { outlineShare: '' } });
    const shown = el('pre', { class: 'cv-outline-ref-text' });
    const peek = el('details', { class: 'cv-outline-ref-peek', onToggle: () => { if (peek.open) shown.textContent = share.checked ? reference() : '지금 그림의 글을 보내지 않아요.'; } }, el('summary', { text: '보낼 글 보기' }), shown);
    share.addEventListener('change', () => { if (peek.open) shown.textContent = share.checked ? reference() : '지금 그림의 글을 보내지 않아요.'; });
    const refRow = hasText ? el('div', { class: 'cv-outline-ref' }, el('label', {}, share, ' 지금 그림의 글을 참고로 보내기(이어지거나 고친 개요를 써 줘요)'), peek) : null;
    const undo = el('button', { class: 'btn chip', type: 'button', hidden: true, dataset: { outlineUndo: '' }, onClick: () => { if (before == null) return; input.value = before; before = null; undo.hidden = true; update(); } }, '전 개요로 되돌리기');
    const go = el('button', { class: 'btn btn-primary cv-outline-ask', type: 'button', dataset: { outlineAsk: '' }, onClick: async () => {
      if (asking) { asking.abort(); return; }
      const want = topic.value.trim();
      if (want.length < 3) { say.textContent = '부탁할 주제를 3자 넘게 적어 주세요.'; topic.focus(); return; }
      // 연결 창은 누른 그 순간에 열어야 막히지 않는다: 기다리기 전에 connect 를 부른다.
      let task; try { task = appMaker.connect(); } catch (error) { task = Promise.reject(error); }
      const controller = asking = new AbortController();
      label.textContent = '그만두기'; topic.disabled = count.disabled = share.disabled = true; say.textContent = 'AI-G 연결을 확인하고 있어요…';
      try {
        await task;
        if (controller.signal.aborted) throw new DOMException('', 'AbortError');
        say.textContent = 'AI-G가 개요를 쓰고 있어요… 30초쯤 걸릴 수 있어요.';
        const context = share.checked ? reference() : '';
        const answer = await appMaker.generate({ kind: 'outline', prompt: want, slides: Number(count.value), ...(context ? { context } : {}) }, { signal: controller.signal });
        const text = answer?.kind === 'outline' ? outlineFromAnswer(answer.outline) : '';
        if (!parseOutline(text).some((part) => part.lines.length)) throw Error('개요 모양의 답을 받지 못했어요. 주제를 조금 더 자세히 적어 다시 부탁해 주세요.');
        if (input.value.trim()) { before = input.value; undo.hidden = false; }
        input.value = text;
        update();
        say.textContent = 'AI-G가 쓴 개요예요. 아래 칸에서 고친 뒤 "장 만들기"를 눌러요.';
      } catch (error) {
        say.textContent = error?.name === 'AbortError' ? '부탁을 그만뒀어요.' : String(error?.message || 'AI-G가 개요를 쓰지 못했어요. 다시 부탁해 주세요.').slice(0, 300);
      } finally {
        if (asking === controller) asking = null;
        label.textContent = 'AI-G에게 부탁하기'; topic.disabled = count.disabled = share.disabled = false;
      }
    } }, gaiOwl(), label);
    input.rows = 6; input.classList.add('short');                  // 부탁하는 칸이 있으면 개요 칸을 줄여 만들기 단추까지 한 화면에 들게
    return el('div', { class: 'cv-outline-ai' }, el('b', { text: 'AI-G에게 개요 부탁하기' }), topic, refRow, el('div', { class: 'cv-find-opts' }, count, go, undo), say);
  })() : null;
  input.addEventListener('keydown', (e) => {
    // Tab 으로 들여 쓰기(Shift+Tab 은 내어 쓰기). 개요는 들여 쓰기로 내용을 나누므로 칸 밖으로 나가지 않게 한다.
    if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    const { selectionStart: a, value } = input, startOfLine = value.lastIndexOf('\n', a - 1) + 1;
    if (e.shiftKey) {
      const cut2 = value.slice(startOfLine).match(/^ {1,2}/)?.[0].length || 0;
      input.value = value.slice(0, startOfLine) + value.slice(startOfLine + cut2);
      input.selectionStart = input.selectionEnd = Math.max(startOfLine, a - cut2);
    } else {
      input.value = value.slice(0, startOfLine) + '  ' + value.slice(startOfLine);
      input.selectionStart = input.selectionEnd = a + 2;
    }
    update();
  });
  openModal(el('section', { class: 'cv-find-box cv-outline-box', 'aria-labelledby': 'cv-outline-title', onKeydown: escCloses },
    el('h2', { id: 'cv-outline-title', text: '개요로 장 만들기' }),
    el('p', { class: 'cv-down-note', text: '발표할 차례를 적으면 장마다 제목과 내용을 놓아 한꺼번에 만들어요. 다른 곳에 쓴 개요를 붙여 넣어도 돼요.' }),
    // 넓은 화면: 왼쪽은 개요 쓰기, 오른쪽은 장 모양과 미리 보기(좁으면 위아래로)
    el('div', { class: 'cv-outline-cols' },
      el('div', { class: 'cv-outline-write' }, ai, input, el('div', { class: 'cv-find-opts' }, sample, el('span', { class: 'cv-down-note', text: 'Tab: 들여 쓰기 · Shift+Tab: 내어 쓰기' }))),
      el('div', { class: 'cv-outline-look' }, el('div', { class: 'cv-outline-style-row' }, el('b', { text: '장 모양' }), styles), result, list)),
    el('div', { class: 'cv-find-actions' }, el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '닫기'), make)), { wide: true, onClose: () => { asking?.abort(); clearTimeout(thumbTimer); O.editor.refresh(); } });
  update();
  requestAnimationFrame(() => (ai ? ai.querySelector('textarea') : input).focus());
}
// 녹음한 목소리의 길이 m:ss
const voiceClock = (ms) => { const sec = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
// 장 메뉴의 "녹음 듣기": 그 장의 구간만 튼다. 다시 누르거나 다른 장의 녹음을 들으면 앞 것은 멈춘다.
let voicePlay = null;
function stopVoicePlay() {
  if (!voicePlay) return;
  clearTimeout(voicePlay.timer); voicePlay.audio.pause(); URL.revokeObjectURL(voicePlay.url); voicePlay = null;
}
async function playVoice(v) {
  const again = voicePlay?.src === v?.src && voicePlay?.at === v?.at;
  stopVoicePlay();
  if (again || !v) return;
  const blob = await loadVoice(v.src);
  if (!blob) { toast('이 기기에는 이 장의 녹음 파일이 없어요. 녹음한 기기에서 들을 수 있어요.'); return; }
  const url = URL.createObjectURL(blob), audio = new Audio(url), mine = { src: v.src, at: v.at, audio, url, timer: 0 };
  voicePlay = mine;
  const start = () => { try { audio.currentTime = v.at; } catch { /* 처음부터 */ } audio.play().catch(() => {}); mine.timer = setTimeout(() => { if (voicePlay === mine) stopVoicePlay(); }, v.ms); };
  if (audio.readyState >= 1) start(); else audio.addEventListener('loadedmetadata', start, { once: true });
  toast(`이 장의 녹음을 들려줘요 (${voiceClock(v.ms)}). 다시 누르면 멈춰요.`);
}
// 녹음을 마치면: 장마다 녹음한 시간을 보여 주고 저장할지 묻는다. 저장하면 녹음 파일은 이 기기에, 장에는 그 파일의 구간(voice)이 남고,
// 영상으로 내려받으면 녹음한 장은 녹음한 시간만큼 머물며 목소리가 함께 들어간다. takes: 이번 발표의 녹음들(차례대로) · ids: 발표한 쪽들의 장 id.
function offerVoice(O, takes, ids) {
  if (O.closed) return;
  // 장마다 마지막 녹음의 구간(여러 번 녹음했으면 나중 것)
  const got = new Map();
  takes.forEach((take, t) => { for (const [k, part] of voiceSlides(take.visits)) if (ids[k]) got.set(ids[k], { take: t, ...part }); });
  const mine = new Map([...got].filter(([id]) => O.slides.some((p) => p.id === id)));
  const total = [...got.values()].reduce((sum, v) => sum + v.ms, 0);
  const rows = O.slides.map((p, i) => (mine.has(p.id) ? el('li', {}, el('b', { text: `${i + 1}장` }), el('span', { text: voiceClock(mine.get(p.id).ms) })) : null)).filter(Boolean);
  let busy = false;
  const save = async (thenVideo) => {
    if (busy || O.closed) return;
    busy = true;
    try {
      const keys = new Map();          // 녹음 번호 → 저장한 파일의 열쇠(이 그림에서 쓰는 녹음만 저장한다)
      for (const t of new Set([...mine.values()].map((v) => v.take))) keys.set(t, await saveVoice({ blob: takes[t].blob, design: O.record.id, seconds: takes[t].seconds }));
      closeModal();
      if (O.closed) return;
      O.slides[O.at] = O.editor.getDesign();
      dropUndo(O);
      O.slides = O.slides.map((p) => { const v = mine.get(p.id); return v ? { ...p, voice: { src: keys.get(v.take), at: v.at, ms: v.ms, ...(v.steps ? { steps: v.steps } : {}) } } : p; });
      O.editor.setDesign(O.slides[O.at]);
      renderStrip(O);
      touched(O);
      toast('장마다 녹음을 저장했어요. 영상으로 내려받으면 목소리가 함께 들어가요. 장 메뉴에서 장마다 듣거나 지울 수 있어요.', 5000);
      if (thenVideo && canMakeVideo()) { rememberExport({ video: true }); askDownload(O, document.querySelector('.cv-down-btn')); }
    } catch (ex) {
      console.warn(ex);
      busy = false;
      toast('녹음을 저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.', 5000);
    }
  };
  openModal(el('section', { class: 'cv-find-box', 'aria-labelledby': 'cv-voice-title', onKeydown: escCloses, dataset: { voiceOffer: '' } },
    el('h2', { id: 'cv-voice-title', text: `녹음 · 모두 ${voiceClock(total)}` }),
    el('ol', { class: 'cv-rehearse-list' }, ...rows),
    got.size > mine.size ? el('p', { class: 'cv-down-note', text: '다른 파트의 장은 그 파트를 열고 녹음해야 저장돼요.' }) : null,
    mine.size ? null : el('p', { class: 'cv-down-note', text: '1초 넘게 머물며 녹음한 장이 없어요.' }),
    el('p', { class: 'cv-down-note', text: '녹음은 이 기기에만 저장돼요. 영상으로 내려받으면 녹음한 장은 녹음한 시간만큼 머물고, 누른 때에 요소가 나와요.' }),
    el('div', { class: 'cv-find-actions' },
      el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '버리기'),
      el('button', { class: 'btn', type: 'button', onClick: () => save(false), disabled: !mine.size, dataset: { voiceSave: '' } }, '장마다 저장'),
      canMakeVideo() ? el('button', { class: 'btn btn-primary', type: 'button', onClick: () => save(true), disabled: !mine.size, dataset: { voiceVideo: '' } }, '저장하고 영상 만들기') : null)));
}
// 리허설이 끝나면: 장마다 잰 시간을 보여 주고 저장할지 묻는다. 저장한 시간은 자동 넘기기와 영상 만들기에서 그 장의 머무는 시간이 된다.
function offerRehearsal(O, list) {
  if (O.closed) return;
  const mine = new Map(list.filter(([id]) => O.slides.some((p) => p.id === id)));
  const total = list.reduce((sum, [, s]) => sum + s, 0);
  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const rows = O.slides.map((p, i) => (mine.has(p.id) ? el('li', {}, el('b', { text: `${i + 1}장` }), el('span', { text: clock(mine.get(p.id)) })) : null)).filter(Boolean);
  const save = () => {
    closeModal();
    O.slides[O.at] = O.editor.getDesign();
    dropUndo(O);
    O.slides = O.slides.map((p) => (mine.has(p.id) ? { ...p, dur: Math.min(DUR_LIMIT, mine.get(p.id)) } : p));
    O.editor.setDesign(O.slides[O.at]);
    renderStrip(O);
    touched(O);
    toast('장마다 잰 시간을 저장했어요. 발표에서 A(자동 넘기기)와 영상 만들기가 이 시간을 써요.', 4000);
  };
  openModal(el('section', { class: 'cv-find-box', 'aria-labelledby': 'cv-rehearse-title', onKeydown: escCloses },
    el('h2', { id: 'cv-rehearse-title', text: `리허설 · 모두 ${clock(total)}` }),
    el('ol', { class: 'cv-rehearse-list' }, ...rows),
    list.length > mine.size ? el('p', { class: 'cv-down-note', text: '다른 파트의 장은 그 파트를 열고 리허설해야 저장돼요.' }) : null,
    el('p', { class: 'cv-down-note', text: '저장하면 자동 넘기기(발표 중 A)와 영상 만들기에서 장마다 이 시간만큼 머물러요. 장 메뉴에서 장마다 지울 수 있어요.' }),
    el('div', { class: 'cv-find-actions' },
      el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '버리기'),
      el('button', { class: 'btn btn-primary', type: 'button', onClick: save, disabled: !mine.size }, '장마다 저장'))));
}
// 주제 이름 붙이기: 이 장부터 새 주제가 시작된다(비우면 주제를 없앤다).
function openTopic(O) {
  if (O.closed || videoBusy(O) || O.inlineImport) return;
  const now = O.editor.getDesign().topic || '';
  const input = el('input', { class: 'cv-find-input', type: 'text', 'aria-label': '주제 이름', placeholder: '예: 1. 생각 열기', maxlength: String(TOPIC_LIMIT), value: now });
  const save = () => {
    const topic = cleanTopic(input.value);
    closeModal();
    if (topic === now) return;
    patchSlideKept(O, { topic });
    renderStrip(O);
    toast(topic ? `이 장부터 「${topic}」 주제예요. 발표의 전체 보기(G)에서 주제별로 모여요.` : '이 장의 주제를 없앴어요.', 3500);
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); save(); } });
  openModal(el('section', { class: 'cv-find-box', 'aria-labelledby': 'cv-topic-title', onKeydown: escCloses },
    el('h2', { id: 'cv-topic-title', text: now ? '주제 이름 고치기' : '여기서 주제 시작' }),
    el('p', { class: 'cv-down-note', text: '이 장부터 다음 주제 앞까지가 한 주제예요(파워포인트의 구역과 같아요). 발표 중 G 를 누르면 주제별로 모여 보이고, 주제 이름을 누르면 그 주제로 확대해 들어가요.' }),
    el('label', { class: 'cv-find-row' }, el('span', { text: '이름' }), input),
    el('div', { class: 'cv-find-actions' },
      now ? el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => { input.value = ''; save(); } }, '주제 없애기') : null,
      el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '닫기'),
      el('button', { class: 'btn btn-primary', type: 'button', onClick: save }, '저장'))));
  requestAnimationFrame(() => { input.focus(); input.select(); });
}
function setSlideHidden(O, hidden) {
  if (O.closed || videoBusy(O)) return;
  patchSlideKept(O, { hidden });
  renderStrip(O);
  toast(hidden ? '이 장은 발표할 때 건너뛰어요. 지우지 않았고, 편집·저장·PPTX 에는 그대로 있어요.' : '이 장을 다시 발표에 넣었어요.', 3500);
}
// ---------- 되돌리기(자료 전체) ----------
// 편집기는 한 장의 기록만 안다. 프로젝트가 '무슨 일을 어떤 차례로 했는지'를 적어 두고(O.undo), Ctrl+Z 마다 맨 뒤의 일부터 되돌린다:
//   { t: 'edit', id }               그 장에서 꾸민 일 한 번(그 장으로 가서 편집기의 기록으로 되돌린다)
//   { t: 'deck', before, after }    장 목록이 바뀐 일(더하기 · 복제 · 지우기 · 옮기기 · 숨김 · 주제). 앞뒤의 { slides, at } 를 통째로 적는다
//                                   그림의 모양을 바꾼 일이면 그 모양(shape: { ratio, size })과 처음 모습(reshaped: setRatio)도 함께 적는다
//   { t: 'flow', id, pages }        '모핑 · 카메라'를 고친 일. 장을 통째로 적지 않고 그것이 바꾼 칸만 적는다(slide-flow.js flowState)
//   { t: 'order', from, to }        전체 자료(여러 파트)의 쪽 차례를 바꾼 일
// doc 은 그 일을 한 파트(그림 기록)의 이름표다. 다른 파트의 일이면 그 파트로 먼저 간다.
// 장마다 편집기의 기록(stacks)을 맡아 두었다가 그 장을 다시 열 때 돌려준다. 다른 장까지 한꺼번에 바꾸는 일은 기록을 모두 비운다(dropUndo).
const UNDO_MAX = 300;
const undoOf = (O) => (O.undo ||= { past: [], future: [], stacks: new Map() });
const undoOn = (O) => !O.co;                    // 같이 고치는 중에는 예전처럼 장마다 따로(다른 사람의 변경이 끼어들면 차례가 어긋난다)
const slideKey = (O) => O.slides[O.at]?.id || '';
function dropUndo(O) { if (!O.undo) return; O.undo = null; O.editor?.markHistory?.(); }
function keepStack(O) { const id = slideKey(O); if (id && undoOn(O) && O.editor) undoOf(O).stacks.set(id, O.editor.history()); }
/** 지금 장(O.slides[O.at])을 편집기에 끼운다. 그 장에서 쌓아 둔 되돌리기 기록을 이어 준다. */
function showSlide(O) {
  // 편집기는 받은 객체를 그대로 고쳐 쓴다. 적어 둔 장 목록(되돌리기 기록)이 함께 바뀌지 않게 얕은 사본을 준다.
  const design = O.slides[O.at] = { ...O.slides[O.at] };
  O.editor.setDesign(design, { kept: true, history: (undoOn(O) && design.id && O.undo?.stacks.get(design.id)) || null });
}
function noteUndo(O, entry) {
  if (!undoOn(O)) return;
  const U = undoOf(O);
  U.past.push(entry);
  if (U.past.length > UNDO_MAX) U.past.shift();
  U.lost = U.future;
  U.future = [];
  O.editor?.markHistory?.();
}
function noteEdit(O) { noteUndo(O, { t: 'edit', doc: O.record.id, id: slideKey(O) }); }
// 끌다가 그만둔 일(두 손가락 확대)은 기록에서 뺀다.
function dropEdit(O) { const last = undoOn(O) && O.undo?.past.at(-1); if (last?.t === 'edit' && last.doc === O.record.id && last.id === slideKey(O)) { O.undo.past.pop(); O.undo.future = O.undo.lost || []; } }
function canStep(O, back) {
  if (!O.editor) return false;
  if (!undoOn(O)) return back ? O.editor.canUndoLocal() : O.editor.canRedoLocal();
  return !!(back ? O.undo?.past.length : O.undo?.future.length);
}
const deckState = (O) => ({ slides: O.slides.map((d, i) => (i === O.at ? O.editor.getDesign() : d)), at: O.at });
/** 장 자체의 표시(숨김 · 주제)를 바꾸고, 되돌릴 수 있게 적어 둔다. */
function patchSlideKept(O, patch) {
  const before = deckState(O);
  O.editor.patchSlide(patch);
  noteUndo(O, { t: 'deck', doc: O.record.id, before, after: deckState(O) });
}
/** 장을 부를 이름: 가장 위에 있는 글(쪽 번호와 모든 장의 짧은 글은 빼고). 도형 안의 글과 수만 적은 글('1')은 다른 글이 없을 때만 쓴다. 없으면 ''. */
function titleOf(page) {
  const late = (it) => shaped(it) || !/\p{L}/u.test(it.text);
  const top = (page?.items || []).filter((it) => it.t === 'text' && !isMark(it) && String(it.text || '').trim()).sort((a, b) => late(a) - late(b) || (Number(a.y) || 0) - (Number(b.y) || 0))[0];
  return top ? Array.from(String(top.text).replace(/\s+/g, ' ').trim()).slice(0, 60).join('') : '';
}
/** 링크로 고를 수 있는 장들(보이는 차례대로): { id, name, hidden, here }. 여러 파트로 된 자료이면 모든 파트의 장이다. */
const goPages = (O) => (O.materialLoadError ? [] : lessonPages(O)).map(({ record, page }, i) => ({ id: page.id, name: `${i + 1}. ${titleOf(page) || '글 없는 장'}`, hidden: !!page.hidden, here: record.id === O.record.id && page.id === O.slides[O.at]?.id }));
/** 다른 파트에 적힌 쪽 번호를 지금 차례로 맞춘 자료들(링크, 함께 보기, 온바탕 파일에 담을 때). 저장된 것은 그대로 둔다: 그 파트를 열 때 맞춰 저장한다. */
function countedRecords(O, records) {
  if (!O.materialDeck || O.materialLoadError || !records.some((r) => hasMarks(r.slides))) return records;
  return countedBy(materialPages(O).map((v) => v.page), records);
}
const countedBy = (all, records) => records.map((r) => { const slides = numberPages(r.slides, all); return slides === r.slides ? r : { ...r, slides }; });
/** 첫 화면의 카드에서 만드는 링크: 저장된 파트들의 쪽 번호를 그 자료의 쪽 차례로 맞춘다. */
async function countedParts(records) {
  if (records.length < 2 || !records.some((r) => hasMarks(r.slides))) return records;
  const file = fileDecks().find((d) => records.every((r) => d.documents.includes(r.id)));
  const order = file ? file.pageOrder : (await materialNavigation?.load?.({ designId: records[0].id }).catch(() => null))?.pageOrder;
  return countedBy(orderPages(records.flatMap((r) => r.slides), withNewPages(order, records.map((r) => r.slides))), records);
}
/** 쪽 번호를 셀 장들: 여러 파트로 된 자료이면 모든 파트의 장을 보이는 차례로(지금 파트는 slides 로 본다). */
function pagesAround(O, slides) {
  if (!O.materialDeck || O.materialLoadError || !hasMarks(slides)) return slides;
  const mine = new Map(slides.map((page) => [page.id, page])), known = new Set(), out = [];
  for (const { record, page } of materialPages(O)) {
    if (record.id !== O.record.id) { out.push(page); continue; }
    if (!mine.has(page.id)) continue;
    // 막 더한 장은 아직 쪽 차례에 없다: 이 파트의 앞 장 바로 뒤로 센다
    for (const s of slides) { if (known.has(s.id)) continue; known.add(s.id); out.push(s); if (s.id === page.id) break; }
  }
  for (const s of slides) if (!known.has(s.id)) out.push(s);
  return out;
}
/** 장의 차례나 숨김이 바뀐 뒤 쪽 번호를 다시 적는다(page-marks.js). 되돌리기 기록에는 남기지 않는다: 되돌리면 그때의 차례로 다시 센다. */
function keepNumbers(O) {
  if (O.viewing || !O.editor) return false;
  const list = currentSlides(O), next = hasMarks(list) ? numberPages(list, pagesAround(O, list)) : list;
  if (next === list) return false;
  const was = list[O.at], now = next[O.at];
  if (now !== was) O.editor.merge(now, { items: new Map(now.items.filter((it, i) => it !== was.items[i]).map((it) => [it.id, it])), added: new Set(), order: now.items.map((it) => it.id) });
  O.slides = O.slides.map((slide, i) => (i === O.at || next[i] === list[i] ? slide : next[i]));
  return true;
}
// 여러 파트로 된 자료에서 전체 차례를 알게 됐거나 차례가 바뀌었을 때: 지금 파트의 번호가 달라졌으면 저장까지 한다
const countPages = (O) => { if (keepNumbers(O)) touched(O); };
function applyDeck(O, state) {
  keepStack(O);
  if(state.name!==undefined){O.record.name=state.name;O.nameInput.value=state.name;}
  if (state.shape) { takeShape(O, state.shape); O.reshaped = state.reshaped; }
  O.slides = state.slides.slice();
  O.at = Math.max(0, Math.min(state.at, O.slides.length - 1));
  O.slides = numberPages(O.slides, pagesAround(O, O.slides));
  showSlide(O);
  renderStrip(O);
  touched(O);
}
/** 한 걸음 되돌린다(back) · 다시 한다. 맨 뒤의 일이 다른 장 · 다른 파트의 것이면 그리로 먼저 간다. */
async function stepUndo(O, back) {
  if (!O || O.aiWorking || O.closed || S.open !== O || O.leaving || O.inlineImport || app.inert || O.undoBusy || videoBusy(O)) return;
  if (!undoOn(O)) { if (back) O.editor.undoLocal(); else O.editor.redoLocal(); return; }
  const U = undoOf(O), from = back ? U.past : U.future, to = back ? U.future : U.past;
  O.undoBusy = true;
  try {
    while (from.length) {
      const e = from[from.length - 1];
      if (e.doc !== O.record.id) {
        // 다른 파트에서 한 일: 그 파트의 그 장(없으면 그 파트의 아무 장)으로 먼저 간다. 가지 못하면(저장 실패 등) 그대로 둔다.
        const pages = O.materialDeck ? materialPages(O).filter((v) => v.record.id === e.doc) : [];
        const page = pages.find((v) => v.page.id === e.id) || pages[0];
        if (!page) { from.pop(); continue; }
        await navigateMaterialPage(O, page);
        if (O.closed || S.open !== O || O.record.id !== e.doc || O.undo !== U) return;
      }
      from.pop();
      if (e.t === 'edit') {
        const i = O.slides.findIndex((d) => d.id === e.id);
        if (i < 0) continue;                    // 그 장이 없다(기록보다 오래된 일): 건너뛴다
        if (i !== O.at) goSlide(O, i);
        if (O.at !== i || !(back ? O.editor.undoLocal() : O.editor.redoLocal())) continue;
      } else if (e.t === 'deck') applyDeck(O, back ? e.before : e.after);
      else if (e.t === 'flow') applyDeck(O, { at: O.at, slides: deckState(O).slides.map((page) => { const row = e.pages.get(page.id); return row ? withFlow(page, back ? row.before : row.after) : page; }) });
      else if (e.t === 'assist') {
        // 도우미가 여러 파트의 장을 함께 바꾼 일: 다른 파트의 저장본부터 되돌리고(못 하면 그대로 두고 알린다), 지금 파트를 되돌린다
        if (e.parts.length) {
          try { await writeAssistParts(O, e.parts, back ? 'before' : 'after'); }
          catch (error) { from.push(e); toast(message(error, '다른 파트를 되돌리지 못했어요.'), 5000); break; }
          if (O.closed || S.open !== O || O.undo !== U) return;
        }
        applyDeck(O, back ? e.before : e.after);
      }
      else if (e.t === 'order') { if (!await reorderStrip(O, back ? e.to : e.from, back ? e.from : e.to, { replay: true })) continue; }
      else continue;
      e.undone = back;                          // 되돌린 채인지: 저장하지 못한 AI 결과를 마칠지 볼 때 쓴다(ai-helper.js saved)
      if (O.undo === U) to.push(e);
      break;
    }
  } finally { O.undoBusy = false; if (!O.closed) O.editor.markHistory(); }
}
/** 장 목록에서 고른 장을 Delete 글쇠로 지운다(지우기 단추와 같은 일. 한 번에 지우고, Ctrl+Z 로 되돌린다). */
function removeSlideByKey(O) {
  const del = O.strip?.querySelectorAll('.cv-slide-tool')[3];
  if (!del || del.disabled || O.closed || videoBusy(O)) return false;
  changeSlides(O, removeSlide);
  toast('장을 지웠어요. Ctrl+Z 로 되돌릴 수 있어요.', 3500);
  return true;
}
// 꾸미는 화면의 글쇠: 그림판 밖(도구 막대 · 옆 칸 · 장 목록 · 페이지 바탕)에 초점이 있어도 Delete 와 Ctrl+Z · Ctrl+Y 를 듣는다.
// 그림판과 옆 칸은 제 글쇠를 먼저 듣는다(defaultPrevented). 글을 쓰는 칸 · 창(모달) · 발표 화면 · 가져오기 화면은 건드리지 않는다.
function onEditorKeys(e) {
  const O = S.open;
  if (!O || O.aiWorking || O.closed || O.inlineImport || e.defaultPrevented || e.isComposing || !O.editor || !O.shell?.isConnected || app.inert) return;
  if (document.querySelector('.modal-backdrop, .cv-show') || document.body.classList.contains('modal-open')) return;
  const t = e.target instanceof Element ? e.target : null;
  if (!t || O.editor.stage.contains(t)) return;
  if (t !== document.body && t !== document.documentElement && !O.shell.contains(t) && !O.strip?.contains(t)) return;
  if (t.isContentEditable || t.closest('textarea, select, iframe, [contenteditable]:not([contenteditable="false"]), .cv-activity-config') || (t.tagName === 'INPUT' && t.type !== 'range')) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey && e.code === 'KeyZ') { e.preventDefault(); stepUndo(O, !e.shiftKey); return; }
  if (mod && !e.altKey && !e.shiftKey && e.code === 'KeyY') { e.preventDefault(); stepUndo(O, false); return; }
  if (mod || e.altKey || e.shiftKey || (e.key !== 'Delete' && e.key !== 'Backspace')) return;
  // 고른 요소가 있으면 그것을, 없고 방금 장 목록의 장을 눌렀으면(Delete 만) 그 장을 지운다.
  if (O.editor.removeSelected()) e.preventDefault();
  else if (e.key === 'Delete' && O.stripPicked && removeSlideByKey(O)) e.preventDefault();
}
// 마지막으로 누른 곳이 장 목록의 장인지 적어 둔다(장을 누르면 목록을 다시 그려 초점이 사라지므로 초점으로는 알 수 없다).
function onEditorPress(e) {
  const O = S.open, t = e.target instanceof Element ? e.target : null;
  notePress(true);
  if (O) O.stripPicked = !!(t && O.strip?.contains(t) && t.closest('.cv-slide:not(.add)'));
}
function goSlide(O, i) {
  if (O.aiWorking || O.closed || i === O.at || !O.slides[i] || videoBusy(O)) return;
  keepStack(O);
  const from = O.at;
  O.slides[O.at] = O.editor.getDesign();
  O.at = i;
  showSlide(O);
  if (!selectStripSlide(O, from)) renderStrip(O);
  // Selection is immediate; entrance motion belongs to presentation, not editing.
}
/** 슬라이드 목록을 바꾼다(더하기·복제·지우기·옮기기). change(slides, at) 는 [새 목록, 이어서 꾸밀 번호] 를 돌려준다. */
function changeSlides(O, change) {
  if (O.aiWorking || O.closed || videoBusy(O)) return;
  keepStack(O);
  O.slides[O.at] = O.editor.getDesign();
  const before = O.slides;
  const was = O.at;
  let [next, at] = change(O.slides, O.at);
  if (at < 0) { toast(`슬라이드는 ${MAX_SLIDES}장까지 만들 수 있어요.`, 3500); return; }
  if (next === O.slides) return;
  next = numberPages(carryMarks(next, before, aspectOf(O.record)), pagesAround(O, next));
  // 장을 더하고 · 복제하고 · 지우고 · 옮긴 것도 Ctrl+Z 로 되돌린다(앞뒤의 장 목록을 적어 둔다)
  noteUndo(O, { t: 'deck', doc: O.record.id, before: { slides: before.slice(), at: was }, after: { slides: next.slice(), at } });
  O.slides = next;
  O.at = at;
  showSlide(O);
  renderStrip(O);
  // 보이는 장이 바뀌었으면(더하기·복제·지우기) 그림이 들어오는 것처럼 보여 준다. 같은 장의 순서만 옮겼으면 그림은 그대로 둔다.
  if (next[at] !== before[was]) slideIn(stageCard(O), Math.sign(at - was));
  if (next.length > before.length) ease(O.strip.querySelector('.cv-slide.on'), [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], 240);
  touched(O);
}

/** 움직임 칸의 "모든 장에 똑같이": 지금 장의 조합 효과와 전환 효과를 다른 장들에도 적는다(요소 하나하나의 효과는 그대로 둔다).
 * 여러 파트로 된 PPT 전체 자료이면 다른 파트의 장들에도 적고, 그 파트들을 이 기기(와 계정)에 저장한다. */
async function offerSlideFlow(O){
  if(O.closed||videoBusy(O)||O.motionAll)return;
  try{
    if(O.co)throw Error('함께 고치기를 마친 뒤 모션을 편집해 주세요.');
    if(O.materialLoadingPromise)await O.materialLoadingPromise;
    await persistEditorAction(O);
    const entries=lessonPages(O),snapshot=structuredClone(entries.map(v=>v.page));
    if(entries.length<2)throw Error('장을 복제하거나 새 장을 더하면 두 장 사이의 모핑을 편집할 수 있어요.');
    openSlideFlowPanel({slides:snapshot,at:entries.findIndex(v=>v.record.id===O.record.id&&v.index===O.at),aspect:aspectOf(O.record),
      scope:O.materialDeck?'PPT 전체 자료':'현재 자료',onApply:async next=>{
        if(O.closed||S.open!==O||O.co)throw Error('편집 화면을 다시 확인해 주세요.');
        const changes=new Map();
        next.forEach((page,i)=>{if(JSON.stringify(page)!==JSON.stringify(snapshot[i])){const row=entries[i];if(!changes.has(row.record.id))changes.set(row.record.id,[]);changes.get(row.record.id).push({page,before:snapshot[i]});}});
        const plan=async(id,rows)=>{
          const record=await getDesign(id);if(!record)throw Error('자료가 다른 창에서 바뀌었어요. 닫고 다시 열어주세요.');
          for(const {before}of rows){const current=record.slides.find(p=>p.id===before.id);if(!current||JSON.stringify(cleanDesign(withoutCount(current)))!==JSON.stringify(cleanDesign(withoutCount(before))))throw Error('다른 창에서 고친 장이 있어요. 덮어쓰지 않았습니다. 닫고 다시 열어주세요.');}
          const byId=new Map(rows.map(v=>[v.page.id,v.page]));return {expected:record,record:{...record,slides:record.slides.map(page=>byId.get(page.id)||page),synced:false}};
        };
        // 다른 파트부터 본다: 거기서 막히면 지금 파트에도 아무것도 적지 않는다
        const own=changes.get(O.record.id),plans=[];
        for(const [id,rows]of changes)if(id!==O.record.id)plans.push(await plan(id,rows));
        if(own){
          let job=null,stuck=null;try{job=await plan(O.record.id,own);}catch(error){stuck=error;}
          // 넣지 않은 AI 결과를 쥐고 있어 다른 곳에서 고친 것을 받지 못한 채이다. 그것을 받으면 부딪치거나 그 결과를 넣을 수 없게 되면, 사본으로 남기고 이 창의 것에 적는다.
          if(O.behind&&holdsResult(O)&&(!job||!storedFits(O,job.expected))){await keepHeldPages(O,O.persistedRecord);job=await plan(O.record.id,own);}
          else if(stuck)throw stuck;
          plans.push(job);
        }
        let saved;
        try{saved=await replaceDesignsIfUnchanged(plans);}catch(error){throw Error(error.message==='DRAFT_CHANGED'?'다른 창에서 자료가 바뀌었어요. 어느 파트도 덮어쓰지 않았습니다. 닫고 다시 열어주세요.':'저장하지 못했어요. 기존 파트는 그대로입니다. 저장 공간을 확인해 주세요.');}
        for(const kept of saved){
          upsert(kept);
          if(O.materialDeck)O.materialDeck.documents=O.materialDeck.documents.map(row=>row.id===kept.id?kept:row);
          if(kept.id===O.record.id){
            // 보던 장을 이름표로 다시 찾는다: 다른 창이 앞 장을 지웠으면 차례 번호가 달라진다(없는 장을 열면 거기에 쓴 글이 저장되지 않는다)
            const page=slideKey(O),found=kept.slides.findIndex(p=>p.id===page),at=found>=0?found:Math.min(O.at,kept.slides.length-1),was=new Map(own.map(row=>[row.before.id,row.before])),before=deckState(O);
            // 다른 파트나 다른 창의 것이 섞였으면 전처럼 앞의 기록을 비운다
            const only=changes.size===1&&samePages(before.slides,kept.slides.map(p=>was.get(p.id)||p));
            O.persistedRecord=structuredClone(kept);O.record={...kept};delete O.record.slides;
            if(only){keepStack(O);O.slides=kept.slides;O.at=at;showSlide(O);}
            else{O.slides=kept.slides;O.at=at;O.editor.setDesign(O.slides[at]);O.editor.forget();}
            // 받아 둔 발표는 모핑을 되돌려야 넣을 수 있다. 다른 파트까지 바꿨으면 지금 파트만 되돌릴 수는 없어 적지 않는다.
            if(changes.size===1)noteUndo(O,{t:'flow',doc:kept.id,id:own[0].page.id,pages:new Map(own.map(row=>[row.page.id,{before:flowState(row.before),after:flowState(row.page)}]))});
            O.dirty=false;O.saved=true;
          }
          if(accountFor(kept))pusher.queue(kept);
          shareSaved(kept);
        }
        // 다른 파트의 장을 바꿨으면 그 파트의 앞 기록은 이제 맞지 않는다: 되돌리면 방금 저장한 모핑까지 지워진다
        if(O.undo)for(const side of ['past','future'])O.undo[side]=O.undo[side].filter(e=>e.doc===O.record.id||!changes.has(e.doc));
        O.editor.markHistory();
        renderStrip(O);setStatus(O,'모션과 카메라 구도를 이 기기에 저장했어요','ok');toast('모핑과 카메라를 저장했어요. 발표에서 이어지는 흐름을 확인하세요.');
      }});
  }catch(error){toast(error.message||'모션 편집을 열지 못했어요.',5000);}
}

function offerMotionSets(O) {
  if (O.closed || O.motionAll || videoBusy(O)) return;
  openMotionSetPanel({
    aspect: aspectOf(O.record),
    scopeLabel: `${O.materialDeck?.documents.length > 1 ? '현재 편집 중인 파트' : '현재 자료'} ${O.slides.length}장`,
    onApply: async (id, options) => {
      if (O.closed || S.open !== O || O.motionAll || videoBusy(O)) throw Error('편집 화면을 확인한 뒤 다시 열어 주세요.');
      if (O.co) throw Error('함께 고치기를 마친 뒤 움직임 묶음을 적용해 주세요.');
      await persistEditorAction(O);
      const before = currentSlides(O);
      O.slides = applyMotionSet(before, id, options);
      O.editor.setDesign(O.slides[O.at]);
      O.editor.forget();
      touched(O); renderStrip(O);
      if (!await save(O) || O.localOk === false) throw Error('움직임은 화면에 적용했지만 저장하지 못했어요. 저장 공간을 확인해 주세요.');
      toast('글과 배치는 그대로 두고 움직임 묶음을 저장했어요. 발표에서 확인해 보세요.');
    },
    onCreate: async (id, options) => {
      if (O.closed || S.open !== O || videoBusy(O)) throw Error('편집 화면에서 다시 열어 주세요.');
      S.list ??= await listCards();
      if (homeEntries(S.list || [], homeGroups(S.list || [])).length >= MAX_DESIGNS) throw Error('새 그림을 둘 공간이 없어요. 내 그림 목록을 확인해 주세요.');
      // The old PPT keeps every page/asset. The editable motion story starts as
      // a separate document after the existing draft is safely saved.
      const slides = createMotionSequence(id, { ...options, aspect: 16 / 9 });
      const record = newRecord('16:9', nextNumber(S.list || []));
      record.name = MOTION_SETS.find(set => set.id === id).name;
      record.slides = slides;
      await persistEditorAction(O);
      // A ready-made story has no edit event to start autosave. Persist before
      // closing the old editor, so quota errors cannot strand either document.
      const saved = await putDesign(record);
      upsert(saved);
      if (accountFor(saved)) pusher.queue(saved);
      if (!await leaveEditor(O, { requireSaved: true, tidy: false })) throw Error('예제는 내 그림에 저장했어요. 현재 자료의 저장 상태를 확인한 뒤 열어 주세요.');
      openDesign(saved, false);
    },
  });
}

async function applyMotionAll(O, motion) {
  if (O.closed || O.motionAll) return;
  const parts = O.materialDeck ? O.materialDeck.documents.filter((row) => row.id !== O.record.id) : [];
  const others = O.slides.length - 1 + parts.reduce((n, row) => n + row.slides.length, 0);
  if (others < 1) { toast('아직 한 장뿐이에요. 새 장을 더하면 이 장의 움직임을 이어받아요.', 3500); return; }
  const same = slideMotion(motion);
  O.slides = O.slides.map((d, i) => (i === O.at ? d : withSlideMotion(d, same)));
  // 다른 장까지 바꿨으므로 실행 취소로는 지금 장만 되돌아가 어긋난다. 되돌리기 기록을 비운다(모양을 바꿀 때와 같다).
  O.editor.forget();
  touched(O);
  const nameOf = (list, id) => list.find((k) => k.id === id)?.name || '없음';
  let missed = 0;
  if (parts.length) {
    O.motionAll = true;
    try {
      for (const row of parts) {
        try {
          // 이 기기에 있는 그 파트의 가장 새 초안에 적는다(다른 창에서 고친 것도 잃지 않게).
          const fresh = migrateRecord((await getDesign(row.id)) || row);
          const saved = await putAfter({ ...fresh, revision: (fresh.revision || 0) + 1, slides: fresh.slides.map((d) => withSlideMotion(d, same)), updatedAt: Date.now(), synced: false }, fresh);
          // 전체 자료가 들고 있는 그 파트도 저장한 것으로 바꾼다(다른 파트에 활동을 넣을 때 맞춰 보는 기준).
          if (!O.closed && O.materialDeck) O.materialDeck.documents = O.materialDeck.documents.map((r) => (r.id === saved.id ? saved : r));
          upsert(saved);
          if (accountFor(saved)) pusher.queue(saved);
          shareSaved(saved);
        } catch (error) { console.warn(error); missed += row.slides.length; }
      }
    } finally { O.motionAll = false; }
  }
  if (!O.closed) renderStrip(O);
  toast(missed ? `다른 ${others - missed}장은 맞췄지만 ${missed}장은 저장하지 못했어요. 다시 눌러 주세요.` : `다른 ${others}장도 맞췄어요${parts.length ? `(다른 파트 ${parts.length}개 포함)` : ''}. 조합 효과: ${nameOf(COMBOS, same.pa)} · 전환 효과: ${nameOf(TRANSITIONS, same.tr)}`, 4500);
}

// Activities are local, typed page data. Both hosts use the same runtime and
// pin a new material revision before acknowledging a result. No app URL opens.
function updateActivityTools(O){
  const edit=O.strip.querySelector('[data-edit-activity]'),activity=O.editor.getDesign().activity;if(edit)edit.hidden=!activity||activity.kind!=='quiz'&&(!activityAuthoring||activity.kind==='gai-app'&&!appMaker||activity.kind==='wall'&&!wallAction);
}
function lessonPages(O){
  if(O.materialLoadError)throw Error('PPT 전체 자료를 읽지 못했어요. 내 자료에서 다시 열어주세요.');
  return O.materialDeck?materialPages(O):currentSlides(O).map((page,index)=>({record:{...O.record,slides:currentSlides(O)},page,index}));
}
const lessonTarget=O=>({kind:O.materialDeck?'material':'document',id:O.materialDeck?.materialRef?.id||O.record.id});
async function importLessonResults(O){
 if(O.closed||O.inlineImport||O.activityBusy||videoBusy(O)||looseBlock(O))return;
 try{
  if(O.materialLoadingPromise)await O.materialLoadingPromise;await persistEditorAction(O);
  const snapshot=()=>({target:lessonTarget(O),records:O.materialDeck?O.materialDeck.documents.map(row=>row.id===O.record.id?structuredClone(O.persistedRecord):structuredClone(row)):[structuredClone(O.persistedRecord)],pageOrder:lessonPages(O).map(v=>v.page.id)});
  openLessonResults({snapshot,onSave:async plan=>{
   if(O.closed||O.activityBusy)throw Error('현재 작업을 마친 뒤 다시 시도해주세요.');
   O.activityBusy=true;app.inert=true;
   try{
    if(!plan.added.length)return;
    const first=plan.added[0];
    if(O.materialDeck){
     if(!materialNavigation.saveResults)throw Error('결과 저장 연결을 확인해주세요.');
     // 지금 파트를 먼저 적기 전에 다른 파트가 그대로인지 본다(다르면 saveResults 가 거절하므로 적지 않는다)
     const others=await Promise.all(plan.expectedDocuments.map(async row=>row.id===O.record.id||sameStamp(await getDesign(row.id),row)));
     const expectedDocuments=others.every(Boolean)?await Promise.all(plan.expectedDocuments.map(row=>keepHeldPages(O,row))):plan.expectedDocuments;
     const deck=await materialNavigation.saveResults({designId:O.record.id,materialRef:O.materialDeck.materialRef,documents:plan.documents,pageOrder:plan.pageOrder,expectedDocuments});
     O.materialDeck={...deck,documents:deck.documents.map(migrateRecord)};selectActivityRecord(O,O.materialDeck.documents.find(d=>d.id===first.documentId),first.pageId);
     if(deck.recoveryRequired){O.recoveryRequired=true;O.localOk=false;O.dirty=false;clearTimeout(O.timer);O.shell.inert=true;}
     for(const warning of deck.warnings||[])toast(warning,6500);
    }else await commitActivityDocument(O,plan.documents[0],plan.pageOrder,first.pageId,plan.expectedDocuments[0]);
    if(O.recoveryRequired)await closeDesign(O);else setStatus(O,'HTML 결과를 새 저장본에 저장했어요');
   }finally{O.activityBusy=false;app.inert=false;}
  }});
 }catch(error){toast(error.message||'자료를 저장한 뒤 다시 시도해주세요.');}
}
function selectActivityRecord(O,record,pageId){
  const ready=migrateRecord(record);O.persistedRecord=structuredClone(ready);O.record={...ready};delete O.record.slides;
  O.slides=ready.slides;O.at=Math.max(0,ready.slides.findIndex(p=>p.id===pageId));
  clearTimeout(O.timer);clearTimeout(O.thumbTimer);O.dirty=false;O.saved=true;O.localOk=true;
  O.nameInput.value=ready.name;setupApp(ready);markRatio(O,O.shapes);
  O.editor.setUploads(libraryOf(ready.uploads,ready.slides));O.editor.setDesign(O.slides[O.at]);
  upsert(ready);setStatus(O,'활동과 결과를 이 기기에 저장했어요');countPages(O);renderStrip(O);
}
/** 지금 파트를 저장소의 것(stored)으로 바꿔도 받아 둔 AI 결과를 그대로 넣을 수 있는가. */
function storedFits(O,stored){
  if(stored.ratio!==O.record.ratio)return false;      // 발표는 부탁할 때와 비율이 같아야 넣을 수 있다
  const rows=assistPages(O);if(!rows)return O.assist.fits(stored.slides);
  // 여러 파트이면 이 파트에서 장을 더하거나 뺐을 때 뒤 파트의 차례까지 밀린다: 넣을 수 없는 것으로 본다
  const ids=list=>list.map(page=>page.id).join();
  return ids(stored.slides)===ids(currentSlides(O))&&O.assist.fits(rows.map(row=>row.record.id===O.record.id?stored.slides[row.index]:row.page));
}
/**
 * 넣지 않은 AI 결과를 쥐고 있어 다른 곳에서 고친 것을 받지 못한 채이면, 그 결과를 넣을 때처럼 지금 장들을 먼저 적는다(다른 곳의 것은 사본으로 남는다).
 * 그러지 않으면 앱이나 활동을 몇 번 다시 해도 넣지 못한다. 넣을 때 맞춰 볼 판을 돌려준다.
 * 여러 파트의 전체 자료가 다른 창에서 새로 저장됐으면 어차피 넣을 수 없다: 다른 창의 것을 덮지 않고 알린다.
 */
async function keepHeldPages(O,expected){
  if(!O.behind||expected?.id!==O.record.id||!holdsResult(O))return expected;
  if(O.materialDeck){
    const now=(await materialNavigation.load({designId:O.record.id}))?.materialRef,open=O.materialDeck.materialRef;
    if(now?.id!==open?.id||now?.revision!==open?.revision)throw Error('다른 창에서 이 전체 자료를 새로 저장했어요. 내 자료에서 이 자료를 다시 연 다음 넣어 주세요.');
  }
  O.dirty=true;const ok=await save(O);if(O.putting)await O.putting;
  if(!ok||O.localOk===false)throw Error('지금 장들을 저장하지 못해 넣지 않았어요. 저장 상태를 확인해 주세요.');
  return O.persistedRecord;
}
async function commitActivityDocument(O,document,pageOrder,selectedPageId,expectedDocument,again='적은 것을 복사해 두고, 이 창을 닫았다가 다시 해 주세요.'){
  if(O.recoveryRequired)throw Error('전체 자료에는 저장했어요. 발표를 끝내고 내 자료에서 다시 열어주세요.');
  if(O.materialDeck?.loose)throw Error(materialNavigation?LOOSE_NOTE:LOOSE_PUBLIC);
  const kept=await keepHeldPages(O,expectedDocument);
  // 먼저 적느라 차례 번호가 올라갔다: 전체 자료의 저장(saveActivity)은 넣을 것의 번호도 지금 초안과 같은지 볼 수 있다
  if(kept!==expectedDocument){document={...document,revision:kept.revision};expectedDocument=kept;}
  if(O.materialDeck){
    if(!materialNavigation?.saveActivity)throw Error('이 자료의 활동 저장 기능을 연결하지 못했어요.');
    const deck=await materialNavigation.saveActivity({designId:document.id,materialRef:O.materialDeck.materialRef,document,pageOrder,expectedDocument});
    O.materialDeck={...deck,documents:deck.documents.map(migrateRecord)};
    const ready=O.materialDeck.documents.find(row=>row.id===document.id);
    selectActivityRecord(O,ready,selectedPageId);
    if(deck.recoveryRequired){O.recoveryRequired=true;O.localOk=false;O.shell.inert=true;clearTimeout(O.timer);clearTimeout(O.thumbTimer);O.dirty=false;toast('전체 자료에는 저장했어요. 다른 창의 초안을 보존하기 위해 편집을 마쳐요. 내 자료에서 고정 저장본을 확인해주세요.',8000);}
    for(const warning of deck.warnings||[])toast(warning,6500);
  }else{
    const ready=await replaceDesignIfUnchanged(document,expectedDocument).catch(async error=>{if(error?.message!=='DRAFT_CHANGED')throw error;throw Error('다른 창이나 다른 기기에서 이 자료를 고쳤어요. '+(typeof again==='function'?await again():again));});
    selectActivityRecord(O,ready,selectedPageId);if(accountFor(ready))pusher.queue(ready);
  }
}
async function configureActivity(O,editing=false,photoStart=null){
  if(editing&&O.editor.getDesign().activity?.kind==='quiz')return configureQuiz(O,true);
  if(editing&&O.editor.getDesign().activity?.kind==='wall')return configureWall(O,true);
  if(!activityAuthoring&&!photoStart)return;
  if(editing&&O.editor.getDesign().activity?.kind==='gai-app')return configureGaiActivity(O,true);
  if(O.closed||O.leaving||O.inlineImport||O.activityBusy||videoBusy(O))return;
  if(O.materialLoadingPromise)await O.materialLoadingPromise;
  if(O.closed||S.open!==O||O.recoveryRequired)return;
  if(O.materialLoadError){toast('PPT 전체 자료를 읽지 못했어요. 내 자료에서 다시 열어주세요.');return;}
  clearTimeout(O.thumbTimer);
  O.activityConfig?.remove();
  const selected=O.editor.getDesign(),activity=editing?selected.activity:undefined;
  if(editing&&!activity)return;
  const host=el('section',{class:'cv-activity-config','aria-label':'픽셀아트 활동 만들기'});
  const cancel=()=>{host.remove();if(O.activityConfig===host)O.activityConfig=null;};
  const onApply=async (value,photoCover)=>{
    if(O.closed||O.activityBusy)throw Error('현재 작업을 마친 뒤 다시 시도해주세요.');
    O.activityBusy=true;app.inert=true;
    try{
      await persistEditorAction(O);
      const entries=lessonPages(O),at=entries.findIndex(v=>v.page.id===selected.id);
      if(at<0)throw Error('선택한 쪽이 바뀌었어요. 다시 선택해주세요.');
      let record={...O.record,slides:currentSlides(O)};
      if(!editing){
        // Keep each existing part bounded and reserve room for its first result.
        const candidates=O.materialDeck?[record,...O.materialDeck.documents.filter(row=>row.id!==record.id)]:[record];
        const extra=value.photoStudy?value.photoStudy.image.length+(photoCover?.length||0):0;
        record=candidates.find(row=>row.slides.length<=MAX_SLIDES-2&&
          (!O.materialDeck||(recordWeight(row)+extra<500000&&partFits(row,extra))));
        if(!record)throw Error('활동과 결과를 넣을 공간이 부족해요. 새 그림에 활동을 만들어주세요. 기존 자료는 그대로예요.');
      }
      const cover=photoCover?{bg:'#10202a',items:[{id:newId('e'),t:'image',layout:'slide',x:50,y:50,w:100,h:100,url:photoCover,alt:'사진 속으로 들어가기',lock:true}]}:
        editing&&value.photoStudy?{bg:selected.bg,items:selected.items}:pixelArtCover(value,aspectOf(record),pixelArtImage(value));
      const page={...cover,id:editing?selected.id:newId('p'),
        source:editing?selected.source:{kind:'local'},origin:editing?selected.origin:{documentId:O.record.id,pageId:selected.id,revision:O.record.revision},activity:value};
      const slides=[...record.slides],ids=entries.map(v=>v.page.id);
      if(editing)slides[slides.findIndex(p=>p.id===selected.id)]=page;
      else{const local=slides.findIndex(p=>p.id===selected.id);slides.splice(local<0?slides.length:local+1,0,page);ids.splice(at+1,0,page.id);}
      await commitActivityDocument(O,{...record,slides},ids,page.id,record.id===O.record.id?O.persistedRecord:record);cancel();
      if(O.recoveryRequired)await closeDesign(O);
    }finally{O.activityBusy=false;app.inert=false;}
  };
  O.workspace.showCanvas();O.activityConfig=host;O.shell.querySelector('.cv-canvas').append(host);
  if(photoStart){
    host.setAttribute('aria-label','사진 속으로 들어가기');
    host.append(el('p',{role:'status',text:'이 장의 사진을 준비하고 있어요.'}),el('button',{type:'button',text:'취소',onClick:cancel}));
    try{
      const aspect=aspectOf(O.record);
      const {canvas}=await designToCanvas(selected,{width:Math.round(960*Math.min(1,aspect)),aspect});
      const bitmap=await studyBitmap(canvas);
      if(!host.isConnected||O.closed||O.activityConfig!==host)return;
      host.replaceChildren(photoStudySetup(bitmap,{start:photoStart,onCancel:cancel,onApply}));
    }catch(error){cancel();toast(error.message||'사진을 준비하지 못했어요.');return;}
  }else host.append(createPixelArtSetup({activity,onCancel:cancel,onApply}));
  host.querySelector(photoStart?'.ps-picker':'input')?.focus({preventScroll:true});
}

// 퀴즈 장 넣기 · 고치기(모든 곳). 새로 넣을 때는 지금 장 다음에 하나 또는 여러 장(AI-G 가 만든 문제)을 넣는다.
async function configureQuiz(O,editing=false){
  if(O.closed||O.leaving||O.inlineImport||O.activityBusy||videoBusy(O))return;
  if(O.materialLoadingPromise)await O.materialLoadingPromise;
  if(O.closed||S.open!==O||O.recoveryRequired)return;
  if(O.materialLoadError){toast('PPT 전체 자료를 읽지 못했어요. 내 자료에서 다시 열어주세요.');return;}
  clearTimeout(O.thumbTimer);
  O.activityConfig?.remove();
  const selected=O.editor.getDesign(),activity=editing?selected.activity:undefined;
  if(editing&&activity?.kind!=='quiz')return;
  const host=el('section',{class:'cv-activity-config','aria-label':editing?'퀴즈 고치기':'퀴즈 넣기'});
  const cancel=()=>{host.remove();if(O.activityConfig===host)O.activityConfig=null;};
  const reference=()=>drawingText(O.slides,{title:O.record.name,at:O.at});
  // AI-G 에게 부탁하기: 연결 창은 누른 그 순간에 열어야 막히지 않는다(generate 의 첫 줄이 connect 를 부른다).
  const ai=appMaker&&!editing?{title:O.record.name||'',hasText:!!reference(),generate:async({topic,count,seconds,share,signal,onStatus})=>{
    const task=appMaker.connect();
    await task;
    if(signal?.aborted)throw new DOMException('','AbortError');
    onStatus?.('AI-G가 문제를 만들고 있어요… 30초쯤 걸릴 수 있어요.');
    const context=share?reference():'';
    const prompt=(topic||'').trim().length>=3?topic.trim():`${O.record.name||'지금 그림'} 내용 확인 퀴즈`;
    const answer=await appMaker.generate({kind:'quiz',prompt,count,...(context?{context}:{})},{signal});
    if(answer?.kind!=='quiz'||typeof answer.quiz!=='string')throw Error('문제 모양의 답을 받지 못했어요. 다시 부탁해 주세요.');
    return quizzesFromAnswer(answer.quiz,{seconds});
  }}:null;
  host.append(createQuizSetup({activity,ai,onCancel:cancel,onApply:async list=>{
    if(O.closed||O.activityBusy)throw Error('현재 작업을 마친 뒤 다시 시도해주세요.');
    O.activityBusy=true;app.inert=true;
    try{
      await persistEditorAction(O);
      const entries=lessonPages(O),at=entries.findIndex(v=>v.page.id===selected.id);
      if(at<0)throw Error('선택한 쪽이 바뀌었어요. 다시 선택해주세요.');
      let record={...O.record,slides:currentSlides(O)};
      if(!editing){
        // 퀴즈 장들과 결과 장 하나가 들어갈 자리가 있는 파트에 넣는다
        const candidates=O.materialDeck?[record,...O.materialDeck.documents.filter(row=>row.id!==record.id)]:[record];
        record=candidates.find(row=>row.slides.length<=MAX_SLIDES-list.length-1&&(!O.materialDeck||(recordWeight(row)<500000&&partFits(row))));
        if(!record)throw Error(`퀴즈 ${list.length}장을 넣을 자리가 없어요. 한 그림은 ${MAX_SLIDES}장까지예요. 문제 수를 줄이거나 새 그림에 넣어 주세요.`);
      }
      const make=(quiz,id)=>({...quizCover(quiz,aspectOf(record)),id,source:editing?selected.source:{kind:'local'},
        origin:editing?selected.origin:{documentId:O.record.id,pageId:selected.id,revision:O.record.revision},activity:quiz});
      const slides=[...record.slides],ids=entries.map(v=>v.page.id);
      let first;
      if(editing){const page=make(list[0],selected.id);first=page.id;slides[slides.findIndex(p=>p.id===selected.id)]=page;}
      else{
        const pages=list.map(q=>make(q,newId('p')));first=pages[0].id;
        const local=slides.findIndex(p=>p.id===selected.id);slides.splice(local<0?slides.length:local+1,0,...pages);ids.splice(at+1,0,...pages.map(p=>p.id));
      }
      await commitActivityDocument(O,{...record,slides},ids,first,record.id===O.record.id?O.persistedRecord:record);cancel();
      if(!editing&&list.length>1)toast(`퀴즈 ${list.length}장을 넣었어요.`);
      if(O.recoveryRequired)await closeDesign(O);
    }finally{O.activityBusy=false;app.inert=false;}
  }}));
  O.workspace.showCanvas();O.activityConfig=host;O.shell.querySelector('.cv-canvas').append(host);
  host.querySelector('textarea,input')?.focus({preventScroll:true});
}

// 한바탕 장: 호스트(wallAction)가 새로 만들거나 고른 한바탕을 지금 장 다음에 넣는다(바꿀 때는 그 장의 한바탕만 바꾼다).
// 장에는 한바탕 id · 제목 · 코드만 들어가고, 표지는 참여 주소와 코드를 크게 보여 준다(src/wall.js).
async function configureWall(O,editing=false){
  if(!activityAuthoring||!wallAction||O.closed||O.leaving||O.inlineImport||O.activityBusy||videoBusy(O))return;
  if(O.materialLoadingPromise)await O.materialLoadingPromise;
  if(O.closed||S.open!==O||O.recoveryRequired)return;
  if(O.materialLoadError){toast('PPT 전체 자료를 읽지 못했어요. 내 자료에서 다시 열어주세요.');return;}
  clearTimeout(O.thumbTimer);
  O.activityConfig?.remove();
  const selected=O.editor.getDesign(),activity=editing?selected.activity:undefined;
  if(editing&&activity?.kind!=='wall')return;
  const host=el('section',{class:'cv-activity-config','aria-label':editing?'한바탕 바꾸기':'한바탕 넣기'});
  const cancel=()=>{host.remove();if(O.activityConfig===host)O.activityConfig=null;};
  host.append(createWallSetup({wallAction,activity,defaultTitle:O.record.name||'',onCancel:cancel,onApply:async wall=>{
    if(O.closed||O.activityBusy)throw Error('현재 작업을 마친 뒤 다시 시도해주세요.');
    O.activityBusy=true;app.inert=true;
    try{
      await persistEditorAction(O);
      const entries=lessonPages(O),at=entries.findIndex(v=>v.page.id===selected.id);
      if(at<0)throw Error('선택한 쪽이 바뀌었어요. 다시 선택해주세요.');
      let record={...O.record,slides:currentSlides(O)};
      if(!editing){
        const candidates=O.materialDeck?[record,...O.materialDeck.documents.filter(row=>row.id!==record.id)]:[record];
        record=candidates.find(row=>row.slides.length<MAX_SLIDES&&(!O.materialDeck||(recordWeight(row)<500000&&partFits(row))));
        if(!record)throw Error(`한바탕 장을 넣을 자리가 없어요. 한 그림은 ${MAX_SLIDES}장까지예요. 새 그림에 넣어 주세요.`);
      }
      const page={...wallCover(wall,aspectOf(record)),id:editing?selected.id:newId('p'),source:editing?selected.source:{kind:'local'},
        origin:editing?selected.origin:{documentId:O.record.id,pageId:selected.id,revision:O.record.revision},activity:wall};
      const slides=[...record.slides],ids=entries.map(v=>v.page.id);
      if(editing)slides[slides.findIndex(p=>p.id===selected.id)]=page;
      else{const local=slides.findIndex(p=>p.id===selected.id);slides.splice(local<0?slides.length:local+1,0,page);ids.splice(at+1,0,page.id);}
      await commitActivityDocument(O,{...record,slides},ids,page.id,record.id===O.record.id?O.persistedRecord:record);cancel();
      if(O.recoveryRequired)await closeDesign(O);
    }finally{O.activityBusy=false;app.inert=false;}
  }}));
  O.workspace.showCanvas();O.activityConfig=host;O.shell.querySelector('.cv-canvas').append(host);
}

async function configureGaiActivity(O,editing=false){
  if(!activityAuthoring||!appMaker||O.closed||O.leaving||O.inlineImport||O.activityBusy||videoBusy(O))return;
  if(O.materialLoadingPromise)await O.materialLoadingPromise;
  if(O.closed||S.open!==O||O.recoveryRequired)return;
  if(O.materialLoadError){toast('PPT 전체 자료를 읽지 못했어요. 내 자료에서 다시 열어주세요.');return;}
  try{await persistEditorAction(O);}catch{toast('현재 그림을 저장하지 못했어요. 저장 상태를 확인한 뒤 앱을 만들어주세요.');return;}
  if(O.closed||S.open!==O)return;
  clearTimeout(O.thumbTimer);O.activityConfig?.remove();
  const selected=O.editor.getDesign(),activity=editing?selected.activity:undefined;
  if(editing&&activity?.kind!=='gai-app')return;
  const host=el('section',{class:'cv-activity-config','aria-label':'AI-G 앱 만들기'});
  const cancel=()=>{host.remove();if(O.activityConfig===host)O.activityConfig=null;};
  const appMark=app=>legacyId('g',editStamp({...app,state:{}}));
  const maker=createGaiMaker({provider:appMaker,activity,
    context:gaiLessonContext(lessonPages(O),selected.id,O.materialDeck?.title||O.record.name),
    entries:lessonPages(O),selectedId:selected.id,title:O.materialDeck?.title||O.record.name,
    previewSlide:(row,width)=>slideView(row.page,aspectOf(row.record),width),
    referenceImage:async(row,position)=>{
      for(const width of [800,560,360]){
        const {blob}=await designToBlob(row.page,{width,aspect:aspectOf(row.record),type:'image/jpeg',quality:.8});
        if(blob.size<=300*1024){const data=await new Promise((yes,no)=>{const reader=new FileReader();reader.onload=()=>yes(reader.result.split(',')[1]);reader.onerror=no;reader.readAsDataURL(blob);});return {name:`온바탕 ${position}쪽.jpg`,mimeType:'image/jpeg',data};}
      }
      throw Error('참고 화면이 너무 커요. 화면 전달을 끄고 글로 요청해주세요.');
    },
    // 차례 번호는 넣지 않는다: 다른 창이나 다른 기기에서 저장하면 번호가 바뀌어, 만들던 앱과 대화를 다시 찾지 못했다. 고치는 앱은 그 앱의 내용으로 가린다(쓰면서 바뀌는 진행 상태는 뺀다).
    draftKey:JSON.stringify([storageName(),O.record.id,selected.id,editing?appMark(activity):'new']),
    // 앞 판(0.184.0까지)은 차례 번호를 넣어 적었다. 새 이름표에 없으면 그것을 이어받는다.
    olderKey:JSON.stringify([storageName(),O.record.id,selected.id,O.record.revision,editing?'edit':'new']),onCancel:cancel,
    onApply:async(value,{afterPageId=selected.id}={})=>{
      if(O.closed||O.activityBusy||S.open!==O)throw Error('현재 작업을 마친 뒤 다시 시도해주세요.');
      O.activityBusy=true;app.inert=true;
      try{
        await persistEditorAction(O);
        const entries=lessonPages(O),anchor=editing?selected.id:afterPageId,at=entries.findIndex(v=>v.page.id===anchor);
        if(at<0)throw Error('선택한 쪽이 바뀌었어요. 다시 선택해주세요.');
        const origin=entries[at];let record=origin.record.id===O.record.id?{...O.record,slides:currentSlides(O)}:origin.record;
        const id=editing?selected.id:newId('p');
        const makePage=row=>({...gaiAppCover(value,aspectOf(row)),id,source:editing?selected.source:{kind:'local'},origin:editing?selected.origin:{documentId:origin.record.id,pageId:anchor,revision:origin.record.revision},activity:value});
        const updated=row=>{
          const slides=[...row.slides],page=makePage(row),local=slides.findIndex(p=>p.id===anchor);
          if(editing){if(local<0)throw Error('수정할 앱을 다시 선택해주세요.');slides[local]=page;}
          else slides.splice(local<0?slides.length:local+1,0,page);
          return {...row,slides};
        };
        if(!editing){
          const candidates=O.materialDeck?[record,...O.materialDeck.documents.filter(row=>row.id!==record.id).map(row=>row.id===O.record.id?{...O.record,slides:currentSlides(O)}:row)]:[record];
          record=candidates.find(row=>row.slides.length<=MAX_SLIDES-2&&new TextEncoder().encode(JSON.stringify(updated(row))).length<460000);
          if(!record)throw Error('이 자료에 앱과 결과를 넣을 공간이 부족해요. 대화는 남아 있어요. AI-G에게 더 작은 앱으로 줄여 달라고 요청해주세요.');
        }
        const document=updated(record);
        if(new TextEncoder().encode(JSON.stringify(document)).length>500000)throw Error('앱이 너무 커서 저장하지 않았어요. 더 작은 앱으로 줄여 달라고 요청해주세요.');
        const ids=entries.map(v=>v.page.id);if(!editing)ids.splice(at+1,0,id);
        await commitActivityDocument(O,document,ids,id,record.id===O.record.id?O.persistedRecord:record,async()=>{
          // 만들던 것은 그 장(고칠 때는 그 앱의 내용까지)으로 찾는다. 다른 곳에서 바로 그것을 고치거나 지웠으면 닫은 다음에는 찾지 못한다.
          const kept=(await getDesign(document.id).catch(()=>null))?.slides.find(p=>p.id===selected.id);
          return kept&&(!editing||appMark(kept.activity)===appMark(activity))?'만든 앱과 대화는 그대로 남아 있어요. 이 칸을 닫았다가 같은 장에서 다시 열어 넣어 주세요.'
            :'이 앱이나 장도 바뀌어서, 이 칸을 닫으면 만든 앱과 대화를 다시 불러올 수 없어요. 필요한 글은 먼저 복사해 두세요.';
        });cancel();
        if(O.recoveryRequired)await closeDesign(O);
      }finally{O.activityBusy=false;app.inert=false;}
    }});
  host.append(maker);const remove=host.remove.bind(host);host.remove=()=>{maker.dispose();remove();};
  O.workspace.showCanvas();O.activityConfig=host;O.shell.querySelector('.cv-canvas').append(host);
}

// ---------- 발표: 화면 가득 한 장씩 보여 준다 ----------
// 움직임(src/motion.js): 다음 장으로 갈 때 그 장의 전환 효과로 넘어오고, 이어서 요소들이 나타난다.
// "누를 때" 나오는 요소가 있으면, 넘기는 글쇠·누르기가 먼저 그것을 하나씩 나타나게 하고, 다 나온 뒤에 다음 장으로 간다.
// 앞 장으로 돌아갈 때는 그 장의 다 나온 모습을 보여 준다. 움직임을 줄여 달라고 해 둔 기기에서는 움직이지 않고 바로 보인다.
// 영상 장면이 있는 장은 그 장이 열리면 영상이 소리와 함께 저절로 틀어지고(쓰는 구간만), 끝나면 마지막 모습에서 멈춘다.
// 아래 막대의 단추로 멈추거나 다시 틀 수 있다. 다른 장으로 넘어가면 멈춘다.
async function present(O) {
  if (videoBusy(O)||O.activityBusy||O.inlineImport) return;
  try{await persistEditorAction(O);if(O.materialLoadingPromise)await O.materialLoadingPromise;if(O.materialLoadError)throw O.materialLoadError;}catch{toast('전체 자료를 준비하지 못했어요. 저장 상태를 확인하고 내 자료에서 다시 열어주세요.');return;}
  stopTour();
  O.editor.quiet();          // 꾸미기 판에서 틀어 보던 영상을 멈추고 카메라를 끈다(발표 화면 뒤에서 소리가 나지 않게)
  // 그리는 것과 움직임의 차례가 같은 요소를 가리키도록, 정리한 디자인 하나로 둘 다 한다(그릴 때와 같은 방법으로 정리한다).
  // 숨긴 장은 발표에서 건너뛴다(지우지 않는다). 지금 장이 숨긴 장이면 그다음 보이는 장부터.
  const showable=()=>lessonPages(O).filter(v=>!v.page.hidden);
  const everyPage=lessonPages(O),here=Math.max(0,everyPage.findIndex(v=>v.page.id===O.editor.getDesign().id));
  let entries=showable(),slides=entries.map(v=>cleanDesign(v.page,{keepSpaces:true}));
  if(!entries.length){toast('모든 장을 숨겼어요. 발표할 장의 숨기기를 풀어주세요.',4000);return;}
  const aspect = aspectOf(O.record),working=new Map(),savedResults=new Map();
  let i=Math.max(0,entries.findIndex(v=>everyPage.findIndex(w=>w.page.id===v.page.id)>=here)),savingActivity=false,closed=false;
  let pixel=null;
  let tools = null;          // 발표 도구(검은 화면 · 펜 · 레이저 · 전체 보기 · 발표자 화면 …, show-tools.js)
  let parts = null;          // 지금 장의 요소 움직임(조종기)
  // 지금 자리(함께 보기가 알린다. 재생기의 mark() 와 같은 뜻): 이 장이 모든 요소가 나온 채로 열렸나 · 이 장이 열린 뒤 넘긴 걸음 수.
  let steps = 0, still = false;
  let turning = null;        // 틀고 있는 전환 효과
  let leaving = null;        // 나가는 중인 장(전환이 끝나면 뗀다)
  let leavingLooks = 0;      // 글자 효과가 사라지는 동안 기다리는 다음 장(setTimeout)
  let film = null;           // 지금 장의 영상 조종기(영상 장면이 없는 장이면 null)
  let filmWaiting = null;    // 누를 때 트려고 기다리는 영상(그 장의 film)
  let filmTimer = 0;
  const films = new WeakMap();      // 장(그린 요소) → 그 장의 영상 조종기
  // 유튜브 영상(장마다 미리 불러 둔다): 스페이스 바로 튼다(누를 때 나오는 요소들 다음 차례). 틀고 있는 동안 스페이스 바는 멈추기·다시 틀기다.
  const tubes = new WeakMap();      // 장 → 그 장의 유튜브 조종기들
  let tube = [];                    // 지금 장의 유튜브 조종기들
  let tubeTimer = 0;
  const tubeNow = () => tube.find((p) => p.started) || null;
  const stage = el('div', { class: 'cv-show-stage' });
  const count = el('span', { class: 'cv-show-count' });
  const htmlDeck=slides.length===1&&!!slides[0].web?.html;
  let htmlPresentation=null;
  // 휴대폰 리모컨(호스트 · GBE-AI Lab): 휴대폰에서 다음 · 앞 · 그 장으로 · 검은 화면을 보내고, 발표는 지금 장 · 발표자 노트를 알려 준다.
  let remote = null, remoteJob = null,remoteCueView=null;
  const pageTitle = (k) => titleOf(slides[k]);
  const remoteThumbs = new WeakMap(), remoteThumbJobs = new WeakSet();
  // Only rasterize the two teacher-visible pages when a remote is connected.
  // No original PPT, app code, student state or source asset URLs are sent.
  const warmRemotePreviews = () => {
    for (const k of [i, i + 1]) {
      const page = slides[k];
      if (!page || remoteThumbJobs.has(page)) continue;
      remoteThumbJobs.add(page);
      void designToBlob(page, { width: 320, aspect: aspectOf(entries[k]?.record || O.record), type: 'image/jpeg', quality: .72 })
        .then(({ blob }) => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob); }))
        .then(url => { if (closed || typeof url !== 'string' || url.length > 180000) return; remoteThumbs.set(page, url); tellRemote(); })
        .catch(() => { /* A text-only remote remains usable if a page cannot be rasterized. */ });
    }
  };
  const remoteState = () => htmlPresentation?.state ? ({at:htmlPresentation.state.index,total:htmlPresentation.state.total,title:O.record.name,page:htmlPresentation.state.title,next:htmlPresentation.state.cues[htmlPresentation.state.index+1]?.title||'',notes:spokenNotes(htmlPresentation.state.notes).slice(0,2000),cue:null,preview:'',nextPreview:'',black:tools?.curtain?.()==='black',activity:false}) : ({ at: i, total: slides.length, title: O.record.name, page: pageTitle(i), next: i + 1 < slides.length ? pageTitle(i + 1) : '', notes: spokenNotes(slides[i]?.notes).slice(0, 2000),
    cue:remoteCueView?.isConnected?cinemaRemoteState(remoteCueView):null,
    preview: remoteThumbs.get(slides[i]) || '', nextPreview: remoteThumbs.get(slides[i + 1]) || '', black: tools?.curtain?.() === 'black', activity: !!slides[i]?.activity });
  const tellRemote = () => { if (!remote || closed) return; warmRemotePreviews(); try { remote.update?.(remoteState()); } catch (error) { console.warn(error); } };
  stage.addEventListener('onbatang-cinema-change',()=>queueMicrotask(tellRemote));
  const remoteCommand = (cmd) => {
    if (closed || !cmd || typeof cmd !== 'object') return;
    // 넘기기는 글쇠와 같은 길로(검은 화면이면 먼저 걷고, 펜 · 전체 보기 칸도 글쇠처럼 다룬다).
    if (cmd.action === 'next') { if (!tools?.handle({ key: 'ArrowRight', code: 'ArrowRight' })) go(1); }
    else if (cmd.action === 'prev') { if (!tools?.handle({ key: 'ArrowLeft', code: 'ArrowLeft' })) go(-1); }
    else if (cmd.action === 'go' && Number.isSafeInteger(cmd.at)) jump(cmd.at);
    else if (cmd.action === 'black') tools?.handle({ key: 'b', code: 'KeyB' });
    else if (cmd.action === 'state') tellRemote();
  };
  // 마지막으로 부른 창('remote' · 'follow'): 늦게 열린 창은 이것이 자기가 아니면 숨은 채로 이어진다(창은 한 번에 하나만 보인다).
  let front = '';
  const openRemote = async () => {
    if (!showRemote || closed) return;
    front = 'remote';
    if (remote) { follow?.hide?.(); remote.show?.(); return; }   // 창은 한 번에 하나만 보인다(함께 보기 창은 숨길 뿐 이어진다)
    if (remoteJob) return;
    follow?.hide?.();
    warmRemotePreviews();
    try { remoteJob = showRemote.open({ state: remoteState, command: remoteCommand, root: overlay }); remote = await remoteJob; if (closed) { remote?.close?.(); remote = null; } else { if (front !== 'remote') remote?.hide?.(); tellRemote(); } }
    catch (error) { toast(String(error?.message || '휴대폰 리모컨을 열지 못했어요.').slice(0, 200), 4500); }
    finally { remoteJob = null; }
  };
  // 함께 보기(호스트 · GBE-AI Lab 보기 링크): 참가자 휴대폰이 이 발표의 자리를 따라온다. 참가자는 넘길 수 없다.
  // 자리는 재생기(app/player.js)의 mark() 와 같은 뜻이다: 지금 장의 id · 모든 요소가 나온 채로 열렸나 · 넘긴 걸음 · HTML 장면 · 열린 판.
  let follow = null, followJob = null, followWatch = null, asking = false;      // asking: 학생 이름이 든 자료라고 묻는 중
  const followDesignId = () => (O.materialDeck ? O.materialDeck.documents[0].id : O.record.id);   // 링크 공유(openCopyFromEditor)와 같다: 첫 파트
  const followPlace = () => {
    const cue = htmlPresentation?.state?.index, panel = panelMark(remoteCueView?.isConnected ? remoteCueView : null);
    return { id: slides[i]?.id, still, steps, ...(Number.isSafeInteger(cue) ? { cue } : {}), ...(panel ? { panel } : {}) };
  };
  // 호스트는 자리가 같으면 보내지 않는다(여러 번 불러도 된다).
  const followHolds = () => { try { return follow?.holding?.() === true; } catch { return false; } };
  const tellFollow = () => { if (!follow || closed) return; try { follow.update?.(); } catch (error) { console.warn(error); } };
  stage.addEventListener('onbatang-cinema-change', () => queueMicrotask(tellFollow));
  // 질문 판은 판 안의 단추 · 키보드로도 넘어간다(go 를 거치지 않는다): 함께 보기가 켜져 있는 동안만 지켜본다(재생기와 같다).
  const watchFollow = (on) => {
    followWatch?.disconnect(); followWatch = null;
    if (!on || typeof MutationObserver !== 'function') return;
    followWatch = new MutationObserver(tellFollow);
    followWatch.observe(stage, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-step', 'aria-expanded'] });
  };
  const paintFollow = () => {
    if (!followBtn) return;
    followBtn.classList.toggle('on', !!follow);
    followBtn.setAttribute('aria-pressed', String(!!follow));
    // 호스트가 보기 링크를 준비하는 동안(조종기의 ready() 가 false)에는 QR 이 아직 없다고 알린다. ready 가 없는 호스트는 예전처럼.
    let preparing = false;
    try { preparing = !!follow && typeof follow.ready === 'function' && follow.ready() === false; } catch { preparing = false; }
    followBtn.replaceChildren(ic('link'), word(!follow ? '함께 보기' : preparing ? '함께 보기 준비 중' : '함께 보기 QR'));
  };
  // quiet: 발표를 시작할 때 저절로 다시 켜는 것(호스트가 창을 띄우지 않는다).
  const openFollow = async (quiet = false) => {
    if (!showFollow || closed) return;
    if (!quiet) front = 'follow';
    if (follow) { remote?.hide?.(); follow.show?.(); return; }   // 창은 한 번에 하나만 보인다(리모컨 창은 숨길 뿐 이어진다)
    if (followJob || asking) return;
    // 함께 보기도 링크에 올리는 일이다. 저절로 다시 켤 때는 이미 허락한 자료만 켠다
    const named = namedPages(O), records = () => countedRecords(O, deckRecords(O)).map((r) => ({ id: followKey(r.id), slides: r.slides }));
    if (named && quiet && !records().every((r) => namesAllowed(r.id, r.slides))) { toast('학생 이름이 든 글이 바뀌어서 함께 보기를 이어서 켜지 않았어요. 함께 보기를 누르면 확인하고 켜요.', 6000); return; }
    if (named && !quiet) {
      asking = true;
      const yes = await askNamed(named, overlay).finally(() => { asking = false; });
      if (!yes || closed || follow || followJob) return;
      allowNames(records());
    }
    if (!quiet) remote?.hide?.();
    let mine = null, ended = false;
    // 호스트가 함께 보기를 끝냈다(끝내기 · 준비하다 닫음 · 다시 켜지 못함): 조종기를 버리고 단추를 처음 모양으로.
    const onEnd = () => { ended = true; if (!mine || follow !== mine) return; follow = null; watchFollow(false); paintFollow(); };
    try {
      followJob = showFollow.open({ designId: followDesignId(), title: O.materialDeck?.title || O.record.name,
        records: async () => {
          const list = await linkRecordsFromEditor(O);
          if (!list.every((r) => namesAllowed(followKey(r.id), r.slides))) throw Error('그사이에 학생 이름이 새로 들어왔어요. 함께 보기를 끝내고 다시 켜 주세요.');
          return list;
        }, place: followPlace, root: overlay, quiet, buttonClass: 'cv-show-key', notify: (text) => toast(text, 4500), onEnd,
        onChange: () => { if (!closed && mine && follow === mine) paintFollow(); } });
      mine = await followJob;
      if (closed) mine?.close?.({ keep: true });
      else if (mine && !ended) { if (front && front !== 'follow') mine.hide?.(); follow = mine; watchFollow(true); paintFollow(); tellFollow(); }
    } catch (error) { console.warn(error); if (!quiet && error?.message) toast(String(error.message).slice(0, 200), 4500); }
    finally { followJob = null; }
  };
  // 실시간 질문 · 반응(호스트 · GBE-AI Lab): 학생은 다른 QR(리모컨과 다른 통로)로 들어와 반응 · 질문만 보낸다. 장을 넘길 수는 없다.
  let audience = null, audienceJob = null;
  const audienceState = () => ({ at: i, total: slides.length, title: O.record.name });
  const tellAudience = () => { try { audience?.update?.(audienceState()); } catch (error) { console.warn(error); } };
  // 투표 결과를 지금 장 다음에 넣고 그 장으로 간다(GBE-AI Lab 실시간 투표의 "결과를 다음 장으로 저장"). 활동 결과 장과 같은 길로 저장한다.
  // 결과 장(투표 결과 · 퀴즈 결과)을 지금 장 다음에 넣고 그 장으로 간다. make(record) 가 그 그림의 비율로 장을 만든다.
  const insertResult = async (make, empty = '저장할 결과를 확인해 주세요.') => {
    if (closed) throw Error('발표가 끝났어요.');
    if (savingActivity) throw Error('저장하는 중이에요. 잠시 뒤에 다시 해 주세요.');
    const design = slides[i], source = entries.find((v) => v.page.id === design.id);
    const record = source.record.id === O.record.id ? { ...O.record, slides: currentSlides(O) } : source.record;
    if (record.slides.length >= MAX_SLIDES) throw Error(`장은 ${MAX_SLIDES}장까지예요. 장을 정리한 뒤 다시 저장해 주세요.`);
    const page = make(record);
    if (!page) throw Error(empty);
    page.origin = { documentId: record.id, pageId: design.id, revision: record.revision };
    savingActivity = true;
    try {
      const next = [...record.slides], index = next.findIndex((p) => p.id === design.id);
      next.splice(index + 1, 0, page);
      const ids = lessonPages(O).map((v) => v.page.id); ids.splice(ids.indexOf(design.id) + 1, 0, page.id);
      await commitActivityDocument(O, { ...record, slides: next }, ids, page.id, record.id === O.record.id ? O.persistedRecord : record);
      entries = showable(); slides = entries.map((v) => cleanDesign(v.page, { keepSpaces: true }));
      i = Math.max(0, slides.findIndex((p) => p.id === page.id)); draw(1);
      return { at: i, total: slides.length };
    } finally { savingActivity = false; }
  };
  const savePoll = (raw) => insertResult((record) => pollResultPage(raw, aspectOf(record)), '저장할 투표 결과를 확인해 주세요.');
  // 퀴즈: 이 발표의 점수판 하나(퀴즈 장마다 점수가 쌓인다). 학생 휴대폰은 "질문 · 반응" 통로로 잇는다(호스트가 quiz 를 알 때만).
  const quizBoard = createQuizBoard(), quizListeners = new Set();
  const quizLive = showAudience ? {
    connected: () => typeof audience?.quiz === 'function',
    connect: async () => { await openAudience(); if (typeof audience?.quiz !== 'function') throw Error('학생 휴대폰을 잇지 못했어요. 발표 막대의 "질문 · 반응"을 열어 보세요.'); },
    send: (state) => { try { audience?.quiz?.(state); } catch (error) { console.warn(error); } },
    listen: (fn) => { quizListeners.add(fn); return () => quizListeners.delete(fn); },
  } : null;
  const onQuiz = (message) => { for (const fn of [...quizListeners]) { try { fn(message); } catch (error) { console.warn(error); } } };
  const openAudience = async () => {
    if (!showAudience || closed) return;
    if (audience) { audience.show?.(); return; }
    if (audienceJob) return;
    try { audienceJob = showAudience.open({ state: audienceState, root: overlay, savePoll, onQuiz }); audience = await audienceJob; if (closed) { audience?.close?.(); audience = null; } else { tellAudience(); pixel?.refresh?.(); } }
    catch (error) { toast(String(error?.message || '질문 · 반응을 열지 못했어요.').slice(0, 200), 4500); }
    finally { audienceJob = null; }
  };
  const btn = (label, title, onClick) => el('button', { class: 'cv-show-key', type: 'button', title, 'aria-label': title, onClick: (e) => { e.stopPropagation(); onClick(); } }, label);
  // 영상 장면이 있는 장에서만 보이는 단추: 틀고 있으면 "멈추기", 멈춰 있으면 "틀기".
  const toggleFilm = () => {
    if (!film && tube.length) { (tubeNow() || tube[0]).toggle(); return; }
    if (!film) return;
    clearTimeout(filmTimer);
    if (filmWaiting === film) { startWaitingFilm(); return; }
    if (film.playing) film.pause(); else film.play();
  };
  const filmBtn = btn(ic('pause'), '영상 멈추기 (K)', toggleFilm);
  filmBtn.classList.add('cv-show-film');
  const markFilm = () => {
    const media = film || tubeNow() || tube[0] || null;
    filmBtn.hidden = !media;
    if (!media) return;
    // 누를 때 트는 바탕 영상이 첫 모습으로 기다리는 동안: 보는 사람 화면에는 표시가 없고, 이 단추만 "다음을 누르면 재생"을 알린다.
    const wait = !!film && filmWaiting === film;
    filmBtn.classList.toggle('wait', wait);
    const title = wait ? '영상 대기: 다음을 누르면 재생돼요' : media.playing ? '영상 멈추기' : '영상 틀기';
    filmBtn.replaceChildren(ic(media.playing ? 'pause' : 'play'), ...(wait ? [el('span', { class: 'cv-show-word', text: '영상 대기' })] : []));
    filmBtn.title = `${title} (K)`;
    filmBtn.setAttribute('aria-label', title);
  };
  // 장을 뗀다(그 장의 영상도 함께 치운다).
  const drop = (view) => {
    films.get(view)?.destroy();
    films.delete(view);
    tubes.get(view)?.forEach((p) => p.destroy());
    tubes.delete(view);
    view.remove();
  };
  // 누를 때 트는 영상(video.auto 가 아닌 것): 첫 모습으로 기다리다가 다음을 누르면(→ · 스페이스 · 리모컨 · K) 처음부터 튼다.
  const startWaitingFilm = () => {
    const mine = filmWaiting;
    filmWaiting = null;
    if (!mine) return false;
    mine.layer?.classList.remove('fe-standby');
    mine.play({ from: mine.from });
    markFilm();
    steps += 1; tellFollow();         // 한 걸음(→ · K · 리모컨 모두 이 길을 지난다)
    return true;
  };
  // 지금 장의 영상을 준비하고, 장이 열리면 바로 트는 영상은 delay(ms) 뒤에 처음부터 튼다. 영상 장면이 없는 장이면 단추를 감춘다.
  const startFilm = (view, design, delay) => {
    clearTimeout(filmTimer);
    film?.pause();                     // 나가는 장의 영상은 멈춘다(마지막에 보이던 모습 그대로 넘어간다)
    film = null;
    filmWaiting = null;
    const layer = design.video ? view.querySelector(':scope > .fe-scene') : null;
    if (layer) {
      const mine = film = scenePlayer(layer, design.video, { onState: () => { if (film === mine) markFilm(); } });
      films.set(view, mine);
      if (design.video.auto) filmTimer = setTimeout(() => { if (film === mine) mine.play({ from: design.video.in }); }, delay);
      else { mine.layer = layer; mine.from = design.video.in; filmWaiting = mine; layer.classList.add('fe-standby'); }
      // 파일이 이 기기에 없으면 틀 것이 없다: 단추를 감춘다
      mine.ready.then((ok) => { if (!ok && film === mine) { film = null; if (filmWaiting === mine) filmWaiting = null; layer.classList.remove('fe-standby'); markFilm(); } });
    }
    // 유튜브: 나가는 장의 영상은 멈추고, 들어오는 장의 영상을 미리 불러 둔다. "장이 열리면 바로 틀기"로 정한 것은 저절로 튼다.
    clearTimeout(tubeTimer);
    for (const p of tube) if (p.started) p.pause();
    tube = youTubePlayers(view, { onState: () => markFilm() });
    tubes.set(view, tube);
    const autos = tube.filter((p) => p.auto);
    if (autos.length) tubeTimer = setTimeout(() => { for (const p of autos) if (!p.started) p.play(); }, delay + 400);
    markFilm();
  };
  // 틀던 전환을 바로 끝내고 나가던 장을 뗀다.
  const shownDesigns = new WeakMap();   // 발표 화면에 그린 카드 → 그 장의 디자인(이어 움직이기가 짝을 찾는다)
  let rehearsed = null;                 // 리허설로 잰 시간 [[장 id, 초]] (발표를 끝낸 뒤 저장할지 묻는다)
  // 목소리 녹음(V): 마이크 소리를 한 줄로 녹음하며 장이 바뀐 때 · 누른 때를 적는다. 녹음을 멈추거나 발표를 끝내면 그 녹음(take)을 모아 두고,
  // 발표를 끝낸 뒤 장마다 저장할지 묻는다. 여러 번 녹음하면 장마다 나중 것을 쓴다.
  let voice = null, voiceTick = 0, starting = false;
  const takes = [], stopping = [];
  const voiceBadge = el('div', { class: 'cv-voice-rec', role: 'status', 'aria-live': 'off', hidden: true });
  const paintVoice = () => { if (voice) voiceBadge.textContent = `● 녹음 중 · 이 장 ${voiceClock(voice.here())} · 전체 ${voiceClock(voice.all())}`; };
  const stopVoice = () => {
    if (!voice) return;
    const rec = voice;
    voice = null; clearInterval(voiceTick); voiceBadge.hidden = true;
    voiceBtn?.classList.remove('on'); voiceBtn?.setAttribute('aria-pressed', 'false');
    stopping.push(rec.stop().then((take) => { if (take?.blob?.size && take.visits.length) takes.push(take); }).catch((ex) => console.warn(ex)));
  };
  const toggleVoice = async () => {
    if (starting) return;
    if (voice) { stopVoice(); toast('녹음을 멈췄어요. 발표를 끝내면 장마다 저장할지 물어요. 다시 녹음하려면 V 를 눌러요.'); return; }
    if (!canRecordVoice()) { toast('이 브라우저에서는 목소리를 녹음할 수 없어요. 크롬이나 엣지에서 해 봐요.'); return; }
    starting = true;
    try { voice = await startVoice({ index: i }); }
    catch (ex) { console.warn(ex); toast(ex?.name === 'NotAllowedError' ? '마이크를 쓸 수 없어요. 주소창 옆의 자물쇠에서 마이크를 허용해 주세요.' : '마이크를 찾지 못했어요. 마이크가 꽂혀 있는지 확인해 주세요.', 5000); return; }
    finally { starting = false; }
    if (closed) { voice.cancel(); voice = null; return; }
    voiceBadge.hidden = false; paintVoice(); voiceTick = setInterval(paintVoice, 500);
    voiceBtn?.classList.add('on'); voiceBtn?.setAttribute('aria-pressed', 'true');
    toast('녹음을 시작했어요. 평소처럼 말하며 넘기면 장마다 목소리와 넘긴 때가 함께 남아요. V 로 멈춰요.', 4500);
  };
  const settle = () => {
    turning?.finish();
    turning = null;
    if (leaving) drop(leaving);
    leaving = null;
  };
  // ---------- 웹사이트 장: 장 위에 실제 사이트를 연다 ----------
  // 보기(view): 사이트가 보이기만 하고 누르거나 → 를 치면 다음 장. 둘러보기(use): 사이트를 직접 누르고 쓴다(파란 테두리).
  // 둘러보기 중에도 위의 ◀ ▶ 와 휴대폰 리모컨으로 넘긴다. 마우스가 사이트 밖으로 나오면 글쇠를 발표로 돌려받아 → · 프레젠터가 다시 듣는다.
  // 사이트가 다른 화면 안에 넣는 것을 막아 두었으면(잘 알려진 곳) 사이트 대신 "새 창으로 열기"를 크게 보인다.
  let web = null;
  // 넘겨도 켜 두기(design.web.keep): 장을 떠나도 사이트를 버리지 않고 숨겨 둔다(그 자리 그대로: 옮기면 브라우저가 새로 연다).
  // 돌아오면 숨긴 것을 다시 보인다. 안의 일(스튜디오의 앱 만들기 등)은 숨긴 동안에도 이어진다. 발표를 끝내면 모두 닫는다.
  const keptWeb = new Map(), KEEP_WEB_MAX = 6;
  const dropWeb = () => {
    htmlPresentation?.destroy();htmlPresentation=null;
    if (web?.keep) { web.host.dataset.away = ''; web.host.inert = true; if (web.mode === 'use') { web.mode = 'view'; web.host.dataset.mode = 'view'; } }
    else { clearTimeout(web?.slow); web?.host.remove(); }
    web = null;
  };
  const closeKeptWeb = () => { for (const w of keptWeb.values()) { clearTimeout(w.slow); w.host.remove(); } keptWeb.clear(); };
  const webMode = (mode) => {
    if (!web?.frame) return;
    web.mode = mode;
    web.host.dataset.mode = mode;
    paintWebPill();
    // 둘러보기를 끝내면 글쇠를 발표로 돌려받는다(눌렀던 단추는 다시 그리며 사라지므로 늘 발표에 초점을 둔다).
    if (mode === 'view') overlay.focus({ preventScroll: true });
  };
  const webKey = (label, title, onClick, data) => el('button', { class: 'cv-show-key', type: 'button', title, 'aria-label': title, dataset: data, onClick: (e) => { e.stopPropagation(); onClick(); } }, label);
  // 새 창을 열면 브라우저가 전체 화면을 풀기도 한다: 그것 때문에 발표가 끝나지 않게 방금 연 때를 적어 둔다(onFull)
  const went = watchGo();
  const openSite = (url) => { went.left(); try { window.open(url, '_blank', 'noopener'); } catch (error) { console.warn(error); } };
  // 누르면 가는 링크(go.js): 지금 장과 방금 보던 장을 적어 두고, 갈 수 있는 것만 눌리게 한다.
  let hereId = '', backId = '';
  const goPlace = () => ({ ids: slides.map((s) => s.id), at: i, back: backId ? slides.findIndex((s) => s.id === backId) : -1, names: slides.map((s, k) => ({ id: s.id, name: `${k + 1}. ${pageTitle(k)}` })) });
  const followLink = (go, e) => {
    went.moved(e);
    if (goesToPage(go)) { const p = goPlace(), to = goIndex(go, p.ids, p.at, p.back); if (to >= 0) jump(to); } else { went.left(); openAddress(go); }
    overlay.focus({ preventScroll: true });
  };
  // 웹 장의 단추 묶음(오른쪽 위 모서리): 둘러보기 켜기 · 끄기 스위치(ON/OFF가 색과 글로 보인다) · 새 창. 켠 동안에는 ◀ ▶ 도.
  // 사이트 한가운데를 가리지 않게 작은 아이콘으로 모서리에 두고, 보기 상태에서는 발표 막대처럼 화면 끝으로 마우스를 가져갈 때만 보인다.
  const webIcon = (name, title, onClick, data) => el('button', { class: 'cv-web-icon', type: 'button', title, 'aria-label': title, dataset: data, onClick: (e) => { e.stopPropagation(); onClick(); } }, ic(name));
  const paintWebPill = () => {
    if (!web) return;
    if(web.html){web.pill.replaceChildren();web.pill.hidden=true;return;}
    const on = web.mode === 'use';
    const label = web.html ? 'HTML 조작' : '사이트 둘러보기';
    const toggle = el('button', { class: `cv-web-toggle${on ? ' on' : ''}`, type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': label,
      title: on ? `${label} 끄기 · 발표로 돌아가기 (Esc)` : `${label} 켜기 · ${web.html ? 'HTML을' : '사이트를'} 직접 누르고 써요`, dataset: on ? { webView: '' } : { webUse: '' },
      onClick: (e) => { e.stopPropagation(); webMode(on ? 'view' : 'use'); } },
    ic('cursor'), el('span', { class: 'cv-web-switch', 'aria-hidden': 'true' }, el('i')), el('b', { class: 'cv-web-state', 'aria-hidden': 'true', text: on ? 'ON' : 'OFF' }));
    web.pill.replaceChildren(...(on ? [webIcon('left', '앞 장', () => go(-1), { webPrev: '' }), webIcon('right', '다음 장', () => go(1), { webNext: '' })] : []),
      toggle, ...(web.url ? [webIcon('external', '이 사이트를 새 창으로 열기', () => openSite(web.url), { webOpen: '' })] : []));
  };
  // 사이트 위에 마우스가 있는 동안에는 이 화면(발표)에 마우스 알림이 오지 않는다: 알림이 오면 마우스가 사이트 밖(위 · 아래 막대 등)에 있는 것이다.
  // 장 전체 사이트 · 웹사이트 상자 · 유튜브 모두: 글쇠를 가져간 사이트 밖으로 마우스가 나오면 발표가 돌려받는다.
  const takeKeys = () => { const at = document.activeElement; if (at?.tagName === 'IFRAME' && overlay.contains(at)) overlay.focus({ preventScroll: true }); };
  const mountWeb = (site, slideId = '') => {
    const url = site.url, blocked = blockedSite(url), key = `${slideId} ${url}`;
    // 가져온 HTML은 처음 열거나 돌아올 때 바로 쓴다. 주소로 넣은 사이트는 보기부터 시작한다.
    const html = !!site.html, mode = html ? 'use' : 'view';
    const kept = !blocked && site.keep === true ? keptWeb.get(key) : null;
    if (kept) {
      web = kept;
      delete web.host.dataset.away; web.host.inert = false;
      web.mode = mode; web.host.dataset.mode = mode;
      paintWebPill();
      return;
    }
    const pill = el('div', { class: 'cv-web-pill', role: 'group', 'aria-label': html ? 'HTML 자료' : '웹사이트' });
    const status = el('div', { class: 'cv-web-status', role: 'status' });
    const frame = blocked ? null : webFrame(guardedHtml(site));
    if(htmlDeck&&html&&frame)htmlPresentation=connectHtmlPresentation(frame,{onState:state=>{if(closed)return;count.textContent=state?`${state.index+1} / ${state.total}`:`${i+1} / ${slides.length}`;tools?.changed();tellRemote();tellFollow();},onKey:key=>tools?.handle(key)});
    const host = el('section', { class: 'cv-show-web', dataset: { mode, showWeb: '' } }, ...(frame ? [frame] : []), status, pill);
    web = { url, html, host, frame, pill, mode, slow: 0, keep: !blocked && site.keep === true };
    if (web.keep) {
      // 너무 많이 켜 두지 않는다: 가장 오래된 것부터 닫는다.
      if (keptWeb.size >= KEEP_WEB_MAX) { const [oldKey, old] = keptWeb.entries().next().value; clearTimeout(old.slow); old.host.remove(); keptWeb.delete(oldKey); }
      keptWeb.set(key, web);
    }
    if (blocked) {
      host.dataset.blocked = '';
      status.append(el('b', { text: `${blocked}은(는) 다른 화면 안에 넣는 것을 막아 두었어요` }), el('span', { text: '새 창으로 열어 보여 주고, 이 창으로 돌아와 이어서 발표해요.' }),
        webKey([ic('screen'), el('span', { text: `${webHost(url)} 새 창으로 열기` })], '이 사이트를 새 창으로 열기', () => openSite(url), { webOpen: '' }));
    } else {
      status.append(el('span', { text: `${site.filename || webHost(url)} 여는 중…` }));
      const me = web;   // 켜 둔 사이트는 숨긴 동안에 다 열릴 수 있다: 지금 보이는 것이 아니라 이 사이트를 본다
      frame.addEventListener('load', () => { clearTimeout(me.slow); status.hidden = true; });
      // 오래 걸리면(또는 사이트가 막아 둔 곳이면) 새 창으로 여는 길을 알려 준다.
      web.slow = setTimeout(() => { if (!status.hidden) status.replaceChildren(el('span', { text: site.html ? 'HTML을 여는 중이에요. 파일에 필요한 그림과 코드가 함께 있는지 확인해 주세요.' : '사이트가 열리지 않으면 오른쪽 위의 새 창 단추로 열어요.' })); }, 10000);
      // 사이트 밖으로 마우스가 나오면 글쇠를 발표로 돌려받는다(사이트 안의 글쇠는 발표가 들을 수 없다).
      frame.addEventListener('mouseleave', takeKeys);
      paintWebPill();
    }
    overlay.insertBefore(host, stage.nextSibling);
  };
  // 장을 그리면 자리를 새로 센다: 앞 장으로 돌아오면(앞서 보이던 장이 있을 때) 모든 요소가 나온 채로 열린다(drawPage 의 playDesign still 과 같다).
  // 어느 길로 끝나든 함께 보기에 한 번 알린다.
  const draw = (dir = 0) => {
    steps = 0; still = dir < 0 && !!stage.firstElementChild;
    if (slides[i].id !== hereId) { backId = hereId; hereId = slides[i].id; }
    try { drawPage(dir); } finally { tellFollow(); }
  };
  const drawPage = (dir) => {
    pixel?.destroy();pixel=null;
    dropWeb();
    settle();
    parts?.stop({ freeze: true }); // 숨쉬던 조각도 보이던 자세에서 다음 장으로 잇는다
    tools?.changed();
    voice?.changed(i);         // 녹음 중이면 장이 바뀐 때를 적는다
    const design = slides[i];
    const ar=aspectOf(entries[i].record);
    overlay.style.setProperty('--cv-show-ratio',String(ar));
    const view = slideView(design, ar, 1920);
    remoteCueView=view;
    view.style.setProperty('--fe-card-radius', '0');
    shownDesigns.set(view, design);
    const old = stage.firstElementChild;
    count.textContent = `${i + 1} / ${slides.length}`;
    tellRemote();
    tellAudience();
    // 한바탕 장은 호스트가 판을 그릴 때만 활동 자리로 연다. 아니면(공용 온바탕) 표지(참여 주소 · 코드)를 보통 장처럼 보여 준다.
    if(design.activity&&(design.activity.kind!=='wall'||wallAction)){
      for(const n of [...stage.children])drop(n);film?.pause();for(const p of tube)p.pause();film=null;tube=[];markFilm();parts=null;
      still=false;   // 활동 장은 늘 처음 모습으로 연다
      const host=el('section',{class:'cv-show-activity',dataset:{pixelApp:''}});stage.append(host);
      // 한바탕: 판은 호스트가 그린다. 판 안의 단추를 눌러도 발표의 넘기기 글쇠는 그대로 듣는다(data-wall).
      if(design.activity.kind==='wall'){
        host.dataset.wall='';
        pixel=mountWall(host,{activity:design.activity,wallAction});
        ease(host,[{opacity:0},{opacity:1}],220);return;
      }
      // 퀴즈: 발표의 "다음"이 시작 → 정답 공개 → 순위를 먼저 넘긴다(go 가 pixel.step 을 먼저 부른다)
      if(design.activity.kind==='quiz'){
        host.dataset.quiz='';
        pixel=mountQuiz(host,{activity:design.activity,board:quizBoard,live:quizLive,aspect:ar,onSave:(page)=>insertResult(()=>page)});
        ease(host,[{opacity:0,transform:'scale(.965)'},{opacity:1,transform:'scale(1)'}],260);return;
      }
      const gai=design.activity.kind==='gai-app',activity=gai?{...design.activity,state:working.get(design.id)||design.activity.state}:{...design.activity,cells:working.get(design.id)||design.activity.cells};
      pixel=(gai?mountGaiApp:mountPixelArt)(host,{activity,onKey:appKey,onChange:value=>working.set(design.id,value),onSave:async cells=>{
        if(savingActivity||closed)return;
        savingActivity=true;
        try{
          const signature=JSON.stringify([design.id,cells]),prior=savedResults.get(signature);
          if(prior&&slides.some(p=>p.id===prior)){i=slides.findIndex(p=>p.id===prior);draw(1);return;}
          const source=entries.find(v=>v.page.id===design.id),record=source.record.id===O.record.id?{...O.record,slides:currentSlides(O)}:source.record;
          if(record.slides.length>=MAX_SLIDES)throw Error('이 활동의 저장 공간이 가득 찼어요. 이전 결과 쪽을 정리한 뒤 다시 저장해주세요.');
          const updated=gai?cleanGaiActivity({...design.activity,state:cells.state}):{...design.activity,cells:[...cells]},result=gai?gaiAppResult(updated,cells,aspectOf(record)):pixelArtResult(updated,cells,aspectOf(record),pixelArtImage(updated));
          result.origin={documentId:record.id,pageId:design.id,revision:record.revision};
          const next=record.slides.map(p=>p.id===design.id?{...p,activity:updated}:p),index=next.findIndex(p=>p.id===design.id);
          // 전체 자료의 쪽 순서는 숨긴 장까지 모두 넣어 저장한다(발표 목록은 숨긴 장을 빼고 보여 줄 뿐이다).
          next.splice(index+1,0,result);const ids=lessonPages(O).map(v=>v.page.id);ids.splice(ids.indexOf(design.id)+1,0,result.id);
          await commitActivityDocument(O,{...record,slides:next},ids,result.id,record.id===O.record.id?O.persistedRecord:record);
          working.set(design.id,gai?cells.state:[...cells]);savedResults.set(signature,result.id);
          if(gai&&cells.imageOmitted)toast('앱 화면 그림은 생략하고 답과 진행 상태를 저장했어요.');
          entries=showable();slides=entries.map(v=>cleanDesign(v.page,{keepSpaces:true}));i=slides.findIndex(p=>p.id===result.id);draw(1);
        }finally{savingActivity=false;}
      }});
      ease(host,[{opacity:0,transform:'scale(.965)'},{opacity:1,transform:'scale(1)'}],260);return;
    }
    if (design.web) mountWeb(design.web, design.id);
    liveWebBoxes(view);                       // 장 안의 웹사이트 상자: 그 자리에 실제 사이트(바로 누르고 쓴다. 상자 밖을 누르면 다음 장)
    liveBackdrops(view);                      // 움직이는 바탕: 장이 열린 때부터 코드가 순간마다 그린다(장을 떼면 저절로 멈춘다)
    liveLinks(view, goPlace());
    if (!dir || !old) {
      for (const n of [...stage.children]) drop(n);
      stage.append(view);
      parts = playDesign(view, design, { delay: 300 });          // 발표 화면이 뜬 뒤에 요소들이 나온다
      startFilm(view, design, 300);
      return;
    }
    stage.append(view);
    // 다음 장으로: 그 장의 전환 효과. 앞 장으로: 방금 보던 장이 들어올 때의 전환을 거꾸로.
    // 이어 움직이기는 두 장의 같은 요소를 짝지어야 하므로 두 장의 디자인을 함께 넘긴다.
    const turn = playTransition(old, view, dir > 0 ? design.tr : slides[i + 1]?.tr, dir, { from: shownDesigns.get(old), to: design, enters: dir > 0 });
    startFilm(view, design, turn.ms);
    if (turn.ms) {
      turning = turn;
      leaving = old;
      turn.done.then(() => { if (turning === turn) settle(); });
    } else {
      drop(old);
      ease(view, [{ opacity: 0, transform: `translateX(${dir * 4}%)` }, { opacity: 1, transform: 'none' }], 260);
    }
    parts = playDesign(view, design, { delay: turn.ms, still: dir < 0 });
  };
  let wheeling = false;   // 휠로 넘기는 중(마지막 장에서 휠을 더 굴려도 발표를 끝내지 않는다)
  const go = (step) => {
    if(htmlPresentation?.step(step,true))return;
    if(savingActivity)return;
    if(stepOpenQuestion(stage,step))return;
    if (step > 0 && pixel?.step?.()) return;   // 퀴즈 장: 시작 → 정답 공개 → 순위
    if (step < 0 && pixel?.back?.()) return;
    if (step > 0) {
      // 움직이는 중에 넘기면 그 움직임은 바로 끝낸다. 누를 때 나오는 것이 남아 있으면 그것부터 하나 나타나게 한다.
      settle();
      parts?.finish();
      // 누를 때 트는 바탕 영상이 기다리고 있으면 그것부터 튼다(PowerPoint 의 "클릭할 때"처럼 영상도 발표의 한 차례다).
      if (startWaitingFilm()) return;
      if (parts?.next()) { steps += 1; voice?.step(); tellFollow(); return; }        // 녹음 중이면 누른 때를 적는다(영상에서 그때 나온다)
      // 아직 틀지 않은 유튜브 영상이 있으면 그것을 튼다(영상도 발표의 한 차례다).
      const waiting = tube.find((p) => !p.started);
      if (waiting) { steps += 1; waiting.play(); tellFollow(); return; }
    }
    const to = i + step;
    if (to < 0) return;
    if (to >= slides.length) { if (!wheeling) close(); else if (wheeling === 'swipe') toast('마지막 장이에요.'); return; }      // 마지막 장에서 더 넘기면 끝난다(휠 · 손가락으로 밀어서는 끝내지 않는다: 실수로 끝나지 않게)
    // 글자 효과의 사라지는 움직임: 다음 장으로 넘기기 전에 효과 글이 한 번 사라진다(이어 움직이기 전환이면 건너뛴다).
    // 사라지는 동안 또 넘기면 기다리지 않고 바로 넘어간다.
    if (leavingLooks) { clearTimeout(leavingLooks); leavingLooks = 0; }
    else if (step > 0 && !morphs(slides[to]?.tr)) {
      const ms = leaveLooks(stage);
      if (ms) { leavingLooks = setTimeout(() => { leavingLooks = 0; if (i === to - step) { i = to; draw(step); } }, ms); return; }
    }
    i = to;
    draw(step);
  };
  // 번호·처음·끝·전체 보기로 그 쪽에 바로 간다(앞으로 가면 그 장의 전환으로, 뒤로 가면 거꾸로).
  const jump = (to) => {
    if(htmlPresentation?.go(to))return;
    if (savingActivity) return;
    if (leavingLooks) { clearTimeout(leavingLooks); leavingLooks = 0; }
    to = Math.max(0, Math.min(slides.length - 1, to));
    if (to === i) return;
    const dir = to > i ? 1 : -1;
    i = to;
    draw(dir);
  };
  // 앱 안을 누른 뒤에도 프레젠터(리모컨)의 넘기기 단추와 Esc 는 발표가 듣는다(앱이 그 글쇠를 쓰지 않았을 때 앱이 알려 준다).
  const appKey = (key) => { if (['PageDown', 'PageUp', 'Escape'].includes(key)) tools?.handle({ key, code: key }); };
  const onKey = (e) => {
    if (asking) return;      // 글쇠는 이름을 묻는 창의 것이다
    if(e.target?.closest?.('.ob-compare, .ob-study, .ob-cinema-steps'))return;
    if(e.target?.closest?.('[data-question-panel]') && ['Escape','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.key))return;
    // 앱·그림판 안에서 치는 글쇠는 앱의 것이다. 프레젠터의 넘기기(PageDown · PageUp)와 Esc 만 발표가 듣는다.
    if(e.target?.closest?.('.cv-show-activity:not([data-quiz]):not([data-wall])')&&!['Escape','PageDown','PageUp'].includes(e.key))return;
    // 발표 위에 호스트가 띄운 칸(GBE-AI Lab 투표 만들기 같은)의 글 칸에서 치는 글쇠는 그 칸의 것이다. 프레젠터의 넘기기와 Esc 만 발표가 듣는다.
    if (!['Escape', 'PageDown', 'PageUp'].includes(e.key) && e.target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    // 아래 막대의 단추에 초점이 있을 때 스페이스 · 엔터는 그 단추를 누르는 글쇠다(다음 장으로 넘기지 않는다).
    if ((e.key === ' ' || e.key === 'Enter') && e.target?.closest?.('.cv-show-key')) { e.stopPropagation(); return; }
    if ((e.key === ' ' || e.key === 'Enter') && e.target?.closest?.('[data-effect-trigger]')) return;
    if (e.key === 'Enter' && goNode(e.target)) { e.preventDefault(); e.stopPropagation(); followLink(goNode(e.target).dataset.go); return; }
    // 웹사이트를 둘러보는 중의 Esc 는 발표를 끝내지 않고 보기로 돌아간다.
    if (e.key === 'Escape' && web?.mode === 'use' && !web.html) { e.preventDefault(); e.stopPropagation(); webMode('view'); return; }
    // 유튜브를 틀었으면 스페이스 바는 멈추기 · 다시 틀기다(다음 장은 → · PageDown · 누르기).
    if (e.key === ' ' && tubeNow()) { e.preventDefault(); e.stopPropagation(); tubeNow().toggle(); return; }
    // 넘기기 · 번호로 가기 · 검은 화면 · 펜 · 전체 보기 · 발표자 화면 · K(영상) … 글쇠 약속은 show-keys.js 에 있다(HTML 수업과 같다).
    // V: 목소리 녹음 켜기 · 끄기
    if ((e.key === 'v' || e.key === 'V') && !e.ctrlKey && !e.metaKey && !e.altKey && voiceBtn) { e.preventDefault(); e.stopPropagation(); toggleVoice(); return; }
    if (!tools?.handle(e)) return;
    e.preventDefault();
    e.stopPropagation();          // 발표하는 동안에는 글쇠가 편집기로 가지 않게 한다
  };
  // 전체 화면이 풀리면 발표를 끝낸다(Esc 로 푼 것). 다만 발표자 화면을 열면 브라우저가 전체 화면을 풀 수 있으므로,
  // 그때는 창 안에서 이어 간다(F 로 다시 켠다).
  const onFull = () => {
    if (document.fullscreenElement === overlay) { overlay.dataset.full = '1'; return; }
    if (document.fullscreenElement || overlay.dataset.full !== '1') return;
    overlay.dataset.full = '0';
    // 발표자 화면 창을 열거나 카메라 · 마이크 허락을 묻는 동안 브라우저가 전체 화면을 풀 수 있다: 그때는 창 안에서 이어 간다(F 로 다시 켠다).
    // 녹음하는 중에도 끝내지 않는다(녹음을 잃지 않게. Esc 나 끝내기로 끝낸다).
    // 함께 보기 창이 화면을 잡고 있을 때(큰 QR 을 띄웠거나 방금 Esc 로 닫음)도 끝내지 않는다: 그 Esc 는 큰 QR 을 닫으려던 것이다.
    if (!tools?.presenting() && !tools?.camera() && !starting && !voice && !asking && !followHolds() && !went.away()) close();
  };
  function close() {
    if(savingActivity)return;
    closed=true;clearTimeout(leavingLooks);leavingLooks=0;pixel?.destroy();pixel=null;dropWeb();closeKeptWeb();
    try { remote?.close?.(); } catch (error) { console.warn(error); } remote = null;
    try { audience?.close?.(); } catch (error) { console.warn(error); } audience = null; quizListeners.clear();
    // 함께 보기는 끝내지 않는다: 통로만 닫고 열쇠는 이 탭에 남긴다(같은 자료의 발표를 다시 시작하면 이어서 켠다).
    try { follow?.close?.({ keep: true }); } catch (error) { console.warn(error); } follow = null; watchFollow(false);
    tools?.destroy();tools=null;
    settle();
    parts?.stop();parts=null;
    clearTimeout(filmTimer);
    clearTimeout(tubeTimer);
    film = null;
    tube = [];
    for (const n of [...stage.children]) drop(n);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', onFull);went.close();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    overlay.remove();
    O.htmlPresenting = false; syncHtmlWorkspace(O);
    document.body.classList.remove('modal-open');
    if(O.recoveryRequired){closeDesign(O);return;}
    if(rehearsed?.length)offerRehearsal(O,rehearsed);
    stopVoice();clearInterval(voiceTick);
    if(stopping.length)Promise.all(stopping).then(()=>{if(takes.length)offerVoice(O,takes,entries.map((v)=>v.page.id));});
  }
  const overlay = el('div', { class: `cv-show${slides.some(page=>page.activity)?' cv-show-lesson':''}`, role: 'dialog', 'aria-label': '발표 화면', tabindex: '-1', onClick: e => {if(tools?.claimClick(e)||went.again(e))return;const link=goNode(e.target,e);if(link){followLink(link.dataset.go,e);return;}if(!e.composedPath().some(n=>n.classList?.contains('cv-show-activity')))go(1);} },
    stage,
    el('div', { class: 'cv-show-bar' }, btn(ic('left'), '앞 장', () => go(-1)), count, btn(ic('right'), '다음 장', () => go(1)), filmBtn));
  overlay.style.setProperty('--cv-show-ratio', String(aspect));
  tools = createShowTools(overlay, {
    total: () => slides.length, index: () => i, next: () => go(1), prev: () => go(-1), go: jump, close, video: toggleFilm,
    swipe: (step) => { wheeling = 'swipe'; try { go(step); } finally { wheeling = false; } },
    ratio: (k) => aspectOf(entries[k].record),
    thumb: (k) => slideView(slides[k], aspectOf(entries[k].record), 480),
    preview: (k) => slideView(slides[k], aspectOf(entries[k].record), 960),
    pageId:k=>slides[k].id,
    sourcePage:k=>entries[k].page.source?.pageNumber,
    compareAllowed:k=>!slides[k].activity && !slides[k].items?.some(it=>questionEffect(it.effect)),
    notes: (k) => slides[k]?.notes || '',
    // 주제: 숨긴 장에서 시작한 주제는 그다음 보이는 장으로 넘긴다.
    topic: (k) => shownTopics(lessonPages(O).map((v) => v.page)).get(entries[k]?.page.id) || '',
    label: (k) => (slides[k]?.activity ? '활동' : entries[k]?.page.source?.kind === 'result' ? '결과' : ''),
    // 자동 넘기기: 리허설로 잰 시간(없으면 기본) · 누를 때 나오는 걸음 수. 리허설: 잰 시간을 발표가 끝난 뒤 저장할지 묻는다.
    dwell: (k) => slides[k]?.dur,
    // 증발과 응결은 끝까지 보인 뒤에 다음 걸음으로 넘어간다(리허설로 잰 시간이 있으면 그 시간을 따른다).
    least: (k) => (slides[k]?.pa===WATER_PHASE && !slides[k].dur ? WATER_TIME+1000 : 0),
    steps: (k) => (slides[k] && !slides[k].activity ? planMotion(slides[k]).beats.length : 0),
    waitForTeacher: k=>!!slides[k]?.activity?.photoStudy || slides[k]?.items?.some(it=>questionEffect(it.effect)||steppedEffect(it.effect)),
    saveTimes: (seconds) => { rehearsed = entries.map((v, k) => [v.page.id, seconds[k]]).filter(([, s]) => s != null); },
    title: O.record.name, notify: toast, keyClass: 'cv-show-key', stateChanged: tellRemote,
    ...(htmlDeck?{total:()=>htmlPresentation?.state?.total||1,index:()=>htmlPresentation?.state?.index||0,
      ratio:()=>aspectOf(entries[0].record),thumb:()=>slideView(slides[0],aspectOf(entries[0].record),480),preview:()=>slideView(slides[0],aspectOf(entries[0].record),960),
      pageId:k=>slides[0].id+':'+k,sourcePage:()=>undefined,notes:k=>htmlPresentation?.state?.cues[k]?.notes??(k===htmlPresentation?.state?.index?htmlPresentation.state.notes:''),
      topic:()=>'',label:()=>'',dwell:()=>undefined,steps:()=>0,waitForTeacher:()=>true,compareAllowed:()=>false}:{}),
  });
  // 좁은 화면(휴대폰)에서는 막대가 여러 줄로 커져 장을 가리지 않게 이 단추들의 글자를 숨기고 그림만 둔다(app.css 의 .cv-show-word).
  const word = (text) => el('span', { class: 'cv-show-word', text });
  const remoteBtn = showRemote ? btn([ic('screen'), word('휴대폰 리모컨')], '휴대폰으로 장 넘기기(QR 을 찍어요)', openRemote) : null;
  if (remoteBtn) remoteBtn.dataset.showRemote = '';
  const followBtn = showFollow ? btn([ic('link'), word('함께 보기')], '참가자 휴대폰이 발표를 따라와요(QR 을 찍어요)', () => openFollow()) : null;
  if (followBtn) { followBtn.dataset.showFollow = ''; followBtn.setAttribute('aria-pressed', 'false'); }
  const audienceBtn = showAudience ? btn([ic('people'), word('질문 · 반응')], '학생이 QR 로 반응 · 질문을 보내요', openAudience) : null;
  // 녹음: 이 브라우저가 녹음할 수 있고 저장할 그림이 있을 때만(발표를 끝내면 장마다 저장할지 묻는다).
  const voiceBtn = canRecordVoice() ? btn([ic('record'), word('녹음')], '목소리 녹음하며 발표: 영상으로 내려받으면 목소리가 함께 들어가요 (V)', toggleVoice) : null;
  if (voiceBtn) { voiceBtn.dataset.showVoice = ''; voiceBtn.setAttribute('aria-pressed', 'false'); }
  overlay.append(voiceBadge);
  if (audienceBtn) audienceBtn.dataset.showAudience = '';
  overlay.querySelector('.cv-show-bar').append(...tools.buttons, ...(voiceBtn ? [voiceBtn] : []), ...(remoteBtn ? [remoteBtn] : []), ...(followBtn ? [followBtn] : []), ...(audienceBtn ? [audienceBtn] : []), btn([ic('close'), word('끝내기')], '발표 끝내기 (Esc)', close));
  overlay.addEventListener('pointermove', takeKeys);       // 웹사이트를 조작하다 마우스가 사이트 밖으로 나오면 글쇠를 돌려받는다
  O.htmlPresenting = true; O.htmlWorkspace?.destroy(); // 발표 뒤에서 같은 HTML의 소리와 동작이 겹치지 않게 한다.
  document.body.append(overlay);
  document.body.classList.add('modal-open');
  draw();
  // 이 탭에서 이 자료의 함께 보기를 켜 두었으면(발표를 Esc 로 끝냈어도) 창 없이 다시 켠다.
  if (showFollow) { let saved = false; try { saved = showFollow.saved?.(followDesignId()) === true; } catch { saved = false; } if (saved) openFollow(true); }
  document.addEventListener('keydown', onKey, true);
  // 마우스 휠: 아래로 굴리면 다음, 위로 굴리면 앞(PowerPoint 처럼). 화살표 글쇠와 같은 길(전체 보기 · 비교 · 펜도 같다)로 넘긴다.
  // 마우스는 한 칸에 한 차례. 트랙패드처럼 잘게 잇따르는 신호는 모아서 한 차례로 치고, 손을 뗀 뒤(잠깐 조용해진 뒤)에 다음 차례를 받는다.
  // 스크롤할 수 있는 칸(전체 보기 목록 · 노트 등) 안에서는 그 칸이 굴러가고, 앱 · 둘러보는 사이트 안에서는 휠이 그것의 것이다.
  let wheelSum = 0, wheelLock = 0, wheelQuiet = 0;
  overlay.addEventListener('wheel', (e) => {
    if (e.ctrlKey || closed) return;                                   // Ctrl+휠은 확대
    const path = e.composedPath();
    if (path.some((n) => n.classList?.contains('cv-show-activity') || n.classList?.contains('ob-compare') || n.dataset?.questionPanel !== undefined)) return;
    for (const n of path) {
      if (n === overlay) break;
      if (n instanceof Element && n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return;
    }
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    const dy = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit;
    clearTimeout(wheelQuiet);
    wheelQuiet = setTimeout(() => { wheelLock = 0; wheelSum = 0; }, 200);
    const now = performance.now();
    // 넘긴 뒤에는 조용해질 때까지 기다린다. 다만 마우스 휠의 또렷한 한 칸(큰 값)은 0.35초가 지나면 다음 차례로 받는다.
    if (wheelLock && !(Math.abs(dy) >= 50 && now - wheelLock > 350)) return;
    if (Math.sign(dy) !== Math.sign(wheelSum)) wheelSum = 0;
    wheelSum += dy;
    if (Math.abs(wheelSum) < 30) return;
    const forward = wheelSum > 0;
    wheelSum = 0; wheelLock = now;
    const key = forward ? 'ArrowRight' : 'ArrowLeft';
    wheeling = true;
    try { tools?.handle({ key, code: key, target: overlay, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false }); }
    finally { wheeling = false; }
  }, { passive: false });
  overlay.focus({ preventScroll: true });
  // 화면 가득 채워 본다(막힌 곳에서는 창 안에서 보여 준다).
  document.addEventListener('fullscreenchange', onFull);
  if (overlay.requestFullscreen) {
    overlay.requestFullscreen().then(() => { overlay.dataset.full = '1'; }).catch(() => {});
  }
}

function markRatio(O, shapes) {
  // 그림 칸은 이 비율로 남은 자리에 꼭 맞게 커진다(app.css 의 .cv-canvas).
  const aspect = aspectOf(O.record);
  const ratio = canvasRatioOf(O.record);
  if (O.ratioLabel) {
    O.ratioLabel.hidden = O.record.source?.kind !== 'pptx' && ratio.preset !== null;
    O.ratioLabel.textContent = ratio.label;
    O.ratioLabel.dataset.ratio = ratio.id;
    O.ratioLabel.classList.toggle('on', ratio.preset === null);
    O.ratioLabel.setAttribute('aria-current', String(ratio.preset === null));
    const source = O.record.originalSize;
    O.ratioLabel.title = ratio.original && source?.unit === 'emu'
      ? `원본 슬라이드 크기 ${Number((source.width / 360000).toFixed(3))} × ${Number((source.height / 360000).toFixed(3))}cm`
      : '저장된 슬라이드 크기의 정확한 가로·세로 비율이에요.';
  }
  O.shell?.style.setProperty('--cv-aspect', String(aspect));
  if (O.shell) O.shell.dataset.shape = aspect >= 1.3 ? 'wide' : aspect < 0.7 ? 'tall' : 'even';       // 옆 칸의 템플릿 줄 수를 정한다(app.css)
  for (const b of shapes.querySelectorAll('.cv-shape')) {
    const on = ratio.preset === b.dataset.ratio;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}
// '가로' → '로', '정사각형' → '으로' (받침이 있으면 '으로'. ㄹ 받침은 '로')
function toParticle(word) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return '(으)로';
  const last = code % 28;
  return last === 0 || last === 8 ? '로' : '으로';
}
const shapeOf = (O) => ({ ratio: O.record.ratio, size: O.record.size });
/** 자료의 모양을 { ratio, size } 로 적고 화면과 설정을 그 모양에 맞춘다. 장은 부르는 곳이 바꾼다. */
function takeShape(O, shape) {
  Object.assign(O.record, shape);
  configure({ aspect: aspectOf(O.record), sheet: sheetOf(O.record) });
  markRatio(O, O.shapes);
}
// 그림의 모양을 바꾼다. 놓아 둔 것이 있으면 어떻게 맞출지 먼저 묻는다(파워포인트에서 슬라이드 크기를 바꿀 때처럼).
//   layout: 틀에서 온 장을 새 모양의 틀 자리로 다시 놓는다(refit.js) · fit: 통째로 줄여 넣는다 · keep: 크기는 그대로 두고 자리만 옮긴다
// 모양만 이어서 바꾸면 거칠 때마다 작아지거나 어긋나므로, 고치기 전까지는 처음 모습(O.reshaped: 바꾼 결과 made 와 처음의 aspect, slides)에서 다시 맞춘다.
function setRatio(O, id) {
  const r = ratioOf(id);
  if (O.closed || r.id === O.record.ratio || videoBusy(O)) return;
  const base = O.slides, last = currentSlides(O), first = O.reshaped && sameSlides(O.reshaped.made, last) ? O.reshaped : null;
  const slides = first ? last.map((d, i) => ({ ...d, items: first.slides[i].items })) : last;
  const [width, height] = r.id.split(':').map(Number), now = settings().aspect, from = first ? first.aspect : now, to = r.aspect;
  // 틀의 배치와 크기의 한도가 설정의 모양을 따르므로, 셈하는 동안만 그 모양으로 바꿔 놓는다
  const inShape = (aspect, run) => { configure({ aspect }); try { return run(); } finally { configure({ aspect: now }); } }, inNew = (run) => inShape(to, run);
  const fit = (items, mine) => fitRooms(fitTables(items, to, mine), to, mine);
  const remake = (how, slides, sources) => inNew(() => reseatMarks(how === 'layout' ? refitDeck(slides, sources, from, to, fit) : slides.map((d) => ({ ...d, items: fitRooms(reshapeItems(d.items, from, to, { fit: how === 'fit' }), to, shaped) })), slides, from, to));
  const apply = (next) => {
    const before = { ...deckState(O), shape: shapeOf(O), reshaped: O.reshaped };
    keepStack(O);
    takeShape(O, { ratio: r.id, size: { width, height, unit: 'px' } });
    O.slides = next;
    O.reshaped = { made: next.slice(), slides, aspect: from };
    showSlide(O);
    if (next.some((d) => d.items.length)) noteUndo(O, { t: 'deck', doc: O.record.id, before, after: { ...deckState(O), shape: shapeOf(O), reshaped: O.reshaped } });
    slideIn(stageCard(O));
    renderStrip(O);
    touched(O);
  };
  const many = slides.length > 1;
  if (!slides.some((d) => d.items.length) || (first && from === to)) { apply(slides); return; }
  const sources = plansFor(to) ? inShape(from, () => sourcesOf(slides)) : [], loose = slides.filter((d, i) => !sources[i] && d.items.length).length;
  // 결과를 미리 그려 본다
  const made = [...(sources.some(Boolean) ? ['layout'] : []), 'fit', 'keep'].map((how) => {
    const next = remake(how, slides, sources), { bg, items } = next[O.at];
    return { how, next, view: inNew(() => fitView(designView({ bg, items }), to)) };
  });
  // 결과가 모두 똑같으면(예: 가운데에 하나만 있을 때) 묻지 않는다. 여러 장이면 다른 장에서는 다를 수 있으니 묻는다
  if (!many && made.every((m) => JSON.stringify(m.next) === JSON.stringify(made[0].next))) { apply(made[0].next); return; }
  const smaller = to > from;       // 더 납작해진다: 통째로 맞추면 요소가 작아진다
  const texts = {
    layout: ['틀에 맞게 다시 놓기', `이 틀을 새 모양으로 다시 짜요. 고친 글과 사진은 그대로 옮겨요.${loose ? ` 틀에서 온 장이 아니거나 많이 바뀐 ${loose}장은 통째로 맞춰요.` : ''}`],
    fit: ['통째로 맞추기', smaller ? '지금 그림을 그대로 줄여서 새 모양 안에 넣어요. 겹치거나 잘리지 않아요.' : '지금 배치를 그대로 가운데에 놓아요. 위아래에 빈 곳이 생겨요.'],
    keep: ['크기는 그대로', '글과 그림의 크기는 그대로 두고, 자리만 새 모양에 맞게 옮겨요.'],
  };
  let open = true;
  const choose = async (m, button) => {
    if (button.closest('[aria-busy]')) return;
    let next = m.next;
    if (m.how === 'layout') {
      // 새 모양의 틀 그림을 자료 안에 담고, 글꼴을 받은 뒤 고친 제목과 표의 크기를 다시 맞춘다
      const box = button.parentElement;
      box.setAttribute('aria-busy', 'true');
      try {
        const items = next.flatMap((d) => d.items);
        await settings().readyLayout?.(items);
        await loadFonts(items.filter((it) => it.t === 'table' || it.room).map((it) => it.font));
      } catch (error) { console.warn(error); toast('틀의 그림을 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', 4500); return; } finally { box.removeAttribute('aria-busy'); }
      if (!open || O.closed || S.open !== O) return;
      next = remake(m.how, slides, sources);
    }
    // 창을 보는 사이에 같이 고치는 사람이 장을 바꾸었으면 덮어쓰지 않는다
    if (O.slides !== base) { closeModal(); toast('같이 고치는 사람이 방금 장을 바꿨어요. 모양을 다시 골라 주세요.', 4500); return; }
    closeModal();
    if (!O.closed) apply(next);
  };
  openModal(el('div', { class: 'cv-fit-ask' },
    el('h2', { text: `그림의 모양을 "${r.name}"${toParticle(r.name)} 바꿔요` }),
    el('p', { class: 'muted', text: `${many ? `${slides.length}장 모두 바뀌어요(아래는 지금 장).` : '놓아 둔 것들을 어떻게 할까요?'} ${undoOn(O)
      ? `바꾼 뒤에 마음에 안 들면 실행 취소로 ${many ? '한 번에 ' : ''}되돌릴 수 있어요.` : '같이 고치는 중에는 실행 취소로 되돌릴 수 없으니, 마음에 안 들면 예전 모양을 다시 골라요.'}` }),
    el('div', { class: `cv-fits${made.length > 2 ? ' three' : ''}` }, ...made.map((m) => el('button', {
      class: 'cv-fit', type: 'button', dataset: { fit: m.how }, onClick: (e) => { void choose(m, e.currentTarget); },
    }, el('span', { class: 'cv-fit-view', 'aria-hidden': 'true' }, m.view), el('b', { text: texts[m.how][0] }), el('small', { text: texts[m.how][1] })))),
    el('div', { class: 'row cv-fit-foot' }, el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '그만두기'))), { wide: made.length > 2, onClose: () => { open = false; } });
}

function setStatus(O, text, cls = '') {
  if (S.open !== O) return;
  O.status.textContent = text;
  O.status.title = text;
  O.status.className = `cv-status ${cls}`.trim();
  // 빨간 띠는 저장에 성공할 때까지 그대로 둔다(고칠 때마다 숨겼다 보였다 하면 그림 칸의 크기가 흔들린다).
  O.alertTools.hidden = O.localOk !== false;
  if (cls === 'bad') { O.alertText.textContent = text; O.alert.hidden = false; }
  else if (cls === 'ok') { O.alertText.textContent = ''; O.alert.hidden = true; }
}
function touched(O) {
  if (O.closed||O.recoveryRequired) return;
  if (keepNumbers(O)) renderStrip(O);
  syncHtmlWorkspace(O);
  O.co?.changed();                       // 같이 고치는 중이면 고친 것을 조금 모았다가 나눈다
  clearTimeout(O.thumbTimer);
  O.thumbTimer = setTimeout(() => refreshThumb(O), 300);
  O.dirty = true;
  setStatus(O, '꾸미는 중…', 'busy');
  clearTimeout(O.timer);
  O.timer = setTimeout(() => save(O), SAVE_DELAY);
}
async function save(O, { preserveBlank = false, leaving = false } = {}) {
  clearTimeout(O.timer);
  O.timer = 0;
  if(O.recoveryRequired)return true; // The fixed receipt must never overwrite a conflicting draft.
  if (!O.dirty || O.closed) return true;       // 닫은 뒤에는 저장하지 않는다(치운 편집기는 빈 그림을 돌려준다)
  const slides = currentSlides(O);
  // 올린 파일 목록도 함께 적는다(편집기가 들고 있는 목록 + 다른 장에서 쓰는 사진).
  // 고친 때는 앞의 판보다 늘 늦다: 시계가 빠른 다른 기기에서 온 것을 고쳐도 옛것으로 보이지 않게(앞의 저장이 아직 적히는 중이면 그것보다도 늦다).
  // 그때는 조금씩 다르게 더한다. 두 기기가 똑같이 1 을 더하면 서로 다른 글이 같은 판으로 보여 한쪽이 덮인다.
  const next = Math.floor(Math.max(O.persistedRecord?.updatedAt || 0, O.stamped || 0)) + 1, now = Date.now();
  O.stamped = now >= next ? now : next + Math.floor(Math.random() * 1000);
  const record = { ...O.record, revision: ++O.record.revision, slides, uploads: libraryOf(O.editor.getUploads().map((u) => u.url), slides), updatedAt: O.stamped, synced: false };
  // 아직 아무것도 놓지 않은 새 그림은 저장하지 않는다(빈 그림이 목록에 쌓이지 않게).
  if (!preserveBlank && !O.aiDraft && !O.saved && isBlank(record)) { O.dirty = false; setStatus(O, '꾸미기 시작하면 저절로 저장돼요'); return true; }
  O.dirty = false;
  // 창을 떠나는 중이면 이 기기의 저장소(IndexedDB)가 쓰기를 마치기 전에 창이 사라질 수 있다.
  // 그래서 곧바로 적히는 localStorage 에도 임시본을 남기고, 다음에 열 때 적히지 않았으면 되살린다(leave-drafts.js).
  if (leaving) O.drafted = keepDraft(O, record);
  let ok = true;
  let kept = record;
  // 다른 곳에서 고친 새것이 있으면 그것을 사본으로 남긴 다음에 적는다. 남기지 못하면 적지 않는다(저장하지 못한 것으로 알린다). O.putting · O.persistedRecord 도 여기서 바뀐다.
  try {
    kept = await places.write(O, record);
    O.saved = true;
    askToKeep();
    drafts.drop(kept.id, kept.updatedAt);
    rememberOpen(O);
  } catch (ex) {
    console.error(ex);
    ok = false;
  }
  O.localOk = ok;                              // 이 기기에 적혔는지(영상 파일을 정리해도 되는지 볼 때 쓴다)
  if (ok) {
    O.assist?.saved?.();
    upsert(kept);
    if (accountFor(kept)) pusher.queue(kept);
    shareSaved(kept);   // 공유 링크가 있으면 호스트가 고친 것을 링크에도 반영한다
    if (!O.dirty) setStatus(O, accountFor(kept) ? '이 기기에 저장했어요 · 계정에 올리는 중…' : '이 기기에 저장했어요', 'ok');
    keepVersion(kept, 'auto', { gap: HISTORY_GAP });   // 고치는 동안 10분마다 판 하나
    return true;
  }
  O.dirty = true;
  setStatus(O, `저장하지 못했어요. 이 창을 닫으면 방금 고친 것이 사라져요. 온바탕 파일로 받아 두고, 기기의 저장 공간을 비워 주세요.${trashHint()}`, 'bad');
  return false;
}
async function saveAgain(O) {
  if (S.open !== O || O.closed || O.leaving || app.inert || moving) return;
  if (O.putting) await O.putting;              // 저절로 걸린 저장이 끝나야 저장했는지 안다
  if (S.open !== O || O.closed) return;
  if (await save(O) && O.localOk !== false) toast('이제 저장했어요.');
  else toast('아직 저장하지 못했어요. 온바탕 파일로 받아 두면 안전해요.', 4500);
}
/** 창을 닫으면 잃는 것이 있는가: 이 기기에 적지 못한 것, 또는 아직 계정에 올리는 중인 것(다른 기기에서 이어 쓰면 옛것이 보인다).
 *  들여 쓰는 화면(embed)은 부른 쪽이 스스로 새로 고치기도 하므로 계정 때문에는 묻지 않는다. */
const loseOnLeave = (O) => !!O && !O.closed && (O.localOk === false || (!embedMode && accountFor(O.record) && !!pusher?.holds(O.record.id) && O.accountOk !== false));
function askBeforeLeaving(event) {
  const O = S.open;
  if (!O) return;
  const unsent = !embedMode && O.dirty && accountFor(O.record) && O.accountOk !== false;      // 방금 고쳐 아직 올리기 전
  flush();                                      // 묻는 동안에도 저장은 이어진다
  // 다른 곳의 것을 사본으로 남기느라 줄을 선 저장이 아직 끝나지 않았는데 임시본도 남기지 못했다(그림이 너무 크다): 지금 닫으면 방금 쓴 글이 사라진다
  const queued = !!O.queued && !O.drafted;
  if (!unsent && !queued && !loseOnLeave(O)) return;
  event.preventDefault();
  event.returnValue = '';                        // 글은 브라우저가 정한다("사이트에서 나가시겠습니까?")
}
// 저장 공간이 모자랄 때 브라우저가 이 기기의 자료를 먼저 지우지 않게 부탁한다. 자료를 처음 저장한 뒤 한 번만. 파이어폭스는 창을 띄워 물으므로 부탁하지 않는다.
let keepAsked = false;
function askToKeep() {
  if (keepAsked || /firefox/i.test(navigator.userAgent)) return;
  keepAsked = true;
  Promise.resolve(navigator.storage?.persisted?.()).then((kept) => (kept ? null : navigator.storage?.persist?.())).catch(() => { /* 부탁하지 못해도 저장은 그대로 한다 */ });
}
/** 꾸미던 것을 저장하고 편집기를 치운다. 저장했으면 true. */
async function leaveEditor(O, { requireSaved = false, waitForSync = false, tidy = true } = {}) {
  app.inert = O.going = true;                    // 나가는 동안에는 더 고치지 못하게 한다(그때 고친 것은 저장되지 않는다)
  if (O.putting) await O.putting;                // 저절로 걸린 저장이 아직 끝나지 않았으면 기다린다(끝난 뒤에 결과를 본다)
  let ok = await save(O);
  if (O.dirty) ok = await save(O);               // 저장하는 사이에 더 바뀐 것
  if (requireSaved && (!ok || O.dirty || O.localOk === false)) {
    app.inert = O.going = false;
    return false;
  }
  // 영상을 빼거나 바꿔서 이제 쓰지 않는 영상 파일을 이 기기에서 지운다(나가면 실행 취소로 되살릴 수 없다).
  // 지금 모습이 이 기기에 적힌 것이 확실할 때에만 지운다. 적히지 못했으면 예전 모습의 그림이 남아 있고,
  // 그 그림은 지우려던 영상을 아직 쓰고 있을 수 있다.
  if (tidy && ok && !O.dirty && O.localOk !== false) { await tidyVideos(O.record.id, currentSlides(O)); await tidyVoices(O.record.id, currentSlides(O)); }
  if (O.co) { O.coLeaving = true; O.co.close(); }   // 같이 고치기: 시작한 사람은 끝내고, 들어온 사람은 나간다
  O.coAway?.();
  clearTimeout(O.coStrip);
  O.closed = true;
  forgetOpen();
  O.activityConfig?.remove();O.activityConfig=null;
  O.materialLoading?.dispose();
  O.stripDrag?.destroy();
  O.tray?.destroy();
  O.workspace?.destroy();
  O.canvasView?.destroy();
  O.htmlWorkspace?.destroy();
  O.assist?.destroy();O.assist=null;
  O.aiProgress?.destroy();
  if (accountFor(O.record)) {
    const uploading = pusher.flush(O.record.id);
    if (waitForSync) await uploading;            // 바깥 화면으로 가면 이 앱이 닫히므로 올리기까지 기다린다
  }
  clearTimeout(O.timer);
  clearTimeout(O.thumbTimer);
  closeModal();
  O.editor.destroy();
  S.open = null;
  app.inert = false;
  if (O.twinNote) toast(O.twinNote, 8000);     // 나가면서 저장하다 사본을 남겼으면 띠를 읽을 틈이 없었다
  return ok;
}
/**
 * 그 그림(designId)에 딸린 영상 파일 가운데 이제 아무 데서도 쓰지 않는 것을 이 기기에서 지운다.
 * slides: 그 그림의 지금 슬라이드들(그림을 지웠으면 빈 목록) · more: 그 밖에 살펴볼 열쇠들(지운 그림이 쓰던 것).
 * 이 기기의 다른 그림이나 휴지통의 그림이 쓰는 파일은 지우지 않는다. 다른 그림들을 읽지 못했으면 아무것도 지우지 않는다.
 */
/** 그 그림에 딸린 녹음 파일 가운데 이제 아무 장도 쓰지 않는 것을 이 기기에서 지운다(다시 녹음했거나 지운 녹음 · 지운 그림). 규칙은 영상 파일과 같다. */
async function tidyVoices(designId, slides, more = []) {
  try {
    const files = await listVoices();
    if (!files.some((f) => f.design === designId) && !more.length) return;
    const others = [...(await listCards()), ...(S.list || [])].filter((r) => r.id !== designId);
    const gone = unusedVideos(files, designId, [...deckVoices(slides), ...others.flatMap(voicesOf), ...(await listTrash()).flatMap((r) => r.voices)], more);
    if (gone.length) await removeVoices(gone);
  } catch (ex) {
    console.warn(ex);
  }
}
async function tidyVideos(designId, slides, more = []) {
  try {
    const files = await listVideos();
    if (!files.some((f) => f.design === designId) && !more.length) return;
    const others = [...(await listCards()), ...(S.list || [])].filter((r) => r.id !== designId);
    const gone = unusedVideos(files, designId, [...deckVideos(slides), ...others.flatMap(videosOf), ...(await listTrash()).flatMap((r) => r.videos)], more);
    if (!gone.length) return;
    await removeVideos(gone);
    for (const key of gone) dropScene(key);
  } catch (ex) {
    console.warn(ex);
  }
}
async function closeToHost(O, btn) {
  if (!onBrandClick || O.closed || O.leaving || moving || videoBusy(O)) return;
  O.leaving = true;
  btn.disabled = true;
  try {
    if (!await leaveEditor(O, { requireSaved: true, waitForSync: true })) {
      toast(`저장하지 못해 이동하지 않았어요. 그림을 내려받거나 저장 공간을 확인해주세요.${trashHint()}`, 5000);
      return;
    }
    onBrandClick();
  } finally {
    O.leaving = false;
    btn.disabled = false;
    app.inert = false;
  }
}

/** Import navigation is opt-in. Keep the existing editor intact until local and
 * account persistence have both succeeded; never drop a new blank drawing. */
/** 이 기기에만 바로 저장한다(계정에 올리기는 save 가 뒤에서 줄 세운다). 장 · 파트를 넘길 때처럼 빨라야 하는 곳에서 쓴다. */
async function persistLocal(O) {
  if (O.putting) await O.putting;
  if (O.closed || S.open !== O) throw new Error('EDITOR_BUSY');
  if (!O.saved) O.dirty = true;
  if (!O.dirty) return;
  let ok = await save(O, {preserveBlank: true});
  if (O.dirty) ok = await save(O, {preserveBlank: true});
  if (!ok || O.dirty || O.localOk === false) throw new Error('EDITOR_SAVE_FAILED');
}
async function persistEditorAction(O) {
  if (O.putting) await O.putting;
  if (O.closed || S.open !== O) throw new Error('EDITOR_BUSY');
  if (!O.saved) O.dirty = true;
  let ok = await save(O, {preserveBlank: true});
  if (O.dirty) ok = await save(O, {preserveBlank: true});
  if (!ok || O.dirty || O.localOk === false) throw new Error('EDITOR_SAVE_FAILED');
  const saved = await getDesign(O.record.id);
  if (!saved) throw new Error('DOCUMENT_NOT_FOUND');
  if (accountFor(saved)) {
    // Background flush absorbs errors; observe this exact saved revision's result.
    await pusher.flush(saved.id);
    O.accountOk = null; pusher.queue(saved); await pusher.flush(saved.id);
    if (O.accountOk !== true) throw new Error('EDITOR_SYNC_FAILED');
  }
  if (O.closed || S.open !== O) throw new Error('EDITOR_BUSY');
  return saved;
}

async function saveMaterialFromEditor(O) {
  if (!materialAction || S.open !== O || O.closed || O.inlineImport || O.leaving || moving || app.inert || hostFlush || videoBusy(O)) return;
  try { if (materialAction.accepts && !materialAction.accepts(O.record)) return; } catch { return; }
  const focus = app.contains(document.activeElement) ? document.activeElement : null;
  O.leaving = true; app.inert = true;
  try {
    await persistEditorAction(O);
    await materialAction.open({designId: O.record.id, slideIndex: O.at});
    // The host may have committed a new fixed revision. Refresh only the rail
    // context so the next reorder uses that revision without clearing undo.
    if(S.open===O&&!O.closed)await loadMaterialNavigation(O);
  } catch (error) {
    const note = error?.message === 'EDITOR_SYNC_FAILED'
      ? '계정에 올리지 못했어요. 이 기기의 그림은 저장했고, 전체 자료 저장은 진행하지 않았어요.'
      : '전체 자료에 저장하지 못했어요. 현재 그림은 그대로 있으니 저장 상태를 확인하고 다시 시도해주세요.';
    if (S.open === O && !O.closed) setStatus(O, note, 'bad');
    toast(note, 5000);
  } finally {
    O.leaving = false;
    if (S.open === O && !O.closed) {
      app.inert = false;
      const target = focus?.isConnected ? focus : O.shell.querySelector('[data-material-action]');
      if (target && document.activeElement === document.body && document.hasFocus()) {
        try { target.focus({preventScroll: true}); } catch { /* Keep the save result. */ }
      }
    }
  }
}

async function importFromEditor(O) {
  if (!importAction?.editorLabel || S.open !== O || O.closed || O.inlineImport || O.leaving || moving || app.inert || hostFlush || videoBusy(O)) return;
  const context = { from: 'editor', designId: O.record.id, slideIndex: O.at };
  const previousFocus = app.contains(document.activeElement) ? document.activeElement : null;
  let left = false, restored = false;
  O.leaving = true; app.inert = true;
  try {
    const saved = await persistEditorAction(O);
    if (importAction.editorMode === 'inline') {
      await openInlineImport(O, context);
      return;
    }
    if (!await leaveEditor(O, { requireSaved: true })) throw new Error('EDITOR_SAVE_FAILED');
    left = true;
    try { S.list = await listCards(); } catch { upsert(saved); }
    S.phase = 'home'; render();
    await importAction.open(context);
  } catch (error) {
    if (left && !S.open && !moving && S.phase === 'home') {
      try { await openSavedDesign(context.designId, { slideIndex: context.slideIndex, tab: 'upload' }); restored = true; }
      catch { /* The persisted drawing remains in the home library for recovery. */ }
    }
    const note = error?.message === 'EDITOR_SYNC_FAILED'
      ? '계정에 올리지 못했어요. 이 기기의 그림은 저장했고, 편집 화면을 유지했어요. 다시 시도해주세요.'
      : left ? restored ? '가져오기 화면을 열지 못했어요. 저장한 그림으로 돌아왔어요.' : '가져오기 화면을 열지 못했어요. 그림은 내 그림에 저장돼 있어요.'
      : '지금 그림을 저장하지 못해 가져오기로 이동하지 않았어요. 다시 시도해주세요.';
    if (S.open === O) setStatus(O, note, 'bad');
    toast(note, 5000);
  } finally {
    O.leaving = false;
    if (S.open === O && !O.closed) {
      app.inert = false;
      if (previousFocus?.isConnected && document.activeElement === document.body && document.hasFocus()) {
        try { previousFocus.focus({ preventScroll: true }); } catch { /* Preserve the persistence result. */ }
      }
    }
  }
}

/** The host owns conversion; the editor owns its shell and the saved drawing.
 * No navigation/home render occurs while a host imports inside My materials. */
/** 가져온 그림을 적는다. 이 기기에 있던 것은 버전 기록에 남기고 덮는다(그 그림을 열어 둔 다른 창이 있으면 거기서 저장한 글이 들어 있다). */
const putBridged = (record) => places.replace(record);
// GBE-AI Lab 계정으로 이어 쓰기(공용 온바탕): 첫 화면에서만. 가져오면 첫 화면 목록을 다시 읽는다.
async function openBridgeFromHome() {
  if (!accountBridge || S.open || S.phase !== 'home') return;
  try {
    const { createAccountBridge, openAccountBridge } = await import('./account-bridge.js');
    bridge ||= createAccountBridge(accountBridge);
    openAccountBridge({ bridge, store: { list: listDesigns, put: putBridged }, onChanged: () => { if (!S.open && S.phase === 'home') refresh(); } });
  } catch (error) { console.warn(error); toast(String(error?.message || '이어 쓰기 창을 열지 못했어요.').slice(0, 200), 4500); }
}
// 복사 링크: 주소의 ?copy=코드(공용 온바탕). 읽으면 주소에서 지운다(새로 고침해도 다시 받지 않게).
function copyParam() {
  try {
    const url = new URL(location.href), code = String(url.searchParams.get('copy') || '').trim().toLowerCase();
    if (!url.searchParams.has('copy')) return '';
    url.searchParams.delete('copy'); history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    return /^[0-9a-f]{12}$/.test(code) ? code : 'bad';
  } catch { return ''; }
}
async function openCopyLink(code) {
  const kit = await import('./copy-link.js');
  if (code === 'bad') { toast('링크 주소가 잘렸어요. 받은 링크를 통째로 다시 열어 주세요.', 6000); return false; }
  const keptId = kit.takenCopy(code).find((id) => S.list.some((r) => r.id === id));
  const kept = keptId ? await getDesign(keptId).catch((error) => { console.warn(error); return null; }) : null;
  if (kept) {
    try { openDesign(kept, false); toast('전에 이 링크로 받은 사본을 열었어요. 고친 것은 이 브라우저에 그대로 있어요. 새로 받으려면 내 그림에서 이 사본을 지우고 링크를 다시 열어요.', 7000); return true; }
    catch (error) { console.warn(error); }
  }
  render();
  const loading = onbatangLoading({ title: '받은 자료를 내려받고 있어요', detail: '이 브라우저에 사본을 만들어요. 다 받으면 바로 열려요.' });
  loading.node.classList.add('cv-copy-loading');
  document.body.append(loading.node);
  const wasInert = app.inert; app.inert = true;   // 받는 동안 첫 화면을 누르지 않게
  try {
    const got = await kit.createCopyIntake(copyLink).take(code, { onProgress: (p) => loading.update({
      detail: p.phase === 'video' ? `바탕 영상 받는 중 · ${p.completed + 1} / ${p.total}` : `자료 받는 중 · ${p.completed} / ${p.total}`, completed: p.completed, total: p.total }) });
    if (homeEntries(S.list, homeGroups(S.list)).length >= MAX_DESIGNS) { toast(`이 브라우저에는 그림을 ${MAX_DESIGNS}개까지 둘 수 있어요. 안 쓰는 그림을 지우고 링크를 다시 열어 주세요.`, 7000); return false; }
    loading.update({ detail: '이 브라우저에 저장하고 있어요' });
    const { records, dropped } = await kit.placeVideos(kit.copyRecords(got.records), got.videos, saveVideo);
    if (!records.length) throw Error('copy_empty');
    const saved = [];
    for (const record of records) saved.push(await putDesign(record));
    kit.rememberCopy(code, records.map((r) => r.id));
    S.list = await listCards();
    const first = saved[0];
    app.inert = wasInert;
    if (!S.open) openDesign(first, false);
    const pages = records.reduce((n, r) => n + r.slides.length, 0);
    toast(`'${got.title || first.name}' ${pages}쪽을 이 브라우저에 받았어요. 마음껏 고쳐도 보낸 사람의 자료는 그대로예요.${dropped ? ` 바탕 영상 ${dropped}개는 받지 못했어요.` : ''}`, 7000);
    return true;
  } catch (error) {
    console.warn(error);
    // 보기 링크는 사본으로 받지 않고 재생 화면으로 보낸다.
    if (/onbatang_copy_view_only/.test(String(error?.message))) { location.replace(kit.playUrl(code)); return false; }
    toast(kit.copyMessage(error), 7000); return false;
  }
  finally { loading.node.remove(); app.inert = wasInert; }
}
// ---------- 같이 고치기: 링크를 받은 사람과 한 그림을 동시에 고친다(app/co-edit.js) ----------
// 통로는 들여 쓰는 곳이 준다(coEdit). 시작한 사람의 화면이 기준이고, 들어온 사람의 기기에는 그 그림의 사본이 생겨 함께 바뀐다(끝난 뒤에도 남는다).
// 다른 사람이 고르고 있는 요소는 그 사람의 색 테두리가 둘러지고 고를 수 없다. 녹음한 목소리는 나누지 않는다(이 기기의 파일).
const CO_NAME_KEY = 'onbatang-co-name';
const CO_JOIN_KEY = 'onbatang-co-joined';       // 링크 코드 → 이 기기에 만든 사본의 id(다시 열면 같은 사본에 이어 받는다)
const coSavedName = () => { try { return localStorage.getItem(CO_NAME_KEY) || ''; } catch { return ''; } };
const coKeepName = (name) => { try { localStorage.setItem(CO_NAME_KEY, name); } catch { /* 기억하지 못해도 된다 */ } };
function coJoined(code, id) {
  try {
    const all = JSON.parse(localStorage.getItem(CO_JOIN_KEY) || '{}') || {};
    if (id === undefined) return typeof all[code] === 'string' ? all[code] : '';
    delete all[code];
    all[code] = id;
    const keys = Object.keys(all);
    for (const k of keys.slice(0, Math.max(0, keys.length - 20))) delete all[k];
    localStorage.setItem(CO_JOIN_KEY, JSON.stringify(all));
  } catch { /* 기억하지 못하면 다음에 새 사본을 받는다 */ }
  return id || '';
}
function coParam() {
  try { const code = String(new URL(location.href).searchParams.get('co') || '').trim().toLowerCase(); return /^[0-9a-f]{40}$/.test(code) ? code : ''; } catch { return ''; }
}
function coDropParam() {
  try { const url = new URL(location.href); if (!url.searchParams.has('co')) return; url.searchParams.delete('co'); history.replaceState(history.state, '', url.pathname + url.search + url.hash); } catch { /* 주소를 바꾸지 못해도 된다 */ }
}
function coLink(code) {
  try { const v = coEdit.link?.(code); if (typeof v === 'string' && /^https?:\/\//.test(v)) return v; } catch (error) { console.warn(error); }
  const url = new URL(location.href);
  url.search = ''; url.hash = '';
  url.searchParams.set('co', code);
  return url.href;
}
// 남이 보낸 장은 이 앱의 규칙으로 다시 정리한다(O.slides 의 모양).
function coSlide(d) { const c = cleanDesign(d); return { bg: c.bg, items: c.items, ...slideExtra(c) }; }
// 가져온 PPT 의 비율은 소수로 적혀 있다(1587.4:1122.5)
const CO_RATIO = /^\d{1,9}(?:\.\d{1,20})?:\d{1,9}(?:\.\d{1,20})?$/;
// 시작한 사람의 자료가 원래 어떤 종이였는지(A3 를 A4 로 보고 pt 를 적지 않게). 이상한 값이면 없는 것으로 친다.
function coOriginal(state) { try { return state?.originalSize ? cleanSize(state.originalSize) : null; } catch { return null; } }
function coRatio(O, state) {
  const ratio = String(state.ratio || '');
  if (!CO_RATIO.test(ratio)) return false;
  const original = coOriginal(state);
  if (original) { O.record.originalSize = original; configure({ sheet: sheetOf(O.record) }); }
  const [w, h] = ratio.split(':').map(Number);
  const size = state.size && Number(state.size.width) > 0 && Number(state.size.height) > 0
    ? { width: Number(state.size.width), height: Number(state.size.height), unit: typeof state.size.unit === 'string' ? state.size.unit.slice(0, 8) : 'px' }
    : w > 0 && h > 0 ? { width: w, height: h, unit: 'px' } : null;
  if (!size || (O.record.ratio === ratio && JSON.stringify(O.record.size) === JSON.stringify(size))) return false;
  O.record.ratio = ratio;
  O.record.size = size;
  configure({ aspect: aspectOf(O.record), sheet: sheetOf(O.record) });
  markRatio(O, O.shapes);
  return true;
}
/** 모임(co-edit.js)이 보는 그림 쪽. ctx.O 는 들어온 사람이면 그림을 받은 뒤에 생긴다. */
function coDoc(ctx, kit, { code = '' } = {}) {
  return {
    words: true,                  // 이 편집기는 글을 담은 도형, 목록, 쪽 번호, 링크를 안다(co-edit.js 의 CO_CAPS)
    read: () => { const O = ctx.O; return { ratio: O.record.ratio, size: O.record.size, originalSize: O.record.originalSize, slides: currentSlides(O).map(kit.shareSlide) }; },
    // 끄는 중 · 메뉴가 열린 중 · 영상을 찍는 중에는 기다린다(손 밑의 것이 바뀌지 않게)
    ready: () => !ctx.O || ctx.O.closed || (ctx.O.editor.idle() && !ctx.O.editor.busy()),
    apply: (ops) => coApply(ctx.O, kit, ops),
    replace: (state) => coReplace(ctx.O, state),
    info: () => ({ name: ctx.O?.record.name || '' }),
    open: (state, info) => coOpen(ctx, code, state, info),
  };
}
function coApply(O, kit, ops) {
  if (!O || O.closed || S.open !== O) return;
  const before = { ratio: O.record.ratio, size: O.record.size, slides: currentSlides(O) };
  const { state, changed, slides: moved, ratio } = kit.applyOps(before, ops);
  const old = new Set(before.slides);
  const list = state.slides.map((d) => (old.has(d) ? d : coSlide(d))).filter((d) => d.id).slice(0, MAX_SLIDES);
  if (!list.length) return;                   // 마지막 장까지 지우지는 않는다
  const reshaped = ratio && coRatio(O, state);
  const cur = before.slides[O.at]?.id;
  let at = list.findIndex((d) => d.id === cur);
  const gone = at < 0;
  if (gone) at = Math.min(O.at, list.length - 1);
  dropUndo(O);                                // 같이 고치는 동안에는 장마다 따로 되돌린다
  O.slides = list;
  O.at = at;
  const c = changed.get(cur);
  if (gone || reshaped || c?.whole) O.editor.setDesign(list[at]);
  else if (c) {
    const next = list[at];
    const patch = { items: new Map([...c.items].map((id) => [id, next.items.find((it) => it.id === id) || null])), added: c.added, order: next.items.map((it) => it.id), fields: [...c.fields] };
    if (c.fields.has('bg')) patch.bg = next.bg;
    for (const k of ['pa', 'tr']) if (c.fields.has(k)) patch[k] = next[k];
    O.editor.merge(next, patch);
  }
  if (gone) toast('보던 장을 다른 사람이 지웠어요. 옆 장을 열었어요.', 3500);
  // 띠: 장의 차례 · 수가 바뀌었으면 바로, 내용만 바뀌었으면 조금 모았다가 다시 그린다(자주 바뀌어도 가볍게)
  clearTimeout(O.coStrip);
  if (moved || gone || reshaped) renderStrip(O);
  else O.coStrip = setTimeout(() => renderStrip(O), 250);
  touched(O);                                 // 이 기기에도 저장한다(나눌 것은 없다: 받은 그대로다)
}
function coReplace(O, state) {
  if (!O || O.closed || S.open !== O) return;
  const voices = new Map(currentSlides(O).filter((d) => d.voice).map((d) => [d.id, d.voice]));
  const list = state.slides.map(coSlide).filter((d) => d.id).slice(0, MAX_SLIDES).map((d) => (voices.has(d.id) ? { ...d, voice: voices.get(d.id) } : d));
  if (!list.length) return;
  coRatio(O, state);
  const cur = O.slides[O.at]?.id;
  O.slides = list;
  O.at = Math.max(0, list.findIndex((d) => d.id === cur));
  O.editor.setDesign(list[O.at]);
  renderStrip(O);
  touched(O);
}
// 들어온 사람: 처음 받은 그림을 이 기기에 사본으로 두고 연다(같은 링크로 전에 받은 사본이 있으면 그것을 이어 쓴다).
async function coOpen(ctx, code, state, info) {
  const slides = state.slides.map(coSlide).filter((d) => d.id).slice(0, MAX_SLIDES);
  if (!slides.length) throw Error('받은 그림이 비어 있어요.');
  const keptId = coJoined(code);
  const kept = keptId ? await getDesign(keptId).catch(() => null) : null;
  if (!kept && homeEntries(S.list || [], homeGroups(S.list || [])).length >= MAX_DESIGNS) throw Error(`이 브라우저에는 그림을 ${MAX_DESIGNS}개까지 둘 수 있어요. 안 쓰는 그림을 지우고 링크를 다시 열어 주세요.`);
  const fresh = kept ? migrateRecord(kept) : newRecord('16:9');
  const title = Array.from(`(같이 고치기) ${String(info.name || '').trim() || '그림'}`).slice(0, MAX_NAME).join('');
  const original = coOriginal(state);
  const draft = { ...fresh, ...(original ? { originalSize: original } : {}), name: kept ? fresh.name : title, slides, revision: (fresh.revision || 0) + 1, updatedAt: Date.now(), synced: false };
  // 그림의 모양은 시작한 사람의 것(이상한 값이면 이 기기의 기본 모양)
  let record;
  try { record = CO_RATIO.test(String(state.ratio)) ? migrateRecord({ ...draft, ratio: state.ratio, size: state.size }) : migrateRecord(draft); }
  catch { record = migrateRecord(draft); }
  const saved = await putAfter(record, kept);
  coJoined(code, record.id);
  try { S.list = await listCards(); } catch { /* 목록은 다음에 다시 읽는다 */ }
  if (S.open) await leaveEditor(S.open);
  openDesign(saved, false);
  const O = S.open;
  ctx.O = O;
  if (!ctx.ended) { O.co = ctx.session; O.coCode = code; }      // 여는 사이에 끝난 모임이면 평범한 내 그림으로 둔다
  paintCo(O);
}
function coEvents(ctx) {
  return {
    peers: () => { if (ctx.O) paintCo(ctx.O); },
    join: (p) => toast(`${p.name} 님이 들어왔어요`, 2500),
    leave: (p) => toast(`${p.name} 님이 나갔어요`, 2500),
    status: (s) => { if (ctx.O) { ctx.O.coLost = s === 'lost'; paintCoPanel(ctx.O); } },
    error: (message) => { ctx.error = message; },
    end: (reason) => {
      const O = ctx.O;
      ctx.ended = true;
      if (O && O.co === ctx.session) {
        O.co = null;
        O.coQr = '';
        O.coLost = false;
        if (!O.closed) { O.editor.markOthers([]); paintCo(O); }
      }
      if (ctx.session?.role === 'guest' && (reason === 'host' || O?.coLeaving || ctx.leaving)) coDropParam();
      if (reason === 'host') toast('시작한 사람이 같이 고치기를 끝냈어요. 지금까지 고친 것은 이 기기에 사본으로 남아요.', 6000);
    },
  };
}
/** 내가 보는 장 · 고른 요소를 알린다. */
function coSelect(O) {
  if (!O.co || O.closed) return;
  O.co.select(O.slides[O.at]?.id || '', O.editor.selectedId());
}
function paintCo(O) {
  if (!O || O.closed || S.open !== O) return;
  const peers = O.co ? O.co.peers() : [];
  const slide = O.slides[O.at]?.id || '';
  O.editor.markOthers(peers.filter((p) => !p.me && p.slide === slide && p.sel).map((p) => ({ id: p.sel, name: p.name, color: p.color })));
  for (const tile of O.strip?.querySelectorAll('.cv-slide[data-slide]') || []) {
    tile.querySelector('.cv-slide-co')?.remove();
    const id = O.slides[Number(tile.dataset.slide)]?.id;
    const here = peers.filter((p) => !p.me && p.slide === id);
    if (here.length) tile.append(el('span', { class: 'cv-slide-co', 'aria-hidden': 'true' }, ...here.slice(0, 4).map((p) => { const dot = el('i', { title: p.name }); dot.style.background = p.color; return dot; })));
  }
  const btn = O.coButton;
  if (btn) {
    btn.classList.toggle('on', !!O.co);
    relabel(btn, O.co ? `같이 고치는 중 · ${peers.length}명` : '같이 고치기');
    btn.querySelector('.cv-co-dots').replaceChildren(...peers.filter((p) => !p.me).slice(0, 3).map((p) => { const dot = el('i', { title: p.name }); dot.style.background = p.color; return dot; }));
  }
  coSelect(O);
  paintCoPanel(O);
}
function toggleCoPanel(O, open = !O.coPanel) {
  if (O.closed) return;
  O.coPanel?.remove();
  O.coPanel = null;
  O.coAway?.();
  O.coButton?.setAttribute('aria-expanded', String(open));
  if (!open) return;
  O.coPanel = el('section', { class: 'cv-co-panel', dataset: { coPanel: '' }, 'aria-label': '같이 고치기' });
  O.coPanel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toggleCoPanel(O, false); O.shell.querySelector('.cv-document-menu>summary')?.focus(); } });
  // 판 밖(그림 · 도구)을 누르면 접는다: 그림을 가리지 않게. 다시 보려면 위 막대의 단추를 누른다.
  const away = (e) => { if (!O.coPanel?.contains(e.target) && !O.coButton?.contains(e.target)) toggleCoPanel(O, false); };
  document.addEventListener('pointerdown', away, true);
  O.coAway = () => { document.removeEventListener('pointerdown', away, true); O.coAway = null; };
  O.shell.append(O.coPanel);
  paintCoPanel(O);
  O.coPanel.querySelector('input, button:not(.cv-co-x)')?.focus();
}
function paintCoPanel(O) {
  const box = O.coPanel;
  if (!box || O.closed) return;
  const x = el('button', { class: 'btn btn-ghost cv-co-x', type: 'button', title: '닫기', 'aria-label': '닫기', onClick: () => toggleCoPanel(O, false) }, ic('close'));
  if (!O.co) {
    if (O.materialDeck) {
      box.replaceChildren(x, el('h2', { text: '같이 고치기' }), el('p', { class: 'muted', text: 'PPT 전체 자료(여러 파트)는 같이 고칠 수 없어요. 함께 고칠 장을 새 그림으로 옮겨서 해요.' }));
      return;
    }
    const name = el('input', { type: 'text', class: 'cv-co-name', maxlength: '16', value: coSavedName(), placeholder: '예: 김선생', 'aria-label': '내 이름', dataset: { coName: '' } });
    const start = el('button', { class: 'btn btn-primary', type: 'button', dataset: { coStart: '' }, disabled: !!O.coBusy, onClick: () => coStart(O, name.value) }, ...face('people', O.coBusy ? '여는 중…' : '시작하기'));
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') start.click(); });
    const named = namedPages(O);      // 명단으로 만든 장이 있으면 시작하기 전에 알린다
    box.replaceChildren(x, el('h2', { text: '같이 고치기' }),
      el('p', { text: '링크를 받은 사람이 로그인 없이 이 그림을 함께 고쳐요. 고친 것이 바로 서로의 화면에 보여요.' }),
      named ? el('p', { class: 'cv-guest-note warn', dataset: { coNames: '' }, text: namesNote(named) }) : '',
      el('label', { class: 'cv-co-field' }, el('span', { text: '다른 사람에게 보일 내 이름' }), name),
      start,
      el('p', { class: 'muted small', text: '내가 이 화면을 열어 두는 동안 이어져요(닫거나 새로 고치면 끝나요). 들어온 사람의 기기에는 사본이 저장돼요. 녹음한 목소리 · 이 기기에만 있는 영상 파일은 나누지 않아요.' }));
    return;
  }
  const peers = O.co.peers();
  const slideNo = (id) => { const i = O.slides.findIndex((d) => d.id === id); return i >= 0 ? `${i + 1}번째 장` : ''; };
  const people = el('ul', { class: 'cv-co-people', dataset: { coPeople: String(peers.length) } }, ...peers.map((p) => {
    const dot = el('i', { 'aria-hidden': 'true' });
    dot.style.background = p.color;
    return el('li', {}, dot, el('b', { text: p.name }), el('small', { text: [p.me ? '나' : '', p.host ? '시작한 사람' : '', slideNo(p.slide)].filter(Boolean).join(' · ') }));
  }));
  const host = O.co.role === 'host';
  const parts = [x, el('h2', { text: `같이 고치는 중 · ${peers.length}명` })];
  if (host) {
    const link = coLink(O.coCode);
    const field = el('input', { type: 'text', readonly: true, value: link, 'aria-label': '같이 고치기 링크', dataset: { coLink: '' }, onFocus: (e) => e.target.select() });
    const copy = el('button', { class: 'btn', type: 'button', dataset: { coCopy: '' }, onClick: async () => {
      try { await navigator.clipboard.writeText(link); toast('링크를 복사했어요. 함께 고칠 사람에게 보내요.'); } catch { field.select(); toast('링크를 골라 두었어요. Ctrl+C 로 복사해요.'); }
    } }, ...face('copy', '복사'));
    parts.push(el('p', { text: '이 링크를 함께 고칠 사람에게 보내요. 링크를 가진 사람은 누구나 들어와 고칠 수 있어요.' }), el('div', { class: 'cv-co-link' }, field, copy));
    if (O.coQr) { const qr = el('div', { class: 'cv-co-qr', dataset: { coQr: '' } }); qr.innerHTML = O.coQr; parts.push(qr); }
  } else {
    parts.push(el('p', { text: '시작한 사람의 그림을 함께 고치고 있어요. 고친 것은 이 기기에도 사본으로 저장돼요.' }));
  }
  if (O.coLost) parts.push(el('p', { class: 'cv-co-lost', role: 'status', text: '시작한 사람과 연결이 끊긴 것 같아요. 다시 이어지면 이어서 나눠요.' }));
  parts.push(people, el('p', { class: 'muted small', text: '다른 사람이 고른 요소는 그 사람의 색 테두리가 둘러지고, 그동안은 고를 수 없어요.' }),
    el('button', { class: 'btn cv-co-end', type: 'button', dataset: host ? { coEnd: '' } : { coLeave: '' }, onClick: () => coStop(O) }, ...face(host ? 'close' : 'back', host ? '같이 고치기 끝내기' : '나가기')));
  box.replaceChildren(...parts);
}
async function coStart(O, name) {
  if (O.co || O.coBusy || !coEdit || O.closed || S.open !== O || O.materialDeck || videoBusy(O)) return;
  O.coBusy = true;
  paintCoPanel(O);
  let channel = null;
  try {
    const kit = await import('./co-edit.js');
    const code = kit.newCoCode();
    const me = { id: kit.newPeerId(), name: kit.cleanName(name) || '시작한 사람' };
    coKeepName(me.name);
    channel = await coEdit.open(code);
    if (O.closed || S.open !== O) { channel.close?.(); return; }
    const ctx = { O };
    ctx.session = O.co = kit.createCoSession({ role: 'host', wire: kit.createWire(channel, { me: me.id, max: 40000 }), me, doc: coDoc(ctx, kit), on: coEvents(ctx) });
    O.coCode = code;
    if (typeof channel.qr === 'function') channel.qr(coLink(code)).then((svg) => { if (O.co === ctx.session && typeof svg === 'string' && svg.startsWith('<svg')) { O.coQr = svg; paintCoPanel(O); } }).catch((error) => console.warn(error));
  } catch (error) {
    console.warn(error);
    try { channel?.close?.(); } catch { /* 이미 닫혔다 */ }
    toast(String(error?.message || '같이 고치기를 시작하지 못했어요. 인터넷을 확인하고 다시 해 주세요.').slice(0, 200), 5000);
  } finally {
    O.coBusy = false;
    paintCo(O);
  }
}
function coStop(O) {
  if (!O.co) return;
  O.coLeaving = true;
  O.co.close();
  O.coLeaving = false;
  toggleCoPanel(O, false);
  toast(O.coButton ? '같이 고치기를 마쳤어요. 고친 것은 이 기기에 저장돼 있어요.' : '같이 고치기를 마쳤어요.', 3500);
}
// 링크로 들어온 사람: 이름을 묻고 → 통로를 열고 → 시작한 사람의 그림을 받아 사본으로 연다.
async function joinCo(code) {
  const name = await askCoName();
  if (name === null) { coDropParam(); return false; }
  coKeepName(name);
  const loading = onbatangLoading({ title: '같이 고칠 그림을 받고 있어요', detail: '시작한 사람의 화면에서 그림을 받아요. 사진이 많으면 조금 걸려요.' });
  loading.node.classList.add('cv-copy-loading');
  document.body.append(loading.node);
  const wasInert = app.inert; app.inert = true;
  const ctx = { O: null };
  let channel = null;
  try {
    const kit = await import('./co-edit.js');
    const me = { id: kit.newPeerId(), name: kit.cleanName(name) || '친구' };
    channel = await coEdit.open(code);
    const wire = kit.createWire(channel, { me: me.id, max: 40000 });
    wire.progress((p) => loading.update({ detail: `그림 받는 중 · ${Math.round((p.got / p.of) * 100)}%`, completed: p.got, total: p.of }));
    await new Promise((resolve, reject) => {
      const on = coEvents(ctx);
      ctx.session = kit.createCoSession({ role: 'guest', wire, me, doc: coDoc(ctx, kit, { code }), on: {
        ...on,
        status: (s) => { on.status(s); if (s === 'ok') resolve(); },
        error: (message) => reject(Error(message)),
        end: (reason) => { on.end(reason); reject(Error(reason === 'host' ? '시작한 사람이 같이 고치기를 끝냈어요.' : '같이 고치기를 열지 못했어요.')); },
      } });
    });
    toast(`'${ctx.O.record.name}' 그림을 함께 고쳐요. 다른 사람이 고른 것은 그 사람의 색 테두리로 보여요.`, 5000);
    return true;
  } catch (error) {
    console.warn(error);
    try { if (!ctx.session) channel?.close?.(); } catch { /* 이미 닫혔다 */ }
    coDropParam();
    toast(String(error?.message || '같이 고치기에 들어가지 못했어요. 링크를 다시 열어 주세요.').slice(0, 200), 7000);
    return false;
  } finally { loading.node.remove(); app.inert = wasInert; }
}
function askCoName() {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (done) return; done = true; resolve(v); };
    const input = el('input', { type: 'text', class: 'cv-co-name', maxlength: '16', value: coSavedName(), placeholder: '예: 3모둠 민지', 'aria-label': '내 이름', dataset: { coName: '' } });
    const go = el('button', { class: 'btn btn-primary', type: 'button', dataset: { coJoin: '' }, onClick: () => { finish(input.value.trim()); closeModal(); } }, ...face('people', '들어가기'));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });
    openModal(el('div', { class: 'cv-co-ask' },
      el('h2', { text: '같이 고치기에 들어가요' }),
      el('p', { text: '링크를 보낸 사람의 그림을 함께 고쳐요. 고친 것은 바로 서로의 화면에 보이고, 이 기기에도 사본이 저장돼요.' }),
      el('label', { class: 'cv-co-field' }, el('span', { text: '다른 사람에게 보일 내 이름' }), input),
      el('div', { class: 'row' }, el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => { finish(null); closeModal(); } }, '그만두기'), go)),
    { onClose: () => finish(null) });
    setTimeout(() => input.focus(), 0);
  });
}
// Share exactly the open editor, including its inactive PPT parts. IndexedDB can
// change independently (account sync / another tab); re-reading it after flushing
// must not substitute an older draft for what the teacher is looking at.
async function linkRecordsFromEditor(O) {
  if (O.materialLoadingPromise) await O.materialLoadingPromise;
  if (O.closed || S.open !== O) throw Error('EDITOR_BUSY');
  if (O.materialLoadError || O.recoveryRequired) throw Error('자료를 다시 열어 최신 내용을 확인한 뒤 링크를 만들어 주세요.');
  await flushSavedDesign(O.record.id, { keep: true });
  if (O.closed || S.open !== O) throw Error('EDITOR_BUSY');
  const current = { ...O.record, updatedAt: O.persistedRecord.updatedAt, slides: currentSlides(O), uploads: O.editor.getUploads().map(u => u.url) };
  return countedRecords(O, (O.materialDeck?.documents || [current]).map(record =>
    structuredClone(migrateRecord(record.id === O.record.id ? current : record))));
}
// 링크 공유(내보내기): 저장을 마친 뒤 현재 화면의 모든 파트를 호스트에 준다.
async function openCopyFromEditor(O) {
  if (!copyAction || S.open !== O) return;
  try {
    if (O.materialLoadingPromise) await O.materialLoadingPromise;
    if (O.closed || S.open !== O || !await askNames(O) || O.closed || S.open !== O) return;
    const ids = deckRecords(O).map((r) => r.id), agreed = new Set(namesOf(deckRecords(O).flatMap((r) => r.slides)));
    await copyAction.open({ designId: ids[0], title: O.materialDeck?.title || O.record.name,
      records: async () => {
        const list = await linkRecordsFromEditor(O);
        // 창을 연 뒤에 같이 고치는 사람이 넣은 이름은 묻지 않고 올리지 않는다
        if (namesOf(list.flatMap((r) => r.slides)).some((word) => !agreed.has(word))) throw Error('그사이에 학생 이름이 새로 들어왔어요. 이 창을 닫고 링크 공유를 다시 눌러 주세요.');
        return list;
      } });
  } catch (error) { toast(String(error?.message || '링크 창을 열지 못했어요.').slice(0, 200), 4500); }
}
// 7일 링크(공용 온바탕 · 누구나): 이 자료의 모든 파트를 링크 하나로 보낸다. 만든 때부터 7일만 열리고 그 뒤에는 서버에서 지워진다(app/copy-link.js).
// 두 가지: 보기 링크(받은 사람이 발표처럼 그대로 본다 · 고칠 수 없다)와 고치기 링크(받은 사람의 온바탕에 사본이 생겨 고친다).
// 이 브라우저가 만든 링크는 종류마다 열쇠와 함께 기억해 두어, 다시 열면 그 링크를 보여 주고 다시 올리기 · 지우기를 할 수 있다.
const LINK_MODES = Object.freeze([
  ['view', '보기 링크', '받은 사람이 발표처럼 그대로 봐요. 움직임 · 전환 · 글자 효과가 모두 나오고, 고칠 수는 없어요.'],
  ['edit', '고치기 링크', '받은 사람의 온바탕에 사본이 생겨 바로 고쳐요. 받은 사람이 고쳐도 내 자료는 그대로예요.'],
]);
async function openGuestLink(O) {
  if (!copyLink || S.open !== O) return;
  if (O.materialLoadingPromise) await O.materialLoadingPromise;
  if (O.closed || S.open !== O) return;
  const [kit, cards] = await Promise.all([import('./copy-link.js'), import('./link-card.js')]);
  const ids = O.materialDeck ? O.materialDeck.documents.map((r) => r.id) : [O.record.id], owner = ids[0];
  const name = () => String(O.materialDeck?.title || O.record.name || '').replace(/\s*·\s*\d{1,3}$/, '').trim().slice(0, 60) || '온바탕 자료';
  const links = kit.createGuestLinks(copyLink);
  const saved = { view: kit.guestLink(owner, 'view'), edit: kit.guestLink(owner, 'edit') };
  let mode = saved.edit && !saved.view ? 'edit' : 'view', timer = 0, closed = false;
  const tabs = el('div', { class: 'cv-guest-modes', role: 'group', 'aria-label': '링크 종류' });
  const body = el('div', { class: 'cv-guest-body' }), message = el('p', { class: 'cv-guest-msg', role: 'status', 'aria-live': 'polite' });
  const box = el('section', { class: 'cv-guest', dataset: { guestLink: '' } },
    el('h2', { text: '링크 공유 · 7일 동안 열려요' }), tabs, body, message);
  const wasInert = app.inert;
  openModal(box, { onClose: () => { closed = true; clearTimeout(timer); app.inert = wasInert; } });
  app.inert = true;
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeModal(); } });
  const records = () => linkRecordsFromEditor(O);
  const refreshed = new Set();   // 이 창을 연 뒤 서버에 있는지 확인한 링크의 종류
  // 링크를 올린 뒤 자료가 바뀌었나(종류마다 · null: 아직 견주지 않음). 바뀌었으면 다시 올리기를 앞세운다.
  const changed = { view: null, edit: null };
  const forget = (kind) => { kit.keepGuestLink(owner, null, kind); saved[kind] = null; };
  const busy = async (job) => {
    box.inert = true; message.textContent = '';
    try { await job(); } catch (error) { console.warn(error); message.textContent = kit.guestMessage(error); if (/onbatang_copy_not_found/.test(String(error?.message))) { forget(mode); paint(); } }
    finally { box.inert = false; }
  };
  let told = new Set(), typed = '';      // told: 이 창이 알린 장에 든 이름. 그 뒤에 같이 고치는 사람이 넣은 이름은 한 번 더 알린 뒤에 올린다
  const send = async (title) => {
    const kind = mode, list = await records();
    if (namesOf(list.flatMap((r) => r.slides)).some((word) => !told.has(word))) { typed = title; if (saved[kind]) changed[kind] = true; paint(); throw Error('new_names'); }
    const made = await links.publish({ title, records: list, link: saved[kind], mode: kind,
      onProgress: (p) => { message.textContent = p.phase === 'card' ? '미리보기 그림을 만들고 있어요…' : `자료를 올리고 있어요 · 파트 ${p.completed + 1} / ${p.total}`; },
      card: () => cards.linkCard(list, { render: designToCanvas }) });
    saved[kind] = { code: made.code, token: made.token, expiresAt: made.expiresAt, title: made.title, takes: made.takes, videos: made.videos, sig: kit.linkSig(list), sentAt: Date.now() };
    changed[kind] = false;
    kit.keepGuestLink(owner, saved[kind], kind);
    refreshed.add(kind);           // 방금 만든 · 올린 링크는 다시 확인하지 않는다
  };
  const until = (iso) => new Date(iso).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });
  function paint() {
    if (closed) return;
    told = new Set(namesOf(deckRecords(O).flatMap((r) => r.slides)));
    const named = namedPages(O), names = () => (named ? el('p', { class: 'cv-guest-note warn', dataset: { guestNames: '' }, text: namesNote(named) }) : '');
    tabs.replaceChildren(...LINK_MODES.map(([id, label, desc]) => el('button', { class: `cv-guest-mode${mode === id ? ' on' : ''}`, type: 'button', 'aria-pressed': String(mode === id), dataset: { guestMode: id },
      onClick: () => { if (mode === id) return; mode = id; message.textContent = ''; paint(); } }, el('b', { text: label }), el('small', { text: desc }))));
    const link = saved[mode], label = LINK_MODES.find(([id]) => id === mode)[1];
    if (!link) {
      const pages = O.materialDeck ? O.materialDeck.documents.reduce((n, r) => n + (r.id === O.record.id ? O.slides.length : r.slides.length), 0) : O.slides.length;
      const title = el('input', { type: 'text', maxlength: '60', value: typed || name(), 'aria-label': '링크 제목', dataset: { guestTitle: '' } });
      body.replaceChildren(
        el('p', { class: 'cv-guest-note', text: `보낼 자료: ${pages}쪽${ids.length > 1 ? ` · 파트 ${ids.length}개` : ''}` }),
        el('ul', { class: 'cv-guest-terms' },
          el('li', {}, el('b', { text: `${kit.GUEST_DAYS}일 동안만 열려요.` }), ' 그 뒤에는 링크와 자료가 서버에서 저절로 지워져요.'),
          el('li', { text: `사진 포함 ${kit.GUEST_MAX_BYTES / 1e6}MB까지, HTML 한 장은 100MB까지 공유할 수 있어요. 하루에 ${kit.GUEST_PER_DAY}개까지 만들 수 있어요. 바탕 영상은 빠져요.` }),
          el('li', { text: '오래 두고 보내거나 영상까지 보내려면 내려받기의 "온바탕 파일"을 써 주세요.' })),
        names(),
        el('label', { class: 'cv-guest-field' }, '자료 이름(받는 사람에게 보여요)', title),
        el('div', { class: 'cv-file-choices' },
          el('button', { class: 'btn btn-primary', type: 'button', dataset: { guestCreate: '' }, onClick: () => busy(async () => { await send(title.value.trim() || name()); paint(); message.textContent = `${label}를 만들었어요. 복사해서 보내 주세요.`; }) }, ...face('link', `${label} 만들기`)),
          el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '닫기')));
      return;
    }
    const url = kit.linkUrl(link.code, mode), stale = changed[mode] === true;
    if (changed[mode] === null) {
      const kind = mode;
      changed[kind] = false;
      body.replaceChildren(el('p', {class:'cv-guest-note',text:'지금 자료를 링크에 반영하고 있어요…'}),names(),
        el('button', {class:'btn',type:'button',onClick:()=>busy(async()=>{await send(link.title || name());paint();})}, '다시 시도'),
        el('button', {class:'btn btn-ghost',type:'button',onClick:closeModal}, '닫기'));
      busy(async () => {
        const list = await records();
        if (closed || mode !== kind) return;
        if (kit.linkChanged(list, { sig: link.sig, sentAt: link.sentAt || Date.parse(link.expiresAt) - kit.GUEST_DAYS * 864e5 })) {
          // 학생 이름이 든 자료는 저절로 올리지 않는다. 알림을 본 뒤 직접 다시 올리게 한다
          if (named) { changed[kind] = true; paint(); return; }
          await send(link.title || name());
          message.textContent = '지금 자료로 링크를 갱신했어요.';
        }
        paint();
      });
      return;
    }
    const copy = el('button', { class: `btn${stale ? '' : ' btn-primary'}`, type: 'button', dataset: { guestCopy: '' }, onClick: async () => {
      try { await navigator.clipboard.writeText(url); copy.textContent = '복사했어요'; } catch { prompt('링크', url); }
      clearTimeout(timer); timer = setTimeout(() => { if (copy.isConnected) copy.textContent = '링크 복사'; }, 2000);
    } }, '링크 복사');
    body.replaceChildren(
      el('div', { class: 'cv-guest-link' }, el('code', { dataset: { guestUrl: '' }, text: url }), copy, el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, '열어 보기 ↗')),
      el('p', { class: 'cv-guest-note', dataset: { guestUntil: '' } }, el('b', { text: `${until(link.expiresAt)}까지 열려요.` }), ` 그 뒤에는 링크와 자료가 서버에서 지워져요.${Number.isFinite(link.takes) ? ` · ${mode === 'view' ? '본' : '받은'} 횟수 ${link.takes}` : ''}`),
      names(),
      stale ? el('p', { class: 'cv-guest-note warn', dataset: { guestStale: '' }, role: 'alert', text: `링크를 올린 뒤 자료가 바뀌었어요. 받는 사람은 아직 예전 내용을 ${mode === 'view' ? '봐요' : '받아요'}. "지금 자료로 다시 올리기"를 눌러 주세요.` }) : '',
      link.videos ? el('p', { class: 'cv-guest-note warn', text: `바탕 영상 ${link.videos}개는 링크에 실리지 않았어요. 영상까지 보내려면 "온바탕 파일"을 써 주세요.` }) : '',
      el('p', { class: 'cv-guest-note', text: mode === 'view' ? '자료를 고친 뒤 다시 올리면 그다음에 여는 사람부터 새 모습으로 봐요(기간은 늘지 않아요).' : '자료를 고친 뒤 다시 올리면 그다음에 여는 사람부터 새 자료를 받아요(기간은 늘지 않아요).' }),
      el('div', { class: 'cv-file-choices' },
        el('button', { class: `btn${stale ? ' btn-primary' : ''}`, type: 'button', dataset: { guestResend: '' }, onClick: () => busy(async () => { await send(link.title || name()); paint(); message.textContent = '지금 자료로 다시 올렸어요.'; }) }, '지금 자료로 다시 올리기'),
        el('button', { class: 'btn btn-ghost', type: 'button', dataset: { guestRemove: '' }, onClick: () => {
          if (!confirm(`${label}를 지울까요? 받은 사람이 더는 열 수 없어요.${mode === 'edit' ? ' 이미 받은 사람의 사본은 그대로예요.' : ''}`)) return;
          busy(async () => { await links.remove(link); forget(mode); paint(); message.textContent = '링크를 지웠어요.'; });
        } }, '링크 지우기')));
    // 기억해 둔 링크가 서버에 아직 있는지(본 · 받은 횟수 · 기간) 한 번 확인한다. 지워졌거나 기간이 지났으면 새로 만들게 한다.
    if (!refreshed.has(mode)) {
      refreshed.add(mode);
      const kind = mode;
      busy(async () => { const now = await links.get(link); if (!saved[kind]) return; saved[kind] = { ...saved[kind], takes: now.takes, expiresAt: now.expiresAt, title: now.title }; kit.keepGuestLink(owner, saved[kind], kind); paint(); });
    }
  }
  paint();
}
// 공유 링크: 저장을 마친 뒤 호스트의 공유 창을 연다(서버 · 로그인은 호스트가 맡는다). goTo 로 그 장 · 내 자료 칸(유튜브 등)을 연다.
async function openShareFromEditor(O){
  if(!shareAction||S.open!==O)return;
  try{
    if(O.materialLoadingPromise)await O.materialLoadingPromise;
    // 열지 않은 파트는 저장된 것을 다시 읽는다: 그사이 다른 창에서 고쳤으면 처음 읽어 둔 것은 옛것이다
    const parts=O.materialDeck?await Promise.all(deckRecords(O).map(async r=>r.id===O.record.id?r:(await getDesign(r.id))||r)):deckRecords(O),named=countNamed(parts);
    if(S.open!==O||!await askNamed(named)||S.open!==O)return;
    if(named){
      // 이름이 든 장을 만든 뒤로 켜진 링크에 보내지 않은 것이 있으면, 허락을 받은 지금 보낸다(저장이 먼저 돌며 "아직 반영하지 않았어요" 라고 알리지 않게 잠깐 막는다)
      parts.forEach(r=>heldTold.add(r.id));
      const now=await flushSavedDesign(O.record.id,{keep:true}).finally(()=>parts.forEach(r=>heldTold.delete(r.id)));
      allowNames(parts);
      for(const r of parts)shareSaved(r.id===now?.id?now:r);
      if(S.open!==O)return;
    }
    await shareAction.open({designId:O.record.id,
      flush:async()=>{
        const now=await flushSavedDesign(O.record.id,{keep:true});
        // 공유 창을 띄운 사이에 같이 고치는 사람이나 다른 창이 새 이름을 넣었으면 묻지 않고 올리지 않는다
        if(now&&!namesAllowed(now.id,now.slides))throw Error('그사이에 학생 이름이 새로 들어왔어요. 이 창을 닫고 공유를 다시 눌러 주세요.');
        return now;
      },
      goTo:(slideIndex,{upload=null}={})=>{if(S.open!==O)return;if(Number.isSafeInteger(slideIndex)&&slideIndex>=0&&slideIndex<O.slides.length)goSlide(O,slideIndex);if(upload)O.editor.openUpload?.(upload);}});
  }catch(error){toast(String(error?.message||'공유 창을 열지 못했어요.').slice(0,200),4500);}
}
async function openLessonFromEditor(O,action=lessonAction){
 if(!action||S.open!==O||O.closed||O.inlineImport||O.leaving||moving||app.inert||hostFlush||videoBusy(O))return;
 // 수업으로 열면 들어온 학생이 이 장들을 본다. 다른 파트를 아직 읽는 중이면 그 이름까지 세고 나서 묻는다
 if(action===lessonAction){
  if(O.materialLoadingPromise)await O.materialLoadingPromise;
  if(O.materialLoadError){toast('PPT 전체 자료를 읽지 못했어요. 내 자료에서 다시 열어주세요.');return;}
  if(S.open!==O||O.closed||!await askNames(O)||S.open!==O||O.closed||O.leaving||moving||app.inert)return;
 }
 O.leaving=true;app.inert=true;
 try{await persistEditorAction(O);await openInlineImport(O,{from:'editor',designId:O.record.id,slideIndex:O.at},action);}
 catch(error){setStatus(O,error?.message||'수업 화면을 열지 못했어요. 그림은 그대로예요.','bad');}
 finally{O.leaving=false;if(S.open===O&&!O.closed)app.inert=false;}
}
/** Account lists do not require creating an empty drawing on a new device. action: 계정 수업(accountAction) 또는 내 클라우드(cloudAction). */
async function openHomeWorkspace(action,file){
 if(!action||accountHome||S.open||moving||S.phase!=='home')return;
 const session={controller:null,disposed:false,closing:false};accountHome=session;
 const outlet=el('div',{class:'cv-account-home-body'}),back=el('button',{class:'btn',type:'button',disabled:true},'내 그림으로 돌아가기');
 const heading = file ? 'PPT 가져오기' : action.editorTitle||action.label;
 const shell=el('section',{class:'cv-account-home',role:'region','aria-label':heading},
  el('style',{},'.cv-account-home{height:100dvh;display:flex;flex-direction:column;background:#fbfdfb;color:#233f36}.cv-account-home>header{padding:16px 24px;display:flex;gap:16px;align-items:center;justify-content:space-between;border-bottom:1px solid #d8e6df}.cv-account-home h2{margin:0}.cv-account-home-body{flex:1;min-height:0;overflow:auto}'),
  el('header',{},el('h2',{},heading),back),outlet);
 const dispose=async()=>{if(session.disposed)return;session.disposed=true;await session.controller?.dispose?.();if(accountHome===session)accountHome=null;};
 const close=async()=>{if(session.closing||session.disposed)return;session.closing=true;await dispose();await refresh();};
 const open=async(id,options={})=>{
   const record=await getDesign(id);
   if(!record||session.disposed)throw Error('DOCUMENT_NOT_FOUND');
   await dispose();
   try{await openSavedDesign(id,options);}
   catch(error){if(!S.open)await refresh();throw error;}
 };
 back.onclick=async()=>{if(session.controller?.requestClose)await session.controller.requestClose({reason:'return'});else await close();};
 setView('edit');app.replaceChildren(shell);
 try{session.controller=await action.open({from:'home',...(file?{file}:{}),inline:{root:outlet,close,openDesign:open}})||{};if(session.disposed)await session.controller.dispose?.();else back.disabled=false;}
 catch(error){await dispose();await refresh();toast(error.message||heading+' 화면을 열지 못했어요.');}
}
async function openInlineImport(O, context, action=importAction) {
  const work = O.shell.querySelector('.cv-work');
  const protectedNodes = [O.shell.querySelector('.cv-bar'), O.shell.querySelector('.cv-side'), O.strip, O.shell.querySelector('.cv-properties')];
  const readonlyInputs = protectedNodes.flatMap(node => [...node.querySelectorAll('input:not([type=file]),textarea')].map(input => [input, input.readOnly]));
  const previousChildren = [...work.children].map(node => [node, node.hidden]);
  const previousFocus = document.activeElement;
  const back = el('button', {class: 'btn btn-ghost', type: 'button', disabled: true, dataset: {inlineImportClose: ''}}, ...face('back', '편집으로 돌아가기'));
  const outlet = el('div', {class: 'cv-inline-import-body'});
  const header = el('header', {class: 'cv-inline-import-header'},
    el('div', {}, el('small', {text: action===accountAction?'내 수업':action===lessonAction?'수업':'내 자료 / PPT'}), el('h2', {text: action.editorTitle||'내 PPT 가져오기'})), back);
  const region = el('section', {class: 'cv-inline-import', role: 'region', 'aria-label': action===accountAction?'내 계정 수업':action===lessonAction?'이 자료로 수업 만들기':'내 자료 · PPT 가져오기', dataset: {inlineImport: ''}}, header, outlet);
  const session = {controller: null, disposed: false, closing: false, navigating: false};
  O.inlineImport = session;
  O.editor.quiet();
  // Keep navigation available, but do not mutate the drawing before the provider
  // has accepted the transition (saving/partial work can refuse or suspend it).
  for (const [input] of readonlyInputs) input.readOnly = true;
  for (const [node] of previousChildren) node.hidden = true;
  toggleAssist(O, false);                       // 가져오기 화면에서는 도우미 칸을 닫는다
  O.shell.classList.add('inline-importing'); work.append(region); app.inert = false;
  const controlFor = event => {
    const target = event.target instanceof Element ? event.target.closest('button,a,input,select,textarea,summary') : null;
    return target && protectedNodes.some(node => node.contains(target)) ? target : null;
  };
  const releaseControls = () => {
    O.shell.removeEventListener('pointerdown', guardPointer, true);
    O.shell.removeEventListener('click', guardClick, true);
    O.shell.removeEventListener('focusin', guardFocus, true);
    readonlyInputs.forEach(([input, readonly]) => { input.readOnly = readonly; });
  };
  const replayControl = target => {
    if (target.dataset.toolTarget) return () => O.editor.openTab(target.dataset.toolTarget);
    if (target.matches('.fe-tab[data-tab]')) {
      const tab = target.dataset.tab;
      return () => O.editor.openTab(tab);
    }
    const base = protectedNodes.find(node => node.contains(target)), path = [];
    let cursor = target;
    while (cursor && cursor !== base) { path.unshift([...cursor.parentElement.children].indexOf(cursor)); cursor = cursor.parentElement; }
    const signature = node => node && [node.tagName, node.getAttribute('type'), node.getAttribute('aria-label'), node.textContent].join('|');
    const expected = signature(target);
    return () => {
      let current = base;
      for (const index of path) current = current?.children[index];
      // refresh() rebuilds sidebar controls. Replay only the identical control,
      // never a neighbouring action at the same position after a host change.
      if (!current?.isConnected || current.disabled || signature(current) !== expected) return;
      if (current.matches('input:not([type=file]),textarea,select')) current.focus({preventScroll: true});
      else current.click();
    };
  };
  const request = async (details, replay) => {
    if (session.closing || session.disposed || session.navigating || !session.controller) return;
    session.navigating = true;
    try {
      const accepted = typeof session.controller.requestClose === 'function'
        ? await session.controller.requestClose(details) : (await close(), true);
      if (accepted !== false && O.inlineImport !== session && S.open === O && !O.closed) replay?.();
    } catch { toast('작업 상태를 확인하지 못했어요. 잠시 뒤 다시 눌러주세요.'); }
    finally { session.navigating = false; }
  };
  const guardPointer = event => { if (controlFor(event)) event.preventDefault(); };
  const guardClick = event => {
    const target = controlFor(event); if (!target) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (target.matches('[data-document-import]')) return;
    const tool = target.dataset.toolTarget || target.dataset.tab;
    const action = tool ? `tool:${tool}` : target.dataset.uploadTab ? `upload:${target.dataset.uploadTab}` : target.matches('.cv-back') ? 'home' : target.matches('[data-material-action]') ? 'material' : 'control';
    void request({reason: 'navigate', action}, replayControl(target));
  };
  const guardFocus = event => {
    const target = controlFor(event);
    if (target?.matches('input:not([type=file]),textarea,select')) void request({reason: 'navigate', action: 'field'}, replayControl(target));
  };
  O.shell.addEventListener('pointerdown', guardPointer, true);
  O.shell.addEventListener('click', guardClick, true);
  O.shell.addEventListener('focusin', guardFocus, true);
  const dispose = async () => {
    if (session.disposed) return;
    session.disposed = true;
    await session.controller?.dispose?.();
  };
  const restore = () => {
    region.remove();
    previousChildren.forEach(([node, hidden]) => { node.hidden = hidden; });
    releaseControls();
    O.shell.classList.remove('inline-importing');
    if (O.inlineImport === session) O.inlineImport = null;
    if (S.open === O && !O.closed) {
      setupApp(O.record); O.editor.refresh();
      if (action === importAction) O.editor.openTab('upload');
      if (previousFocus?.isConnected && !previousFocus.disabled) previousFocus.focus({preventScroll: true});
      else O.editor.panel.querySelector('[data-document-import]')?.focus({preventScroll: true});
    }
  };
  const close = async () => {
    if (session.closing || session.disposed) return;
    session.closing = true; back.disabled = true;
    try { await dispose(); } finally { restore(); }
  };
  const openImported = async (id, {slideIndex = 0, tab = 'upload'} = {}) => {
    if (session.closing || session.disposed || S.open !== O) throw new Error('EDITOR_BUSY');
    // Read and validate before replacing any active DOM. A failed host write
    // leaves the previous editor and its undo stack available for cancellation.
    const record = await getDesign(id);
    if (!record) throw new Error('DOCUMENT_NOT_FOUND');
    const ready = migrateRecord(record);
    if (session.closing || session.disposed || S.open !== O) throw new Error('EDITOR_BUSY');
    session.closing = true; back.disabled = true;
    try {
      if (!await leaveEditor(O, {requireSaved: true})) throw new Error('EDITOR_SAVE_FAILED');
      S.phase = 'home'; // Internal readiness only: never render or emit the home view.
      await dispose();
      releaseControls();
      upsert(ready); openDesign(ready, false);
      if (Number.isSafeInteger(slideIndex) && slideIndex > 0 && slideIndex < S.open.slides.length) goSlide(S.open, slideIndex);
      if (typeof tab === 'string') { S.open.editor.openTab(tab); }
    } catch (error) {
      session.closing = false;
      if (!O.closed) back.disabled = false;
      else if (!S.open) {
        // Recovery stays in the editor even when a host disposer rejects.
        await openSavedDesign(context.designId, {slideIndex: context.slideIndex, tab: 'upload'});
      }
      throw error;
    }
  };
  back.addEventListener('click', async () => {
    await request({reason: 'return'});
  });
  try {
    const controller = await action.open({...context, inline: {root: outlet, close, openDesign: openImported}});
    session.controller = controller || {};
    if (session.disposed) await session.controller.dispose?.();
    else { back.disabled = false; outlet.querySelector('button:not(:disabled),input:not(:disabled)')?.focus({preventScroll: true}); }
  } catch (error) {
    await dispose().catch(() => {}); restore(); throw error;
  }
}
async function closeDesign(O, btn = null) {
  if (O.closed || moving || videoBusy(O)) return;
  // 저장하지 못했으면 바로 나가지 않는다(나가면 그림이 사라진다). 한 번 더 누르면 그래도 나간다.
  let ok = await save(O);
  if (O.dirty) ok = await save(O);
  if (!ok && btn && btn.dataset.armed !== '1') {
    btn.dataset.armed = '1';
    relabel(btn, '저장 안 하고 나가기');
    toast('저장하지 못했어요. 그림으로 내려받아 두고, 그래도 나가려면 한 번 더 눌러요.', 5000);
    setTimeout(() => { if (btn.isConnected) { btn.dataset.armed = ''; relabel(btn, '내 그림'); } }, 6000);
    return;
  }
  if (btn) btn.disabled = true;
  await leaveEditor(O);
  // 이 기기의 그림 목록은 다시 읽는다(그림을 하나씩 읽어 카드로 줄인다).
  try { S.list = await listCards(); } catch { /* 저장소를 못 쓰는 창: 기억하고 있는 목록을 그대로 쓴다 */ }
  // 꾸미는 중이라 계정 맞추기 때 건너뛴 묶음 올리기를 마저 한다(shareFileDecks). 대개 할 것이 없어 곧 끝난다.
  void shareFileDecks();
  // 꾸미던 그림이 작아지면서 목록의 그 그림 자리로 돌아간다(저장되지 않은 빈 그림이면 그냥 사라진다).
  const returnToShelf = () => {
    render();
    refreshHomeLinks(true);
    queueMicrotask(resync);                       // 꾸미는 동안 다른 기기에서 바뀐 것이 있으면 이제 받는다
    window.scrollTo({ top: 0 });
    return app.querySelector(`.cv-item[data-id="${O.record.id}"] .cv-thumb .fe-card`);
  };
  // WebKit can terminate its page while snapshotting the editor and a full template
  // shelf together. Animate the saved thumbnail after the normal navigation instead.
  if (navigator.vendor === 'Apple Computer, Inc.') {
    const thumbnail = returnToShelf();
    ease(thumbnail, [{ opacity: .45, transform: 'scale(.95)' }, { opacity: 1, transform: 'none' }]);
  } else transit(() => {
    const thumbnail = returnToShelf();
    if (moving) thumbnail?.classList.add('cv-moving');
  }, 'close');
}
// ---------- 버전 기록: 예전 판 보기 · 되돌리기 · 새 그림으로 꺼내기(history.js) ----------
// 판은 이 기기에만 쌓인다. 남기지 못해도(저장 공간 등) 꾸미기 · 저장은 그대로 한다.
function keepVersion(record, reason, options) {
  addVersion(record, reason, options).catch((error) => console.warn(error));
}
function historyButton(O) {
  return el('button', { class: 'btn btn-ghost cv-history-btn', type: 'button', dataset: { history: '' }, title: '버전 기록: 예전 판을 보고 되돌려요', onClick: () => openHistory(O) }, ...face('history', '기록'));
}
async function openHistory(O) {
  if (S.open !== O || O.closed || O.leaving || O.recoveryRequired || moving || videoBusy(O) || O.inlineImport) return;
  if (O.putting) await O.putting;
  if (O.dirty) await save(O);                      // 지금 판도 기록과 견줄 수 있게 먼저 저장한다
  if (S.open !== O || O.closed) return;
  let versions = [];
  try { versions = await listVersions(O.record.id); }
  catch (error) { console.warn(error); toast('버전 기록을 읽지 못했어요. 이 창에서는 기기에 저장할 수 없을 수 있어요.', 5000); return; }
  setupApp();
  const now = Date.now(), list = el('ol', { class: 'cv-history-list', 'aria-label': '판 목록' });
  const preview = el('div', { class: 'cv-history-pages', 'aria-label': '고른 판의 장들' });
  const note = el('p', { class: 'cv-down-note cv-history-note', role: 'status', 'aria-live': 'polite' });
  const restore = el('button', { class: 'btn btn-primary', type: 'button', disabled: true, dataset: { historyRestore: '' } }, '이 판으로 되돌리기');
  const copy = el('button', { class: 'btn', type: 'button', disabled: true, dataset: { historyCopy: '' }, title: '지금 그림은 그대로 두고, 고른 판을 내 그림에 따로 하나 더 만들어요' }, '새 그림으로 꺼내기');
  const done = el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '닫기');
  let loaded = null, token = 0;
  const show = (slides, aspect) => preview.replaceChildren(...slides.map((d, i) => el('figure', { class: 'cv-history-page' },
    el('div', { class: 'cv-history-thumb cv-fit-view' }, fitView(designView(d, { empty: '빈 장' }), aspect)), el('figcaption', { text: `${i + 1}장${d.hidden ? ' · 숨김' : ''}` }))));
  const pick = async (v, row) => {
    for (const b of list.querySelectorAll('.cv-history-row')) b.setAttribute('aria-pressed', String(b === row));
    loaded = null; restore.disabled = copy.disabled = true;
    const mine = ++token;
    if (!v) { show(currentSlides(O), aspectOf(O.record)); note.textContent = '지금 꾸미고 있는 판이에요. 목록에서 예전 판을 골라 봐요.'; return; }
    note.textContent = '판을 불러오고 있어요…';
    try {
      const got = await readVersion(v.key);
      if (mine !== token) return;
      if (!got) throw new Error('VERSION_NOT_FOUND');
      loaded = got;
      show(got.record.slides, aspectOf(got.record));
      note.textContent = `${whenLabel(v.at, now)} 판 · ${got.record.slides.length}장이에요. 되돌려도 지금 판은 기록에 남아요.`;
      restore.disabled = copy.disabled = false;
    } catch (error) {
      if (mine !== token) return;
      console.warn(error);
      preview.replaceChildren();
      note.textContent = error?.code === 'MISSING_ASSET' ? '이 판의 사진 일부를 찾지 못해 열 수 없어요.' : '이 판을 읽지 못했어요.';
    }
  };
  const row = (v) => {
    const b = el('button', { class: 'cv-history-row', type: 'button', 'aria-pressed': 'false', dataset: { historyKey: v ? String(v.key) : 'now' }, onClick: () => pick(v, b) },
      el('span', { class: 'cv-history-when', text: v ? whenLabel(v.at, now) : '지금 판' }),
      el('span', { class: 'cv-history-why', text: v ? `${HISTORY_REASONS[v.reason] || ''} · ${v.pages}장` : '꾸미고 있는 그대로' }));
    return el('li', {}, b);
  };
  list.append(row(null), ...versions.map(row));
  restore.addEventListener('click', async () => {
    if (!loaded) return;
    restore.disabled = copy.disabled = true; note.textContent = '되돌리고 있어요…';
    const result = await restoreVersion(O, loaded);
    if (result !== true && list.isConnected) { note.textContent = result; restore.disabled = copy.disabled = false; }
  });
  copy.addEventListener('click', async () => {
    if (!loaded) return;
    copy.disabled = true;
    try {
      S.list ??= await listCards();
      if (homeEntries(S.list, homeGroups(S.list)).length >= MAX_DESIGNS) { note.textContent = '새 그림을 둘 공간이 없어요. 내 그림 목록을 확인해 주세요.'; copy.disabled = false; return; }
      const made = await putDesign({ ...copyRecord({ ...loaded.record, name: O.record.name }), updatedAt: Date.now() });
      upsert(made); if (accountFor(made)) pusher.queue(made);
      note.textContent = `"${made.name}"(으)로 꺼냈어요. 내 그림에서 열 수 있어요. 지금 그림은 그대로예요.`;
      done.focus();                                 // 누른 단추가 꺼져도 Esc 로 닫히게 창 안에 둔다
    } catch (error) { console.warn(error); note.textContent = `꺼내지 못했어요 (${error?.code || '저장소 오류'}). 저장 공간을 확인해 주세요.`; copy.disabled = false; }
  });
  openModal(el('section', { class: 'cv-history', 'aria-labelledby': 'cv-history-title', onKeydown: escCloses },
    el('h2', { id: 'cv-history-title', text: '버전 기록' }),
    el('p', { class: 'cv-down-note', text: `그림을 열 때와 고치는 동안 10분마다 판이 이 기기에 저절로 남아요(최근 20판 + 그 앞은 날마다 한 판).${O.materialDeck ? ' 여러 파트로 된 자료는 지금 연 파트의 기록이에요.' : ''} 바탕 영상 파일은 기록에 들지 않아요.` }),
    el('div', { class: 'cv-history-body' }, list, el('div', { class: 'cv-history-view' }, preview, note)),
    el('div', { class: 'cv-find-actions' }, done, copy, restore)), { wide: true, onClose: () => { token++; O.editor.refresh(); } });
  if (!versions.length) { list.append(el('li', { class: 'cv-history-empty', text: '아직 남은 판이 없어요. 다음에 이 그림을 열 때부터, 또 고치는 동안 10분마다 쌓여요.' })); }
  pick(null, list.querySelector('.cv-history-row'));
  requestAnimationFrame(() => list.querySelector('.cv-history-row')?.focus({ preventScroll: true }));
}
/**
 * 예전 판으로 되돌린다: 지금 판을 저장해 기록에 남긴 뒤(남기지 못하면 되돌리지 않는다) 그 판의 내용을 새 차례 번호로 저장하고 다시 연다.
 * 이름 · 출처 · 계정 이음은 지금 것을 둔다. 되돌렸으면 true, 아니면 알릴 글.
 */
async function restoreVersion(O, version) {
  if (S.open !== O || O.closed || O.leaving || O.recoveryRequired || moving || videoBusy(O)) return '지금은 되돌릴 수 없어요. 잠시 뒤에 다시 해 주세요.';
  const id = O.record.id, at = O.at;
  O.leaving = true; app.inert = true;
  let left = false, written = false;
  try {
    if (O.putting) await O.putting;
    let ok = await save(O, { preserveBlank: true });
    if (O.dirty) ok = await save(O, { preserveBlank: true });
    if (!ok || O.dirty || O.localOk === false) return '지금 판을 저장하지 못해 되돌리지 않았어요. 저장 공간을 확인해 주세요.';
    const current = await getDesign(id);
    if (!current) return '이 그림을 찾지 못했어요.';
    try { await addVersion(current, 'before'); }
    catch (error) { console.warn(error); return '지금 판을 기록에 남기지 못해 되돌리지 않았어요. 저장 공간을 확인해 주세요.'; }
    const saved = await putAfter(restoredRecord(current, version.record), current);
    written = true;
    drafts.drop(id);
    keepVersion(saved, 'restored', { from: version.at });
    upsert(saved);
    if (accountFor(saved)) pusher.queue(saved);
    closeModal();
    // 지금 편집기를 치우고(영상 파일은 치우지 않는다: 기록의 판이 쓸 수 있다) 되살린 그림을 다시 연다.
    await leaveEditor(O, { tidy: false });
    left = true;
    S.phase = 'home';
    await openSavedDesign(id, { slideIndex: Math.min(at, saved.slides.length - 1) });
    toast(`${whenLabel(version.at)} 판으로 되돌렸어요. 되돌리기 전 판도 기록에 있어요.`, 5000);
    return true;
  } catch (error) {
    console.warn(error);
    if (!written) return '되돌리지 못했어요. 지금 판은 그대로 있어요.';
    // 되살린 판은 저장했다: 예전 판을 든 편집기가 그것을 덮지 않게 치우고 다시 연다.
    try { if (!left) { closeModal(); await leaveEditor(O, { tidy: false }); } S.phase = 'home'; if (!S.open) await openSavedDesign(id); }
    catch { if (!S.open) { S.phase = 'home'; render(); } }
    return true;
  } finally {
    O.leaving = false;
    if (S.open === O && !O.closed) app.inert = false;
  }
}
// ---------- 내려받기: 파일 형식 → 범위 → 형식별 옵션 → 명시 실행 ----------
function exportPref() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(EXPORT_KEY)) || {}; } catch { /* 기억해 둔 것이 없다 */ }
  return {
    size: EXPORT_SIZES.some((x) => x.id === p.size) ? p.size : DEFAULT_EXPORT, jpg: p.jpg === true, all: p.all === true,
    video: p.video === true, vsize: VIDEO_SIZES.some((x) => x.id === p.vsize) ? p.vsize : DEFAULT_VIDEO, stay: STAYS.includes(p.stay) ? p.stay : DEFAULT_STAY,
  };
}
// 고른 것을 기억한다(그림과 영상의 것을 한곳에 두므로, 바뀐 것만 덮어쓴다).
function rememberExport(changes) {
  try {
    let old = {};
    try { old = JSON.parse(localStorage.getItem(EXPORT_KEY)) || {}; } catch { /* 처음이다 */ }
    localStorage.setItem(EXPORT_KEY, JSON.stringify({ ...old, ...changes }));
  } catch { /* 기억하지 못해도 괜찮다 */ }
}
const secondsText = (ms) => { const sec = Math.max(1, Math.round(ms / 1000)); return sec < 60 ? `${sec}초` : sec % 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec / 60}분`; };
const NO_VIDEO = '이 브라우저에서는 영상으로 만들 수 없어요. 크롬이나 엣지에서 해 봐요.';
function askDownload(O, btn) {
  if (videoBusy(O)) return;
  O.editor.quiet();          // 틀어 보던 영상을 멈춘다(창 뒤에서 소리가 나지 않게)
  const aspect = aspectOf(O.record);
  const n = O.slides.length;
  const pref = exportPref();
  const can = canMakeVideo();
  // 영상에 담을 쪽: PPT 면 모든 파트(전체 자료)의 쪽을 차례대로, 아니면 이 그림의 장들. 쪽 번호는 왼쪽 목록과 같다(숨긴 장도 센다).
  let filmAll;
  try { filmAll = lessonPages(O).map((v) => v.page); } catch { filmAll = currentSlides(O); }
  const pick = { kind: pref.video && can ? 'video' : pref.jpg ? 'jpg' : 'png', all: pref.all && n > 1, stay: pref.stay, pptxMode: 'editable', htmlNotes: false, printLayout: cardPaper(aspect) ? 'cards' : 'slides', printEdge: isPaper(aspect) ? 'full' : 'margin', clear: false, gifWidth: 480, size: pref.size, vsize: pref.vsize,
    range: false, from: 1, to: filmAll.length, readFit: true, voice: true };
  // 장마다 바탕에 깐 영상이 있는지: ''(없다) · 'yes'(있다) · 'gone'(있는데 그 파일이 이 기기에 없다. 조금 뒤에 알게 된다)
  const scenes = currentSlides(O).map((d) => (hasVideo(d) ? 'yes' : ''));
  currentSlides(O).forEach((d, i) => {
    const src = slideVideo(d).video?.src;
    if (src) sceneUrl(src).then((url) => { if (!url) { scenes[i] = 'gone'; if (body.isConnected) draw(); } });
  });
  // 바탕에 깐 영상을 움직이는 채로 · 소리와 함께 담을 수 있는 브라우저인지(아니면 첫 모습의 멈춘 그림으로 담긴다).
  const live = canFilmScenes();
  // 내보낼 장들에 깐 영상이 어떻게 나오는지 알려 주는 글(없으면 빈 글).
  const sceneNote = (list, video) => {
    const have = list.filter(Boolean);
    if (!have.length) return '';
    const gone = have.filter((s) => s === 'gone').length;
    if (gone === have.length) return '바탕에 깐 영상이 이 기기에 없어서, 그 장은 바탕색만 나와요.';
    const lost = gone ? ' 이 기기에 없는 영상은 바탕색만 나와요.' : '';
    if (!video) return `바탕에 깐 영상은 첫 모습이 그림으로 나와요.${lost}`;
    return live ? `바탕에 깐 영상은 움직이는 채로, 소리와 함께 담겨요. 그 장은 영상이 끝날 때까지 이어져요.${lost}`
      : `이 브라우저에서는 바탕에 깐 영상이 첫 모습의 멈춘 그림으로 들어가요(소리도 없어요). 크롬이나 엣지에서 만들면 움직이는 채로 담겨요.${lost}`;
  };
  // 영상에 담을 쪽들의 바탕 영상(위의 scenes 와 같은 뜻. 쪽의 이름표로 찾는다).
  const filmScenes = new Map(filmAll.map((d) => [d.id, hasVideo(d) ? 'yes' : '']));
  filmAll.forEach((d) => {
    const src = slideVideo(d).video?.src;
    if (src) sceneUrl(src).then((url) => { if (!url) { filmScenes.set(d.id, 'gone'); if (body.isConnected) draw(); } });
  });
  // 영상에 담을 쪽: 고른 범위(왼쪽 목록의 쪽 번호) 안에서 발표에서 숨긴 장은 뺀다. [{ page, no(쪽 번호) }]
  const filmEntries = () => {
    const a = pick.range ? Math.max(1, Math.min(pick.from, filmAll.length)) : 1, b = pick.range ? Math.max(a, Math.min(pick.to, filmAll.length)) : filmAll.length;
    return filmAll.map((page, i) => ({ page, no: i + 1 })).filter((v) => v.no >= a && v.no <= b && !v.page.hidden);
  };
  // 만들 디자인들과 읽기 점검: 만들 때와 같은 계산이다(이 기기에 없는 영상은 세지 않는다). readFit 이면 읽기 시간이 모자란 장은 읽을 만큼 머문다.
  const filmWork = (stay) => {
    const entries = filmEntries();
    const designs = entries.map(({ page }) => {
      const clean = cleanDesign(page, { keepSpaces: true });
      if (filmScenes.get(page.id) === 'gone') delete clean.video;
      if (!pick.voice) delete clean.voice;        // 목소리 빼기: 녹음한 장도 고른 머무는 시간으로
      return clean;
    });
    const check = readCheck(designs, { stay, scenes: live });
    return { entries, check, designs: pick.readFit ? check.fit : designs };
  };
  // 영상의 길이(ms)
  const filmMs = (stay) => filmPlan(filmWork(stay).designs, { stay, scenes: live }).ms;
  // 카드로 찍기 칸(app/print-cards.js): 처음 고를 때 만들고, 창이 열려 있는 동안 고른 값을 기억한다.
  let cards = null;
  const cardPick = () => {
    if (cards) return cards;
    let all;
    try { all = lessonPages(O); } catch { all = currentSlides(O).map((page) => ({ record: O.record, page })); }
    return cards = printCards({ aspect, pages: all.filter((v) => !v.page.hidden).map((v) => ({ page: v.page, aspect: aspectOf(v.record), ratio: canvasRatioOf(v.record).id })),
      view: (v) => templateView(v.page, v.ratio), onChange: () => { summaryDetail.textContent = pdfDetail(); } });
  };
  const pdfDetail = () => (pick.printLayout === 'cards' ? `${cardPick().text()}. 인쇄 창에서 PDF로 저장할 수 있어요.`
    : `${PRINT_LAYOUTS.find((v) => v.id === pick.printLayout).name}${pick.printLayout === 'slides' && pick.printEdge === 'full' ? ' · 꽉 차게' : ''} · 인쇄 창에서 PDF로 저장할 수 있어요.`);
  const lead = el('p', { class: 'muted', text: '파일 형식과 저장할 쪽을 고른 뒤 내려받으세요.' });
  const body = el('div', { class: 'cv-down-body' });
  const summaryTitle = el('b');
  const summaryDetail = el('small');
  const submit = el('button', { class: 'btn btn-primary cv-down-submit', type: 'button', 'data-download-save': '', onClick: () => {
    // 옵션을 고를 때는 만들지 않는다. 마지막 단추에서만 현재 선택을 실행한다.
    if (pick.kind === 'pptx') { makePptx(O, {all: pick.all, mode: pick.pptxMode}); return; }
    if (pick.kind === 'html') { makeHtmlLesson(O, {notes: pick.htmlNotes}); return; }
    if (pick.kind === 'pdf') { printDeck(O, {layout: pick.printLayout, edge: pick.printEdge, cards: pick.printLayout === 'cards' ? cardPick().options() : {}}); return; }
    if (pick.kind === 'gif') { makeGif(O, {stay: pick.stay, width: pick.gifWidth}); return; }
    if (pick.kind === 'link') { if (copyAction) { closeModal(); openCopyFromEditor(O); } else if (copyLink) { closeModal(); openGuestLink(O); } return; }
    if (pick.kind === 'onbatang') { makeOnbatangFile(O); return; }
    if (pick.kind === 'video' && (!can || !filmEntries().length || filmMs(pick.stay) > MAX_FILM_SECONDS * 1000)) return;
    closeModal();
    if (pick.kind === 'video') {
      rememberExport({video: true, vsize: pick.vsize, stay: pick.stay});
      makeVideo(O, {vsize: pick.vsize, stay: pick.stay, designs: filmWork(pick.stay).designs});
    } else {
      rememberExport({size: pick.size, jpg: pick.kind === 'jpg', all: pick.all, video: false});
      download(O, btn, {size: pick.size, jpg: pick.kind === 'jpg', all: pick.all, clear: pick.clear && pick.kind === 'png'});
    }
  } });
  const box = el('div', {class: 'cv-down-ask'},
    el('div', {class: 'cv-down-head'}, el('h2', {id: 'cv-download-title', text: '내려받기'}), lead), body,
    el('div', {class: 'cv-down-footer'},
      el('div', {class: 'cv-down-summary', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true'}, summaryTitle, summaryDetail),
      el('div', {class: 'cv-down-actions'}, el('button', {class: 'btn btn-ghost cv-down-cancel', type: 'button', onClick: closeModal}, '취소'), submit)));
  const set = (changes) => {
    Object.assign(pick, changes);
    draw();
  };
  const chip = (label, on, onClick, data, more = {}) => el('button', { class: `btn chip${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), dataset: data, onClick, ...more }, label);
  const section = (label, ...children) => el('fieldset', {class: 'cv-down-section'}, el('legend', {class: 'cv-down-heading', text: label}), ...children);
  const choice = (className, name, desc, on, data, changes, more = {}) => el('button', {
    class: className, type: 'button', 'aria-pressed': String(on), dataset: data, onClick: () => set(changes), ...more,
  }, el('b', {text: name}), el('small', {text: desc}));
  const sizeButton = ({ id, name, desc, width, height, last, note, onPick }) => el('button', { class: `cv-size${last ? ' last' : ''}`, type: 'button', 'aria-pressed': String(last), dataset: { size: id }, onClick: onPick },
    el('b', { text: name }), el('span', { class: 'cv-size-px', text: `${width} × ${height}` }), el('small', { text: desc }),
    note ? el('span', { class: 'cv-size-last', text: note }) : null);
  const imageSizes = () => exportSizesFor(aspect).map((size) => sizeButton({
    ...size, ...exportSize(size.id, aspect), last: size.id === exportSize(pick.size, aspect).id, note: size.id === DEFAULT_EXPORT ? '추천' : '',
    onPick: () => set({size: size.id}),
  }));
  const videoSizes = () => VIDEO_SIZES.map((size) => sizeButton({
    ...size, ...videoSize(aspect, size.short), last: size.id === pick.vsize, note: size.id === DEFAULT_VIDEO ? '추천' : '',
    onPick: () => set({vsize: size.id}),
  }));
  const draw = () => {
    // 누른 단추와 스크롤 위치를 유지한다. 비동기 영상 확인도 선택을 방해하지 않는다.
    const active = body.contains(document.activeElement) ? {...document.activeElement.dataset} : null;
    const held = cards?.node.contains(document.activeElement) ? document.activeElement : null;      // 카드로 찍기 칸은 그대로 다시 놓이므로 적던 칸으로 돌아간다
    const scrollTop = body.scrollTop;
    const video = pick.kind === 'video';
    const pptx = pick.kind === 'pptx';
    const html=pick.kind==='html';
    const pdf=pick.kind==='pdf',gif=pick.kind==='gif',link=pick.kind==='link',whole=pick.kind==='onbatang';
    const scopeN=(pptx||html||pdf||gif||link||whole)&&O.materialDeck?O.materialDeck.documents.reduce((total,row)=>total+(row.id===O.record.id?O.slides.length:row.slides.length),0):n;
    const scopeAt=pptx&&O.materialDeck?materialPages(O).findIndex(value=>value.record.id===O.record.id&&value.index===O.at):O.at;
    const film = video ? filmWork(pick.stay) : null;
    const ms = video ? filmPlan(film.designs, { stay: pick.stay, scenes: live }).ms : 0;
    const long = ms > MAX_FILM_SECONDS * 1000;
    const rows = [section('파일 형식', el('div', {class: 'cv-down-formats'},
      choice('cv-down-format', 'PNG', '또렷한 그림', pick.kind === 'png', {type: 'png'}, {kind: 'png'}),
      choice('cv-down-format', 'JPG', '용량이 작은 그림', pick.kind === 'jpg', {type: 'jpg'}, {kind: 'jpg'}),
      choice('cv-down-format', 'PPTX', 'PowerPoint 파일', pptx, {type: 'pptx'}, {kind: 'pptx'}),
      choice('cv-down-format', 'HTML 수업', '인터넷 없이 슬라이드 모핑과 활동 실행', html, {type: 'html'}, {kind: 'html'}),
      choice('cv-down-format', 'PDF·인쇄', '종이로 뽑거나 PDF로 저장', pdf, {type: 'pdf'}, {kind: 'pdf'}),
      choice('cv-down-format', 'GIF', '저절로 넘어가는 움직이는 그림', gif, {type: 'gif'}, {kind: 'gif'}),
      choice('cv-down-format', '링크 공유', '받은 사람이 열어 바로 고쳐요', link, {type: 'link'}, {kind: 'link'}),
      choice('cv-down-format', '온바탕 파일', '고친 그대로 옮겨 다시 열기', whole, {type: 'onbatang'}, {kind: 'onbatang'}),
      choice('cv-down-format', '영상', '움직임까지 담기', video, {type: 'video'}, {kind: 'video'}, can ? {} : {disabled: true, title: NO_VIDEO})))];
    if(whole){
      // 온바탕 파일: 이 자료(PPT 면 모든 파트)를 고친 그대로 한 파일에. 다른 기기 · 다른 온바탕의 첫 화면 "온바탕 파일 열기"로 그대로 연다.
      const gone=[...filmScenes.values()].filter(v=>v==='gone').length;
      rows.push(section('담을 것',el('p',{class:'cv-down-note',dataset:{fileScope:String(scopeN)},text:`이 자료 전체 ${scopeN}쪽${O.materialDeck?`(파트 ${O.materialDeck.documents.length}개)`:''}을 고친 그대로 파일 하나(.onbatang)에 담아요.`}),
        el('p',{class:'cv-down-note',text:'사진 · 바탕 영상 · 움직임 · 글자 효과 · 전환 · 발표자 노트 · 숨긴 장 · 쪽 차례까지 모두 그대로예요.'}),
        el('p',{class:'cv-down-note',text:'다른 컴퓨터의 온바탕(공용 온바탕 onbatang.web.app 또는 GBE-AI Lab)에서 첫 화면의 "온바탕 파일 열기"로 열면 그대로 이어서 고치고 발표해요.'}),
        gone?el('p',{class:'cv-down-note warn',role:'note',text:`바탕 영상 ${gone}개는 이 기기에도 없어서 담지 못해요(이 기기에서처럼 그 장은 영상 자리만 보여요).`}):null));
    }
    else if(link&&!copyAction&&copyLink){
      // 7일 링크(공용 온바탕 · 누구나): 만든 때부터 7일 동안 열리고 그 뒤에는 서버에서 지워진다. 바탕 영상은 빠진다.
      const films=filmAll.filter(p=>hasVideo(p)).length;
      rows.push(section('링크로 보낼 것',el('p',{class:'cv-down-note',text:`이 자료 전체 ${scopeN}쪽${O.materialDeck?`(파트 ${O.materialDeck.documents.length}개)`:''}을 링크 하나로 보내요.`}),
        el('p',{class:'cv-down-note',dataset:{linkModes:''}},el('b',{text:'두 가지로 만들어요. '}),'보기 링크: 받은 사람이 발표처럼 그대로 봐요(고칠 수 없어요). 고치기 링크: 받은 사람의 온바탕에 사본이 생겨 바로 고쳐요.'),
        el('p',{class:'cv-down-note',dataset:{guestTerms:''}},el('b',{text:'7일 동안만 열려요. '}),'7일이 지나면 링크와 자료가 서버에서 저절로 지워져요. 사진 포함 60MB까지, HTML 한 장은 100MB까지 공유할 수 있어요. 하루에 5개까지 만들 수 있어요.'),
        el('p',{class:'cv-down-note',text:'사진 · 움직임 · 발표자 노트까지 그대로 가요. 오래 두고 보내려면 "온바탕 파일"을 써 주세요.'}),
        films?el('p',{class:'cv-down-note warn',role:'note',text:`바탕 영상 ${films}개는 7일 링크에 실리지 않아요(유튜브 주소로 넣은 영상은 그대로 틀어져요). 영상까지 보내려면 "온바탕 파일"을 써 주세요.`}):null));
    }
    else if(link){
      // 링크 공유: 링크만 보내면 받은 사람의 브라우저(공용 온바탕)에 이 자료의 사본이 생겨 로그인 없이 바로 고친다.
      rows.push(section('링크로 보낼 것',el('p',{class:'cv-down-note',text:`이 자료 전체 ${scopeN}쪽${O.materialDeck?`(파트 ${O.materialDeck.documents.length}개)`:''}을 링크 하나로 보내요.`}),
        el('p',{class:'cv-down-note',text:'받은 사람이 링크를 열면 그 사람 브라우저의 온바탕에 사본이 생겨 로그인 없이 바로 고칠 수 있어요. 받은 사람이 고쳐도 내 자료는 그대로예요.'}),
        el('p',{class:'cv-down-note',text:'사진 · 움직임 · 발표자 노트까지 그대로 가요. 바탕 영상은 한 개 20MB까지 함께 가요.'})));
      if(!copyAction)rows.push(el('div',{class:'cv-down-note warn',role:'note',dataset:{copyMembers:''}},el('b',{text:'GBE-AI Lab 회원만 링크를 만들 수 있어요. '}),
        'GBE-AI Lab(gbe.ai.kr)에 로그인한 선생님은 GBE-AI Lab 스튜디오의 온바탕에서 이 칸으로 링크를 만들어요. 받는 사람은 회원이 아니어도 돼요.'));
    }
    else if (video) {
      // 담을 쪽: 모든 쪽(PPT 면 모든 파트) 또는 범위. 발표에서 숨긴 장은 빼고 차례대로 이어 담는다.
      const total = filmAll.length, hiddenIn = filmAll.filter((p, i) => p.hidden && (!pick.range || (i + 1 >= pick.from && i + 1 <= pick.to))).length;
      const num = (key, label) => el('label', { class: 'cv-down-num' }, el('input', { type: 'number', min: '1', max: String(total), value: String(pick[key]), inputmode: 'numeric', 'aria-label': label, dataset: { filmRange: key },
        onChange: (e) => { const v = Math.max(1, Math.min(total, Math.round(Number(e.target.value)) || 1)); set(key === 'from' ? { from: v, to: Math.max(v, pick.to) } : { to: v, from: Math.min(v, pick.from) }); } }), label);
      rows.push(section('담을 쪽', total > 1 ? el('div', { class: 'cv-down-chips' },
        chip(`모든 쪽 (${total}쪽)`, !pick.range, () => set({ range: false }), { filmScope: 'all' }),
        chip('범위 정하기', pick.range, () => set({ range: true }), { filmScope: 'range' })) : null,
        pick.range && total > 1 ? el('div', { class: 'cv-down-range' }, num('from', '쪽부터'), num('to', '쪽까지')) : null,
        el('p', { class: 'cv-down-note', dataset: { filmCount: String(film.entries.length) }, text: `${film.entries.length}쪽을 차례대로 영상 하나에 담아요.${O.materialDeck ? ' PPT 의 모든 파트를 이어요.' : ''}${hiddenIn ? ` 발표에서 숨긴 장 ${hiddenIn}개는 빼요.` : ''}` }),
        film.entries.length ? null : el('p', { class: 'cv-down-note warn', role: 'status', text: '담을 쪽이 없어요. 범위를 넓히거나 숨긴 장을 다시 보이게 해 주세요.' })));
    }
    else rows.push(section('저장할 쪽', pdf||gif?el('p',{class:'cv-down-note',text:`전체 ${scopeN}쪽을 차례대로 담아요. 발표에서 숨긴 장은 빼요.`}):html?el('p',{class:'cv-down-note',text:`전체 ${scopeN}쪽과 픽셀아트 활동을 한 HTML 파일로 담아요. 발표에서 숨긴 장은 빼요.`})
      : scopeN > 1 ? el('div', {class: 'cv-down-chips'},
        chip(`지금 장 (${scopeAt + 1}번째)`, !pick.all, () => set({all: false}), {scope: 'one'}),
        chip(`모든 장 (${scopeN}장)`, pick.all, () => set({all: true}), {scope: 'all'}))
        : el('p', {class: 'cv-down-note', text: '지금 장 (1장)'})));
    if (pptx) rows.push(section('PPTX 방식', el('div', {class: 'cv-down-modes'},
      choice('cv-down-mode', '편집형', '글·기본 도형·사진을 따로 수정해요.', pick.pptxMode === 'editable', {pptx: 'editable'}, {pptxMode: 'editable'}),
      choice('cv-down-mode', '이미지형', '화면 모습을 한 장의 그림으로 담아요.', pick.pptxMode === 'image', {pptx: 'image'}, {pptxMode: 'image'})),
      el('p', {class: 'cv-down-note', text: pick.pptxMode === 'editable'
        ? '지원하지 않는 조각은 개별 이미지로 담아요. 글꼴 파일은 포함하지 않아 여는 기기에 해당 글꼴이 필요해요.'
        : '글이나 요소를 따로 수정하기는 어려워요.'}),
      el('p', {class: 'cv-down-note', text: '영상과 움직임은 정지한 모습으로 담아요.'})));
    else if(html){
      rows.push(el('p',{class:'cv-down-note',text:'브라우저에서 같은 화면으로 슬라이드와 픽셀아트를 실행해요. 일반 슬라이드는 그림으로, 영상·움직임은 정지한 모습으로 담아요. 만든 결과를 포함해 HTML을 다시 내려받을 수 있어요. 온바탕과 같은 발표 모드(단축키·펜·전체 보기·발표자 화면)로 띄울 수 있어요.'}));
      // 발표자 노트는 선생님 것이다: 학생에게 나눠 줄 파일에 실수로 담기지 않게 처음에는 빼 둔다.
      rows.push(section('발표자 노트',el('div',{class:'cv-down-chips'},
        chip('넣지 않기 · 학생에게 줄 때',!pick.htmlNotes,()=>set({htmlNotes:false}),{notes:'off'}),
        chip('함께 넣기 · 내가 발표할 때',pick.htmlNotes,()=>set({htmlNotes:true}),{notes:'on'})),
        el('p',{class:'cv-down-note',text:pick.htmlNotes?'노트는 발표자 화면(S)에서만 보여요. 이 파일을 받은 사람은 파일 안의 노트를 볼 수 있어요.':'노트를 빼고 담아요. 슬라이드와 활동은 그대로예요.'})));
    }
    else if(gif){
      // GIF: 장마다 한 장의 그림이 정한 시간만큼 머물고 끝나면 처음부터(움직임·영상은 멈춘 모습). 학급 게시판·메신저에 올리기 좋게 작다.
      rows.push(section('장마다 머무는 시간',el('div',{class:'cv-down-chips'},...STAYS.map(sec=>chip(`${sec}초`,pick.stay===sec,()=>set({stay:sec}),{stay:String(sec)}))),
        currentSlides(O).some(p=>p.dur)?el('p',{class:'cv-down-note',text:'리허설로 잰 시간이 있는 장은 그 시간만큼 머물러요.'}):null));
      rows.push(section('크기',el('div',{class:'cv-down-chips'},
        chip('작게 · 가로 480px',pick.gifWidth===480,()=>set({gifWidth:480}),{gifWidth:'480'}),
        chip('보통 · 가로 800px',pick.gifWidth===800,()=>set({gifWidth:800}),{gifWidth:'800'})),
        el('p',{class:'cv-down-note',text:'GIF 는 256색까지라 사진은 조금 거칠어 보일 수 있어요. 움직임·영상은 멈춘 모습으로 나와요.'})));
    }
    else if(pdf){
      // 인쇄 모양: 슬라이드 한 장씩(가로) · 노트와 함께(세로, 파워포인트의 노트 페이지) · 한 쪽에 여러 장(유인물)
      rows.push(section('인쇄 모양',el('div',{class:'cv-down-chips'},
        ...PRINT_LAYOUTS.map(v=>chip(v.name,pick.printLayout===v.id,()=>set({printLayout:v.id}),{printLayout:v.id}))),
        el('p',{class:'cv-down-note',text:PRINT_LAYOUTS.find(v=>v.id===pick.printLayout).hint})));
      if(pick.printLayout==='slides')rows.push(section('여백',el('div',{class:'cv-down-chips'},
        ...PRINT_EDGES.map(v=>chip(v.name,pick.printEdge===v.id,()=>set({printEdge:v.id}),{printEdge:v.id}))),
        el('p',{class:'cv-down-note',text:PRINT_EDGES.find(v=>v.id===pick.printEdge).hint})));
      if(pick.printLayout==='cards')rows.push(cardPick().node);
      rows.push(el('p',{class:'cv-down-note',text:'인쇄 창이 열리면 프린터로 뽑거나, 대상에서 "PDF로 저장"을 골라 PDF 파일로 저장해요. 영상·움직임은 멈춘 모습으로 나와요.'}));
    }
    else if (!link && !whole) rows.push(section(video ? '영상 화질' : '이미지 화질',
      el('p', {class: 'cv-down-note', text: '클수록 또렷하지만 파일 용량이 커져요.'}),
      el('div', {class: `cv-sizes${video ? ' two' : ''}`}, ...(video ? videoSizes() : imageSizes()))));
    // 바탕이 투명한 PNG: 글과 그림만 남겨 다른 문서나 사진 위에 얹을 때 쓴다. JPG 는 투명한 곳을 담지 못한다.
    // HTML 장과 웹사이트 장은 화면 전체가 한 장의 그림이라 투명해질 바탕이 없다.
    const webs = pick.kind === 'png' ? (pick.all ? currentSlides(O) : [currentSlides(O)[O.at]]).filter((d) => d?.web).length : 0;
    if (webs === (pick.all ? n : 1)) pick.clear = false;
    else if (pick.kind === 'png') rows.push(section('바탕', el('div', {class: 'cv-down-chips'},
      chip('바탕까지 담기', !pick.clear, () => set({clear: false}), {clear: 'off'}),
      chip('투명하게', pick.clear, () => set({clear: true}), {clear: 'on'})),
      el('p', {class: 'cv-down-note', text: pick.clear ? '바탕색과 바탕에 깐 영상은 빼고 글과 그림만 담아요. 다른 문서나 사진 위에 얹기 좋아요.' : '보이는 그대로 바탕색까지 담아요.'}),
      pick.clear && webs ? el('p', {class: 'cv-down-note warn', text: `HTML 장과 웹사이트 장은 투명해지지 않고 보이는 그대로 담겨요(${webs}장).`}) : null));
    if (video) {
      // 한 장이 얼마나 머무는지만 고른다(바탕에 영상을 깐 장은 그 영상이 끝날 때까지 이어진다).
      rows.push(section('장마다 머무는 시간', el('div', {class: 'cv-down-chips'}, ...STAYS.map((sec) => chip(`${sec}초`, pick.stay === sec, () => set({stay: sec}), {stay: String(sec)}))),
        el('p', {class: 'cv-down-note', text: '바탕에 깐 영상이 있는 장은 그 영상이 끝날 때까지 이어져요.'}),
        film.entries.some((v) => v.page.dur) ? el('p', {class: 'cv-down-note', text: '리허설로 잰 시간이 있는 장은 그 시간만큼 머물러요.'}) : null));
      // 녹음한 목소리: 녹음한 장은 녹음한 시간만큼 머물고 그 장의 목소리가 함께 들어간다(빼면 그 장도 고른 시간으로).
      const voiced = film.entries.filter((v) => v.page.voice).length;
      if (voiced) rows.push(section('녹음한 목소리', el('div', {class: 'cv-down-chips'},
        chip('목소리 넣기', pick.voice, () => set({voice: true}), {voice: 'on'}),
        chip('목소리 빼기', !pick.voice, () => set({voice: false}), {voice: 'off'})),
        el('p', {class: 'cv-down-note', dataset: {voiceCount: String(voiced)}, text: pick.voice ? `녹음한 ${voiced}쪽은 녹음한 시간만큼 머물고, 그 목소리가 영상에 함께 들어가요. 누를 때 나오는 요소는 녹음하며 누른 때에 나와요.` : '녹음한 쪽도 고른 머무는 시간으로 담고 목소리는 빼요.'})));
      // 읽기 시간 점검: 장마다 머무는 시간 안에 글을 다 읽을 수 있는지. 모자란 장은 영상에서만 더 머물게 한다(편집 자료는 그대로).
      const short = film.check.short;
      if (short.length) {
        const list = short.slice(0, 4).map((x) => `${film.entries[x.index].no}쪽(읽는 데 약 ${Math.ceil(x.need)}초 · 지금 ${Math.round(x.have)}초)`).join(', ') + (short.length > 4 ? ` 외 ${short.length - 4}쪽` : '');
        rows.push(section('읽기 시간', el('p', { class: `cv-down-note${pick.readFit ? '' : ' warn'}`, dataset: { readShort: String(short.length) }, text: `${short.length}쪽은 고른 시간 안에 글을 다 읽기 어려워요: ${list}.` }),
          el('div', { class: 'cv-down-chips' },
            chip('모자란 쪽은 읽을 만큼 더 머물기', pick.readFit, () => set({ readFit: true }), { readFit: 'on' }),
            chip('고른 시간 그대로', !pick.readFit, () => set({ readFit: false }), { readFit: 'off' })),
          el('p', { class: 'cv-down-note', text: `한글은 1초에 ${READ.cjk}자, 영문 · 숫자는 ${READ.other}자로 세고 ${READ.pad}초를 더해요. 영상에서만 늘리고 편집 자료는 그대로예요.` })));
      } else if (film.entries.length) rows.push(el('p', { class: 'cv-down-note', dataset: { readShort: '0' }, text: '모든 쪽의 글을 머무는 시간 안에 읽을 수 있어요.' }));
      // 100장까지 되면서 모든 쪽을 담으면 이 한도를 넘기 쉽다: 지금 길이와 함께 "범위 정하기"로 나눠 만드는 길을 먼저 알려 준다.
      if (long) rows.push(el('p', { class: 'cv-down-note warn', role: 'status', dataset: { filmLong: '' }, text: `영상은 ${MAX_FILM_SECONDS / 60}분까지 만들 수 있어요(지금 약 ${Math.ceil(ms / 60000)}분). "범위 정하기"로 쪽을 나눠 따로 만들어요.${pick.readFit && film.check.short.length ? ' 읽기 시간을 "고른 시간 그대로"로 하거나' : ''} 머무는 시간 · 바탕에 깐 영상의 쓸 구간을 줄여도 돼요.` }));
      // 바탕에 깐 영상이 어떻게 담기는지 미리 알려 준다(멈춘 그림으로 담기거나 빠지는 것이 있을 때는 눈에 띄게).
      const filmed = film.entries.map((v) => filmScenes.get(v.page.id));
      const note = sceneNote(filmed, true);
      if (note) rows.push(el('p', { class: `cv-down-note${live && !filmed.includes('gone') ? '' : ' warn'}`, text: note }));
    }
    if (!video && !whole && sceneNote(pick.all ? scenes : [scenes[O.at]], false)) rows.push(el('p', { class: 'cv-down-note', text: sceneNote(pick.all ? scenes : [scenes[O.at]], false) }));
    if (!can) rows.push(el('p', { class: 'cv-down-note', text: NO_VIDEO }));
    body.replaceChildren(...rows);
    body.scrollTop = scrollTop;
    if (held) held.focus({preventScroll: true});
    else if (active && Object.keys(active).length) body.querySelector(Object.entries(active).map(([k, v]) => `button[data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${v}"]`).join(''))?.focus({preventScroll: true});
    const range = video ? `${pick.range ? `${pick.from}~${pick.to}쪽 · ` : ''}${film.entries.length}쪽` : html || pdf || gif || link || whole || pick.all ? `모든 장 ${scopeN}장` : `지금 장 (${scopeAt + 1}/${scopeN})`;
    const label = whole ? '온바탕 파일' : link ? '링크 공유' : gif ? 'GIF' : pdf ? 'PDF·인쇄' : video ? '영상' : pptx ? `PPTX ${pick.pptxMode === 'editable' ? '편집형' : '이미지형'}` : pick.kind.toUpperCase();
    summaryTitle.textContent = `${label} · ${range}`;
    const px = video ? videoSize(aspect, VIDEO_SIZES.find(size => size.id === pick.vsize).short) : exportSize(pick.size, aspect);
    summaryDetail.textContent = whole?'고친 그대로 한 파일(.onbatang) · 다른 기기의 온바탕에서 그대로 열어요.':link&&!copyAction&&copyLink?'누구나 만드는 7일 링크 · 7일이 지나면 서버에서 저절로 지워져요.':link?(copyAction?'링크를 만들면 복사 · QR로 나눠요. 언제든 끄거나 지울 수 있어요.':'GBE-AI Lab 회원(로그인한 선생님)만 만들 수 있어요.'):gif?`가로 ${pick.gifWidth}px · 장마다 ${pick.stay}초 · 끝나면 처음부터 되풀이해요.`:pdf?pdfDetail():html?'인터넷 연결 없이 실행하는 수업 파일 · 원본은 보존돼요.':pptx ? 'PPTX 한 파일 · 원본과 편집 자료는 그대로 보관돼요.' : video
      ? `${px.width} × ${px.height}px · 약 ${secondsText(ms)} · 만든 뒤 미리보고 저장해요.`
      : `${px.width} × ${px.height}px${pick.clear && pick.kind === 'png' ? ' · 투명한 바탕' : ''} · ${pick.all && n > 1 ? `${label} ${n}장을 ZIP 한 파일로 저장해요.` : '그림 한 파일로 저장해요.'}`;
    submit.disabled = (video && (long || !film.entries.length)) || (link && !copyAction && !copyLink);
    submit.toggleAttribute('data-pptx-save', pptx);
    submit.replaceChildren(...face(link ? 'link' : 'download', link ? '링크 만들기' : whole ? '온바탕 파일 내려받기' : gif ? 'GIF 내려받기' : pdf ? '인쇄 창 열기' : video ? '영상 만들기' : `${pptx ? 'PPTX' : label} 내려받기`));
  };
  draw();
  const wasInert = app.inert;
  openModal(box, {onClose: () => { app.inert = wasInert; if (btn.isConnected) btn.focus({preventScroll: true}); }});
  const panel = box.closest('.modal-panel');
  app.inert = true;
  panel.classList.add('download-panel');
  panel.parentElement.classList.add('download-backdrop');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'cv-download-title');
  panel.addEventListener('keydown', e => {
    e.stopPropagation(); // 뒤쪽 편집기의 단축키가 열려 있는 창에 반응하지 않게 한다.
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
    if (e.key === 'Tab') {
      const buttons = [...panel.querySelectorAll('button:not(:disabled)')];
      const first = buttons[0], last = buttons.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  body.querySelector('[aria-pressed="true"]')?.focus({preventScroll: true});
}
const saveBlob = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
// ---------- 온바탕 파일: 고친 그대로 내려받기 · 열기(app/onbatang-file.js) ----------
// 파일 이름: 자료의 이름(파일 이름에 쓸 수 없는 글자는 뺀다). 이름이 없으면 날짜.
const fileTitle = (name) => String(name || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || fileName();
// 온바탕 파일로 받은 글꼴(app/file-fonts.js)을 글꼴 목록에 더한다. 이미 있는 글꼴은 그대로 둔다.
function addFileFonts(list) {
  const have = new Set(fontList().map((f) => f.id)), fresh = list.filter((f) => !have.has(f.id)).map(fontEntry);
  if (!fresh.length) return;
  configure({ fonts: [...fontList(), ...fresh] });
  registerFonts(fresh);
}
async function loadFileFonts() {
  try { addFileFonts(await listFileFonts()); } catch (error) { console.warn(error); }
}
// 그림들이 쓰는 글꼴 가운데 온바탕에 들어 있지 않은 것(GBE-AI Lab 글꼴 · 온바탕 파일로 받은 글꼴): 파일과 사용 허락 글을 함께 담는다.
async function fileFonts(records, kit) {
  const used = kit.usedFonts(records), builtIn = new Set(ONBATANG_FONTS.map((f) => f.id)), out = [];
  for (const f of fontList()) {
    if (!used.has(f.id) || builtIn.has(f.id) || !f.url) continue;
    let blob;
    try { blob = await readFontAsset(f.url); } catch (error) { console.warn(error); throw Error(`'${f.name}' 글꼴 파일을 읽지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.`); }
    const license = typeof f.licenseText === 'string' ? f.licenseText
      : (await Promise.all([f.license].flat().filter((u) => typeof u === 'string' && u).map((u) => readFontAsset(u, 'text').catch(() => '')))).filter(Boolean).join('\n\n');
    out.push({ id: f.id, name: f.name, desc: f.desc || '', exportFamily: f.exportFamily || '', family: f.family || '', license, blob });
  }
  return out;
}
// 내려받기: 저장을 마친 뒤 이 자료의 모든 파트(이 기기에 저장된 그대로) · 쓰는 바탕 영상 파일 · 보이는 쪽 차례를 담는다.
// live: 이 기기에 저장하지 못할 때. 저장하지 않고 지금 화면에 있는 그대로 묶는다.
async function makeOnbatangFile(O, { live = false } = {}) {
  if (live && (S.open !== O || O.closed || O.leaving || app.inert || moving || videoBusy(O))) return;
  const abort = new AbortController(), status = el('p', { role: 'status', 'aria-live': 'polite', text: live ? '지금 화면을 담고 있어요…' : '고친 내용을 저장하고 있어요…' });
  openModal(el('section', { class: 'cv-file-make' }, el('h2', { text: '온바탕 파일 만들기' }), status, el('button', { class: 'btn', type: 'button', onClick: closeModal }, '취소')), { onClose: () => abort.abort() });
  try {
    if (!live) await flushSavedDesign(O.record.id, { keep: true });
    if (O.materialLoadingPromise) await O.materialLoadingPromise;
    if (abort.signal.aborted || O.closed) return;
    const ids = O.materialDeck ? O.materialDeck.documents.map((r) => r.id) : [O.record.id], records = [];
    const shown = () => { const slides = structuredClone(currentSlides(O)); return cleanRecord({ ...O.record, slides, uploads: libraryOf(O.editor.getUploads().map((u) => u.url), slides), updatedAt: O.saved && O.persistedRecord?.updatedAt ? O.persistedRecord.updatedAt + 1 : Date.now() }); };      // 마지막으로 저장한 판에 이어 쓴 것이다. 지금 때를 적으면 다시 열 때 그사이 다른 기기에서 고친 것까지 이 파일보다 앞의 것으로 본다
    for (const id of ids) {
      const record = live && id === O.record.id ? shown() : await (live ? getDesign(id).catch(() => null) : getDesign(id)) || O.materialDeck?.documents.find((r) => r.id === id);
      if (!record) throw Error('다른 파트를 불러오지 못했어요. 자료를 다시 열고 해 주세요.');
      records.push(record);
    }
    records.splice(0, records.length, ...countedRecords(O, records));
    const keys = [...new Set(records.flatMap((r) => deckVideos(r.slides)))], about = new Map((await listVideos().catch(() => [])).map((v) => [v.key, v]));
    const videos = [];
    for (const [i, key] of keys.entries()) {
      if (abort.signal.aborted) return;
      status.textContent = `바탕 영상을 담고 있어요 · ${i + 1} / ${keys.length}`;
      const blob = await sceneBlob(key);
      if (blob) videos.push({ key, blob, seconds: about.get(key)?.seconds, at: about.get(key)?.at });
    }
    const title = O.materialDeck?.title || O.record.name;
    const deck = O.materialDeck && records.length > 1 ? { title, pageOrder: materialPages(O).map((v) => v.page.id) } : null;
    const kit = await import('./onbatang-file.js');
    status.textContent = '글꼴을 담고 있어요…';
    const fonts = await fileFonts(records, kit);
    if (abort.signal.aborted || O.closed) return;
    status.textContent = '파일로 묶고 있어요…';
    const blob = await kit.packOnbatang({ title, records, deck, videos, fonts, app: ONBATANG_VERSION });
    if (abort.signal.aborted || O.closed) return;
    saveBlob(blob, `${fileTitle(title)}.${kit.FILE_EXT}`);
    closeModal();
    const pages = records.reduce((n, r) => n + r.slides.length, 0), lost = keys.length - videos.length;
    toast(`온바탕 파일을 내려받았어요(${pages}쪽${videos.length ? ` · 바탕 영상 ${videos.length}개` : ''}). 다른 기기의 온바탕 첫 화면에서 "온바탕 파일 열기"로 그대로 열어요.${lost ? ` 이 기기에 없는 바탕 영상 ${lost}개는 담지 못했어요.` : ''}`, 7000);
  } catch (error) {
    console.warn(error);
    if (abort.signal.aborted) return;
    status.textContent = error?.code === 'zip_too_large' ? '파일이 너무 커요(4GB까지). 큰 바탕 영상을 줄이거나 유튜브 주소로 바꿔 주세요.' : String(error?.message || '').startsWith('EDITOR') ? '고친 내용을 저장하지 못했어요. 저장 공간을 확인하고 다시 해 주세요.' : String(error?.message || '온바탕 파일을 만들지 못했어요. 다시 해 주세요.').slice(0, 200);
  }
}
const FILE_ERRORS = {
  not_onbatang: '온바탕 파일(.onbatang)이 아니에요. 온바탕의 내려받기에서 "온바탕 파일"로 받은 파일을 골라 주세요.',
  broken: '파일이 깨졌거나 다 받아지지 않았어요. 처음 받은 파일을 다시 골라 주세요.',
  newer: '더 새 온바탕에서 만든 파일이에요. 새로 고침해서 최신 온바탕으로 열어 주세요.',
  empty: '파일 안에 그림이 없어요.',
};
// 이 기기에 같은 그림이 이미 있을 때 묻는다: 파일 것으로 바꾸기 · 사본으로 따로 열기 · 그만두기. 'replace' | 'copy' | ''
function askFileClash(title, count) {
  return new Promise((resolve) => {
    let answer = '';
    const pickAnswer = (value) => { answer = value; closeModal(); };
    const box = el('section', { class: 'cv-file-clash', dataset: { fileClash: '' } },
      el('h2', { text: '이 기기에 이미 있는 자료예요' }),
      el('p', { text: `'${title}'${count > 1 ? `의 파트 ${count}개` : ''}가 이 기기에 벌써 있어요. 어떻게 열까요?` }),
      el('div', { class: 'cv-file-choices' },
        el('button', { class: 'btn btn-primary', type: 'button', dataset: { fileChoice: 'replace' }, onClick: () => pickAnswer('replace') }, '파일 것으로 바꾸기'),
        el('button', { class: 'btn', type: 'button', dataset: { fileChoice: 'copy' }, onClick: () => pickAnswer('copy') }, '사본으로 따로 열기'),
        el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => pickAnswer('') }, '그만두기')),
      el('p', { class: 'muted', text: '바꾸면 이 기기의 그 자료가 파일에 담긴 모습으로 돌아가고, 바꾸기 전 내용은 따로 남겨 둬요. 사본으로 열면 둘 다 남아요.' }));
    openModal(box, { onClose: () => resolve(answer) });
    box.querySelector('[data-file-choice]')?.focus();
  });
}
// 열기: 파일의 모든 내용을 확인한 뒤 영상 → 그림 차례로 이 기기에 둔다(그림이 없는 영상을 가리키지 않게). 그림 이름표 · 영상 열쇠는 파일 그대로다.
async function openOnbatangFile(file) {
  if (S.open || moving || !file) return false;
  const kit = await import('./onbatang-file.js');
  const loading = onbatangLoading({ title: '온바탕 파일을 열고 있어요', detail: '파일 안의 내용을 하나씩 확인해요.' });
  loading.node.classList.add('cv-copy-loading');
  document.body.append(loading.node);
  const wasInert = app.inert; app.inert = true;
  let got;
  try { got = await kit.readOnbatang(file, { app: ONBATANG_VERSION }); }
  catch (error) { console.warn(error); loading.node.remove(); app.inert = wasInert; toast(FILE_ERRORS[error?.code] || '온바탕 파일을 열지 못했어요. 다시 해 주세요.', 7000); return false; }
  loading.node.remove(); app.inert = wasInert;
  try {
    const list = await listCards(), here = new Set(list.map((r) => r.id));          // 첫 화면의 목록(S.list)은 다른 창에서 저장한 것을 모른다
    const clash = got.records.filter((r) => here.has(r.id)).length;
    const title = got.deck?.title || got.title || got.records[0].name;
    if (clash) {
      const choice = await askFileClash(title, got.records.length);
      if (!choice) return false;
      if (choice === 'copy') got = kit.freshCopy(got);
    }
    if ((!clash || got.records.every((r) => !here.has(r.id))) && homeEntries(list, homeGroups(list)).length >= MAX_DESIGNS) {
      toast(`이 브라우저에는 그림을 ${MAX_DESIGNS}개까지 둘 수 있어요. 안 쓰는 그림을 지우고 다시 열어 주세요.`, 7000);
      return false;
    }
    document.body.append(loading.node); app.inert = true;
    loading.update({ detail: '이 브라우저에 저장하고 있어요' });
    // 이 기기의 것을 파일 것으로 바꾼다: 바꾸기 전 모습부터 모두 남긴다(파일을 받은 뒤에 다른 기기에서 고친 것일 수 있다). 하나라도 남기지 못하면 아무것도 바꾸지 않는다.
    const twins = new Set(), aside = (twin) => { upsert(twin); twins.add(twin.name); };
    for (const record of got.records) {
      const there = await getDesign(record.id).catch(() => null);
      if (there) await places.saveBefore(there, record, 'before', 'file', aside);
    }
    // 이 온바탕에 없는 글꼴은 이 기기에 두고 목록에 더한다(그 글꼴로 쓴 글이 같은 모습이고, 고쳐도 글꼴이 바뀌지 않게).
    const have = new Set(fontList().map((f) => f.id)), fonts = got.fonts.filter((f) => !have.has(f.id));
    for (const font of fonts) await putFileFont(font);
    addFileFonts(fonts);
    const owners = kit.videoOwners(got.records);
    for (const [i, video] of got.videos.entries()) {
      loading.update({ detail: `바탕 영상 저장 중 · ${i + 1} / ${got.videos.length}`, completed: i, total: got.videos.length });
      if (await placeVideo({ ...video, design: owners.get(video.key) || '' })) dropScene(video.key);
    }
    // 계정에 저장하는 곳(GBE-AI Lab)에서는 받은 때를 고친 때로 적는다: 계정의 예전 것이 받은 것을 덮거나 지우지 않게.
    const stamp = pusher ? Date.now() : 0, made = [];
    // 여러 파트 묶음: 이 기기(localStorage)와 함께 파트 기록마다 적어 계정을 거쳐 다른 기기에서도 한 자료로 보이게 한다.
    const deck = got.deck && got.records.length > 1 ? { id: `f${got.records[0].id}`, title: got.deck.title || title, documents: got.records.map((r) => r.id), ...(got.deck.pageOrder ? { pageOrder: got.deck.pageOrder } : {}), createdAt: Date.now() } : null;
    for (const [part, record] of got.records.entries()) {
      const saved = await places.replace({ ...record, ...(stamp ? { updatedAt: stamp } : {}), ...(deck ? { fileDeck: fileDeckFor(deck, part) } : {}) }, 'file', aside);
      made.push(saved); upsert(saved);
      if (!accountFor(saved)) continue;
      // 이 기기에서 계정과 맞춘 적이 없는 자료: 파일에 적힌 때까지가 이 파일이 이어 쓴 판이다. 받은 때로 두면 계정에 있는 더 새것까지 이 파일보다 앞의 것으로 보고 덮는다.
      if (ledger?.base(saved.id) === undefined) ledger?.trying(saved.id, saved.updatedAt, record.updatedAt);
      pusher.queue(saved);
    }
    if (deck) keepFileDeck(deck);
    S.list = await listCards();
    loading.node.remove(); app.inert = wasInert;
    if (S.open) return true;
    openDesign(made[0], false);
    const pages = made.reduce((n, r) => n + r.slides.length, 0);
    toast(`'${title}' ${pages}쪽을 고친 그대로 열었어요${got.videos.length ? `(바탕 영상 ${got.videos.length}개 포함)` : ''}.${twins.size ? ` 바꾸기 전 내용은 "${[...twins].join('", "')}"에 따로 남겨 두었어요.` : clash && made.some((r) => here.has(r.id)) ? ' 바꾸기 전 내용은 "기록"에 있어요.' : ''}`, 6000);
    return true;
  } catch (error) {
    console.warn(error);
    toast(error?.code ? `온바탕 파일을 저장하지 못했어요 (${error.code}). 저장 공간을 확인해 주세요.` : '온바탕 파일을 저장하지 못했어요. 저장 공간을 확인하고 다시 해 주세요.', 7000);
    return false;
  } finally { loading.node.remove(); app.inert = wasInert; }
}
// 첫 화면의 "온바탕 파일 열기" 단추(파일 고르기 창을 연다).
function fileOpenButton(loading) {
  const input = el('input', { type: 'file', hidden: true, dataset: { onbatangFileInput: '' }, onChange: async () => {
    const file = input.files?.[0]; input.value = '';
    if (file) { button.disabled = true; try { await openOnbatangFile(file); } finally { button.disabled = false; } }
  } });
  const button = el('button', { class: 'btn cv-file-open-btn', type: 'button', disabled: loading, dataset: { onbatangFileOpen: '' }, title: '온바탕에서 내려받은 온바탕 파일(.onbatang)을 고친 그대로 열어요', onClick: () => input.click() }, ...face('upload', '온바탕 파일 열기'));
  return [button, input];
}

// ---------- 첫 화면에 파일 끌어다 놓기 ----------
// 내 그림(첫 화면) 어디에든 온바탕 파일(.onbatang) · PPT(.pptx) · PDF · HTML 을 끌어다 놓으면 같은 가져오기 경로로 연다.
// 꾸미는 화면은 bindEditorDrop 이 맡는다. 그 밖의 화면(가져오기 화면)이거나, 창이 떠 있거나, 목록을 읽거나 무엇을 여는 중이면 건드리지 않는다.
// 첫 화면에서는 열 수 없는 파일을 놓아도 브라우저가 그 파일로 넘어가 버리지 않게 막고 무엇을 놓을 수 있는지 알려 준다.
function dropKind(file) {
  const name = String(file?.name || '').toLowerCase();
  if (name.endsWith('.onbatang')) return 'onbatang';
  if (name.endsWith('.pptx')) return importAction?.homeFile ? 'pptx' : '';
  if (name.endsWith('.pdf') || file?.type === 'application/pdf') return 'pdf';
  if (/\.html?$/.test(name) || file?.type?.split(';')[0].trim().toLowerCase() === 'text/html') return 'html';
  return '';
}
const dropKinds = () => ['온바탕 파일(.onbatang)', importAction?.homeFile ? 'PPT(.pptx)' : '', 'PDF', 'HTML(.html · .htm)'].filter(Boolean).join(' · ');
function bindHomeDrop() {
  const kinds = el('span', { class: 'cv-drop-kinds' });
  const zone = el('div', { class: 'cv-drop-zone', hidden: true, 'aria-hidden': 'true' },
    el('div', { class: 'cv-drop-card' }, ic('upload'), el('b', { text: '여기에 놓으면 열어요' }), kinds));
  document.body.append(zone);
  // home: 첫 화면이 떠 있다(이때는 브라우저가 파일로 넘어가지 않게 늘 막는다). ready: 그중에서도 지금 열 수 있다.
  const home = () => S.phase === 'home' && app.dataset.view === 'home' && !S.open && !accountHome;
  const ready = () => home() && !moving && S.list !== null && !app.inert && !document.body.classList.contains('modal-open');
  const files = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  // 안쪽 요소를 지날 때마다 dragenter · dragleave 가 짝지어 오므로 깊이를 세어, 창 밖으로 나갔을 때만 안내를 내린다.
  let depth = 0;
  const hide = () => { depth = 0; zone.hidden = true; };
  document.addEventListener('dragenter', (e) => {
    if (!files(e) || !home()) return;
    e.preventDefault();
    if (!ready()) return;
    depth++;
    if (zone.hidden) { kinds.textContent = dropKinds(); zone.hidden = false; }
  });
  document.addEventListener('dragover', (e) => {
    if (!files(e) || !home()) return;
    e.preventDefault(); e.dataTransfer.dropEffect = ready() ? 'copy' : 'none';
  });
  document.addEventListener('dragleave', () => { if (!zone.hidden && --depth <= 0) hide(); });
  document.addEventListener('drop', (e) => {
    if (!files(e)) return;
    hide();
    if (!home()) return;
    e.preventDefault();
    if (!ready()) { toast('지금은 파일을 열 수 없어요. 하던 일이 끝나면 다시 놓아 주세요.', 4000); return; }
    const dropped = [...(e.dataTransfer.files || [])];
    if (dropped.length !== 1) { toast('파일은 한 번에 하나씩 놓아 주세요.', 4000); return; }
    const file = dropped[0], kind = dropKind(file);
    if (kind === 'onbatang') void openOnbatangFile(file);
    else if (kind === 'pdf') void importPdf(file);
    else if (kind === 'html') void importHtml(file);
    else if (kind === 'pptx') void openHomeWorkspace(importAction, file);
    else toast(`여기에는 ${dropKinds()}만 놓을 수 있어요.`, 5000);
  });
  window.addEventListener('dragend', hide);
  window.addEventListener('blur', hide);
}

// ---------- 꾸미는 화면에 그림 파일 끌어다 놓기(app/slide-drop.js) ----------
function bindEditorDrop() {
  bindSlideDrop({
    editing: () => app.dataset.view === 'edit' && !!S.open,
    stage: () => S.open?.editor?.stage,
    desk: () => S.open?.editor?.stage?.closest('.cv-canvas'),
    blocked: () => {
      if (document.body.classList.contains('modal-open') || document.querySelector('.cv-show, dialog[open]')) return '열려 있는 창을 닫은 뒤에 그림을 놓아 주세요.';
      const O = S.open, busy = O?.editor?.busy() || '';
      if (!O || O.closed || O.leaving || O.viewing || O.aiWorking || moving || app.inert || busy) return '지금은 그림을 넣을 수 없어요. 하던 일이 끝나면 다시 놓아 주세요.';
      if (O.inlineImport) return '편집으로 돌아간 뒤에 그림을 놓아 주세요.';
      if (O.shell?.classList.contains('cv-html-mode')) return 'HTML 장에는 그림을 얹을 수 없어요. 새 장을 더한 뒤 놓아 주세요.';
      return '';
    },
    place: (files, at) => S.open.editor.dropPhotos(files, at),
    notify: toast,
    embed: () => !!embedMode,
  });
}

// ---------- HTML 가져오기: 파일 전체를 실행 가능한 웹 장 하나로 보관 ----------
function htmlOpenButton(loading) {
  const input = el('input', {type: 'file', hidden: true, accept: '.html,.htm,text/html', 'aria-label': 'HTML 파일 선택', dataset: {htmlInput: ''}, onChange: async () => {
    const file = input.files?.[0]; input.value = '';
    if (file) { button.disabled = true; try { await importHtml(file); } finally { button.disabled = false; } }
  }});
  const button = el('button', {class: 'btn cv-html-open-btn', type: 'button', disabled: loading, dataset: {htmlOpen: ''}, title: 'HTML 파일을 한 장으로 가져와 발표에서 실행해요(100MB까지, 한글이 든 파일은 60MB쯤까지). 그림·코드가 파일 안에 포함된 HTML을 사용해 주세요.', onClick: () => input.click()}, ...face('upload', 'HTML 가져오기'));
  return [button, input];
}
/** 첫 화면에서 바로 여는 HTML 고치기(시험판): 저장하면 내 그림에 새 자료로 들어가고, 이어서 저장하면 그 자료가 바뀐다. */
function htmlEditButton(loading) {
  // read 는 HTML 파일을, 고치던 것(resume)이면 { html, filename } 을 돌려준다. 그 글은 이미 읽어 둔 것이라 글자 방식을 다시 가리지 않는다.
  const start = async (read, {tries = [], resume = false} = {}) => {
    if (S.open || moving || importingHtml) return;
    importingHtml = true; button.disabled = true;
    const namespace = storageName();
    try {
      const [{readHtmlFile}, {askDraft, openDraft, followDraft, openHtmlEdit}, file] = await Promise.all([import('./html-import.js'), htmlEditKit(), read()]);
      let record = resume ? migrateRecord({...newRecord('16:9'), name: file.filename.replace(/\.html?$/i, '') || 'HTML 자료', slides: [{items: [], web: file}]}) : await readHtmlFile(file);
      const {html: source, filename} = record.slides[0].web, pageId = record.slides[0].id, draft = await openDraft(source, filename);
      let last = await draft.read();
      const answer = last && !resume ? await askDraft(last) : 'go';
      if (answer === 'new') { last = null; await draft.drop().catch(error => console.warn(error)); }
      if (!answer || S.open || moving) { importingHtml = false; return; }
      let unfollow = () => {};
      const room = openHtmlEdit({html: source, filename, tries, draft: last?.edits, onClose: () => { importingHtml = false; unfollow(); render(); }, save: async html => {
        if (namespace !== storageName()) throw Error('보관함이 바뀌었어요. HTML로 내려받은 뒤 다시 열어 주세요.');
        // 그사이 다른 창에서 이 자료에 장을 더하거나 고쳤으면 그 위에 이 장만 바꾼다. 이 장이 바뀌었거나 없어졌으면 그쪽 것을 사본으로 남긴다.
        const now = await getDesign(record.id), page = record.slides.find(d => d.id === pageId), there = now?.slides.find(d => d.id === pageId);
        const onTop = !!now && there?.web?.html === page.web.html;
        if (now && !onTop) { const twin = await putDesign(twinOf(now, '다른 창 것')); upsert(twin); if (accountFor(twin)) pusher.queue(twin); tellTwin(twin, 'window'); }
        const next = structuredClone(onTop ? now : record); next.slides.find(d => d.id === pageId).web = {html, filename: page.web.filename};
        next.updatedAt = Math.max(Date.now(), (now?.updatedAt || 0) + 1); if (now) next.revision = Math.max(next.revision || 0, now.revision || 0) + 1;
        const saved = await putDesignIf(next, now);
        if (!saved) throw Error('다른 창에서 함께 저장하고 있어요. 다시 저장해 주세요.');
        record = saved; upsert(record);
        S.list = await listCards();
        // 계정이 있으면 계정에도 올라간 것을 보고 저장했다고 한다.
        if (!accountFor(record)) return true;
        pusher.queue(record); return await pusher.flush(record.id) === false ? HTML_KEPT_HERE : true;
      }});
      unfollow = followDraft(draft, room);
    } catch (error) { console.warn(error); importingHtml = false; toast(error?.message || 'HTML을 열지 못했어요.', 5000); }
    finally { button.disabled = loading; }
  };
  const input = el('input', {type: 'file', hidden: true, accept: '.html,.htm,text/html', 'aria-label': '고칠 HTML 파일 선택', dataset: {htmlEditInput: ''}, onChange: () => {
    const file = input.files?.[0]; input.value = '';
    if (file) void start(async () => file);
  }});
  const button = el('button', {class: 'btn cv-html-edit-btn', type: 'button', disabled: loading, dataset: {htmlEditOpen: ''}, title: 'HTML로 만든 발표를 열어 글, 그림, 색, 위치를 화면에서 마음대로 고치고 다시 HTML로 저장해요', onClick: async () => {
    const kit = await htmlEditKit().catch(error => toast(error.message, 5000));
    if (!kit || S.open || moving || importingHtml) return;
    const {openHtmlSource, loadHtmlSample} = kit;
    try {
      openHtmlSource({onFile: () => input.click(), onSample: sample => { toast('예시 발표를 여는 중이에요…'); void start(() => loadHtmlSample(sample.id).finally(hideToast), {tries: sample.tries}); },
        onDraft: row => void start(async () => ({html: await row.html(), filename: row.name}), {resume: true})});
    } catch (error) { console.warn(error); input.click(); }
  }}, ...face('pencil', 'HTML 고치기 (시험판)'));
  return [button, input];
}
let importingHtml = false;
let makingPresentation = false;
async function openPresentationMaker(O=null,mode='ai') {
 if(!presentationAction||makingPresentation||moving||importingHtml||O&&(O.closed||O.co||O.inlineImport||O.activityBusy||videoBusy(O)))return;
 makingPresentation=true;const namespace=storageName();let created=null;
 try {
  await presentationAction.open({mode,html:O?.editor.getDesign().web?.html||'',onCreate:async({html,title})=>{
   if(namespace!==storageName())throw Error('보관함이 바뀌었어요. 다시 열어주세요.');
   const all=await listCards();if(homeEntries(all,homeGroups(all)).length>=MAX_DESIGNS)throw Error('보관함이 가득 찼어요. 공간을 비운 뒤 다시 저장해주세요.');
   const {readHtmlFile}=await import('./html-import.js');
   const record=await readHtmlFile(new File([html],(String(title||'AI 발표').replace(/[\\/:*?"<>|]/g,'').slice(0,80)||'AI 발표')+'.html',{type:'text/html'}));
   if(namespace!==storageName())throw Error('보관함이 바뀌었어요. 다시 열어주세요.');
   created=await putDesign(record);upsert(created);if(accountFor(created))pusher.queue(created);return created.id;
  }});
  if(created){
   if(O&&S.open===O&&!await leaveEditor(O,{requireSaved:true})){toast('새 발표는 내 그림에 저장했어요. 현재 편집 내용의 저장을 먼저 확인해주세요.',6000);return;}
   if(!S.open)openDesign(created,false);
   toast('새 발표로 저장했어요. 발표하기에서 장면과 발화를 함께 넘길 수 있어요.',5000);
  }
 } catch(error){toast(error.message||'AI 발표 작업실을 열지 못했어요.',6000);}
 finally{makingPresentation=false;}
}
async function importHtml(file) {
  if (S.open || moving || importingHtml || !file) return false;
  if (homeEntries(S.list || [], homeGroups(S.list || [])).length >= MAX_DESIGNS) { toast(`이 브라우저에는 그림을 ${MAX_DESIGNS}개까지 둘 수 있어요. 안 쓰는 그림을 지우고 다시 가져와 주세요.`, 7000); return false; }
  importingHtml = true;
  const wasInert = app.inert; app.inert = true;
  const loading = onbatangLoading({title: 'HTML을 가져오고 있어요', detail: '파일의 화면과 코드를 함께 보관해요.'});
  loading.node.classList.add('cv-copy-loading'); document.body.append(loading.node);
  try {
    const {readHtmlFile} = await import('./html-import.js');
    const record = await readHtmlFile(file);
    const saved = await putDesign(record); upsert(saved);
    if (accountFor(saved)) pusher.queue(saved);
    S.list = await listCards();
    app.inert = wasInert; loading.node.remove();
    if (!S.open) openDesign(saved, false);
    toast('HTML을 열었어요. 바로 조작하고, 위의 ‘글 수정’에서 글과 글꼴·굵기·크기·색깔을 바꿀 수 있어요.', 4500);
    return true;
  } catch (error) {
    console.warn(error);
    toast(htmlTooBig(error) ? '파일이 너무 커서 이 기기에 담지 못했어요. 한글이 든 HTML은 60MB쯤까지 가져올 수 있어요. 그림이나 소리를 줄인 뒤 다시 가져와 주세요.' : error?.message || 'HTML을 가져오지 못했어요. 파일과 저장 공간을 확인해 주세요.', 7000);
    return false;
  } finally { importingHtml = false; loading.node.remove(); app.inert = wasInert; }
}

// ---------- PDF 가져오기(pdf-import.js): 쪽마다 그 쪽 그림(잠금) 한 장 · 고르면 쪽의 글은 발표자 노트로. 20쪽이 넘으면 파트로 ----------
function pdfOpenButton(loading) {
  const input = el('input', { type: 'file', hidden: true, accept: '.pdf,application/pdf', dataset: { pdfInput: '' }, onChange: async () => {
    const file = input.files?.[0]; input.value = '';
    if (file) { button.disabled = true; try { await importPdf(file); } finally { button.disabled = false; } }
  } });
  const button = el('button', { class: 'btn cv-pdf-open-btn', type: 'button', disabled: loading, dataset: { pdfOpen: '' }, title: 'PDF 의 쪽마다 장을 만들어요(교과서 · 공문 · 학습지). PDF 는 이 기기 안에서만 열어요', onClick: () => input.click() }, ...face('upload', 'PDF 가져오기'));
  return [button, input];
}
// 가져올 쪽 · 노트를 고르는 창. 고르면 { pages, notes }, 닫으면 null.
function askPdf(kit, name, count) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => { if (done) return; done = true; resolve(value); if (value) closeModal(); };
    const many = count > kit.PDF_LIMITS.pages;
    const range = el('input', { class: 'cv-find-input', type: 'text', dataset: { pdfPages: '' }, value: many ? `1-${kit.PDF_LIMITS.pages}` : '', placeholder: `비우면 모든 쪽(1-${count})`, 'aria-label': '가져올 쪽', inputmode: 'numeric' });
    const notes = el('input', { type: 'checkbox', checked: true, dataset: { pdfNotes: '' } });
    const status = el('p', { class: 'cv-down-note', role: 'status', 'aria-live': 'polite' });
    const go = el('button', { class: 'btn btn-primary', type: 'button', dataset: { pdfImport: '' } }, '가져오기');
    const submit = () => {
      let pages;
      try { pages = kit.parsePages(range.value, count); } catch (error) { status.textContent = error.message; range.focus(); return; }
      if (pages.length > kit.PDF_LIMITS.pages) { status.textContent = `한 번에 ${kit.PDF_LIMITS.pages}쪽까지 가져올 수 있어요. 나눠서 가져와 주세요(예: 1-${kit.PDF_LIMITS.pages}).`; return; }
      finish({ pages, notes: notes.checked });
    };
    go.addEventListener('click', submit);
    range.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    openModal(el('section', { class: 'cv-find-box', 'aria-labelledby': 'cv-pdf-title', onKeydown: escCloses },
      el('h2', { id: 'cv-pdf-title', text: 'PDF 가져오기' }),
      el('p', { class: 'cv-down-note', text: `"${name}" · ${count}쪽. 쪽마다 그 쪽 그림이 깔린 장을 만들어요. 그림은 잠가 두어 위에 글 · 도형 · 펜을 얹어도 밀리지 않아요. ${Math.min(count, kit.PDF_LIMITS.pages) > MAX_SLIDES ? `${MAX_SLIDES}쪽이 넘으면 파트로 나눠 내 그림에서 한 칸으로 묶어요.` : ''}` }),
      el('label', { class: 'cv-find-row' }, el('span', { text: '가져올 쪽' }), range),
      many ? el('p', { class: 'cv-down-note', text: `한 번에 ${kit.PDF_LIMITS.pages}쪽까지 가져와요. 나머지는 다시 가져오며 "${kit.PDF_LIMITS.pages + 1}-${count}" 처럼 적어요.` }) : null,
      el('div', { class: 'cv-find-opts' }, el('label', {}, notes, ' 쪽의 글을 발표자 노트에 넣기(찾기 · 옮겨 쓰기용)')),
      status,
      el('div', { class: 'cv-find-actions' }, el('button', { class: 'btn btn-ghost', type: 'button', onClick: closeModal }, '취소'), go)), { onClose: () => finish(null) });
    requestAnimationFrame(() => range.focus());
  });
}
async function importPdf(file) {
  if (S.open || moving || !file) return false;
  if (!/\.pdf$/i.test(file.name || '') && file.type !== 'application/pdf') { toast('PDF 파일(.pdf)을 골라 주세요.', 4000); return false; }
  const list = S.list || [];
  if (homeEntries(list, homeGroups(list)).length >= MAX_DESIGNS) { toast(`이 브라우저에는 그림을 ${MAX_DESIGNS}개까지 둘 수 있어요. 안 쓰는 그림을 지우고 다시 가져와 주세요.`, 7000); return false; }
  const loading = onbatangLoading({ title: 'PDF 를 열고 있어요', detail: '쪽 수와 모양을 살펴봐요. PDF 는 이 기기 안에서만 열어요.' });
  loading.node.classList.add('cv-copy-loading');
  const wasInert = app.inert;
  const busy = (on) => { if (on) document.body.append(loading.node); else loading.node.remove(); app.inert = on || wasInert; };
  busy(true);
  let kit, pdf;
  try { kit = await import('./pdf-import.js'); pdf = await kit.openPdf(file); }
  catch (error) { console.warn(error); busy(false); toast(error?.message || 'PDF 를 열지 못했어요.', 7000); return false; }
  busy(false);
  try {
    const choice = await askPdf(kit, file.name, pdf.pageCount);
    if (!choice || S.open) return false;
    busy(true);
    const pages = [];
    for (const [i, n] of choice.pages.entries()) {
      loading.update({ title: 'PDF 쪽을 장으로 옮기고 있어요', detail: `${n}쪽 · ${i + 1} / ${choice.pages.length}`, completed: i, total: choice.pages.length });
      pages.push(await pdf.page(n, { text: choice.notes }));
    }
    loading.update({ detail: '이 브라우저에 저장하고 있어요', completed: choice.pages.length, total: choice.pages.length });
    const records = kit.pdfRecords({ filename: file.name, pages, notes: choice.notes, now: Date.now() });
    const made = [];
    for (const record of records) { const saved = await putDesign(record); made.push(saved); upsert(saved); if (accountFor(saved)) pusher.queue(saved); }
    S.list = await listCards();
    busy(false);
    if (S.open) return true;
    openDesign(made[0], false);
    toast(`PDF ${pages.length}쪽을 가져왔어요${records.length > 1 ? `(파트 ${records.length}개)` : ''}. 쪽 그림은 잠겨 있어 위에 글 · 펜을 얹을 수 있어요.`, 6500);
    return true;
  } catch (error) {
    console.warn(error);
    toast(error?.code ? `PDF 를 가져오지 못했어요 (${error.code}). 저장 공간을 확인해 주세요.` : error?.message || 'PDF 를 가져오지 못했어요.', 7000);
    return false;
  } finally { busy(false); pdf?.close?.(); }
}

// GIF: 숨기지 않은 장마다 그림 한 장을 만들어 GIF 하나로 잇는다(app/gif.js. 바깥 라이브러리 없음). 크기는 첫 장의 비율을 따르고,
// 비율이 다른 장(여러 파트 자료)은 흰 바탕 가운데에 맞춰 넣는다.
async function makeGif(O,{stay=5,width=480}={}){
  const abort=new AbortController(),status=el('p',{role:'status',text:'GIF 로 만들 쪽을 준비하고 있어요…'});
  openModal(el('section',{},el('h2',{text:'GIF 만들기'}),status,el('button',{class:'btn',onClick:closeModal},'취소')),{onClose:()=>abort.abort()});
  try{
    await persistEditorAction(O);if(O.materialLoadingPromise)await O.materialLoadingPromise;
    const entries=lessonPages(O).filter(v=>!v.page.hidden);
    if(!entries.length)throw Error('모든 장을 숨겨서 담을 장이 없어요.');
    if(entries.length>GIF_LIMITS.frames)throw Error(`GIF 에는 ${GIF_LIMITS.frames}쪽까지 담을 수 있어요.`);
    const first=aspectOf(entries[0].record),W=Math.min(width,Math.floor(Math.sqrt(GIF_LIMITS.pixels*first))),H=Math.max(1,Math.floor(W/first));     // 세로로 긴 배너는 한도에 맞춰 줄인다
    const sheet=document.createElement('canvas');sheet.width=W;sheet.height=H;const ctx=sheet.getContext('2d',{willReadFrequently:true});
    const frames=[];
    for(const [index,value]of entries.entries()){
      if(abort.signal.aborted)return;
      status.textContent=`${index+1} / ${entries.length}쪽을 그리고 있어요…`;
      const aspect=aspectOf(value.record);setupApp(value.record);
      const made=await designToCanvas(value.page,{width:Math.round(aspect>=first?W:H*aspect),aspect});
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
      const k=Math.min(W/made.canvas.width,H/made.canvas.height),w=made.canvas.width*k,h=made.canvas.height*k;
      ctx.drawImage(made.canvas,(W-w)/2,(H-h)/2,w,h);
      frames.push({data:ctx.getImageData(0,0,W,H).data,delay:(value.page.dur||stay)*100});
    }
    if(abort.signal.aborted)return;
    status.textContent='GIF 파일로 묶고 있어요…';
    await new Promise(r=>setTimeout(r,30));
    const bytes=encodeGif(frames,{width:W,height:H});
    if(abort.signal.aborted)return;
    saveBlob(new Blob([bytes],{type:'image/gif'}),`${fileName()}.gif`);closeModal();
    toast(`${frames.length}쪽을 GIF 로 내려받았어요(${Math.max(1,Math.round(bytes.length/1024))}KB).`);
  }catch(error){if(!abort.signal.aborted)status.textContent=`GIF 를 만들지 못했어요. ${error.message||''} 원본과 편집 자료는 그대로예요.`;}
  finally{setupApp(O.record);}
}
// PDF·인쇄: 장마다 그림을 만들어 인쇄용 문서(보이지 않는 틀)에 깔고, 브라우저의 인쇄 창을 연다("PDF로 저장"도 여기서).
// 바깥 라이브러리 없이 @page 로 쪽을 나눈다. 숨긴 장은 뺀다. 원본과 저장본은 바꾸지 않는다.
async function printDeck(O,{layout='slides',edge='margin',cards={}}={}){
  const abort=new AbortController(),status=el('p',{role:'status',text:'인쇄할 쪽을 준비하고 있어요…'});
  openModal(el('section',{},el('h2',{text:'PDF·인쇄'}),status,el('button',{class:'btn',onClick:closeModal},'취소')),{onClose:()=>abort.abort()});
  const urls=[];
  try{
    await persistEditorAction(O);if(O.materialLoadingPromise)await O.materialLoadingPromise;
    const entries=lessonPages(O).filter(v=>!v.page.hidden),pages=[];
    if(!entries.length)throw Error('모든 장을 숨겨서 뽑을 장이 없어요.');
    const sheet=layout==='cards'?cardSheet({aspect:aspectOf(entries[0].record),...cards}):null;
    for(const [index,value]of entries.entries()){
      if(abort.signal.aborted)return;
      status.textContent=`${index+1} / ${entries.length}쪽을 준비하고 있어요…`;
      const aspect=aspectOf(value.record);setupApp(value.record);
      // 종이 문서는 작은 글자가 많아 더 촘촘한 그림으로 뽑는다(A4 에서 약 330dpi).
      // 카드는 찍히는 크기에 맞춘다(비율이 다른 장은 칸 안에 들어가는 크기로).
      const cardW=sheet?Math.min(sheet.w,sheet.h*aspect):0;
      const width=sheet?cardPixels({w:cardW,h:cardW/aspect},entries.length):exportSize(isBanner(aspect)?'banner':isPaper(aspect)?'large':'medium',aspect).width;
      const {blob,links}=await designToBlob(value.page,{width,aspect,type:'image/png',withEffects:layout==='slides'});
      const url=URL.createObjectURL(blob);urls.push(url);
      pages.push({id:value.page.id,url,aspect,notes:value.page.notes||'',number:index+1,...(links&&!value.page.web&&!value.page.activity?{links}:{})});
    }
    if(abort.signal.aborted)return;
    status.textContent='인쇄 창을 여는 중이에요…';
    const frame=el('iframe',{class:'cv-print-frame',title:'인쇄용 문서','aria-hidden':'true',tabindex:'-1'});
    document.body.append(frame);
    const doc=frame.contentDocument;
    doc.open();doc.write(printHtml(O.materialDeck?.title||O.record.name,pages,layout,{edge,cards}));doc.close();
    await Promise.all([...doc.images].map(img=>img.decode().catch(()=>{})));
    if(abort.signal.aborted){frame.remove();return;}
    closeModal();
    const done=()=>{frame.remove();for(const url of urls)URL.revokeObjectURL(url);};
    frame.contentWindow.addEventListener('afterprint',()=>setTimeout(done,500),{once:true});
    setTimeout(done,10*60*1000);
    frame.contentWindow.focus();frame.contentWindow.print();
  }catch(error){if(!abort.signal.aborted)status.textContent=`인쇄할 쪽을 만들지 못했어요. ${error.message||''} 원본과 편집 자료는 그대로예요.`;for(const url of urls)URL.revokeObjectURL(url);}
  finally{setupApp(O.record);}
}
async function makeHtmlLesson(O,{notes=false}={}){
  const abort=new AbortController(),status=el('p',{role:'status',text:'수업 화면을 만들고 있어요…'});
  const box=el('section',{},el('h2',{text:'HTML 수업 내려받기'}),status,el('button',{class:'btn',onClick:closeModal},'취소'));
  openModal(box,{onClose:()=>abort.abort()});
  try{
    await persistEditorAction(O);if(O.materialLoadingPromise)await O.materialLoadingPromise;
    // 숨긴 장은 발표용 HTML 수업에 넣지 않는다.
    const every=lessonPages(O),entries=every.filter(v=>!v.page.hidden),pages=[],topics=shownTopics(every.map(v=>v.page));
    if(!entries.length)throw Error('모든 장을 숨겨서 담을 장이 없어요.');
    const flowPages=htmlFlowPages(entries.map(v=>v.page));let htmlBytes=0;
    for(const [index,value]of entries.entries()){
      if(abort.signal.aborted)return;
      status.textContent=`${index+1} / ${entries.length}쪽을 수업에 담고 있어요…`;
      const aspect=aspectOf(value.record);setupApp(value.record);
      const {width}=exportSize('medium',aspect);
      const {blob,effects,links}=await designToBlob(value.page,{width,aspect,type:'image/png',withEffects:true});
      const image=await new Promise((yes,no)=>{const reader=new FileReader();reader.onload=()=>yes(reader.result);reader.onerror=no;reader.readAsDataURL(blob);});
      const activity=value.page.activity;
      pages.push({id:value.page.id,image,aspect,...(notes?slideNotes(value.page):{}),...(topics.get(value.page.id)?{topic:topics.get(value.page.id)}:{}),...slideDur(value.page),...(value.page.source?.kind==='result'?{result:true}:{}),...(activity?{activity,binding:{documentId:value.record.id,pageId:value.page.id,activityId:activity.id,kind:activity.kind,definitionHash:await activityDefinitionHash(activity)}}:{})});
      if (effects) pages[pages.length-1].effects = notes?effects:effects.map(row=>({...row,effect:withoutCinemaNotes(row.effect)}));
      if (links) pages[pages.length-1].links = links;
      if(flowPages.has(index)){
        const flow=await designToHtmlFlow(value.page,{width,aspect,signal:abort.signal});
        if(flow)pages[pages.length-1].flow=flow;
      }
      if (value.page.source?.pageNumber) pages[pages.length-1].sourcePage=value.page.source.pageNumber;
      if (value.page.web?.html) pages[pages.length-1].web = value.page.web;
      htmlBytes+=new TextEncoder().encode(JSON.stringify(pages[pages.length-1])).length;
      if(htmlBytes>200_000_000)throw Error('수업 파일이 너무 커요. 슬라이드를 나누어 다시 내려받아 주세요.');
    }
    if(abort.signal.aborted)return;
    const html=createHtmlLesson({title:O.materialDeck?.title||O.record.name,pages,target:lessonTarget(O)});
    saveBlob(html,`${fileName()}-lesson.html`);closeModal();toast('슬라이드와 활동을 함께 실행하는 HTML 수업을 내려받았어요.');
  }catch(error){if(!abort.signal.aborted)status.textContent=`수업 파일을 만들지 못했어요. ${error.message||''} 원본과 편집 자료는 보관돼요.`;}
  finally{setupApp(O.record);}
}
// PPTX는 편집 중인 장까지 저장한 뒤 한 파일로 만든다. 실패·취소 때 일부 파일을 내려받지 않는다.
async function makePptx(O, {all, mode}) {
  if (O.closed) return;
  const controller = new AbortController();
  const label = el('p', {role: 'status', 'aria-live': 'polite', text: '편집 내용을 저장하고 있어요…'});
  const progress = el('progress', {max: all ? O.slides.length : 1, value: 0, 'aria-label': 'PPTX 만드는 중'});
  const notes = el('ul');
  const cancel = el('button', {class: 'btn', type: 'button', onClick: closeModal}, '만들기 취소');
  const box = el('div', {class: 'cv-pptx-export'}, el('h2', {text: 'PPTX 내려받기'}), label, progress, notes, cancel);
  openModal(box, {onClose: () => controller.abort()});
  try {
    await flushSavedDesign(O.record.id, { keep: true });
    if (controller.signal.aborted || O.closed) return;
    const slides = structuredClone(currentSlides(O));let selected=all?slides:[slides[O.at]];
    if(all&&O.materialDeck){
      selected=[];const parts=[];
      for(const row of O.materialDeck.documents){
        const draft=row.id===O.record.id?{...O.record,slides}:await getDesign(row.id);
        if(!draft)throw Error('다른 쪽을 불러오지 못했어요. 전체 자료를 다시 열어주세요.');
        if(Math.abs(aspectOf(draft)-aspectOf(O.record))>.001)throw Error('슬라이드 비율이 서로 달라요. 원본과 편집 자료는 보존돼요.');
        selected.push(...structuredClone(draft.slides));parts.push(draft.slides);
      }
      progress.max=selected.length;
      selected=numberPages(orderPages(selected,withNewPages(O.materialDeck.pageOrder,parts)));
    }
    // 수식이 있으면 PowerPoint 에서 고칠 수 있는 수식으로 넣는다: TeX → MathML 은 MathJax(수식 창과 같은 것)를 이때 한 번만 받아 쓴다.
    let mathJax = null;
    const mathml = mode === 'editable' && selected.some((d) => d.items?.some((it) => it.t === 'math'))
      ? async (tex) => (await (mathJax ||= import('../src/math-dialog.js').then((m) => m.loadMathJax()))).tex2mml(tex, { display: true }) : null;
    const result = await createPptx({slides: selected, aspect: aspectOf(O.record), size: O.record.size,
      title: O.record.name || '온바탕', mode, signal: controller.signal, mathml,
      onProgress: ({completed, total}) => { progress.value = completed; label.textContent = `${completed} / ${total}장을 만들었어요…`; }});
    if (controller.signal.aborted) return;
    const name = (O.record.name || '온바탕').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 100);
    saveBlob(result.blob, `${name}${all || slides.length === 1 ? '' : `-${O.at + 1}`}.pptx`);
    label.textContent = `${result.slideCount}장을 PPTX로 내려받았어요. 파일을 열어 글꼴과 배치를 확인해주세요.`;
    for (const text of new Set(result.warnings.map(note => `${note.pageNumber}장 · ${note.message}`))) notes.append(el('li', {text}));
    cancel.textContent = '닫기'; progress.hidden = true;
  } catch (error) {
    if (controller.signal.aborted) return;
    label.textContent = `PPTX를 만들지 못했어요. ${error.message || ''} 편집 내용은 그대로 보관돼요.`;
    label.setAttribute('role', 'alert'); cancel.textContent = '닫기'; progress.hidden = true;
  }
}
async function download(O, btn, { size, jpg, all, clear = false }) {
  if (O.closed) return;
  const label = labelOf(btn);
  btn.disabled = true;
  relabel(btn, '그림으로 바꾸는 중…');
  try {
    const aspect = aspectOf(O.record);
    const px = exportSize(size, aspect);
    const slides = currentSlides(O);
    const type = jpg ? 'image/jpeg' : 'image/png';
    const missing = new Set();
    const now = new Date();
    const render = async (design) => {
      const made = await designToBlob(design, { width: px.width, aspect, type, quality: 0.92, transparent: clear });
      for (const f of made.missingFonts) missing.add(f);
      return made;
    };
    let what = '';
    if (all && slides.length > 1) {
      // 한 장씩 그림으로 바꿔서 압축 파일 하나로 묶는다(파일을 여러 번 내려받게 하지 않는다).
      const files = [];
      for (let i = 0; i < slides.length; i++) {
        relabel(btn, `그림으로 바꾸는 중… (${i + 1}/${slides.length})`);
        const made = await render(slides[i]);
        files.push({ name: `${fileName(now, i + 1)}.${made.ext}`, bytes: new Uint8Array(await made.blob.arrayBuffer()) });
      }
      saveBlob(new Blob([zipStore(files, now)], { type: 'application/zip' }), `${fileName(now)}.zip`);
      what = `${slides.length}장을 압축 파일(ZIP)로 내려받았어요. (${jpg ? 'JPG' : clear ? '투명한 PNG' : 'PNG'} · ${px.width}×${px.height})`;
    } else {
      const made = await render(slides[O.at]);
      saveBlob(made.blob, `${fileName(now, slides.length > 1 ? O.at + 1 : 0)}.${made.ext}`);
      what = `그림 파일로 내려받았어요. (${jpg ? 'JPG' : clear ? '투명한 PNG' : 'PNG'} · ${made.width}×${made.height})`;
    }
    toast(missing.size ? `${what} 다만 글꼴(${[...missing].join(', ')})을 받지 못해 기본 글꼴로 나왔어요. 인터넷을 확인해요.` : what, missing.size ? 6000 : 3500);
  } catch (ex) {
    console.error(ex);
    toast(size === 'large' ? '그림으로 바꾸지 못했어요. "보통" 크기로 다시 해 봐요.' : '그림으로 바꾸지 못했어요. 크롬이나 엣지에서 다시 해 봐요.', 4500);
  }
  btn.disabled = false;
  relabel(btn, label);
}

// 영상으로 만들기: 만드는 모습을 그대로 보여 주고(진행 막대 · 그만두기), 다 되면 틀어 보고 내려받게 한다.
// designs: 담을 쪽들(내려받기 창이 고른 범위 · 숨긴 장 뺀 것 · 읽기 시간을 맞춘 것). 없으면 이 그림의 장들.
async function makeVideo(O, { vsize, stay, designs = null }) {
  if (O.closed) return;
  const size = videoSize(aspectOf(O.record), (VIDEO_SIZES.find((x) => x.id === vsize) || VIDEO_SIZES[0]).short);
  const slides = designs?.length ? designs : currentSlides(O);
  const stop = new AbortController();
  let url = '';
  let making = true;
  let again = false;           // 다른 파일 종류로 처음부터 다시 만드는 중인지
  let armed = 0;               // "그만두기"를 한 번 누른 뒤의 기다림(그동안 한 번 더 누르면 그만둔다)
  const canvas = el('canvas', { class: 'cv-film-view', 'aria-label': '만들고 있는 영상' });
  const fill = el('span', { class: 'cv-film-fill' });
  // 얼마나 됐는지는 막대(progressbar)가 알린다. 글은 1초에도 여러 번 바뀌므로 화면 읽기 프로그램이 따라 읽지 않게 둔다.
  const bar = el('span', { class: 'cv-film-bar', role: 'progressbar', 'aria-label': '영상을 만든 정도', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, fill);
  const label = el('p', { class: 'cv-film-label', text: '준비하는 중이에요…' });
  const stage = el('div', { class: 'cv-film-stage' }, canvas);
  stage.style.setProperty('--cv-film-ratio', String(size.width / size.height));
  // 만드는 데 오래 걸리므로, 잘못 눌러 날리지 않게 한 번 더 누를 때 그만둔다.
  const quit = el('button', { class: 'btn cv-film-quit', type: 'button', onClick: () => askQuit() }, '그만두기');
  const askQuit = () => {
    if (!making || armed) { closeModal(); return; }
    quit.textContent = '한 번 더 누르면 그만둬요';
    quit.classList.add('armed');
    armed = setTimeout(() => { armed = 0; quit.textContent = '그만두기'; quit.classList.remove('armed'); }, 4000);
  };
  const box = el('div', { class: 'cv-film' },
    el('h2', { text: '영상을 만드는 중이에요' }), stage, label, bar,
    el('p', { class: 'muted cv-film-note', text: '다 될 때까지 이 창을 그대로 두어요.' }),
    el('div', { class: 'cv-film-actions' }, quit));
  // 만드는 동안에는 창 바깥을 눌러도 닫히지 않고, 닫기(✕)도 "그만두기"처럼 한 번 더 누를 때 닫힌다.
  const guard = (e) => {
    if (!making) return;
    if (e.target?.classList?.contains('modal-backdrop')) e.stopPropagation();
    else if (e.target?.closest?.('.modal-close')) { e.stopPropagation(); askQuit(); }
  };
  document.addEventListener('click', guard, true);
  openModal(box, {
    wide: true,
    onClose: () => {
      document.removeEventListener('click', guard, true);
      clearTimeout(armed);
      if (making) toast('영상 만들기를 그만뒀어요.');
      making = false;
      stop.abort();
      if (url) URL.revokeObjectURL(url);
    },
  });
  try {
    const made = await designsToVideo(slides, {
      ...size, stay, canvas, signal: stop.signal, fixBlob: fixWebmBlob,
      onProgress: (p) => {
        const pct = Math.round(p * 100);
        fill.style.width = `${pct}%`;
        bar.setAttribute('aria-valuenow', String(pct));
        label.textContent = `${again ? '다시 만드는 중이에요' : '영상을 만드는 중이에요'}… ${pct}%`;
      },
      onRetry: () => { again = true; fill.style.width = '0%'; label.textContent = '다른 방식으로 다시 만드는 중이에요…'; },
    });
    if (stop.signal.aborted) return;          // 그만뒀다(창을 닫을 때 이미 알렸다)
    making = false;
    clearTimeout(armed);
    if (!made) throw new Error('영상이 만들어지지 않았어요');
    url = URL.createObjectURL(made.blob);
    const name = `${fileName(new Date())}.${made.ext}`;
    const mb = made.blob.size / 1048576;
    const facts = [made.ext.toUpperCase(), `${made.width}×${made.height}`, secondsText(made.seconds * 1000), `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10}MB`];
    // 다 된 영상은 바로 틀어 보여 준다(소리를 꺼 두어야 브라우저가 저절로 틀게 해 준다. 소리가 담겼으면 켜는 법을 알려 준다).
    const view = el('video', { class: 'cv-film-view', src: url, controls: true, playsinline: true, loop: true, autoplay: true });
    view.muted = true;
    if (made.sound) facts.push('소리 있음');
    const notes = [];
    if (made.sound) notes.push('여기서는 소리를 끄고 틀어요. 소리를 들으려면 영상 아래의 스피커 단추를 눌러요.');
    if (made.ext === 'webm') notes.push('WebM 파일이에요. 크롬이나 엣지에서 잘 열려요.');
    // MP4 에 Opus 소리를 담았을 때(이 기기에 AAC 인코더가 없다): 그림은 어디서나 나오지만 소리는 못 트는 프로그램이 있다.
    if (made.sound === 'opus' && made.ext === 'mp4') notes.push('소리는 크롬 · 엣지 · 안드로이드에서 잘 들려요. 다른 프로그램에서는 그림만 나오고 소리가 안 날 수 있어요.');
    if (made.soundLost) notes.push(made.sound ? '소리를 풀지 못한 영상이 있어서, 그 영상의 소리는 빠졌어요.' : '이 기기에서는 바탕에 깐 영상의 소리를 담지 못했어요. 그림만 들어 있어요.');
    if (made.soundLost && slides.some((d) => d.voice)) notes.push('녹음 파일이 이 기기에 없는 장은 목소리 없이 들어갔어요(녹음한 기기에서 만들면 담겨요).');
    if (made.stills) notes.push(canFilmScenes() ? '읽지 못한 바탕 영상은 멈춘 그림으로 들어갔어요.' : '이 브라우저에서는 바탕에 깐 영상이 멈춘 그림으로 들어갔어요.');
    if (made.missingFonts.length) notes.push(`글꼴(${made.missingFonts.join(', ')})을 받지 못해 기본 글꼴로 나왔어요. 인터넷을 확인하고 다시 만들어 봐요.`);
    const done = el('div', { class: 'cv-film-stage' }, view);
    done.style.setProperty('--cv-film-ratio', String(size.width / size.height));
    box.replaceChildren(
      el('h2', { text: '영상이 다 됐어요' }), done,
      el('p', { class: 'cv-film-label', role: 'status', text: facts.join(' · ') }),
      ...notes.map((text) => el('p', { class: 'muted cv-film-note', text })),
      el('div', { class: 'cv-film-actions' },
        el('button', { class: 'btn', type: 'button', onClick: () => closeModal() }, '닫기'),
        el('a', { class: 'btn btn-primary cv-film-save', href: url, download: name, onClick: () => toast('영상 파일로 내려받았어요.', 3500) }, ...face('download', '내려받기'))));
    box.querySelector('.cv-film-save').focus();
  } catch (ex) {
    console.error(ex);
    if (stop.signal.aborted) return;
    making = false;
    if (box.isConnected) closeModal();
    if (ex?.code === 'too-long') { toast(`영상은 ${MAX_FILM_SECONDS / 60}분까지 만들 수 있어요. 바탕에 깐 영상의 쓸 구간을 줄여 봐요.`, 5000); return; }
    toast(vsize !== VIDEO_SIZES[0].id ? `영상으로 만들지 못했어요. "${VIDEO_SIZES[0].name}" 크기로 다시 해 봐요.` : '영상으로 만들지 못했어요. 잠시 뒤에 다시 해 봐요.', 5000);
  }
}

// 창을 닫거나 다른 곳으로 갈 때: 미뤄 둔 저장을 바로 한다.
function flush() {
  const O = S.open;
  const saving = !!O?.dirty;
  if (saving) save(O, { leaving: true });
  else if (O?.queued && !O.closed) O.drafted = keepDraft(O, O.queued);       // 이미 저장을 시작했지만 줄을 서 있어, 다 적히기 전에 창이 사라질 수 있다
  if (O && !O.closed) rememberOpen(O, saving);  // 막 처음 저장하는 그림도(저장이 아직 끝나지 않았다)
  if (O && pusher) pusher.flush(O.record.id);
}
const keepDraft = (O, record) => drafts.keep(record, [O.saved && O.persistedRecord, O.issued]);
// 창을 떠날 때의 임시본(leave-drafts.js). 버전 기록에 그 판이 있으면 이 기기에 적혔던 것이다.
const drafts = createLeaveDrafts({ wasKept: async (record) => { const { sig } = await packRecord(record); return (await listVersions(record.id)).some((v) => v.sig === sig); } });
// 새로 고침해도 꾸미던 그림 · 장으로 돌아오게: 이 창(탭)에만 무엇을 열어 두었는지 적어 둔다(resume 을 켠 곳만).
const openKey = () => `onbatang-open-v1:${storageName()}`;
function rememberOpen(O, saving = false) {
  if (!resumeOpen || !(O.saved || saving)) return;
  try { sessionStorage.setItem(openKey(), JSON.stringify({ id: O.record.id, at: O.at })); } catch { /* 기억하지 못하는 창 */ }
}
function forgetOpen() {
  try { sessionStorage.removeItem(openKey()); } catch { /* 기억하지 못하는 창 */ }
}
// 새로 고침 · 뒤로 가기로 돌아왔을 때만 다시 연다(주소를 새로 열면 첫 화면).
function readOpen() {
  try {
    if (!['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)) return null;
    const v = JSON.parse(sessionStorage.getItem(openKey()));
    return v && typeof v.id === 'string' ? v : null;
  } catch { return null; }
}

/**
 * 미니캔 앱을 시작한다. 한 쪽(page)에 한 번만 부른다.
 * - root: 앱을 그릴 곳(없으면 #app)
 * - fonts: 글꼴 목록 [{ id, name, desc?, url }] · titleFont: 템플릿의 큰 제목에 쓸 글꼴 id
 * - storage: 이 기기의 저장소 이름(같은 주소에서 다른 앱과 섞이지 않게. 기본 'minican')
 * - onView(view): 화면이 바뀔 때('home' · 'edit') 알려 준다(들여 쓰는 곳이 둘레를 맞출 때 쓴다)
 * - brand: 들여 쓰는 곳의 표시 { name, logo }. 꾸미는 화면 위 막대 맨 앞에 작게 보인다(없으면 표시하지 않는다)
 * - onBrandClick(): 표시를 누르면 기기 저장과 계정 올리기를 마친 뒤 부른다. 저장하지 못하면 이동하지 않는다
 * - sync: 계정 저장 { pull, push, drop, accepts?, videoMB? }(sync.js). accepts(record)는 선택적인 기기 전용 자료 제외 정책이다.
 *   videoMB: 계정이 바탕 영상 파일도 옮겨 줄 때 한 개의 크기 한도(MB). 첫 화면 · 영상 칸의 안내 글이 그것을 알린다.
 * - importAction: 가져오기 연결 { label, open, editorLabel?, editorDescription?, editorMode?: 'inline', hideHome? }.
 *   inline이면 내 자료 안의 root/close/openDesign을 제공한다. open은 {requestClose,dispose}를 반환할 수 있다.
 * - materialAction: {label, accepts?(record), open({designId,slideIndex})} 현재 그림 저장 후 같은 편집기에서 전체 자료 작업을 여는 선택 연결.
 * - materialNavigation: {load({designId}), reorder?, saveActivity?, saveResults?, groups?({ids})} PPT 전체 자료(여러 파트)를 한 편집기에서 잇는다.
 *   groups 는 [{id, title, documents:[그림 id], createdAt}] 을 돌려준다(가져온 한 번 = 한 묶음): 첫 화면 내 그림이 그 파트들을 한 칸으로 묶는다.
 *   기본 모드는 기존 호스트 이동 계약을 유지한다. 파일 해석과 저장은 호스트가 맡는다.
 * - activityAuthoring: 명시적으로 true인 호스트만 활동/앱 제작·설정을 제공한다. 기존 활동 실행·결과 저장은 항상 유지한다.
 * - resume: true 면 새로 고침한 뒤 이 탭에서 꾸미던 그림 · 장을 다시 연다(공용 온바탕 첫 쪽이 켠다. 그림을 스스로 여는 들여 쓰는 곳은 끈 채로 둔다).
 * - lessonAction: {label, editorTitle?, accepts?(record), open({designId,slideIndex,inline})}; 저장 후 같은 편집 영역에서 호스트의 수업 구성/진행을 연다. 공용 기본값은 숨김.
 * - accountAction: {label,editorTitle?,open({from,designId?,inline})}; 첫 화면과 편집기 안의 계정 수업 목록. 기본값은 숨김이며 서버/로그인은 호스트가 담당한다.
 * - cloudAction: {label,editorTitle?,title?,open({from:'home',inline})}; 첫 화면의 "내 클라우드"(계정에 백업한 자료를 열기). accountAction 과 같은 전체 화면 칸에서 열고, 기본값은 숨김.
 * - showAudience: {open({state(),root,savePoll(result)})→{update(state),show?(),close()}}; 발표 막대의 "질문 · 반응"(state: {at,total,title}). 기본값은 숨김.
 *   savePoll({question,options,counts}): 투표 결과 장(app/poll-result.js)을 지금 장 다음에 저장하고 그 장으로 간다 → {at,total}.
 * - wallAction: {create({title,approval})→{id,title,code}, list()→[{id,title,code,open,posts,pending}], mount(root,{id,title,code})→{destroy()}};
 *   한바탕 장(app/wall.js). activityAuthoring 과 함께 있을 때 "한바탕 넣기"가 보이고, 발표에서는 mount 가 그 자리에 실시간 판을 그린다. 없으면 표지(주소 · 코드)만.
 * - phoneRemote: {url?}; 공용 온바탕이 켠다. showRemote 가 없으면 GBE-AI Lab의 리모컨 판(onbatang-remote-relay.html)을 발표 화면에 작은 창으로 띄워 휴대폰으로 넘긴다(app/phone-remote.js).
 * - showRemote: {open({state(),command(cmd),root})→{update(state),show?(),close()}}; 발표 막대의 "휴대폰 리모컨". cmd: {action:'next'|'prev'|'go'(at)|'black'|'state'}. 기본값은 숨김.
 * - showFollow: {saved(designId)→boolean, open({designId,title,records(),place(),root,quiet,buttonClass,notify(text),onEnd(),onChange()})→{update(),show(),hide(),close({keep}),holding()?,ready()?}}; 발표 막대의 "함께 보기"(참가자 휴대폰이 발표를 따라온다). place(): {id,still,steps,cue?,panel?}(재생기 mark() 와 같은 뜻). holding() 이 true 인 동안 브라우저가 전체 화면을 풀어도 발표를 끝내지 않는다(큰 QR 을 닫으려던 Esc). 발표를 끝내면 close({keep:true}), 발표를 시작할 때 saved 가 true 면 open({quiet:true}). 기본값은 숨김.
 * - coEdit: {open(code)→{send(message),on(fn)→끊기,close(),qr?(url)→svg},link?(code)}; 편집기 위 막대의 "같이 고치기"(실시간으로 여럿이 고친다. app/co-edit.js).
 *   code 는 40자리 무작위 값이다. link 가 없으면 이 주소에 ?co=코드 를 붙인다. 주소의 ?co=코드 를 열면 그 모임에 들어간다. 기본값은 숨김.
 * - coRelay: {url?}; 공용 온바탕이 켠다. coEdit 이 없으면 GBE-AI Lab의 다리(onbatang-co-relay.html)를 보이지 않는 작은 창으로 띄워 통로로 쓴다(app/co-relay.js).
 * - accountBridge: {url?}; 공용 온바탕 첫 화면의 "GBE-AI Lab 계정으로 이어 쓰기"(GBE-AI Lab 연결 창으로 그림을 올리고 가져온다). sync 가 있으면 숨김.
 * - copyAction: {open({designId,title,records(),autoRefresh?,onChange?}) → {closed?}}; 링크 공유. 카드에서는 autoRefresh:false로 기존 링크를 자동 갱신하지 않으며 onChange로 상태를 다시 읽고 closed 약속으로 초점을 복귀한다.
 * - copyLink: {url?,key?}; 공용 온바탕이 켠다. 주소의 ?copy=코드를 열면 그 자료를 이 기기에 사본으로 받아 바로 연다(app/copy-link.js).
 * - linkManagerAction: {open({opener,designIds?,title?,onCreate?}),status?(designIds),links?(designIds),setEnabled?({designIds,key,enabled}),subscribe?(listener),refresh?({force})}; 계정 링크 관리. status는 {state,label,detail}, links는 {key,url,label,enabled,pending?} 목록이다. setEnabled는 선택한 링크만 변경하며 결과·실패 재조회 후 알린다. 자료 카드는 묶음의 모든 id를 넘긴다.
 * - shareAction: {label,title?,open({designId,flush(),goTo(slideIndex,{upload})}),saved?(record),live?(designId)→boolean|undefined}; 편집기 위 막대의 공유 단추(GBE-AI Lab의 보기 전용 링크). saved 는 이 기기에 저장할 때마다 불린다(링크에 반영은 호스트가 모아서). live 는 그 자료에 저절로 반영되는 링크가 켜져 있는지이고, 모르면 undefined. 기본값은 숨김.
 */
export function startMinican({ root = document.getElementById('app'), fonts = [], titleFont = '', storage = 'minican', onView: view = null, brand: mark = null, onBrandClick: hostHome = null, sync: account = null, resyncGap: resyncWait = 30000, importAction: importing = null, materialAction: material = null, lessonAction: lesson = null, accountAction: accountLibrary = null, cloudAction: cloudLibrary = null, shareAction: sharing = null, linkManagerAction: managingLinks = null, copyAction: copying = null, copyLink: copyIntake = null, accountBridge: bridging = null, showRemote: remoting = null, phoneRemote: phoning = null, coEdit: coing = null, coRelay: relaying = null, showAudience: audiencing = null, showFollow: following = null, wallAction: walling = null, materialNavigation: navigation = null, appMaker: maker = null, activityAuthoring: authoring = false, presentationAction: presenting = null, resume = false, embed = null, syncDelay = null } = {}) {
  if (app) throw new Error('minican already started');
  if (!root) throw new Error('minican root');
  app = root;
  app.classList.add('cv-app-root');
  if (typeof view === 'function') onView = view;
  brand = cleanBrand(mark);
  if (typeof hostHome === 'function') onBrandClick = hostHome;
  if (importing && typeof importing.open === 'function' && typeof importing.label === 'string' && importing.label.trim()) importAction = importing;
  if (material && typeof material.open === 'function' && typeof material.label === 'string' && material.label.trim() && (!material.accepts || typeof material.accepts === 'function')) materialAction = material;
  if(lesson&&typeof lesson.open==='function'&&typeof lesson.label==='string'&&lesson.label.trim()&&(!lesson.accepts||typeof lesson.accepts==='function'))lessonAction=lesson;
  if(accountLibrary&&typeof accountLibrary.open==='function'&&typeof accountLibrary.label==='string'&&accountLibrary.label.trim())accountAction=accountLibrary;
  if(cloudLibrary&&typeof cloudLibrary.open==='function'&&typeof cloudLibrary.label==='string'&&cloudLibrary.label.trim())cloudAction=cloudLibrary;
  if(navigation&&typeof navigation.load==='function')materialNavigation=navigation;
  if(managingLinks&&typeof managingLinks.open==='function'){
    linkManagerAction=managingLinks;
    if(typeof managingLinks.subscribe==='function'&&typeof managingLinks.status==='function')managingLinks.subscribe(()=>{
      for(const button of app.querySelectorAll('[data-card-links]'))paintCardLinks(button);
    });
    const refreshLinksOnFocus=()=>{
      if(S.phase==='home'&&!S.open&&!document.querySelector('dialog[open]'))refreshHomeLinks();
    };
    window.addEventListener('focus',refreshLinksOnFocus);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshLinksOnFocus();});
  }
  if(sharing&&typeof sharing.open==='function'&&typeof sharing.label==='string'&&sharing.label.trim())shareAction=sharing;
  if(copying&&typeof copying.open==='function')copyAction=copying;
  if(copyIntake&&typeof copyIntake==='object'&&!embed)copyLink={...(typeof copyIntake.url==='string'?{url:copyIntake.url}:{}),...(typeof copyIntake.key==='string'?{key:copyIntake.key}:{})};
  if (remoting && typeof remoting.open === 'function') showRemote = remoting;
  // 공용 온바탕: 호스트의 리모컨이 없으면 GBE-AI Lab의 리모컨 판(로그인 없음)을 작은 창으로 띄운다(app/phone-remote.js).
  else if (phoning && typeof phoning === 'object' && !embed) { const opts = typeof phoning.url === 'string' ? { url: phoning.url } : {}; showRemote = { open: async (context) => (await import('./phone-remote.js')).createPhoneRemote(opts).open(context) }; }
  if (audiencing && typeof audiencing.open === 'function') showAudience = audiencing;
  if (following && typeof following.open === 'function') showFollow = following;
  if (walling && ['create', 'list', 'mount'].every((k) => typeof walling[k] === 'function')) wallAction = walling;
  // 같이 고치기: 호스트의 통로가 없으면 공용 온바탕은 GBE-AI Lab의 다리(로그인 없음)를 쓴다(app/co-relay.js).
  if (coing && typeof coing.open === 'function' && !embed) coEdit = { open: coing.open, ...(typeof coing.link === 'function' ? { link: coing.link } : {}) };
  else if (relaying && typeof relaying === 'object' && !embed) { const opts = typeof relaying.url === 'string' ? { url: relaying.url } : {}; coEdit = { open: async (code) => (await import('./co-relay.js')).openCoRelay(code, opts) }; }
  if (bridging && typeof bridging === 'object' && !embed) accountBridge = { ...(typeof bridging.url === 'string' ? { url: bridging.url } : {}) };
  activityAuthoring=authoring===true;
  if(activityAuthoring&&typeof presenting?.open==='function')presentationAction=presenting;
  resumeOpen=resume===true;
  if (embed && typeof embed.done === 'function' && (embed.close == null || typeof embed.close === 'function')) {
    const label = (v) => (typeof v === 'string' && v.trim() ? Array.from(v.trim()).slice(0, 16).join('') : '');
    embedMode = { ...embed, doneLabel: label(embed.doneLabel), closeLabel: label(embed.closeLabel) };
  }
  if(maker&&typeof maker.connect==='function'&&typeof maker.generate==='function')appMaker=maker;
  if (account && ['pull', 'push', 'drop'].every((k) => typeof account[k] === 'function')) {
    sync = account;
    resyncGap = Number.isFinite(resyncWait) && resyncWait >= 0 ? resyncWait : 30000;
    ledger = createLedger(storage);
    pusher = createPusher(sync, { onDone: pushed, ledger, clash: (record) => places.clash(record), ready: (record) => places.ready(record), from: (record) => places.from(record), fresh: getDesign, ...(Number.isFinite(syncDelay) && syncDelay >= 500 ? { delay: Math.min(60000, syncDelay) } : {}) });
  }
  setStorageName(storage);
  bindPlaces();
  colorPalettes=createLocalPalettes(storage);
  useFonts(fonts, titleFont);
  setupApp();
  const dismissHomeMenu = event => {
    const menu = app.querySelector('.cv-home-menu[open]');
    if (menu && !menu.contains(event.target)) menu.open = false;
  };
  const fitHomeMenu = () => {
    if (app.dataset.view === 'home') positionHomeMenu(app.querySelector('.cv-home-menu[open]'));
  };
  window.addEventListener('resize', fitHomeMenu);
  window.addEventListener('scroll', fitHomeMenu, {passive:true});
  document.addEventListener('pointerdown', dismissHomeMenu, true);
  document.addEventListener('focusin', dismissHomeMenu);
  window.addEventListener('blur', () => {
    const menu = app.querySelector('.cv-home-menu[open]');
    if (menu) menu.open = false;
  });
  window.addEventListener('pagehide', flush);
  window.addEventListener('beforeunload', askBeforeLeaving);
  // 창을 닫으면 같이 고치기도 끝낸다(들어온 사람은 다시 열면 이어 들어온다). 창이 앞으로 돌아오면 다시 알린다(뒤에 숨은 동안 신호가 뜸했다).
  window.addEventListener('pagehide', () => S.open?.co?.close());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') S.open?.co?.ping(); });
  document.addEventListener('contextmenu', onPageMenu);
  // 다른 창을 보다 돌아오면 계정의 바뀐 것을 받는다(resync: 첫 화면에서만 · 간격을 두고)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') resync(); });
  window.addEventListener('focus', resync);
  // 자료를 열어 둔 채로 돌아왔으면 그 자료가 다른 창 · 다른 기기에서 바뀌었는지 본다(two-places.js). 멈췄다 되살아난 창(pageshow)과 다시 이어진 인터넷도 같다.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lookAgain(); });
  window.addEventListener('focus', () => lookAgain());
  window.addEventListener('pageshow', (event) => { if (event.persisted) lookAgain({ force: true }); });
  window.addEventListener('online', () => {
    resync();
    const O = S.open;
    if (O && !O.dirty && O.accountOk === false && accountFor(O.record)) pusher.queue(O.persistedRecord);      // 끊긴 동안 올리지 못한 것
    else lookAgain({ force: true });
  });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => notePress(false), true);
  document.addEventListener('keydown', onEditorKeys);
  document.addEventListener('pointerdown', onEditorPress, true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  bindHomeDrop();
  bindEditorDrop();
  S.phase = 'boot';
  return refresh();
}

/** Check before a wrapper replaces DOM; this editor owns one app per window. */
export function isMinicanStarted() { return app !== null; }

/** Open an already persisted host import. Never replaces an active/unsaved editor. */
export async function openSavedDesign(id, { slideIndex = 0, tab = null } = {}) {
  if (!app || S.phase !== 'home' || S.open || moving) throw new Error('EDITOR_BUSY');
  const record = await getDesign(id);
  if (!record) throw new Error('DOCUMENT_NOT_FOUND');
  if (S.open || moving) throw new Error('EDITOR_BUSY');
  upsert(record);
  openDesign(record, false);
  if (Number.isSafeInteger(slideIndex) && slideIndex > 0 && slideIndex < S.open.slides.length) goSlide(S.open, slideIndex);
  if (typeof tab === 'string') S.open.editor.openTab(tab);
}

let hostFlush = null;
/** Persist the latest editor state before an explicit host save. Never closes or replaces it.
 * Rejects on failed local persistence rather than returning an older saved record.
 * keep: 틀을 열기만 하고 아직 고치지 않은 새 자료도 저장한다(그대로 내려받거나 나눌 때).
 */
export function flushSavedDesign(id, { keep = false } = {}) {
  if (!app || moving) return Promise.reject(new Error('EDITOR_BUSY'));
  if (S.open && S.open.record.id !== id) return Promise.reject(new Error('EDITOR_MISMATCH'));
  if (hostFlush) return hostFlush.id === id ? hostFlush.job : Promise.reject(new Error('EDITOR_BUSY'));
  const editor = S.open;
  const job = (async () => {
    const wasInert = app.inert && !editor?.held;       // 계정에서 받느라 잠깐 묶은 것은 받기가 푼다
    const previousFocus = !wasInert && app.contains(document.activeElement) ? document.activeElement : null;
    if (editor) app.inert = editor.flushing = true;
    try {
      if (editor) {
        if (editor.putting) await editor.putting;
        if (editor.closed || S.open !== editor) throw new Error('EDITOR_BUSY');
        if (keep && !editor.saved) editor.dirty = true;
        let ok = await save(editor, { preserveBlank: keep });
        if (editor.dirty) ok = await save(editor, { preserveBlank: keep });
        if (!ok || editor.dirty || editor.localOk === false) throw new Error('EDITOR_SAVE_FAILED');
      }
      const record = await getDesign(id);
      if (!record) throw new Error('DOCUMENT_NOT_FOUND');
      return record;
    } finally {
      if (editor) editor.flushing = false;
      if (editor && S.open === editor) {
        app.inert = wasInert || !!editor.held;
        // A rendered inert frame blurs the stage. Restore only that temporary
        // loss, so the next shortcut works without stealing a host control's focus.
        if (!wasInert && !editor.closed && previousFocus?.isConnected && app.contains(previousFocus)
          && document.activeElement === document.body && document.hasFocus()) {
          try { previousFocus.focus({ preventScroll: true }); } catch { /* Keep the save result if focus is no longer available. */ }
        }
      }
    }
  })();
  hostFlush = {id, job};
  job.finally(() => { if (hostFlush?.job === job) hostFlush = null; }).catch(() => {});
  return job;
}
