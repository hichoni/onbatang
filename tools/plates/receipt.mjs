// '알뜰시장 영수증'(app/decks/receipt.js)의 그림: 연두 바닥에 놓인 감열지와, 그 종이에 점으로 찍힌 사진.
// 종이에는 아무것도 찍지 않는다(글과 표는 편집기에서 얹는다). 종이는 바로 위에서 내려다본다. 빛을 다 받은 바닥은 연두(#C6DA58) 그대로라서 같은 색 바탕 위에 이음매 없이 놓인다.
// 점으로 찍힌 사진과 도장은 잉크만 있고 바탕이 투명하다. 그래서 종이의 그늘이 그대로 비친다.
const LIME = [198, 218, 88], ROLL = [245, 244, 239], INK = [27, 27, 25];
const srgb = (c) => `srgb(${c.map((v) => v.toFixed(1)).join(',')})`;
const LIB = `
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float tri(float x){ return abs(fract(x)-.5)*2.; }
/** 톱니로 뜯긴 끝: x 자리에서 끝의 높낮이. n 이의 너비, a 이의 깊이 */
float saw(float x,float n,float a){ return tri(x/n)*a+(vn(vec2(floor(x/n)*7.1,2.3))-.5)*a*.3; }
/** 두께가 있는 종이: d2 종이 테두리까지, dz 종이 면까지 */
float leaf(float d2,float dz){ vec2 w=vec2(d2,dz-.007); return min(max(w.x,w.y),0.)+length(max(w,0.)); }
`;
/** 큰 빛 하나와 고른 둘레 빛. face 를 보는 면이 다 받으면 밝기가 꼭 1 이 되게 맞춘다. dir 빛의 방향, amb 둘레 빛의 몫, size 빛의 크기(클수록 그림자가 부드럽다), top 이 높이를 넘으면 더 가리는 것이 없다 */
const light = ({ dir = [-0.62, 0.62, 1], face = 2, amb = 0.4, size = 0.14, top = 3.2 } = {}) => { const l = Math.hypot(...dir), up = dir[face] / l, ax = 'xyz'[face]; return `
float keyL(vec3 p,vec3 n){ vec3 L=normalize(vec3(${dir})),a=normalize(cross(L,vec3(.31,1.,.17))),b=cross(L,a); float u=rnd()*6.2831853,r=sqrt(rnd())*${size.toFixed(3)}; vec3 l=normalize(L+(a*cos(u)+b*sin(u))*r); float nl=dot(n,l); if(nl<=0.)return 0.;
 vec3 o=p+n*.008; float t=.012; for(int i=0;i<150;i++){ float h=map(o+l*t).x; if(h<.0008)return 0.; t+=max(h*.8,.004); if(o.${ax}+l.${ax}*t>${top.toFixed(2)})break; } return nl*${((1 - amb) / up).toFixed(4)}; }
vec3 sky(vec3 rd){ return vec3(${amb.toFixed(3)}); }
M lay(vec3 c,vec3 p,vec3 n){ M m=mk(c,1.); m.ior=1.0001; m.emit=c*keyL(p,n); return m; }
`; };
// 잡티 지우기(닮은 둘레를 섞는다). edge: 그림의 가장자리를 바탕색으로 잇는다 { l, r, t, b } 저마다 이어지는 폭(0~1)
const calm = `vec4 calm(vec2 px){ vec4 c=img(px); vec3 a=vec3(0); float s=0.; for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){ vec2 o=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+o+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 v=img(px+o); float w=exp(-max(d/9.-.0004,0.)/.0006)*v.a; a+=w*v.rgb; s+=w; } return vec4(s>0.?a/s:c.rgb,c.a); }`;
const SIDE = { l: 'q.x', r: '1.-q.x', t: '1.-q.y', b: 'q.y' };
const post = (edge = {}, to = LIME) => `${calm} vec4 post(vec4 c,vec2 px){ c=calm(px); vec2 q=px/R; float k=0.; ${Object.entries(edge).map(([side, w]) => `k=max(k,1.-smoothstep(.004,${w.toFixed(3)},${SIDE[side]}));`).join(' ')} c.rgb=mix(c.rgb,vec3(${to.map((v) => v.toFixed(1))})/255.,k); return c; }`;
const base = { film: 0, exposure: 1, sat: 1, bounces: 4, spp: 400, grain: .009, quality: .92, far: 60, step: .8, post: post() };
/** 바로 위에서 내려다보는 카메라. 장면의 너비(wide)가 그림의 너비에 꼭 맞는다 */
const above = (w, h, wide = 16, far = 27) => ({ w, h, cam: [0, 0, far], at: [0, 0, 0], fov: (Math.atan((wide * h) / w / 2 / far) * 360) / Math.PI });
const TWO = `M mat(float id,vec3 p,vec3 n){ return lay(id<.5?${srgb(LIME)}:${srgb(ROLL)},p,n); }`;

