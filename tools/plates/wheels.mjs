// '두 바퀴'(app/decks/wheels.js)의 그림: 자전거와 그 부품을 흑백 사진처럼 찍고, 검정 잉크 하나와 빨강 잉크 하나로 인쇄한 것처럼 고운 망점으로 바꾼다.
// 길이의 단위: 바퀴의 반지름이 1 이다. 자전거는 +x 쪽을 보고, 체인이 있는 쪽이 +z 다.
// 재질 번호: 1 고무 · 2 은빛 쇠 · 3 바퀴살 · 4 검은 칠 · 5 빨강 · 6 흰 칠 · 0 바탕
const LIB = `
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
const float D=.017453293;
vec2 pol(vec2 p,float n,float off){ float w=2.*PI/n,a=atan(p.y,p.x)-off; a=mod(a+w*.5,w)-w*.5; return length(p)*vec2(cos(a),sin(a)); }
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float box2(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float cylz(vec3 p,float r,float h,float e){ return sdCyl(p.xzy,r,h,e); }
float hexa(vec2 p,float r){ p=abs(p); return max(dot(p,vec2(.8660254,.5)),p.y)-r; }
// 바퀴살 한 갈래: 테의 각도 0 에서 시작해 축의 원판까지. 아홉 개가 40도마다 되풀이된다
float spoke(vec3 p,float off,float turn,float side,float w){ const float ra=.812,rh=.078; float r=length(p.xy); vec2 A=vec2(ra,0),B=rh*vec2(cos(60.*D),turn*sin(60.*D)),E=A-B;
 float a=dot(E,E),b=dot(B,E),c=dot(B,B)-r*r,t=clamp((-b+sqrt(max(b*b-a*c,0.)))/a,0.,1.); vec2 Q=B+t*E; float dl=atan(Q.y,Q.x);
 float an=atan(p.y,p.x)-off-dl,s=40.*D; an=mod(an+s*.5,s)-s*.5+dl; vec3 q=vec3(r*cos(an),r*sin(an),p.z);
 return min(sdCaps(q,vec3(A,side*.008),vec3(B,side*.098),w),sdCaps(q,vec3(ra+.02,0,side*.008),vec3(ra-.045,.003*turn,side*.013),w*1.9)); }
float spokes(vec3 p,float w){ return min(min(spoke(p,0.,1.,1.,w),spoke(p,20.*D,-1.,1.,w)),min(spoke(p,10.*D,1.,-1.,w),spoke(p,30.*D,-1.,-1.,w))); }
// 타이어: 옆면에 가는 띠 두 줄, 땅에 닿는 쪽의 어깨에 홈
float tyre(vec3 p,float R1,float r1){ float r=length(p.xy); vec2 q=vec2(r-R1,p.z); float d=length(q)-r1; if(d>.05)return d; float a=atan(abs(q.y),q.x)/D; float th=atan(p.y,p.x)*108./(2.*PI);
 float block=smoothstep(.36,.44,abs(fract(th+.0*a)-.5))*smoothstep(16.,22.,a)*smoothstep(70.,64.,a); d+=block*.009;
 d+=.006*smoothstep(3.,1.,abs(a-14.)); d+=.004*smoothstep(3.,1.5,abs(a-78.)); d-=.004*smoothstep(4.,2.,abs(a-118.)); d-=.003*smoothstep(3.,1.5,abs(a-134.)); return d*.8; }
float rim(vec3 p){ vec2 q=vec2(length(p.xy),abs(p.z)); float d=box2(q-vec2(.866,0),vec2(.022,.044),.008); d=min(d,box2(q-vec2(.884,.044),vec2(.008,.008),.005)); return smin(d,box2(q-vec2(.826,0),vec2(.022,.026),.02),.03); }
vec2 hub(vec3 p){ float z=abs(p.z); vec3 q=vec3(p.xy,z); vec2 d=vec2(cylz(q,.05,.12,.006),4.); vec2 h=pol(p.xy,18.,0.);
 float f=cylz(q-vec3(0,0,.1),.108,.010,.004); f=max(f,-(length(h-vec2(.082,0))-.0095)); d=U(d,vec2(f,2.)); d=U(d,vec2(cylz(q-vec3(0,0,.114),.068,.02,.012),4.)); d=U(d,vec2(cylz(q-vec3(0,0,.13),.046,.02,.006),2.));
 d=U(d,vec2(max(hexa(p.xy,.034),z-.175)-.002,4.)); d=U(d,vec2(cylz(p,.015,.20,.004),2.)); return d; }
vec2 wheel(vec3 p){ float b=max(length(p.xy)-1.02,abs(p.z)-.16); if(b>.25)return vec2(b,1.); vec2 d=vec2(tyre(p,.944,.062),1.); d=U(d,vec2(rim(p),2.)); d=U(d,vec2(spokes(p,.0072),3.)); d=U(d,hub(p)); return d; }
vec2 valve(vec3 p){ vec2 d=vec2(sdCaps(p,vec3(.82,0,0),vec3(.735,0,0),.0095),2.); d=U(d,vec2(sdCaps(p,vec3(.752,0,0),vec3(.722,0,0),.0135),4.)); return d; }
`;
/** 빛: 큰 빛 하나는 재질에서 바로 재고, 반짝이는 쇠에는 밝은 판과 어두운 방이 비친다 */
const light = ({ dir = [-0.55, 0.9, 0.85], k = 1.3, size = 0.07, fill = 0.42, box = [-0.7, 0.75, 0.55], power = 3.4, wide = 0.55, extra = '' } = {}) => `
#ifndef RK
#define RK .50
#endif
float seen(vec3 p,vec3 n){ vec3 L=normalize(vec3(${dir})),a=normalize(cross(L,vec3(.31,1.,.17))),b=cross(L,a); float u=rnd()*6.2831853,r=sqrt(rnd())*${size.toFixed(3)}; vec3 l=normalize(L+(a*cos(u)+b*sin(u))*r); float nl=dot(n,l); if(nl<=0.)return 0.;
 vec3 o=p+n*.004; float t=.006; for(int i=0;i<90;i++){ float h=map(o+l*t).x; if(h<.0005)return 0.; t+=max(h*.95,.002); if(t>9.)break; } return nl; }
vec3 sky(vec3 rd){ float v=${fill.toFixed(2)}*(.30+.70*smoothstep(-.55,.85,rd.y)); v+=${power.toFixed(2)}*soft(rd,vec3(${box}),${wide.toFixed(2)},.10); v+=1.5*soft(rd,vec3(.95,.12,.35),.20,.06); ${extra} return vec3(v); }
M skin(float id,vec3 p,vec3 n){ vec3 v=normalize(camP-p),L=normalize(vec3(${dir})); float s=seen(p,n)*${k.toFixed(2)},hi=pow(max(dot(n,normalize(L+v)),0.),50.); M m;
 if(id<1.5){ m=mk(vec3(.030),.62); m.emit=vec3(.030*s+.10*s*hi); }
 else if(id<2.5){ m=mk(vec3(.80),.16); m.metal=1.; m.emit=vec3(.05*s); }
 else if(id<3.5){ m=mk(vec3(.74),.22); m.metal=1.; m.emit=vec3(.10*s); }
 else if(id<4.5){ m=mk(vec3(.018),.14); m.coat=1.; m.emit=vec3(.018*s+.5*s*hi); }
 else if(id<5.5){ m=mk(vec3(.50,.0,.0),.5); m.emit=vec3(RK,0,0)*s+vec3(.16*s*hi); }
 else { m=mk(vec3(.74),.3); m.coat=1.; m.emit=vec3(.74*s+.3*s*hi); }
 return m; }
`;
/**
 * 인쇄: 잡티를 지우고 둘레와의 차이를 조금 키운 다음, 밝기를 망점으로 바꾼다. 점의 크기는 그 자리의 밝기로 정하므로 가는 살과 가장자리는 또렷하게 남는다.
 * cell 망점이 되풀이되는 칸(px, 점의 간격은 cell ÷ 1.414. 정수라야 파일이 작다) · lo, hi 까맣게 메워지는 밝기와 하얗게 비는 밝기 · sharp 가장자리를 세우는 정도
 * 잉크의 진하기와 투명한 정도를 셋으로 나누어 무손실 webp(quality 1)로 적는다. 손실 webp 보다 또렷하고 절반도 되지 않는다.
 */
