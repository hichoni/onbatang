// '한 끼의 여행'(app/decks/meal.js)의 그림: 점토로 빚은 채소와 급식판. 주무른 자국과 지문이 남은 무른 점토, 닦아 놓은 스테인리스 식판.
// 가장 밝은 빛(왼쪽 위의 큰 부드러운 빛)은 mat 안에서 바로 셈한다(적은 표본으로도 얼룩이 적다). 쇠와 물처럼 비치는 재질에서만 하늘에 그 빛이 보인다.
const f = (v) => { const t = (+v).toFixed(4).replace(/0+$/, ''); return t.endsWith('.') ? `${t}0` : t; };
const v3 = (p) => `vec3(${p.map(f).join(',')})`;

// 주무른 자국(press)은 가까이에서만 셈한다. 그보다 먼 곳에서는 자국의 깊이만큼 미리 빼서, 한 걸음에 겉면을 뚫고 들어가지 않게 한다.

/** 자리를 적은 목록을 셰이더의 배열로 바꾼다(넷까지). 물건마다 식을 되풀이하지 않고 돌면서 그리면 셰이더가 훨씬 빨리 준비된다. */
const arr = (name, rows) => `const vec4 ${name}[${rows.length}]=vec4[${rows.length}](${rows.map((r) => `vec4(${[0, 1, 2, 3].map((i) => f(r[i] || 0))})`)});`;

// 장의 바탕색과 꼭 같게 보이는 빛의 양: 렌더러의 색 손질(노출, 필름, 채도)을 거꾸로 셈한다
const exact = (hex, { exposure = 1, film = .6, sat = 1 } = {}) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), l = c[0] * .3 + c[1] * .59 + c[2] * .11;
  const tone = (x) => { const a = Math.max(0, x * exposure - .004), g = ((a * (2.51 * a + .03)) / (a * (2.43 * a + .59) + .14)) ** (1 / 2.2); return Math.min(1, x * exposure) ** (1 / 2.2) * (1 - film) + g * film; };
  return v3(c.map((v) => { const want = Math.max(0, l + (v - l) / sat); let lo = 0, hi = 6; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tone(m) < want) lo = m; else hi = m; } return lo; }));
};

