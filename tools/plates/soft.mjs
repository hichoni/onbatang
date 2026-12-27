// '말랑한 오후'(app/studio/soft.js)의 그림: 부풀린 비닐 튜브처럼 말랑한 도형을 쌓고 걸치고 기대 놓는다.
// 색은 다섯: 1 산호 · 2 코발트 · 3 노랑 · 4 우유 · 5 살구. 바탕(0)은 장면마다 다르다.
const LIB = `
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// 활처럼 굽은 관: 가운데 c, 반지름 R1, 가운데 방향 m, 벌어진 반각 h, 굵기 r (xy 평면)
float bow(vec3 p,vec2 c,float R1,float m,float h,float r){ vec2 q=rot(m-PI*.5)*(p.xy-c); q=vec2(abs(q.x),q.y); vec2 sc=vec2(sin(h),cos(h)); float d=sc.y*q.x>sc.x*q.y?length(q-sc*R1):abs(length(q)-R1); return length(vec2(d,p.z))-r; }
// 손잡이 좌표: (가운데 줄에서 바깥쪽으로, 앞뒤, 줄을 따라간 길이)
vec3 archC(vec3 p,float R1,float leg){ if(p.y>0.)return vec3(length(p.xy)-R1,p.z,R1*atan(p.x,p.y)); float s=sign(p.x); return vec3(abs(p.x)-R1,p.z,s*(R1*PI*.5-p.y)); }
float arch(vec3 p,float R1,float leg,float r){ vec3 c=archC(p,R1,leg); float o=max(-p.y-leg,0.); return length(vec3(c.xy,o))-r; }
// 두 가닥을 꼰 손잡이
float braid(vec3 p,float R1,float leg,float r,float f){ vec3 c=archC(p,R1,leg); float o=max(-p.y-leg,0.); vec2 q=rot(c.z*f)*c.xy; q.x=abs(q.x)-r*.92; return (length(vec3(q,o))-r)*.72; }
// 두 가닥을 꼰 고리(xy 평면)
float braidRing(vec3 p,float R1,float r,float k){ float a=atan(p.y,p.x); vec2 q=rot(a*k)*vec2(length(p.xy)-R1,p.z); q.x=abs(q.x)-r*.92; return (length(q)-r)*.72; }
// 통통한 꽃(xy 평면): n 잎, 잎까지의 거리 a, 잎 반지름 r, 두께 비 z
float bloom(vec3 p,float n,float a,float r,float k){ float w=6.2831853/n,t=atan(p.x,p.y); t=abs(mod(t+w*.5,w)-w*.5); float l=length(p.xy); vec2 q=l*vec2(cos(t),sin(t)),q2=l*vec2(cos(w-t),sin(w-t)); float A=length(vec3(q-vec2(a,0),p.z))-r,B=length(vec3(q2-vec2(a,0),p.z))-r; float d=smin(A,B,k); return smin(d,length(p)-a*.72,k*2.); }
// 공기 방석을 쌓은 계단: n 칸, 칸 너비 w, 칸 높이 h, 깊이 반 z
float steps(vec3 p,int n,float w,float h,float z,float e){ float d=1e5; for(int i=0;i<n;i++){ float len=float(n-i)*w*.5; vec3 q=p-vec3(float(i)*w+len,(float(i)+.5)*h,0); float b=sdBox(q,vec3(len-.01,h*.5+.015,z),e); d=smin(d,b,.05); } return d; }
// 비닐 재질
M vinyl(vec3 c){ M m=mk(c,.17); m.coat=1.; m.sss=.3; return m; }
vec3 hue(float id){ return id<1.5?srgb(255.,84.,50.):id<2.5?srgb(36.,62.,226.):id<3.5?srgb(255.,198.,28.):id<4.5?srgb(255.,240.,220.):srgb(255.,166.,146.); }
`;
const light = (floor, wall, k = 1) => `
vec3 sky(vec3 rd){ vec3 c=mix(${floor},${wall},smoothstep(-.3,.5,rd.y))*.62; c+=vec3(1.,.96,.9)*${(6.6 * k).toFixed(2)}*soft(rd,vec3(-.62,.85,.5),.46,.05); c+=vec3(.86,.9,1.)*2.6*soft(rd,vec3(.95,.35,.3),.2,.04); return c; }`;
// 잡티 지우기: 둘레에서 닮은 무늬를 찾아 고르게 섞는다(테두리와 반짝임은 그대로 남는다)
const post = `vec4 post(vec4 c,vec2 px){ vec3 a=vec3(0); float s=0.; for(int y=-5;y<=5;y++)for(int x=-5;x<=5;x++){ vec2 o=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+o+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 v=img(px+o); float w=exp(-max(d/9.-.0012,0.)/.0016)*v.a; a+=w*v.rgb; s+=w; } return vec4(s>0.?a/s:c.rgb,c.a); }`;
const cut = { post, cut: true, film: .35, exposure: 1.08, sat: 1.06, apert: 0, bounces: 7, spp: 800, quality: .9 };