/** 바닥에 난 틈에서 나와 아래로 놓이는 종이. cx 가운데, hw 너비의 반, sy 틈의 높이, low 뜯긴 끝, tooth 이의 너비, wave 놓인 종이의 물결 */
const feed = ({ cx, hw, sy, low, tooth = .3, curl = 1, wave = '0.' }) => `${LIB}
const float CX=${cx.toFixed(3)},HW=${hw.toFixed(3)},SY=${sy.toFixed(3)},LOW=${low.toFixed(3)};
float high(vec2 q){ float up=smoothstep(SY-2.4,SY-.25,q.y),t=max(LOW+2.3-q.y,0.); return .035+.26*up*up+${wave}+t*t*${(.165 * curl).toFixed(3)}*(1.+.3*q.x/HW)*smoothstep(0.,.8,t); }
vec2 map(vec3 p){ vec3 q=p-vec3(CX,0,0);
 float slot=sdBox(p-vec3(CX,SY+.1,-1.5),vec3(HW+.36,.20,1.8),.2),ground=smax(p.z,-slot,.07); vec2 d=vec2(ground,0.);
 float r=.24,h=high(q.xy); vec2 c=vec2(q.y-SY+.12,q.z-h+r); float dz=c.x<0.?abs(q.z-h)*.8:c.y<0.?abs(c.x-r):abs(length(c)-r); float d2=max(max(abs(q.x)-HW,LOW+saw(q.x+9.,${tooth.toFixed(2)},${(tooth * .5).toFixed(3)})-q.y),-q.z-1.6);
 return U(d,vec2(leaf(d2,dz),1.)); }
${light()}${TWO}`;

// 표지: 틈은 장의 y 5, 뜯긴 끝은 52.5, 종이는 가로 40~96(장면의 0.16 이 장의 1)
const cover = { ...base, ...above(1600, 900), glsl: feed({ cx: 2.88, hw: 4.48, sy: 3.66, low: -3.80, wave: '.02*(1.+sin(q.y*1.9+.4))' }) };
// 길게 나온 영수증. 가운데 토막은 어디나 똑같아서, 위 토막과 아래 토막을 이어 원하는 길이로 쓴다
const strip = { ...base, ...above(1000, 1800, 10, 34), post: post({ l: .05, r: .03, t: .01, b: .012 }), glsl: feed({ cx: -.1, hw: 4, sy: 8.3, low: -8.2, tooth: .3 }) };

// 가로로 넓은 영수증: 위아래가 모두 뜯겼고 네 귀가 조금씩 들렸다
const sheet = { ...base, ...above(1600, 900), post: post({ l: .02, r: .02, t: .03, b: .03 }), glsl: `${LIB}
const float HW=7.2,TOP=4.12,LOW=-4.02;
float high(vec2 q){ float t=max(LOW+1.9-q.y,0.),u=max(q.y-TOP+1.5,0.); return .035+t*t*(.13+.06*q.x/HW)+u*u*(.10-.05*q.x/HW)+.018*(1.+sin(q.y*1.6+q.x*.12)); }
vec2 map(vec3 p){ float d2=max(abs(p.x)-HW,max(LOW+saw(p.x+9.,.3,.15)-p.y,p.y-TOP+saw(p.x+9.15,.3,.15))); return U(vec2(p.z,0.),vec2(leaf(d2,abs(p.z-high(p.xy))*.8),1.)); }
${light()}${TWO}` };