const LIB = `
#define N(k) min(k,F+64)
vec2 map(vec3 p);
float gK=1.; bool fine=true; float ridge=1.; float thin=.42;
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float h31(vec3 p){ vec3 q=fract(p*.1031); q+=dot(q,q.zyx+31.32); return fract((q.x+q.y)*q.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0,1);
 return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z); }
float rr(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
// 주무른 자국: 크게 눌린 곳, 잔 굴곡, 군데군데 찍힌 지문. s 는 물건의 크기에 맞춘 배율(그림자를 셈할 때에는 큰 자국만)
float press(vec3 p,float s){ vec3 q=p/s; float d=.055*(n3(q*2.7)-.5); if(fine){ float m=smoothstep(.50,.68,n3(q*1.9+9.)); d+=.013*(n3(q*9.)-.5)+.0024*ridge*m*sin(dot(q,vec3(47.,70.,36.))+11.*n3(q*2.2+3.)); } return d*s; }
M clay(vec3 c,vec3 p,float s){ vec3 q=p/s; return mk(c*(.92+.15*n3(q*2.4+5.)+.05*(n3(q*19.)-.5)),.5); }
// 잎: y 로 자라고 z 쪽으로 휜다. w 너비의 반, bend 휘는 정도, n 톱니 수, lob 톱니 깊이, th 두께의 반
float leaf(vec3 p,float len,float w,float bend,float n,float lob,float th){ float b=length(p-vec3(0,len*.5,bend*len*.3))-len*.72; if(b>len*.4)return b;
 float t=clamp(p.y/len,0.,1.); p.z-=bend*len*t*t; float s=clamp(abs(p.x)/w,0.,1.2); float o=w*(.16+.95*pow(max(sin(PI*pow(t,.72)*.96),0.),.8)*smoothstep(.12,.42,t))*(1.-lob*(.5+.5*cos(t*n*6.2831853)));
 float z=p.z-.3*w*s*s+.10*w*sin(t*n*6.2831853+1.)*s*s; float k=th*(1.+1.6*exp(-s*s*40.)*(1.-.6*t)); vec2 e=vec2(abs(p.x)-o,abs(z)-k); float d=min(max(e.x,e.y),0.)+length(max(e+th*.8,0.))-th*.8; return max(d,max(p.y-len,-p.y))*.5; }
// 당근 잎줄기: 가는 줄기 양쪽에 도톰한 잔잎
float frond(vec3 p,float len,float bend,float r){ float b=length(p-vec3(0,len*.55,bend*len*.3))-len*.7; if(b>len*.4)return b;
 float t=clamp(p.y/len,0.,1.); p.z-=bend*len*t*t; float d=length(vec3(p.x,p.y-clamp(p.y,0.,len),p.z))-r*(1.15-.6*t); float st=len*.135,k=clamp(floor((p.y-len*.36)/st),0.,4.);
 for(int i=0;i<N(2);i++){ float kk=k+float(i),l=len*.25*(1.-.12*kk)*(kk<.5?.8:1.); vec3 q=vec3(abs(p.x),p.y-len*.30-kk*st,p.z); q.xy=rot(.62)*q.xy; q-=vec3(l*.5,0,0); q.z-=.18*q.x; d=smin(d,ell(q,vec3(l*.58,l*.2,l*.15)),r*1.2); vec3 e=q-vec3(l*.08,0,0); e.y=abs(e.y)-l*.17; d=smin(d,ell(e,vec3(l*.24,l*.15,l*.13)),r*.8); }
 return smin(d,ell(p-vec3(0,len*.99,0),vec3(len*.052,len*.085,len*.04)),r)*.6; }
// 당근 · 무: 어깨가 원점, 아래(-y)로 L
float carrot(vec3 p,float L,float R){ float t=clamp(-p.y/L,0.,1.); p.x+=.035*L*sin(t*3.3); float a=atan(p.z,p.x); float d=cap2(p,vec3(0,-R*.82,0),vec3(0,-L,0),R*.98,R*.2)-R*.10*sin(PI*t);
 d+=R*.16*exp(-dot(p.xz,p.xz)/(R*R*.12))*smoothstep(-R*.6,0.,p.y); float c=L*.105,k=floor(p.y/c),y=p.y-(k+.5+.35*(h21(vec2(k,3.))-.5))*c,h=h21(vec2(k,7.))*6.28; d+=R*.075*exp(-y*y/(R*R*.0032))*smoothstep(-.2,.35,cos(a-h)); return d*.8; }
float radish(vec3 p,float L,float R){ float d=cap2(p,vec3(0,-R*.92,0),vec3(.02*L,-L*.80,0),R,R*.86); d=smin(d,cap2(p,vec3(.02*L,-L*.92,0),vec3(-.05*L,-L*1.22,.0),R*.30,R*.035),R*.75); d+=R*.10*exp(-dot(p.xz,p.xz)/(R*R*.10))*smoothstep(-R*.6,0.,p.y); return d*.85; }
float tomato(vec3 p,float r){ float a=atan(p.z,p.x),l=length(p.xz)/r; vec3 q=p; q.y*=1.16; return (length(q)-r*(1.+.045*cos(5.*a+.6)*smoothstep(.1,.8,l)-.20*exp(-l*l*9.)*step(0.,p.y)-.10*exp(-l*l*12.)*step(p.y,0.)))*.75; }
float star(vec3 p,float r,float n){ float a=atan(p.z,p.x),l=length(p.xz); float w=6.2831853/n,b=abs(mod(a+w*.5,w)-w*.5); vec2 q=l*vec2(cos(b),sin(b)); float o=q.y-r*.24*(1.-q.x/r)*(.6+.8*q.x/r); float y=p.y-(r*.10*sin(q.x/r*3.)); return min(max(max(o,abs(y)-r*.06),l-r),cap2(p,vec3(0),vec3(.05*r,.42*r,.02*r),r*.09,r*.11))*.6; }
float persim(vec3 p,float r){ float a=atan(p.z,p.x); vec3 q=p; q.y*=1.34; float l=length(q),e=length(q.xz)/r; return (l-r*(1.+.05*cos(4.*a)*smoothstep(0.,.6,e)-.17*exp(-e*e*11.)))*.55; }
float calyx(vec3 p,float r){ float a=atan(p.z,p.x),l=length(p.xz); float R1=r*(.34+.24*pow(abs(cos(2.*a)),1.2)); float y=p.y-r*(.62+.10*l/r); return min(length(max(vec2(l-R1,abs(y)-r*.02),0.))-r*.025,cap2(p,vec3(0,r*.62,0),vec3(0,r*.82,0),r*.07,r*.08))*.6; }
// 배추: 밑동이 원점, y 로 자란다. 둘째 값은 색(0 흰 줄기 ~ 1 초록)
vec2 napa(vec3 p,float H,float R){ float b=sdCaps(p,vec3(0,R*.6,0),vec3(0,H-R*.5,0),R*1.45); if(b>R*.5)return vec2(b,.5);
 float y=p.y/H,l=length(p.xz),a=atan(p.z,p.x); float d=ell(p-vec3(0,H*.50,0),vec3(R*.72,H*.50,R*.72))*.8,g=.35+.5*smoothstep(.5,1.,y);
 for(int k=0;k<N(4);k++){ float fk=float(k),n=k<1?4.:5.,w=6.2831853/n,top=1.05-.11*fk; float aa=a+fk*1.31+.4,id=floor(aa/w); float u=mod(aa,w)-w*.5; float hh=top*(1.-.08*h21(vec2(id,fk))); float t=clamp(y/hh,0.,1.);
  float r1=R*(.80+.085*fk)*pow(max(sin(PI*(.18+.70*t)),0.),.62)+R*.30*smoothstep(.72,1.05,t)*(.25+.25*fk); float s=u/(w*.5); float hw=w*.62*(.55+.62*smoothstep(0.,.62,t))*sqrt(clamp(1.03-pow(clamp((t-.60)/.43,0.,1.),3.),.0,1.));
  float ru=smoothstep(.35,1.,abs(s)*.8+.5*smoothstep(.75,1.,t)); r1+=R*.052*ru*sin(u*l/R*11.+y*15.+fk*2.)*smoothstep(.1,.5,t); float th=R*(.030+.085*exp(-s*s*9.)*(1.-t));
  vec2 e=vec2((abs(u)-hw)*l,abs(l-r1)-th); float q=min(max(e.x,e.y),0.)+length(max(e+R*.03,0.))-R*.03; q=max(q,max(p.y-H*hh+R*.05*sin(u*14.+fk),-p.y))*thin; if(q<d){ d=q; g=clamp(1.-1.35*exp(-s*s*(3.5+9.*t))*(1.1-t*.75),0.,1.)*smoothstep(.02,.45,t); } }
 return vec2(d,g); }
// 식판(윗면이 y=0): 뒤에 반찬 칸 셋, 앞 왼쪽에 밥, 앞 오른쪽에 국. trayK 는 칸 둘레까지의 거리(안쪽이 음수)
float trayK(vec2 q){ float k=min(rr(q-vec2(-1.60,1.06),vec2(1.44,1.02),.52),rr(q-vec2(1.62,1.06),vec2(1.36,1.02),.98)); return min(k,rr(vec2(q.x-2.10*clamp(floor(q.x/2.10+.5),-1.,1.),q.y+1.20),vec2(.93,.82),.36)); }
// 얇은 테두리 아래로 칸마다 바닥이 내려가 있다. 칸의 벽은 살짝 기울었고 모서리는 둥글다
float tray(vec3 p){ float o=rr(p.xz,vec2(3.36,2.40),.62); float b=max(o,abs(p.y+.2)-.3); if(b>.5)return b; float k=trayK(p.xz),y=p.y-.018-.032*exp(-k*k*240.);
 float top=smin(smax((-k+y*.34)*.946,y,.13),y+.46,.26),low=min(max(o+.03,-p.y-.09),max(k-.02,-p.y-.54)); return min(max(top,low),length(vec2(o+.03,p.y+.025))-.055)*.9; }
// 낟알 무더기: 볼록한 모양 h(가운데 높이)와 r(반지름) 위에 밥알을 얹는다
float ricePile(vec3 p,vec3 r,float g){ float s=ell(p,r); if(s>g*2.)return s-g*.6; float d=s+g*.75; vec3 q=p/g,i=floor(q),o=step(.5,q-i)*2.-1.;
 for(int k=0;k<N(8);k++){ vec3 c=i+vec3(k&1,(k>>1)&1,(k>>2)&1)*o; vec3 w=vec3(h31(c),h31(c+17.),h31(c+41.)); vec3 m=(c+.5+(w-.5)*.5)*g; if(ell(m,r)>.05*g)continue; vec3 e=p-m; e.xz*=rot(w.x*6.28); e.xy*=rot((w.y-.5)*2.4); d=min(d,ell(e,vec3(.70,.30,.31)*g)); } return d*.8; }
float vis(vec3 ro,vec3 rd){ fine=false; float t=.02,r=1.; for(int i=0;i<N(64)+16;i++){ float h=map(ro+rd*t).x; if(h<.001){ r=0.; break; } t+=h*.95; if(t>14.)break; } fine=true; return r; }
vec3 cone(vec3 L,float ca){ float z=1.-rnd()*(1.-ca),a=rnd()*6.2831853,s=sqrt(max(0.,1.-z*z)); vec3 T=normalize(cross(L,vec3(.31,.2,.93))),B=cross(T,L); return T*s*cos(a)+B*s*sin(a)+L*z; }
// 점토 재질: 번호의 정수 자리가 물건, 소수 자리가 색의 변화
M veg(float id,vec3 p,float s){
 if(id<2.)return clay(srgb(243.,120.,28.),p,s);
 if(id<3.)return clay(srgb(88.,158.,48.),p,s);
 if(id<4.)return clay(mix(srgb(252.,247.,230.),srgb(146.,190.,72.),clamp((id-3.)/.9,0.,1.)),p,s);
 if(id<5.)return clay(srgb(38.,108.,48.),p,s);
 if(id<6.){ float g=(id-5.)/.9; return clay(mix(mix(srgb(252.,248.,226.),srgb(206.,220.,110.),smoothstep(0.,.45,g)),srgb(96.,154.,50.),smoothstep(.4,1.,g)),p,s); }
 if(id<7.){ M m=clay(srgb(228.,46.,28.),p,s); m.rough=.36; return m; }
 if(id<8.)return clay(srgb(74.,140.,44.),p,s);
 if(id<9.){ M m=clay(srgb(250.,142.,24.),p,s); m.rough=.42; return m; }
 if(id<10.)return clay(srgb(134.,142.,58.),p,s);
 if(id<11.)return clay(srgb(104.,64.,40.)*(.8+.4*n3(p*7./s)),p,s);
 if(id<12.){ M m=mk(vec3(.80,.80,.785),.2); m.metal=1.; m.rough=.24; return m; }
 return clay(srgb(252.,248.,236.),p,s); }
`;
/**
 * 빛: low · high 는 둘레에서 되비치는 색, key 는 큰 부드러운 빛(방향 dir, 반각 size, 세기 power). skin(id,p,n) 이 있어야 한다.
 * side: 오른쪽의 약한 빛. see: 첫 광선이 하늘로 갔을 때의 색(없으면 하늘 그대로)
 */
