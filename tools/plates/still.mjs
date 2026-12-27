// '흙과 그릇' 벌의 그림: 점토와 유약 그릇, 감 가지, 아치와 계단, 늦은 오후의 창문 그림자.
// 해(긴 그림자)는 mat 안에서 바로 셈한다: 창틀 모양을 통과한 빛만 더하고, 물체에 가렸는지는 짧게 걸어가 본다. 그래서 얼룩이 적다.
const f = (v) => { const t = (+v).toFixed(4); return t.replace(/0+$/, '').replace(/\.$/, '.0'); };
const v3 = (p) => `vec3(${p.map(f).join(',')})`;

const LIB = `
vec2 map(vec3 p);
bool first=true;                       // 눈에서 바로 나간 빛인가(오려 낸 그림에서 벽과 바닥만 감춘다)
#define SEE if(distance(p,camP)<.4)first=true;
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float persim(vec3 p,float r){ float a=atan(p.z,p.x); vec3 q=p; q.y*=1.22; float l=length(q); float k=r*(1.+.028*cos(4.*a)*smoothstep(0.,.5,length(q.xz)/r)); k-=r*.16*exp(-dot(q.xz,q.xz)/(r*r*.07)); return (l-k)*.72; }
float calyx(vec3 p,float r){ float a=atan(p.z,p.x),l=length(p.xz); float R1=r*(.36+.3*pow(abs(cos(2.*a+.4)),1.4)); float y=p.y-(sqrt(max(r*r-l*l,0.))/1.22-r*.1*exp(-l*l/(r*r*.07))+.012+.10*l*l/r); return max(abs(y)-.011,l-R1)*.6; }
float pear(vec3 p,float r){ vec3 q=p; q.x+=.05*r*q.y; return smin(ell(q-vec3(0,r*.95,0),vec3(r,r*.95,r)),length(q-vec3(.0,r*2.05,0))-r*.46,r*1.1); }
// 책: 가운데에 놓인 x 너비, y 두께, z 깊이(반값). 돌려주는 둘째 값 1 은 표지, 2 는 종이. 등은 +z 쪽이거나 -x 쪽
vec2 book(vec3 p,vec3 b){ float c=min(sdBox(p-vec3(0,b.y-.022,0),vec3(b.x,.022,b.z),.012),sdBox(p+vec3(0,b.y-.022,0),vec3(b.x,.022,b.z),.012)); vec3 q=p-vec3(0,0,b.z-.02); c=min(c,max(sdBox(q,vec3(b.x,b.y,.05),.03),-q.z-.02)); float g=sdBox(p-vec3(0,0,-.03),vec3(b.x-.05,b.y-.03,b.z-.05),.004); return U(vec2(c,1.),vec2(g,2.)); }
float speck(vec2 q,float cell,float amount){ vec2 i=floor(q/cell),g=fract(q/cell)-.5; float s=0.; float k=h21(i+7.3); if(k<amount){ vec2 o=(vec2(h21(i+1.7),h21(i+9.1))-.5)*.6; float r=.08+.22*h21(i+4.4); s=smoothstep(r,r*.5,length(g-o)); } return s; }
float vis(vec3 ro,vec3 rd){ float t=.015; for(int i=0;i<110;i++){ float h=map(ro+rd*t).x; if(h<.0007)return 0.; t+=h*.95; if(t>12.)break; } return 1.; }
vec2 disk(){ float a=rnd()*6.2831853,q=sqrt(rnd()); return q*vec2(cos(a),sin(a)); }
float bars(float x,float half1,float w){ return smoothstep(-.004,.004,half1-abs(x))*(1.-smoothstep(w+.004,w-.004,abs(x))); }
`;
// 해: 방향, 색과 세기, 창(왼쪽 벽 x=wx 에 있는 창. z0 z1 y0 y1 은 창의 범위, nz ny 는 살로 나눈 칸 수), 번짐
const sun = ({ dir, col, wx, z0, z1, y0, y1, nz = 2, ny = 3, bar = .07, blur = .05, arch = false, gate = '' }) => `
vec3 direct(vec3 p,vec3 n){ vec3 L=normalize(${v3(dir)}); vec2 j=disk(); vec3 T=normalize(cross(L,vec3(0,1,0))),B=cross(T,L); vec3 l=normalize(L+(T*j.x+B*j.y)*.016); float nl=dot(n,l); if(nl<=0.)return vec3(0);
 float t=(${f(wx)}-p.x)/L.x; vec3 q=p+L*t; vec2 w=vec2(q.z,q.y)+disk()*${f(blur)};
 vec2 a=vec2(${f(z0)},${f(y0)}),b=vec2(${f(z1)},${f(y1)}),u=(w-a)/(b-a); float g=0.; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec2 cell=(b-a)/vec2(${f(nz)},${f(ny)}),m=abs(fract(u*vec2(${f(nz)},${f(ny)}))-.5)*cell; g=(m.x<cell.x*.5-${f(bar)}&&m.y<cell.y*.5-${f(bar)})?1.:0.; }
 ${arch ? `{ float hw=(b.x-a.x)*.5; vec2 k=vec2(w.x-(a.x+b.x)*.5,w.y-(b.y-hw)); if(k.y>0.&&length(k)>hw-${f(bar)})g=0.; }` : ''}${gate}
 if(g<=0.)return vec3(0); return ${v3(col)}*g*nl*vis(p+n*.012,l); }
M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); m.emit+=m.c*direct(p,n); first=false; return m; }
`;
// 회벽: 손으로 바른 자국
const PLASTER = `
float plaster(vec2 q){ return .012*(vn(q*1.7)+.5*vn(q*4.3+3.))+.0016*vn(q*38.); }
vec3 wash(vec3 c,vec2 q){ float a=fbm(q*.8+4.),b=vn(q*9.); return c*(.93+.12*a+.03*b); }
`;

