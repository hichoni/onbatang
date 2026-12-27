// '빛 번짐' 벌의 그림: 번지는 빛(평면) · 빛이 새어 나오는 책 · 책장의 윤곽 · 쌓은 책 · 등과 책 · 계단 자리.
const BASE = `
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float hf(float n){ return fract(sin(n*127.1)*43758.5453); }
/** 누운 책이나 선 책 한 권: 두께 h.x, 높이 h.y, 깊이 h.z(반). 앞(+z)이 책등. d.y: 0 표지, 1 속지 */
vec2 book(vec3 p,vec3 h){ float cv=.028; vec3 q=p;
 float round2=length(vec2(q.x,(q.z-h.z+h.x*1.6)*.8))-h.x*1.35;            // 살짝 둥근 책등
 float shell=smax(sdBox(q,h,.02),round2-0.,.03); shell=q.z>h.z-h.x*1.7?shell:sdBox(q,h,.02);
 float inner=sdBox(q-vec3(0,0,-.06),vec3(h.x-cv,h.y+.2,h.z),.004);
 float cover=max(shell,-inner); float pages=sdBox(q-vec3(0,0,-.03),vec3(h.x-cv*.9,h.y-.05,h.z-.05),.004);
 return U(vec2(cover,0.),vec2(pages,1.)); }
`;

/** 번지는 빛. 가로 자리 p.x 는 -1.78~1.78, 세로 p.y 는 -1~1 */
const LIGHT = `
vec3 ramp(float t){ t=clamp(t,0.,1.); vec3 c=srgb(14.,8.,9.);
 c=mix(c,srgb(74.,14.,8.),smoothstep(.06,.3,t)); c=mix(c,srgb(214.,48.,12.),smoothstep(.22,.5,t)); c=mix(c,srgb(255.,98.,24.),smoothstep(.45,.66,t));
 c=mix(c,srgb(255.,158.,98.),smoothstep(.62,.82,t)); return mix(c,srgb(255.,214.,178.),smoothstep(.8,1.,t)); }
`;
// 번지는 빛은 줄여 담으면 색이 계단처럼 끊긴다. 고운 알갱이를 얹어 막는다(밝은 곳은 더, 검은 곳은 덜).
const DUST = `vec4 post(vec4 c,vec2 px){ float n=h(px)+h(px+37.)-1.; return vec4(c.rgb+n*mix(.014,.034,smoothstep(.02,.4,c.r)),c.a); }`;
const cover = { w: 1600, h: 900, flat: true, spp: 64, film: 0, post: DUST, quality: .86, glsl: `${LIGHT}
vec4 paint(vec2 p,vec2 uv){ vec2 w=vec2(fbm(p*.55+4.),fbm(p*.55+11.))-.5; vec2 q=p+w*.9;
 float a=exp(-pow(length((rot(-.5)*(q-vec2(1.34,.56)))*vec2(.78,1.2)),2.)*1.75);
 float b=exp(-pow(length((rot(.25)*(q-vec2(1.75,-.55)))*vec2(.8,1.5)),2.)*2.2)*.3;
 return vec4(ramp(a*1.02+b),1.);}` };

/** 땅에서 올라오는 빛: 아래가 가장 밝고 위로 갈수록 어둡다 */
const dawn = { w: 1600, h: 900, flat: true, spp: 64, film: 0, post: DUST, quality: .86, glsl: `${LIGHT}
vec4 paint(vec2 p,vec2 uv){ vec2 w=vec2(fbm(p*.5+21.),fbm(p*.5+33.))-.5; vec2 q=p+w*1.0;
 float h=.02+.30*sin(q.x*1.25+.6)+.10*sin(q.x*2.3+2.); float t=1.-smoothstep(-1.15,.62,q.y-h); return vec4(ramp(pow(t,1.15)*.9),1.);}` };