const light = ({ low, high, dir = [-.55, .9, .4], size = .34, power = 11, amb = .5, side = 1.2, metal = .9, gleam = [0, .75, -.65] }) => `
M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); if(m.metal>.5||m.trans>.5){ gK=1.; return m; } gK=0.; float ca=cos(${f(size)}); vec3 l=cone(normalize(${v3(dir)}),ca); float nl=dot(n,l); if(nl>0.&&vis(p+n*.012,l)>0.){ vec3 L=vec3(1.,.965,.90)*${f(power)}*2.*(1.-ca)*nl; vec3 v=normalize(camP-p),h=normalize(l+v); float a=m.rough*m.rough,a2=a*a,nh=max(dot(n,h),0.),q=nh*nh*(a2-1.)+1.; m.emit+=L*(m.c+min(.04*a2/(q*q)*.25/max(dot(n,v),.15),2.5)); } return m; }
vec3 sky(vec3 rd){ vec3 c=mix(${low},${high},smoothstep(-.3,.6,rd.y))*${f(amb)}; c+=vec3(1.,.95,.86)*${f(side)}*soft(rd,vec3(.95,.45,.35),.3,.12); if(gK>.5)c=mix(${low}*${f(amb * .95)},c,smoothstep(.05,${f(metal)},rd.y))*.86+vec3(1.,.985,.95)*.95*soft(rd,${v3(gleam)},.10,.34),c+=vec3(1.,.965,.90)*${f(power)}*.55*soft(rd,${v3(dir)},${f(size)},.10); return c; }
// 렌더러는 물건의 모양(map)을 걸음마다 한 번, 면의 방향을 잴 때 네 번 부른다. 부르는 곳마다 식이 통째로 늘어나 준비가 오래 걸리므로,
// 닿은 순간에 둘레 네 곳을 한 번에 재어 두고(gG) 방향을 잴 때에는 그 값을 쓴다. 부른 곳은 거기에 있는 변수 t, h 의 갈래로 가린다.
const vec2 t=vec2(0); const int h=0; vec3 gG,gP;
vec2 mapAt(vec3 q,float t,int h){ vec2 r=vec2(0); vec3 g=vec3(0); for(int k=0;k<N(5);k++){ vec3 o=k==0?vec3(0):k==1?vec3(1,-1,-1):k==2?vec3(-1,-1,1):k==3?vec3(-1,1,-1):vec3(1); vec2 m=map(q+o*.0008); if(k==0){ r=m; if(m.x>=.0003*(1.+t*.3))break; } else g+=o*m.x; } gG=g; gP=q; return r; }
vec2 mapAt(vec3 q,vec2 t,int h){ return vec2(dot(q-gP,gG),0.); }
vec2 mapAt(vec3 q,float t,vec3 h){ return vec2(0.); }
#define map(q) mapAt(q,t,h)`;

// 잡티 지우기: 둘레에서 닮은 무늬를 찾아 고르게 섞는다(테두리와 지문은 남는다). k 가 크면 더 고르게
const CLEAN = (k = .0009) => `vec4 clean(vec4 c,vec2 px){ vec3 a=vec3(0); float s=0.; for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){ vec2 o=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+o+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 v=img(px+o); float w=exp(-max(d/9.-${k.toFixed(5)},0.)/${(k * 1.3).toFixed(5)})*v.a; a+=w*v.rgb; s+=w; } return vec4(s>0.?a/s:c.rgb,c.a); }`;
// 오려 낸 그림에 부드러운 그림자를 함께 담는다: 오른쪽 아래로 번지는 넓은 그림자와 바로 아래의 짙은 그림자. far 는 물건의 높이(세로 길이의 비)
const DROP = ({ color = [.20, .10, .02], far = .05, near = .012, dark = .5, k } = {}) => `${CLEAN(k)}
float shade(vec2 px,vec2 off,float rad){ float s=0.; for(int i=0;i<120;i++){ float r=sqrt((float(i)+.5)/120.),a=float(i)*2.3999632; s+=img(px-off+rad*r*vec2(cos(a),sin(a))).a; } return s/120.; }
vec4 post(vec4 c,vec2 px){ vec4 q=clean(c,px); if(c.a>.995)return q; float s=max(${f(dark)}*shade(px,vec2(.75,-1.)*${f(far)}*R.y,${f(far)}*.95*R.y),${f(dark)}*.95*shade(px,vec2(.5,-.7)*${f(near)}*R.y,${f(near)}*R.y)); s*=smoothstep(0.,.03,s); float a=c.a+(1.-c.a)*s; return vec4(a>0.?(q.rgb*c.a+vec3(${color.map(f)})*(1.-c.a)*s)/a:vec3(0),a); }`;

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const cutout = { cut: true, film: .45, exposure: 1.04, sat: 1.08, bounces: 6, spp: 240, step: .9, quality: .84 };
const full = { film: .45, exposure: 1.04, sat: 1.08, bounces: 6, spp: 260, step: .9, quality: .8 };
const WARM = { low: 'srgb(250.,196.,70.)', high: 'srgb(255.,240.,214.)' };

