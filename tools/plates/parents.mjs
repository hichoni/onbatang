// '첫 모임' 벌의 그림: 색칠한 나무 블록으로 만든 학교와 마을, 아침 창가의 새싹, 신발장, 실 전화기, 우산꽂이, 실내화 주머니, 저녁의 학교.
// 나뭇결은 조각마다 제자리 좌표(Q)로 칠해서 조각을 돌려도 결이 따라간다. 해는 mat 안에서 바로 셈한다(그림자에 얼룩이 적다).
const f = (v) => { const t = (+v).toFixed(4); return t.replace(/0+$/, '').replace(/\.$/, '.0'); };
const v3 = (p) => `vec3(${p.map(f).join(',')})`;
const rgb = (hex) => `srgb(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16))).join(',')})`;
const C = { milk: '#f3ecdd', mustard: '#dd9a1a', sky: '#7fb6dc', navy: '#1d2f5c', white: '#f3ede0', wood: ['#e6be8c', '#b98350'], maple: ['#f0d5a8', '#cda06a'] };

const LIB = `
vec2 map(vec3 p);
bool first=true;                       // 눈에서 바로 나간 빛인가(오려 낸 그림에서 벽과 바닥만 감춘다)
vec3 Q; float K,Y;                     // 가장 가까운 조각의 제자리 좌표, 씨앗, 돌린 각
#define SEE if(distance(p,camP)<.4)first=true;
void put(inout vec2 d,float v,float id,vec3 q,float k,float y){ if(v<d.x){ d=vec2(v,id); Q=q; K=k; Y=y; } }
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
// 지붕: 밑변의 반 w, 높이 h, 길이의 반 l(z 쪽)
float gable(vec3 p,float w,float h,float l,float e){ vec2 n=normalize(vec2(h,w)); return extr(max(dot(vec2(abs(p.x),p.y),n)-w*n.x,-p.y),p.z,l,e); }
float vis(vec3 ro,vec3 rd){ float t=.015; for(int i=0;i<100;i++){ float h=map(ro+rd*t).x; if(h<.0007)return 0.; t+=h*.95; if(t>14.)break; } return 1.; }
vec2 disk(){ float a=rnd()*6.2831853,q=sqrt(rnd()); return q*vec2(cos(a),sin(a)); }
// 나뭇결: x 나이테, y 가는 결, z 짧은 점무늬. 결은 x 를 따라 흐른다
vec3 grain(vec3 q,float k){ q+=vec3(h21(vec2(k,1.3))*7.,h21(vec2(k,2.1))*1.6+.5,h21(vec2(k,3.7))*1.6+.3); float w=vn(vec2(q.x*.8,q.y*1.4+q.z*1.1))*.5+vn(vec2(q.x*2.2,q.y*5.+q.z*4.))*.07; float r=length(q.yz*vec2(1.,.75))+w; float g=fract(r*6.); g=smoothstep(0.,.8,g)*(1.-smoothstep(.86,1.,g)); return vec3(g,vn(vec2(q.x*5.,(q.y+q.z*1.31)*95.)),smoothstep(.7,.86,vn(vec2(q.x*11.,(q.y-q.z*.83)*80.+31.)))); }
M woodSkin(vec3 light,vec3 dark,vec3 q,float k){ vec3 g=grain(q,k); vec3 c=mix(light,dark,g.x*.42+.1*h21(vec2(k,9.))); c*=.93+.12*g.y; c=mix(c,dark*.72,g.z*.3); return mk(c,.62); }
// 칠한 나무: 칠 아래로 결이 비치고, 모서리는 닳아 나무색이 조금 드러난다
M paintSkin(vec3 c,vec3 q,float k,float edge){ vec3 g=grain(q,k); vec3 o=c*(.94+.07*g.y+.045*g.x); float wear=edge*smoothstep(.30,.62,vn(q.xy*9.+q.z*7.+k*3.)+.12*g.y); return mk(mix(o,srgb(214.,172.,122.),wear*.85),.55); }
// 재질 번호: 1 바닥과 벽, 2 너도밤나무, 3 겨자, 4 하늘, 5 남색, 6 흰 칠, 7 창, 8 연한 단풍나무, 8.4 모서리가 닳지 않은 흰 칠(둥근 것과 지붕)
M blocks(float id,vec3 n,vec3 q,float k,float y){ vec3 N=n; N.xz*=rot(y); vec3 a=abs(N); float e=smoothstep(.985,.80,max(a.x,max(a.y,a.z)));
 if(id<2.5) return woodSkin(${rgb(C.wood[0])},${rgb(C.wood[1])},q,k);
 if(id>8.2&&id<8.6) return paintSkin(${rgb(C.white)},q,k,0.);
 if(id>7.5) return woodSkin(${rgb(C.maple[0])},${rgb(C.maple[1])},q,k);
 if(id>6.5) return mk(${rgb(C.navy)}*(.9+.2*vn(q.xy*40.)),.35);
 vec3 c=id<3.5?${rgb(C.mustard)}:id<4.5?${rgb(C.sky)}:id<5.5?${rgb(C.navy)}:${rgb(C.white)};
 return paintSkin(c,q,k,id>5.5?e:0.); }
`;
/** 해: 방향, 색과 세기. gate 는 GLSL(점 p, 빛 쪽 l 을 보고 g 를 줄인다). thin 은 빛이 비치는 얇은 재질의 번호 */
const sun = ({ dir, col, size = 0.02, gate = '', thin = 0 }) => `
vec3 direct(vec3 p,vec3 n){ vec3 L=normalize(${v3(dir)}); vec2 j=disk(); vec3 T=normalize(cross(L,vec3(0,1,0))),B=cross(T,L); vec3 l=normalize(L+(T*j.x+B*j.y)*${f(size)}); float nl=dot(n,l); if(nl<=0.)return vec3(0); float g=1.; ${gate} if(g<=0.)return vec3(0); return ${v3(col)}*g*nl*vis(p+n*.012,l); }
M mat(float id,vec3 p,vec3 n){ vec3 q=Q; float k=K,y=Y; M m=skin(id,p,n,q,k,y); ${thin ? `vec3 e; if(id==${f(thin)}&&rnd()<.5) e=direct(p-n*.07,-n)*m.c*vec3(1.7,1.8,.7); else e=direct(p,n)*m.c*(id==${f(thin)}?2.:1.); m.emit+=e;` : 'm.emit+=m.c*direct(p,n);'} first=false; return m; }
`;

// ---------- 마을을 짓는 도구: 조각 목록 → 셰이더의 배열 ----------
const PAINTS = { ground: 1, wood: 2, mustard: 3, sky: 4, navy: 5, white: 6, glass: 7, maple: 8, ivory: 8.4 };
const KIND = { box: 0, gable: 1, gablex: 2, cyl: 3, disc: 4, cone: 5, caps: 6, wheel: 7, hole: 8, arch: 9, round: 10 };
let seed = 0;
/** 조각 하나: 종류, 재질, 가운데 [x,y,z], 크기 [a,b,c,d], 둥글림 e */
const piece = (kind, m, c, s, e = 0.02, up = 0) => ({ a: [...c, e], b: [...s, 0, 0, 0].slice(0, 4), c: [KIND[kind], kind === 'hole' ? m : PAINTS[m] || 0, ++seed, up] });
const box = (x, y, z, w, h, l, m, e = 0.028, up = 0) => piece('box', m, [x, y + h / 2, z], [w / 2, h / 2, l / 2], e, up);
const roof = (x, y, z, w, h, l, m, along = 'z') => piece(along === 'x' ? 'gablex' : 'gable', m, [x, y, z], [w / 2, h, l / 2], 0.022);
const cyl = (x, y, z, r, h, m, e = 0.02) => piece('cyl', m, [x, y + h / 2, z], [r, h / 2], e, 1);
/** 바로 앞 조각의 앞면에 판 네모 구멍들: 가운데 (x, y), 크기, 칸 수 nx × ny, 사이 dx · dy */
const holes = (x, y, z, w, h, nx = 1, ny = 1, dx = 1, dy = 1) => piece('hole', nx, [x, y, z], [w / 2, h / 2, dx, dy], ny);
const group = (at, yaw, r, cy, pieces) => ({ at, yaw, r, cy, pieces });

