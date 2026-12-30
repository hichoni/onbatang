// '간판 골목'(app/decks/signs.js)의 입체 그림: 글자가 없는 간판과 타일 벽. 가게 이름은 편집기에서 글로 얹는다.
// 벽을 똑바로 마주 보고 찍는다. 자리는 모두 장의 너비를 100 으로 본 값(왼쪽 위가 0, 0)이고, 간판의 네 귀는 '앞면이 장에서 보이는 자리'로 적는다.
// 그래서 앱의 글을 같은 숫자에 놓으면 간판 위에 꼭 맞는다. 장면 속 길이는 장의 10 이 1 이다.
const FAR = 26, n4 = (v) => { const t = (+v).toFixed(4).replace(/0+$/, ''); const u = t.endsWith('.') ? `${t}0` : t; return v < 0 ? `(${u})` : u; };
const v2 = (a) => `vec2(${a.map(n4).join(',')})`, v3 = (a) => `vec3(${a.map(n4).join(',')})`;
const srgb = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return `vec3(${c.map((v) => (v ** 2.2).toFixed(4)).join(',')})`; };
const PINE = '#1a6345', RED = '#c4291d', YELLOW = '#efb31c', NAVY = '#1d3a86', CREAM = '#f2ecdc', TILE = '#dccfb6';

const LIB = `
#ifndef TW
#define TW .25
#define TH .125
#define JOINT .56
#define VARY .16
#endif
vec2 map(vec3 p);
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
/** 접은 쇠판 간판: 둘레가 조금 솟고 네 귀에 볼트가 있다 */
float panel(vec3 q,vec3 b){ float d=max(sdBox(q,b,.014),-sdBox(q-vec3(0,0,b.z),vec3(b.xy-.062,.030),.010)); vec3 k=vec3(abs(q.xy)-b.xy+.150,q.z-b.z+.030); k.z*=1.5; return min(d,(length(k)-.030)*.66); }
/** 속에 등이 든 상자 간판: 알루미늄 테두리와 살짝 들어간 앞판 */
float lamp(vec3 q,vec3 b){ return max(sdBox(q,b,.045),-sdBox(q-vec3(0,0,b.z),vec3(b.xy-.050,.012),.004)); }
/** 볕에 바래고 빗물이 흐른 칠. q 는 간판 가운데에서 잰 자리, b 는 너비와 높이의 반 */
vec3 old(vec3 c,vec2 q,vec2 b,float s){ float e=min(b.x-abs(q.x),b.y-abs(q.y)),down=b.y-q.y; float run=fbm(vec2(q.x*7.+s*9.7,q.y*.35+s*3.1));
 c*=1.-.20*smoothstep(.48,.78,run)*exp(-down*1.1); c*=.965+.07*fbm(q*.9+s*5.); c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*1.15,.05+.05*fbm(q*.6+s*2.));
 float edge=1.-smoothstep(.0,.085,e); c*=1.-.25*edge*vn(q*vec2(5.,9.)+s*4.); return c; }
/** 칠이 벗겨져 녹이 비치는 자리: 귀와 테두리에만 드문드문 */
vec3 chip(vec3 c,vec2 q,vec2 b,float s){ vec2 a=b-abs(q); float e=min(a.x,a.y),k=length(a); float f=fbm(q*11.+s*13.)+.35*fbm(q*37.+s); float near=.42*exp(-k*2.4)+.24*exp(-e*20.); float m=smoothstep(.0,.03,f+near-1.10); vec3 rust=mix(vec3(.13,.045,.018),vec3(.30,.115,.035),vn(q*40.)); return mix(c,rust,m*.9); }
/** 유약을 바른 외벽 타일. 한 장이 너비 tw, 높이 th */
vec2 tileAt(vec2 q,out vec2 i){ i.y=floor(q.y/TH); i.x=floor(q.x/TW); return vec2(fract(q.x/TW)*TW,fract(q.y/TH)*TH); }
float tiles(vec3 p){ vec2 i,f=tileAt(p.xy,i),e=min(f,vec2(TW,TH)-f); float m=min(e.x,e.y); vec2 t=(vec2(h21(i+.3),h21(i+7.7))-.5)*.030; return (p.z+.012*(1.-smoothstep(.002,.015,m))-dot(f-vec2(TW,TH)*.5,t))*.8; }
vec3 tileC(vec2 q,vec3 c){ vec2 i,f=tileAt(q,i),e=min(f,vec2(TW,TH)-f); float m=min(e.x,e.y),r=h21(i+3.1); c*=1.+(r-.55)*VARY; c=mix(c,c*vec3(1.05,.97,.86),step(.8,h21(i+11.))*VARY*5.); vec3 joint=c*vec3(JOINT); return mix(joint,c,smoothstep(.004,.012,m))*(.95+.08*fbm(q*.8)); }
`;
/** 해와 하늘. 앞을 보는 면이 해를 다 받으면 밝기가 꼭 1 이다(칠한 색이 그대로 보인다). amb 는 그늘에 남는 빛, top 보다 앞에는 가릴 것이 없다 */
const day = ({ dir = [-0.62, 0.95, 0.95], face = 'z', amb = [0.36, 0.42, 0.51], size = 0.028, top = 1.7, shade = 'return 1.;' } = {}) => { const l = Math.hypot(...dir); return `
float gobo(vec2 q){ ${shade} }
float sun(vec3 p,vec3 n){ vec3 L=${v3(dir.map((v) => v / l))},a=normalize(cross(L,vec3(.31,1.,.17))),b=cross(L,a); float u=rnd()*6.2831853,r=sqrt(rnd())*${n4(size)}; vec3 l=normalize(L+(a*cos(u)+b*sin(u))*r); float nl=dot(n,l); if(nl<=0.)return 0.;
 vec3 o=p+n*.006; float t=.008; for(int i=min(F,0);i<110;i++){ float h=map(o+l*t).x; if(h<.0007)return 0.; t+=max(h*.95,.004); if(o.${face}+l.${face}*t>${n4(top)})break; } return nl*${n4(l / dir[face === 'z' ? 2 : 1])}*gobo((o+l*((3.-o.z)/l.z)).xy); }
vec3 sky(vec3 rd){ return ${v3(amb)}*mix(.35,1.65,smoothstep(-.55,.55,rd.y)); }
M lit(M m,vec3 p,vec3 n){ m.emit+=m.c*${v3(amb.map((v) => 1 - v))}*sun(p,n); return m; }
M flatM(vec3 c){ M m=mk(c,1.); m.ior=1.0001; return m; }
M gloss(vec3 c,float r){ M m=mk(c,r); m.coat=1.; return m; }
`; };
// 잡티 지우기: 둘레에서 닮은 무늬를 찾아 고르게 섞는다
const CALM = 'vec4 calm(vec2 px){ vec4 c=img(px); vec3 a=vec3(0); float s=0.; for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){ vec2 o=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+o+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 v=img(px+o); float w=exp(-max(d/9.-.0004,0.)/.0006)*v.a; a+=w*v.rgb; s+=w; } return vec4(s>0.?a/s:c.rgb,c.a); }';
const base = { film: 0, exposure: 1, sat: 1.02, bounces: 4, spp: 260, quality: .84, far: 60, step: .9, post: `${CALM} vec4 post(vec4 c,vec2 px){ return calm(px); }` };
/** 벽을 마주 보는 카메라. 장의 너비 100 이 그림의 너비에 꼭 맞는다 */
const front = (w, h) => ({ w, h, cam: [0, -5 * h / w, FAR], at: [0, -5 * h / w, 0], fov: (Math.atan((5 * h) / w / FAR) * 360) / Math.PI });
/** 장에서 (x, y)에 보이는, 벽에서 z 만큼 나온 점의 장면 속 자리 */
const spot = (H, x, y, z) => { const k = (FAR - z) / FAR; return [((x - 50) / 10) * k, (-(H / 2) - (y - H / 2) * k) / 10]; };
/**
 * 간판들: [종류, x0, y0, x1, y1, 앞으로 나온 만큼, 칠한 색, 안쪽 줄 색(없으면 '')]. 돌려주는 값은 map 과 mat 에 넣을 글.
 * 재질 번호는 20 부터 차례로 쓴다.
 */