/** 위에서 내려오는 빛: 셋 가운데 둘까지 밝고 아래는 어둡다(검은 큰 글자를 올린다) */
const noon = { w: 1600, h: 900, flat: true, spp: 64, film: 0, post: DUST, quality: .86, glsl: `${LIGHT}
vec4 paint(vec2 p,vec2 uv){ vec2 w=vec2(fbm(p*.6+51.),fbm(p*.6+63.))-.5; vec2 q=p+w*.7; float v=.5-q.y*.5;
 float t=mix(1.02,.62,smoothstep(-.1,.6,v+.12*sin(q.x*1.5+.4))); t*=1.-smoothstep(.6,.86,v+.035*sin(q.x*2.1+1.)); return vec4(ramp(t),1.);}` };

/** 세로로 긴 장의 표지: 빛이 가운데 오른쪽에서 번진다 */
const halo = { w: 1000, h: 1500, flat: true, spp: 64, film: 0, post: DUST, quality: .84, glsl: `${LIGHT}
vec4 paint(vec2 p,vec2 uv){ vec2 w=vec2(fbm(p*1.1+4.),fbm(p*1.1+11.))-.5; vec2 q=p+w*.42; vec2 d=rot(-.45)*(q-vec2(.2,.06));
 return vec4(ramp(exp(-dot(d*vec2(1.5,2.5),d*vec2(1.5,2.5))*1.15)*1.0),1.);}` };

const openBook = { w: 1100, h: 1100, cut: true, cam: [-3.4, 2.7, 8.4], at: [.12, -.06, .5], fov: 23.5, spp: 900, exposure: 1, film: .7, quality: .84, step: .8, glsl: `${BASE}
const float W=1.5, HH=1.08;
float leaf(vec3 p,float ph,float x0,float w,float hh,float th,float bend){ vec3 q=p-vec3(x0,0,0); float c=cos(ph),s=sin(ph); vec2 e=vec2(s*q.x+c*q.z, c*q.x-s*q.z); // e.x 는 책장 방향
 e.y-=bend*e.x*(w-e.x); return sdBox(vec3(e.x-w*.5,q.y,e.y),vec3(w*.5,hh,th),min(th*.9,.02)); }
vec2 map(vec3 p){ p.xz*=rot(.12); vec2 d=vec2(leaf(p,1.12,.15,W,HH,.032,0.),0.); d=U(d,vec2(leaf(p,-1.0,-.15,W,HH,.032,0.),0.));
 d=U(d,vec2(sdBox(p-vec3(0,0,-.03),vec3(.18,HH,.035),.03),0.));
 for(int i=0;i<12;i++){ float t=float(i)/11.*2.-1.; float ph=.04+t*.9+.045*sin(float(i)*2.4); d=U(d,vec2(leaf(p,ph,t*.12,W-.09-.02*hf(float(i)),HH-.06,.007,-t*.13+.05*sin(float(i)*1.7)),1.)); }
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id<.5){ M m=mk(srgb(30.,20.,19.),.36); m.coat=1.; return m; }
 M m=mk(srgb(255.,200.,158.),.9); float r=length(p.xz); float g=exp(-r*r*3.6)*(.72+.28*cos(p.y*1.3)); m.emit=mix(srgb(255.,74.,10.),srgb(255.,150.,84.),g)*g*5.; return m; }
vec3 sky(vec3 rd){ vec3 c=srgb(60.,24.,16.)*.06; c+=srgb(255.,104.,40.)*10.*soft(rd,vec3(.75,.35,-.75),.36,.2); c+=srgb(255.,130.,70.)*7.*soft(rd,vec3(-.95,.25,-.35),.3,.2); c+=srgb(255.,150.,96.)*5.*soft(rd,vec3(-.1,1.,-.45),.35,.25); return c; }` };