// ---------- 가지: 점들을 잇는 부드러운 줄기와 곁가지, 끝에 달린 감 ----------
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const curve = (pts, n) => { const out = []; const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const u = k / n; out.push([0, 1, 2].map((c) => { const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]; return b + .5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); })); } out.push(pts.at(-1)); return out; };
const branch = (name, arms, seed) => { const r = rng(seed), A = [], B = []; let lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const { pts, r1, r2, n = 2, kink = .025 } of arms) { const c = curve(pts, n).map((p, i, all) => (i && i < all.length - 1 ? p.map((v) => v + (r() - .5) * 2 * kink) : p)), R = (i) => (r1 + (r2 - r1) * (i / (c.length - 1))) * (i && i % 2 === 0 ? 1.35 : 1);
    for (let i = 0; i < c.length - 1; i++) { A.push(`vec4(${[...c[i], R(i)].map(f)})`); B.push(`vec4(${[...c[i + 1], R(i + 1)].map(f)})`); }
    for (const p of c) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - .06); hi[k] = Math.max(hi[k], p[k] + .06); } }
  const mid = lo.map((v, k) => (v + hi[k]) / 2), half = lo.map((v, k) => (hi[k] - v) / 2), N = A.length;
  return `const vec4 ${name}A[${N}]=vec4[${N}](${A}); const vec4 ${name}B[${N}]=vec4[${N}](${B});
float ${name}(vec3 p){ float b=sdBox(p-${v3(mid)},${v3(half)},0.); if(b>.25)return b; float d=1e5; for(int i=0;i<${N};i++){ vec4 u=${name}A[i],v=${name}B[i]; d=smin(d,cap2(p,u.xyz,v.xyz,u.w,v.w),.02); } return d; }`; };
// 가지 끝에 달린 감: [점, 크기, 기울기]
const hang = (name, list, r) => { const N = list.length; return `const vec4 ${name}P[${N}]=vec4[${N}](${list.map(([p, k = 1]) => `vec4(${[p[0], p[1] - r * k * .8, p[2], r * k].map(f)})`)}); const float ${name}T[${N}]=float[${N}](${list.map((x) => f(x[2] || 0))});
vec2 ${name}(vec3 p){ int k=0; float m=1e5; for(int i=0;i<${N};i++){ float d=length(p-${name}P[i].xyz)-${name}P[i].w; if(d<m){m=d;k=i;} } vec4 s=${name}P[k]; if(m>.25)return vec2(m-.1,5.); vec3 q=p-s.xyz; q.xy*=rot(${name}T[k]); return U(vec2(persim(q,s.w),5.),vec2(calyx(q,s.w),6.)); }`; };

const JAR = [.41, .70, .87, .94, .92, .80, .56, .38];           // 달항아리
// 물레로 빚은 그릇: y 는 0(바닥)~h, R 은 아래에서 위로 여덟 곳의 반지름, th 는 벽 두께의 반. 반지름은 다항식 하나로 바꾸어 적는다(셰이더가 짧아진다)
const lathe = (name, R, h, th) => { const top = Math.max(...R);
  return `const float ${name}R[10]=float[10](${[2 * R[0] - R[1], ...R, 2 * R[7] - R[6]].map(f)});
float ${name}r(float y){ float x=clamp(y/${f(h)},0.,1.)*6.9999; int i=int(x); float u=x-float(i),a=${name}R[i],b=${name}R[i+1],c=${name}R[i+2],d=${name}R[i+3]; return b+.5*u*(c-a+u*(2.*a-5.*b+4.*c-d+u*(3.*(b-c)+d-a))); }
float ${name}(vec3 p){ float l=length(p.xz),e=abs(p.y-${f(h / 2)})-${f(h / 2)},b=max(l-${f(top + .06)},e); if(b>.3)return b; float r=${name}r(p.y),s=(${name}r(p.y+.02)-r)/.02,d=(l-r)/sqrt(1.+s*s); return smax(smax(d,e,${f(th * 1.6)}),-max(d+${f(th * 2)},${f(th * 2)}-p.y),${f(th * 1.6)}); }`; };