// ---------- 표지: 식판 다섯 칸에 논과 밭이 들어 있다 ----------
const CARROTS = [[-2.62, -1.52, 1, .3], [-2.02, -1.62, 1.08, 1.4], [-1.52, -1.36, .95, .8], [-2.42, -.86, 1, 2.1], [-1.80, -.82, 1.05, 2.8]];
const RADISH = [[-.45, -1.48, 1, .4], [.42, -1.42, 1.08, 1.5], [-.12, -.80, 1.04, 2.6]];
const NAPA = [[.86, .62, 1, .2], [1.64, .55, 1.06, 1.1], [2.42, .64, .98, 2.0], [.90, 1.50, 1.04, 1.7], [1.68, 1.52, 1, .5], [2.42, 1.48, 1.05, 2.9]];
// 감나무: 줄기와 가지(굵기 둘), 감
const LIMBS = [[[2.1, -.2, -1.2], [2.02, .7, -1.22], .13, .10], [[2.02, .7, -1.22], [2.2, 1.35, -1.25], .10, .075], [[2.2, 1.35, -1.25], [2.02, 2.05, -1.3], .075, .035], [[2.02, .7, -1.22], [1.42, 1.32, -1.1], .075, .045], [[1.42, 1.32, -1.1], [1.18, 1.92, -1.15], .045, .025], [[1.42, 1.32, -1.1], [.92, 1.30, -1.0], .04, .022], [[2.2, 1.35, -1.25], [2.78, 1.78, -1.2], .06, .03], [[2.78, 1.78, -1.2], [3.18, 1.72, -1.1], .032, .02], [[2.1, 1.0, -1.23], [2.72, 1.15, -.95], .05, .025]];
const KAKI = [[1.18, 1.92, -1.13, .20], [.90, 1.20, -.98, .21], [2.02, 2.08, -1.28, .22], [2.78, 1.68, -1.12, .20], [3.2, 1.62, -1.08, .22], [2.74, 1.05, -.90, .21], [1.5, 1.10, -.98, .18], [2.36, 1.56, -1.05, .17]];
const COVER = `${LIB}
${arr('CA', CARROTS)}${arr('PL', [...RADISH, ...NAPA])}${arr('KA', KAKI)}
${arr('LA', LIMBS.map(([p, , r]) => [...p, r]))}${arr('LB', LIMBS.map(([, p, , r]) => [...p, r]))}
float limbs(vec3 p){ float d=1e5; for(int i=0;i<N(${LIMBS.length});i++)d=smin(d,cap2(p,LA[i].xyz,LB[i].xyz,LA[i].w,LB[i].w),.05); return d; }
vec2 fruit(vec3 p){ int j=0; float m=1e5; for(int i=0;i<N(${KAKI.length});i++){ float e=length(p-KA[i].xyz)-KA[i].w; if(e<m){ m=e; j=i; } } if(m>.2)return vec2(m-.08,8.); float r=KA[j].w; vec3 q=p-KA[j].xyz+vec3(0,r*.45,0); q.xy*=rot(.14*float(j%3-1)); return U(vec2(persim(q,r),8.),vec2(calyx(q,r),9.)); }
vec2 carrots(vec3 p,vec4 c){ float k=c.z; vec3 q=p-vec3(c.x,.10,c.y); float b=length(q-vec3(0,.45,0))-.95; if(b>.4)return vec2(b,1.); vec2 d=vec2(carrot(q,.8*k,.205*k),1.); for(int i=0;i<N(4);i++){ vec3 r=q; r.xz*=rot(c.w+float(i)*1.57); r.yz*=rot(-.16); d=U(d,vec2(frond(r,.98*k,.42,.026),2.)); } return d; }
// 무(앞의 셋)와 배추: 둘레에 잎이 돈다. 배추는 겉잎이 밭에 펼쳐져 있다
vec2 beds(vec3 p){ vec2 d=vec2(1e5,4.); for(int i=0;i<N(${RADISH.length + NAPA.length});i++){ vec4 c=PL[i]; bool r=i<${RADISH.length}; float k=c.z; vec3 q=p-vec3(c.x,r?.26:-.12,c.y); float b=length(q-vec3(0,r?.3:.2,0))-(r?.98:.62); if(b>.3){ d=U(d,vec2(b,4.)); continue; } q.xz*=rot(c.w);
 if(r)d=U(d,vec2(radish(q,.9*k,.30*k),3.+.9*smoothstep(-.24,-.02,q.y))); else { vec2 n=napa(q,.62*k,.27*k); d=U(d,vec2(n.x,5.+.9*n.y)); }
 for(int j=0;j<N(6);j++){ if(r&&j==5)break; vec3 u=q-vec3(0,r?0.:.02,0); u.xz*=rot(float(j)*(r?1.257:1.047)+.3); u.yz*=rot(r?-.30:-.62); float e=leaf(u,(r?.92:.60)*k,r?.19:.21,r?.55:.45,r?5.:3.,r?.45:.16,r?.022:.02); d=U(d,vec2(e,r?4.:5.+.9*clamp(1.05-.8*exp(-u.x*u.x*2600.),0.,1.))); } } return d; }
// 벼: 칸마다 한 포기. 줄기가 익은 이삭의 무게로 휜다
vec2 paddy(vec3 p){ float b=rr(p.xz-vec2(-1.60,1.06),vec2(1.30,.88),.42); float o=max(b,max(p.y-.85,-p.y-.2)); if(o>.35)return vec2(o,13.); vec2 d=vec2(1e5,13.); const float g=.28; vec2 i=floor(p.xz/g),s=step(.5,p.xz/g-i)*2.-1.;
 for(int k=0;k<N(4);k++){ vec2 c=i+vec2(k&1,k>>1)*s,w=vec2(h21(c),h21(c+9.)),m=(c+.5+(w-.5)*.30)*g; if(rr(m-vec2(-1.60,1.06),vec2(1.26,.84),.42)>-.03)continue; vec3 q=p-vec3(m.x,-.1,m.y); float hh=.56+.16*w.x;
  for(int j=0;j<N(3);j++){ vec3 r=q; r.xz*=rot(w.y*6.28+float(j)*2.094); float t=clamp(r.y/hh,0.,1.); r.x-=.115*t*t; d=U(d,vec2((length(vec3(r.x,r.y-clamp(r.y,0.,hh),r.z))-.017)*.7,14.)); vec3 e=r-vec3(.035,hh-.02,0); e.xy*=rot(-.62); float gr=.010*sin(e.y*85.)*cos(atan(e.z,e.x)*3.); d=U(d,vec2((ell(e,vec3(.046,.140,.046))-gr)*.6,13.)); } }
 return vec2(min(d.x,g*.34),d.y); }
vec2 map(vec3 p){ vec2 d=vec2(tray(p),11.);
 float k=trayK(p.xz); float so=max(k+.06,p.y+.09-.05*sin(p.x*3.+1.)*step(0.,-p.z)-.035*(n3(p*vec3(11.))-.5)-.07*(n3(p*vec3(4.))-.5)); so=max(so,-p.y-.35); d=U(d,vec2(so*.7,10.));
 d=U(d,paddy(p));
 float bx=sdBox(p-vec3(-2.1,.45,-1.2),vec3(1.1,.85,1.0),.1); if(bx>.4)d=U(d,vec2(bx,1.)); else for(int i=0;i<N(${CARROTS.length});i++)d=U(d,carrots(p,CA[i]));
 d=U(d,beds(p));
 bx=sdBox(p-vec3(2.05,1.1,-1.15),vec3(1.5,1.35,.55),.1); if(bx>.4)d=U(d,vec2(bx,1.)); else { d=U(d,vec2(limbs(p),15.)); d=U(d,fruit(p)); }
 if((d.y<11.||d.y>12.)&&d.x<.04)d.x+=press(p,d.y<10.?.36:.24)*.8; return d; }
M skin(float id,vec3 p,vec3 n){ if(id>14.5)return clay(srgb(120.,80.,52.),p,.3); if(id>13.5)return clay(srgb(196.,176.,62.),p,.3); if(id>12.5)return clay(srgb(244.,180.,44.),p,.3); return veg(id,p,.4); }
${light({ ...WARM, power: 10, gleam: [.02, .74, -.68] })}`;
const turn = (deg, r, y, [x, z] = [0, 0]) => [x + r * Math.sin(deg * Math.PI / 180), y, z + r * Math.cos(deg * Math.PI / 180)];
const cover = { ...cutout, w: 1600, h: 1240, spp: 176, cam: turn(-20, 11, 11.4), at: [.12, .32, .1], fov: 27.5, glsl: COVER, post: DROP({ far: .030, near: .012, dark: .46 }) };