// 책장: [두께, 높이, 깊이, 기울기, 색(0 검정, 1 짙은 밤색, 2 주황)]. 기운 책은 왼쪽 책에 기댄다
const SHELF = [[.5,2.2,.95,0,0],[.34,2.75,1,0,1],[.62,2.45,.9,0,0],[.26,1.95,.8,0,0],[.44,2.95,1,0,0],[.7,2.6,1,0,1],[.3,2.15,.85,0,2],[.5,3.05,1,0,0],[.38,2.4,.9,0,0],
 [.28,2.0,.8,0,1],[.6,1.75,.95,0,0],[.34,2.25,.9,0,0],[.46,2.6,1,0,1],[.34,2.3,.95,.18,2],[.56,2.2,.95,0,0],[.36,2.85,1,0,0],[.5,2.35,.9,0,1],[.28,2.6,.85,0,0]];
const shelf = (() => { let x = 0; const span = SHELF.reduce((n, b) => n + b[0] + .035 + (b[3] ? .5 : 0), 0), n = (v) => v.toFixed(3);
 const rows = SHELF.map(([w, h, d, lean, c]) => { const cx = x - span / 2 + (lean ? h * Math.sin(lean) + w / 2 * Math.cos(lean) - .02 : w / 2); x += w + .035 + (lean ? .5 : 0); return [[cx, d - 1, -lean, c === 0 ? 0 : c + 1], [w / 2, h / 2, d, w / 2 * Math.sin(lean)]]; });
 const list = (k) => `const vec4 S${k}[${rows.length}]=vec4[${rows.length}](${rows.map((r) => `vec4(${r[k].map(n).join(',')})`).join(',')});`;
 return `${list(0)}\n${list(1)}\n#define NB ${rows.length}`; })();
const skyline = { w: 1600, h: 640, cut: true, cam: [0, 4.6, 15], at: [0, 1.75, 0], fov: 13.6, spp: 260, bounces: 4, step: 1, exposure: 1, film: .7, quality: .82, glsl: `${BASE}
${shelf}
vec3 put(vec3 p,int i){ vec3 q=p-vec3(S0[i].x,S1[i].w,S0[i].y); if(S0[i].z!=0.)q.xy*=rot(S0[i].z); q.y-=S1[i].y; return q; }
/** 가로로 가까운 두 권만 제대로 재고 나머지는 가로 거리로 넘긴다(빠르게) */
vec2 map(vec3 p){ float all=max(max(p.y-3.1,abs(p.z)-2.1),abs(p.x)-5.6); if(all>.25)return vec2(all,0.);
 int a=0,b=0; float da=1e5,db=1e5,dc=1e5; for(int i=0;i<NB;i++){ float k=abs(p.x-S0[i].x)-S1[i].x-abs(S0[i].z)*S1[i].y*2.; if(k<da){dc=db;db=da;b=a;da=k;a=i;}else if(k<db){dc=db;db=k;b=i;}else if(k<dc)dc=k; }
 vec2 x=book(put(p,a),S1[a].xyz),y=book(put(p,b),S1[b].xyz); x.y=x.y>.5?1.:S0[a].w; y.y=y.y>.5?1.:S0[b].w; vec2 d=U(U(x,y),vec2(sdBox(p-vec3(0,-.5,.5),vec3(5.5,.5,1.7),.02),2.)); return dc>.01?U(d,vec2(dc,0.)):d; }
M mat(float id,vec3 p,vec3 n){ if(id==1.){ float g=.6+.4*vn(vec2(p.x*160.,p.z*2.)); return mk(srgb(214.,180.,156.)*g,.95); }
 M m=mk(id<.5?srgb(26.,19.,19.):id<2.5?srgb(58.,24.,18.):srgb(255.,92.,22.),.4); m.coat=1.;
 if(n.z>.4&&(abs(p.y-.34)<.022||abs(p.y-.46)<.022||abs(p.y-1.52)<.02))m.c*=id==3.?.45:2.6; return m; }
vec3 sky(vec3 rd){ vec3 c=srgb(70.,30.,20.)*.05; c+=srgb(255.,112.,42.)*16.*soft(rd,vec3(.1,.42,-1.),.55,.3); c+=srgb(255.,170.,120.)*.8*soft(rd,vec3(-.8,.7,.8),.4,.3); return c; }` };