const signs = (H, list) => {
  const own = list.map(([kind, x0, y0, x1, y1, z, color, line = '']) => {
    const [ax, ay] = spot(H, x0, y0, z), [bx, by] = spot(H, x1, y1, z);
    return { lamp: kind === 'lamp', c: [(ax + bx) / 2, (ay + by) / 2, z / 2 + .02], b: [(bx - ax) / 2, (ay - by) / 2, z / 2 - .02], color: srgb(color), line: line ? srgb(line) : 'vec3(-1.)' };
  }), n = own.length, many = (type, list) => `${type}[${n}](${list.join(',')})`;
  return {
    lib: `const vec3 SC[${n}]=${many('vec3', own.map((o) => v3(o.c)))}; const vec3 SB[${n}]=${many('vec3', own.map((o) => v3(o.b)))}; const float SK[${n}]=${many('float', own.map((o) => (o.lamp ? '1.' : '0.')))};
const vec3 S1[${n}]=${many('vec3', own.map((o) => o.color))}; const vec3 S2[${n}]=${many('vec3', own.map((o) => o.line))};
vec2 board(vec3 p){ float m=1e9; int k=0; for(int i=min(F,0);i<${n};i++){ vec3 e=max(abs(p-SC[i])-SB[i],0.); float l=dot(e,e); if(l<m){ m=l; k=i; } } vec3 q=p-SC[k],b=SB[k]; return vec2(SK[k]>.5?lamp(q,b):panel(q,b),20.+float(k)); }
M boardM(int k,vec3 p,vec3 n){ vec3 q=p-SC[k]; vec2 b=SB[k].xy; float e=min(b.x-abs(q.x),b.y-abs(q.y)); vec3 c=S1[k]; if(S2[k].x>=0.)c=mix(c,S2[k],smoothstep(.006,0.,abs(e-.150)-.016)*step(.5,n.z)); c=old(c,q.xy,b,1.+float(k)*1.37); if(SK[k]<.5)c=chip(c,q.xy,b,1.+float(k));
 if(SK[k]>.5){ if(e<.046)return lit(gloss(vec3(.62,.63,.64),.42),p,n); return lit(gloss(c,.22),p,n); } if(length(vec2(abs(q.xy)-b+.150))<.034)c=mix(c,vec3(.30,.29,.27),.75); return lit(gloss(c,.45),p,n); }`,
    map: 'd=U(d,board(p));', mat: 'if(id>19.5)return boardM(int(id-19.5),p,n);',
  };
};
/** 천막 차양: x0~x1, 벽에 붙은 위 끝 y0, 앞으로 나온 끝 y1, 늘어진 단의 아래 끝 y2, 나온 만큼 z */
const awning = (H, [x0, x1, y0, y1, y2, z], stripe) => {
  const [ax, ay] = spot(H, x0, y0, .05), [bx] = spot(H, x1, y0, .05), [, my] = spot(H, x0, y1, z), [, ly] = spot(H, x0, y2, z), W = stripe / 10;
  return { map: `{ vec3 q=p; float w=.012*sin(q.x*${n4(Math.PI * 2 / W)}+1.2)*smoothstep(${n4(ay)},${n4(my)},q.y); vec2 A=${v2([ay, .05])},B=${v2([my, z])},v=vec2(q.y,q.z-w),pa=v-A,ba=B-A; float t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.),top=length(pa-ba*t)-.014;
  float f=(fract((q.x-${n4(ax)})/${n4(W)})-.5)*${n4(W)},cut=${n4(ly)}+.10-sqrt(max(.0,${n4((W / 2) ** 2)}-f*f))*.62,hang=max(abs(q.z-w-${n4(z)})-.012,max(q.y-${n4(my)},cut-q.y)*.8); float d2=max(min(top,hang),max(${n4(ax)}-q.x,q.x-${n4(bx)})); d=U(d,vec2(d2*.86,5.)); }`,
  color: (c1, c2, hang = '', trim = '') => `if(id<5.5&&id>4.5){ float k=mod(floor((p.x-${n4(ax)})/${n4(W)}),2.); vec3 c=k<.5?${srgb(c1)}:${srgb(c2)}; ${hang ? `if(p.y<${n4(my)}){ float f=(fract((p.x-${n4(ax)})/${n4(W)})-.5)*${n4(W)},cut=${n4(ly)}+.10-sqrt(max(.0,${n4((W / 2) ** 2)}-f*f))*.62; c=p.y<cut+.10?${srgb(trim)}:${srgb(hang)}; }` : ''} c*=.95+.06*fbm(p.xy*vec2(3.,1.2)); c*=.985+.03*vn(p.xy*vec2(90.,90.)); if(abs(p.y-${n4(my)}-.0)<.012)c*=.86; if(p.y>${n4(my)})c*=.84; M m=flatM(c); return lit(m,p,n); }` };
};