const COVER_ARMS = [
  { pts: [[2.15, .9, .2], [2.1, 1.75, .25], [1.75, 2.45, .35], [1.0, 2.98, .45], [.05, 3.2, .5], [-.95, 3.14, .55], [-1.8, 2.86, .6]], r1: .05, r2: .014, n: 3 },
  { pts: [[1.75, 2.45, .35], [1.72, 2.95, .3], [1.98, 3.4, .2], [2.0, 3.78, .15]], r1: .03, r2: .012 },
  { pts: [[1.0, 2.98, .45], [.72, 3.4, .4], [.28, 3.68, .35], [-.1, 3.76, .3]], r1: .026, r2: .01 },
  { pts: [[.05, 3.2, .5], [-.2, 2.9, .6], [-.28, 2.62, .62]], r1: .02, r2: .011 },
  { pts: [[-.95, 3.14, .55], [-1.3, 3.4, .5], [-1.62, 3.5, .5]], r1: .017, r2: .009 },
  { pts: [[2.12, 1.5, .22], [2.5, 2.15, .3], [2.95, 2.6, .35], [3.2, 3.1, .3]], r1: .032, r2: .011 },
  { pts: [[2.95, 2.6, .35], [3.3, 2.66, .4], [3.5, 2.5, .42]], r1: .018, r2: .011 },
];
const COVER = `${LIB}${PLASTER}
${lathe('jar', JAR, 1.72, .032)}
${branch('twig', COVER_ARMS, 7)}
${hang('kaki', [[[-.28, 2.62, .62], 1, .1], [[-1.8, 2.86, .6], 1.05, -.12], [[-.1, 3.76, .3], .9, .2], [[2.0, 3.78, .15], .8, 0], [[3.5, 2.5, .42], .95, .1], [[1.02, .655 + .192, .62], .29 / .24, 0]], .24)}
vec2 map(vec3 p){ SEE
 vec2 d=vec2(1e5,0.);
 if(!(cut&&first)){
  float w=p.z+1.7; float ax=p.x-2.3; float ar=p.y<2.55?abs(ax)-1.42:length(vec2(ax,p.y-2.55))-1.42;
  float wall=w>.08?w:w-plaster(p.xy);
  float hole=max(ar,-(p.z+3.1)); wall=smax(wall,-hole,.05); float room=min(p.z+3.1,wall); d=vec2(min(wall,p.z+3.1),p.z<-1.74?2.:1.);
  float fl=p.y>.08?p.y:p.y-plaster(p.xz+7.)*.6; float all=smin(d.x,fl,.32); d=vec2(all,fl<d.x&&p.z>-1.74?1.:d.y);
  float pl=sdBox(p-vec3(2.55,.21,.05),vec3(2.0,.21,.95),.035); d=U(d,vec2(pl,10.));
  vec3 q=p-vec3(3.72,.42,.22); q.xz*=rot(-.22); vec2 bk=book(q-vec3(0,.115,0),vec3(.62,.115,.44)); d=U(d,vec2(bk.x,bk.y<1.5?7.:8.)); q=p-vec3(3.70,.65,.2); q.xz*=rot(.12); bk=book(q-vec3(0,.085,0),vec3(.54,.085,.4)); d=U(d,vec2(bk.x,bk.y<1.5?9.:8.));
  d=U(d,vec2(pear(p-vec3(3.62,.815,.2),.235),11.)); d=U(d,vec2(cap2(p,vec3(3.605,1.34,.2),vec3(3.67,1.56,.22),.016,.022),4.));
 }
 d=U(d,vec2(jar(p-vec3(2.15,.42,.15)),3.));
 d=U(d,vec2(twig(p),4.));
 d=U(d,kaki(p));
 return d; }
M skin(float id,vec3 p,vec3 n){ M m=mk(vec3(.8),.95);
 if(id<1.5) m.c=wash(srgb(236.,214.,186.),p.z<-1.5?p.xy:p.xz);
 else if(id<2.5) m.c=wash(srgb(182.,108.,80.),p.xy);
 else if(id<3.5){ vec3 q=p-vec3(2.15,.42,.15); float a=atan(q.z,q.x); float s=speck(vec2(a*1.1,q.y),.055,.3); float e=q.y-.16-.05*vn(vec2(a*3.,1.))-.03*vn(vec2(a*9.,4.)); m.c=srgb(243.,234.,216.)*(.93+.09*vn(vec2(a*2.,q.y*2.5))); m.c=mix(m.c,srgb(120.,80.,50.),s*.65); m.coat=1.; m.rough=.24; if(e<0.){ m.c=srgb(186.,120.,84.)*(.9+.15*vn(vec2(a*20.,q.y*60.))); m.coat=0.; m.rough=.95; } }
 else if(id<4.5) m.c=srgb(92.,66.,48.)*(.75+.5*vn(p.xy*24.));
 else if(id<5.5){ m.c=mix(srgb(226.,96.,34.),srgb(238.,132.,48.),vn(p.xy*5.)); m.coat=1.; m.rough=.34; }
 else if(id<6.5) m.c=srgb(110.,92.,54.)*(.8+.4*vn(p.xz*30.));
 else if(id<7.5) m.c=srgb(112.,108.,66.)*(.92+.12*vn(p.xz*60.));
 else if(id<8.5) m.c=srgb(244.,234.,212.)*(.86+.14*step(.35,fract(p.y*55.)));
 else if(id<9.5) m.c=srgb(214.,176.,128.)*(.92+.12*vn(p.xz*60.));
 else if(id<10.5) m.c=wash(srgb(232.,206.,176.),p.xz+p.xy*.7);
 else { m.c=mix(srgb(190.,172.,84.),srgb(208.,176.,92.),vn(p.xy*4.)); m.c=mix(m.c,srgb(120.,92.,44.),speck(p.xy+p.zz,.035,.35)*.6); m.coat=1.; m.rough=.45; }
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(214.,186.,158.),srgb(214.,214.,214.),clamp(rd.y*.6+.5,0.,1.))*.62; c+=vec3(1.,.93,.84)*3.4*soft(rd,vec3(-.95,.5,.62),.34,.1); return c; }
${sun({ dir: [-.86, .52, .62], col: [2.9, 2.3, 1.68], wx: -9, z0: 4.4, z1: 9.2, y0: 6.75, y1: 10.9, nz: 3, ny: 3, bar: .09, blur: .07 })}`;