const stack = { w: 900, h: 1015, cam: [1.2, 2.1, 9.5], at: [0.1, 1.55, 0], fov: 27, apert: .05, spp: 700, exposure: 1, film: .7, quality: .82, grain: .012, glsl: `${BASE}${LIGHT}
vec2 lie(vec3 p,float y,float a,float x,vec3 h,float c){ vec3 q=p-vec3(x,y,0.); q.xz*=rot(a); vec2 b=book(vec3(q.y,q.x,q.z),h); return vec2(b.x,b.y>.5?1.:c); }
vec2 map(vec3 p){ vec2 d=vec2(p.y,4.);
 d=U(d,lie(p,.23,.12,0.,vec3(.23,1.62,1.1),0.)); d=U(d,lie(p,.61,-.10,.06,vec3(.15,1.5,1.05),2.)); d=U(d,lie(p,.97,3.02,-.08,vec3(.21,1.42,1.),0.)); d=U(d,lie(p,1.31,.2,.08,vec3(.13,1.3,.95),0.));
 d=U(d,lie(p,1.55,-.24,.0,vec3(.11,1.22,.9),3.)); d=U(d,lie(p,1.83,.06,-.05,vec3(.17,1.06,.8),0.)); d=U(d,vec2(sdSphere(p-vec3(.12,2.62,.05),.62),5.)); return d; }
M mat(float id,vec3 p,vec3 n){ if(id==5.){ M m=mk(vec3(.9,.6,.4),.5); float f=pow(clamp(dot(n,normalize(camP-p)),0.,1.),1.3)*(.82+.18*n.y); m.emit=mix(srgb(255.,64.,8.)*1.2,srgb(255.,178.,112.)*2.2,f); return m; }
 if(id==4.)return mk(srgb(58.,34.,30.)*exp(-length(p.xz)*.28),.95);
 if(id==1.){ float g=.6+.4*vn(vec2(p.y*170.,p.x*2.)); return mk(srgb(222.,186.,160.)*g,.95); }
 M m=mk(id<.5?srgb(28.,20.,20.):id<2.5?srgb(62.,24.,18.):srgb(255.,92.,22.),.38); m.coat=1.; return m; }
vec3 sky(vec3 rd){ vec3 c=srgb(70.,28.,18.)*.05; c+=srgb(255.,96.,34.)*6.*soft(rd,vec3(-.9,.35,-.7),.45,.25); c+=srgb(255.,120.,60.)*4.*soft(rd,vec3(1.,.3,-.5),.25,.2); c+=srgb(255.,190.,150.)*1.1*soft(rd,vec3(.5,.8,.8),.5,.3); return c; }
vec3 back(vec3 rd){ vec2 q=rd.xy/abs(rd.z); return ramp(.6*exp(-dot(q-vec2(-.13,.075),q-vec2(-.13,.075))*26.)); }` };