// ---------- 표지 ----------
// 앱의 자리는 app/decks/signs.js 의 WALL 과 같다. 16:9 는 위에서 56.25 까지, A4 가로는 70.7 까지 보인다
const WIDE = 1131 / 16, wide = signs(WIDE, [
  ['panel', 3, 2.6, 37, 12.4, .20, NAVY, CREAM], ['lamp', 38.6, 2.6, 77, 12.4, .30, CREAM], ['panel', 3, 14.6, 77, 39.6, .38, PINE, CREAM], ['lamp', 79.4, -4, 91.4, 44, .55, RED],
  ['panel', 3, 42, 33.5, 53.8, .24, YELLOW],
  ['panel', 3, 57.6, 20.4, 68.4, .22, YELLOW], ['panel', 22.2, 57.6, 39.6, 68.4, .30, PINE], ['lamp', 41.4, 57.6, 58.8, 68.4, .24, NAVY], ['panel', 60.6, 57.6, 78, 68.4, .20, CREAM], ['lamp', 79.8, 57.6, 97, 68.4, .30, RED],
]);
const canopy = awning(WIDE, [35.6, 103, 42.4, 48.4, 54.4, 1.0], 3.85);
const POLE = (H, x, y0, y1) => { const [cx, ay] = spot(H, x, y0, .3), [, by] = spot(H, x, y1, .3), c = [cx, (ay + by) / 2, .30], h = (ay - by) / 2; return { map: `{ vec3 q=p-${v3(c)}; d=U(d,vec2(sdCyl(q,.155,${n4(h - .1)},.01),6.)); d=U(d,vec2(min(sdCyl(q-vec3(0,${n4(h - .08)},0),.195,.075,.03),sdCyl(q+vec3(0,${n4(h - .08)},0),.195,.075,.03)),7.)); d=U(d,vec2(length((q-vec3(0,${n4(h)},0))*vec3(1.,1.1,1.))-.13,7.)); d=U(d,vec2(sdBox(q-vec3(0,0,-.2),vec3(.05,${n4(h - .1)},.1),.01),7.)); }`,
  mat: `if(id<6.5&&id>5.5){ vec3 q=p-${v3(c)}; float k=fract(atan(q.x,q.z)/6.2831853+q.y*1.05); vec3 c=k<.22?${srgb(RED)}:k<.5?vec3(.86,.86,.84):k<.72?${srgb(NAVY)}:vec3(.86,.86,.84); return lit(gloss(c,.08),p,n); }
 if(id<7.5&&id>6.5){ M m=mk(vec3(.80,.81,.82),.22); m.metal=1.; return m; }` }; };
const pole = POLE(WIDE, 95.6, 6, 30);
const facade = (parts, extra = '') => `${LIB}${day()}${parts.map((o) => o.lib || '').join('\n')}
vec2 map(vec3 p){ vec2 d=vec2(tiles(p),1.); ${parts.map((o) => o.map).join('\n ')} ${extra} return d; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5){ M m=mk(tileC(p.xy,${srgb(TILE)}),.30); m.coat=1.; return lit(m,p,n); }
 ${parts.map((o) => o.mat).join('\n ')} return lit(flatM(vec3(.5)),p,n); }`;
const cover = { ...base, ...front(1600, 1131), glsl: facade([wide, { map: canopy.map, mat: canopy.color(NAVY, CREAM) }, pole]) };

// 세로로 긴 모양의 표지: 위에서부터 보인다. 정사각형은 100, 4:5 는 125, A4 세로는 141.4, 휴대폰은 177.8 까지
const LONG = 177.8, long = signs(LONG, [
  ['panel', 3, 3, 47, 14.4, .20, NAVY, CREAM], ['lamp', 49, 3, 97, 14.4, .30, CREAM], ['panel', 3, 17, 77, 65, .38, PINE, CREAM], ['lamp', 79.4, 17, 97, 86, .55, RED],
  ['panel', 3, 67.4, 77, 79.4, .24, YELLOW],
  ['panel', 3, 101, 48.6, 121.4, .22, YELLOW], ['lamp', 51.4, 101, 97, 121.4, .30, NAVY],
  ['panel', 3, 125.4, 97, 138, .30, PINE],
  ['panel', 3, 142, 48.6, 174, .22, CREAM], ['lamp', 51.4, 142, 97, 174, .30, RED],
]);
const longCanopy = awning(LONG, [-3, 103, 81.4, 89.4, 97.2, 1.0], 6.63);
const tall = { ...base, ...front(1000, 1778), glsl: facade([long, { map: longCanopy.map, mat: longCanopy.color(NAVY, CREAM) }]) };