// ---------- 여러 장면이 함께 쓰는 재질 ----------
const SKINS = `
M kakiSkin(vec3 p){ M m=mk(mix(srgb(226.,96.,34.),srgb(238.,132.,48.),vn(p.xy*5.)),.34); m.coat=1.; return m; }
M stemSkin(vec3 p){ return mk(srgb(92.,66.,48.)*(.75+.5*vn(p.xy*24.)),.95); }
M calyxSkin(vec3 p){ return mk(srgb(110.,92.,54.)*(.8+.4*vn(p.xz*30.)),.95); }
M paperSkin(vec3 p){ return mk(srgb(244.,234.,212.)*(.86+.14*step(.35,fract(p.y*55.))),.95); }
M linen(vec3 c,vec3 p){ return mk(c*(.9+.09*vn(p.xz*70.)+.07*vn(p.xy*70.)),.95); }
M clay(vec3 c,vec3 q){ float a=atan(q.z,q.x); return mk(c*(.86+.16*vn(vec2(a*2.,q.y*46.))+.08*vn(vec2(a*30.,q.y*30.))),.96); }
// 유약: 점이 박히고, 아래로 갈수록 살짝 짙다
M glaze(vec3 c,vec3 dotc,vec3 q,float many){ float a=atan(q.z,q.x); M m=mk(c*(.92+.1*vn(vec2(a*2.,q.y*2.5))),.24); m.c=mix(m.c,dotc,speck(vec2(a*1.1,q.y),.055,many)*.65); m.coat=1.; return m; }
`;
const FRUIT_ARMS = [{ pts: [[.05, 0, 0], [.03, .16, .01], [.1, .3, .02]], r1: .018, r2: .024, n: 1, kink: 0 }];
const FRUIT = `${LIB}${PLASTER}${SKINS}
${lathe('bowl', [.40, .36, .56, .80, .96, 1.06, 1.12, 1.15], .82, .03)}
${hang('kaki', [[[-.52, 3.2 + .27, .3], 1, .22], [[.16, 3.18 + .27, .52], 1.04, -.12], [[-.1, 3.62 + .24, .08], .98, -.25], [[.98, .13 + .25, 1.42], 1.0, .1]], .335)}
vec2 map(vec3 p){ SEE
 float w=p.z+1.5; w=w>.08?w:w-plaster(p.xy); float fl=p.y>.08?p.y:p.y-plaster(p.xz+7.)*.6; vec2 d=vec2(smin(w,fl,.3),1.);
 vec3 q=p-vec3(0,.95,0); float ax=q.x,ho=q.y<.12?abs(ax)-.5:length(vec2(ax,q.y-.12))-.5; d=U(d,vec2(smax(sdBox(q,vec3(1.02,.95,.8),.03),-max(ho,-(q.z+.35)),.03),2.));
 q=p-vec3(.02,2.03,.0); q.xz*=rot(.16); vec2 bk=book(q,vec3(.86,.12,.62)); d=U(d,vec2(bk.x,bk.y<1.5?7.:8.)); q=p-vec3(-.03,2.25,.0); q.xz*=rot(-.1); bk=book(q,vec3(.78,.09,.56)); d=U(d,vec2(bk.x,bk.y<1.5?9.:8.));
 d=U(d,vec2(bowl(p-vec3(0,2.345,.0)),3.));
 q=p-vec3(.52,3.02,.02); q.xy*=rot(-.34); d=U(d,vec2(pear(q,.34),11.)); d=U(d,vec2(cap2(q,vec3(.0,.80,0),vec3(.05,1.04,.02),.018,.026),4.));
 d=U(d,kaki(p)); return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(wash(srgb(140.,136.,102.),p.z<-1.3?p.xy:p.xz),.95);
 else if(id<2.5) m=mk(wash(srgb(196.,112.,80.),p.xy+p.zz)*(.93+.1*vn(p.xy*30.)),.95);
 else if(id<3.5){ vec3 q=p-vec3(0,2.345,0); m=glaze(srgb(244.,235.,216.),srgb(120.,80.,50.),q,.3); float a=atan(q.z,q.x); if(q.y<.13+.03*vn(vec2(a*4.,2.)))m=clay(srgb(176.,112.,78.),q); }
 else if(id<4.5) m=stemSkin(p); else if(id<5.5) m=kakiSkin(p); else if(id<6.5) m=calyxSkin(p);
 else if(id<7.5) m=linen(srgb(92.,58.,42.),p); else if(id<8.5) m=paperSkin(p); else if(id<9.5) m=linen(srgb(222.,196.,154.),p);
 else { m=mk(mix(srgb(186.,170.,80.),srgb(208.,176.,92.),vn(p.xy*4.)),.45); m.c=mix(m.c,srgb(120.,92.,44.),speck(p.xy+p.zz,.035,.35)*.6); m.coat=1.; }
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(200.,176.,146.),srgb(212.,214.,210.),clamp(rd.y*.6+.5,0.,1.))*.6; c+=vec3(1.,.93,.84)*3.4*soft(rd,vec3(-.95,.5,.62),.34,.1); return c; }
${sun({ dir: [-.86, .52, .62], col: [2.7, 2.15, 1.6], wx: -9, z0: 3.6, z1: 7.6, y0: 6.9, y1: 11.4, nz: 3, ny: 3, bar: .1, blur: .06 })}`;