// 표지: 구불구불 자란 꽃. 계단과 꼬인 손잡이가 아래에 쌓여 있다
const cover = { ...cut, w: 1100, h: 1300, cam: [.6, 2.6, 13.5], at: [0, 2.35, 0], fov: 27, glsl: `${LIB}
vec2 map(vec3 p){
 vec3 q=p; q.xz*=rot(-.22); vec2 d; const float h=2.05; float R1=.62; vec2 a=vec2(.2,1.0),s1=2.*R1*vec2(cos(h),sin(h)),s2=2.*R1*vec2(-cos(h),sin(h));
 float t=bow(q,a,R1,.45,h-.45,.3); t=min(t,bow(q,a+s1,R1,PI,h,.3)); t=min(t,bow(q,a+s1+s2,R1,0.,h,.3)); d=vec2(t,1.);
 vec3 f=q-vec3(a+s1+s2+R1*vec2(cos(h),sin(h))+vec2(-.1,.45),.12); f.yz*=rot(-.15); f.xy*=rot(.2); d=U(d,vec2(bloom(f,6.,.66,.42,.12),3.)); d=U(d,vec2(length(f-vec3(0,0,.36))-.34,4.));
 q=p-vec3(-.1,-.45,.55); q.xz*=rot(.42); d=U(d,vec2(steps(q-vec3(-1.6,0,0),3,.8,.52,.62,.2),3.));
 q=p-vec3(1.35,.42,1.05); q.xz*=rot(.45); q.xy*=rot(.1); d=U(d,vec2(braid(q,.72,.72,.2,2.3),5.));
 d=U(d,vec2(length(p-vec3(-1.35,.62,1.0))-.52,2.));
 return d; }
M mat(float id,vec3 p,vec3 n){ return vinyl(hue(id)); }
${light('srgb(255.,226.,196.)', 'srgb(255.,244.,230.)')}` };

// 바닥과 벽이 둥글게 이어지는 촬영 배경
const room = (back) => `float room(vec3 p){ return smin(p.y,p.z+${back.toFixed(1)},4.); }`;
const wide = { post, w: 1600, h: 900, film: .35, exposure: 1.06, sat: 1.06, bounces: 7, spp: 800, quality: .88 };
/** 공을 줄지어 이어 붙인 마디 풍선(애벌레, 번데기): [[x, y, z, 반지름], …] */
const beads = (list, k = .05) => list.map(([x, y, z, r], i) => { const b = `length(p-vec3(${[x, y, z].map((v) => v.toFixed(3))}))-${r.toFixed(3)}`; return i ? `d=smin(d,${b},${k.toFixed(3)});` : `float d=${b};`; }).join('');