// ---------- 세로 간판 다섯: 학교에서 멀수록 길다. 흰 타일 벽에 위에서부터 걸려 내려온다 ----------
const ROW = [[4.2, YELLOW], [23.2, PINE], [42.2, NAVY], [61.2, CREAM], [80.2, RED]], MINUTES = [3, 4, 6, 8, 10], rowEnd = (m) => 14 + 3.3 * m;
const row = signs(WIDE, ROW.map(([x, color], i) => [i === 0 || i === 3 ? 'panel' : 'lamp', x, -6, x + 15.6, rowEnd(MINUTES[i]), [.42, .55, .36, .60, .48][i], color]));
const rowWall = { ...base, ...front(1600, 1131), glsl: `#define TW .2
#define TH .2
#define JOINT .80
#define VARY .075
${facade([row]).replaceAll(srgb(TILE), srgb('#e8e4d8'))}` };

// ---------- 다섯 가게의 물건: 저마다 제 간판의 색을 칠한 방에 놓인다 ----------
/** paper 방의 색, body 물건(q 는 바닥에 닿은 자리가 원점, 높이는 2 안쪽), skin 재질, up 카메라가 보는 높이, near 화면에 담는 높이의 반 */
const thing = (paper, body, skin, { up = .86, near = 1.02, x = 0 } = {}) => ({ ...base, w: 680, h: 680, spp: 420, quality: .84, cam: [0, up + 6.64, 26], at: [0, up, 0], fov: (Math.atan(near / Math.hypot(26, 6.64)) * 360) / Math.PI, glsl: `${LIB}${day({ dir: [-0.55, 1.1, 0.62], face: 'y', top: 3 })}
${body}
vec2 map(vec3 p){ vec2 d=vec2(smin(p.y,p.z+1.7,1.2),0.); vec3 q=p-vec3(${n4(x)},0,0); float o=length(q-vec3(0,.85,0))-1.30; return U(d,o>.2?vec2(o,29.):thing(q)); }
M mat(float id,vec3 p,vec3 n){ if(id<.5)return lit(flatM(${srgb(paper)}),p,n); vec3 q=p-vec3(${n4(x)},0,0); vec3 c=vec3(.5); ${skin} return lit(flatM(c),p,n); }` });
const STEEL = (f, g) => `{ M m=mk(vec3(${f}),.30); m.metal=1.; m.emit=vec3(${g})*sun(p,n); return m; }`;
const loaf = thing(YELLOW, `float slice(vec2 q){ float d=sdBox(vec3(q-vec2(0,.42),0.),vec3(.52,.42,1.),.10); float t=smin(length(q-vec2(-.26,.92))-.32,length(q-vec2(.26,.92))-.32,.12); t=smin(t,length(q-vec2(0.,.98))-.34,.12); return smin(d,t,.06); }
vec2 thing(vec3 p){ p.xz*=rot(-.48); p.y-=.02; float d=slice(p.xy)+.02*vn(p.zy*3.); vec2 w=vec2(d+.05,abs(p.z)-.44+.05); return vec2((min(max(w.x,w.y),0.)+length(max(w,0.))-.05)*.8,30.); }`,
`q.xz*=rot(-.48); float e=-slice(q.xy); vec3 crust=mix(vec3(.46,.17,.035),vec3(.24,.066,.012),smoothstep(.55,1.25,q.y+.25*fbm(q.xz*4.))); vec3 crumb=vec3(.88,.72,.46)*(.86+.20*fbm(q.xy*9.)); crumb*=1.-.13*smoothstep(.58,.72,vn(q.xy*rot(.6)*21.)); c=(q.z>.40&&e>.045)?mix(crust*1.7,crumb,smoothstep(.045,.10,e)):crust;`, { up: .70, near: .98 });
const daisy = thing(PINE, `float bloom(vec3 p,float s,out float mid){ p/=s; mid=(length(p*vec3(1.,1.,1.6)-vec3(0,0,.05))-.115)*.6*s; float a=atan(p.y,p.x),k=PI*2./11.; a=mod(a+k*.5,k)-k*.5; vec2 r=length(p.xy)*vec2(cos(a),sin(a)); vec3 q=vec3(r.x-.27,r.y,p.z+.10*r.x*r.x-.02); return (length(q/vec3(.17,.066,.03))-1.)*.03*s; }
vec2 thing(vec3 p){ vec2 d; vec3 q=p; float r=.30+.10*clamp(q.y/.62,0.,1.); float pot=max(length(q.xz)-r,abs(q.y-.29)-.29)*.9; float rim=sdCyl(q-vec3(0,.59,0),.455,.075,.02); d=vec2(max(min(pot,rim),-sdCyl(q-vec3(0,.68,0),.38,.10,.01)),31.); d=U(d,vec2(sdCyl(q-vec3(0,.57,0),.39,.02,.01),32.));
 vec3 A=vec3(-.32,1.12,.16),B=vec3(.32,1.24,.06),C=vec3(-.02,1.58,-.06); float st=min(min(sdCaps(p,vec3(-.06,.55,0),A,.022),sdCaps(p,vec3(.07,.55,0),B,.022)),sdCaps(p,vec3(0,.55,-.05),C,.022));
 vec3 l=p-vec3(-.34,.78,.10); l.xy*=rot(-.75); st=min(st,(length(l/vec3(.24,.075,.03))-1.)*.03); l=p-vec3(.36,.82,.10); l.xy*=rot(.70); st=min(st,(length(l/vec3(.24,.075,.03))-1.)*.03); d=U(d,vec2(st,33.));
 float m,f; f=bloom(p-A-vec3(0,0,.05),.92,m); d=U(d,vec2(f,34.)); d=U(d,vec2(m,35.)); f=bloom(p-B-vec3(0,0,.05),.84,m); d=U(d,vec2(f,34.)); d=U(d,vec2(m,35.)); f=bloom(p-C-vec3(0,0,.05),.78,m); d=U(d,vec2(f,34.)); d=U(d,vec2(m,35.)); return d; }`,
`c=id<31.5?vec3(.56,.185,.075)*(.92+.14*fbm(q.xy*5.)):id<32.5?vec3(.05,.028,.016):id<33.5?vec3(.16,.34,.06):id<34.5?vec3(.90,.88,.82):vec3(.92,.52,.03)*(.8+.3*vn(q.xy*60.));`, { up: .98, near: 1.30 });
const iron = thing(NAVY, `vec2 thing(vec3 p){ p.xz*=rot(.34); p.x-=.04; float hw=.33*sqrt(clamp((p.x+.78)/.72,0.,1.)); hw=mix(hw,.33,step(-.06,p.x)); float plan=max(abs(p.z)-hw,max(-p.x-.78,p.x-.66)); vec2 d=vec2(max(plan,abs(p.y-.055)-.045)*.7-.008,36.);
 float top=mix(.20,.56,smoothstep(-.75,.35,p.x)),in2=max(abs(p.z)-hw*(1.02-.42*smoothstep(.1,.6,p.y))+.02,max(-p.x-.74,p.x-.63+.16*(p.y-.1))); d=U(d,vec2(smax(in2,max(p.y-top,.115-p.y),.05)*.6,37.));
 float h=sdCaps(p,vec3(-.22,.40,0),vec3(-.16,.82,0),.062); h=smin(h,sdCaps(p,vec3(-.16,.86,0),vec3(.50,.90,0),.075),.08); h=smin(h,sdCaps(p,vec3(.50,.90,0),vec3(.50,.46,0),.066),.08); d=U(d,vec2(h*.9,38.)); d=U(d,vec2(length(p-vec3(-.36,.42,0.))-.085,39.)); return d; }`,
`if(id<36.5)${STEEL(.74, .12)} return lit(gloss(id<37.5?${srgb(CREAM)}:id<38.5?${srgb(RED)}:${srgb(YELLOW)},.2),p,n);`, { up: .50, near: .98 });
const camera = thing(CREAM, `vec2 thing(vec3 p){ p.xz*=rot(-.36); vec3 q=p-vec3(0,.385,0); vec2 d=vec2(sdBox(q,vec3(.76,.24,.23),.03),40.); d=U(d,vec2(min(sdBox(q-vec3(0,.33,0),vec3(.76,.105,.23),.045),sdBox(q+vec3(0,.30,0),vec3(.76,.07,.23),.03)),41.)); d=U(d,vec2(sdBox(q-vec3(.02,.50,0),vec3(.24,.10,.19),.05),41.)); d=U(d,vec2(sdCyl(q-vec3(-.54,.47,0),.085,.05,.015),41.)); d=U(d,vec2(sdCyl(q-vec3(.52,.47,0),.13,.04,.012),41.));
 vec3 l=(q-vec3(.02,.01,.36)).xzy; float ring=max(sdCyl(l,.37,.16,.02),-sdCyl(l-vec3(0,.16,0),.295,.10,.01)); d=U(d,vec2(ring,42.)); d=U(d,vec2(max(length(l+vec3(0,.52,0))-.62,length(l.xz)-.30),43.)); d=U(d,vec2(sdBox(q-vec3(.02,.50,.185),vec3(.15,.05,.02),.01),43.)); d=U(d,vec2(sdBox(q-vec3(-.55,.18,.235),vec3(.07,.045,.012),.01),44.)); return d; }`,
`if(id<40.5)return lit(mk(vec3(.030,.028,.028)*(.7+.7*vn(q.xy*70.)),.5),p,n); if(id<41.5)${STEEL(.70, .10)} if(id<42.5)return lit(gloss(vec3(.022),.3),p,n); if(id<43.5)return lit(gloss(vec3(.012,.018,.045),.03),p,n); return lit(gloss(${srgb(RED)},.2),p,n);`, { up: .44, near: .98 });
const wheel = thing(RED, `vec2 thing(vec3 p){ p.y-=.86; p.xz*=rot(.52); float r=length(p.xy); vec2 d=vec2(length(vec2(r-.80,p.z))-.058,45.); d=U(d,vec2(sdBox(vec3(r-.722,p.z,0.),vec3(.026,.032,1.),.01),46.)); float a=atan(p.y,p.x),k=PI*2./20.,i=floor(a/k); a=mod(a,k)-k*.5; vec2 s=r*vec2(cos(a),sin(a)); float z=.05*(mod(i,2.)*2.-1.)*(1.-r/.72); d=U(d,vec2(max(length(vec2(s.y,p.z-z))-.0085,r-.72)*.9,46.)); d=U(d,vec2(sdCyl(p.xzy,.062,.085,.012),46.)); d=U(d,vec2(sdCaps(p,vec3(0,0,-.15),vec3(0,0,.15),.022),46.)); return d; }`,
`if(id<45.5)return lit(mk(vec3(.020,.019,.019),.5),p,n); ${STEEL(.86, .16)}`, { up: .84, near: 1.02 });