// 흘러내린 유약: 0 보다 크면 유약 안쪽(가장자리까지의 거리). top 위로는 모두 유약, 그 아래로 손가락처럼 내려온다
const DRIP = `float drip(vec2 q,float top,float cell,float len){ float g=q.y-top-.06*sin(q.x*1.7+.6)-.03*sin(q.x*4.1); for(int o=-1;o<=1;o++){ float c=floor(q.x/cell)+float(o),h=h21(vec2(c,3.)),x=(c+.5+(h21(vec2(c,8.))-.5)*.4)*cell,l=len*(.12+.88*h*h),w=cell*(.17+.16*h21(vec2(c,5.))); vec2 a=vec2(q.x-x,q.y-(top-l)); a.y=min(a.y,0.); w*=1.+.18*smoothstep(.5*l,0.,abs(q.y-top+l)); g=smax(g,w-length(a),cell*.42); } return g; }`;
// 가까이에서 보는 유약: 덩어리의 한가운데(세로줄)에서도 높이가 꺾이지 않게 거리를 둥글게 바꾼다
const DRIP_ROUND = DRIP.replace('w-length(a)', 'sqrt(w*w*1.8)-sqrt(dot(a,a)+w*w*.8)');
// 아주 가까이에서 본 그릇: 붉은 흙 위로 크림색 유약이 흘러내리다 멈춘 자리
const GLAZE = `${LIB}${SKINS}
${DRIP_ROUND}
vec2 pot(vec3 p){ float a=atan(p.x,p.z); return vec2(a*4.,p.y); }
vec2 map(vec3 p){ SEE vec3 c=p-vec3(0,0,-4.); float l=length(c*vec3(1.,.82,1.)); float base=l-4.; if(base>.3)return vec2(base-.12,1.);
 vec2 q=pot(c); float ring=.010*sin(q.y*26.+1.2*vn(vec2(q.x*.8,q.y*2.)))+.012*vn(vec2(q.x*1.3,q.y*9.))+.0035*vn(q*60.); float g=drip(q,.62,.74,1.15); float th=.1*(sqrt(1.02-exp(-max(g,0.)*16.))-.1414)+.010*vn(q*3.);
 float cl=base-ring, gl=g>0.?base-th:length(vec2(g,max(base,0.)))+.002; return gl<cl?vec2(gl*mix(.2,.55,smoothstep(.0,.06,abs(g))),2.):vec2(cl*.7,1.); }
M skin(float id,vec3 p,vec3 n){ vec3 c=p-vec3(0,0,-4.); vec2 q=pot(c); M m; if(id<1.5){ m=mk(srgb(172.,82.,54.)*(.82+.2*vn(vec2(q.x*1.5,q.y*14.))+.14*vn(q*48.)),.97); m.c=mix(m.c,srgb(92.,46.,32.),speck(q,.045,.22)*.6); m.c=mix(m.c,srgb(196.,120.,86.),speck(q+5.,.06,.12)*.3); }
 else { m=mk(srgb(242.,230.,206.)*(.94+.08*vn(q*2.)),.16); float g=drip(q,.62,.74,1.15); m.c=mix(srgb(206.,150.,106.),m.c,smoothstep(.0,.075,g)); m.c=mix(m.c,srgb(116.,76.,46.),speck(q,.07,.38)*.7); m.c=mix(m.c,srgb(150.,110.,74.),speck(q+3.,.03,.2)*.5); m.coat=1.; } return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(190.,150.,124.),srgb(214.,210.,204.),clamp(rd.y*.6+.5,0.,1.))*.42; float wx=dot(rd,normalize(vec3(-.75,.62,.5))); vec3 u=normalize(cross(vec3(0,1,0),vec3(-.75,.62,.5))); float a=dot(rd,u),b=rd.y-.62; if(wx>.6&&abs(a)<.34&&abs(b)<.26&&abs(a)>.015&&abs(b)>.012)c+=vec3(1.,.94,.86)*4.2; return c; }
${sun({ dir: [-.8, .5, .42], col: [2.3, 1.8, 1.32], wx: -9, z0: -20, z1: 30, y0: -20, y1: 40, nz: 1, ny: 1, bar: 0, blur: .01 })}`;

// 네 그릇: 책 네 권의 자리(가로 네 칸의 가운데에 맞춘다)
const EWER = [.40, .56, .66, .68, .60, .42, .30, .34];
const ROW = `${LIB}${PLASTER}${SKINS}
${lathe('bowl', [.42, .38, .56, .74, .87, .95, 1.0, 1.02], .80, .028)}
${lathe('urn', [.40, .60, .72, .76, .73, .62, .47, .43], 1.12, .03)}
${lathe('ewer', EWER, 1.62, .03)}
${lathe('bottle', [.42, .52, .55, .50, .32, .155, .125, .20], 2.38, .026)}
vec2 map(vec3 p){ SEE
 float w=p.z+1.5; w=w>.08?w:w-plaster(p.xy); float fl=p.y>.08?p.y:p.y-plaster(p.xz+7.)*.6; vec2 d=vec2(smin(w,fl,.5),1.);
 d=U(d,vec2(bowl(p-vec3(-3.62,0,.1)),2.));
 vec3 q=p-vec3(-1.21,0,.1); d=U(d,vec2(urn(q),3.)); d=U(d,vec2(smin(max(ell(q-vec3(0,1.13,0),vec3(.46,.17,.46)),1.12-q.y),length(q-vec3(0,1.37,0))-.095,.06),3.5));
 q=p-vec3(1.21,0,.1); vec3 e=q; e.x*=1.-.26*smoothstep(1.2,1.62,e.y)*smoothstep(0.,.3,-e.x); float j=ewer(e); if(length(q-vec3(.6,.95,0))<1.1){ vec3 h=q-vec3(.52,.98,0); float ring=length(vec2(length(h.xy*vec2(1.,.86))-.43,h.z*.75))-.062; ring=smax(ring,-(q.x-.34),.05); j=smin(j,ring*.85,.06); } d=U(d,vec2(j,4.));
 d=U(d,vec2(bottle(p-vec3(3.62,0,.1)),5.)); return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(wash(srgb(230.,200.,176.),p.z<-1.2?p.xy:p.xz),.95);
 else if(id<2.5){ vec3 q=p-vec3(-3.62,0,.1); m=glaze(srgb(243.,234.,216.),srgb(120.,80.,50.),q,.3); float a=atan(q.z,q.x); if(q.y<.13+.03*vn(vec2(a*4.,2.)))m=clay(srgb(176.,112.,78.),q); }
 else if(id<3.8){ vec3 q=p-vec3(-1.21,0,.1); m=clay(srgb(184.,106.,78.),q); }
 else if(id<4.5){ vec3 q=p-vec3(1.21,0,.1); float a=atan(q.z,q.x),e=.42+.10*vn(vec2(a*2.6,1.))+.05*vn(vec2(a*8.,4.)); m=glaze(srgb(104.,104.,68.),srgb(66.,56.,32.),q,.35); m.c=mix(srgb(150.,120.,70.),m.c,smoothstep(e,e+.12,q.y)); if(q.y<e)m=clay(srgb(198.,150.,112.),q); }
 else { vec3 q=p-vec3(3.62,0,.1); float a=atan(q.z,q.x),e=.20+.06*vn(vec2(a*3.,6.)); m=glaze(srgb(78.,52.,40.),srgb(150.,96.,60.),q,.4); m.c=mix(m.c,srgb(150.,88.,52.),smoothstep(2.2,2.38,q.y)); if(q.y<e)m=clay(srgb(176.,112.,78.),q); }
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(214.,186.,160.),srgb(214.,214.,212.),clamp(rd.y*.6+.5,0.,1.))*.62; c+=vec3(1.,.93,.84)*3.6*soft(rd,vec3(-.95,.5,.72),.34,.1); return c; }
${sun({ dir: [-.86, .40, .58], col: [2.6, 2.08, 1.55], wx: -12, z0: 3.6, z1: 13.4, y0: 3.4, y1: 7.9, nz: 5, ny: 2, bar: .11, blur: .07 })}`;