// 크게 본 끝: 이 하나가 손가락만 하다. 그림의 위는 종이색 바탕으로 이어진다
const macro = { ...base, ...above(1600, 640), post: post({ t: .35 }, ROLL), glsl: `${LIB}
const float LOW=-1.55;
float high(vec2 q){ float t=max(LOW+3.4-q.y,0.); return .10+t*t*(.085+.02*sin(q.x*.31+.8)); }
vec2 map(vec3 p){ float x=p.x+8.7,e=saw(x,1.52,.86)+(vn(vec2(p.x*9.,3.))-.5)*.03; return U(vec2(p.z,0.),vec2(leaf((LOW+e-p.y)*.66,abs(p.z-high(p.xy))*.85-.012),1.)); }
${light({ size: .2 })}${TWO}` };

// ---------- 점으로 찍힌 사진 ----------
// 감열지 프린터처럼 점 하나는 찍히거나 안 찍히거나 둘 가운데 하나다. cell 점 하나의 크기(px), lift 밝기, gain 진하기. 안 찍힌 곳은 투명하다
const print = ({ cell = 4, gain = 1.25, mid = .52, gamma = 1 } = {}) => `
float bayer(ivec2 p){ int v=0,m=4; for(int i=0;i<3;i++){ int a=(p.x>>i)&1,b=(p.y>>i)&1; v+=((a^b)*2+b)*(m*m); m/=2; } return (float(v)+.5)/64.; }
vec4 post(vec4 c,vec2 px){ vec2 g=floor(px/${cell}.); float s=0.; for(int j=0;j<${cell};j++)for(int i=0;i<${cell};i++)s+=dot(img(g*${cell}.+vec2(i,j)+.5).rgb,vec3(.3,.59,.11)); s=pow(clamp(s/${cell * cell}.,0.,1.),${gamma.toFixed(2)}); s=(s-${mid.toFixed(2)})*${gain.toFixed(2)}+${mid.toFixed(2)}; return vec4(vec3(${INK.map((v) => v.toFixed(1))})/255.,s<bayer(ivec2(g))*.94+.03?1.:0.); }`;
const THINGS = `${LIB}
float box(vec3 p,vec3 b,float r){ return sdBox(p,b,r); }
float ell(vec3 p,vec3 r){ float k=length(p/r),j=length(p/(r*r)); return k*(k-1.)/j; }
/** 눕힌 책: b 는 크기의 반(가로, 두께, 세로). 앞쪽(+z)이 책등이다. 돌려주는 번호는 표지 10+n, 종이 5 */
vec2 book(vec3 p,vec3 b,float n){ float c=min(box(p-vec3(0,b.y-.035,0),vec3(b.x,.035,b.z),.02),box(p+vec3(0,b.y-.035,0),vec3(b.x,.035,b.z),.02)); c=min(c,box(p-vec3(0,0,b.z-.03),vec3(b.x,b.y,.04),.025)); return U(vec2(c,10.+n),vec2(box(p+vec3(0,0,.05),vec3(b.x-.06,b.y-.05,b.z-.06),.01),5.)); }
/** 세운 연필: 밑이 원점, 길이 l */
vec2 pen(vec3 p,float l,float id){ float d=ngon6(p.xz,.085),b=max(d,abs(p.y-l*.5)-l*.5); float t=p.y-l; return U(vec2(b,id),vec2(max((length(p.xz)-.088+t*.30)*.95,-t),t>.19?1.:4.)); }
`;
const NGON = `float ngon6(vec2 p,float r){ p=abs(p); return max(p.x*.866+p.y*.5,p.y)-r; }`;
const CAR = `vec2 car(vec3 p){ float b=box(p-vec3(0,.42,0),vec3(.95,.24,.42),.16); b=smin(b,box(p-vec3(-.08,.80,0),vec3(.52,.30,.36),.18),.06); float w=box(p-vec3(-.08,.86,0),vec3(.34,.14,.5),.05); vec2 r=vec2(max(b,-max(w,-(abs(p.z)-.33))),6.); vec3 q=vec3(abs(p.x)-.56,p.y-.25,abs(p.z)-.45); r=U(r,vec2(max(length(q.xy)-.25,abs(q.z)-.09)-.02,1.)); return U(r,vec2(max(length(q.xy)-.10,abs(q.z)-.13)-.01,5.)); }
/** 자동차 몸통의 색: 창문은 까맣다 */
float body(vec3 q){ return abs(abs(q.x+.08)-.19)<.13&&abs(q.y-.88)<.11&&abs(q.z)>.3?.015:.50; }
`;
// 뒤쪽은 종이처럼 희게 두어 물건만 찍힌다
const WALL = `vec3 back(vec3 rd){ return vec3(.94); }
`;
const shot = { film: .3, exposure: 1, sat: 0, bounces: 3, spp: 48, quality: .9, far: 60, step: .85 };