// ---------- 바탕이 투명한 그림 ----------
/** 벽에 진 그늘만 남기고 벽은 비운다. sil(q) 는 장의 자리에서 잰, 물건의 앞모습까지의 거리(안이 음수) */
const LIT = 0.6, lift = (sil) => `${CALM}
float box2(vec2 q,vec4 r,float k){ vec2 c=(r.xy+r.zw)*.5,b=(r.zw-r.xy)*.5-k; vec2 d=abs(q-c)-b; return length(max(d,0.))+min(max(d.x,d.y),0.)-k; }
float seg2(vec2 q,vec2 a,vec2 b){ vec2 u=q-a,v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.)); }
float sil(vec2 q){ ${sil} }
vec4 post(vec4 c,vec2 px){ c=calm(px); vec2 q=vec2(px.x,R.y-px.y)*100./R.x; float u=100./R.x,m=smoothstep(.4*u,-.6*u,sil(q)+.7*u); float a=clamp((1.-dot(c.rgb,vec3(.3,.6,.1))/${n4(LIT ** (1 / 2.2))}-.02)*1.04,0.,.8); return vec4(mix(vec3(.03,.035,.075),c.rgb,step(.004,m)),max(m,a)); }`;
const PLAIN = `if(id<1.5)return lit(flatM(vec3(${LIT})),p,n);`;