const press = ({ cell = 10, lo = 0.12, hi = 0.86, gamma = 1, sharp = 0.9, reach = 5, rlo = 0.2, rhi = 0.8, w = 1200 } = {}) => `
vec4 calm(vec2 px){ vec4 c=img(px); vec3 a=vec3(0); float s=0.; for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){ vec2 o=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+o+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 v=img(px+o); float w=exp(-max(d/9.-.001,0.)/.0016)*v.a; a+=w*v.rgb; s+=w; } return vec4(s>0.?a/s:c.rgb,c.a); }
float lum(vec4 v){ return mix(dot(v.rgb,vec3(.3333)),v.r,smoothstep(.08,.2,v.r-v.b)); }
vec4 post(vec4 c,vec2 px){ vec4 v=calm(px); float k=R.x/${w.toFixed(1)}; float red=smoothstep(.08,.2,v.r-v.b),l=lum(v),m=0.,n=0.;
 for(int i=0;i<16;i++){ float a=float(i)*.3927,r=(i%2==0?1.:.5)*${reach.toFixed(1)}*k; vec4 e=img(px+r*vec2(cos(a),sin(a))); float w=e.a>.5?1.:0.; m+=w*lum(e); n+=w; } if(n>0.)l+=${sharp.toFixed(2)}*(l-m/n);
 float t=pow(clamp((l-mix(${lo.toFixed(3)},${rlo.toFixed(3)},red))/mix(${(hi - lo).toFixed(3)},${(rhi - rlo).toFixed(3)},red),0.,1.),${gamma.toFixed(2)}); vec2 u=vec2(px.x+px.y,px.x-px.y)/(${cell.toFixed(1)}*k); float th=.5+.25*(cos(6.2831853*u.x)+cos(6.2831853*u.y));
 float w=1.5/(${cell.toFixed(1)}*k); float ink=t<.03?1.:t>.975?0.:smoothstep(-w,w,(1.-t)*1.04-.02-th); ink=floor(ink*3.+.5)/3.; red=floor(red*2.+.5)/2.;
 vec3 P=mix(vec3(1.),vec3(217.,30.,24.)/255.,red),K=vec3(17.)/255.; return vec4(mix(P,K,ink),floor(v.a*3.+.5)/3.); }`;
