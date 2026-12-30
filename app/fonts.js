// 온바탕에 들어 있는 무료 글꼴. 모두 SIL Open Font License 1.1 이라 웹에 넣어 쓰고 함께 나눠도 된다(글꼴만 따로 파는 것은 안 된다).
// 파일은 만든 곳에서 공개한 원본을 글자를 빼거나 바꾸지 않고 웹 글꼴로만 바꾼 것이다(woff2, 예약된 이름이 있는 글꼴은 woff). 받은 곳은 NOTICE 5번에 있다.
// 사용 조건은 같은 폴더의 <id>-OFL.txt 에 있다. 글꼴은 그 글꼴로 쓴 글이 화면에 나올 때에만 받는다(fonts.js).
// 예전에 저장한 그림의 글꼴 이름(do-hyeon, jua, single-day)은 그대로 이어진다.
// [이름표, 보이는 이름, 느낌, 종류, PPT 에서 쓰는 이름, 덧붙임 { ext: 파일의 끝 이름(없으면 woff2), tags: 찾을 낱말, names: PPT 파일에 적혀 있을 수 있는 다른 이름들, noFakeBold, variable }]
const FONTS = [
  ['pretendard', '프리텐다드', '군더더기 없는 고딕', '고딕', 'Pretendard', { variable: true, tags: '본문 문서', names: ['Pretendard Variable'] }],
  ['asta-sans', '아스타산스', '반듯하고 단단한 고딕', '고딕', 'Asta Sans', { variable: true, tags: '본문 제목' }],
  ['nanum-gothic', '나눔고딕', '익숙하고 부드러운 고딕', '고딕', 'NanumGothic', { ext: 'woff', tags: '본문 문서 네이버', names: ['Nanum Gothic'] }],
  ['gowun-dodum', '고운돋움', '부드러운 고딕', '고딕', 'Gowun Dodum'],
  ['d2coding', 'D2코딩', '글자 너비가 같은 고딕', '고딕', 'D2Coding', { tags: '코딩 정보 컴퓨터 영수증 타자기', names: ['D2Coding ligature'] }],
  ['orbit', '오르빗', '동그라미와 직선의 고딕', '고딕', 'Orbit', { tags: '과학 우주 미래' }],
  ['gowun-batang', '고운바탕', '단정한 바탕체', '바탕', 'Gowun Batang'],
  ['nanum-myeongjo', '나눔명조', '책에서 본 듯한 명조', '바탕', 'NanumMyeongjo', { ext: 'woff', tags: '본문 문서 네이버', names: ['Nanum Myeongjo'] }],
  ['hahmlet', '함\uB821', '굵으면 힘 있는 명조', '바탕', 'Hahmlet', { variable: true, tags: '옛날 포스터 제목 함렛' }],   // 이름의 둘째 글자는 화면 글꼴에 없는 드문 글자(ㄹ+ㅔ+ㅌ)라 번호로 적는다
  ['song-myung', '송명', '옛 활자 같은 명조', '바탕', 'Song Myung', { noFakeBold: true, tags: '옛날 신문 제목' }],
  ['diphylleia', '산하엽', '가늘고 고운 붓끝 명조', '바탕', 'Diphylleia', { tags: '디필레이아 시 감성 꽃' }],
  ['do-hyeon', '도현', '굵고 반듯한 제목', '제목', 'Do Hyeon', { noFakeBold: true }],
  ['black-han-sans', '검은고딕', '네모꽉찬 아주 굵은 제목', '제목', 'Black Han Sans', { ext: 'woff', noFakeBold: true, tags: '포스터 강조 블랙한산스' }],
  ['gmarket-sans', '지마켓산스', '크고 시원한 제목', '제목', 'Gmarket Sans TTF Bold', { ext: 'woff', noFakeBold: true, tags: '포스터 발표', names: ['G마켓 산스 TTF Bold', 'G마켓 산스 Bold', 'Gmarket Sans Bold'] }],
  ['paperlogy', '페이퍼로지', '발표에 맞춘 굵은 제목', '제목', 'Paperlogy 8 ExtraBold', { noFakeBold: true, tags: '발표 피피티', names: ['페이퍼로지 8 ExtraBold'] }],
  ['kakao-big-sans', '카카오큰글씨', '꽉 찬 굵은 제목', '제목', 'Kakao Big Sans ExtraBold', { noFakeBold: true, tags: '발표 강조', names: ['카카오 큰글씨 ExtraBold'] }],
  ['gasoek-one', '가석', '돌덩이처럼 두꺼운 제목', '제목', 'Gasoek One', { noFakeBold: true, tags: '만화 강조 돌' }],
  ['school-poster', '학교안심 포스터', '힘 있는 포스터 제목', '제목', 'Hakgyoansim Poster B', { noFakeBold: true, tags: '학교 행사', names: ['학교안심 포스터 B'] }],
  ['sunflower', '해바라기', '꺾임이 경쾌한 제목', '제목', 'Sunflower', { noFakeBold: true, tags: '발랄' }],
  ['jua', '주아', '둥글고 귀여운 제목', '제목', 'Jua', { noFakeBold: true }],
  ['bagel-fat-one', '베이글', '통통한 제목', '제목', 'Bagel Fat One', { noFakeBold: true }],
  ['school-tteokbokki', '학교안심 떡볶이', '통통 튀는 제목', '제목', 'Hakgyoansim TTeokbokki B', { noFakeBold: true, tags: '학교 귀여운', names: ['학교안심 떡볶이 B'] }],
  ['kirang-haerang', '기랑해랑', '장난스럽고 삐뚤한 제목', '제목', 'Kirang Haerang', { noFakeBold: true, tags: '귀여운 만화 배달의민족' }],
  ['euljiro', '을지로체', '페인트로 쓴 옛 간판', '제목', 'BM EULJIRO TTF', { ext: 'woff', noFakeBold: true, tags: '간판 옛날 가게 배달의민족', names: ['배달의민족 을지로체 TTF', '배달의민족 을지로체', 'BM EULJIRO'] }],
  ['gugi', '구기', '개성 있는 제목', '제목', 'Gugi'],
  ['gaegu', '개구쟁이', '또박또박 굵은 연필', '손글씨', 'Gaegu', { noFakeBold: true, tags: '개구 어린이', names: ['Gaegu Bold'] }],
  ['school-manito', '학교안심 마니또', '다정한 손글씨', '손글씨', 'Hakgyoansim Manito R', { tags: '학교 편지 쪽지', names: ['학교안심 마니또 R'] }],
  ['school-boardmarker', '학교안심 보드마카', '칠판에 쓴 듯한', '손글씨', 'Hakgyoansim Boadmarker R', { tags: '학교 판서', names: ['학교안심 보드마카 R'] }],
  ['dongle', '동글', '동글동글 귀여운', '손글씨', 'Dongle'],
  ['single-day', '싱글데이', '손글씨 느낌', '손글씨', 'Single Day'],
  ['poor-story', '서툰이야기', '삐뚤빼뚤 손글씨', '손글씨', 'Poor Story'],
  ['gamja-flower', '감자꽃', '동글한 손글씨', '손글씨', 'Gamja Flower'],
  ['hi-melody', '하이멜로디', '가는 손글씨', '손글씨', 'Hi Melody'],
  ['nanum-pen', '나눔손글씨 펜', '펜으로 쓴 손글씨', '손글씨', 'Nanum Pen Script', { ext: 'woff', noFakeBold: true }],
  ['gungsuh', '궁서', '상장에 쓰는 붓글씨', '붓글씨', 'Gungsuh', { noFakeBold: true, tags: '상장 임명장 궁서체 한문' }],
  ['yeon-sung', '연성', '붓으로 쓴 듯한', '붓글씨', 'Yeon Sung'],
  ['nanum-brush', '나눔손글씨 붓', '흘려 쓴 붓글씨', '붓글씨', 'Nanum Brush Script', { ext: 'woff' }],
  ['east-sea-dokdo', '동해독도', '거친 붓글씨', '붓글씨', 'East Sea Dokdo'],
  ['dokdo', '독도', '툭툭 끊어 쓴 붓펜', '붓글씨', 'Dokdo', { tags: '굵은 붓' }],
  ['school-chaekgalpi', '학교안심 책갈피', '책 속 이야기 같은', '장식', 'Hakgyoansim Chaekgalpi R', { tags: '학교 동화 독서', names: ['학교안심 책갈피 R'] }],
  ['grandiflora-one', '능소화', '머리카락처럼 가는 장식', '장식', 'Grandiflora One', { tags: '그랜디플로라 꽃 우아한' }],
  ['moirai-one', '모이라이', '선으로만 그린 둥근 글자', '장식', 'Moirai One', { noFakeBold: true, tags: '선 테두리 풍선' }],
  ['black-and-white-picture', '흑백사진', '긁힌 자국이 있는 옛 글자', '장식', 'Black And White Picture', { tags: '옛날 영화 낡은' }],
  ['neodgm', '둥근모', '옛 컴퓨터의 점 글자', '장식', 'NeoDunggeunmo', { noFakeBold: true, tags: '픽셀 도트 게임 정보', names: ['Neo둥근모'] }],
];