const house = ({ at, yaw = 0, w = 1, h = 1, l = 0.9, body = 'wood', top = 'mustard', rise = 0.5, along = 'z', win, door, chimney }) => {
  const z = l / 2;
  return group(at, yaw, Math.hypot(Math.max(w, l) * 0.78, (h + rise) / 2) + 0.12, (h + rise) / 2, [
    box(0, 0, 0, w, h, l, body), ...(win ? [holes(win[0], win[1], z, ...win.slice(2))] : []), ...(door ? [holes(door[0], door[2] / 2, z, door[1], door[2])] : []),
    box(0, 0.06, z - 0.07, w - 0.1, h - 0.12, 0.05, 'glass', 0.004), ...(door ? [box(door[0], 0, z - 0.066, door[1] - 0.01, door[2], 0.05, door[3], 0.004, 1)] : []),
    roof(0, h + 0.005, 0, (along === 'x' ? l : w) + 0.2, rise, (along === 'x' ? w : l) + 0.14, top, along),
    ...(chimney ? [box(chimney[0], h + chimney[1], chimney[2], 0.17, 0.42, 0.17, 'white')] : []),
  ]);
};
const tree = ({ at, kind = 'cone', h = 1.6, r = 0.42, stem = 0.34, m = 'sky' }) => group(at, 0, Math.hypot(r, h / 2) + 0.1, h / 2, [
  kind === 'cone' ? piece('cone', m, [0, stem, 0], [r, 0.035, h - stem - 0.05], 0.03, 1) : piece('caps', m, [0, (stem + h) / 2, 0], [r, Math.max(0, (h - stem) / 2 - r)], 0, 1),
  cyl(0, 0, 0, 0.075, stem + 0.2, 'wood'), cyl(0, 0, 0, 0.2, 0.07, 'wood'),
]);
/** 통학 버스 */
const bus = ({ at, yaw = 0, body = 'mustard', glass = 'white' }) => group(at, yaw, 1.0, 0.4, [
  box(0, 0.16, 0, 1.5, 0.58, 0.58, body, 0.08), holes(-0.02, 0.54, 0.29, 0.25, 0.2, 4, 1, 0.33),
  box(-0.02, 0.42, 0.21, 1.3, 0.24, 0.05, glass, 0.004),
  ...[-0.44, 0.44].flatMap((x) => [piece('wheel', 'navy', [x, 0.17, 0], [0.17, 0.055, 0.29], 0.025), piece('wheel', 'wood', [x, 0.17, 0], [0.065, 0.03, 0.34], 0.012)]),
]);
/** 학교: 시계탑과 양쪽 날개(창은 넷씩 두 줄) */
const school = ({ at, yaw = 0, wide = 2.3 }) => {
  const TW = 1.1, TH = 2.95, l = 0.95, H = 1.5, tz = 0.1, tf = tz + (l + 0.12) / 2;
  const wing = (x) => [box(x, 0, 0, wide, H, l, 'maple'), holes(x, 0.76, l / 2, 0.27, 0.34, 4, 2, 0.53, 0.62), box(x, 0.28, l / 2 - 0.07, wide - 0.1, 1.0, 0.05, 'glass', 0.004), roof(x, H + 0.005, 0, l + 0.24, 0.52, wide + 0.1, 'sky', 'x')];
  return group(at, yaw, Math.hypot(wide + TW / 2, 2.2) + 0.2, 1.8, [
    ...wing(-TW / 2 - wide / 2), ...wing(TW / 2 + wide / 2),
    box(0, 0, tz, TW, TH, l + 0.12, 'white', 0.028, 1), piece('arch', '', [0, 0.54, tf], [0.28, 0.12], 0), piece('round', '', [0, 2.28, tf], [0.33, 0.05], 0), holes(0, 1.4, tf, 0.3, 0.38),
    box(0, 0, tf - 0.125, 0.62, 0.9, 0.05, 'navy', 0.004, 1), box(0, 1.18, tf - 0.07, 0.36, 0.44, 0.05, 'glass', 0.004),
    piece('disc', 'sky', [0, 2.28, tf - 0.035], [0.322, 0.02], 0.006),
    // 시계는 숫자 없이 바늘 둘(9시)
    box(0, 2.25, tf - 0.006, 0.036, 0.26, 0.02, 'navy', 0.006), box(-0.075, 2.262, tf - 0.006, 0.18, 0.036, 0.02, 'navy', 0.006), piece('disc', 'navy', [0, 2.28, tf], [0.034, 0.018], 0.006),
    roof(0, TH + 0.005, tz, TW + 0.26, 0.78, l + 0.3, 'mustard'),
    cyl(0, TH + 0.7, tz, 0.022, 0.66, 'wood', 0.008), box(0.2, TH + 1.12, tz, 0.38, 0.2, 0.026, 'sky', 0.008),
  ]);
};
/**
 * 마을 전체를 재는 함수 void town(vec3 p, inout vec2 d).
 * 고리를 한 겹으로 두어야 셰이더가 빨리 준비된다: 무리마다 머리 조각(종류 20)을 앞에 두고, 멀면 다음 무리의 번호로 건너뛴다. 구멍은 바로 앞 조각을 판다.
 */
const town = (groups) => {
  const all = []; for (const g of groups) { all.push({ a: [...g.at, 0], b: [g.r, g.cy, g.yaw, 0], c: [20, all.length + 1 + g.pieces.length, 0, 0] }, ...g.pieces); }
  const arr = (n, key) => `const vec4 ${n}[${all.length}]=vec4[${all.length}](${all.map((x) => `vec4(${x[key].map(f)})`)});`;
  return `${arr('PA', 'a')}\n${arr('PB', 'b')}\n${arr('PC', 'c')}
void town(vec3 p,inout vec2 d){ int i=0; vec3 q=p,qq=p; float v=1e5,id=0.,k=0.,yy=0.,ky=0.; for(int n=0;n<${all.length};n++){ if(i>=${all.length})break; vec4 a=PA[i],s=PB[i],c=PC[i]; int ty=int(c.x+.5); i++;
 if(ty>19){ vec3 o=p-a.xyz; if(length(o-vec3(0,s.y,0))-s.x<d.x){ q=o; q.xz*=rot(s.z); yy=s.z; } else i=int(c.y+.5); }
 else { vec3 u=q-a.xyz;
  if(ty>7){ vec2 m=vec2(c.y,a.w),h=mod(m+1.,2.)*.5; vec2 w=u.xy-s.zw*clamp(floor(u.xy/s.zw+.5-h)+h,-(m-1.)*.5,(m-1.)*.5); float o=ty==8?sdBox(vec3(w,u.z),vec3(s.xy,.06),.012):ty==9?max(u.y<0.?abs(u.x)-s.x:length(u.xy)-s.x,abs(u.z)-s.y):sdCyl(u.xzy,s.x,s.y,.01); v=smax(v,-o,.012); }
  else { put(d,v,id,qq,k,ky); id=c.y; k=c.z; ky=yy;
   if(ty==0) v=sdBox(u,s.xyz,a.w); else if(ty<3){ if(ty==2)u=vec3(u.z,u.y,-u.x); v=gable(u,s.x,s.y,s.z,a.w); } else if(ty==5) v=smax(sdCone(u,s.x,s.y,s.z),-u.y,.03); else if(ty==6) v=length(u-vec3(0,clamp(u.y,-s.y,s.y),0))-s.x; else { if(ty==4)u=u.xzy; if(ty==7)u=vec3(u.x,abs(u.z)-s.z,u.y); v=sdCyl(u,s.x,s.y,a.w); }
   qq=ty==1||ty==2?u.zyx:c.w>.5?u.yxz:u; } } }
 put(d,v,id,qq,k,ky); }`;
};