// 알뜰시장에 나온 물건: 책 세 권 위에 앉은 곰 인형, 연필꽂이, 나무 자동차, 구슬 팔찌
const goods = { ...shot, w: 1000, h: 640, post: print({ cell: 4 }), cam: [.7, 4.9, 14], at: [.10, 1.42, .2], fov: 19.9, glsl: `${NGON}${THINGS}${CAR}${WALL}
vec2 bear(vec3 p){ float d=ell(p-vec3(0,.72,0),vec3(.60,.70,.52)); vec3 q=vec3(abs(p.x),p.yz);
 d=smin(d,ell(p-vec3(0,1.68,.05),vec3(.56,.50,.49)),.16); vec3 e=q-vec3(.42,2.10,.0); d=smin(d,max(length(e)-.21,-(length(e-vec3(0,.02,.2))-.13)),.05);
 d=smin(d,sdCaps(q,vec3(.44,1.06,.10),vec3(.66,.52,.42),.17),.08); d=smin(d,sdCaps(q,vec3(.34,.22,.25),vec3(.52,.17,.92),.21),.10);
 vec2 r=vec2(d,2.); r=U(r,vec2(ell(p-vec3(0,1.56,.46),vec3(.24,.18,.17)),3.)); r=U(r,vec2(ell(p-vec3(0,1.64,.62),vec3(.085,.06,.05)),1.)); r=U(r,vec2(length(q-vec3(.21,1.78,.47))-.058,1.)); r=U(r,vec2(ell(q-vec3(.53,.17,1.09),vec3(.13,.13,.05)),3.)); return r; }
vec2 map(vec3 p){ vec2 d=vec2(p.y,0.); vec3 q;
 q=p-vec3(-.15,.27,-.35); q.xz*=rot(.10); d=U(d,book(q,vec3(1.75,.27,1.15),0.));
 q=p-vec3(-.02,.74,-.35); q.xz*=rot(-.13); d=U(d,book(q,vec3(1.5,.20,1.05),1.));
 q=p-vec3(-.12,1.18,-.35); q.xz*=rot(.05); d=U(d,book(q,vec3(1.62,.24,1.10),2.));
 q=p-vec3(-.12,1.42,-.30); q.xz*=rot(-.12); d=U(d,bear(q));
 q=p-vec3(-2.95,0.,.25); d=U(d,vec2(max(abs(length(q.xz)-.60)-.045,abs(q.y-.62)-.62)-.015,7.)); d=U(d,vec2(max(length(q.xz)-.6,abs(q.y-.06)-.05),7.));
 vec3 s=q-vec3(-.20,.1,.05); s.xy*=rot(.16); d=U(d,pen(s,2.0,4.)); s=q-vec3(.12,.1,.18); s.xy*=rot(-.13); d=U(d,pen(s,1.7,1.)); s=q-vec3(.10,.1,-.2); s.xy*=rot(-.05); s.yz*=rot(.08); d=U(d,pen(s,2.25,8.));
 s=q-vec3(-.22,1.2,-.22); s.xy*=rot(.10); d=U(d,vec2(box(s,vec3(.13,1.25,.025),.01),9.));
 q=p-vec3(2.75,0.,.55); q.xz*=rot(.42); d=U(d,car(q*1.0));
 q=p-vec3(-1.0,.158,2.15); float a=atan(q.z,q.x),n=6.2831853/14.,k=(floor(a/n)+.5)*n; vec3 b=q-vec3(cos(k)*.72,0,sin(k)*.72); d=U(d,vec2(length(b)-.158,mod(floor(a/n),2.)<.5?1.:6.));
 return d; }
${light({ dir: [-0.8, 1.15, 0.75], face: 1, amb: .36, size: .10, top: 5.5 })}
M mat(float id,vec3 p,vec3 n){ float c=.93; if(id<.5)c=.93; else if(id<1.5)c=.012; else if(id<2.5)c=.36; else if(id<3.5)c=.86; else if(id<4.5)c=.16; else if(id<5.5)c=.88; else if(id<6.5){ vec3 q=p-vec3(2.75,0.,.55); q.xz*=rot(.42); c=p.x>1.6?body(q):.50; } else if(id<7.5)c=abs(p.y-.92)<.10||abs(p.y-.22)<.05?.03:.52; else if(id<8.5)c=.30; else if(id<9.5)c=fract(p.y*5.)<.22&&p.x<-3.10?.02:.62; else { float k=id-10.; c=k<.5?.13:k<1.5?.80:.018; float u=p.x; if(n.z>.7){ if(k<.5&&abs(abs(u+.15)-1.35)<.07)c=.95; if(k>.5&&k<1.5&&abs(u-.25)<.62&&abs(p.y-.74)<.055)c=.02; if(k>1.5&&abs(u+.12)<.62&&abs(p.y-1.18)<.10)c=.95; } } return lay(vec3(c),p,n); }` };