const lamp = { w: 1000, h: 1000, cam: [-1.5, 2.7, 9.4], at: [-.12, 1.42, 0], fov: 27, apert: .06, focus: 9.2, spp: 900, exposure: 1.7, film: .7, quality: .82, grain: .012, glsl: `${BASE}${LIGHT}
vec2 map(vec3 p){ vec2 d=vec2(p.y,4.);
 vec3 q=p-vec3(1.75,0.,-.5); d=U(d,vec2(sdCyl(q-vec3(0,.05,0),.62,.05,.03),0.)); d=U(d,vec2(sdCaps(q,vec3(0,.05,0),vec3(.1,2.7,0),.045),0.)); d=U(d,vec2(sdCaps(q,vec3(.1,2.7,0),vec3(-1.15,2.95,.25),.04),0.));
 q=p-vec3(.55,2.42,-.22); q.xy*=rot(-.28); float dome=smax(abs(sdSphere(q,.86))-.018,-(q.y-.02),.02); d=U(d,vec2(dome,6.)); d=U(d,vec2(sdSphere(q-vec3(0,.36,0),.24),5.)); d=U(d,vec2(sdCyl(q-vec3(0,.9,0),.12,.1,.03),0.));
 q=p-vec3(-.35,0.,.5); q.xz*=rot(.28); float ax=abs(q.x); float top=.1+.14*pow(max(1.-abs(ax-.42)/1.1,0.),1.2)*smoothstep(0.,.3,ax)-.05*ax; float bk=max(sdBox(q-vec3(0,.2,0),vec3(1.32,.2,.95),.01),(q.y-top)*.8); d=U(d,vec2(bk,1.)); d=U(d,vec2(sdBox(q-vec3(0,.025,0),vec3(1.4,.025,1.02),.015),0.));
 q=p-vec3(-1.72,.52,-1.1); d=U(d,vec2(max(sdCyl(q,.42,.52,.05),-sdCyl(q-vec3(0,.12,0),.37,.5,.03)),0.)); vec3 r=q-vec3(-.45,0.,0.); r=r.xzy; d=U(d,vec2(sdTorus(r,.24,.055),0.)); return d; }
M mat(float id,vec3 p,vec3 n){ if(id==5.){ M m=mk(vec3(.9),.5); m.emit=srgb(255.,170.,100.)*14.; return m; }
 if(id==6.){ vec3 q=p-vec3(.55,2.42,-.22); q.xy*=rot(-.28); if(length(q)<.86){ M m=mk(srgb(255.,214.,180.),.6); m.emit=srgb(255.,140.,60.)*9.; return m; } M m=mk(srgb(26.,18.,18.),.3); m.coat=1.; return m; }
 if(id==4.){ M m=mk(srgb(150.,74.,48.)*exp(-length(p.xz)*.16),.42); m.coat=1.; return m; }
 if(id==1.)return mk(srgb(255.,232.,208.),.95);
 M m=mk(srgb(26.,18.,18.),.34); m.coat=1.; return m; }
vec3 sky(vec3 rd){ vec3 c=srgb(70.,28.,18.)*.05; c+=srgb(255.,90.,30.)*4.*soft(rd,vec3(-.9,.3,-.6),.4,.25); c+=srgb(255.,180.,140.)*.5*soft(rd,vec3(-.4,.6,.9),.5,.3); return c; }
vec3 back(vec3 rd){ vec2 q=rd.xy/abs(rd.z)-vec2(.13,-.02); return .7*ramp(.7*exp(-dot(q*vec2(1.,1.25),q*vec2(1.,1.25))*13.)); }` };