/** 가장자리를 쪽의 바탕색으로 푼다(세로로 긴 쪽에서 그림과 바탕이 이어진다): 위에서 up, 아래에서 down 만큼. 값은 그림 높이의 비. 바탕과 색이 다른 것(깃발)은 그대로 두고, all 이면 모두 푼다 */
const fade = (hex, { up = 0, down = 0, all = false }) => `vec4 post(vec4 c,vec2 px){ vec3 e=vec3(${[1, 3, 5].map((k) => f(parseInt(hex.slice(k, k + 2), 16) / 255)).join(',')}); float y=px.y/R.y; float m=${all ? '' : '(1.-smoothstep(.05,.14,distance(c.rgb,e)))*'}max(${up ? `smoothstep(${f(1 - up)},1.,y)` : '0.'},${down ? `1.-smoothstep(0.,${f(down)},y)` : '0.'}); return vec4(mix(c.rgb,e,m),c.a); }`;

// ---------- 1. 표지: 나무 블록 마을의 아침 ----------
const COVER = `${LIB}
${town([
    school({ at: [3.05, 0, -0.35] }),
    house({ at: [-4.35, 0, -0.2], yaw: 0.16, w: 1.15, h: 0.95, body: 'wood', top: 'navy', rise: 0.55, win: [-0.25, 0.56, 0.25, 0.28], door: [0.24, 0.27, 0.55, 'white'] }),
    house({ at: [-2.95, 0, -0.85], yaw: -0.1, w: 0.95, h: 1.5, body: 'white', top: 'mustard', rise: 0.52, win: [0, 0.79, 0.22, 0.28, 2, 2, 0.4, 0.56] }),
    house({ at: [-1.55, 0, -0.15], yaw: 0.05, w: 1.35, h: 0.8, body: 'maple', top: 'sky', rise: 0.5, along: 'x', win: [-0.2, 0.44, 0.26, 0.26, 2, 1, 0.4, 1], door: [0.42, 0.25, 0.52, 'navy'], chimney: [-0.4, 0.1, 0.12] }),
    tree({ at: [-0.35, 0, -0.5], kind: 'cone', h: 2.75, r: 0.52, stem: 0.4, m: 'sky' }),
    tree({ at: [0.4, 0, 0.35], kind: 'ball', h: 1.6, r: 0.48, stem: 0.62, m: 'mustard' }),
    tree({ at: [-3.65, 0, 0.35], kind: 'pill', h: 1.35, r: 0.27, stem: 0.32, m: 'sky' }),
    tree({ at: [-5.1, 0, -0.9], kind: 'cone', h: 2.1, r: 0.45, stem: 0.35, m: 'wood' }),
    tree({ at: [-2.15, 0, -1.3], kind: 'ball', h: 2.15, r: 0.4, stem: 1.35, m: 'maple' }),
    tree({ at: [4.75, 0, 1.0], kind: 'cone', h: 1.5, r: 0.38, stem: 0.3, m: 'navy' }),
    bus({ at: [-0.9, 0, 1.55], yaw: 0.1 }),
  ])}
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) put(d,smin(p.y,p.z+3.2,1.4),1.,p,0.,0.); town(p,d); return d; }
M skin(float id,vec3 p,vec3 n,vec3 q,float k,float y){ if(id<1.5) return mk(${rgb(C.milk)}*(.985+.03*vn(p.xz*1.5)),.95); return blocks(id,n,q,k,y); }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(236.,220.,196.),srgb(206.,222.,238.),clamp(rd.y*.7+.5,0.,1.))*.52; c+=vec3(1.,.96,.90)*2.0*soft(rd,vec3(-.8,.75,.55),.4,.12); return c; }
${sun({ dir: [-0.84, 0.44, 0.34], col: [3.35, 2.85, 2.2], size: 0.03 })}`;