const base = { cut: true, film: 0.55, exposure: 1, sat: 1, bounces: 5, spp: 220, quality: 1, far: 60, step: 0.85 };
const MAT = 'M mat(float id,vec3 p,vec3 n){ return skin(id,p,n); }';
/** 멀리서 바라보기: 거리 d, 세로로 담는 절반의 크기 half */
const front = (d, half, [x, y] = [0, 0]) => ({ cam: [x, y, d], at: [x, y, 0], fov: (2 * Math.atan(half / d) * 180) / Math.PI });

// ---------- 표지의 바퀴: 바로 앞에서 본다. 타이어만 빨강이다 ----------
const wheel = { ...base, w: 1500, h: 1500, ...front(9, 1.02), post: press({ w: 1500, cell: 12, reach: 6 }), glsl: `${LIB}
vec2 map(vec3 p){ vec2 d=wheel(p); vec3 q=p; q.xy*=rot(75.*D); d=U(d,valve(q)); return d; }
${light()}M mat(float id,vec3 p,vec3 n){ return skin(id<1.5?5.:id,p,n); }` };

// ---------- 차트 속의 살 스물네 개: 살 하나가 한 사람이다. 위에서부터 15도마다 하나씩, 도넛의 조각 가운데에 온다 ----------
const spokes24 = { ...base, w: 800, h: 800, ...front(9, 1.02), post: press({ w: 800, cell: 8 }), glsl: `${LIB}
vec2 map(vec3 p){ vec2 d=vec2(rim(p*vec3(.885,.885,.885))/.885,2.); vec2 h=pol(p.xy,24.,7.5*D); vec3 q=vec3(h,p.z); d=U(d,vec2(sdCaps(q,vec3(.10,0,.09),vec3(.93,0,.01),.0105),3.)); d=U(d,vec2(sdCaps(q,vec3(.85,0,.02),vec3(.93,0,.01),.02),2.));
 vec2 k=hub(p/1.7); d=U(d,vec2(k.x*1.7,k.y)); return d; }
${light()}${MAT}` };