// 빵집의 차양: 앞에 늘어진 넓은 단에 제목을 쓴다(장의 y 8 부터 18 까지)
const HOOD = 36, HZ = .62, hoodAt = [-14, 116, -4, 8, 21, HZ], hood = awning(HOOD, hoodAt, 7.744), [hx] = spot(HOOD, -14, -4, .05), [, hy] = spot(HOOD, 0, 21, HZ);
const shade = { ...base, cut: true, ...front(1600, 576), glsl: `${LIB}${day()}
vec2 map(vec3 p){ vec2 d=vec2(p.z,1.); ${hood.map} return d; }
M mat(float id,vec3 p,vec3 n){ ${PLAIN} ${hood.color(RED, CREAM, CREAM, RED)} return lit(flatM(vec3(.5)),p,n); }`,
post: lift(`float k=${n4((FAR - HZ) / FAR)},x=(q.x-50.)*.1*k,f=(fract((x-${n4(hx)})/.7744)-.5)*.7744,cut=${n4(hy)}+.10-sqrt(max(0.,.14993-f*f))*.62; return q.y-${n4(HOOD / 2)}+(cut*10.+${n4(HOOD / 2)})/k;`) };

// 문에 거는 팻말 둘: 못 하나에 끈으로 걸었다
const TAGS = [[4.5, 13, 47.5, 49.4, CREAM, RED], [52.5, 16.4, 95.5, 52.8, YELLOW, NAVY]], TH = 56.25;
const tag = TAGS.map(([x0, y0, x1, y1, color, line], i) => { const z = .17, [ax, ay] = spot(TH, x0, y0, z), [bx, by] = spot(TH, x1, y1, z), nail = spot(TH, (x0 + x1) / 2, y0 - 9.4, .24), l = spot(TH, x0 + 5, y0 + 2.2, z), r = spot(TH, x1 - 5, y0 + 2.2, z);
  return { map: `{ vec3 q=p-${v3([(ax + bx) / 2, (ay + by) / 2, .10])}; float k=sdBox(q,${v3([(bx - ax) / 2, (ay - by) / 2, .062])},.05); vec2 b=${v2([(bx - ax) / 2, (ay - by) / 2])}-.24; float c=length(max(abs(q.xy)-b,0.))-.24; k=max(sdBox(vec3(max(abs(q.xy)-b,0.),q.z),vec3(.24,.24,.062),.02),c); d=U(d,vec2(k,${40 + i * 5}.));
  float s=min(sdCaps(p,vec3(${n4(l[0])},${n4(l[1])},.17),vec3(${n4(nail[0])},${n4(nail[1])},.20),.020),sdCaps(p,vec3(${n4(r[0])},${n4(r[1])},.17),vec3(${n4(nail[0])},${n4(nail[1])},.20),.020)); d=U(d,vec2(s,${41 + i * 5}.)); d=U(d,vec2(min(sdCyl((p-vec3(${n4(nail[0])},${n4(nail[1])},.13)).xzy,.034,.13,.01),sdCyl((p-vec3(${n4(nail[0])},${n4(nail[1])},.26)).xzy,.075,.018,.012)),${42 + i * 5}.));
  d=U(d,vec2(min(length((p-vec3(${n4(l[0])},${n4(l[1])},.165))*vec3(1,1,2.))-.055,length((p-vec3(${n4(r[0])},${n4(r[1])},.165))*vec3(1,1,2.))-.055)*.5,${42 + i * 5}.)); }`,
  mat: `if(id>${39 + i * 5}.5&&id<${40 + i * 5}.5){ vec2 q=p.xy-${v2([(ax + bx) / 2, (ay + by) / 2])},b=${v2([(bx - ax) / 2, (ay - by) / 2])},e2=abs(q)-b+.24; float e=-(length(max(e2,0.))+min(max(e2.x,e2.y),0.)-.24); vec3 c=${srgb(color)}; c=mix(c,${srgb(line)},smoothstep(.008,0.,abs(e-.115)-.032)*step(.5,n.z)); c=old(c,q,b,${n4(2.3 + i * 3.1)}); c=chip(c,q,b+.03,${n4(4.1 + i)}); return lit(gloss(c,.25),p,n); } if(id>${40 + i * 5}.5&&id<${41 + i * 5}.5)return lit(flatM(vec3(.60,.52,.38)*(.7+.5*step(.5,fract(p.x*18.+p.y*18.)))),p,n); if(id>${41 + i * 5}.5&&id<${42 + i * 5}.5)return lit(gloss(vec3(.45,.44,.42),.3),p,n);`,
  sil: `m=min(m,box2(q,vec4(${x0},${y0},${x1},${y1}),2.4)); m=min(m,seg2(q,vec2(${x0 + 5},${n4(y0 + 2.2)}),vec2(${(x0 + x1) / 2},${n4(y0 - 9.4)}))-.2); m=min(m,seg2(q,vec2(${x1 - 5},${n4(y0 + 2.2)}),vec2(${(x0 + x1) / 2},${n4(y0 - 9.4)}))-.2); m=min(m,length(q-vec2(${(x0 + x1) / 2},${n4(y0 - 9.4)}))-.74);` }; });