// ---------- 2. 창가의 새싹: 하늘색 벽에 난 창으로 아침 해가 든다 ----------
const WINDOW = `${LIB}
// 잎: 밑동에서 x 쪽으로 뻗는다. l 길이, w 너비의 반, 끝으로 갈수록 처진다
float leaf(vec3 q,float l,float w,float droop){ float t=clamp(q.x/l,0.,1.); q.y-=.10*l*sin(t*3.0)-droop*t*t-.16*abs(q.z); float hw=w*pow(max(sin(3.1416*pow(t,.8)),0.),.8)+.004; float s=max(abs(q.z)-hw,max(-q.x,q.x-l)); return length(max(vec2(s,abs(q.y)-.006),0.))*.72-.007; }
float pot(vec3 p,float r1,float r2,float h){ float r=mix(r1,r2,clamp(p.y/h,0.,1.)); float s=max(length(p.xz)-r,abs(p.y-h*.5)-h*.5)*.97; s=smin(s,sdCyl(p-vec3(0,h-.11,0),r2+.055,.12,.03),.03); return smax(s,-max(length(p.xz)-r2+.06,h-.16-p.y),.03); }
${(() => { const pots = [[1.9, 0.77, 0.6, 0.96], [3.2, 0.5, 0.37, 0.58], [4.45, 0.45, 0.46, 0.74]], mats = [9, 6, 2], arr = (n, l) => `const vec4 ${n}[${l.length}]=vec4[${l.length}](${l.map((x) => `vec4(${x.map(f)})`)});`;
  const at = (i, x, y, z) => [pots[i][0] + x, 0.2 + y, pots[i][1] + z];
  const stems = [[at(0, 0, 0.6, 0), 0.042, at(0, 0.03, 1.35, 0.02), 0.036], [at(0, 0.03, 1.35, 0.02), 0.036, at(0, -0.02, 1.95, 0), 0.026], [at(1, 0, 0.36, 0), 0.026, at(1, 0.02, 0.74, 0), 0.02], [at(2, 0, 0.48, 0), 0.032, at(2, -0.02, 1.02, 0), 0.024]];
  // 잎: 밑동, 길이, 돌린 각, 들린 각, 너비의 반, 처짐
  const leaves = [[at(0, -0.02, 1.93, 0), 1.08, 0.15, 0.62, 0.33, 0.26], [at(0, -0.02, 1.93, 0), 1.0, 2.85, 0.8, 0.31, 0.24], [at(0, 0.03, 1.35, 0.02), 0.62, -0.5, 0.35, 0.18, 0.14], [at(0, -0.01, 1.92, 0), 0.42, 1.35, 1.05, 0.12, 0.05], [at(1, 0.02, 0.73, 0), 0.36, 0.2, 0.55, 0.12, 0.05], [at(1, 0.02, 0.73, 0), 0.33, 3.0, 0.7, 0.11, 0.05], [at(2, -0.02, 1.01, 0), 0.58, 0.1, 0.5, 0.18, 0.1], [at(2, -0.02, 1.01, 0), 0.52, 3.0, 0.75, 0.17, 0.1]];
  return `${arr('POTA', pots)} const float POTM[3]=float[3](${mats.map(f)});\n${arr('STA', stems.map((x) => [...x[0], x[1]]))}\n${arr('STB', stems.map((x) => [...x[2], x[3]]))}\n${arr('LFA', leaves.map((x) => [...x[0], x[1]]))}\n${arr('LFB', leaves.map((x) => x.slice(2)))}`; })()}
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.);
 float hole=sdBox(p-vec3(3.95,2.75,-.3),vec3(2.35,2.55,1.2),.02); put(d,smax(max(p.z,-p.z-.62),-hole,.03),1.,p,0.,0.);
 // 창틀과 창살
 { vec3 u=p-vec3(3.95,2.75,-.36); vec3 a=abs(u); float o=max(a.x-2.38,a.y-2.58),i=max(a.x-2.14,a.y-2.34); float fr=extr(max(o,-i),u.z,.12,.02); fr=min(fr,sdBox(u-vec3(-.02,0,0),vec3(.085,2.45,.09),.015)); fr=min(fr,sdBox(u-vec3(0,-.55,0),vec3(2.3,.075,.08),.015)); put(d,fr,6.,u.yxz,3.,0.); }
 { vec3 u=p-vec3(4.2,.10,.31); put(d,sdBox(u,vec3(3.35,.10,.96),.03),8.,u,5.,0.); }
 // 화분 셋: 흙, 줄기, 잎
 for(int i=0;i<3;i++){ vec4 a=POTA[i]; vec3 q=p-vec3(a.x,.2,a.y); float r=a.z,h=a.w; put(d,pot(q,r*.76,r,h),POTM[i],i==2?q.yxz:q,float(i)+1.,0.); put(d,max(length(q.xz)-r+.05,abs(q.y-h*.76)-.05)-.007*vn(q.xz*30.),10.,q,0.,0.); }
 for(int i=0;i<4;i++){ put(d,cap2(p,STA[i].xyz,STB[i].xyz,STA[i].w,STB[i].w),11.,p,0.,0.); }
 for(int i=0;i<8;i++){ vec4 a=LFA[i],b=LFB[i]; vec3 u=p-a.xyz; if(length(u)-a.w-.05<d.x){ u.xz*=rot(b.x); u.xy*=rot(-b.y); put(d,leaf(u,a.w,b.z,b.w),12.,u,0.,0.); } }
 return d; }
M skin(float id,vec3 p,vec3 n,vec3 q,float k,float y){
 if(id<1.5){ M m=mk(${rgb('#99c9ec')}*(.97+.05*fbm(p.xy*1.3+3.)),.95); vec2 w=p.xy-vec2(-1.75,1.2)+disk()*(.03+.03*rnd()); w.y-=.34*w.x; w.x+=.10*w.y; vec2 c=abs(fract(w/vec2(1.0,1.15)+.5)-.5)*vec2(1.0,1.15); if(abs(w.x)<1.&&w.y>-2.3&&w.y<1.15&&c.x<.46&&c.x>.0&&abs(fract(w.x)-.5)<.45&&abs(fract(w.y/1.15)-.5)*1.15<.525) m.emit=m.c*vec3(1.75,1.42,.98)*.62; return m; }
 if(id<8.5) return blocks(id,n,q,k,y);
 if(id<9.5){ M m=mk(${rgb(C.mustard)}*(.92+.1*vn(vec2(atan(q.z,q.x)*3.,q.y*14.))),.32); m.coat=1.; return m; }
 if(id<10.5) return mk(srgb(82.,60.,44.)*(.6+.8*vn(p.xz*36.)),.98);
 if(id<11.5) return mk(srgb(150.,176.,84.),.6);
 float v=smoothstep(.016,.004,abs(q.z)); float ribs=smoothstep(.75,1.,sin((q.x-abs(q.z)*1.1)*46.)*.5+.5)*.12; return mk(mix(srgb(104.,158.,66.),srgb(172.,200.,112.),v*.7+ribs),.5); }
vec3 back(vec3 rd){ float h=rd.y+.02*sin(rd.x*22.)+.012*sin(rd.x*51.+1.); vec3 c=mix(srgb(255.,244.,214.),srgb(214.,234.,246.),smoothstep(-.02,.2,rd.y))*1.55; return mix(srgb(206.,214.,150.)*1.25,c,smoothstep(-.012,.018,h+.02)); }
vec3 sky(vec3 rd){ if(rd.z<-.15) return back(rd)*1.35+vec3(1.,.9,.7)*7.*soft(rd,vec3(.55,.62,-.7),.22,.08); vec3 c=mix(srgb(240.,226.,202.),srgb(226.,234.,242.),clamp(rd.y*.7+.5,0.,1.))*1.35; c+=vec3(1.,.97,.92)*1.6*soft(rd,vec3(-.6,.7,.8),.6,.2); return c; }
${sun({ dir: [0.42, 0.66, -0.62], col: [5.2, 4.3, 3.0], size: 0.025, thin: 12 })}`;