// 네 계단: 앞면에 글이 올라간다. 카메라가 정면이라 앞면은 반듯한 네모로 보인다(계단의 이음매는 장 너비의 26, 49, 72 자리)
const stepTop = (i) => 1.98 + .60 * i;
const STAIRS = `${LIB}${PLASTER}${SKINS}
${lathe('cup', [.20, .27, .31, .33, .34, .345, .35, .355], .50, .024)}
${lathe('pot', [.24, .29, .31, .32, .32, .32, .32, .325], .66, .024)}
${hang('kaki', [[[.72, stepTop(2) + .27 + .25, .15], 1, .08], [[1.39, stepTop(2) + .27 + .20, .35], .86, -.22]], .34)}
vec2 map(vec3 p){ SEE
 float w=p.z+1.4; vec2 d=vec2(w>.08?w:w-plaster(p.xy),1.);
 float s=1e5; for(int i=0;i<4;i++){ float h=1.98+float(i)*.60; vec3 q=p-vec3(-3.479+2.254*float(i),h*.5-.5,-.2); q.x-=i==3?.5:i==0?-.5:0.; s=min(s,sdBox(q,vec3(1.127+(i==3||i==0?.5:0.),h*.5+.5,1.2),.03)); } s=s>.05?s:s-plaster(p.xy+p.zz+3.)*.4; d=U(d,vec2(s,2.));
 d=U(d,vec2(cup(p-vec3(-3.55,1.98,.25)),3.)); if(length(p-vec3(-3.55,2.24,.25))<1.){ vec3 q=p-vec3(-3.16,2.25,.25); float ring=length(vec2(length(q.xy)-.13,q.z))-.034; d=U(d,vec2(smax(ring,-(q.x+.05),.03),3.)); d=U(d,vec2(max(length(p.xz-vec2(-3.55,.25))-.32,abs(p.y-2.37)-.01),12.)); }
 vec3 q=p-vec3(-1.22,2.58+.13,.1); q.xz*=rot(-.12); vec2 bk=book(q,vec3(.74,.13,.52)); d=U(d,vec2(bk.x,bk.y<1.5?7.:8.)); q=p-vec3(-1.27,2.58+.26+.095,.1); q.xz*=rot(.14); bk=book(q,vec3(.66,.095,.47)); d=U(d,vec2(bk.x,bk.y<1.5?9.:8.));
 q=p-vec3(-1.18,2.58+.45+.07,.1); q.xz*=rot(-.05); bk=book(q,vec3(.58,.07,.42)); d=U(d,vec2(bk.x,bk.y<1.5?10.:8.));
 d=U(d,kaki(p));
 q=p-vec3(3.42,3.78,.2); d=U(d,vec2(pot(q),4.)); { vec3 e=q; e.xy*=rot(-.16); d=U(d,vec2(sdCyl(e-vec3(.02,.72,.05),.038,.58,.008),11.)); e=q; e.xy*=rot(.22); d=U(d,vec2(sdCyl(e-vec3(-.02,.62,-.05),.036,.55,.008),13.)); e=q; e.xy*=rot(.03); d=U(d,vec2(cap2(e,vec3(.05,.1,-.1),vec3(.06,1.30,-.1),.024,.03),14.)); d=U(d,vec2(ell(e-vec3(.06,1.42,-.1),vec3(.055,.17,.055)),15.)); }
 return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(wash(srgb(132.,128.,90.),p.xy),.95); else if(id<2.5) m=mk(wash(srgb(102.,98.,64.),abs(n.y)>.6?p.xz:p.xy+p.zz)*(.95+.08*vn(p.xy*40.)),.95);
 else if(id<3.5) m=glaze(srgb(244.,235.,216.),srgb(120.,80.,50.),p-vec3(-3.55,1.98,.25),.3); else if(id<4.5){ vec3 q=p-vec3(3.42,3.78,.2); m=clay(srgb(190.,104.,72.),q); }
 else if(id<5.5) m=kakiSkin(p); else if(id<6.5) m=calyxSkin(p); else if(id<7.5) m=linen(srgb(178.,92.,60.),p); else if(id<8.5) m=paperSkin(p); else if(id<9.5) m=linen(srgb(226.,204.,164.),p); else if(id<10.5) m=linen(srgb(92.,58.,42.),p);
 else if(id<11.5) m=mk(srgb(214.,164.,96.),.6); else if(id<12.5){ m=mk(srgb(120.,62.,28.),.1); m.coat=1.; } else if(id<13.5) m=mk(srgb(70.,48.,38.),.5); else if(id<14.5) m=mk(srgb(206.,176.,128.),.7); else m=mk(srgb(66.,46.,36.),.9);
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(186.,170.,140.),srgb(212.,212.,206.),clamp(rd.y*.6+.5,0.,1.))*.52; c+=vec3(1.,.93,.84)*3.*soft(rd,vec3(-.95,.5,.62),.34,.1); return c; }
${sun({ dir: [-.86, .47, .56], col: [2.9, 2.3, 1.7], wx: -9, z0: 3.9, z1: 12, y0: 6.6, y1: 11.3, nz: 4, ny: 2, bar: .1, blur: .06, gate: ' if(p.z>.96)g=0.;' })}`;