// 큰 한마디: 갑자기 불어난 아홉 과목. 서로 다른 도형 아홉 개가 한꺼번에 쌓인다
const nine = { ...wide, cam: [-.2, 2.9, 15], at: [-.2, 2.62, 0], fov: 25, apert: .05, glsl: `${LIB}${room(3.5)}
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); vec3 q; p.x+=.75;
 q=p-vec3(1.0,0.,.2); q.xz*=rot(.32); d=U(d,vec2(steps(q,3,.95,.66,.8,.24),3.));
 q=p-vec3(1.5,1.16,.45); d=U(d,vec2(length(q)-.5,1.));
 q=p-vec3(3.35,3.12,-.55); q.xz*=rot(-.2); q.xy*=rot(.2); d=U(d,vec2(bloom(q,5.,.74,.5,.1),5.)); d=U(d,vec2(length(q-vec3(0,0,.42))-.36,3.));
 q=p-vec3(4.95,3.42,.75); q.xz*=rot(-.3); d=U(d,vec2(braidRing(q,.86,.19,4.5),4.));
 q=p-vec3(4.55,1.18,1.25); q.xz*=rot(-.45); d=U(d,vec2(arch(q,.72,.86,.31),1.));
 q=p-vec3(5.1,.8,2.4); q.xz*=rot(-.2); q.xy*=rot(.62); d=U(d,vec2(smin(sdCaps(q,vec3(-.62,0,0),vec3(.62,0,0),.31),sdCaps(q,vec3(0,-.62,0),vec3(0,.62,0),.31),.08),4.));
 q=p-vec3(2.0,2.62,-.1); q.xy*=rot(-.28); vec2 e=.98*vec2(cos(1.95),sin(1.95)); float t=bow(q,-.5*e,.49,0.,1.95,.25); t=min(t,bow(q,.5*e,.49,PI,1.95,.25)); d=U(d,vec2(t,3.));
 q=p-vec3(3.6,4.78,-.5); q.xy*=rot(.32); d=U(d,vec2(sdCaps(q,vec3(-.62,0,0),vec3(.62,0,0),.42),1.));
 q=p-vec3(-.15,.36,1.7); d=U(d,vec2(sdTorus(q,.56,.36),5.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id<.5)return mk(srgb(26.,48.,206.),.9); return vinyl(hue(id)); }
${light('srgb(235.,225.,235.)', 'srgb(255.,244.,236.)', 1.1)}` };

// 줄넘기: 꼰 줄을 크게 감아 놓고 손잡이를 끼웠다
const rope = { ...cut, w: 1200, h: 1200, cam: [0, .4, 13], at: [0, 0, 0], fov: 25, glsl: `${LIB}
vec2 map(vec3 p){ vec3 q=p; q.yz*=rot(-.3); q.xz*=rot(.28); vec2 d=vec2(braidRing(q,1.75,.24,6.5),4.);
 vec3 r=q-vec3(.2,.1,.75); r.xz*=rot(.25); d=U(d,vec2(braidRing(r,1.35,.24,5.5),3.));
 r=q-vec3(1.15,-1.1,1.35); r.xy*=rot(-.75); d=U(d,vec2(sdCaps(r,vec3(0,-.75,0),vec3(0,.75,0),.33),2.)); d=U(d,vec2(length(vec2(length(r.xz)-.3,r.y-.45))-.1,4.)); d=U(d,vec2(length(vec2(length(r.xz)-.3,r.y+.45))-.1,4.));
 return d; }
M mat(float id,vec3 p,vec3 n){ return vinyl(hue(id)); }
${light('srgb(255.,150.,120.)', 'srgb(255.,236.,220.)')}` };

// 3월과 7월: 바람 빠진 꽃과 빵빵한 꽃
const puff = { ...wide, cam: [0, 4.6, 14.4], at: [0, 1.95, 0], fov: 22, apert: .04, glsl: `${LIB}${room(3.2)}
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); vec3 q;
 q=(p-vec3(-2.75,.46,.9))/1.35; q.yz*=rot(1.22); q.xy*=rot(.3); float l=length(q.xy),t=atan(q.x,q.y); q.z+=.16*l*l*sin(t*2.+.6)+.05*sin(t*5.+l*3.)*smoothstep(.1,.5,l); vec3 w=vec3(q.xy*(1.+.07*sin(t*3.+1.)),q.z*2.3); float s=bloom(w,6.,.62,.36,.1)+.013*sin(t*22.+sin(l*9.)*2.)*smoothstep(.35,.9,l)+.01*sin(l*24.+t*3.); d=U(d,vec2(s*.42,1.)); d=U(d,vec2((length(vec3(q.xy,(q.z-.13)*1.9))-.3)*.5,4.));
 q=p-vec3(2.85,2.0,0); q.xz*=rot(-.28); q.xy*=rot(.12); d=U(d,vec2(bloom(q,6.,1.2,.77,.14),1.)); d=U(d,vec2(length(q-vec3(0,0,.66))-.62,4.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id<.5)return mk(srgb(255.,196.,34.),.9); return vinyl(hue(id)); }
${light('srgb(255.,214.,110.)', 'srgb(255.,240.,205.)')}` };

