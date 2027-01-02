// 붙인 글에서 명단을 읽는다(화면을 모르는 순수한 함수). 받은 글은 읽어 돌려줄 뿐 어디에도 적지 않는다.
//   roster: { head: [칸 이름], rows: [[글]], headed: 첫 줄이 칸 이름이었는지, cut: 한도를 넘어 읽지 않은 줄 수,
//             left?: 읽은 줄에 들어가지 않은 글 [{ text, at(몇 번째 학생 앞), name(사람 이름 같은지) }], aside?: 이름 칸이 아닌데 이름이 모여 있는 칸 [{ head, names }] }
// 어떤 모양이든 다 맞게 읽을 수는 없으므로, 읽지 않은 글은 낱말 짐작과 상관없이 left 로 모두 돌려준다. 창은 그것을 보여 주고 누르면 학생으로 더한다.
// 글의 모양을 먼저 가리고(표, 번호를 앞에 적은 줄, 옆으로 죽 적은 이름, 모둠마다 한 줄, 칸마다 한 줄) 그 모양에 맞는 한 가지로만 읽는다.
// 이름이 보이지 않으면 나누지 않고 줄마다 하나로 둔다: 낱말 카드와 문장도 여기로 들어온다.
import { splitRows } from '../src/table.js';
import { SEAT_WORD } from '../src/document.js';
export { SEAT_WORD };

export const ROSTER_LIMITS = Object.freeze({ rows: 500, cols: 20, cell: 1000 });

// ---------- 낱말 가리기 ----------
const FAMILY = '김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마나';
const RARE_FAMILY = '길연위표명기반왕금옥육인맹제모탁국어은편용예봉경태라피부승좌빈감동음시팽갈단두범복온옹형호';      // 둘레를 보고 이름인 줄 알 때만 성씨로 친다(여느 낱말의 첫 글자로 더 흔하다)
const LONG_FAMILY = /^(?:남궁|황보|제갈|선우|독고|사공|서문)/;
// 성씨로 시작하지만 사람 이름이 아닌 낱말. 교실에서 글상자에 홀로 놓이거나 낱말 카드에 쓰기 쉬운 것들이다.
const ORDINARY = new Set(`이름 이름은 이름이 나의 나는 나도 우리의 우리들 우리도 어린이 어린이는 어린이가 어린이의 어린이를 어린이들 어린이날 방과후 도보 이름표 이야기 이번에 이렇게 이것은 이달의 우리 우리반 우리는 우리가 모두 모두가 모두의 모둠 모임 하나 하나로 하나의 하늘 하루 안내 안내문 안내장 안녕 유치원 주제 주소 주의
  주의점 주인공 주간 연구실 연락처 연번 전화 전화기 전교생 전학생 전체 전시 신나는 신입생 신청 조용히 조용한 정리 정답 성별 성명 성함 성장 고마운 고학년 기쁨 기억 기록 지금 지금은 지난해 지도 남학생 여학생
  여러분 여름 서로 서로의 선생님 선물 소개 소식 소풍 소중한 소감 배움 배려 배우기 한마디 한글 한글날 방학 강당 강낭콩 오늘 오늘의 오늘은 오전 오후 심부름 민들레 진달래 도서관 도서실 도우미 도전 문제 문화 마음
  마지막 음악실 인사 인사말 차례 차례로 태극기 국어 국어책 공부 공부방 공지 노력 노란색 주황색 연두색 구역 명단 명렬 명렬표 명부 좌석표 명찰 표지 표창장 임명장 임원 반장 부반장 부회장 회장 상장 상품 가족 가정 가을 나무 봄 겨울 한해 한살이
  송편 석차 현장 현관 현황 길이 길잡이 위치 위원 위원장 천천히 은행 경고 경기 용기 예절 예시 봉사 채소 원장 원아 정원 정보 정성 금요일 목요일 수요일 월요일 화요일 토요일 일요일 어린이 어머니 아버지 학부모
  장난감 장소 장점 단점 유의점 유아 진로 진도 조심 조회 종례 허락 백일장 변화 서예 서명 서류 공연 공책 공놀이 구성 구호 류 임시 인원 제목 제출 기타 기간 명예 홍보 반려 반성 도움 도시락 설명 설명회 설날 추석 추억 추가
  강아지 고양이 송아지 고등어 오징어 고구마 구름 나비 장미 국화 백합 오리 여우 하마 기린 원숭이 염소 공룡 조개 문어 오이 배추 고추 우유 우산 구두 주전자 지우개 선풍기 정수기 남자 여자 연필 장갑 주사위 소나무 은행나무
  엄마 아빠 이모 고모 삼촌 진행 심판 감사 감동 감정 감자 감기 동시 동화 동생 동물 동네 동전 동아리 시계 시간 시장 시작 시험 시합 두부 두더지 호박 호랑이 호수 호두 단추 단어 단체 단풍 복도 복숭아 복습 음식 음료 음료수
  음표 음악 부모 부모님 부자 부분 부엌 부엉이 부탁 라면 라디오 피자 피아노 피리 피구 승부 승객 빈칸 빈병 온도 온수 온돌 형제 형님 형광펜 범인 마리 송이 차시 주차 자루 장면 조각 표정 고기 창문 도보 버스 자전거 걷기 김밥 우동 만두 국수
  한라산 지리산 설악산 금강산 조선 고려 신라 한국 서울 안동 안동시 구미 구미시 경주 경주시 문경 김치 모자 지하철 소방관 경찰관 소방서 우체국 이웃 나라 나이 노랑 주황 한자 정직 성실 존중 나눔 협력 우정 사랑
  최우수상 우수상 장려상 최우수 우수 장려 금상 은상 동상 대상 특상 최고상 공로상 노력상 선행상 성실상 정직상 배려상 봉사상 우정상 인사상 지혜상 표현상 성장상 모범상 예절상 정근상 탐구상 협동상 협력상 하늘상`.split(/\s+/));
const ORDINARY_END = /(?:상|장|표|실|회|날|판|책|반|부|초|팀|번|년|관|집|방|곳|것|말|글|님|히|게|고|며|와|과|를|을|는|로|요|다|자)$/;
// 명단은 두 번까지 읽는다. 처음에는 좁은 규칙으로 읽고, 이름이 아닌 것이 섞였거나 이름이 남았을 때만 넓은 규칙(second)으로 한 번 더 읽어 더 나은 쪽을 쓴다(readRoster).
// 드문 모양을 위한 규칙은 여기에 넣는다: 잘 읽던 모양이 새 규칙 때문에 틀리게 되지 않는다.
let second = false;
const TEACHER = /(?:선생|교장|교감|담임)$/;
export const flat = (v) => String(v ?? '').replace(/\s+/g, '');
/** 사람 이름처럼 보이는가: 성씨로 시작하는 두 글자에서 네 글자. loose 면 끝 글자를 가리지 않는다(명단의 칸, '3학년 2반' 바로 뒤처럼 둘레를 보고 아는 곳). */
export function looksName(word, loose = false) {
  const w = flat(word);
  if (!/^[\uac00-\ud7a3]{2,4}$/.test(w) || w.includes('에') || TEACHER.test(w) || !(LONG_FAMILY.test(w) || FAMILY.includes(w[0]) || (loose && RARE_FAMILY.includes(w[0]))) || ORDINARY.has(w)) return false;
  if (w.length === 4 && !LONG_FAMILY.test(w) && !loose) return false;
  return loose || !ORDINARY_END.test(w);
}
const FILE = /\.(?:hwpx?|pdf|docx?|pptx?|xlsx?|jpe?g|png|zip|txt)$/i;      // 걷은 파일의 이름('30201 김나래.hwp')
const isFamily = (v) => (v.length === 1 ? FAMILY.includes(v) : v.length === 2 && LONG_FAMILY.test(v));
// 이름 둘레에 붙은 것('3-1 김나래', '김나래(회장)', '이서준A', '김나래 학생')을 떼고 본다
const STAR = /^[★☆*※]+\s*|\s*[★☆*※]+$/g;
const bare = (v) => String(v ?? '').replace(FILE, '').replace(/[(（[［][^)）\]］]*[)）\]］]/g, ' ').trim().replace(STAR, '').replace(/^(?:\d{1,2}\s*(?:학년\s*|[-./]))?\d{1,5}\s*(?:반|번|[.)）:：])?\s*/, '').replace(/(?:입니다|이에요|예요)\.?$/, '').replace(/\s*(?:학생|어린이|님)$/, '').replace(/([\uac00-\ud7a3])\s?[A-Za-z\d]$/, '$1').trim();
/** 칸 하나에 든 글이 사람 이름인가. 띄어 쓴 것은 '김 나래', '남궁 하늘', '김 나 래' 만 이름으로 본다('맑은 하늘' 은 아니다). */
function person(v, loose = true) {
  if (String(v ?? '').length > 60) return false;
  const words = bare(v).split(/\s+/);
  if (words.length > 1 && !(words.length === 2 && isFamily(words[0]) && words[1].length < 3) && !words.every((w) => w.length === 1)) return false;
  return looksName(words.join(''), loose);
}
/** 이름이 놓이는 자리에 있으면 이름으로 보아도 되는 글: 외국 이름이나 성 없이 적은 이름까지. 낱말 카드의 낱말과 문장은 아니다. */
function could(v) {
  if (String(v ?? '').length > 60) return false;
  const s = bare(v), w = flat(s), n = s.split(/\s+/).length;
  if (person(s)) return true;
  if (n > 2 && /(?:학생|어린이)$/.test(String(v).trim())) return false;      // '독서 골든벨 참가 학생'
  return !ORDINARY.has(w) && !isHead(s) && !TITLE.test(w) && !SEAT_WORD.test(w) && !/^(?:끝|이상)/.test(w) && ((n < 4 && /^[\uac00-\ud7a3]{2,8}$/.test(w) && !/(?:니다|세요|어요|아요|해요)$/.test(w)) || (latin(s) && s.length > 2 && n < 6));
}
const mostly = (list, test, share = 0.6) => list.length > 0 && list.filter(test).length >= list.length * share;
// 모두 '상' 으로 끝나면 사람이 아니라 상 이름이 든 칸이다('고운말상, 지킴이상')
const people = (list, share = 0.6, loose = true) => { const some = list.filter(Boolean); return !(second && some.length > 1 && some.every((v) => /상$/.test(v))) && mostly(some, (v) => person(v, loose), share); };