// ---------- 체인: 세로로 곧게 내려오는 체인. 이음 고리 하나만 빨강이다. 고리 하나의 길이가 1 이다 ----------
const chain = { ...base, cut: false, w: 640, h: 1440, ...front(16, 2.12, [0.03, 0.12]), film: 0.5, post: press({ w: 640, lo: 0.1, hi: 0.8, cell: 10 }), spp: 260, glsl: `${LIB}
float plate(vec2 p,float r,float w){ p.y=abs(p.y); float d=length(p-vec2(0,.5))-r; return smin(d,max(abs(p.x)-w,p.y-.5),.10); }
vec2 map(vec3 p){ p.xz*=rot(-.52); float y=p.y+.5; float k=floor(y/2.),f=y-2.*k; vec2 d=vec2(9.,1.); float z=abs(p.z);
 for(int i=-1;i<=1;i++){ float o=f-2.*float(i); vec2 a=vec2(p.x,o-.5),b=vec2(p.x,o-1.5); // 안쪽 고리는 0~1, 바깥쪽 고리는 1~2
  d=U(d,vec2(extr(plate(a,.345,.23),z-.215,.040,.018),2.)); d=U(d,vec2(extr(plate(b,.355,.235),z-.315,.042,.02),(k+float(i))==0.?5.:2.));
  for(int j=0;j<2;j++){ vec3 q=vec3(p.x,o-float(j),p.z); d=U(d,vec2(cylz(q,.30,.17,.02),3.)); d=U(d,vec2(cylz(q,.145,.395,.02),2.)); d=U(d,vec2(cylz(vec3(q.xy,z-.39),.09,.012,.008),4.)); } }
 return d; }
vec3 back(vec3 rd){ return vec3(.0); }
${light({ dir: [-0.7, 0.7, 0.9], fill: 0.3, box: [-0.75, 0.55, 0.8], power: 2.6, wide: 0.42 })}${MAT}` };

// ---------- 따르릉: 손잡이에 달린 종 ----------
const bell = { ...base, cut: false, w: 1200, h: 1200, cam: [1.6, 4.0, 8.8], at: [0.0, 0.10, 0], fov: 21.5, film: 0.5, spp: 320, post: press({ lo: 0.08, hi: 0.84, cell: 10 }), glsl: `${LIB}
vec2 map(vec3 p){ vec2 d=vec2(length(p.yz-vec2(-.78,0))-.33,2.);
 vec3 q=p; float r=length(q.xz); float s=length(vec3(q.x,q.y*1.22,q.z))-1.28; float sh=max(max(s,-(s+.06)),-q.y-.02)*.8; sh=smin(sh,length(vec2(r-1.285,q.y+.0))-.045,.05); d=U(d,vec2(sh,2.));
 d=U(d,vec2(sdCyl(q-vec3(0,1.07,0),.20,.055,.03),2.)); d=U(d,vec2(sdCyl(q-vec3(0,1.13,0),.10,.05,.02),4.));
 d=U(d,vec2(sdCyl(q-vec3(0,-.24,0),.98,.13,.05),4.)); d=U(d,vec2(sdBox(q-vec3(0,-.74,0),vec3(.24,.42,.42),.10),4.));
 vec3 l=q-vec3(.0,-.22,.0); l.xz*=rot(-.62); d=U(d,vec2(sdBox(l-vec3(0,0,1.32),vec3(.13,.035,.46),.03),2.)); d=U(d,vec2(sdBox(l-vec3(0,.05,1.76),vec3(.24,.10,.17),.07),5.));
 return d; }
vec3 back(vec3 rd){ return vec3(0.); }
${light({ dir: [-0.6, 0.95, 0.5], fill: 0.5, box: [-0.55, 0.9, 0.1], power: 3.0, wide: 0.5 })}${MAT}` };