// ---------- 오늘의 식판: 바로 위에서 내려다본 점심 ----------
const cubes = (() => { const r = rng(11), out = []; const spots = [[-.52, -.42], [-.05, -.48], [.44, -.38], [-.60, .06], [-.14, .0], [.34, .08], [.64, -.02], [-.40, .46], [.10, .47], [.52, .44], [-.30, -.20, 1], [.20, -.18, 1], [-.12, .28, 1], [.36, .26, 1]]; for (const [x, z, up = 0] of spots) out.push([x + (r() - .5) * .08, up ? .06 : -.24, z + (r() - .5) * .08, r() * 1.5, (r() - .5) * .7, .165 + r() * .03]); return out; })();
const slices = [-.60, -.20, .20, .60];
// 된장국 건더기(국물 겉면이 y=0): 배춧잎, 두부, 송송 썬 대파
const SOUP = `${arr('NP', [[-.66, -.30, .3, .46], [.12, -.52, 1.3, .42], [.78, -.20, 2.2, .44], [-.10, .24, .8, .48], [-.80, .40, 2.7, .38], [.50, .56, 1.9, .43]])}${arr('TF', [[-.30, -.10, .4], [.36, -.04, 1.0], [.16, .66, .2], [-.46, .70, .9], [.98, .22, .5], [-.34, -.72, .1]])}${arr('GR', [[-.02, -.28], [.62, .12], [-.52, .10], [.02, .68], [-.86, .02], [.40, -.56], [.70, .58]])}
vec2 soup(vec3 q){ if(abs(q.y)>.35)return vec2(abs(q.y)-.2,16.); vec2 d=vec2(1e5,16.);
 for(int i=0;i<N(6);i++){ vec3 e=q-vec3(NP[i].x,-.01,NP[i].y); e.xz*=rot(NP[i].z); float w=NP[i].w,z=abs(e.z)/w; e.y-=.050*sin(e.x*15.+float(i))*smoothstep(.1,.6,z)+.03*exp(-z*z*60.)-.10*e.x*e.x; d=U(d,vec2(ell(e,vec3(w,.045,w*(.52+.16*sin(e.x*13.))))*.5,5.+.9*smoothstep(-.30,.30,e.x/w*.8+z*.5-.12)));
  e=q-vec3(TF[i].x,.02,TF[i].y); e.xz*=rot(TF[i].z); e.xy*=rot(.08); d=U(d,vec2(sdBox(e,vec3(.135,.085,.135),.03),17.)); }
 for(int i=0;i<N(7);i++){ vec3 e=q-vec3(GR[i].x,.02,GR[i].y); d=U(d,vec2(length(vec2(length(e.xz)-.062,e.y))-.026,(i&1)==0?7.:2.)); } return d; }
`;
const TOP = `${SOUP}${arr('CU', cubes.map(([x, y, z, , , k]) => [x, y, z, k]))}${arr('CV', cubes.map(([, , , p, q]) => [p, q]))}
vec3 roll(vec3 p,int i){ float x=float(i)*.36-.50; vec3 q=p-vec3(-2.10+x,-.10,-1.20+.03*float(i&1)); q.xz*=rot(.10*float(i-1)); q.xy*=rot(-.98); return q; }
vec3 wedge(vec3 p,int i){ vec3 q=p-vec3(2.10+(i==0?-.62:i==1?-.18:i==2?.30:.10),i==3?.10:-.16,-1.20+(i==0?.10:i==1?-.12:i==2?.06:.16)); q.xz*=rot(i==3?1.1:-.25+.22*float(i)); q.xy*=rot(-.26); return q; }
vec2 dishes(vec3 p){ vec2 d=vec2(1e5,0.);
 vec3 q=p-vec3(-1.60,-.40,1.06); q.xz*=rot(.08); d=U(d,vec2(ricePile(q,vec3(1.42,.70,1.0),.094),12.));
 q=p-vec3(1.62,-.10,1.06); float k=rr(q.xz,vec2(1.36,1.02),.98); d=U(d,vec2(max(k-.05,q.y+.03-.006*sin(q.x*9.+2.*sin(q.z*5.)))*.9,16.)); d=U(d,soup(q));
 q=p-vec3(-2.10,-.05,-1.20); float b=sdBox(q,vec3(.95,.5,.6),.1); if(b>.3)d=U(d,vec2(b,14.)); else for(int i=0;i<N(4);i++){ vec3 e=roll(p,i); e.z*=.92; vec2 g=vec2(rr(e.zy,vec2(.52,.40),.34),abs(e.x)-.13); d=U(d,vec2((min(max(g.x,g.y),0.)+length(max(g+.05,0.))-.05)*.9,14.+.1*float(i))); }
 q=p-vec3(0.,0.,-1.20); b=sdBox(q,vec3(.95,.45,.85),.1); if(b>.3)d=U(d,vec2(b,18.)); else for(int i=0;i<N(${cubes.length});i++){ vec3 e=q-CU[i].xyz; e.xz*=rot(CV[i].x); e.xy*=rot(CV[i].y); d=U(d,vec2(sdBox(e,vec3(CU[i].w),.045),18.)); }
 q=p-vec3(2.10,0.,-1.20); b=sdBox(q,vec3(.95,.5,.75),.1); if(b>.3)d=U(d,vec2(b,19.)); else for(int i=0;i<N(4);i++){ vec3 e=wedge(p,i); d=U(d,vec2(smax(ell(e,vec3(.60,.60,.62)),abs(e.y)-.42*max(e.x+.04,0.)-.02,.05)*.8,19.+.1*float(i))); }
 return d; }
M dish(float id,vec3 p,vec3 n){ M m;
 if(id>18.95){ int i=int((id-19.)*10.+.5); vec3 e=wedge(p,i); float l=length(e.xz)/.61; m=clay(mix(srgb(255.,178.,60.),srgb(240.,116.,14.),smoothstep(.84,.95,l)),p,.5); m.c=mix(m.c,srgb(255.,206.,110.),smoothstep(.10,.03,abs(e.z)/max(e.x,.05))*smoothstep(.75,.5,l)*.6); m.rough=.34; return m; }
 if(id>17.5){ float s=n3(p*4.),k=n3(p*34.); m=mk(mix(srgb(226.,70.,30.),srgb(244.,132.,76.),smoothstep(.35,.8,s)),.3); m.c=mix(m.c,srgb(150.,20.,8.),smoothstep(.66,.74,k)*.8); return m; }
 if(id>16.5)return clay(srgb(253.,243.,214.),p,.3);
 if(id>15.5){ m=mk(mix(srgb(206.,140.,54.),srgb(182.,112.,38.),n3(p*2.6)),.12); return m; }
 int i=int((id-14.)*10.+.5); vec3 e=roll(p,i); vec2 u=e.zy*vec2(.86,1.10); float l=length(u),a=atan(u.y,u.x); float s=fract(l/.135-a/6.2831853); m=clay(srgb(254.,206.,66.),p,.4); if(abs(e.x)>.085&&l<.42){ m.c=mix(m.c,srgb(206.,122.,16.),smoothstep(.20,.07,abs(s-.5))*.95); float k=n3(vec3(e.zy*11.,id*30.)); m.c=mix(m.c,srgb(240.,104.,20.),smoothstep(.72,.75,k)); m.c=mix(m.c,srgb(74.,140.,44.),smoothstep(.22,.19,k)); } return m; }
`;
const SPOON = `
// 숟가락: 자루가 +z, 윗면이 +y
float spoon(vec3 p){ vec3 q=p; float b=ell(q,vec3(.40,.17,.56)); float in1=ell(q-vec3(0,.10,0),vec3(.355,.17,.505)); float bowl=smax(smax(b,-in1,.03),q.y-.02,.03); float z=clamp(p.z,.45,3.6); float h=sdBox(p-vec3(0,.03+.05*sin((z-.45)*.9),2.05),vec3(.075+.045*smoothstep(1.5,3.6,p.z),.026,1.60),.024); return smin(bowl,h,.12)*.8; }
float stick(vec3 p){ float t=clamp(p.z/4.1,0.,1.); return sdBox(p-vec3(0,0,2.05),vec3(.036+.035*t,.032+.012*t,2.05),.02)*.9; }
`;
const NOON = `${LIB}${TOP}${SPOON}
// 우유갑: 앞면이 위로 오게 눕혔다. z 가 길이(위쪽이 -z)
vec3 lay(vec3 p){ vec3 q=p-vec3(-4.78,.12,.55); q.xz*=rot(-.20); return q; }
vec2 carton(vec3 p){ vec3 q=lay(p); float b=sdBox(q-vec3(0,0,.2),vec3(.56,.50,.72),.035); float z=-q.z-.50; float roof=max(max(abs(q.x)-.56,abs(q.y)*.74+z*.67-.37),-z); float fin=sdBox(q-vec3(0,0,-1.13),vec3(.56,.026,.16),.015); return vec2(min(min(b,roof*.95-.01),fin)*.9,20.); }
vec2 map(vec3 p){ vec2 d=vec2(tray(p),11.); d=U(d,dishes(p)); d=U(d,vec2(spoon((p-vec3(4.05,.0,-1.35))),11.5)); vec3 q=p-vec3(4.72,-.05,-1.75); q.xz*=rot(.02); d=U(d,vec2(stick(q),11.5)); q=p-vec3(4.98,-.05,-1.70); q.xz*=rot(-.03); d=U(d,vec2(stick(q),11.5)); d=U(d,carton(p));
 if(d.x<.04&&(d.y<11.||(d.y>=14.&&d.y<15.)||d.y>16.5&&d.y<20.))d.x+=press(p,.45)*.7; return d; }
M skin(float id,vec3 p,vec3 n){ if(id>19.95){ vec3 q=lay(p); M m=mk(srgb(253.,250.,240.),.42); if(q.z<-.50&&q.z>-.98)m.c=srgb(48.,128.,66.); else if(q.z>.42+.10*sin(q.x*5.))m.c=srgb(48.,128.,66.); return m; } if(id>=14.)return dish(id,p,n); return veg(id,p,.45); }
${light({ low: 'srgb(226.,70.,44.)', high: 'srgb(255.,240.,222.)', dir: [-.62, .9, -.42], power: 9, side: .9, gleam: [-.16, 1, -.10] })}`;
const noon = { ...cutout, w: 1600, h: 800, spp: 260, cam: [-.12, 19, .02], at: [-.12, 0, 0], fov: 17.1, glsl: NOON, post: DROP({ color: [.22, .02, .0], far: .026, near: .012, dark: .50 }) };