const tags = { ...base, cut: true, ...front(1600, 900), glsl: `${LIB}${day({ top: .6 })}
vec2 map(vec3 p){ vec2 d=vec2(p.z,1.); ${tag.map((o) => o.map).join('\n ')} return d; }
M mat(float id,vec3 p,vec3 n){ ${PLAIN} ${tag.map((o) => o.mat).join('\n ')} return lit(flatM(vec3(.5)),p,n); }`, post: lift(`float m=1e3; ${tag.map((o) => o.sil).join(' ')} return m;`) };

// ---------- 갓 구운 빵: 줄마다 다른 빵이 판 위에 빼곡하다 ----------
const buns = { ...base, w: 1200, h: 900, quality: .84, cam: [2.6, 7.4, 7.2], at: [.25, .1, .1], fov: 23, apert: .05, focus: 10.2, step: .8, glsl: `${LIB}${day({ dir: [-0.9, 1.0, -0.25], face: 'y', top: 1.2, size: .06, amb: [.34, .33, .34] })}
#define PX 1.16
#define PZ 1.10
vec2 cell(vec2 q,out vec2 i){ i.y=floor(q.y/PZ+.5); q.x+=mod(i.y,2.)*PX*.5; i.x=floor(q.x/PX+.5); return q-vec2(i.x,i.y)*vec2(PX,PZ); }
float bun(vec3 q,vec2 i){ float s=.95+.09*h21(i+2.); q.xz+=(vec2(h21(i),h21(i+9.))-.5)*.05; float kind=mod(i.y+30.,3.); q.y-=.20; float low=q.y<0.?1.9:1.; float d=(length(vec3(q.x,q.y*low*1.30,q.z))-.50*s)*.62; if(kind>.5&&kind<1.5){ vec2 g=q.xz*7.; float cr=abs(vn(g+vec2(i)*5.)-.5)*2.; d-=(.030*smoothstep(.02,.55,cr)+.010*vn(q.xz*22.))*smoothstep(-.02,.26,q.y); d*=.62; } else if(kind>1.5){ float a=atan(q.z,q.x)+h21(i+4.)*6.; float r=length(q.xz); d+=.030*smoothstep(.05,.0,abs(fract(a/6.2831853*5.+r*.55)-.5)*r*1.2)*smoothstep(.02,.2,r)*smoothstep(.50,.30,r)*step(0.,q.y); } return d; }
vec2 map(vec3 p){ vec2 i,f=cell(p.xz,i); float g=p.y-.004*vn(p.xz*5.); vec2 d=vec2(g,1.); vec3 q=vec3(f.x,p.y,f.y); if(p.y>.9)return vec2(p.y-.8,1.); float e=max(min(PX*.5-abs(f.x),PZ*.5-abs(f.y)),0.)+.012; return U(d,vec2(min(bun(q,i),e),2.)); }
M mat(float id,vec3 p,vec3 n){ if(id<1.5)return lit(flatM(vec3(.62,.54,.42)*(.9+.12*fbm(p.xz*3.))),p,n); vec2 i,f=cell(p.xz,i); f+=(vec2(h21(i),h21(i+9.))-.5)*.05; float kind=mod(i.y+30.,3.),r=length(f),t=smoothstep(.02,.62,p.y+.10*fbm(p.xz*4.)); t*=.86+.24*h21(i+5.);
 vec3 c=mix(vec3(.80,.50,.20),vec3(.44,.145,.026),smoothstep(.25,.95,t)); c=mix(c,vec3(.24,.062,.012),smoothstep(.8,1.12,t)*.8);
 if(kind<.5){ vec2 g=f*rot(h21(i)*6.)*17.,j=floor(g); vec2 k=fract(g)-.5; float h=h21(j+i*13.); k-=(vec2(h21(j+i*5.+3.),h21(j+i*7.+8.))-.5)*.42; float se=smoothstep(.27,.20,length(k*rot(h*6.)*vec2(1.,1.8)))*step(h,.80)*smoothstep(.19,.13,r+.05*h); c=mix(c,vec3(.022,.018,.016),se*.95); return lit(gloss(c,.20),p,n); }
 if(kind<1.5){ float cr=abs(vn(f*7.+vec2(i)*5.)-.5)*2.; c=mix(vec3(.50,.20,.045),vec3(.80,.47,.155),smoothstep(.02,.4,cr))*(.80+.32*vn(f*30.)); c=mix(vec3(.80,.50,.20),c,smoothstep(.05,.3,p.y)); return lit(flatM(c),p,n); }
 float a=atan(f.y,f.x)+h21(i+4.)*6.; float g=smoothstep(.05,.0,abs(fract(a/6.2831853*5.+r*.55)-.5)*r*1.2)*smoothstep(.02,.2,r)*smoothstep(.5,.3,r); c=mix(c,vec3(.86,.60,.28),g*.8); return lit(gloss(c,.24),p,n); }` };