// 큰 숫자 앞에 서는 주전자(투명 바탕): 올리브색 유약 위로 크림색 유약이 흘렀다
const JUG_ARMS = [
  { pts: [[.05, 1.2, 0], [-.05, 1.9, .05], [-.3, 2.7, .1], [-.42, 3.25, .1]], r1: .02, r2: .012, kink: .01 },
  { pts: [[.0, 1.2, 0], [.1, 2.0, -.05], [.2, 2.75, -.05], [.12, 3.62, -.05]], r1: .02, r2: .012, kink: .01 },
  { pts: [[-.05, 1.2, .05], [.25, 1.95, .1], [.62, 2.5, .15], [.86, 2.92, .15]], r1: .02, r2: .012, kink: .01 },
];
const POD = JUG_ARMS.map(({ pts }, i) => { const a = pts.at(-1), b = pts.at(-2), d = a.map((v, k) => v - b[k]), l = Math.hypot(...d); return { at: a, tilt: Math.asin(d[0] / l), r: [.15, .17, .135][i] }; });
const JUG = `${LIB}${SKINS}${DRIP}
${lathe('ewer', [.44, .66, .80, .84, .76, .55, .40, .45], 2.0, .034)}
${branch('stem', JUG_ARMS, 11)}
vec2 pods(vec3 p){ vec2 d=vec2(1e5,6.); ${POD.map((o) => `{ vec3 q=p-${v3(o.at)}; q.xy*=rot(${f(o.tilt)}); float a=atan(q.z,q.x),b=length(q)-${f(o.r * 1.7)}; if(b>.2)d=U(d,vec2(b,6.)); else { float k=ell(q-vec3(0,${f(o.r * .9)},0),vec3(${f(o.r)},${f(o.r * 1.08)},${f(o.r)})*(1.+.03*cos(a*10.))); k=smin(k,max(length(q.xz)-${f(o.r * .72)}*(1.+.1*cos(a*10.)),abs(q.y-${f(o.r * 2)})-.014),.03); d=U(d,vec2(k*.8,6.)); } }`).join('\n')} return d; }
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) d=vec2(min(p.y,p.z+3.),1.);
 vec3 e=p; e.x*=1.-.28*smoothstep(1.45,2.0,e.y)*smoothstep(0.,.35,-e.x); float j=ewer(e);
 if(j<.09&&p.y>.7){ float g=drip(vec2(atan(e.z,e.x)*1.15+3.,e.y),1.42,.42,.62); g=1.-clamp(g/.07,0.,1.); j-=.03*sqrt(max(1.-g*g,0.)); }
 if(length(p-vec3(.75,1.15,0))<1.3){ vec3 h=p-vec3(.62,1.2,0); float ring=length(vec2(length(h.xy*vec2(1.,.84))-.55,h.z*.72))-.075; ring=smax(ring,-(p.x-.42),.05); j=smin(j,ring*.85,.08); } d=U(d,vec2(j*.92,4.));
 d=U(d,vec2(stem(p),5.)); d=U(d,pods(p)); return d; }
M skin(float id,vec3 p,vec3 n){ M m; if(id<1.5) m=mk(srgb(186.,98.,66.),.95);
 else if(id<4.5){ vec3 q=p; q.x*=1.-.28*smoothstep(1.45,2.0,q.y)*smoothstep(0.,.35,-q.x); float a=atan(q.z,q.x),e=.17+.05*vn(vec2(a*2.6,1.))+.03*vn(vec2(a*8.,4.)); m=glaze(srgb(92.,94.,60.),srgb(50.,42.,26.),q,.4); m.c=mix(srgb(140.,110.,64.),m.c,smoothstep(e,e+.14,q.y)); if(q.y<e)m=clay(srgb(206.,160.,122.),q);
  float g=drip(vec2(a*1.15+3.,q.y),1.42,.42,.62); if(q.y>.7&&g>0.&&length(q.xz)<ewerr(q.y)+.05){ m=glaze(srgb(244.,234.,214.),srgb(120.,80.,50.),q,.34); m.c=mix(srgb(196.,160.,104.),m.c,smoothstep(0.,.05,g)); } }
 else if(id<5.5) m=mk(srgb(104.,72.,48.)*(.8+.4*vn(p.xy*20.)),.9); else m=mk(srgb(128.,86.,56.)*(.75+.4*vn(p.xy*18.)),.9);
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(196.,150.,124.),srgb(216.,216.,212.),clamp(rd.y*.6+.5,0.,1.))*.62; c+=vec3(1.,.94,.86)*4.*soft(rd,vec3(-.85,.6,.62),.32,.05); return c; }
${sun({ dir: [-.86, .55, .72], col: [1.7, 1.38, 1.06], wx: -9, z0: -20, z1: 30, y0: -20, y1: 40, nz: 1, ny: 1, bar: 0, blur: .01 })}`;