// ---------- 자전거 한 대 ----------
const BIKE = `
float bar(vec3 p,vec3 a,vec3 b,float r){ return sdCaps(p,a,b,r); }
const vec3 RH=vec3(-1.5,1.,0.),FH=vec3(1.45,1.,0.),BB=vec3(-.23,.80,0.);
vec2 frame(vec3 p){ vec3 q=vec3(p.xy,abs(p.z)); vec2 d; const vec3 ST=vec3(-.69,2.30,0.),HB=vec3(.965,2.07,0.),HT=vec3(.845,2.44,0.);
 float f=bar(p,BB,ST,.050); f=min(f,bar(p,vec3(-.66,2.19,0),vec3(.875,2.35,0),.047)); f=smin(f,bar(p,BB,vec3(.95,2.13,0),.058),.03); f=smin(f,bar(p,HB,HT,.066),.03);
 f=min(f,bar(q,vec3(-.655,2.17,.045),RH+vec3(0,0,.125),.024)); f=min(f,bar(q,BB+vec3(0,0,.05),RH+vec3(0,0,.125),.031)); f=min(f,cylz(p-BB,.075,.115,.01));
 f=min(f,bar(q,vec3(.985,2.0,.0),vec3(1.0,1.96,.105),.045)); f=min(f,cap2(q,vec3(1.0,1.96,.105),vec3(1.28,1.34,.105),.038,.030)); f=min(f,cap2(q,vec3(1.28,1.34,.105),FH+vec3(0,0,.105),.030,.022)); f=min(f,cylz(q-RH-vec3(0,0,.13),.055,.014,.006)); f=min(f,cylz(q-FH-vec3(0,0,.115),.045,.014,.006)); d=vec2(f,4.);
 d=U(d,vec2(bar(p,ST,vec3(-.845,2.80,0),.036),2.)); d=U(d,vec2(bar(p,HT,vec3(.775,2.66,0),.045),4.)); d=U(d,vec2(bar(p,vec3(.80,2.64,0),vec3(1.0,2.76,0),.042),4.));
 vec3 s=p-vec3(-.80,2.89,0); s.y+=.02-.10*s.x*s.x; float sd=cap2(vec3(s.x,s.y*2.5,s.z),vec3(-.27,.02,0),vec3(.42,0,0),.225,.07)/2.5; sd=smax(sd,-s.y-.045,.03); d=U(d,vec2(sd*.8,1.));
 d=U(d,vec2(bar(q,vec3(-1.02,2.80,.06),vec3(-.62,2.79,.05),.011),2.)); d=U(d,vec2(sdBox(p-vec3(-.84,2.80,0),vec3(.05,.03,.07),.01),2.));
 return d; }
vec2 bars(vec3 p){ vec3 q=vec3(p.xy,abs(p.z)); 
 vec2 d=vec2(bar(q,vec3(1.0,2.76,0),vec3(1.0,2.77,.18),.030),2.); d=U(d,vec2(smin(bar(q,vec3(1.0,2.77,.18),vec3(.985,2.94,.42),.029),bar(q,vec3(.985,2.94,.42),vec3(.84,2.97,1.0),.029),.05),2.));
 d=U(d,vec2(bar(q,vec3(.90,2.957,.72),vec3(.835,2.971,1.02),.046),1.)); d=U(d,vec2(cylz(p-vec3(1.0,2.76,0),.055,.05,.01),4.));
 d=U(d,vec2(sdBox(q-vec3(.985,2.93,.58),vec3(.055,.04,.045),.02),4.)); d=U(d,vec2(min(bar(q,vec3(1.03,2.90,.58),vec3(1.10,2.84,.68),.017),bar(q,vec3(1.10,2.84,.68),vec3(1.0,2.86,.98),.016)),2.));
 vec3 b=p-vec3(1.0,2.98,.36); d=U(d,vec2(max(length(b)-.115,-b.y),2.)); d=U(d,vec2(sdCyl(b+vec3(0,.02,0),.10,.03,.01),4.)); return d; }
vec2 drive(vec3 p){ vec3 c=p-BB; vec2 d; float r=length(c.xy); vec2 h=pol(c.xy,40.,0.); float ring=max(max(r-.292-.016*smoothstep(.012,-.008,abs(h.y)-.010),.228-r),abs(c.z-.135)-.012); vec2 a5=pol(c.xy,5.,.3); ring=min(ring,max(max(abs(a5.y)-.034+.05*a5.x,abs(a5.x-.13)-.12),abs(c.z-.135)-.012)); d=vec2(ring*.8,2.);
 vec3 g=p-RH; vec2 t=pol(g.xy,18.,0.); d=U(d,vec2(max(length(g.xy)-.115-.016*smoothstep(.012,-.006,abs(t.y)-.010),abs(g.z-.135)-.012)*.8,2.));
 vec2 u=normalize(BB.xy-RH.xy),n=vec2(-u.y,u.x); vec3 z=vec3(0,0,.135); d=U(d,vec2(min(bar(p,RH+vec3(n*.128,0)+z,BB+vec3(n*.298,0)+z,.017),bar(p,RH-vec3(n*.128,0)+z,BB-vec3(n*.298,0)+z,.017)),3.));
 d=U(d,vec2(max(abs(length(c.xy)-.298)-.015,max(abs(c.z-.135)-.016,-dot(c.xy,u))),3.)); d=U(d,vec2(max(abs(length(g.xy)-.128)-.015,max(abs(g.z-.135)-.016,dot(g.xy,u))),3.));
 vec2 k=vec2(cos(CRANK),sin(CRANK))*.50; d=U(d,vec2(cap2(p,BB+vec3(0,0,.21),BB+vec3(k,.235),.045,.032),2.)); d=U(d,vec2(cap2(p,BB+vec3(0,0,-.21),BB+vec3(-k,-.235),.045,.032),2.)); d=U(d,vec2(cylz(c,.05,.23,.01),2.));
 d=U(d,vec2(sdBox(p-BB-vec3(k,.38),vec3(.135,.035,.115),.02),1.)); d=U(d,vec2(sdBox(p-BB-vec3(-k,-.38),vec3(.135,.035,.115),.02),1.)); return d; }
vec2 brakes(vec3 p){ vec3 q=vec3(p.xy,abs(p.z)); vec2 d=vec2(sdBox(q-vec3(1.065,1.90,.075),vec3(.045,.11,.016),.012),2.); vec3 a=q-vec3(1.075,1.795,.05); a.xy*=rot(.42); d=U(d,vec2(sdBox(a,vec3(.085,.022,.02),.01),1.));
 d=U(d,vec2(sdBox(q-vec3(-1.03,1.72,.085),vec3(.10,.035,.016),.012),2.)); a=q-vec3(-1.075,1.735,.05); a.xy*=rot(.98); d=U(d,vec2(sdBox(a,vec3(.085,.022,.02),.01),1.)); return d; }
vec2 lamps(vec3 p){ vec3 a=p-vec3(-.90,2.52,0); vec2 d=vec2(cylz(a.zyx,.075,.03,.015),5.); d=U(d,vec2(sdBox(p-vec3(-.83,2.52,0),vec3(.06,.03,.03),.01),4.)); a=p-vec3(1.12,2.62,0); d=U(d,vec2(cylz(a.zyx,.075,.07,.02),4.)); d=U(d,vec2(cylz((p-vec3(1.185,2.62,0)).zyx,.062,.012,.008),6.)); d=U(d,vec2(bar(p,vec3(.90,2.60,0),vec3(1.08,2.62,0),.022),4.)); return d; }
float far(vec3 p,vec3 c,vec3 b){ return sdBox(p-c,b,0.)+.004; }
vec2 bike(vec3 p){ vec2 d=vec2(far(p,vec3(-.02,1.5,0),vec3(2.52,1.62,1.1)),1.); if(d.x>.3)return d; d=vec2(9.,1.); bool r=p.x<0.; d=wheel(p-(r?RH:FH)); float o=max(length((p-(r?FH:RH)).xy)-1.02,abs(p.z)-.16)+.004; if(o<d.x)d=U(d,wheel(p-(r?FH:RH)));
 if(far(p,vec3(-.1,1.8,0),vec3(1.65,1.14,.3))<d.x)d=U(d,frame(p)); if(far(p,vec3(.94,2.92,0),vec3(.22,.2,1.1))<d.x)d=U(d,bars(p)); if(far(p,vec3(-.72,.8,0),vec3(1.06,.68,.54))<d.x)d=U(d,drive(p)); if(far(p,vec3(0,1.8,0),vec3(1.2,.22,.12))<d.x)d=U(d,brakes(p)); if(far(p,vec3(.12,2.56,0),vec3(1.12,.14,.1))<d.x)d=U(d,lamps(p)); return d; }
`;
const side = { ...base, w: 1600, h: 1000, ...front(24, 1.66, [-0.02, 1.56]), post: press({ w: 1600, cell: 8, reach: 4 }), spp: 96, bounces: 4, glsl: `#define CRANK -.35
${LIB}${BIKE}
vec2 map(vec3 p){ p.xz*=rot(-.10); return bike(p); }
${light()}${MAT}` };
const top = { ...base, w: 600, h: 1440, ...front(24, 2.62, [0, -0.02]), post: press({ w: 600, cell: 8, reach: 4 }), spp: 96, bounces: 4, glsl: `#define CRANK 0.
${LIB}${BIKE}
vec2 map(vec3 p){ return bike(vec3(p.y,p.z+2.,p.x)); }
${light()}${MAT}` };

