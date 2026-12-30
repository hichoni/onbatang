"""글꼴 고르는 창에 보일 글꼴 이름의 모양을 만든다: app/font-looks.json

    python tools/build-font-looks.py [--all] [--check] [글꼴 목록 모듈] [결과 파일]

결과 파일에 없는 글꼴만 새로 만든다. --all 은 모두 다시 만들고, --check 는 만들어 견주기만 한다.

글꼴 파일에서 이름에 쓰는 글자의 윤곽만 뽑아 그림 길로 적는다. 글꼴 파일은 고치지 않는다.
결과: { 글꼴 id: [너비, 위, 높이, 그림 길] }. 한글의 키가 모두 같게 맞추므로 작은 글꼴도 비슷한 크기로 보인다.
목록 모듈은 기본이 app/fonts.js 이고, ONBATANG_FONTS 나 fonts 로 { id, name, url } 을 내보내야 한다. fontTools 와 brotli 가 필요하다.
"""
import json, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from urllib.parse import unquote, urlparse
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parent.parent
TALL, BOX = 150, 200          # 한글의 키와 그림의 높이(단위 없음)

def fonts_of(module):
    code = "const m=await import(process.argv[1]);const l=m.ONBATANG_FONTS||m.fonts;console.log(JSON.stringify(l.filter(f=>f.url).map(f=>({id:f.id,name:f.name,look:f.lookText||f.name,url:String(f.url)}))))"
    out = subprocess.run(['node', '--input-type=module', '-e', code, module.resolve().as_uri()], check=True, capture_output=True, encoding='utf-8').stdout
    return json.loads(out)

def file_of(url):
    path = unquote(urlparse(url).path)
    return Path(path[1:] if re.match(r'^/[A-Za-z]:', path) else path)

def look(font):
    tt = TTFont(file_of(font['url']))
    axes = {a.axisTag: a for a in tt['fvar'].axes} if 'fvar' in tt else {}
    at = {'wght': min(max(500, axes['wght'].minValue), axes['wght'].maxValue)} if 'wght' in axes else None
    glyphs, cmap = tt.getGlyphSet(location=at), tt.getBestCmap()
    missing = [c for c in font['look'] if ord(c) not in cmap and c != ' ']
    if missing: raise SystemExit(f"{font['id']}: 이름에 쓸 글자가 없다 {missing}")
    def bounds(text):
        x, box = 0, None
        for c in text:
            g = glyphs[cmap[ord(c)]] if ord(c) in cmap else None
            if g is None: x += tt['head'].unitsPerEm // 3; continue
            pen = BoundsPen(glyphs); g.draw(pen)
            if pen.bounds:
                b = pen.bounds; b = (b[0] + x, b[1], b[2] + x, b[3])
                box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
            x += g.width
        return box
    ruler = '한글' if all(ord(c) in cmap for c in '한글') else 'Hg'
    _, low, _, high = bounds(ruler)
    left, bottom, right, top = bounds(font['look'])
    k = min(TALL / (high - low), (BOX - 6) / (top - bottom))
    middle = (top + bottom) / 2 * k
    pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v)))
    x = 0
    for c in font['look']:
        g = glyphs[cmap[ord(c)]] if ord(c) in cmap else None
        if g is None: x += tt['head'].unitsPerEm // 3; continue
        g.draw(TransformPen(pen, (k, 0, 0, -k, (x - left) * k + 3, middle + BOX / 2)))
        x += g.width
    return [round((right - left) * k + 6), 0, BOX, pen.getCommands()]

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    module = Path(args[0]) if args else ROOT / 'app/fonts.js'
    out = Path(args[1]) if len(args) > 1 else ROOT / 'app/font-looks.json'
    fonts, old = fonts_of(module), json.loads(out.read_text(encoding='utf-8')) if out.exists() else {}
    again = '--all' in sys.argv or '--check' in sys.argv
    todo = [f for f in fonts if again or f['id'] not in old]
    with ProcessPoolExecutor(max_workers=6) as pool: made = dict(zip([f['id'] for f in todo], pool.map(look, todo)))
    text = '{\n' + ',\n'.join(f'{json.dumps(f["id"])}:{json.dumps(made.get(f["id"]) or old[f["id"]], ensure_ascii=False, separators=(",", ":"))}' for f in fonts) + '\n}\n'
    if '--check' in sys.argv:
        if out.read_text(encoding='utf-8') != text: raise SystemExit(f'{out.name} 을 다시 만들어야 한다: python tools/build-font-looks.py --all')
        print('같다'); return
    out.write_text(text, encoding='utf-8', newline='\n')
    print(f'{out.name}: 새로 만든 것 {len(todo)}개, {len(text.encode()) / 1024:.0f}KB')

if __name__ == '__main__': main()
