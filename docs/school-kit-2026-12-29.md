# 0.180.0 우리 학교 것으로 한 번에 바꾸기

## 무엇을 풀려는가

- 자료 전체의 글꼴과 색을 바꾸려면 지금은 장마다 조각을 골라 고쳐야 한다.
- 학교 색, 글꼴, 로고를 정해 두어도 자료를 새로 만들 때마다 다시 넣어야 한다.
- 잘 꾸민 장을 다시 쓰려면 예전 자료를 찾아 복제해야 한다.

## 사용자가 보는 것

1. **모양 한 번에 바꾸기**(창): 색, 글꼴, 로고를 고르면 오른쪽 작은 그림이 바로 바뀐다. "모든 장에 입히기"나 "3번째 장만"(크게 보이는 장)으로 적용하고, 되돌리기 한 번으로 돌아온다.
2. **우리 학교 묶음**: 위 창에서 고른 색, 글꼴, 로고에 이름을 붙여 저장한다. 다음 자료에서는 이름만 누르면 된다. 여섯 개까지.
3. **내 틀**: 지금 장이나 자료 전체를 내 틀로 저장한다. 첫 화면의 "틀로 시작하기"와 꾸미는 화면의 틀 칸에서 다시 쓴다. 40개까지, 틀 하나에 40장까지.

모두 이 기기(브라우저)에만 저장한다. 서버로 보내지 않는다.

## 정한 것

- 색을 바꾸는 규칙: 무채색은 그대로 두고, 색이 있는 것은 색상끼리 묶어 많이 쓴 묶음부터 대표색, 강조색에 짝짓는다. 묶음 안의 밝고 어두운 차례는 지킨다. 바꾼 뒤 글이 바탕과 비슷해져 읽기 어려우면 글 색을 다시 고른다.
- 차트는 항목마다 색이 달라야 하므로 묶음 색에서 서로 구별되는 색을 새로 만든다.
- 사진과 틀에 든 그림의 색은 바꾸지 않는다.
- 잠근 조각도 색과 글꼴은 바꾼다(잠금은 자리를 지키는 것이다). 자리와 크기는 그대로다.
- 글꼴은 제목과 본문을 따로 고른다. 글꼴이 넓어 줄이 늘어나면 글자 크기를 조금 줄인다.
- 로고는 되도록 모든 장의 같은 구석에 놓는다. "알아서"일 때 그 구석에 글이나 표, 차트가 있는 장에서는 빈 구석으로 옮기고, 네 구석이 다 차 있으면 조금 줄인다. 구석을 직접 고르면 그대로 둔다. 다시 넣으면 앞에 넣은 로고를 바꾼다.
- 여러 파트로 된 자료는 지금 연 파트에만 입힌다(찾아 바꾸기와 같다).
- 내 틀에는 영상 파일, 녹음, 퀴즈와 한바탕의 연결을 담지 않는다.
- 저장은 IndexedDB `<저장소 이름>-shelf` 에 따로 둔다. 그림 저장소의 판 번호를 올리면 캐시에 남은 예전 화면이 열리지 않고, localStorage 는 한도가 작아 로고를 담기에 맞지 않는다.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `app/deck-style.js` | 쓰인 색과 글꼴 모으기, 짝짓기, 모든 장 바꾸기(화면을 모르는 순수 함수) |
| `app/school-logo.js` | 로고 그림 준비, 로고에서 색 뽑기, 모든 장에 넣고 빼기 |
| `app/my-shelf.js` | 우리 학교 묶음과 내 틀의 정리와 저장 |
| `app/my-templates-panel.js` | 내 틀 창(고르기, 이름 바꾸기, 지우기) |
| `app/style-panel.js` | 모양 한 번에 바꾸기 창 |
| `app/app.js`, `src/editor.js` | 메뉴, 틀 칸의 단추, 첫 화면의 "내 틀" |

## 함수 약속

```js
// app/deck-style.js
deckColors(slides)   // [{ hex, weight, count, roles:['bg'|'text'|'fill'|'line'|'chart'] }] 많이 쓴 차례
deckFonts(slides)    // { title: id|'', body: id|'' } 가장 많이 쓴 글꼴
matchColors(slides, { main, accent, paper? })  // Map(옛 색 → 새 색). 바뀌지 않는 색은 넣지 않는다
restyleDeck(slides, { map?, colors?, titleFont?, bodyFont? })
  // colors 를 주면 matchColors 를 쓰고 차트에 구별되는 색을 준다. 읽기 어려워진 글 색도 고친다
  // → { slides(바뀌지 않은 장은 같은 객체), changed(바뀐 장 수), fixed(다시 고른 글 색 수) }
seriesColors({ main, accent }, n)
contrast(a, b)

// app/school-logo.js
prepareLogo(blob)            // Promise<{ url, ratio(세로 ÷ 가로), plate }>  plate: 흰 둥근 바탕을 깐 그림
colorsFromPixels(data)       // RGBA 배열 → { main, accent } | null
logoColors(url)              // Promise<{ main, accent } | null>
placeLogo(slides, logo, { corner:'auto'|'tl'|'tr'|'bl'|'br', size, plate, skipFirst, aspect, at? })
  // → { slides, placed, skipped, corner, moved(다른 구석으로 옮긴 장 수) }  at 을 주면 그 장에만
removeLogo(slides)           // → { slides, removed }
hasLogo(slides)

// app/my-shelf.js
cleanKit(raw), listKits(), saveKit(kit), removeKit(id)
  // kit { id, name, colors:{ main, accent, paper? }, titleFont, bodyFont, logo:{ url, ratio, plate }|null, place:{ corner, size, plate, skipFirst } , updatedAt }
templateSlides(slides)       // 내 틀에 담을 수 있게 정리한 장들
saveTemplate({ name, ratio, slides })   // → row { id, name, ratio, pages, createdAt }
listTemplates(), readTemplate(id), readTemplateCover(id), renameTemplate(id, name), removeTemplate(id)

// app/my-templates-panel.js
openMyTemplates({ view, onUse, applyText, onSave? })
```