// 새 책: 꽂아 둔 책 일곱 권과 기대어 선 한 권. 책등은 어두운 색부터 옅은 색까지 고루 섞고, 흰 이름표는 책등보다 좁게 붙여 구멍처럼 보이지 않게 한다
// [두께의 반, 높이, 책등의 색, 책등의 무늬(v 아래에서 위로 0~1, u 옆으로 -1~1)]
const BOOKS = [
  [.31, 2.50, .035, 'abs(v-.86)<.016||abs(v-.80)<.016||abs(v-.13)<.016?.95:c'],
  [.23, 2.12, .36, 'abs(v-.88)<.035||abs(v-.12)<.035?.02:c'],
  [.40, 2.78, .13, 'abs(v-.66)<.17&&abs(u)<.70?((abs(v-.71)<.016&&abs(u)<.44)||(abs(v-.64)<.016&&abs(u)<.30)?.02:.96):c'],
  [.21, 2.34, .02, 'abs(v-.90)<.012||abs(v-.86)<.012||abs(v-.82)<.012?.95:c'],
  [.33, 2.60, .50, 'abs(v-.58)<.20&&abs(u)<.62?.025:c'],
  [.25, 2.02, .09, 'abs(v-.74)<.09&&abs(u)<.60?.96:c'],
  [.34, 2.66, .28, 'abs(v-.84)<.022||abs(v-.77)<.022||abs(v-.16)<.022?.015:c'],
];
const books = (() => { let x = -3.62; const put = BOOKS.map(([w, h, c, look], i) => { x += w + .03; const at = x; x += w; return { at, w, h, c, i, look }; }), foot = x + .10; return { ...shot, w: 1240, h: 660, post: print({ cell: 4 }), cam: [-.3, 3.1, 14], at: [-.64, 1.30, 0], fov: 13.9, glsl: `${NGON}${THINGS}${WALL}
vec2 stand(vec3 p,float w,float h,float n){ return book(vec3(p.y-h*.5,p.x,p.z),vec3(h*.5,w,.95),n); }
vec3 lean(vec3 p){ p-=vec3(${(foot + .87).toFixed(3)},.0,0); p.xy*=rot(-.30); p-=vec3(.0,.085,0); return p; }
vec2 map(vec3 p){ vec2 d=vec2(p.y,0.);
 ${put.map(({ at, w, h, i }) => `d=U(d,stand(p-vec3(${at.toFixed(3)},0,0),${w.toFixed(3)},${h.toFixed(3)},${i}.));`).join('\n ')}
 d=U(d,stand(lean(p),.29,2.55,7.)); return d; }
${light({ dir: [-0.5, 1.1, 1.0], face: 1, amb: .34, size: .10, top: 5.5 })}
M mat(float id,vec3 p,vec3 n){ float c=.93,u=0.,v=0.; if(id>4.5&&id<5.5)c=.88; else if(id>9.5){ float k=id-10.; ${put.map(({ at, w, h, c, i, look }) => `if(abs(k-${i}.)<.5){ c=${c.toFixed(3)}; u=(p.x-(${at.toFixed(3)}))/${w.toFixed(3)}; v=p.y/${h.toFixed(2)}; if(n.z>.6)c=${look}; }`).join(' ')} if(k>6.5){ c=.05; v=lean(p).y/2.55; u=lean(p).x/.29; if(n.z>.6)c=abs(v-.70)<.12&&abs(u)<.62?.96:abs(v-.12)<.018?.95:c; } } return lay(vec3(c),p,n); }` }; })();