// ---------- 빈 식판 ----------
const EMPTY = `${LIB}${SPOON}${arr('CR', [[1.86, -1.42, .4], [2.62, -1.3, 1.6], [-1.2, 1.32, .4], [-1.9, 1.5, 1.6], [-.9, .74, 2.4], [-2.2, .62, .9]])}
vec2 map(vec3 p){ vec2 d=vec2(tray(p),11.); vec3 q=p-vec3(-2.10,.14,1.62); q.xz*=rot(2.02); q.yz*=rot(-.02); d=U(d,vec2(spoon(q),11.5)); q=p-vec3(2.22,-.98,-1.10); q.xz*=rot(.5); q.yz*=rot(-.12); d=U(d,vec2(calyx(q,.78),9.));
 for(int i=0;i<N(6);i++){ q=p-vec3(CR[i].x,i<2?-.40:-.415,CR[i].y); q.xz*=rot(CR[i].z); d=U(d,i<2?vec2(ell(q,vec3(.15,.045,.085)),15.):vec2(ell(q,vec3(.062,.027,.028)),12.)); }
 if(d.x<.04&&d.y<11.)d.x+=press(p,.5)*.6; return d; }
M skin(float id,vec3 p,vec3 n){ if(id>14.5)return mk(srgb(112.,62.,30.),.3); return veg(id,p,.45); }
${light({ ...WARM, power: 9, gleam: [-.12, .74, -.66] })}`;
const empty = { ...cutout, w: 1500, h: 1060, cam: turn(24, 11, 11.4), at: [0, -.12, .12], fov: 20.6, glsl: EMPTY, post: DROP({ far: .028, near: .012, dark: .46 }) };

// ---------- 땅속: 밭을 잘라 본 단면. 다 자란 무가 흙을 밀어 올렸다 ----------
const pebbles = (() => { const r = rng(23), out = []; for (let i = 0; i < 60; i++) { const x = -7.4 + r() * 14.8, y = -3.6 + r() * 5, k = .08 + r() * r() * .26; if (x < 1.7) continue; if (Math.abs(x - 3.3) < 1.9) continue; out.push([x, y, k, r() * 3]); } return out.filter(([x, y, k]) => k > .09 && !(x > 5.5 && y > -1.6)); })();
const SOIL = `${LIB}${arr('PB', pebbles)}
// 무 둘: 어깨 자리 c, 길이 L, 반지름 r, 잎 길이 e, 기울기 a
vec2 grown(vec3 p,vec3 c,float L,float r,float e,float a){ vec3 q=p-c; q.xy*=rot(a); vec2 d=vec2(radish(q,L,r),3.+.9*smoothstep(-r*1.02,-r*.27,q.y+.35*(n3(q*1.6)-.5))); if(q.y>-1.2)for(int i=0;i<N(6);i++){ vec3 u=q-vec3(0,-.1,0); u.xz*=rot(float(i)*1.047+.5); u.yz*=rot(-.22-.1*float(i&1)); d=U(d,vec2(leaf(u,e,e*.2,.42,5.,.42,e*.0167),4.)); } return d; }
float worm(vec3 p){ vec3 q=p-vec3(1.75,-2.75,.12); float x=clamp(q.x,-.95,.95),y=.20*sin(x*3.4); float a=length(vec3(q.x-x,q.y-y,q.z))-.125+.018*sin(q.x*30.); return a*.7; }
vec2 map(vec3 p){ ridge=.35; bool big=p.x<5.35; vec2 d=grown(p,big?vec3(3.35,2.75,.15):vec3(6.75,2.42,-.05),big?4.3:2.9,big?1.32:.88,big?3.6:2.8,big?-.05:.08);
 float lump=.34*(n3(p*vec3(.8,1.1,.8)+3.)-.5)+.15*(n3(p*2.9)-.5)+(fine?.05*(n3(p*8.)-.5)+.018*(n3(p*23.)-.5):0.); float g=max(p.z+.10+lump,p.y-2.02-.30*(n3(vec3(p.x*1.1,2.,p.z*1.1))-.5)-lump*.7);
 g=smax(g,-(min(d.x/.85,d.x)-.05),.14); d=U(d,vec2(g*.62,10.)); d.x=min(d.x,max(.25,abs(p.x-5.35)*.6));
 for(int i=0;i<N(${pebbles.length});i++){ vec3 q=p-vec3(PB[i].xy,0.); float k=PB[i].z; if(length(q)<k*3.){ q.xy*=rot(PB[i].w); d=U(d,vec2(ell(q,vec3(k*1.35,k,k*1.5))*.8,16.)); } }
 d=U(d,vec2(worm(p),17.)); if(d.y!=10.)d.x+=d.x<.05?press(p,1.15)*.85:-.03; return d; }
M skin(float id,vec3 p,vec3 n){ if(id>16.5)return clay(srgb(238.,146.,124.),p,.4); if(id>15.5)return clay(mix(srgb(196.,160.,122.),srgb(150.,120.,98.),n3(p*1.3+4.)),p,.6);
 if(id>9.5&&id<11.){ float y=p.y+.5*(n3(vec3(p.x*.5,1.,2.))-.5); vec3 c=mix(srgb(70.,40.,26.),srgb(104.,62.,38.),smoothstep(-3.2,1.9,y)); c=mix(c,srgb(62.,36.,24.),smoothstep(1.25,1.65,y)*.75); M m=clay(c*(.82+.34*n3(p*5.)),p,1.); m.rough=.97; return m; } M m=veg(id,p,1.15);
 if(id>=3.&&id<4.){ float t=smoothstep(.45,.95,n3(p*vec3(2.,6.,2.))*.7+n3(p*vec3(7.,20.,7.))*.3)*.42*smoothstep(1.6,.2,p.y); m.c=mix(m.c,srgb(168.,122.,82.),t); m.rough=.78; } return m; }
${light({ low: 'srgb(190.,130.,80.)', high: 'srgb(255.,238.,206.)', dir: [-.5, .62, .75], power: 9, amb: .62, size: .36 })}
vec3 back(vec3 rd){ return ${exact('#F6B92E', full)}; }`;
const FADE = (rgb, from = .14) => `${CLEAN()}
vec4 post(vec4 c,vec2 px){ vec4 q=clean(c,px); q.rgb=mix(q.rgb,vec3(${rgb.map((v) => f(v / 255))}),smoothstep(${f(from)}*R.y,0.,px.y)); return q; }`;
const soil = { ...full, w: 1600, h: 900, cam: [0, 0, 16], at: [0, 0, 0], fov: 28, glsl: SOIL, post: FADE([58, 32, 20]) };

// ---------- 뿌리 · 잎 · 열매: 종이 위에 놓인 채소 ----------
const FLAT = light({ low: 'srgb(236.,222.,190.)', high: 'srgb(255.,246.,230.)', dir: [-.62, .72, .62], power: 9.5, amb: .62 });
const VEGMAT = (s) => `M skin(float id,vec3 p,vec3 n){ return veg(id,p,${f(s)}); }`;
const root = { ...cutout, w: 800, h: 1040, spp: 240, cam: [.05, .35, 16], at: [.05, .35, 0], fov: 27.5, glsl: `${LIB}
vec2 one(vec3 p,float a,float L,float R){ vec2 d=vec2(carrot(p,L,R),1.); for(int i=0;i<N(5);i++){ vec3 r=p-vec3(0,-.08,0); r.xz*=rot(a+float(i)*1.257); r.yz*=rot(-.20); d=U(d,vec2(frond(r,2.5,.26,.07),2.)); } return d; }
vec2 map(vec3 p){ vec2 d=vec2(1e5,1.); for(int i=0;i<N(2);i++){ bool o=i==0; vec3 q=p-(o?vec3(.62,.72,.55):vec3(-.95,.45,-.45)); q.xy*=rot(o?.40:-.34); d=U(d,one(q,o?.4:1.3,o?3.5:3.1,o?.66:.60)); } d.x+=d.x<.05?press(p,1.05):-.032; return d; }
${VEGMAT(1.05)}
${FLAT}`, post: DROP({ far: .030, near: .010, dark: .42 }) };
const leafy = { ...cutout, w: 720, h: 960, spp: 240, cam: [0, .6, 16], at: [0, 0, 0], fov: 21, glsl: `${LIB}
vec2 map(vec3 p){ thin=.24; vec3 q=p-vec3(-.12,-2.25,0); q.xy*=rot(-.10); q.xz*=rot(.55); vec2 n=napa(q,4.5,1.52); vec2 d=vec2(n.x,5.+.9*n.y); d.x+=d.x<.08?press(p,1.2)*.5:-.03; return d; }
// 잎 사이의 깊은 틈이 까맣게 막혀 보이지 않게 잎의 색을 조금 비춘다
M skin(float id,vec3 p,vec3 n){ M m=veg(id,p,1.2); m.emit=m.c*.16; return m; }
${FLAT}`, post: DROP({ far: .034, near: .012, dark: .42 }) };
const fruits = { ...cutout, w: 960, h: 800, spp: 240, cam: [.12, .12, 16], at: [.12, .12, 0], fov: 18.4, glsl: `${LIB}
vec2 map(vec3 p){ vec2 d=vec2(1e5,6.5); vec3 q; for(int i=0;i<N(2);i++){ bool o=i==0; float k=o?1.42:1.12; q=p-(o?vec3(-1.15,-.55,.35):vec3(.42,1.28,-.55)); q.yz*=rot(o?-.95:-.70); q.xy*=rot(o?.22:-.12); d=U(d,vec2(tomato(q,k),6.5)); d=U(d,vec2(star(q-vec3(0,k*.725,0),k*.72,5.),7.)); } q=p-vec3(1.45,-.72,.2); q.yz*=rot(-.80); q.xy*=rot(-.30); d=U(d,vec2(persim(q,1.36),8.)); d=U(d,vec2(calyx(q,1.36),9.));  d.x+=d.x<.05?press(p,1.05):-.032; return d; }
${VEGMAT(1.05)}
${FLAT}`, post: DROP({ far: .040, near: .014, dark: .42 }) };