// 배추흰나비 한살이: 알, 애벌레, 번데기, 나비
const crawl = (() => { // 등을 활처럼 세운 애벌레: 굽은 줄 위에 공을 같은 간격으로 놓는다
  const at = (x) => [x, .32 + 1.15 * Math.exp(-(x * x) / .42), 0], list = []; let last = null;
  for (let x = -1.5; x < 1.5; x += .002) { const q = at(x); if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) >= .37) { list.push(q); last = q; } }
  return list.map((q, i) => [...q, i === list.length - 1 ? .4 : .31]);
})();
const pupa = [[0, -.78, 0, .17], [0, -.55, 0, .29], [0, -.24, 0, .39], [0, .12, 0, .45], [0, .47, 0, .4], [0, .74, 0, .27]];
const life = { ...wide, spp: 480, w: 1600, h: 720, cam: [0, 2.47, 26], at: [0, 1.69, 0], fov: 10.8, apert: .05, glsl: `${LIB}${room(3)}
float worm(vec3 p){ ${beads(crawl, .06)} return d; }
float pupa(vec3 p){ ${beads(pupa, .09)} return d; }
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); vec3 q;
 q=p-vec3(-4.09,.32,0); q.xz*=rot(.3); d=U(d,vec2(length(q/vec3(.95,.3,.75))*.3-.3,4.)); q=p-vec3(-4.09,1.18,0); float a=atan(q.x,q.z); d=U(d,vec2((length(q/vec3(.44,.68,.44))-1.-.035*cos(a*12.))*.38,3.));
 q=(p-vec3(-1.36,0,0))/.76; q.xz*=rot(.25); d=U(d,vec2(worm(q)*.76,1.));
 q=p-vec3(1.36,1.5,-.1); q.xz*=rot(-.2); d=U(d,vec2(braid(q,.86,1.2,.15,2.6),4.)); q=p-vec3(1.36,1.24,0); q.xy*=rot(.12); d=U(d,vec2(pupa(q),2.));
 q=(p-vec3(4.09,1.55,0))/.9; q.xz*=rot(-.3); q.xy*=rot(-.14); vec3 b=vec3(abs(q.x),q.yz); vec3 u=b-vec3(.1,.0,0); u.xz*=rot(.3); vec3 v=u-vec3(.62,.46,0); v.xy*=rot(-.8); d=U(d,vec2((length(v/vec3(.56,.82,.3))-1.)*.24,3.)); v=u-vec3(.5,-.5,.02); v.xy*=rot(.7); d=U(d,vec2((length(v/vec3(.42,.56,.27))-1.)*.21,1.));
 d=U(d,vec2(smin(smin(length(q-vec3(0,-.5,.1))-.2,length(q-vec3(0,-.16,.1))-.23,.06),length(q-vec3(0,.24,.1))-.27,.06)*.9,2.)); d=U(d,vec2(bow(b-vec3(0,0,.42),vec2(.36,.5),.34,2.1,1.0,.06)*.9,2.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id<.5)return mk(srgb(255.,196.,176.),.9); return vinyl(hue(id)); }
${light('srgb(255.,206.,186.)', 'srgb(255.,240.,230.)')}` };