// ---------- 3. 신발장: 위 칸은 열려 있고 아래 칸은 흰 문이다. 칸의 이음매는 장 너비의 3.75, 26.25, 48.75, 71.25, 93.75 자리 ----------
const CABINET = `${LIB}
const float CW=2.25;
// 실내화: 발끝이 +x 쪽. 발등에 고무 띠가 있는 신는 신발이라 옆에서 보면 뒤꿈치가 높고 발목이 낮다
float foot(vec3 q,float t){ float hw=.17+.07*smoothstep(.35,.8,t)-.025*smoothstep(.35,.0,t); return length(vec2(q.x-clamp(q.x,-.46,.40),q.z))-hw-.03*t; }
float shoe(vec3 q){ float t=clamp((q.x+.64)/1.30,0.,1.),a=foot(q,t); float top=.52-.13*smoothstep(.02,.20,t)+.10*smoothstep(.22,.42,t)-.25*smoothstep(.42,.74,t)-.10*smoothstep(.74,1.,t);
 float up=smax(a+.02+.10*smoothstep(.12,.5,q.y),abs(q.y-top*.5)-top*.5,.07); up=smax(up,-ell(q-vec3(-.30,.56,0),vec3(.27,.34,.115)),.025); return up*.72; }
float sole(vec3 q){ float t=clamp((q.x+.64)/1.30,0.,1.); return smax(foot(q,t)-.014,abs(q.y-.05)-.05,.022)*.85; }
void book(inout vec2 d,vec3 u,vec3 b,float id,float k){ put(d,sdBox(u,b,.03),id,u,k+60.,0.); }
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); put(d,p.z+.98,1.,p,0.,0.);
 float cx=(floor((p.x+.125)/CW)+.5)*CW-.125; vec3 c=vec3(p.x-cx,p.yz); float side=CW*.5-abs(c.x);
 // 나무 틀: 세로판, 위판, 가운데판, 아래판. 앞면은 z=0
 { vec3 u=vec3(side,p.y+1.2,p.z+.48); float v=sdBox(u,vec3(.055,2.80,.48),.012); float kk=floor((p.x+1.25)/CW); put(d,v,8.,vec3(p.y,u.x,p.z),21.+kk,0.); }
 put(d,sdBox(p-vec3(0,1.62,-.45),vec3(9.,.065,.53),.014),8.,p,31.,0.); put(d,sdBox(p-vec3(0,-.44,-.47),vec3(9.,.055,.485),.012),8.,p-vec3(0,-.44,0),32.,0.);
 // 아래 칸의 문
 { vec3 u=vec3(c.x,p.y+2.08,p.z+.02); put(d,sdBox(u,vec3(1.045,1.56,.045),.018),6.,u.yxz,40.+floor(cx),0.); put(d,length((u-vec3(.86,1.30,.10))*vec3(1.,1.,1.15))-.075,2.,u,50.,0.); put(d,sdCyl((u-vec3(.86,1.30,.05)).xzy,.035,.05,.005),2.,u,50.,0.); }
 // 칸마다 넣은 물건. 바닥은 y=-.385
 float n=floor((p.x+.125)/CW); vec3 q=c-vec3(0,-.385,-.42);
 if(abs(p.y-.6)<1.1&&p.z<.3){
 if(n<-1.5){ vec3 u=(q-vec3(-.42,0,-.06))/.9; u.xz*=rot(-.62); put(d,shoe(u)*.9,14.,u,1.,0.); put(d,sole(u)*.9,4.,u,1.,0.); u=(q-vec3(.40,0,.02))/.9; u.xz*=rot(-.50); put(d,shoe(u)*.9,14.,u,2.,0.); put(d,sole(u)*.9,4.,u,2.,0.); }
 else if(n<-.5){ book(d,q-vec3(-.62,.62,0),vec3(.115,.62,.40),5.,1.); book(d,q-vec3(-.40,.53,.02),vec3(.09,.53,.38),3.,2.); book(d,q-vec3(-.195,.66,-.02),vec3(.10,.66,.40),6.,3.); vec3 u=q-vec3(.18,.52,.02); u.xy*=rot(.30); book(d,u,vec3(.085,.56,.38),4.,4.); }
 else if(n<.5){ vec3 u=q-vec3(-.34,0,.0); u.xz*=rot(.38); float b=sdBox(u-vec3(0,.38,0),vec3(.235,.38,.235),.015); float z1=.235*(1.-clamp((u.y-.76)/.24,0.,1.)); float g=max(max(abs(u.x)-.235,(abs(u.z)-z1)*.72),max(.74-u.y,u.y-1.0)); b=min(b,g*.95); b=min(b,sdBox(u-vec3(0,1.05,0),vec3(.235,.075,.014),.006)); put(d,b,15.,u,1.,0.);
  u=q-vec3(.30,.21,.12); put(d,length(u*vec3(1.,1.13,1.))-.225-.004*vn(u.xy*40.),16.,u,1.,0.); u=q-vec3(.62,.20,-.20); put(d,length(u*vec3(1.,1.13,1.))-.215,16.,u,2.,0.); }
 else if(n<1.5){ vec3 u=q-vec3(0.,.0,-.05); u.xz*=rot(-.16); float t=clamp((u.y-.7)/.7,0.,1.); float b=sdBox(u-vec3(0,.62,0),vec3(.56-.05*t,.62,.25-.05*t),.21); b=smax(b,length(vec3(u.x,max(u.y-.72,0.),u.z*.6))-.60,.08); put(d,b,17.,u,1.,0.); float pk=sdBox(u-vec3(0,.36,.27),vec3(.40,.27,.12),.10); put(d,pk,18.,u,1.,0.); { vec3 h=u-vec3(0,1.24,-.02); float r=length(vec2(length(h.xy*vec2(1.,.9))-.14,h.z))-.028; put(d,r,17.,u,2.,0.); } }
 else { vec3 u=q-vec3(.1,.0,0); book(d,u-vec3(-.5,.6,0),vec3(.11,.6,.4),3.,7.); } }
 else if(p.z>=.3) d.x=min(d.x,p.z-.2); // 물건을 재지 않는 앞쪽에서 빛이 물건을 건너뛰지 않게 한다
 return d; }
M skin(float id,vec3 p,vec3 n,vec3 q,float k,float y){
 if(id<1.5) return mk(p.y>1.6?${rgb(C.milk)}:${rgb('#7db3da')}*(.96+.06*vn(p.xy*3.)),.93);
 if(id<8.5){ M m=blocks(id,n,q,k,y); if(k>60.&&k<70.){ float h=abs(q.y); if((h>.36&&h<.40)||(h>.43&&h<.45)) m.c=id>5.5?${rgb(C.navy)}:srgb(246.,240.,228.); } return m; }
 if(id<13.5) return mk(srgb(246.,238.,218.)*(.82+.18*step(.35,fract(p.x*52.))),.95);
 if(id<14.5){ M m=mk(srgb(246.,242.,234.),.5); float x=q.x+.30*(q.y-.3); if(q.y>.20&&abs(x+.02)<.085)m.c=${rgb(C.navy)}*(.8+.4*step(.5,fract(x*70.))); else if(abs(length(vec2(q.x-.86,q.y+.05))-.50)<.010)m.c=${rgb('#5fa0d2')}; return m; }
 if(id<15.5){ M m=mk(srgb(248.,245.,238.),.35); if(q.y>.30&&q.y<.74)m.c=${rgb('#5fa0d2')}; if(q.y<.30&&q.y>.24)m.c=${rgb(C.navy)}; m.coat=1.; return m; }
 if(id<16.5){ M m=mk(srgb(236.,150.,30.)*(.9+.14*vn(q.xy*60.+q.z*40.)),.38); if(length(q.xz)<.03&&q.y>0.)m.c=srgb(96.,120.,50.); m.coat=1.; return m; }
 float w=.94+.10*vn(q.xy*vec2(120.,30.))*vn(q.xy*vec2(30.,120.)); if(id<17.5){ M m=mk(${rgb(C.navy)}*w*1.25,.85); if(abs(q.y-.82)<.014&&q.z>.0)m.c=${rgb(C.mustard)}; return m; } M m=mk(${rgb(C.mustard)}*w,.85); if(abs(q.y-.50)<.012)m.c=${rgb(C.navy)}; return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(236.,220.,196.),srgb(222.,230.,240.),clamp(rd.y*.7+.5,0.,1.))*.72; c+=vec3(1.,.95,.87)*3.*soft(rd,vec3(-.65,.7,.75),.42,.12); return c; }
${sun({ dir: [-0.52, 0.50, 0.80], col: [1.9, 1.62, 1.26], size: 0.03 })}`;