// ---------- 오는 길: 채소를 싣고 언덕을 넘는 트럭 ----------
const HILLS = [[-6.5, -3.4, -7, 7.5, 6.0, 5, 0], [6.8, -4.6, -9, 9, 6.6, 6, 1], [-1.0, -5.2, -13, 11, 8.0, 5, 2], [1.6, -3.9, -5.2, 6.5, 4.9, 2.6, 1]];
const TREES = [[-6.9, 2.55, -5.6, .62], [-5.85, 2.62, -6.0, .5], [3.9, 1.35, -5.0, .55], [9.7, 1.75, -7.6, .62], [-1.9, 2.15, -11.5, .5], [-.7, 2.35, -11.8, .42]];
const ROAD = `${LIB}${arr('HA', HILLS.map(([x, y, z, , , , k]) => [x, y, z, k]))}${arr('HB', HILLS.map(([, , , p, q, r]) => [p, q, r]))}${arr('TR', TREES)}
vec2 wheel(vec3 p){ float l=length(p.xy); return U(vec2(max(l-.56,abs(p.z)-.17)-.06,25.),vec2(max(l-.27,abs(p.z)-.25)-.04,23.)); }
vec2 truck(vec3 p){ float b=sdBox(p-vec3(-.2,2.0,0),vec3(4.4,2.5,1.7),.2); if(b>.6)return vec2(b,20.); vec2 d=vec2(1e5,0.);
 vec3 q=p-vec3(2.15,1.62,0); q.x+=.16*max(q.y-.1,0.); float cab=sdBox(q,vec3(.98,1.08,1.18),.36); vec3 w=q-vec3(.02,.36,0); float win=sdBox(w,vec3(.60,.40,2.),.16); float front=sdBox(q-vec3(1.0,.36,0),vec3(.4,.40,.90),.16); cab=smax(cab,-max(win,1.10-abs(q.z)),.03); cab=smax(cab,-max(front,.90-q.x),.03); d=U(d,vec2(cab,20.)); d=U(d,vec2(sdBox(q,vec3(.93,1.02,1.12),.34),21.));
 d=U(d,vec2(sdBox(p-vec3(0.,.66,0),vec3(3.1,.16,1.02),.1),22.)); d=U(d,vec2(sdBox(p-vec3(3.16,.78,0),vec3(.14,.20,1.15),.1),23.)); q=vec3(p.x-3.14,p.y-1.16,abs(p.z)-.80); d=U(d,vec2(length(q)-.17,24.)); q=vec3(p.x-2.05,p.y-1.36,abs(p.z)-1.19); d=U(d,vec2(sdBox(q,vec3(.16,.035,.03),.02),23.));
 q=p-vec3(-1.15,1.28,0); float box=sdBox(q,vec3(2.15,.46,1.22),.10); box=smax(box,-sdBox(q-vec3(0,.26,0),vec3(1.98,.55,1.05),.08),.05); box+=.03*smoothstep(.06,.0,abs(abs(q.y)-.16))*step(1.15,abs(q.z)); d=U(d,vec2(box,23.));
 q=vec3(p.x,p.y-.60,abs(p.z)-1.02); q.x=abs(q.x)-2.05; d.x=max(d.x,-max(length(q.xy)-.72,abs(q.z)-.6)); d=U(d,wheel(q));
 q=p-vec3(-2.05,2.02,.52); vec3 r=q; r.xy*=rot(-1.50); d=U(d,vec2(radish(r,2.35,.62),3.+.9*smoothstep(-.80,-.15,r.y))); 
 return d; }
vec2 cargo(vec3 p){ float b=sdBox(p-vec3(-1.6,2.5,0),vec3(3.2,1.5,1.4),.2); if(b>.5)return vec2(b,5.); vec2 d=vec2(1e5,0.); vec3 q;
 q=p-vec3(-2.10,2.02,.52); for(int i=0;i<N(5);i++){ vec3 r=q; r.yz*=rot(float(i)*1.257); r.xy*=rot(-1.571); r.yz*=rot(-.28); d=U(d,vec2(leaf(r,1.9,.38,.35,5.,.42,.035),4.)); }
 for(int i=0;i<N(2);i++){ bool o=i==0; q=p-(o?vec3(.12,1.40,-.42):vec3(-1.42,1.36,-.50)); q.xy*=rot(o?-.06:.10); q.xz*=rot(o?0.:.8); vec2 n=napa(q,o?2.35:2.1,o?.80:.74); d=U(d,vec2(n.x,5.+.9*n.y)); q=p-(o?vec3(-2.72,1.98,-.50):vec3(-2.28,2.42,-.62)); float k=o?.42:.38; d=U(d,vec2(persim(q,k),8.)); d=U(d,vec2(calyx(q,k),9.)); } return d; }
vec2 school(vec3 p){ vec3 q=p-vec3(6.9,2.42,-7.2); q.xz*=rot(.30); float b=sdBox(q,vec3(2.2,1.6,1.1),.1); if(b>.6)return vec2(b,23.); float h=sdBox(q,vec3(1.85,.72,.62),.10); vec3 w=q; w.x=abs(abs(w.x)-.92)-.40; w.y=abs(w.y-.02)-.30; h=smax(h,-sdBox(w-vec3(0,0,.62),vec3(.20,.17,.14),.05),.03); h=min(h,sdBox(q-vec3(0,.35,.10),vec3(.40,1.02,.66),.08)); vec2 d=vec2(h,23.); d=U(d,vec2(sdBox(q-vec3(0,.02,0),vec3(1.72,.60,.54),.05),21.)); vec3 r=q-vec3(0,1.52,.10); d=U(d,vec2(max(sdBox(r,vec3(.50,.32,.74),.03),dot(vec2(abs(r.x),r.y),vec2(.60,.80))-.16),20.)); d=U(d,vec2(sdBox(q-vec3(0,.76,0),vec3(1.95,.08,.70),.05),20.)); d=U(d,vec2(length(vec3(q.x,q.y-.88,(q.z-.77)*3.))-.20,24.)); d=U(d,vec2(sdBox(q-vec3(0,-.42,.78),vec3(.20,.30,.03),.05),21.)); return d; }
vec2 map(vec3 p){ vec2 d; float road=smoothstep(2.35,2.15,abs(p.z-.1)); float g=p.y+.02-(1.-road)*.16; d=vec2(g*.9,mix(27.,26.,step(.5,road)));
 for(int i=0;i<N(${HILLS.length});i++){ float e=ell(p-HA[i].xyz,HB[i].xyz); if(i==0)e-=.10*smoothstep(-.2,.6,sin(p.x*5.2+p.z*1.6))*smoothstep(.4,0.,e); d=U(d,vec2(e*.8,28.+HA[i].w)); }
 for(int i=0;i<N(${TREES.length});i++){ vec3 c=TR[i].xyz; float r=TR[i].w; d=U(d,vec2(min(length((p-c-vec3(0,r*1.35,0))*vec3(1.,.82,1.))-r,sdCaps(p,c-vec3(0,.5,0),c+vec3(0,r,0),r*.16))*.9,4.)); }
 // 트럭에서 떨어진 감 둘
 bool one=p.x<-4.4; vec3 q=p-(one?vec3(-5.35,.27,1.15):vec3(-3.55,.25,.55)); q.xy*=rot(one?-.7:.35); q.yz*=rot(one?.35:-.55); float k=one?.40:.36; d=U(d,vec2(persim(q,k),8.)); d=U(d,vec2(calyx(q,k),9.));
 d=U(d,truck(p-vec3(1.35,0.,.1))); d=U(d,cargo(p-vec3(1.35,0.,.1))); d=U(d,school(p));
 if(d.y!=21.)d.x+=d.x<.05?press(p,d.y<20.?.8:1.)*.8:-.025; return d; }
M skin(float id,vec3 p,vec3 n){ if(id<19.)return veg(id,p,.8); vec3 c; if(id<20.5)c=srgb(226.,52.,32.); else if(id<21.5){ M m=mk(srgb(38.,58.,50.),.18); m.coat=1.; return m; } else if(id<22.5)c=srgb(74.,60.,50.); else if(id<23.5)c=srgb(252.,238.,206.); else if(id<24.5)c=srgb(255.,206.,70.); else if(id<25.5)c=srgb(66.,54.,48.); else if(id<26.5)c=srgb(232.,200.,150.); else if(id<27.5)c=srgb(122.,170.,58.); else if(id<28.5)c=mix(srgb(150.,186.,66.),srgb(98.,148.,48.),smoothstep(-.3,.6,sin(p.x*5.2+p.z*1.6))); else if(id<29.5)c=srgb(104.,160.,58.); else c=srgb(148.,186.,92.); return clay(c,p,1.); }
${light({ low: 'srgb(206.,206.,120.)', high: 'srgb(255.,244.,220.)', dir: [-.55, .75, .55], power: 9, amb: .62 })}
vec3 back(vec3 rd){ return ${exact('#FFE7AE', full)}; }`;
// 무청 뒤쪽 잎의 끝이 빛을 못 받아 까만 점으로 보인다: 그 자리만 바로 위의 잎 색으로 잇는다
const road = { ...full, w: 1600, h: 900, cam: [0, 3.86, 17], at: [0, 3.58, 0], fov: 27.4, glsl: ROAD, post: `${CLEAN()}\nvec4 post(vec4 c,vec2 px){ if(c.g<.20&&distance(px/R,vec2(.336,.2655))<.012){ px+=vec2(-2.,.014*R.y); c=img(px); } return clean(c,px); }`, far: 60 };