// ---------- 칸 이름 ----------
export const tidy = (v) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\ufeff]/g, ' ').split('\n').map((s) => s.replace(/[ \u00a0]+/g, ' ').trim()).join('\n').trim().slice(0, ROSTER_LIMITS.cell);
/** 칸 이름은 빈칸과 문장부호를 떼고 본다. '성명(한글)' 처럼 뒤에 붙은 설명도 뗀다(보호자나 영어 이름처럼 다른 것을 뜻하는 말은 남긴다). */
export const label = (v) => { const s = flat(v), short = s.replace(/[(（[［](?![^)）\]］]*(?:영어|영문|한자|보호자|학부모|담임))[^)）\]］]*[)）\]］]?$/, ''); return (short || s).replace(/[()（）［］[\]{}:：*.,/·]/g, '').toLowerCase(); };
const NAME_HEAD = /^(?:이름|성명|성함|학생|학생명|수상자|참가자|(?:참가|대상)학생|교육생|수강생|수련생|자녀|자녀명|자녀성함|\d학년(?:학생)?(?:이름|성명)|유아명|아동명|원아명|(?:학생|어린이|유아|아동|원아|한글)(?:이름|성명)|(?:이름|성명)(?:한글|한자)|팀원|모둠원|조원|부원|회원|name)$/;
/** 이름 칸의 이름인가. 설문의 긴 물음('학생 이름을 적어 주세요')도 본다. */
const nameHead = (v) => { const h = label(v); return NAME_HEAD.test(h) || (h.length < 40 && !NOT_PUPIL.test(h) && /^(?:(?:학생|자녀|아동|유아|원아|어린이|본인|신청자|참가자|대상자)의?(?:이름|성명|성함)|(?:이름|성명|성함)[을를]?(?:적|써|쓰|입력|작성))/.test(h)); };
const PLAIN_NAME = /(?:이름|성명|성함)/;
const WORKER = /^(?:담당|담당자|담당학생|맡은이|맡은사람|맡은학생|당번|당번학생|도우미|발표자|신청자|참여자|대상자|지원자|생일자|수료자|졸업생|선수|선수명|단원|대원|위원|봉사자|전입생|(?:이용|추천|신청|지원|참여|봉사)학생)$/;
const OTHER_NAME = /^(?:(?:영어|영문)(?:이름|성명)|(?:이름|성명)(?:영어|영문))$/;      // 다른 이름 칸이 없을 때만 이름 칸으로 본다
const TEAM_HEAD = /^(?:모둠|모둠이름|모둠명|조|팀|팀명|팀이름|학년|반|학급|학년반|요일)$/;
const COUNT_HEAD = /^(?:번호|번|연번|순번|순|학번|출석번호|no|number)$/;
const NOT_PUPIL = /(?:보호자|학부모|담임|교사|선생|강사|부모|아버지|어머니|^부$|^모$)/;
const MORE_HEADS = new Set('강좌 강좌명 프로그램 방과후 하교 하교방법 등교방법 과목명 도서명 작품명 종목 동의서 노선 전입일'.split(' '));
const HEADS = new Set('영어이름 영문이름 별명 번호 번 연번 순번 순 학번 출석번호 학년 반 학급 학년반 반번호 학년반번호 상 상이름 상명 상장명 상장이름 수상명 상종류 부문 내용 상장내용 공적 공적내용 문구 한마디 역할 역할이름 맡은역할 1인1역 하는일 맡은일 할일 생일 생년월일 태어난날 성별 비고 자리 좌석 모둠 모둠이름 조 날짜 호 등급 과목 점수 학교 학교명 담임 보호자 학부모 연락처 전화번호 전화 주소 이메일 사물함 사물함번호 동아리 부서 직책 팀 팀명 팀이름 소속 부 모 부모 아버지 어머니 관계 국적 요일 시간 장소 신청인 타임스탬프 구분 직급 확인 서명 no number class grade'.split(' '));
const OFFICE = /^(?:반장|부반장|회장|부회장|총무)$/;      // 그 아래가 사람 이름일 때만 칸 이름이다('김나래, 회장' 의 회장은 아니다)
const isHead = (v) => { const h = label(v); return nameHead(v) || OFFICE.test(h) || OTHER_NAME.test(h) || HEADS.has(h) || (second && (WORKER.test(h) || MORE_HEADS.has(h))) || (/(?:이름|성명|번호|내용|역할|생일|날짜|부문|연락처)$/.test(h) && h.length <= 8 && !/\d/.test(h)); };
const latin = (v) => /^[A-Za-z][A-Za-z .'’-]*$/.test(v);
/**
 * 칸 이름 줄인가. below: 그 아래의 줄들(아래를 보고 낱말 카드의 첫 낱말과 가린다). 모르는 칸 이름('하교 방법')이 섞여도 '이름' 칸이 있고 수가 없으면 칸 이름 줄이다.
 */
function headRow(row, below) {
  const cells = row.filter(Boolean), names = cells.map(label), column = (c) => below.map((r) => r[c] || '').filter(Boolean);
  const hits = row.filter((v, c) => v && isHead(v) && !((OFFICE.test(label(v)) || WORKER.test(label(v))) && !people(column(c).flatMap(WORKER.test(label(v)) ? pieces : (w) => [w]), 0.5))).length;
  // '팀원1, 팀원2' 처럼 번호를 붙인 것도 이름 칸이다
  const at = row.flatMap((v, c) => (v && (nameHead(v) || (cells.length > 1 && nameHead(v.replace(/\s*\d{1,2}$/, '')))) ? [c] : []));
  if (!hits && at.length < 2) return false;
  // 점검표는 칸 이름이 수다('번호, 이름, 1, 2, 3')
  if (names.some((v) => /^\d+$/.test(v)) && !(at.length && names.some((v) => PLAIN_NAME.test(v) || COUNT_HEAD.test(v) || TEAM_HEAD.test(v)))) return false;
  if (at.length && !below.length) return true;
  if (at.length) {
    if (cells.length === 1 || at.length === cells.length) return at.some((c) => people(column(c), 0.5, cells.length > 1) || (cells.length === 1 && mostly(column(c), (v) => latin(v) || person(v))));
    if (names.some((v) => NAME_HEAD.test(v) && PLAIN_NAME.test(v)) || names.some((v) => COUNT_HEAD.test(v))) return true;
  }
  // '학생명' 아래에 사람 이름이 있으면, 성씨로 시작하는 모르는 칸 이름('강습실')이 섞여도 칸 이름 줄이다
  if (second && at.some((c) => people(column(c), 0.6)) && !(cells.length > 2 && cells.filter((v) => !isHead(v) && person(v, false)).length * 2 > cells.length - at.length)) return true;
  if (hits * 2 < cells.length || cells.some((v) => !isHead(v) && person(v))) return false;
  return (hits > 1 && cells.length > 1) || row.some((_, c) => people(column(c), 0.6, false));
}

// ---------- 모둠과 반 ----------
export const ROOM = /^(\d{1,2})\s*(?:학년|[-–./]|\s)\s*(\d{1,2})\s*반?$/;
const GROUP = /^(?:\d{1,2}(?:모둠|조|팀|반|분단|줄|학년)|[\uac00-\ud7a3]{1,4}(?:모둠|조|팀|반)|남|여|남자|여자|남학생|여학생)$/;
const groupish = (v) => GROUP.test(flat(v)) || ROOM.test(v);
const groupHead = (list) => (list.every((v) => /(?:모둠|조|팀)(?:\s?[(（].*[)）])?$/.test(v)) ? '모둠' : list.every((v) => /상$/.test(v)) ? '상 이름' : list.every((v) => ROOM.test(v)) ? '학년 반' : list.every((v) => /반$/.test(v)) ? '반' : '구분');

// 이름 칸에 적힌 합계('합계 5명', '남 12명 여 11명')와 '결번', '전출', '이하 여백' 은 학생이 아니다. 이름이 든 칸일 때만 본다.
const TOTAL = [/^(?=.*\d)[\d명남여자합소총계이상인원재적:：,./()（）]+$/, /^(?:(?:합|소|총|누)?계|총원|총인원|재적)$/, /^[-–—~(（]*(?:전학|전출|결번|자퇴|휴학|유예|정원외|공란|없음|(?:이하)?여백)(?:감|생)?[)）]*[-–—~]*(?:[(（].*[)）])?$/, /^[-–—./xX×]+$/];
function notPupil(v) {
  const s = flat(v), same = /^([\uac00-\ud7a3]{2,4})[(（]?\d[)）]?$/.exec(s);      // '이상원1' 은 같은 이름을 가른 것이다
  return !(same && looksName(same[1], true)) && (TOTAL.some((t) => t.test(s)) || (groupish(v) && !(/조$/.test(s) && (looksName(s, true) || /^\D{2}$/.test(s)))) || /^(?:담임|교사|지도)[^:：]{0,4}[:：]/.test(s));
}
const TITLE = /(?:명단|명렬표|명렬|명부|현황|목록|일람표?|자리표|자리배치표?|좌석표)(?:입니다|이에요|예요|임)?[.!:：]?$/;
const COUNTED = /[\s,，.]*[(（]?\s*(?:이상|총|합계|모두)\s*(?:총\s*)?\d+\s*명(?:입니다|이에요|임)?\s*[)）]?\s*\.?$/;

// ---------- 줄글 읽기 ----------
// 낱말로 나눈다: 쉼표나 빗금, 없으면 쌍반점, 가운뎃점, 그것도 없으면 빈칸('김 나래' 는 붙여 둔다)
function pieces(line) {
  // 쉼표를 빠뜨린 곳('김나래, 강하늘 문가온')은 둘 다 틀림없는 이름일 때 나눈다
  const open = (v) => { const words = v.split(/\s+/); return words.length > 1 && words.every((w) => w.length > 2 && person(w, false)) ? words : [v]; };
  for (const mark of [/[,，、/]/, /[;；]/, /[·ㆍ]/]) if (mark.test(line)) return line.replace(/\s(?:그리고|및)\s/g, ', ').split(mark).map((v) => v.trim().replace(/^["“”']+|["“”']+$/g, '').trim()).filter(Boolean).flatMap(open);
  const words = line.split(/\s+/).filter(Boolean), out = [];
  for (let i = 0; i < words.length; i++) out.push(isFamily(words[i]) && /^[\uac00-\ud7a3]{1,2}$/.test(words[i + 1] || '') && !/^[남여]$/.test(words[i + 1]) && !(/^[남여]$/.test(words[i]) && i && person(words[i - 1], false)) ? `${words[i]} ${words[++i]}` : words[i]);
  return out;
}
const DOT = /^(?:[•▪◦○●□■◆▶*·ㆍ-]\s+)(?=\S)/;
const marked = (line) => /[,，、/;；·ㆍ]/.test(line);
const GENDER = /^(?:남|여|남자|여자|남학생|여학생)$/, PHONE = /^[\d-]{7,}$/;
const key = (v) => /^[(（[]?\d{1,5}(?:[.)）\]:：]|번[.):：]?)?$/.test(v);
const roomKey = (v) => /^\d{1,2}(?:학년|반)$|^\d{1,2}[-./]\d{1,3}$|^\d{1,2}학년\d{1,2}반$/.test(v);
const number = (v) => v.replace(/^[(（[]?(\d{1,5})(?:[.)）\]:：]|번[.):：]?)?$/, '$1');
// 줄에 이름이 많은가(번호, 성별, 전화번호는 세지 않는다)
const peopled = (lines, loose = true) => { const list = lines.flatMap(pieces).filter((v) => !key(v) && !roomKey(v) && !GENDER.test(v) && !PHONE.test(v)); return list.length > 1 && people(list, 0.55, loose); };

// 둘째 것은 '1모둠(무지개): …' 처럼 별명을 붙인 것까지
const TEAM_LINE = ['', String.raw`(?:\s?[(（][^()（）]{1,12}[)）](?=\s*[:：]))?`].map((nick) => new RegExp(String.raw`^((?:\d{1,2}|[\uac00-\ud7a3]{1,4})\s?(?:모둠|조|팀|분단|반)${nick}|\d{1,2}(?:학년\s*|-)\d{1,2}반?|\d{1,2}학년|[^,，:：]{1,14}?(?=\s*[:：]|\s+[-–—=]\s))\s*([:：=]\s*|[-–—]\s*|\s+|(?=[(（]))(.+)$`));
/** '1모둠: 김나래, 강하늘' 이나 '1모둠 김나래 강하늘' 처럼 모둠마다 한 줄 → [모둠, 이름] */
function teamLines(lines) {
  const rows = [];
  let most = 0, every = 0, pupils = 0, called = 0;
  for (const line of lines) {
    const m = TEAM_LINE[second ? 1 : 0].exec(line.replace(/^(\d{1,2}\s?(?:학년|모둠|조|팀|반))\s*[(（]\d+\s*명[)）]/, '$1'));
    if (!m || (!/[:：=–—-]/.test(m[2]) && !groupish(m[1])) || /^\d/.test(m[3]) || (isHead(m[1]) && !(second && (OFFICE.test(label(m[1])) || WORKER.test(label(m[1])) || MORE_HEADS.has(label(m[1])))))) return null;
    const list = pieces(m[3].replace(/^[(（](.*)[)）]$/, '$1')), n = list.filter((v) => person(v)).length;
    if ((!n && !(second && /[:：]/.test(m[2]) && list.every((v) => could(v) && !notPupil(v)))) || (!marked(m[3]) && list.length > 1 && !(n * 10 >= list.length * 6 && list.every(could)))) return null;
    if (/[:：=–—-]/.test(m[2])) every++;
    if (person(m[1], false)) called++;      // '도서', '방송' 처럼 이름 같은 당번이 섞여도 된다
    most = Math.max(most, list.length); pupils += n; rows.push(...list.map((v) => [m[1], v]));
  }
  // 쌍점이 없으면 줄마다 둘 이상이어야 한다('1모둠 무지개' 는 모둠 이름이다)
  if (lines.length < 2 || called * 2 > lines.length || pupils * 10 < rows.length * 6 || (every < lines.length && (most < 2 || lines.length * 2 > rows.length))) return null;
  return { made: true, top: [groupHead(rows.map((row) => row[0])), '이름'], rows };
}
/** '1모둠' 이나 '3학년 2반' 이 한 줄이고 그 아래에 이름이 이어지는 글 → [모둠, (번호), 이름] */
function sections(given) {
  // '■ 1모둠', '[1모둠]', '1모둠(3명)', '바둑부' 도 모둠 줄이다
  const lines = given.map((line) => line.replace(DOT, '').replace(/^[[［<〈](.+)[\]］>〉]$/, '$1').replace(/\s*[(（]\d+\s*명[)）]$/, '')), UNIT = /^[\uac00-\ud7a3]{2,8}(?:부|초|초등학교|중학교|고등학교|유치원)$/;
  let marks = lines.flatMap((line, i) => (groupish(line) ? [i] : []));
  // '이은조' 는 모둠이 아니라 사람일 수 있다: '1모둠' 이나 '3학년 2반' 이 함께 있으면 사람으로 본다
  const leader = (i) => /^\D+조$/.test(lines[i]) && looksName(lines[i], true);
  if (marks.some((i) => !/^\D+조$/.test(lines[i]))) marks = marks.filter((i) => !leader(i));
  if (!marks.length) marks = lines.flatMap((line, i) => (UNIT.test(line) || (second && (/^\d{1,2}월$/.test(line) || (/^[\uac00-\ud7a3 ]{1,10}상$/.test(line) && !person(line)))) ? [i] : []));
  if (marks.length < 2 || marks[0] || marks.some((at, k) => (marks[k + 1] ?? lines.length) === at + 1) || !peopled(lines.filter((_, i) => !marks.includes(i)), marks.every((i) => /\d/.test(lines[i])))) return null;
  const rows = marks.flatMap((at, k) => {
    const part = lines.slice(at + 1, marks[k + 1] ?? lines.length), got = records(part) || lists(part), rest = part.map((line) => ['', line]);
    return (got ? got.rows.map((row) => (got.name ? [row[0], row[got.name]] : ['', row[0]])) : rest).map((row) => [lines[at], ...row]);
  }), top = [groupHead(marks.map((i) => lines[i])), '번호', '이름'];
  return rows.some((row) => row[1]) ? { made: true, top, rows } : { made: true, top: [top[0], top[2]], rows: rows.map((row) => [row[0], row[2]]) };
}
/** 한글 문서의 표를 칸마다 한 줄로 붙인 것. 1, 2, 3 이 놓인 자리나 맨 위의 칸 이름으로 줄을 다시 모은다. blanks: 빈 줄도 남긴 줄들 */
function piled(blanks) {
  const NUM = /^\d{1,5}번?$/;
  for (const lines of [blanks, blanks.filter(Boolean)]) {
    // 칸 이름이 이어진 곳이 있으면 그 수만큼씩, 없으면 1, 2, 3 사이의 간격만큼씩 끊는다. 전학 간 번호가 비어 있어도 된다.
    const from = lines.slice(0, 8).findIndex((v, i) => isHead(v) && isHead(lines[i + 1] || ''));
    let H = 0;
    if (from >= 0) while (isHead(lines[from + H] || '')) H++;
    const first = lines.findIndex((v) => NUM.test(v)), sizes = [], starts = first < 0 ? [] : [first];
    if (H > 1 && first > from + H) sizes.push([from, first - from, true]);      // 모르는 칸 이름('하교 방법')이 뒤에 붙은 것
    if (H > 1) sizes.push([from, H, true]);
    for (let at; starts.length && (at = lines.findIndex((v, i) => i > starts.at(-1) && v === String(parseInt(lines[starts.at(-1)], 10) + 1) + (/번$/.test(lines[first]) ? '번' : ''))) > 0 && at - starts.at(-1) <= ROSTER_LIMITS.cols;) starts.push(at);
    const gaps = starts.slice(1).map((v, i) => v - starts[i]);
    for (const C of [...new Set(gaps)].sort((a, b) => gaps.filter((v) => v === b).length - gaps.filter((v) => v === a).length || b - a)) if (C > 1) sizes.push([first, C, first >= C && lines.slice(first - C, first).some(isHead)]);
    for (const [start, C, top] of sizes) {
      const begin = start === first && top ? start - C : start, rows = [];
      if (C > ROSTER_LIMITS.cols) continue;
      // 끝의 빈칸은 빈 줄까지 지워져 오기도 한다: 번호가 먼저 나오면 거기서 새 줄을 시작한다
      const body = lines.slice(begin + (top ? C : 0)), counted = NUM.test(body[0] || ''), order = counted && (!top || COUNT_HEAD.test(label(lines[begin])));
      for (let i = 0; i < body.length;) { let n = C; if (order) for (let k = 2; k < C; k++) if (NUM.test(body[i + k] || '') && could(body[i + k + 1] || '') && Number(parseInt(body[i + k], 10)) === parseInt(body[i], 10) + 1) { n = k; break; } rows.push(Array.from({ length: C }, (_, c) => (c < n ? body[i + c] || '' : ''))); i += n; }
      while (rows.length && !rows.at(-1).some(Boolean)) rows.pop();
      if (second && counted && rows.length > 2 && !NUM.test(rows.at(-1)[0]) && rows.at(-1).filter(Boolean).length === 1) rows.pop();      // 표 아래의 맺음말
      const named = (c) => { const list = rows.map((row) => row[c]).filter(Boolean); return people(list, 0.6) || (list.length > 0 && peopled(list)); };
      if (rows.length > (counted ? 1 : 0) && (!counted || mostly(rows, (row) => NUM.test(row[0]), 0.9)) && (top && H > 1 ? lines.slice(begin, begin + C).some((v, c) => nameHead(v) && named(c)) : rows[0].some((_, c) => named(c)))) return { table: [...(top ? [lines.slice(begin, begin + C)] : []), ...rows] };
    }
  }
  return null;
}
/** 번호나 반을 앞에 적은 이름: '1. 김나래', '3학년 2반 1번 김나래 여', '1 김나래 13 박지우', '김나래 3-2' → [번호, 이름, …]. 이름이 아니면 null. */
function records(lines) {
  const split = (line) => line.replace(/[①-⑳]/g, (v) => ` ${v.charCodeAt(0) - 0x245f}. `).replace(second ? /(?:[,，、]|(?<!\d)\/)(?=\s*[(（[]?\d)/g : /[,，/、](?=\s*[(（[]?\d)/g, ' ').replace(/[,，]\s*$/, '').split(/\s+/).filter(Boolean).filter((v) => !/^[-–—:：|]$/.test(v)).flatMap((v) => {
    const deep = /^(\d{1,2}(?:-|학년)\d{1,2}반?)-?(\d{1,3})번?$/.exec(v);      // '3-2-1', '3학년2반1번'
    if (deep && /-.*-|학년.*반.*번/.test(v)) return [deep[1], `${deep[2]}.`];
    const m = /^([(（[]?\d{1,5}(?:[.)）\]:：]|번[.):：]?))(?=\D)(.+)$/.exec(v) || (/^\d{1,5}[\uac00-\ud7a3]/.test(v) && !roomKey(v) ? /^(\d{1,5})(.+)$/.exec(v) : null);
    return m && !roomKey(v) && (/\D/.test(m[1]) || looksName(m[2])) ? [m[1], m[2]] : [v];
  });
  let all = lines.map(split), top = null;
  const at = all.slice(0, 4).findIndex((row) => row.length > 1 && row.every(isHead) && row.some((v) => nameHead(v)));
  if (at >= 0 && /[,，]/.test(lines[at])) return null;      // '번호, 이름, 성별' 은 쉼표로 나눈 표다(commaTable)
  if (at >= 0) { top = all[at]; all = all.slice(at + 1); }
  if (!all.length) return null;
  // 칸 이름이 있고 줄마다 낱말 수가 같으면 그대로 표다
  if (top && mostly(all, (row) => row.length === top.length, 1)) return { table: [top, ...all.map((row) => row.map(number))] };
  const found = all.map((row) => { const list = []; for (const v of row) { const k = key(v) || roomKey(v); if (!list.length || (k && list.at(-1).text.length)) list.push({ keys: [], text: [] }); list.at(-1)[k ? 'keys' : 'text'].push(v); } return list; });
  // '김나래 1', '김나래 3-2' 처럼 번호가 뒤에 있는 줄
  if (found.every((list) => list.length === 2 && !list[0].keys.length && !list[1].text.length) && found.length > 1 && people(found.map((list) => list[0].text.join(' ')), 0.7)) return { rows: found.map((list) => [list[0].text.join(' '), list[1].keys.map(number).join(' ')]), name: 0 };
  if (found.length > 1 && found.every((list) => list.length === 1 && !list[0].keys.length && list[0].text.length > 1 && PHONE.test(list[0].text.at(-1))) && people(found.map((list) => list[0].text.slice(0, -1).join(' ')), 0.7)) return { rows: found.map((list) => [list[0].text.slice(0, -1).join(' '), list[0].text.at(-1)]), name: 0 };
  let blank = 0;
  const wide = Math.max(...found.map((list) => list.filter((rec) => rec.keys.length).length)), counted = found.map((list) => list.filter((rec) => rec.keys.length)), begun = counted.findIndex((got) => got.length);
  // 번호를 빠뜨린 줄도 이름이면 번호 없이 남긴다('3. 문가온' 아래의 '라온유')
  const rows = counted.map((got, i) => { if (got.length) return got; const alone = found[i][0], name = alone?.text.join(' '); if (alone && begun >= 0 && i > begun && could(name) && (person(name) || alone.text.length === 1)) return [alone]; blank++; return got; });
  const plainly = found.some((list) => list.some((rec) => rec.keys.some((v) => /\D/.test(v)))) || rows.flat().every((rec) => !/^\d{3,4}$/.test(rec.keys[0] || ''));      // '1592 임진왜란'
  if (blank * 5 > lines.length + 5 || blank === lines.length || counted.filter((got) => got.length).length * 2 < lines.length - blank) return null;
  // '김 서윤, 남 예은' 처럼 성을 띄어 적은 명단의 '남' 은 성이다
  const spaced = rows.flat().some((rec) => rec.text.length === 2 && isFamily(rec.text[0]) && !GENDER.test(rec.text[0]) && /^[\uac00-\ud7a3]{1,2}$/.test(rec.text[1]));
  const read = ({ keys, text }) => {
    let words = text.map((v) => v.replace(FILE, '')), sex = '', rest = '';
    if (words.length === 2 && /^[A-Z]$/.test(words[1])) words = [words.join(' ')];      // 같은 이름을 가른 'A', 'B'
    if (words.length > 1 && PHONE.test(words.at(-1))) rest = words.pop();
    if (words.length > 1 && GENDER.test(words.at(-1))) sex = words.pop(); else if (words.length > 1 && GENDER.test(words[0]) && !(words.length === 3 && words.every((v) => v.length === 1)) && !(spaced && words.length === 2 && isFamily(words[0]))) sex = words.shift();
    let name = words.join(' '), sure = words.length === 1;
    if (words.length > 1 && !words.every((v) => v.length === 1)) {
      const n = isFamily(words[0]) && /^[\uac00-\ud7a3]{1,2}$/.test(words[1]) ? 2 : looksName(words[0]) ? 1 : 0;
      if (n) { name = words.slice(0, n).join(' '); rest = [words.slice(n).join(' '), rest].filter(Boolean).join(' '); sure = n === 2; }
    }
    const rooms = keys.filter(roomKey), nums = keys.filter((v) => !roomKey(v)).map(number);
    return { room: rooms.join(' '), num: nums.join(' '), name, sex, rest, sure };
  };
  // 옆으로 여러 벌이면, 번호가 옆으로 이어지면 줄부터, 아니면 벌마다 아래로 읽는다
  const first = rows.find((list) => list.length > 1)?.map(read), across = !first || Number(first[1].num) === Number(first[0].num) + 1;
  const list = (across ? rows.flat() : Array.from({ length: wide }, (_, k) => rows.map((row) => row[k]).filter(Boolean)).flat()).map(read), named = list.filter((rec) => rec.name);
  if (!mostly(named, (rec) => person(rec.name, (rec.sure && plainly) || !!rec.sex || !!top), 0.6) || (named.length > 1 && new Set(named.map((rec) => rec.name)).size === 1)) return null;      // '1문단, 2문단'
  const columns = ['room', 'num', 'name', 'sex', 'rest'].filter((k) => list.some((rec) => rec[k]));
  return { rows: list.map((rec) => columns.map((k) => rec[k])), name: columns.indexOf('name'), ...(top ? { top: columns.map((k) => top.find((v) => ({ room: /반|학급/, num: COUNT_HEAD, name: NAME_HEAD, sex: /성별/, rest: /비고|연락처|전화/ })[k].test(label(v))) || ({ room: '학년 반', num: '번호', name: '이름', sex: '성별', rest: '비고' })[k]) } : {}) };
}
/** 같은 모양으로 적은 줄들(read 가 값을 돌려주는 줄)만. 위아래의 제목과 맺음말은 몇 줄까지 뺀다. 그 모양이 아니면 null. */
function core(lines, read) {
  const got = lines.map(read), from = got.findIndex(Boolean), to = got.findLastIndex(Boolean) + 1;
  return from >= 0 && from < 4 && lines.length - to < 4 && got.slice(from, to).every(Boolean) && ![...lines.slice(0, from), ...lines.slice(to)].some((v) => person(v)) ? got.slice(from, to) : null;
}
/** 번호를 뒤에 붙여 옆으로 적은 이름: '김나래 1, 강하늘 2, 문가온 3' → [이름, 번호] */
function trailing(lines) {
  const mark = (v) => key(v) || roomKey(v), rows = core(lines, (line) => { const v = line.split(/[\s,，、/]+/).filter(Boolean); return v.length > 1 && v.length % 2 === 0 && v.every((w, i) => (i % 2 ? mark(w) : !mark(w))) ? v : null; });
  const list = rows?.flatMap((v) => v.flatMap((w, i) => (i % 2 ? [] : [[w, number(v[i + 1])]]))) || [];
  return list.length > 2 && people(list.map((v) => v[0]), 0.6) && list.every((v) => could(v[0])) ? { rows: list, name: 0 } : null;
}
/** 생일처럼 날짜와 이름을 적은 줄: '3월 5일 김나래', '김나래 3/5' → [날짜, 이름] */
function dated(lines) {
  const DATE = String.raw`(\d{1,2}\s?월\s?\d{1,2}\s?일(?:생)?|\d{1,2}\/\d{1,2}|(?:19|20)?\d{2}[-./]\s?\d{1,2}[-./]\s?\d{1,2}\.?)`, SEX = String.raw`(?:\s*[(（][^)）]*[)）])?`;
  for (const [test, name] of [[new RegExp(`^${DATE}${SEX}\\s*[-–—:：,]?\\s*([^\\d]+)$`), 1], [new RegExp(`^([^\\d]+?)\\s*[-–—:：,]?\\s*[(（]?${DATE}[)）]?$`), 0]]) {
    const rows = core(lines, (line) => test.exec(line)?.slice(1)), day = rows?.every((row) => /월|\d\D+\d+\D+\d/.test(row[1 - name])) ? '생일' : '날짜';      // '7/10' 은 점수일 수도 있다
    if (rows?.length > 1 && people(rows.map((row) => row[name]), 0.6) && rows.every((row) => could(row[name]))) return { made: true, top: name ? [day, '이름'] : ['이름', day], rows };
  }
  return null;
}
/** 번호 없이 '김나래 - 으뜸상', '김나래 여', '별님반 김나래' 처럼 이름과 한 가지를 적은 줄 → 두 칸 */
function paired(lines) {
  if (lines.length < 2) return null;
  // '김나래: 칠판', '김나래 = 으뜸상' 이나 그 반대
  const two = lines.map((line) => /^([^:：=]{1,20}?)\s*(?:[:：=]|\s[-–—]\s)\s*(.+)$/.exec(line)?.slice(1)), ours = (k) => people(two.map((v) => v[k]), 0.6, false) && two.every((v) => could(v[k])), other = (k) => two.every((v) => !person(v[k], false));
  if (two.every(Boolean)) for (const k of [0, 1]) if (ours(k) && other(1 - k)) return { rows: two, name: k };
  // '김나래 남 걷기', '강하늘 여 버스' 처럼 이름 뒤에 한두 가지를 빈칸으로 적은 것
  const rest = lines.map((line) => line.split(/\s+/));
  if (lines.length > 2 && !lines.some(marked) && !rest.every((v) => /^[군양]$/.test(v[1])) && rest.every((v) => v.length > 1 && v.length < 5 && v.length === rest[0].length && v[0].length > 2 && !v.slice(1).some((w) => person(w, false))) && people(rest.map((v) => v[0]), 0.8, false) && rest.every((v) => could(v[0])) && new Set(rest.map((v) => v[0])).size > lines.length / 2 && rest[0].some((_, c) => c && new Set(rest.map((v) => v[c])).size < lines.length)) return { rows: rest, name: 0 };
  const cut = lines.map((line) => /^(.{2,8}?)\s+[-–—:：]\s+(.+)$/.exec(line)?.slice(1) || (line.split(/\s+/).length === 2 ? line.split(/\s+/) : [line, ''])), a = cut.map((v) => v[0]), b = cut.map((v) => v[1]), sure = (list) => people(list, 0.8, false) && mostly(list, (v) => bare(v).length > 2);
  if (lines.length < 2 || !b.every(Boolean)) return null;
  if (sure(a) && (lines.every((line) => /\s[-–—:：]\s/.test(line)) || b.every((v) => GENDER.test(v) || /[\uac00-\ud7a3]상$/.test(v)))) return { rows: cut, name: 0 };
  return sure(b) && a.every((v) => groupish(v) || (second && /[\uac00-\ud7a3]상$/.test(v))) ? { rows: cut, name: 1 } : null;
}
/** 번호를 앞에 적은 글('1. 친구를 도와요'). 점이나 괄호나 '번' 이 있을 때만: '3 + 4', '1 cm', '1392 조선 건국' 은 나누지 않는다. */
function numbered(lines) {
  const list = lines.length > 1 ? lines : lines[0].split(/[,，/]|\s+(?=[(（]?\d{1,3}\s*(?:[.)）]|번))/).map((v) => v.trim()).filter(Boolean), PLAIN = /^[(（[]?(\d{1,3})\s*(?:번\s*[.):：]?|[.)）\]．])\s*(?=[^\d\s.:)-])(.+)$/, NEXT = /^[(（[]?(\d{1,3})(?:번|[.)）\]．])\s+(.+)$/;
  const next = list.map((v) => NEXT.exec(v)), steady = list.length > 1 && next.every((m, i) => m && (!i || Number(m[1]) === Number(next[i - 1]?.[1]) + 1)), cut = list.map((v, i) => (steady ? next[i] : PLAIN.exec(v)));
  return mostly(cut, Boolean) ? { rows: cut.map((m, i) => (m ? [m[1], m[2]] : ['', list[i]])), name: 1 } : null;
}
/** 옆으로 죽 적은 이름이나 낱말 → 하나씩. 두 칸짜리 표('학생, 보호자')와 이름이 아닌 칸이 있는 표('이름, 상, 보호자')는 줄이 한 명이다. */
function lists(lines, chat = false) {
  const grid = lines.map((line) => pieces(marked(line) ? line.replace(/\.$/, '') : line).filter((v) => lines.length < 2 || !SEAT_WORD.test(v))), all = grid.flat(), wide = Math.max(...grid.map((row) => row.length)), comma = mostly(lines, marked, 1) || (lines.length > 1 && mostly(lines, marked, 0.5));
  if (all.length < 2 || all.some((v) => v.length > 30)) return null;
  const column = (c) => grid.map((row) => row[c]).filter(Boolean), pupils = all.filter((v) => person(v)).length;
  if (comma) {
    if (pupils * 2 > all.length && !all.some((v) => isHead(v)) && (lines.length === 1 || ((wide > 2 || chat) && Array.from({ length: wide }, (_, c) => column(c)).every((list) => people(list, 0.5) || (people(all, 0.6) && list.every((v) => could(v) && flat(v).length > 2 && (person(v) || !ORDINARY_END.test(flat(v))))))))) return { rows: all.map((v) => [v]), name: 0 };
    // '사과, 바나나, 포도' 는 이름이 아니어도 하나씩이다. 문장은 그대로 둔다.
    const word = (v) => v.length <= 20 && v.split(/\s+/).length < 4 && /^[\uac00-\ud7a3A-Za-z][\uac00-\ud7a3A-Za-z '’-]*$/.test(v);
    return (lines.length === 1 || pupils * 5 <= all.length) && grid.every((row) => row.length > 2) && lines.every((line) => /[,，、]/.test(line)) && all.every(word) && !grid.some((row) => /\s\S*(?:요|다)$/.test(row.at(-1))) ? { rows: all.map((v) => [v]), name: 0 } : null;
  }
  // 빈칸으로만 나뉘었으면 모두 이름이고 그 절반 넘게 틀림없어야 한다('강아지 고양이' 는 아니다)
  const strict = all.filter((v) => person(v, false)).length;
  // 거의 줄마다 한 명이면 낱말이 여럿인 줄은 외국 이름이다('Nguyen Thi Lan')
  if (second && lines.length > 2 && grid.filter((row) => row.length === 1).length * 2 > lines.length && pupils * 10 >= all.length * 6 && all.every(could)) return { rows: grid.flatMap((row, i) => (row.every((v) => person(v, false)) || row.filter((v) => person(v) && flat(v).length > 2).length > 1 ? row : [lines[i]])).map((v) => [v]), name: 0 };
  return pupils * 10 >= all.length * 6 && all.every(could) && strict * 2 > all.length && (lines.length === 1 || wide > 2 || strict === all.length) ? { rows: all.map((v) => [v]), name: 0 } : null;
}
/** 문장 속에 죽 적은 이름('대회에 나가는 학생은 김나래, 강하늘, 문가온입니다') */
function said(lines) {
  const list = lines.length === 1 && marked(lines[0]) && pieces(lines[0]).some((v) => !could(v) && v.includes(' ')) ? namesIn(lines, false) : [];
  return list.length > 2 && list.length * 2 > pieces(lines[0]).length ? { rows: list.map((v) => [v]), name: 0 } : null;
}
/** 쉼표로 칸을 나눈 표. 칸 이름이나 번호나 이름이 든 세로줄이 있을 때만. 그 밖의 쉼표는 문장의 쉼표다. */
function commaTable(lines) {
  if (!mostly(lines, (line) => /[,，]/.test(line))) return null;
  const rows = splitRows(lines.join('\n').replace(/，/g, ','), ',').map((row) => row.map(tidy)), wide = Math.max(...rows.map((row) => row.length));
  const column = (c) => rows.map((row) => row[c] || ''), cols = Array.from({ length: wide }, (_, c) => c);
  if (rows.length === 1 && wide < 3) return null;      // '고마워, 친구야'
  return headRow(rows[0], rows.slice(1)) || cols.some((c) => people(column(c), 0.6, false) || mostly(column(c), (v) => GENDER.test(v), 1)) || (wide > 1 && rows.length > 1 && mostly(column(0), (v) => /^\d{1,3}$/.test(v), 1)) ? { table: rows } : null;
}
function readText(raw) {
  const KAKAO = /^(?:\[[^\]]{1,20}\]\s*\[(?:오전|오후)\s*\d{1,2}:\d{2}\]\s*|\d{4}년 \d{1,2}월 \d{1,2}일 (?:오전|오후) \d{1,2}:\d{2}, [^:]{1,20} : )/, MARK = /^(?:\p{Extended_Pictographic}[\ufe0f\u200d]*)+\s*(?=\S)/u;
  const chat = raw.some((line) => KAKAO.test(line.trim()));      // 대화방에서 복사한 글의 쉼표는 칸이 아니라 이름 사이의 쉼표다
  let blanks = raw.map((line) => line.trim().replace(KAKAO, '')), lines = blanks.filter(Boolean);
  if (mostly(lines, (line) => DOT.test(line))) { blanks = blanks.map((line) => line.replace(DOT, '')); lines = blanks.filter(Boolean); }
  if (mostly(lines, (line) => MARK.test(line)) && people(lines.map((line) => line.replace(MARK, '')))) { blanks = blanks.map((line) => line.replace(MARK, '')); lines = blanks.filter(Boolean); }
  // 대화방에서는 인사말 사이에 이름을 적은 줄만 고른다
  if (chat) { const list = lines.filter((line) => { const got = pieces(line); return got.every(could) && people(got, 0.6); }); if (list.length && list.length < lines.length && list.flatMap(pieces).length > 1) { blanks = list; lines = list; } }
  // '1모둠(김나래, 강하늘)' 한 줄
  if (lines.length === 1) { const m = /^([^(（]{1,14})[(（](.+)[)）]$/.exec(lines[0]); if (m && groupish(m[1]) && marked(m[2])) { lines = [`${m[1]}: ${m[2]}`]; blanks = lines; } }
  // '명단: 김나래, 강하늘' 의 앞말
  if (lines.length) { const m = /^([^:：]{1,20})\s*[:：]\s*(?=\S)/.exec(lines[0]); if (m && (lines.length === 1 || TITLE.test(flat(m[1])) || nameHead(m[1])) && peopled([...lines.map((line) => (line.startsWith(m[0]) ? line.slice(m[0].length) : line)), ''])) { const cut = (line) => (line.startsWith(m[0]) ? line.slice(m[0].length) : line); blanks = blanks.map(cut); lines = lines.map(cut); } }
  const shift = () => { lines = lines.slice(1); blanks = blanks.slice(blanks.findIndex(Boolean) + 1); };
  for (let n = 0; n < 3 && lines.length > 1 && !lines[0].includes(',') && TITLE.test(flat(lines[0])) && !person(lines[0]); n++) shift();
  // 이름만 죽 적은 글의 위아래에 붙은 제목('독서 골든벨 참가 학생'), 기준일, '교탁', '끝.' 은 학생이 아니다
  const sole = (list) => list.length > 1 && list.every((v) => could(v) && !isHead(v)) && people(list, 0.6) && list.filter((v) => person(v, false)).length * 2 > list.length, odd = (v) => !could(v) && !isHead(v) && !groupish(v) && (/[^\uac00-\ud7a3]/.test(v) || SEAT_WORD.test(v) || /^(?:끝|이상)/.test(v)) && !(key(v.split(/\s/)[0]) && could(v.split(/\s/).slice(1).join(' ')));
  const a = lines.findIndex((v) => !odd(v)), z = lines.findLastIndex((v) => !odd(v)) + 1;
  if (a >= 0 && a < 4 && lines.length - z < 3 && (a || z < lines.length) && sole(lines.slice(a, z))) { lines = lines.slice(a, z); blanks = lines; }
  // 끝의 '이상 24명입니다' 와 '합계 24명'
  const tail = lines.length ? lines.at(-1).slice(-40) : '', head = lines.length ? lines.at(-1).slice(0, -40) : '';
  if (COUNTED.test(tail) && peopled(lines)) { const rest = (head + tail.replace(COUNTED, '')).trim(); lines = [...lines.slice(0, -1), ...(rest ? [rest] : [])]; blanks = blanks.slice(0, blanks.findLastIndex(Boolean)).concat(rest || []); }
  if (lines.length > 2 && /^(?:끝|이상)(?:입니다)?[.!]*$/.test(lines.at(-1)) && peopled(lines.slice(0, -1))) { lines = lines.slice(0, -1); blanks = blanks.slice(0, blanks.findLastIndex(Boolean)); }
  if (!lines.length) return null;
  // 모둠 줄 사이에 이름이 없는 줄('3모둠: 없음', '---')이 끼었으면 그 줄을 빼고 읽는다. 뺀 글은 빼고 읽은 글로 보인다.
  if (second) { const part = lines.filter((line) => { const at = /^[^:：]{1,14}[:：]\s*/.exec(line)?.[0].length || 0, v = pieces(line.slice(at)); return v.length > 0 && (v.filter((w) => person(w)).length * 2 >= v.length || (at > 0 && v.every((w) => could(w) && !notPupil(w)))); }), got = part.length < lines.length && part.length * 2 > lines.length && teamLines(part); if (got) return got; }
  // 모둠마다 적은 글의 위아래에 붙은 제목이나 맺음말은 적게 떼어 내는 것부터 해 본다. 떼어 낸 글은 빼고 읽은 글로 보인다.
  for (let n = 0; n < 5 && lines.length - n > 1; n++) for (let a = Math.min(n, 2); a >= 0 && n - a < 3; a--) { const part = lines.slice(a, lines.length - n + a), got = sections(part) || teamLines(part); if (got) return got; }
  if (lines.length > 1 && (ROOM.test(lines[0]) || /^\d{1,2}반$/.test(flat(lines[0]))) && peopled(lines.slice(1))) shift();
  // '참가자' 아래에 이름을 옆으로 적은 것
  if (lines.length > 1 && (nameHead(lines[0]) || (second && WORKER.test(label(lines[0]))))) { const got = lists(lines.slice(1)); if (got) return { ...got, top: [lines[0]] }; }
  // 이름을 옆으로 죽 적은 줄의 위아래에 붙은 제목과 인사말('독서 골든벨 참가자', '확인 부탁드립니다.')
  const rowy = (line) => { const v = pieces(line.replace(/\.$/, '')); return (v.length > 2 || (v.length > 1 && marked(line) && v.every((w) => person(w, false)))) && people(v, 0.6) && v.every(could); }, from = lines.findIndex(rowy), to = lines.findLastIndex(rowy) + 1;
  const around = (line) => { const v = pieces(line); if (v.length > 2 && marked(line) && v.every(could)) return false;      // 같은 모양으로 죽 적은 줄('바르게, 슬기롭게, 아름답게')은 제목이 아니다
    return !person(line) && !groupish(line) && !v.every(isHead) && v.filter((w) => person(w, false)).length * 2 <= v.length; };
  if (second && from >= 0 && from < 4 && lines.length - to < 5 && (from || to < lines.length) && lines.slice(from, to).every((v) => rowy(v) || person(v)) && [...lines.slice(0, from), ...lines.slice(to)].every(around)) { const got = records(lines.slice(from, to)) || lists(lines.slice(from, to)); if (got) return got; }
  // 쉼표로 나눈 표의 위아래에 붙은 제목과 맺음말
  if (second) {
    const at = lines.slice(0, 4).findIndex((line) => /[,，]/.test(line) && line.split(/[,，]/).every(isHead) && line.split(/[,，]/).some((v) => nameHead(v))), width = at < 0 ? 0 : lines[at].split(/[,，]/).length, end = lines.findLastIndex((line) => line.split(/[,，]/).length === width) + 1;
    if (at >= 0 && width > 1 && lines.length - end < 4 && (at || end < lines.length) && ![...lines.slice(0, at), ...lines.slice(end)].some((v) => person(v))) { const got = commaTable(lines.slice(at, end)); if (got) return got; }
  }
  return (second && (dated(lines) || trailing(lines))) || piled(blanks) || records(lines) || paired(lines) || numbered(lines) || said(lines) || lists(lines, chat) || commaTable(lines) || { table: lines.map((line) => [line]) };
}

// ---------- 표 읽기 ----------
const fill = (row, C) => Array.from({ length: C }, (_, c) => row[c] || '');
const NOTE = /[(（][^()（）]*[)）]$/, TOTAL_ROW = /^(?:합계|소계|총계|계|총원|재적|인원|인원수|학생수|담임|담임교사|담임선생님|지도교사|비고)$/;
// 번호만 다른 칸 이름('당번1, 당번2', '1, 2, 3')
const stem = (list) => { const m = list.map((v) => /^(\D*)(\d{1,2})$/.exec(flat(v))); return list.length > 1 && m.every((v, i) => v && v[1] === m[0][1] && (!i || Number(v[2]) === Number(m[i - 1][2]) + 1)); };
/** 반이나 모둠이 세로줄인 표: '번호, 1반, 2반, 3반' → [반, (번호), 이름] */
function spread(rows, at) {
  // '1반(24명)', '1반(김교사)' 의 덧붙인 말과 맨 아래의 합계, 둘째 줄의 담임은 뺀다
  const row = rows[at].map((v) => v.replace(NOTE, '').trim()), body = rows.slice(at + 1).filter((r) => !TOTAL_ROW.test(flat(r.find(Boolean))) && !r.filter(Boolean).every((v) => TOTAL[0].test(flat(v)) && /[^\d]/.test(v)));
  const column = (c) => body.map((r) => r[c]).filter(Boolean), skip = mostly(column(0), (v) => /^\d{1,3}$/.test(v), 1) && !groupish(row[0]) ? 1 : 0;
  // 반 옆의 비고처럼 이름이 아닌 칸은 읽지 않는다
  const UNIT = /(?:부|초|반|팀|모둠|실|단)$/, side = (v) => v && isHead(v) && !nameHead(v) && !groupish(v), heads = row.slice(skip).map((v) => (side(v) ? null : v)), names = heads.filter(Boolean);
  const grouped = names.every(groupish) || stem(names) && !skip && !/^\d/.test(names[0]) || (names.every((v) => UNIT.test(v) && !person(v, false)) && new Set(names.map((v) => v.at(-1))).size === 1);
  if (body.length < 1 || names.length < 2 || !heads[0] || !grouped || row.slice(skip).some((v) => COUNT_HEAD.test(label(v)))) return null;      // 벌마다 번호가 있으면 여러 벌이다(blocks)
  const at2 = heads.map((v, c) => (v || v === null ? c : heads.slice(0, c).findLastIndex((w) => w || w === null)));      // 합친 칸은 앞의 것을 잇는다
  const used = heads.map((_, c) => c).filter((c) => heads[at2[c]] !== null && column(c + skip).length);
  if (!used.length || !people(used.flatMap((c) => column(c + skip)), 0.6) || !used.every((c) => people(column(c + skip), 0.3) && mostly(column(c + skip), could, 0.8))) return null;
  const out = []; heads.forEach((v, c) => { if (v) for (const r of body) for (let k = c; k < heads.length && at2[k] === c; k++) if (r[k + skip]) out.push([v, ...(skip ? [r[0]] : []), r[k + skip]]); });
  return { top: [groupHead(names), ...(skip ? [COUNT_HEAD.test(label(row[0])) ? row[0] : '번호'] : []), '이름'], rows: out };
}
/** 모둠마다 한 줄인 표: '1모둠, 김나래, 강하늘' 이나 '모둠, 이끎이, 기록이' → [모둠, (맡은 일), 이름] */
function across(top, rows, headed) {
  if (!top && headed !== false && rows.length > 1 && TEAM_HEAD.test(label(rows[0][0]))) [top, ...rows] = rows;
  const C = (top || rows[0] || []).length, column = (c) => rows.map((row) => row[c]).filter(Boolean), heads = top?.map(label), DAY = /^[월화수목금토일](?:요일)?$/;
  if (C < 3 || !rows.length || rows.some((row) => !row[0]) || new Set(column(0)).size < rows.length) return null;
  const rest = Array.from({ length: C - 1 }, (_, i) => i + 1), filled = rest.filter((c) => column(c).length && !(heads && NOT_PUPIL.test(heads[c]))), full = filled.filter((c) => people(column(c), 0.6) && mostly(column(c), could, 0.8)), alike = heads && full.length === filled.length && (stem(full.map((c) => heads[c])) || (full.length > 1 && new Set(full.map((c) => heads[c])).size === 1 && nameHead(top[full[0]])));
  // 첫 칸이 모둠이거나, 이름 칸이 셋 넘게 나란하고 첫 칸은 이름이 아닌 것('무지개, 김나래, 강하늘, 문가온')
  const led = mostly(rows.filter((row) => row.slice(1).some(Boolean)).map((row) => row[0]), (v) => { const w = /^[^:：]{1,14}?(?:[:：]|\s)\s*(.+)$/.exec(v)?.[1]; return !!w && person(w, false) && !person(v); }, 0.5), given = (v) => /^[\uac00-\ud7a3]{2}$/.test(v) && could(v);
  // 칸마다 두 글자뿐이면 성 없이 이름만 적은 자리표일 수 있다: 첫 칸의 학생이 모둠 이름이 되어 빠지지 않게 한다
  const short = !top && !column(0).every(groupish) && rows.length > 1 && mostly(rows.flat().filter(Boolean), given, 0.9) && mostly(column(0), given, 0.8);
  const many = !led && !short && full.length > 2 && full.length === filled.filter((c) => !column(c).every((v) => TOTAL.some((t) => t.test(flat(v))))).length && !mostly(column(0), (v) => person(v, rows.length === 1), 0.4) && (!top || alike) && (full.length === filled.length || !column(0).every((v) => /^\d+$/.test(v)));
  if (full.length < 2 || !(column(0).every((v) => groupish(v) || DAY.test(v)) || TEAM_HEAD.test(heads?.[0] || '') || alike || many)) return null;
  if (heads && !alike && (filled.length > full.length || rest.slice(1).some((c) => nameHead(top[c])) || (nameHead(top[1]) && rest.slice(1).some((c) => heads[c])))) return null;
  const roles = heads && !alike && !nameHead(top[1]) && rest.some((c) => top[c]);
  return { made: !top, top: [top?.[0] || (many && !column(0).every(groupish) ? '모둠' : groupHead(column(0))), ...(roles ? ['맡은 일'] : []), '이름'], rows: rows.flatMap((row) => full.filter((c) => row[c]).map((c) => [row[0], ...(roles ? [top[c]] : []), row[c]])) };
}
/** 번호와 이름을 옆으로 두세 벌 늘어놓은 명렬표 → 아래로 이어 붙인다. over: 칸 이름 바로 윗줄('3학년 1반, , 3학년 2반'이나 '학생, , 보호자') */
function blocks(top, rows, over) {
  const C = (top || rows[0] || []).length, cut = (starts) => starts.map((s, k) => Array.from({ length: (starts[k + 1] ?? C) - s }, (_, i) => s + i)), column = (c) => rows.map((row) => row[c]);
  let groups = null;
  if (top) {
    // '번호, 남학생, 번호, 여학생' 의 남학생은 이름 칸이면서 묶음이다
    const plain = top.map(label), sexed = plain.filter((v) => GENDER.test(v)).length > 1, names = plain.map((v) => (sexed && GENDER.test(v) ? '이름' : v)), from = (k) => names.flatMap((v, c) => (v && v === names[k] ? [c] : []));
    let starts = from(0), list = cut(starts);
    // 번호 칸 하나를 여러 벌이 함께 쓰는 것('번호, 이름, 성별, 이름, 성별')
    if (starts.length === 1 && COUNT_HEAD.test(names[0]) && from(1).length > 1 && from(1)[0] === 1) { starts = from(1); list = cut(starts).map((g) => [0, ...g]); }
    // 맨 끝에 하나만 있는 비고는 어느 벌의 것도 아니다
    if (starts.length > 1 && COUNT_HEAD.test(names[0])) while (names[list.at(-1).at(-1)] && !list[0].some((c) => names[c] === names[list.at(-1).at(-1)]) && !nameHead(top[list.at(-1).at(-1)]) && !NOT_PUPIL.test(names[list.at(-1).at(-1)]) && !/전화|연락처/.test(names[list.at(-1).at(-1)])) list.at(-1).pop();
    if (sexed && starts.length > 1) { over = top.map((v) => (GENDER.test(label(v)) ? v : '')); top = top.map((v, c) => (names[c] === '이름' ? '이름' : v)); }
    // 뒤 벌의 칸 이름이 모두 첫 벌에 있어야 한다: '성명, 생년월일, 성명, 연락처' 의 뒤는 보호자다
    if (starts.length > 1 && list.every((g) => g.some((c) => nameHead(top[c])) && g.every((c) => !names[c] || list[0].some((k) => names[k] === names[c]))) && !over?.some((v, c) => (second ? (/^(?:지도|담임|담당|학급|교과|전담|보조|인솔|외부)*(?:교사|선생님?|강사|담임)$/.test(label(v)) && !person(over[c + 1] || '')) || (/보호자|학부모|부모|아버지|어머니/.test(label(v)) && (c >= starts[1] || !COUNT_HEAD.test(names[starts[1]]))) : NOT_PUPIL.test(label(v))))) groups = list.map((g) => list[0].map((c) => g.find((k) => names[k] === names[c]) ?? -1));
  } else {
    // 칸 이름이 없으면, 하나씩 늘어나는 번호 바로 뒤가 이름일 때만
    const last = !second ? rows.length : rows.findLastIndex((row) => row.filter(Boolean).length > 1 && !TOTAL_ROW.test(flat(row.find(Boolean)))) + 1, counts = (c) => { const v = column(c).slice(0, last).filter(Boolean); return v.length > 1 && v.every((n, i) => /^\d{1,3}$/.test(n) && (!i || Number(n) > Number(v[i - 1]))); }, starts = Array.from({ length: C }, (_, c) => c).filter(counts), list = cut(starts);
    if (starts.length > 1 && !starts[0] && list.every((g) => g.length === list[0].length && g.length > 1 && people(column(g[1]).slice(0, last), 0.6) && column(g[1]).slice(0, last).filter(Boolean).every(could))) groups = list;
  }
  if (!groups) return null;
  // 번호가 옆으로 이어지면(1 | 2, 3 | 4) 줄부터 읽는다
  const first = groups.map((g) => Number(rows[0]?.[g[0]] || NaN)), beside = first.length > 1 && first.every((n, i) => !i || n === first[i - 1] + 1) && (!top || COUNT_HEAD.test(label(top[groups[0][0]])));
  if (beside) return { top: top && groups[0].map((c) => top[c]), rows: rows.flatMap((row) => groups.map((g) => g.map((c) => (c < 0 ? '' : row[c])))).filter((row) => row.some(Boolean)) };
  const rooms = over ? groups.map((g) => g.map((c) => (c < 0 ? '' : over[c])).find((v) => v && groupish(v)) || '') : [], add = rooms.length > 1 && rooms.every((v) => v && groupish(v));
  return { top: top && [...(add ? [groupHead(rooms)] : []), ...groups[0].map((c) => top[c])], rows: groups.flatMap((g, k) => rows.map((row) => [...(add && g.some((c) => row[c]) ? [rooms[k]] : add ? [''] : []), ...g.map((c) => (c < 0 ? '' : row[c]))])).filter((row) => row.some(Boolean)) };
}
// 이름처럼 보이는 칸이 여럿이면('소망반, 김나래', '우유, 강하늘') 성씨로 시작하는 말이 많고 서로 다르고 세 글자가 많은 칸
const likely = (list, column) => { const sure = list.filter((c) => mostly(column(c), (v) => person(v, false), 0.7) && new Set(column(c)).size * 5 >= column(c).length * 4); return list.length === 2 && sure.length === 2 ? sure[0] : likeliest(list, column); };      // 이름 칸이 꼭 둘이면 앞이 학생이고 뒤는 보호자다
const likeliest = (list, column) => list.map((c) => ({ c, n: column(c).filter((v) => person(v, false)).length + new Set(column(c)).size + column(c).filter((v) => flat(v).length === 3).length / 2 })).sort((a, b) => b.n - a.n || a.c - b.c)[0]?.c;
function readTable(given, headed) {
  let rows = turned(given.map((row) => row.slice(0, 200).map(tidy)).filter((row) => row.some(Boolean))).map((row) => row.slice(0, ROSTER_LIMITS.cols)).filter((row) => row.some(Boolean)), above = 0;
  if (!rows.length) return null;
  // 한 칸에 줄을 바꿔 가며 이름을 모두 적은 것
  if (rows.length === 1 && rows[0].length === 1 && rows[0][0].includes('\n') && people(rows[0][0].split('\n'), 0.8)) rows = rows[0][0].split('\n').filter(Boolean).map((v) => [v]);
  const used = Array.from({ length: Math.max(...rows.map((row) => row.length)) }, (_, c) => c).filter((c) => rows.some((row) => row[c]));      // 모든 줄이 빈 칸은 뺀다
  rows = rows.map((row) => used.map((c) => row[c] || ''));
  const C = used.length, single = (row) => row.filter(Boolean).length === 1, five = rows.slice(0, 10);
  if (headed !== false && C > 1) for (let at = 0; at < five.length && rows.slice(0, at).every(single); at++) { const got = spread(rows, at); if (got) return got; }
  // '3학년 2반 명렬표, 담임 김철수' 나 '학생, 보호자' 처럼 칸이 둘인 줄 아래에 '이름' 이 든 칸 이름 줄이 있으면 그것을 쓴다
  const heads = headed === false ? [] : five.flatMap((row, i) => (headRow(row, rows.slice(i + 1)) && (i < 3 || !people(rows.slice(0, i).flat(), 0.3, false)) ? [i] : [])), best = heads.find((i) => rows[i].filter(Boolean).length > 1 && rows[i].some((v) => nameHead(v) && PLAIN_NAME.test(label(v)))) ?? heads[0] ?? -1;
  const sure = best > 0 && (rows[best].filter(Boolean).length > 1 || rows.slice(0, best).every(single));
  if (sure) above = best;
  else if (best < 0 && headed !== true && rows.length > 1 && single(rows[0])) { const said = rows[0].find(Boolean), rest = rows.slice(1).flat().filter((v) => v && !/^\d+$/.test(v)); if ((TITLE.test(flat(said)) && !person(said)) || ((ROOM.test(said) || /^\d{1,2}반$/.test(flat(said))) && people(rest)) || (C > 2 && !could(said) && !isHead(said) && !groupish(said) && people(rest, 0.5))) above = 1; }
  // '남, , 여, ' 아래에 번호와 이름이 두 벌
  const pair = best < 0 && headed === undefined && rows.length > 2 && rows[0].filter(Boolean).length > 1 && rows[0].filter(Boolean).every(groupish) ? blocks(null, rows.slice(1), rows[0]) : null;
  if (pair) return pair;
  const over = above ? rows[above - 1] : null;
  rows = rows.slice(above);
  let top = headed === true || best >= 0 ? rows.shift() : null;
  // 두 줄로 나뉜 칸 이름은 빈 곳을 윗줄에서 가져온다
  if (top && over && !single(over)) top = top.map((v, c) => v || over[c]);
  const wide = across(top, rows, headed); if (wide) return wide;
  const side = blocks(top, rows, over); if (side) { top = side.top; rows = side.rows; }
  // '성' 과 '이름' 을 따로 적은 표
  const last = top?.findIndex((v) => label(v) === '성') ?? -1, first = top?.findIndex((v) => label(v) === '이름') ?? -1;
  if (last >= 0 && first >= 0 && !mostly(rows.map((row) => row[last]).filter(Boolean), (v) => GENDER.test(v), 0.5)) { rows = rows.map((row) => row.map((v, c) => (c === first ? (latin(row[last]) ? `${row[last]} ${v}` : row[last] + v) : v)).filter((_, c) => c !== last)); top = top.filter((_, c) => c !== last); }
  // 이름만 가득한 표(자리표를 복사한 것)는 칸마다 한 명이다
  if (!top && !side && C > 2) {
    // 번호 줄과 이름 줄을 번갈아 적었으면 번호 줄은 빼고, 칸마다 '1 김나래' 처럼 적었으면 번호를 나눈다
    const grid = rows.map((row) => row.map((v) => (SEAT_WORD.test(flat(v)) ? '' : v))).filter((row) => !row.filter(Boolean).every((v) => /^\d{1,3}$/.test(v))), all = grid.flat().filter(Boolean), cut = all.map((v) => /^(\d{1,3})\s*(?:번|[.)）])?\s*(\D[^]*)$/.exec(v)?.slice(1).map((w) => w.trim()));
    if (mostly(cut, Boolean, 0.8) && people(cut.map((v, i) => v?.[1] || all[i]), 0.6) && cut.every((v, i) => could(v?.[1] || all[i]))) return { rows: cut.map((v, i) => v || ['', all[i]]), name: 1 };
    if (people(all, 0.51) && !all.some((v) => isHead(v) || v.length > 30 || /^\d/.test(v)) && Array.from({ length: C }, (_, c) => grid.map((row) => row[c]).filter(Boolean)).every((list) => !list.length || people(list, 0.5) || ((people(all, 0.7) || rows.length === 1) && list.every(could)))) return { rows: all.map((v) => [v]), name: 0 };
  }
  // '1. 김나래, 여' 처럼 이름 앞에 번호를 붙여 적은 칸
  const C2 = Math.max(...rows.map((row) => row.length)), glued = Array.from({ length: C2 }, (_, c) => c).filter((c) => mostly(rows.map((row) => row[c]).filter(Boolean), (v) => /^\d{1,3}[.)）]\s*\D/.test(v) && person(v), 0.8));
  if (glued.length === 1 && !top?.some((v) => COUNT_HEAD.test(label(v)))) { const [c] = glued, split = (v) => /^(\d{1,3})[.)）]\s*(.+)$/.exec(v || '')?.slice(1) || ['', v || '']; rows = rows.map((row) => { const [n, v] = split(row[c]); return [n, ...row.map((w, k) => (k === c ? v : w))]; }); top = top && ['번호', ...top]; }
  return { top, rows };
}
/** 이름이 옆으로 한 줄인 표('번호, 1, 2, 3' 아래에 '이름, 김나래, 강하늘')를 세로로 돌린다 */
function turned(rows) {
  const C = Math.max(0, ...rows.map((row) => row.length)), head = (row) => label(row[0]), flip = (part) => Array.from({ length: Math.max(...part.map((row) => row.length)) }, (_, c) => part.map((row) => row[c] || '')).filter((row) => row.some(Boolean));
  // '번호, 1, 2, 3' 과 '이름, 김나래, 강하늘' 이 짝을 지어 이어지는 것
  const p = rows.slice(1).findIndex((row) => head(row) && head(row) === head(rows[0])) + 1 || rows.length, at2 = rows.slice(0, p).findIndex((row) => nameHead(row[0] || '')), counts = rows.slice(0, p).findIndex((row) => COUNT_HEAD.test(head(row)));
  if (C > 2 && p > 1 && p < 7 && at2 >= 0 && counts >= 0 && rows.length % p === 0 && rows.every((row, i) => head(row) === head(rows[i % p]) && (i % p !== counts || row.slice(1).every((v) => !v || /^\d{1,3}$/.test(v))) && (i % p !== at2 || (people(row.slice(1), 0.5) && row.slice(1).filter(Boolean).every(could))))) return Array.from({ length: rows.length / p }, (_, k) => flip(rows.slice(k * p, k * p + p)).slice(k ? 1 : 0)).flat();
  if (C < 6 || rows.length > 12) return rows;
  const full = rows.map((row) => { const list = row.slice(1).filter(Boolean); return list.length > 4 && people(list, 0.6) && mostly(list, could, 0.9); }), at = full.indexOf(true);
  if (at < 0 || full.lastIndexOf(true) !== at || (rows.length > 1 && (person(rows[at][0], false) || groupish(rows[at][0]) || C <= rows.length))) return rows;
  if (rows.length === 1) return C > ROSTER_LIMITS.cols && !groupish(rows[0][0]) ? rows[0].filter(Boolean).map((v) => [v]) : rows;
  return Array.from({ length: C }, (_, c) => rows.map((row) => row[c] || (c === 0 && row === rows[at] ? '이름' : '')));
}

// ---------- 밖에서 쓰는 것 ----------
// 글에서 이름처럼 보이는 것만 차례로
function namesIn(lines, loose) {
  const out = [], take = (v) => { const s = bare(v); if (s) out.push(s); };
  for (const line of lines) for (const cell of line.replace(/["“”]/g, '').replace(/^[^()（）]*[(（](?=[^()（）]*$)|(?<=^[^()（）]*)[)）](?=[^()（）]*$)/, '').split(/[\t\n,，、/;；·ㆍ:：]/)) {
    if (!cell.trim() || nameHead(cell)) continue;
    if (person(cell, loose)) { take(cell); continue; }
    for (const v of pieces(cell.trim())) if (person(v, loose) && !isHead(v)) take(v);
  }
  return out;
}
const SKIP = /^(?:번|반|학년|학급|명|명입니다|이상|총|총원|합|합계|소계|계|재적|현재|학생|어린이|님|군|양|남|여|남자|여자|등|및|그리고|입니다|이에요|예요|이상입니다|오전|오후|hwpx?|pdf|docx?|jpe?g|png)$/i;
/** 원문(lines)에서 읽은 줄(table)에 들어가지 않은 글: [{ text, at(몇 번째 학생 앞에 있던 글인지), name(사람 이름 같은지) }]. 낱말마다 어디에 쓰였는지 짝을 지어 본다. */
function leftOf(lines, table, name, top) {
  // 한도를 넘어 읽지 않은 줄들은 여기서 세지 않는다
  const cut = table.length - top > ROSTER_LIMITS.rows, source = [], where = new Map(), units = (v) => String(v).match(/[\p{L}\p{M}]+|\d+/gu) || [];
  lines.forEach((line, l) => { source.push([...line.matchAll(/[\p{L}\p{M}]+|\d+/gu)].map((m, k) => { const u = { w: m[0], l, k, from: m.index, to: m.index + m[0].length, used: false }; (where.get(u.w) || where.set(u.w, []).get(u.w)).push(u); return u; })); });
  const spots = [], free = (w) => { const list = where.get(w) || [], out = []; while (list[0]?.used) list.shift(); for (const u of list) if (!u.used && out.push(u) > 40) break; return out; };
  let last = 0;
  table.slice(0, ROSTER_LIMITS.rows + top).forEach((row, r) => {
    const mine = units(row[name]), others = row.flatMap((v, c) => (c === name ? [] : units(v))), all = [...mine, ...others], head = mine.find((w) => /\D/.test(w)) || all[0];
    if (!head) return;
    // 같은 이름이 여러 곳에 있으면 그 줄의 다른 칸까지 맞는 곳, 그다음은 차례로
    let from = free(head), pair = null;
    if (!from.length) for (const list of source) { const k = list.findIndex((u, i) => !u.used && ((list[i + 1] && !list[i + 1].used && u.w + list[i + 1].w === head) || (u.w.length > head.length && u.w.startsWith(head)))); if (k >= 0) { from = [list[k]]; if (list[k + 1] && list[k].w + list[k + 1].w === head) pair = list[k + 1]; break; } }
    const fit = (u) => all.filter((w) => source[u.l].slice(Math.max(0, u.k - 40), u.k + 40).some((v) => !v.used && v.w === w)).length, best = from.length < 2 ? from[0] : all.length < 2 ? from.find((u) => u.l >= last) || from[0] : from.map((u) => ({ u, n: fit(u) * 4 + (u.l >= last ? 1 : 0) })).sort((a, b) => b.n - a.n || a.u.l - b.u.l || a.u.k - b.u.k)[0].u;
    if (!best) return;
    best.used = true; if (pair) pair.used = true; last = best.l;
    if (r >= top) spots.push({ l: best.l, k: best.k, r: r - top });
    const rest = all.slice(); rest.splice(rest.indexOf(head), 1);
    for (const w of rest) { const list = free(w), near = list.find((u) => u.l === best.l && u.k > best.k) || list.find((u) => u.l === best.l) || list[0]; if (near) near.used = true; }
  });
  // 사람 이름 같은가: 학생들 뒤나 사이에 있던 것은 외국 이름이나 드문 성일 수도 있다
  const moved = (v) => { const w = v.split(/[\s(（]/)[0]; return /전입|전학/.test(v) && w.length > 2 && !/전입|전학/.test(w) && person(w, false); };
  const human = (v, at) => !/담임|교사|선생|지도|교장|교감|부장|전출|학교/.test(v) && (!/전입|전학/.test(v) || moved(v)) && !TITLE.test(flat(v)) && !TOTAL.some((t) => t.test(flat(v))) && (person(v) || namesIn([v], false).length > 0 || (at > 0 && could(v) && !/\d/.test(v)));
  spots.sort((a, b) => a.l - b.l || a.k - b.k);
  const out = [], stop = cut ? spots.at(-1) : null;
  lines.forEach((line, l) => {
    const list = source[l];
    if (stop && l > stop.l) return;
    for (let k = 0; k < list.length; k++) {
      if (list[k].used) continue;
      if (stop && l === stop.l && k > stop.k) return;
      let end = k; while (list[end + 1] && !list[end + 1].used && !/[\t,，、]/.test(line.slice(list[end].to, list[end + 1].from))) end++;
      const part = list.slice(k, end + 1), a = k ? list[k - 1].to : 0, b = list[end + 1]?.from ?? line.length, text = tidy(line.slice(Math.max(a, line.lastIndexOf('\t', list[k].from) + 1), b).split('\t')[0].replace(/^[\s,，、:：/·ㆍ;"'.)）\]|-]+|[\s,，、:：/·ㆍ;"'(（[|-]+$/g, ''));
      const word = part.filter((u) => /\D/.test(u.w) && !SKIP.test(u.w));
      if (word.length && flat(text).length > 1 && !isHead(text)) {
        // 이름을 죽 적은 글이면 한 명씩 더할 수 있게 나눈다
        const each = text.length < 4000 ? pieces(text.replace(/\n/g, ' ')) : [], at = (spots.findLast((s) => s.l < l || (s.l === l && s.k < k))?.r ?? -1) + 1;
        for (const v of each.length > 2 && people(each, 0.6, false) ? each : [text]) out.push({ text: v, at, name: false });
      }
      k = end;
    }
  });
  for (const v of out) v.name = human(v.text, v.at);
  return out;
}
/** 빼고 읽은 글(item)을 학생으로 더한다. 앞뒤 학생의 반과 모둠이 같으면 그것도 이어 적는다. */
export function addPupil(roster, item) {
  const name = nameColumn(roster), before = roster.rows[item.at - 1], after = roster.rows[item.at], same = (c) => ['room', 'grade', 'class', 'team'].includes(kindOf(roster, c)) && (before || after)?.[c] === (after || before)?.[c] ? (before || after)[c] : '';
  const row = item.row || roster.head.map((_, c) => (c === name ? (person(item.text) ? bare(item.text) : item.text) : same(c))), k = roster.left.indexOf(item);
  return withLeft({ ...roster, rows: [...roster.rows.slice(0, item.at), row, ...roster.rows.slice(item.at)] }, roster.left.flatMap((v, i) => (v === item ? [] : [v.at > item.at || (v.at === item.at && i > k) ? { ...v, at: v.at + 1 } : v])));
}
/** 학생이 아닌 줄(r)을 뺀다. 뺀 것은 빼고 읽은 글로 가서 다시 더할 수 있다. */
export function dropPupil(roster, r) {
  const row = roster.rows[r], list = (roster.left || []).map((v) => (v.at > r ? { ...v, at: v.at - 1 } : v)), k = (roster.left || []).findIndex((v) => v.at > r);
  list.splice(k < 0 ? list.length : k, 0, { text: row[nameColumn(roster)] || row.find(Boolean) || '', at: r, name: false, row });
  return withLeft({ ...roster, name: nameColumn(roster), rows: roster.rows.filter((_, i) => i !== r) }, list);
}
const withLeft = ({ left, ...roster }, list) => ({ ...roster, ...(list.length ? { left: list } : {}) });
/**
 * 붙인 글 → roster. 읽을 것이 없으면 rows 가 빈다.
 * headed: 첫 줄이 칸 이름인지 정해 준다(주지 않으면 짐작한다).
 * way: 읽는 방법. 주지 않으면 저절로 고른다. 'lines' 는 줄마다 하나로, 'names' 는 이름처럼 보이는 글만 모두 골라 읽는다(저절로 읽은 것이 다를 때 사용자가 고른다).
 */
export function readRoster(text, options = {}) {
  const first = readOnce(text, options), was = grade(first);
  if (options.way || (was.odd + was.lost === 0 && first.rows.length)) return first;
  second = true;
  let other; try { other = readOnce(text, options); } finally { second = false; }
  const now = grade(other), found = new Set(now.names);
  // 처음에 찾은 학생을 하나도 잃지 않으면서, 학생이 늘거나 이름이 아닌 것이 줄었을 때만 바꾼다
  // 다만 처음에 읽은 칸이 '보호자' 나 '보호자 성명' 칸이면 그 이름들은 학생이 아니다
  const guardians = was.names.some((v) => NOT_PUPIL.test(label(v)) && isHead(v));
  // '마늘 주스 양파' 처럼 두 글자 낱말뿐이면 이름이 아닐 때가 많다: 낱말 카드의 줄을 빼 버리지 않는다
  const better = now.pupils.filter((v) => v.length > 2).length * 2 < now.pupils.length || !now.pupils.length ? false : guardians ? now.pupils.length > 0 && !now.odd : was.people.every((v) => found.has(v)) && (now.pupils.length - was.pupils.length > Math.max(0, now.odd - was.odd) || (now.pupils.length === was.pupils.length && now.odd + now.lost < was.odd + was.lost));
  return better ? other : first;
}
/** 읽은 결과가 얼마나 그럴듯한가: people(사람 이름), pupils(그 가운데 '김나래 1' 처럼 번호가 붙지 않은 것), odd(이름 칸에 든 이름 아닌 것의 수), lost(이름인데 학생으로 읽지 않은 것의 수) */
function grade(roster) {
  const c = roster.rows.length ? nameColumn(roster) : 0, names = roster.rows.map((row) => flat(bare(row[c]))), tagged = new Set(names.filter((_, r) => /\d$/.test(roster.rows[r][c]))), people = names.filter((v, r) => person(roster.rows[r][c]) && !MORE_HEADS.has(v) && !WORKER.test(label(roster.rows[r][c]))), pupils = people.filter((v) => !tagged.has(v));      // '김나래 1' 은 번호가 붙은 것이다
  return { names, people, pupils, odd: names.length - pupils.length, lost: (roster.left || []).filter((v) => v.name || could(v.text)).length + (roster.aside || []).reduce((n, v) => n + v.names.length, 0) };
}
function readOnce(text, { headed, way } = {}) {
  let raw = String(text ?? '').normalize('NFC').replace(/(\d)\ufe0f?\u20e3/g, '$1. ').replace(/\r\n?/g, '\n').replace(/[\ufeff\u200b-\u200d\u2060]/g, '').replace(/[\u00a0\u3000\u2000-\u200a]/g, ' ').replace(/[０-９]/g, (v) => String.fromCharCode(v.charCodeAt(0) - 0xfee0)).replace(/ {2,}/g, ' ').split('\n').map((line) => line.trimEnd());
  // 세로줄로 칸을 나눈 표('| 번호 | 이름 |')
  if (mostly(raw.filter(Boolean), (line) => /^\|.*\|$/.test(line.trim()), 1)) raw = raw.filter((line) => line && !/^[|\s:-]+$/.test(line)).map((line) => line.trim().slice(1, -1).split('|').map((v) => v.trim()).join('\t'));
  const lines = raw.filter(Boolean), none = { head: [], rows: [], headed: false, cut: 0 };
  if (!lines.length) return none;
  // 쉼표로 나눈 파일('"번호","이름"')
  const csv = !text.includes('\t') && lines.length > 1 && lines.every((line) => /^"[^"]*"(?:,(?:"[^"]*"|[^",]*))+$/.test(line)) && !!commaTable(lines);
  const quoted = raw.some((line) => /(?:^|\t)"/.test(line)) && (raw.some((line) => line.includes('\t')) || raw.some((line) => line.split('"').length % 2 === 0)), tabbed = quoted || csv || lines.some((line) => line.trim().includes('\t'));
  let got = way === 'lines' ? { rows: lines.map((line) => [tidy(line.trim().replace(/\t+/g, '  '))]), name: 0 } : way === 'names' ? { rows: namesIn(lines, true).map((v) => [v]), name: 0 } : tabbed ? { table: csv ? splitRows(lines.join('\n'), ',') : splitRows((quoted ? raw : lines).join('\n')) } : readText(raw);
  if (got?.table) { const read = readTable(got.table, headed); got = read && { ...read, read: true }; }
  if (!got?.rows.length) return none;
  let { top = null, rows } = got;
  // 표로 읽지 않은 글도 '첫 줄은 칸 이름' 을 켜고 끌 수 있다. 모둠마다 편 것(made)의 칸 이름은 여기서 지은 것이다.
  if (!got.table && !got.made && !got.read && headed !== undefined && headed !== !!top) { if (top) { rows = [top, ...rows]; top = null; } else { [top, ...rows] = rows; } if (!rows.length) return none; }
  const C = Math.max(top?.length || 0, ...rows.slice(0, 2000).map((row) => row.length));
  rows = rows.map((row) => fill(row, C));
  const column = (c) => rows.map((row) => row[c]).filter(Boolean), cols = Array.from({ length: C }, (_, c) => c), plain = way !== undefined;
  // 칸 이름이 없으면 사람 이름이 든 칸을 찾는다. 번호, 성별, 반을 빼고 한 칸만 남으면 별명이나 외국 이름이라도 그 칸이다.
  const open = cols.filter((c) => !mostly(column(c), (v) => /^\d+번?$/.test(v) || GENDER.test(v) || groupish(v), 0.9));
  const named = top?.some((v) => nameHead(v)) ? -1 : got.name ?? likely(cols.filter((c) => people(column(c))), column) ?? (open.length === 1 && (C > 1 || column(0).every((v) => v.length <= 12)) && column(open[0]).every((v) => v.length <= 30) ? open[0] : -1);
  const head = cols.map((c) => top?.[c]?.replace(/\n/g, ' ') || (c === named && !top?.[c] ? '이름' : `${c + 1}번 칸`));
  const out = { head, rows, headed: !!top }, kinds = cols.map((c) => kindOf(out, c)), name = kinds.indexOf('name');
  // 엑셀에서 세로로 합친 칸은 첫 줄에만 값이 온다: 학년, 반, 모둠은 윗줄의 값을 이어 쓴다. 줄마다 적은 칸이면(같은 값이 나란하면) 빈칸은 정말 빈칸이다.
  kinds.forEach((kind, c) => {
    if (!['room', 'grade', 'class', 'team'].includes(kind) || !rows[0]?.[c] || rows.some((row, r) => r && row[c] && row[c] === rows[r - 1][c])) return;
    for (let r = 1; r < rows.length; r++) if (!rows[r][c]) rows[r] = rows[r].map((v, k) => (k === c ? rows[r - 1][c] : v));
  });
  if (name >= 0 && !plain) {
    // 한 칸에 여러 명을 적은 것('1모둠 | 김나래, 강하늘')은 한 명씩 나눈다
    // 줄을 바꿔 적은 칸은 줄마다 한 명이다('응우옌 티 란'). 쉼표나 줄바꿈이 있으면 그런 칸이 하나뿐이어도 나누고, 빈칸으로만 나뉜 것은 그런 칸이 절반을 넘을 때만 나눈다.
    const MARK = /[,，、/\n·ㆍ;；]/, each = (v) => (v.includes('\n') ? v.split('\n').filter(Boolean).flatMap((s) => { const list = pieces(s); return marked(s) || list.every((w) => person(w)) ? list : [s]; }) : pieces(v));
    const many = (v, share = 0.5) => { const list = each(v); return list.length > 1 && list.every(could) && people(list, share) && (MARK.test(v) || list.every((s) => person(s))) ? list : null; }, sure = column(name).filter((v) => many(v, 0.6)), spaced = sure.length * 2 >= column(name).length;
    if (sure.length && mostly(column(name), (v) => many(v) || person(v), 0.8) && (spaced || sure.some((v) => MARK.test(v)))) rows = rows.flatMap((row) => ((spaced || MARK.test(row[name])) && many(row[name]) || [row[name]]).map((v) => row.map((w, c) => (c === name ? v : w))));
    const full = top?.some((v) => nameHead(v) || OTHER_NAME.test(label(v))) || WORKER.test(label(top?.[name])) || (people(column(name), 0.5) && (C > 1 || people(column(name).filter((v) => !notPupil(v)), 0.5, false)));
    // 번호 칸이 거의 찬 명단에서 '지도교사, 김교사' 나 번호 없이 적은 '※ 3월 2일 기준' 은 학생이 아니다
    const count = top ? top.findIndex((v) => COUNT_HEAD.test(label(v))) : -1, numbered = count >= 0 && rows.filter((row) => /\d/.test(row[count])).length * 2 > rows.filter((row) => row[count]).length;
    const extra = (row) => numbered && (row[count] ? !/\d/.test(row[count]) && (TOTAL_ROW.test(flat(row[count])) || NOT_PUPIL.test(flat(row[count]))) : /^[※*(（]/.test(row[name]) && !could(row[name]));
    const kept = rows.filter((row, r) => row[name] && !(full && extra(row)) && !(full && (notPupil(row[name]) || ((top || r) && /^(?:이름|성명)$/.test(label(row[name]))))));
    if (kept.length) rows = kept;
  }
  // '김나래★' 의 별표는 상장에 찍지 않는다
  if (name >= 0 && !plain) rows = rows.map((row) => { const v = row[name].replace(STAR, ''); return v !== row[name] && person(v) ? row.map((w, c) => (c === name ? v : w)) : row; });
  // '김나래(여)', '김나래 학생' 처럼 대부분에 붙은 말은 떼어 낸다
  if (name >= 0 && !tabbed && !plain) {
    const TAIL = /^(.+?)\s*[(（]([^()（）]*[^\d()（）][^()（）]*)[)）]$/, PUPIL = /\s*(?:학생|어린이)$/;
    if (mostly(column(name), (v) => TAIL.test(v) && person(v))) { rows = rows.map((row) => { const m = TAIL.exec(row[name]); return [...row.map((v, c) => (c === name && m ? m[1] : v)), m ? m[2] : '']; }); head.push(`${C + 1}번 칸`); }
    else if (rows.length > 1 && mostly(column(name), (v) => PUPIL.test(v) && person(v), 0.8)) rows = rows.map((row) => row.map((v, c) => (c === name ? v.replace(PUPIL, '') : v)));
  }
  // 학생이 조용히 빠지지 않게, 읽은 표에 들어가지 않은 글과 다른 칸에 모여 있는 이름을 함께 돌려준다
  const at = name >= 0 ? name : Math.max(0, cols.findIndex((c) => rows.some((row) => row[c] && !/^\d+$/.test(row[c])))), seen = lines.map((line) => { const v = line.split('\t'); return v.length > ROSTER_LIMITS.cols ? v.filter((w, c) => c < ROSTER_LIMITS.cols || person(w, false)).join('\t') : line; }), left = leftOf(seen, [...(top && !got.made ? [top] : []), ...rows], at, top && !got.made ? 1 : 0);
  return { head, rows: rows.slice(0, ROSTER_LIMITS.rows), headed: !!top && !got.made, cut: Math.max(0, rows.length - ROSTER_LIMITS.rows), ...(left.length ? { left } : {}), ...asideOf({ head, rows, top: got.made ? null : top, made: !!got.made, name: plain ? -1 : at, told: headed === true }) };
}
const REMARK = /^(?:전입|전학|전출|신입|복학|결석|지각|조퇴|불참|참석|참가|제출|미제출|완료|미완료|확인|쌍둥이|알레르기|임원)$/, ROLEISH = /(?:장|부|반|조|팀|담당|당번|도우미|대표|예정|학생)$/;
/** 이름 칸이 아닌 곳에 든 이름: 모양을 잘못 읽었을 때도 학생이 조용히 빠지지 않게 한다. 짝이나 보호자처럼 다른 사람을 적는 칸(칸 이름이 있는 칸)은 알리지 않는다. */
function asideOf({ head, rows, top, made, name, told }) {
  if (name < 0) return {};
  const mine = new Set(rows.map((row) => flat(bare(row[name])))), fresh = (list) => [...new Set(list.filter((v) => v && !mine.has(flat(bare(v)))))], out = [];
  head.forEach((h, c) => {
    if (c === name) return;
    const cells = rows.map((row) => row[c]).filter((v) => v && !/^\d+$/.test(v) && (top || !REMARK.test(v))), kind = made ? 'made' : top?.[c] ? 'head' : '';
    // 펴서 읽은 모둠 이름에 든 사람('김나래 모둠')
    if (kind === 'made') { const list = fresh(cells.map((v) => v.replace(/\s*(?:모둠|조|팀)$/, (w) => (looksName(v, true) ? w : ''))).filter((v) => flat(v).length > 2 && person(v, false))); if (list.length > 1) out.push({ head: h, names: list }); return; }
    // '1모둠: 김나래' 처럼 앞말과 함께 적힌 이름
    const after = cells.map((v) => /^[^:：]{1,14}[:：]\s*(.+)$/.exec(v)?.[1]).filter((v) => v && person(v, false));
    if (after.length * 2 > cells.length) { out.push({ head: h, names: fresh(after) }); return; }
    if (kind === 'head' && !nameHead(h) && !groupish(h) && !person(h, false)) return;
    // '마리아 산토스' 처럼 띄어 적은 외국 이름이 몇 개만 있으면 뒤의 말이 다른 칸으로 간다: 이름이 반만 들어간다고 알린다
    if (!top && !made && cells.length * 3 < rows.length) { const torn = rows.filter((row) => row[c] && /^[\uac00-\ud7a3]{2,3}$/.test(row[name]) && /^[\uac00-\ud7a3]{2,5}$/.test(row[c]) && !REMARK.test(row[c]) && !ROLEISH.test(row[c]) && !ORDINARY.has(row[c])).map((row) => `${row[name]} ${row[c]}`); if (torn.length) { out.push({ head: h, names: torn, torn: true }); return; } }
    // 틀림없는 이름이 셋에 하나만 되어도 알린다. 이름만 든 칸이면 칸의 글 모두를, 다른 말과 섞였으면('1반은 김나래') 이름만
    const pure = cells.filter((v) => could(v)), some = namesIn(cells, false).filter((v) => flat(v).length > 2);
    if (pure.length * 5 >= cells.length * 4 && (people(cells, 0.3, false) || people(cells, 0.6))) out.push({ head: h, names: fresh(cells) });
    else if (some.length && some.length * 3 >= cells.length) out.push({ head: h, names: fresh(some) });
  });
  // 칸 이름으로 짐작한 줄에 든 이름
  const heads = told ? [] : fresh((top || []).filter((v, c) => v && !isHead(v) && person(v, false) && people(rows.map((row) => row[c]), 0.5)));
  if (heads.length) out.push({ head: '첫 줄', names: heads });
  const aside = out.filter((v) => v.names.length);
  return aside.length ? { aside } : {};
}
/** 그 칸에 무엇이 들었는지. 칸 이름을 먼저 보고, 칸 이름이 없던 명단이면 든 글을 본다. */
export function kindOf(roster, c) {
  const h = label(roster.head[c]), called = (v) => nameHead(v), values = roster.rows.map((row) => row[c]).filter(Boolean), some = (test) => roster.head.some((v) => test.test(label(v)));
  if (called(roster.head[c]) || (OTHER_NAME.test(h) && !roster.head.some(called))) return 'name';
  if (/^(?:학년반|학급)$/.test(h) || (h === '반' && mostly(values, (v) => ROOM.test(v)))) return 'room';
  if (/^(?:학년|grade)$/.test(h)) return 'grade';
  if (/^(?:반|class)$/.test(h)) return 'class';
  if (/^(?:번호|번|출석번호|no|number)$/.test(h)) return 'number';
  if (/^(?:모둠|조)$/.test(h)) return 'team';
  if (/^(?:생일|생년월일|태어난날)$/.test(h)) return 'birthday';
  if (/^(?:상|상이름|상명|상장명|상장이름|수상명|상종류)$/.test(h)) return 'prize';
  // 이름이라는 칸 이름이 없으면('발표자') 사람 이름이 든 첫 칸을 이름으로 본다
  const full = (k) => !NOT_PUPIL.test(label(roster.head[k])) && mostly(roster.rows.map((row) => row[k]).filter(Boolean), (v) => flat(v).length > 2 && person(v), 0.8);
  if (roster.headed) {
    if (roster.head.some(called) || some(OTHER_NAME)) return '';
    const at = roster.head.findIndex((_, k) => full(k));
    // 이름이 한 칸에 여럿 적힌 '담당' 칸은 이름이 가득한 다른 칸이 없을 때만
    return (at >= 0 ? at : roster.head.findIndex((v, k) => WORKER.test(label(v)) && people(roster.rows.flatMap((row) => pieces(row[k] || '')), 0.5))) === c ? 'name' : '';
  }
  if (mostly(values, (v) => ROOM.test(v) && /[학반-]/.test(v), 0.9)) return 'room';
  if (mostly(values, (v) => /^\d{1,2}\s*학년$/.test(v), 0.9)) return 'grade';
  if (mostly(values, (v) => /^\d{1,2}\s*반$/.test(v), 0.9)) return 'class';
  // 이름 바로 앞 칸에 수만 있으면 번호다: 전학생 한 명이나 차례대로가 아닌 명단도
  if (nameHead(roster.head[c + 1] || '') && values.length * 2 > roster.rows.length && values.every((v) => /^\d{1,3}$/.test(v)) && (values.length === 1 || new Set(values).size > 1)) return 'number';
  if (mostly(values, (v) => /^\d{1,2}\s*번$/.test(v), 0.9) || (values.length > 1 && values.every((v, i) => /^\d{1,3}$/.test(v) && (!i || Number(v) > Number(values[i - 1]))))) return 'number';
  return mostly(values, (v) => /[\uac00-\ud7a3]상$/.test(v), 0.9) ? 'prize' : '';
}
/** 이름이 든 칸의 차례. 뚜렷하지 않으면 이름처럼 보이는 글이 절반은 되는 칸, 그것도 없으면 수만 든 칸을 뺀 첫 칸. 몇 번째 학생인지 보여 줄 때와 표에 넣을 칸을 처음 고를 때 쓴다. */
export function nameColumn(roster) {
  if (roster.name >= 0) return roster.name;      // 줄을 뺀 명단: 남은 글로 다시 짐작하지 않는다
  const at = roster.head.findIndex((_, c) => kindOf(roster, c) === 'name');
  if (at >= 0) return at;
  const likely = roster.head.map((_, c) => roster.rows.filter((row) => looksName(row[c] || '')).length), most = Math.max(...likely);
  if (most * 2 >= roster.rows.length && most) return likely.indexOf(most);
  return Math.max(0, roster.head.findIndex((_, c) => roster.rows.some((row) => row[c] && !/^\d+$/.test(row[c]))));
}