// ---------- 4. 실 전화기: 종이컵 둘을 잇는 무명실(투명 바탕) ----------
const CUPS = `${LIB}
const vec3 AX=normalize(vec3(-.64,-.24,.72)),BX=normalize(vec3(.62,.32,.72));
const vec3 AP=vec3(-3.0,-1.36,.0),BP=vec3(3.25,1.42,-.2); // 컵 밑바닥의 가운데
vec3 turn(vec3 p,vec3 o,vec3 ax){ vec3 u=normalize(cross(vec3(0,1,0),ax)),v=cross(ax,u); p-=o; return vec3(dot(p,u),dot(p,ax),dot(p,v)); }
float cup(vec3 q,out float inner){ float h=1.75,t=clamp(q.y/h,0.,1.),r=mix(.60,.86,t); float s=length(q.xz)-r; float body=max(s*.985,max(-q.y,q.y-h)); inner=max(s+.035,.10-q.y); float v=max(body,-inner); v=min(v,sdTorus(q-vec3(0,h,0),.865,.042)); return min(v,max(abs(q.y-.02)-.03,s-.006)); }
vec3 curve(float t){ vec3 a=AP+AX*.02,b=BP+BX*.02; vec3 m=mix(a,b,t); m.y-=.62*4.*t*(1.-t); m.z+=.25*sin(t*3.14); return m; }
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) put(d,p.z+2.6,1.,p,0.,0.);
 float i; vec3 q=turn(p,AP,AX); float v=cup(q,i); put(d,v,i<.012?6.:3.,q,1.,0.); q=turn(p,BP,BX); v=cup(q,i); put(d,v,i<.012?6.:4.,q,2.,0.);
 float m=1e5,s=0.; vec3 a=curve(0.); for(int k=1;k<=16;k++){ vec3 b=curve(float(k)/16.); vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); float l=length(pa-ba*h); if(l<m){ m=l; s=(float(k)-1.+h)/16.; } a=b; }
 vec3 c=curve(s); float an=atan(p.y-c.y,p.z-c.z); put(d,(m-.036-.007*abs(sin(an*1.5+s*230.)))*.8,9.,vec3(an,s,0.),0.,0.);
 put(d,length(p-AP+AX*.03)-.085,9.,vec3(0),0.,0.); put(d,length(p-BP+BX*.03)-.085,9.,vec3(0),0.,0.);
 return d; }
M skin(float id,vec3 p,vec3 n,vec3 q,float k,float y){
 if(id<1.5) return mk(${rgb(C.navy)}*1.2,.95);
 if(id>8.5) return mk(srgb(246.,238.,220.)*(.82+.18*abs(sin(q.x*1.5+q.y*230.))),.95);
 M m=mk(id<3.5?${rgb(C.mustard)}:id<4.5?${rgb('#8cc0e4')}:srgb(247.,242.,232.),.5); m.c*=.96+.05*vn(q.xy*22.+q.z*9.); if(id<5.&&q.y>1.70)m.c=srgb(247.,242.,232.); if(id<5.&&q.y>1.18&&q.y<1.30)m.c=srgb(247.,242.,232.); return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(120.,132.,170.),srgb(214.,226.,240.),clamp(rd.y*.7+.5,0.,1.))*.62; c+=vec3(1.,.95,.87)*3.6*soft(rd,vec3(-.6,.75,.62),.42,.12); return c; }
${sun({ dir: [-0.50, 0.62, 0.60], col: [1.5, 1.28, 1.0], size: 0.05 })}`;

// ---------- 5. 우산꽂이: 나무 살 우산꽂이에 꽂은 우산 셋(투명 바탕) ----------
const UMB = [ // 끝이 닿는 자리, 위로 뻗는 쪽, 색, 손잡이를 돌린 각
  { at: [-0.22, 0.16, 0.12], dir: [-0.16, 1, 0.03], m: 3, spin: -2.7, k: 1, long: 1 },
  { at: [0.22, 0.16, 0.12], dir: [0.14, 1, 0.02], m: 5, spin: 0.45, k: 2, long: 0.97 },
  { at: [0.10, 0.16, -0.30], dir: [0.03, 1, -0.10], m: 6, spin: 2.2, k: 3, long: 1.12 },
];
const UMBRELLA = `${LIB}
float brolly(vec3 p,vec3 at,vec3 dir,float spin,float s,out float part,out vec3 qq){ vec3 y=normalize(dir),x=normalize(cross(y,vec3(0,0,1))),z=cross(x,y); p-=at; vec3 q=vec3(dot(p,x),dot(p,y),dot(p,z))/s; q.xz*=rot(spin); qq=q;
 float rho=length(q.xz),a=atan(q.z,q.x); part=0.; float v=cap2(q,vec3(0,0,0),vec3(0,.30,0),.028,.05); float yy=clamp((q.y-.22)/2.45,0.,1.);
 float tw=a+q.y*.55; float fold=pow(abs(sin(tw*4.)),.6); float R0=(.055+.25*pow(yy,.62)-.03*smoothstep(.8,1.,yy))*(.80+.26*fold); float hem=2.67+.07*cos(tw*8.); float band=smoothstep(.10,.0,abs(q.y-1.72)); R0*=1.-.20*band;
 float c=smax(rho-R0,max(.2-q.y,q.y-hem),.03)*.55; if(c<v){ v=c; part=band>.45?2.:1.; }
 float st=cap2(q,vec3(0,2.5,0),vec3(0,3.35,0),.032,.032); if(st<v){ v=st; part=3.; }
 vec3 h=q-vec3(.26,3.62,0); float j=h.y>0.?length(vec2(length(h.xy)-.26,h.z)):min(length(vec2(h.x+.26,h.z))+max(-.42-h.y,0.),length(vec3(h.x-.26,min(h.y+.10,0.),h.z))); j-=.078; if(j<v){ v=j; part=4.; }
 return v*s; }
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) put(d,min(p.y,p.z+3.),1.,p,0.,0.);
 { vec3 u=p; u.xz*=rot(.42); vec3 a=vec3(abs(u.x),u.y,abs(u.z)); if(a.x>a.z)a=a.zyx; // 네모 틀: 기둥 넷, 띠 셋, 살, 바닥
  float post=sdBox(a-vec3(.80,.98,.80),vec3(.075,.98,.075),.02); put(d,post,8.,(u-vec3(sign(u.x),0,sign(u.z))*.8).yxz,1.+sign(u.x)*2.+sign(u.z),0.);
  float bd=min(sdBox(a-vec3(0,1.84,.80),vec3(.74,.10,.045),.016),min(sdBox(a-vec3(0,.98,.80),vec3(.74,.075,.04),.014),sdBox(a-vec3(0,.16,.80),vec3(.74,.10,.045),.016))); put(d,bd,8.,abs(u.x)>abs(u.z)?vec3(u.z,u.y,u.x):u,7.,0.);
  put(d,sdBox(u-vec3(0,.10,0),vec3(.78,.05,.78),.02),4.,u,8.,0.); }
 float t; vec3 q; ${UMB.map((u) => `{ float v=brolly(p,${v3(u.at)},${v3(u.dir)},${f(u.spin)},${f(u.long)},t,q); put(d,v,t<.5?14.:t<1.5?${f(u.m + 0)}:t<2.5?${f(u.m + 20)}:t<3.5?14.:2.,q,${f(u.k)},0.); }`).join('\n')}
 return d; }
M skin(float id,vec3 p,vec3 n,vec3 q,float k,float y){
 if(id<1.5) return mk(${rgb('#8dbfe0')},.95);
 if(id==2.) return blocks(id,n,q.yxz,k,y); if(id==8.) return blocks(id,n,q,k,y);
 if(id==4.) return blocks(id,n,q,k,y);
 if(id==14.){ M m=mk(srgb(214.,216.,220.),.3); m.metal=1.; return m; }
 float b=id>20.?id-20.:id; vec3 c=b<3.5?${rgb('#e3a11c')}:b<5.5?${rgb(C.navy)}*1.25:srgb(246.,240.,228.); c*=.95+.06*vn(vec2(atan(q.z,q.x)*30.,q.y*60.)); if(id<20.&&q.y>2.46&&b<5.5)c=mix(c,srgb(246.,240.,228.),step(2.50,q.y)*step(q.y,2.56)); M m=mk(c,.55); return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(170.,198.,222.),srgb(226.,234.,244.),clamp(rd.y*.7+.5,0.,1.))*.7; c+=vec3(1.,.95,.87)*3.8*soft(rd,vec3(-.7,.7,.6),.42,.12); return c; }
${sun({ dir: [-0.62, 0.60, 0.55], col: [1.8, 1.52, 1.16], size: 0.05 })}`;