// ---------- 김이 나는 밥과 국 ----------
const STEAM = `float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(.8,.6,-.6,.8)*p*2.03; a*=.5; } return s; }
// 김 한 줄기: 가운데 x0, 시작 높이 y0, 너비 w, 키 h (모두 세로 길이의 비)
float wisp(vec2 u,float x0,float y0,float w,float h,float sd){ float t=(u.y-y0)/h; if(t<0.||t>1.)return 0.; float x=(u.x-x0-.16*w*sin(t*5.+sd)-.5*w*(fb(vec2(t*2.6+sd,sd*3.))-.5)*t*2.)/(w*(.55+.75*t)); vec2 q=vec2(x*1.5+sd,t*2.6-sd); q+=1.1*vec2(fb(q*1.3+4.),fb(q*1.3+9.)); float r=fb(q*vec2(1.7,.9)); r=pow(clamp(1.-abs(r-.5)*3.2,0.,1.),2.2); return (r*.85+.18)*exp(-x*x*2.6)*smoothstep(0.,.16,t)*smoothstep(1.,.35,t); }`;
const BOWLS = `${LIB}${SOUP}
float bowl(vec3 p,float R,float H){ float b=length(p-vec3(0,H*.5,0))-R*1.25; if(b>.5)return b; float d=abs(ell(p-vec3(0,H,0),vec3(R,H,R))+.05)-.055; d=smax(d,p.y-H+.05,.09); d=min(d,length(vec2(length(p.xz)-R*(.965),p.y-H+.055))-.075); return smin(d,max(abs(length(p.xz)-R*.46)-.07,abs(p.y-.03)-.12)-.03,.08)*.85; }
vec2 map(vec3 p){ vec2 d=vec2(smin(p.y,p.z+7.,6.),20.);
 vec3 a=p-vec3(1.55,.10,-1.15),b=p-vec3(4.72,.10,1.08); bool rice=length(a.xz)-1.72<length(b.xz)-1.95; d=U(d,vec2(rice?bowl(a,1.72,1.42):bowl(b,1.95,1.28),rice?18.:19.)); d.x=min(d.x,max(.05,.6*abs(length(a.xz)-1.72-length(b.xz)+1.95)));
 vec3 q=a-vec3(0,1.12,0); d=U(d,vec2(ricePile(q,vec3(1.52,.98,1.52),.125),12.));
 q=b-vec3(0,.98,0); d=U(d,vec2(max(length(q.xz)-1.80,abs(q.y+.10+.006*sin(q.x*7.+2.*sin(q.z*4.)))-.08),16.)); vec2 o=soup(q/1.52); d=U(d,vec2(o.x*1.52,o.y));
 if(d.y!=16.&&d.y!=12.&&d.y<19.5)d.x+=d.x<.05?press(p,d.y<18.?.6:1.1)*.7:-.025; return d; }
M skin(float id,vec3 p,vec3 n){ if(id>19.5)return mk(srgb(22.,66.,42.),.85); if(id>18.5)return clay(srgb(232.,86.,44.),p,1.1); if(id>17.5)return clay(srgb(250.,238.,212.),p,1.1); if(id>16.5)return clay(srgb(253.,243.,214.),p,.6); if(id>15.5)return mk(mix(srgb(206.,140.,54.),srgb(182.,112.,38.),n3(p*2.)),.10); return veg(id,p,.7); }
${light({ low: 'srgb(30.,84.,54.)', high: 'srgb(210.,226.,190.)', dir: [-.70, .75, -.10], power: 10.5, amb: .60, side: 1.1 })}`;
const steam = { ...full, w: 1600, h: 900, cam: [0, 6.1, 12], at: [0, 1.55, 0], fov: 32, glsl: BOWLS, post: `${CLEAN()}${STEAM}
vec4 post(vec4 c,vec2 px){ vec4 q=clean(c,px); vec2 u=px/R.y; q.rgb=max(q.rgb,vec3(${[20, 63, 39].map((v) => f(v / 255))})*smoothstep(.36,.62,u.y)); float a=wisp(u,1.06,.50,.17,.50,1.3)*.62+wisp(u,1.18,.52,.13,.46,4.1)*.45+wisp(u,1.40,.34,.18,.62,7.7)*.60+wisp(u,1.53,.36,.13,.56,2.9)*.42; q.rgb=mix(q.rgb,vec3(.96,.98,.93),clamp(a,0.,.8)); q.rgb=mix(q.rgb,vec3(${[20, 63, 39].map((v) => f(v / 255))}),smoothstep(.70,1.,u.y)); return q; }` };

export default { 'meal-cover': cover, 'meal-noon': noon, 'meal-empty': empty, 'meal-soil': soil, 'meal-root': root, 'meal-leaf': leafy, 'meal-fruit': fruits, 'meal-road': road, 'meal-steam': steam };