// 차례: 층계와 손잡이가 있는 말랑한 놀이터
const yard = { ...wide, w: 1100, h: 1300, cam: [-3.2, 4.2, 14], at: [.1, 2.0, 0], fov: 23, apert: .06, glsl: `${LIB}${room(4)}
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); vec3 q;
 q=p-vec3(-1.7,0,-.2); d=U(d,vec2(steps(q,4,.86,.68,1.0,.24),2.));
 q=p-vec3(-.45,1.1,1.05); q.xz*=rot(.1); d=U(d,vec2(arch(q,1.0,.85,.27),3.));
 q=p-vec3(1.3,3.56,.1); q.xz*=rot(.2); d=U(d,vec2(bloom(q,6.,.54,.35,.1),4.)); d=U(d,vec2(length(q-vec3(0,0,.32))-.28,1.));
 q=p-vec3(-1.25,1.2,-.1); d=U(d,vec2(length(q)-.5,1.));
 q=p-vec3(1.75,1.05,1.9); q.xz*=rot(-.55); d=U(d,vec2(braid(q,.6,.85,.17,2.8),5.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id<.5)return mk(srgb(255.,128.,98.),.9); return vinyl(hue(id)); }
${light('srgb(255.,150.,120.)', 'srgb(255.,220.,205.)')}` };

// 줄 하나가 크게 돈다
const swing = { ...cut, w: 1200, h: 760, cam: [0, .6, 14], at: [0, .68, 0], fov: 16, glsl: `${LIB}
vec2 map(vec3 p){ vec3 q=p; vec2 d=vec2(braid(q/vec3(1.),2.2,.2,.17,2.5),3.); for(int k=0;k<2;k++){ float s=k==0?-1.:1.; q=p-vec3(s*2.2,-.45,0); q.xy*=rot(s*.18); d=U(d,vec2(sdCaps(q,vec3(0,-.45,0),vec3(0,.2,0),.29),2.)); }
 return d; }
M mat(float id,vec3 p,vec3 n){ return vinyl(hue(id)); }
${light('srgb(255.,226.,196.)', 'srgb(255.,244.,230.)')}` };

// 마무리: 여름 물결 위로 해가 뜬다
const sea = { ...wide, cam: [0, 3.2, 15], at: [0, 3.15, 0], fov: 24, apert: .05, glsl: `${LIB}
float wave(vec3 p,float A,float k,float ph,float r){ float s=k*p.x+ph,dy=(p.y-A*sin(s))/sqrt(1.+A*A*k*k*cos(s)*cos(s)); return (length(vec2(dy,p.z))-r)*.8; }
vec2 map(vec3 p){ vec2 d=vec2(p.z+3.4,0.); vec3 q;
 d=U(d,vec2(wave(p-vec3(0,1.5,-1.4),.27,1.7,.4,.42),2.)); d=U(d,vec2(wave(p-vec3(0,.93,-.75),.27,1.7,1.7,.42),4.)); d=U(d,vec2(wave(p-vec3(0,.3,-.1),.27,1.7,3.1,.42),2.)); d=U(d,vec2(wave(p-vec3(0,-.42,.6),.27,1.7,4.5,.46),5.));
 q=p-vec3(3.2,2.3,-2.2); q.xy*=rot(.2); d=U(d,vec2(bloom(q,14.,1.3,.36,.05),3.)); d=U(d,vec2(length(q-vec3(0,0,.1))-1.08,3.));
 q=p-vec3(.6,1.98,-.8); q.yz*=rot(-.95); q.xy*=rot(.2); d=U(d,vec2(length(vec2(length(q.xy)-.62,q.z))-.29,6.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id<.5)return mk(srgb(255.,92.,60.),.9); if(id>5.5){ vec3 q=p-vec3(.6,1.98,-.8); q.yz*=rot(-.95); q.xy*=rot(.2); float a=atan(q.y,q.x); return vinyl(sin(a*4.)>0.?hue(1.):hue(4.)); } return vinyl(hue(id)); }
${light('srgb(255.,120.,90.)', 'srgb(255.,214.,196.)')}` };

export default { 'soft-cover': cover, 'soft-yard': yard, 'soft-nine': nine, 'soft-rope': rope, 'soft-puff': puff, 'soft-life': life, 'soft-swing': swing, 'soft-sea': sea };