/** 계단 자리: 디딤판 밑의 줄 조명과 둥근 등, 방석, 책. 디딤판 k 의 앞 끝은 z = 2.8 - 1.15k, 높이는 .55(k+1) */
const steps = { w: 1300, h: 540, cam: [-5.2, 3.9, 11.5], at: [.15, 1.56, 0], fov: 19, apert: .05, spp: 900, bounces: 6, step: .85, exposure: 1.15, film: .7, quality: .82, grain: .012, glsl: `${BASE}${LIGHT}
#define NG 5
const vec4 G[NG]=vec4[NG](vec4(-2.75,.55,2.1,.36),vec4(2.45,.55,2.05,.44),vec4(-.55,1.65,-.25,.33),vec4(2.9,2.2,-1.3,.34),vec4(-2.6,2.75,-2.45,.34)); // 등: 자리와 반지름
vec2 map(vec3 p){ float s=1e5; float k0=floor((2.8-p.z)/1.15); for(int i=-1;i<2;i++){ float k=clamp(k0+float(i),-1.,6.); float top=.55*(k+1.),z=2.8-1.15*k;
  s=min(s,sdBox(p-vec3(0,top-1.5-.08,z-3.09),vec3(14.,1.5,3.),.005)); s=min(s,sdBox(p-vec3(0,top-.045,z-3.),vec3(14.,.045,3.),.012)); }
 vec2 d=vec2(s,4.); vec3 q,r; vec2 b;
 for(int i=0;i<NG;i++)d=U(d,vec2(sdSphere(p-G[i].xyz-vec3(0,G[i].w-.02,0),G[i].w),5.));
 q=p-vec3(-.95,.55+.17,2.1); q.xz*=rot(.18); d=U(d,vec2(sdBox(q,vec3(.62,.17+.05*(1.-dot(q.xz,q.xz)*2.),.44),.15)*.8,3.));
 q=p-vec3(1.35,1.1+.17,.95); q.xz*=rot(-.12); d=U(d,vec2(sdBox(q,vec3(.62,.17+.05*(1.-dot(q.xz,q.xz)*2.),.44),.15)*.8,3.));
 q=p-vec3(.75,.55,2.15); r=q-vec3(0,.12,0); r.xz*=rot(.25); b=book(vec3(r.y,r.x,r.z),vec3(.12,.6,.42)); d=U(d,vec2(b.x,b.y>.5?1.:0.)); r=q-vec3(.04,.33,0); r.xz*=rot(-.2); b=book(vec3(r.y,r.x,r.z),vec3(.09,.54,.4)); d=U(d,vec2(b.x,b.y>.5?1.:2.));
 q=p-vec3(-1.9,1.1+.6,.85); b=book(q,vec3(.13,.6,.4)); d=U(d,vec2(b.x,b.y>.5?1.:0.)); q=p-vec3(-1.62,1.1+.5,.85); b=book(q,vec3(.11,.5,.38)); d=U(d,vec2(b.x,b.y>.5?1.:3.)); q=p-vec3(-1.24,1.1+.575,.85); q.xy*=rot(.24); b=book(q,vec3(.11,.58,.38)); d=U(d,vec2(b.x,b.y>.5?1.:0.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id==5.){ M m=mk(vec3(.9,.6,.4),.5); float f=pow(clamp(dot(n,normalize(camP-p)),0.,1.),1.3); m.emit=mix(srgb(255.,64.,8.)*1.4,srgb(255.,178.,112.)*3.2,f); return m; }
 if(id==4.){ M m=mk(srgb(128.,62.,44.),.45); m.coat=1.; float k=floor((2.8-p.z+.2)/1.15),d=.55*(k+1.)-.09-p.y; if(n.z>.7&&d>0.){ float up=k<2.5?1.:k<3.5?.5:k<4.5?.2:.06; m.emit=srgb(255.,82.,22.)*1.05*up*exp(-d*7.)*(.5+.5*exp(-pow((p.x-.6)*.24,2.))); } return m; }
 if(id==1.)return mk(srgb(240.,206.,180.),.95); if(id==3.)return mk(srgb(255.,92.,22.),.95);
 M m=mk(id<.5?srgb(30.,21.,20.):srgb(88.,30.,20.),.38); m.coat=1.; return m; }
vec3 sky(vec3 rd){ vec3 c=srgb(90.,34.,22.)*.1; c+=srgb(255.,120.,56.)*3.*soft(rd,vec3(.9,.6,-.3),.4,.25); c+=srgb(255.,190.,150.)*.6*soft(rd,vec3(-.6,.8,.7),.5,.3); return c; }` };

export default { 'glow-cover': cover, 'glow-dawn': dawn, 'glow-noon': noon, 'glow-halo': halo, 'glow-book': openBook, 'glow-shelf': skyline, 'glow-stack': stack, 'glow-lamp': lamp, 'glow-steps': steps };