// ---------- 밤: 갓등 셋이 간판을 비춘다. 아래는 고른 밤빛으로 이어진다 ----------
const NIGHT = '#0b1430', LZ = 1.9, nightSign = signs(WIDE, [['panel', 6, 14.6, 94, 43.4, .34, CREAM, PINE]]), LAMPS = [20, 50, 80].map((x) => spot(WIDE, x, 5.4, LZ));
const night = { ...base, ...front(1600, 1131), spp: 420, glsl: `${LIB}${nightSign.lib}
const vec3 LP[3]=vec3[3](${LAMPS.map(([x, y]) => v3([x, y, LZ])).join(',')});
const vec3 AX=normalize(vec3(0.,-1.,-.88));
vec3 lampL(vec3 p,vec3 n){ int k=int(rnd()*2.999); vec3 o=p+n*.006,j=(vec3(rnd(),rnd(),rnd())-.5)*.62,v=LP[k]+AX*.16+j-o; float l=length(v); v/=l; float nl=dot(n,v); if(nl<=0.)return vec3(0); float cone=smoothstep(.42,.80,dot(-v,AX)); if(cone<=0.)return vec3(0); float t=.008; for(int i=min(F,0);i<70;i++){ float h=map(o+v*t).x; if(h<.0007)return vec3(0); t+=max(h*.95,.006); if(t>l-.12)break; } return vec3(1.,.83,.57)*(3.*3.9*nl*cone/(l*l))*(1.+1.5*smoothstep(-1.7,-4.4,p.y)*step(-4.36,p.y)*step(.2,p.z)); }
vec3 sky(vec3 rd){ return vec3(.016,.030,.082)*mix(.5,1.5,smoothstep(-.5,.5,rd.y)); }
M lit(M m,vec3 p,vec3 n){ m.emit+=m.c*lampL(p,n); return m; }
M flatM(vec3 c){ M m=mk(c,1.); m.ior=1.0001; return m; }
M gloss(vec3 c,float r){ return mk(c,.9); }
`.replace(nightSign.lib, '') + `${nightSign.lib}
vec2 map(vec3 p){ vec2 d=vec2(tiles(p),1.); d=U(d,board(p)); vec3 q=p; float k=clamp(floor((q.x+4.5)/3.),0.,2.); q-=vec3(-3.*${n4(-LAMPS[0][0] / 3)}+k*${n4(-LAMPS[0][0])},LP[0].y,${n4(LZ)}); q.yz*=rot(-.72);
 float dome=max(abs(length((q-vec3(0,-.12,0))*vec3(1.,1.15,1.))-.34)-.012,-q.y-.10); d=U(d,vec2(dome*.85,3.)); d=U(d,vec2(length(q-vec3(0,.02,0))-.12,4.)); d=U(d,vec2(sdCyl(q-vec3(0,.24,0),.075,.09,.02),3.));
 vec3 g=p-vec3(-3.*${n4(-LAMPS[0][0] / 3)}+k*${n4(-LAMPS[0][0])},LP[0].y,0.); float arm=min(sdCaps(g,vec3(0,.10,.0),vec3(0,.42,.55),.032),sdCaps(g,vec3(0,.42,.55),vec3(0,.30,${n4(LZ + .16)}),.032)); d=U(d,vec2(min(arm,sdCyl((g-vec3(0,.10,.02)).xzy,.12,.03,.01)),3.)); return d; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5){ return lit(flatM(tileC(p.xy,vec3(.42,.44,.47))),p,n); } if(id<3.5){ M m=lit(mk(${srgb(RED)},.9),p,n); m.emit+=m.c*vec3(.10,.13,.24)*(.5+.9*max(dot(n,normalize(vec3(-.5,.7,.6))),0.)); return m; } if(id<4.5){ M m=mk(vec3(1),1.); m.emit=vec3(1.,.86,.60)*3.; return m; } ${nightSign.mat} return lit(flatM(vec3(.5)),p,n); }`,
post: `${CALM} vec4 post(vec4 c,vec2 px){ c=calm(px); float y=(1.-px.y/R.y)*70.69; c.rgb=mix(c.rgb,vec3(${[1, 3, 5].map((i) => n4(parseInt(NIGHT.slice(i, i + 2), 16) / 255)).join(',')}),smoothstep(44.,56.,y)); return c; }` };

// ---------- 셔터를 내린 가게와 글자 없는 간판. 셔터의 살 하나는 장의 2.2 이고 31 부터 시작한다 ----------
const blank = signs(WIDE, [['lamp', 5, 4, 95, 25, .62, '#fbf8ef']]);
const shutter = { ...base, ...front(1600, 1131), glsl: `${LIB}${day()}${blank.lib}
vec2 map(vec3 p){ float y=(-3.1-p.y)/.22,f=fract(y)-.5,s=step(0.,y); float h=.055*sqrt(max(0.,1.-f*f*3.6))-.022*smoothstep(.40,.5,abs(f)); vec2 d=vec2((p.z-h*s)*.72,2.); d=U(d,vec2(sdBox(p-vec3(0,-1.0,0),vec3(6.,1.96,.26),.03),3.)); d=U(d,vec2(sdBox(p-vec3(0,-3.02,.0),vec3(6.,.09,.34),.02),4.)); return U(d,board(p)); }
M mat(float id,vec3 p,vec3 n){ if(id<2.5){ float y=(-3.1-p.y)/.22; vec3 c=${srgb('#8fb0ac')}*(.94+.10*h21(vec2(floor(y),3.))); c*=1.-.20*smoothstep(.5,.8,fbm(vec2(p.x*5.,p.y*.5))); c=mix(c,vec3(.30,.15,.07),smoothstep(.74,.86,fbm(p.xy*vec2(3.,5.)+9.)+.25*smoothstep(.36,.5,abs(fract(y)-.5)))*.55); return lit(mk(c,.55),p,n); } if(id<3.5)return lit(mk(tileC(p.xy,${srgb(TILE)}),.4),p,n); if(id<4.5)return lit(gloss(${srgb('#6f8f8c')},.4),p,n); ${blank.mat} return lit(flatM(vec3(.5)),p,n); }` };

export default { 'signs-cover': cover, 'signs-tall': tall, 'signs-row': rowWall, 'signs-loaf': loaf, 'signs-daisy': daisy, 'signs-iron': iron, 'signs-camera': camera, 'signs-wheel': wheel, 'signs-shade': shade, 'signs-tags': tags, 'signs-buns': buns, 'signs-night': night, 'signs-shutter': shutter };