// 마지막: 어두워지는 도서관 책상, 아치 창으로 든 빛 안에 펼친 책과 빈 그릇
const DUSK = `${LIB}${PLASTER}${SKINS}
${lathe('bowl', [.30, .27, .42, .56, .66, .73, .77, .785], .58, .024)}
${hang('kaki', [[[3.55, .235 + .19, 1.35], 1, .1]], .29)}
vec2 opened(vec3 p){ float a=abs(p.x),top=.05+.20*(1.-exp(-a*8.))*(1.-.42*a)+.004*sin(a*60.)*step(1.02,a); float g=max((p.y-top)*.75,sdBox(p-vec3(0,.12,0),vec3(1.05,.16,.74),.01)); g=max(g,.035-p.y); float c=sdBox(p-vec3(0,.018,0),vec3(1.11,.018,.79),.008); return U(vec2(g,8.),vec2(c,7.)); }
vec2 map(vec3 p){ SEE
 float w=p.z+2.2; w=w>.08?w:w-plaster(p.xy); float fl=p.y>.08?p.y:p.y-plaster(p.xz+7.)*.5; vec2 d=vec2(smin(w,fl,.5),1.);
 vec3 q=p-vec3(1.45,0,.7); q.xz*=rot(.24); float b=sdBox(q-vec3(0,.15,0),vec3(1.15,.2,.85),0.); d=U(d,b>.2?vec2(b,8.):opened(q));
 d=U(d,vec2(bowl(p-vec3(3.15,0,-.35)),2.)); d=U(d,kaki(p)); return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(wash(srgb(108.,72.,54.),p.z<-1.9?p.xy:p.xz),.95);
 else if(id<2.5){ vec3 q=p-vec3(3.15,0,-.35); m=glaze(srgb(243.,234.,216.),srgb(120.,80.,50.),q,.3); float a=atan(q.z,q.x); if(q.y<.1+.03*vn(vec2(a*4.,2.)))m=clay(srgb(176.,112.,78.),q); }
 else if(id<5.5) m=kakiSkin(p); else if(id<6.5) m=calyxSkin(p); else if(id<7.5) m=linen(srgb(110.,108.,66.),p); else { m=mk(srgb(246.,237.,216.),.95); if(n.y<.5)m.c*=.8+.2*step(.4,fract(p.y*70.)); }
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(120.,90.,74.),srgb(150.,146.,150.),clamp(rd.y*.6+.5,0.,1.))*.52; c+=vec3(1.,.9,.78)*1.8*soft(rd,vec3(-.95,.5,.62),.34,.1); return c; }
${sun({ dir: [-.80, .50, .60], col: [3.6, 2.7, 1.8], wx: -9, z0: 6.2, z1: 10.6, y0: 5.3, y1: 10.6, nz: 2, ny: 3, bar: .08, blur: .07, arch: true })}`;

const scenes = {
  'still-cover': { w: 1600, h: 900, cam: [0, 1.85, 13], at: [0, 1.72, 0], fov: 24, apert: .05, focus: 12.8, exposure: .98, film: .6, spp: 480, quality: .8, step: .8, bounces: 6, glsl: COVER },
  'still-fruit': { w: 1000, h: 1300, cam: [.1, 2.75, 13], at: [.1, 2.42, 0], fov: 22.5, apert: .06, focus: 12.6, exposure: 1, film: .6, spp: 480, quality: .8, step: .8, bounces: 6, glsl: FRUIT },
  'still-glaze': { w: 1600, h: 900, cam: [.25, -.1, 6.4], at: [.25, -.1, 0], fov: 22, apert: .02, focus: 6.4, exposure: 1, film: .65, spp: 480, quality: .78, step: .7, bounces: 5, glsl: GLAZE },
  'still-row': { w: 1600, h: 640, cam: [0, 1.75, 16], at: [0, 1.36, 0], fov: 15, apert: .05, focus: 15.9, exposure: 1, film: .6, spp: 480, quality: .8, step: .8, bounces: 6, glsl: ROW },
};
Object.assign(scenes, {
  'still-stairs': { w: 1600, h: 900, cam: [0, 2.755, 13], at: [0, 2.755, 0], fov: 25.86, apert: .03, focus: 12.4, exposure: 1, film: .6, spp: 480, quality: .8, step: .8, bounces: 6, glsl: STAIRS },
  'still-jug': { w: 900, h: 1200, cam: [.12, 2.6, 13], at: [.12, 2.02, 0], fov: 19.4, apert: .03, focus: 12.6, exposure: .92, sat: .9, film: .6, spp: 480, quality: .82, step: .75, bounces: 6, cut: true, glsl: JUG },
  'still-dusk': { w: 1600, h: 900, cam: [0, 4.4, 12.5], at: [0, 1.05, 0], fov: 23, apert: .06, focus: 12.4, exposure: 1, film: .6, spp: 480, quality: .8, step: .75, bounces: 6, glsl: DUSK },
});
// 세로로 긴 장에 쓰는 그림: 가로 그림과 같은 카메라로 위쪽 벽을 더 그린다. 겹치는 자리는 가로 그림과 꼭 같다.
// 자리는 가로 그림(1600×900)의 점으로 적는다: 왼쪽 끝 x0, 너비 w, 위로 up, 아래로 down 만큼 더. size 는 그림을 줄이는 배수
const taller = (from, { x0 = 0, w = 1600, up, down = 0, size = 1, ...more }) => { const s = scenes[from], h = 900 + up + down, mid = 900 + 2 * down;
  return { ...s, w: Math.round(w * size), h: Math.round(h * size), spp: 900, fov: (Math.atan(Math.tan((s.fov * Math.PI) / 360) * (mid / 900)) * 360) / Math.PI, ...more, glsl: `${more.glsl || s.glsl}
vec2 whole(){ return R; }
#define R (whole().y/${f(h)}*vec2(${f(1600 - 2 * x0)},${f(mid)}))` }; };
scenes['still-tall-cover'] = taller('still-cover', { x0: 416, w: 1144, up: 514, spp: 600 });
scenes['still-tall-dusk'] = taller('still-dusk', { x0: 500, w: 1100, up: 396 });
// 창문 빛은 제목에 닿지 않게 조금 낮추고, 계단 앞면은 아래 끝에서 장의 바탕색(#45422A)으로 풀린다
scenes['still-tall-stairs'] = taller('still-stairs', { up: 706, down: 64, size: 0.75, glsl: STAIRS.replace('vec2(12.0,11.3)', 'vec2(12.0,10.95)'), post: 'vec4 post(vec4 c,vec2 px){ return vec4(mix(vec3(69.,66.,42.)/255.,c.rgb,smoothstep(0.,R.y*64./1670.,px.y)),c.a); }' });
scenes['still-branch'] = { ...scenes['still-cover'], cut: true };
export default scenes;