// ---------- 안전모: 검은 방에 떠 있는 흰 안전모와 잠근 빨간 턱 끈 ----------
const helmet = { ...base, cut: false, w: 1600, h: 1200, cam: [3.9, 1.35, 7.4], at: [0, -0.14, 0], fov: 16.4, film: 0.5, spp: 300, post: press({ w: 1600, lo: 0.08, hi: 0.95, cell: 12, rlo: 0.05, rhi: 0.5 }), glsl: `${LIB}
float ell(vec3 p,vec3 r){ float a=length(p/r),b=length(p/(r*r)); return a*(a-1.)/max(b,1e-4); }
float strap(vec3 p,vec3 a,vec3 b,vec3 up){ vec3 x=normalize(b-a),z=normalize(cross(x,up)),y=cross(z,x); vec3 q=p-(a+b)*.5; q=vec3(dot(q,x),dot(q,y),dot(q,z)); return sdBox(q,vec3(length(b-a)*.5+.02,.048,.011),.008); }
vec2 map(vec3 p){ vec3 q=vec3(p.xy,abs(p.z)); float cutb=-(q.y+.10-.16*smoothstep(-.1,.95,q.x)+.16*smoothstep(-.2,-.9,q.x)); float o=ell(q,vec3(.98,.82,.76)); float sh=smax(o,cutb,.05);
 float in1=ell(q,vec3(.87,.71,.65)); float body=smax(sh,-in1,.04);
 for(int j=0;j<3;j++)for(int i=0;i<4;i++){ float a=(-54.+36.*float(i))*D,b=float(j)*33.*D; if(j==2)a*=.72; vec3 dir=normalize(vec3(sin(a),cos(a)*cos(b),cos(a)*sin(b)+.0001)); float h=dot(q,dir),v=length(q-dir*h)-.082; body=smax(body,-max(v,-h),.035); }
 body+=.012*smoothstep(.016,.006,abs(-cutb-.085)); vec2 d=vec2(body*.8,6.); d=U(d,vec2(max(max(in1,-(in1+.03)),cutb-.02)*.8,1.));
 vec3 J=vec3(.02,-.62,.56),B=vec3(.20,-1.06,.0); float s=strap(q,vec3(.46,-.02,.60),J,vec3(1.,.3,.2)); s=min(s,strap(q,vec3(-.52,-.10,.58),J,vec3(1.,-.3,.1))); s=min(s,strap(q,J,vec3(B.xy,.06),vec3(1.,.3,0.))); d=U(d,vec2(s,5.));
 d=U(d,vec2(sdBox(q-J,vec3(.075,.055,.03),.02),2.)); d=U(d,vec2(sdBox(p-B,vec3(.075,.03,.15),.02),6.)); return d; }
vec3 back(vec3 rd){ return vec3(0.); }
${light({ dir: [-0.62, 1.0, 0.62], k: 0.60, fill: 0.34, box: [-0.6, 0.8, 0.4], power: 1.5 })}${MAT}` };

export default { 'wheels-wheel': wheel, 'wheels-spokes': spokes24, 'wheels-chain': chain, 'wheels-bell': bell, 'wheels-bike': side, 'wheels-top': top, 'wheels-helmet': helmet };