// noFakeBold: 이미 아주 굵거나 선으로 그린 글꼴(파일이 한 굵기뿐). '굵게'를 켜면 브라우저가 획을 억지로 덧그려(가짜 굵게)
// '를', '틀', '률'처럼 가로획이 촘촘한 글자의 속이 메워져 검은 덩어리가 된다. 이 글꼴들은 '굵게'를 켜도 그대로 그린다.
// 궁서와 나눔손글씨 펜은 덧그리면 '장', '녕'의 획이 속이 빈 겹선으로 갈라져서 넣는다.
// variable: 한 파일에 여러 굵기가 들어 있는 글꼴. '굵게'를 켜면 진짜 굵은 획이 나온다.

// 이름의 모양(font-window.js 의 창에 보인다). 만드는 법: python tools/build-font-looks.py
const LOOKS = new URL('./font-looks.json', import.meta.url).href;
/** startMinican({ fonts }) 에 그대로 주는 글꼴 목록: { id, name, desc, kind, exportFamily, url, looks, tags?, names?, noFakeBold?, variable? } */
export const ONBATANG_FONTS = FONTS.map(([id, name, desc, kind, exportFamily, { ext = 'woff2', ...more } = {}]) => ({ id, name, desc, kind, exportFamily, url: new URL(`./fonts/${id}.${ext}`, import.meta.url).href, looks: LOOKS, ...more }));
/** 큰 제목에 쓰는 글꼴(템플릿) */
export const ONBATANG_TITLE_FONT = 'do-hyeon';