// ---------- 6. 실내화 주머니: 나무 걸이에 걸린 하늘색 주머니 ----------
const BAG = `${LIB}
float bag(vec3 q,float k){ // 위는 끈으로 조인 목, 아래는 실내화가 들어 불룩하다. q.y 는 목에서 0, 아래로 -2.3
 float t=clamp(-q.y/2.35,0.,1.); float w=mix(.26,.98,smoothstep(0.,.34,t))*(1.-.10*smoothstep(.72,1.,t)); float dp=mix(.17,.40,smoothstep(0.,.62,t)); w=q.y>0.?.26+.30*smoothstep(0.,.42,q.y):w; dp=q.y>0.?.17+.10*smoothstep(0.,.42,q.y):dp;
 float a=atan(q.z/dp,q.x/w); float near=exp(-abs(q.y+.05)*2.3); float fold=sin(a*13.+k*2.+1.3*sin(a*3.+k))*.055*near+sin(a*7.+q.y*1.6+k)*.018*smoothstep(1.4,.2,-q.y);
 float bump=.10*exp(-dot((q.xy-vec2(-.25,-1.75))*vec2(1.3,1.9),(q.xy-vec2(-.25,-1.75))*vec2(1.3,1.9)))*step(0.,q.z);
 float v=(length(vec2(q.x/w,q.z/dp))-1.)*min(w,dp)*.9-fold-bump; return smax(v,abs(q.y+.96)-1.39,.24)*.5; }
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); put(d,p.z,1.,p,0.,0.);
 { vec3 u=p-vec3(0,2.62,.06); put(d,sdBox(u,vec3(9.,.20,.07),.03),8.,u,3.,0.); }
 { vec3 u=p; float n=clamp(floor((p.x+1.25)/2.5+.5),-1.,2.); u.x-=n*2.5-1.25; put(d,cap2(u,vec3(0,2.60,.1),vec3(0,2.68,.62),.075,.085),2.,u.zyx,5.+n,0.); put(d,length(u-vec3(0,2.69,.66))-.125,2.,u,5.+n,0.); }
 vec3 q=p-vec3(1.25,1.42,.46); if(length(q-vec3(0,-.7,0))<2.6){ q.xy*=rot(.035); put(d,bag(q,1.),9.,q,1.,0.);
  put(d,sdTorus(q*vec3(.68,1.,1.),.236,.03)*.9,10.,q,0.,0.); put(d,sdTorus((q-vec3(0,.055,0))*vec3(.68,1.,1.),.236,.03)*.9,10.,q,0.,0.); // 목을 조인 끈
  put(d,cap2(p,vec3(1.10,1.56,.47),vec3(1.17,2.74,.56),.030,.030),10.,q,0.,0.); put(d,cap2(p,vec3(1.40,1.56,.47),vec3(1.33,2.74,.56),.030,.030),10.,q,0.,0.); put(d,cap2(p,vec3(1.17,2.74,.56),vec3(1.33,2.74,.56),.03,.03),10.,q,0.,0.);
  put(d,cap2(p,vec3(1.40,1.44,.66),vec3(1.60,.86,.86),.028,.028),10.,q,0.,0.); put(d,length((p-vec3(1.62,.80,.88)))-.085,2.,q,9.,0.);
  } else d.x=min(d.x,length(q-vec3(0,-.7,0))-2.45);
 q=p-vec3(-1.25,1.30,.42); if(length(q-vec3(0,-.7,0))<2.6){ q.xy*=rot(-.03); put(d,bag(q,4.),11.,q,2.,0.); put(d,sdTorus(q*vec3(.68,1.,1.),.243,.03)*.9,12.,q,0.,0.); put(d,cap2(p,vec3(-1.40,1.44,.43),vec3(-1.33,2.74,.56),.03,.03),12.,q,0.,0.); put(d,cap2(p,vec3(-1.10,1.44,.43),vec3(-1.17,2.74,.56),.03,.03),12.,q,0.,0.); put(d,cap2(p,vec3(-1.33,2.74,.56),vec3(-1.17,2.74,.56),.03,.03),12.,q,0.,0.); } else d.x=min(d.x,length(q-vec3(0,-.7,0))-2.45);
 return d; }
M cloth(vec3 c,vec3 q){ float w=.5+.5*sin(q.x*210.)*sin(q.y*210.); return mk(c*(.90+.10*w+.05*vn(q.xy*24.)),.95); }
M skin(float id,vec3 p,vec3 n,vec3 q,float k,float y){
 if(id<1.5) return mk(${rgb('#f2ead9')}*(.96+.06*fbm(p.xy*1.2)),.95);
 if(id<8.5) return blocks(id,n,q,k,y);
 if(id<9.5){ M m=cloth(${rgb('#79b1da')},q); if(q.y<-1.62)m=cloth(${rgb(C.navy)}*1.3,q); if(abs(q.y+1.62)<.02)m.c=srgb(246.,240.,228.); if(abs(q.x-.02)<.36&&abs(q.y+1.02)<.20&&q.z>0.){ m=cloth(srgb(248.,243.,232.),q*.8); if(max(abs(q.x-.02)-.33,abs(q.y+1.02)-.17)>-.012&&max(abs(q.x-.02)-.33,abs(q.y+1.02)-.17)<.0)m.c*=.72; } return m; }
 if(id<10.5) return mk(srgb(246.,240.,228.)*(.85+.15*sin(p.y*120.+p.x*60.)),.95);
 if(id<11.5) return cloth(${rgb('#e0a024')},q); return mk(${rgb(C.navy)}*1.2,.95); }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(236.,220.,196.),srgb(222.,230.,240.),clamp(rd.y*.7+.5,0.,1.))*.66; c+=vec3(1.,.95,.87)*3.*soft(rd,vec3(-.8,.6,.7),.42,.12); return c; }
${sun({ dir: [-0.70, 0.52, 0.62], col: [2.3, 1.94, 1.46], size: 0.03 })}`;