// 가장 많이 늘어난 장난감: 나무 자동차와 쌓은 토막
const toy = { ...shot, w: 560, h: 392, post: print({ cell: 4 }), cam: [-1.6, 2.2, 7.2], at: [.24, .74, 0], fov: 16.8, glsl: `${NGON}${THINGS}${CAR}${WALL}
vec3 at(vec3 p){ p-=vec3(-.28,0,.35); p.xz*=rot(-.32); return p; }
vec2 map(vec3 p){ vec2 d=vec2(p.y,0.); d=U(d,car(at(p))); vec3 q=p-vec3(1.30,.36,-.75); q.xz*=rot(.5); d=U(d,vec2(box(q,vec3(.36),.05),7.)); q=p-vec3(1.26,1.03,-.75); q.xz*=rot(-.2); d=U(d,vec2(box(q,vec3(.31),.05),8.)); q=p-vec3(1.27,1.34,-.75); d=U(d,vec2(max(length(vec3(q.x,q.y,q.z))-.29,-q.y),9.)); return d; }
${light({ dir: [-0.8, 1.15, 0.75], face: 1, amb: .36, size: .10, top: 5.5 })}
M mat(float id,vec3 p,vec3 n){ float c=.93; if(id<.5)c=.93; else if(id<1.5)c=.012; else if(id<5.5)c=.88; else if(id<6.5)c=body(at(p)); else if(id<7.5)c=.10; else if(id<8.5)c=.42; else c=.02; return lay(vec3(c),p,n); }` };

// 활동: 종이 위에 놓인 검은 연필(바탕이 투명하고 그림자까지 들어 있다). 왼쪽 위가 심이다
const under = `vec4 post(vec4 c,vec2 px){ c=calm(px); float s=0.; for(int j=-4;j<=4;j++)for(int i=-4;i<=4;i++)s+=img(px+vec2(-9.,13.)+vec2(i,j)*3.2).a; s=s/81.*.42; float al=c.a+(1.-c.a)*s; return vec4(mix(vec3(.10,.10,.08),c.rgb,al>0.?c.a/al:0.),al); }`;
const pencil = { ...base, ...above(1200, 620, 12), cut: true, post: `${calm} ${under}`, glsl: `${NGON}${LIB}
vec3 lie(vec3 p){ p.z-=.24; p.x=-p.x; p.xy*=rot(-.42); return p; }
vec2 map(vec3 p){ vec3 q=lie(p); vec2 y=q.yz; float d=ngon6(y,.235)-.015,r=length(y); float x=q.x; vec2 o=vec2(max(d,abs(x+.55)-3.85),1.); o=U(o,vec2(max(max(d,(r-.02-(5.05-x)*.142)*.98),max(3.3-x,x-5.0)),2.)); o=U(o,vec2(max(r-.262+.012*sin(x*42.),abs(x+4.66)-.27)*.8,3.)); return U(o,vec2(max(r-.235,abs(x+5.12)-.24)-.02,4.)); }
${light({ amb: .46, top: 3.2 })}
M mat(float id,vec3 p,vec3 n){ vec3 q=lie(p); if(id<1.5){ M m=lay(vec3(.016),p,n); vec3 h=normalize(normalize(vec3(-.62,.62,1.))+vec3(0,0,1)); float g=vn(vec2(q.x*.9,3.)); m.emit+=vec3(.07+.30*exp(-pow((q.x+1.9)/2.3,2.))+.16*exp(-pow((q.x-2.6)/.8,2.)))*pow(max(dot(n,h),0.),30.)*(.85+.3*g); return m; } if(id<2.5){ float r=length(q.yz); vec3 c=q.x>4.52?vec3(.02):r>.205&&ngon6(q.yz,.235)>-.03?vec3(.016):srgb(226.,190.,140.)*(.92+.14*vn(vec2(q.x*2.,atan(q.y,q.z)*22.))); return lay(c,p,n); } if(id<3.5)return lay(vec3(.52),p,n); return lay(${srgb([168, 190, 52])},p,n); }` };

export default { 'receipt-cover': cover, 'receipt-strip': strip, 'receipt-sheet': sheet, 'receipt-macro': macro, 'receipt-goods': goods, 'receipt-books': books, 'receipt-toy': toy, 'receipt-pencil': pencil };