// ---------- 7. 저녁의 학교: 창에 불이 켜졌다 ----------
const NIGHT = `${LIB}
${town([
    school({ at: [2.35, 0, -0.35], yaw: 0.0 }),
    tree({ at: [-0.5, 0, 0.6], kind: 'ball', h: 1.75, r: 0.46, stem: 0.8, m: 'mustard' }),
    tree({ at: [4.35, 0, 1.1], kind: 'cone', h: 1.7, r: 0.42, stem: 0.32, m: 'sky' }),
  ])}
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); put(d,smin(p.y,p.z+3.2,1.4),1.,p,0.,0.); town(p,d); return d; }
// 불 켜진 창과 문: 눈에 바로 보일 때는 밝게, 둘레를 비출 때는 약하게(잡티를 줄인다). 문 앞을 비추는 빛은 따로 셈한다
M skin(float id,vec3 p,vec3 n,vec3 q,float k,float y){ if(id<1.5) return mk(${rgb('#2d3c68')},.9); M m=blocks(id,n,q,k,y); float lit=(id>6.5&&id<7.5)||(id>4.5&&id<5.5&&p.y<.95&&abs(p.x-2.35)<.4&&p.z<.4)?1.:0.; if(lit>.5){ m.c=vec3(0.); m.emit=mix(vec3(1.,.60,.20),vec3(1.,.74,.36),smoothstep(-.3,.3,q.y))*(first?2.4:.8); } return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(70.,82.,126.),srgb(120.,146.,200.),clamp(rd.y*.7+.5,0.,1.))*.62; c+=srgb(196.,208.,236.)*1.5*soft(rd,vec3(-.7,.8,.4),.6,.2); return c; }
float visTo(vec3 ro,vec3 rd,float far){ float t=.02; for(int i=0;i<60;i++){ float h=map(ro+rd*t).x; if(h<.0007)return 0.; t+=h*.95; if(t>far)break; } return 1.; }
M mat(float id,vec3 p,vec3 n){ vec3 q=Q; float k=K,y=Y; M m=skin(id,p,n,q,k,y); first=false;
 bool door=rnd()<.6; vec3 lp=door?vec3(2.35+(rnd()-.5)*.4,.25+.55*rnd(),.55):vec3(.9+2.9*rnd(),.4+.9*rnd(),.42); vec3 L=lp-p; float l=length(L); L/=l; float nl=dot(n,L); if(nl>0.) m.emit+=m.c*vec3(1.,.60,.24)*(door?1.7:1.5)*nl/(.45+l*l)*visTo(p+n*.012,L,l-.03);
 return m; }`;

// ---------- 8. 한 줄로 선 마을: 표의 윗줄에 세운다(투명 바탕, 바닥은 그림의 아래 끝) ----------
const ROW = `${LIB}
${town([
    tree({ at: [-4.98, 0, -0.1], kind: 'cone', h: 1.9, r: 0.4, stem: 0.32, m: 'navy' }),
    house({ at: [-3.95, 0, 0], w: 1.2, h: 0.95, body: 'white', top: 'navy', rise: 0.55, win: [-0.25, 0.56, 0.25, 0.28], door: [0.24, 0.27, 0.55, 'sky'] }),
    tree({ at: [-2.98, 0, 0], kind: 'pill', h: 1.35, r: 0.25, stem: 0.32, m: 'sky' }),
    house({ at: [-2.0, 0, 0], w: 1.0, h: 1.55, body: 'maple', top: 'sky', rise: 0.52, win: [0, 0.82, 0.22, 0.28, 2, 2, 0.42, 0.58] }),
    tree({ at: [-1.0, 0, -0.1], kind: 'ball', h: 1.75, r: 0.42, stem: 0.8, m: 'ivory' }),
    bus({ at: [0.32, 0, 0.1], body: 'white', glass: 'navy' }),
    house({ at: [2.0, 0, 0], w: 1.4, h: 0.85, body: 'wood', top: 'ivory', rise: 0.5, along: 'x', win: [-0.22, 0.46, 0.26, 0.28, 2, 1, 0.42, 1], door: [0.44, 0.25, 0.54, 'navy'], chimney: [-0.42, 0.1, 0.12] }),
    tree({ at: [3.15, 0, -0.1], kind: 'cone', h: 2.45, r: 0.44, stem: 0.36, m: 'sky' }),
    house({ at: [4.2, 0, 0], w: 1.1, h: 1.15, body: 'white', top: 'sky', rise: 0.62, win: [0, 0.68, 0.24, 0.32, 2, 1, 0.44, 1] }),
    tree({ at: [5.12, 0, 0], kind: 'ball', h: 1.3, r: 0.36, stem: 0.5, m: 'navy' }),
  ])}
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) put(d,min(p.y,p.z+3.2),1.,p,0.,0.); town(p,d); return d; }
M skin(float id,vec3 p,vec3 n,vec3 q,float k,float y){ if(id<1.5) return mk(${rgb('#e0a526')},.95); return blocks(id,n,q,k,y); }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(226.,190.,120.),srgb(222.,230.,240.),clamp(rd.y*.7+.5,0.,1.))*.66; c+=vec3(1.,.95,.87)*3.2*soft(rd,vec3(-.8,.75,.55),.4,.12); return c; }
${sun({ dir: [-0.72, 0.50, 0.62], col: [2.3, 1.94, 1.46], size: 0.03 })}`;

// 표본 수(spp)는 그리는 데 2분을 넘지 않게 정했다. 저녁 학교는 씨앗(seed)을 바꿔 두 번 그려 평균 냈고, 모든 그림은 남은 잡티를 덜어 낸 뒤 webp 로 줄였다.
const scenes = {
  'parents-cover': { w: 1600, h: 900, cam: [-3.6, 2.42, 14.6], at: [0.08, 1.46, 0], fov: 23, apert: 0.05, focus: 14.8, exposure: 0.62, film: 0.6, spp: 360, quality: 0.8, step: 0.85, bounces: 6, glsl: COVER, post: fade('#f3ede0', { up: 0.3, down: 0.1 }) },
  'parents-window': { w: 1600, h: 900, cam: [-0.3, 2.0, 14], at: [-0.05, 1.55, 0], fov: 17.6, apert: 0.06, focus: 13.4, exposure: 0.66, film: 0.6, spp: 700, quality: 0.8, step: 0.8, bounces: 6, glsl: WINDOW, post: fade('#a8cfe8', { down: 0.08, all: true }) },
  'parents-cabinet': { w: 1600, h: 900, cam: [0, 0, 18], at: [0, 0, 0], fov: 17.76, apert: 0.02, focus: 18, exposure: 0.66, film: 0.6, spp: 700, quality: 0.8, step: 0.8, bounces: 6, glsl: CABINET, post: fade('#f3ede0', { up: 0.12, all: true }) },
  'parents-cups': { w: 1600, h: 1100, cam: [0, 0, 14], at: [0, 0, 0], fov: 27.57, apert: 0.02, focus: 13.8, exposure: 0.76, film: 0.6, spp: 700, quality: 0.82, step: 0.85, bounces: 6, cut: true, glsl: CUPS },
  'parents-umbrella': { w: 900, h: 1200, cam: [0, 3.1, 14], at: [0, 2.12, 0], fov: 20.6, apert: 0.02, focus: 13.8, exposure: 0.66, film: 0.6, spp: 700, quality: 0.82, step: 0.75, bounces: 6, cut: true, glsl: UMBRELLA },
  'parents-bag': { w: 1000, h: 1200, cam: [0.26, 1.2, 14], at: [0.52, 0.98, 0], fov: 18.6, apert: 0.04, focus: 13.4, exposure: 0.66, film: 0.6, spp: 700, quality: 0.8, step: 0.75, bounces: 6, glsl: BAG },
  'parents-row': { w: 1600, h: 400, cam: [0.05, 1.3, 26], at: [0.05, 1.3, 0], fov: 5.98, apert: 0, focus: 26, exposure: 0.66, film: 0.6, spp: 240, quality: 0.82, step: 0.85, bounces: 6, cut: true, glsl: ROW },
  'parents-night': { w: 1600, h: 900, cam: [-0.4, 1.3, 13], at: [-0.4, 1.9, 0], fov: 22, apert: 0.05, focus: 12.8, exposure: 1.0, film: 0.6, spp: 120, quality: 0.8, step: 0.85, bounces: 6, glsl: NIGHT, post: fade('#131c42', { up: 0.34, down: 0.08 }) },
};
// 제목 앞에 서는 앞쪽: 표지와 같은 카메라로 벽과 바닥만 감춘다
scenes['parents-town'] = { ...scenes['parents-cover'], cut: true, post: undefined };
export default scenes;
