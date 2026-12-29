// '수업 나눔 날' 벌의 그림: 짙은 청록 책상 매트 위의 공책, 연필, 자, 붙임쪽지, 커피 잔. 형광빛 연두는 붙임쪽지에만 쓴다.
// 오려 낸 그림에도 그림자를 남긴다: 눈에서 나간 빛이 바닥에 닿으면 해를 가리는 물체가 있을 때만 어두운 바닥으로 치고, 아니면 그대로 지나간다(투명).
// 그래서 장의 글자와 색 바탕 위에 물건을 올리면 그림자가 글자 위로 떨어진다.
const f = (v) => { const t = (+v).toFixed(4); return t.replace(/0+$/, '').replace(/\.$/, '.0'); };
/** 그리는 쪽의 줄 번호로 map 을 나눈다: 빛이 걸어가는 줄(march)에서만 그림자를 보고, 나머지(법선)는 물체까지의 거리만 셈한다. 셰이더가 짧아져 빨리 준비된다. */
const lines = (cut) => `\n#define map(q) (__LINE__==1003?${cut ? 'mapFull' : 'mapSeen'}(q):mapLite(q))\n#line 1000`;
const v3 = (p) => `vec3(${p.map(f).join(',')})`;

/** shine 코팅한 표면에 비치는 창의 밝기, glass 유리가 있는 장면(유리는 빛을 반쯤 통과시킨다), gate 창틀처럼 해를 가리는 무늬(q 는 바닥에서 해 쪽으로 6 만큼 올라간 자리), sun 해의 방향, col 해의 빛, blur 해의 크기(그림자 번짐), shade 오려 낸 그림의 그림자 짙기, ground 오려 낸 그림에서 물체에 되비치는 바닥색 */
const lib = ({ sun = [-0.62, 0.74, -0.42], col = [2.5, 2.3, 2.0], blur = 0.075, shade = 0.62, tint = 'srgb(4.,22.,24.)', ground = 'srgb(24.,74.,74.)', gate = '1.', glass = false, shine = 3.6 } = {}) => `
vec2 objs(vec3 p);
vec4 floorAt(vec3 p);                 // 바닥의 색(xyz)과 거칠기(w)
bool first=true,clear=true,bare=false; int ghost=0;      // clear: 지금까지 유리와 금속만 만났다. bare: 유리를 빼고 셈한다
#define CREAM srgb(243.,234.,214.)
#define LIME srgb(206.,240.,52.)
#define TEAL srgb(20.,70.,71.)
vec2 U(vec2 a,vec2 b){ return a.x<b.x?a:b; }
float occ(vec3 ro,vec3 rd,float far){ float t=.012; for(int i=0;i<80;i++){ float h=objs(ro+rd*t).x; if(h<.0009)return 1.; t+=h*.95; if(t>far)break; } return 0.; }
vec3 sunRay(){ vec3 L=normalize(${v3(sun)}),T=normalize(cross(L,vec3(0,1,0))),B=cross(T,L); float a=rnd()*6.2831853,q=sqrt(rnd())*${f(blur)}; return normalize(L+T*cos(a)*q+B*sin(a)*q); }
vec3 direct(vec3 p,vec3 n){ vec3 l=sunRay(); float nl=dot(n,l); if(nl<=0.)return vec3(0); vec2 q=p.xz+l.xz*(6.-p.y)/l.y; vec3 o=p+n*.014; float k=1.-occ(o,l,10.);${glass ? ' if(k<.5){ bare=true; k=.62*(1.-occ(o,l,10.)); bare=false; }' : ''} return ${v3(col)}*nl*(${gate})*k; }
vec2 mapLite(vec3 p){ return U(objs(p),vec2(p.y,0.)); }
// 눈에서 나간 빛이 걸어가는 길. 바닥에 거의 닿으면 그림자인지 한 번만 본다
vec2 mapFull(vec3 p){ if(distance(p,camP)<.4){ first=clear=true; ghost=0; } if(first&&ghost==2&&p.y<.004)return vec2(60.,9.);
 vec2 d=objs(p); if(first){ if(ghost==0&&p.y<.006){ vec3 l=sunRay(); float far=10.,k=1.; if(rnd()>.72){ float a=rnd()*6.2831853,z=sqrt(rnd()); l=vec3(cos(a)*z,sqrt(1.-z*z)+.05,sin(a)*z); far=1.6; k=.8; } ghost=rnd()<k*${f(shade)}&&occ(vec3(p.x,.004,p.z),l,far)>.5?1:2; } if(ghost==2)return d; }
 return U(d,vec2(p.y,0.)); }
vec2 mapSeen(vec3 p){ if(distance(p,camP)<.4)first=clear=true; return mapLite(p); }
M skin(float id,vec3 p,vec3 n);
M mat(float id,vec3 p,vec3 n){ M m; bool eye=first,shadow=cut&&first&&id<.5; first=false; if(shadow){ m=mk(vec3(0),1.); m.emit=${tint}; return m; }
 if(id<.5){ vec4 g=cut?vec4(${ground},.9):floorAt(p); m=mk(g.rgb,g.w); } else m=skin(id,p,n); if(m.trans<.5&&m.metal<.5){ clear=false; m.emit+=m.c*direct(p,n); if(eye&&m.coat>.5){ vec3 v=normalize(p-camP),w=reflect(v,n); float c=clamp(-dot(v,n),0.,1.); m.emit+=vec3(1.,.96,.9)*${f(shine)}*(.04+.96*pow(1.-c,5.))*soft(w,${v3(sun)},.36,.05+.3*m.rough); } } return m; }
// ---------- 물건 ----------
float rect2(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float hexa(vec2 p,float r){ p=abs(p); return max(p.x*.866025+p.y*.5,p.y)-r; }
// 연필: 심 끝이 원점, 몸은 +x 로 L 만큼. 가운데 줄이 y=0
float cone(vec3 q){ return (length(q.yz)-q.x*.2-.012)*.98; }
float pencil(vec3 q,float L,float r){ return max(max(hexa(q.zy,r-.014)-.014,cone(q)),q.x-L); }
M pencilSkin(vec3 q,float L,float r,vec3 body,vec3 dip){ M m=mk(body,.42); m.coat=1.; float c=cone(q),h=hexa(q.zy,r);
 if(c>h-.0022){ m=mk(srgb(232.,196.,148.)*(.86+.2*vn(vec2(q.x*9.,atan(q.y,q.z)*7.))),.8); if(q.x<.16+.02*vn(vec2(atan(q.y,q.z)*3.,1.)))m=mk(srgb(44.,46.,50.),.45); }
 else if(q.x>L-.34){ m.c=dip; if(q.x<L-.30)m.c=CREAM; } if(q.x>L-.004){ m=mk(dip,.6); } return m; }
// 자: 가운데가 원점, 길이의 반 b.x, 너비의 반 b.y. 눈금이 있는 앞쪽(+z)이 얇다
float ruler(vec3 q,vec2 b,float h){ float top=h*mix(1.,.34,smoothstep(b.y-.34,b.y,q.z)); float d=max(rect2(q.xz,b,.05),abs(q.y-top*.5)-top*.5); return max(d*.92,.07-length(q.xz-vec2(b.x-.3,-b.y*.35))); }
vec3 wood(vec3 c,vec2 q){ float w=fbm(vec2(q.x*.22,q.y*.8)+3.),y=q.y+w*.55; float g=vn(vec2(q.x*1.6,y*62.)),h=vn(vec2(q.x*.7+9.,y*17.)),k=pow(.5+.5*sin((y*2.3+w*2.)*6.2831853),3.); return c*(.74+.20*g+.22*h-.12*k)*mix(vec3(1.),vec3(.96,.93,.88),h); }
// 책상: 청록 매트와 나무. mat(q): 0 보다 작으면 매트
vec3 leather(vec2 q){ return TEAL*(.93+.10*vn(q*70.)+.07*vn(q*31.)+.05*fbm(q*1.3)); }
// 펼친 공책: 가운데가 원점, 한쪽 너비 W, 깊이의 반 D
float pageTop(float a,float W){ float u=a/W; return .035+.17*(1.-exp(-u*13.))*(1.-.42*u); }
vec2 opened(vec3 p,float W,float D){ float a=abs(p.x),b=sdBox(p-vec3(0,.1,0),vec3(W+.06,.16,D+.06),0.); if(b>.3)return vec2(b,2.); float top=pageTop(a,W); float g=max((p.y-top)*.72,rect2(p.xz,vec2(W,D),.06)); g=max(g,.022-p.y); float c=max(rect2(p.xz,vec2(W+.05,D+.05),.09),abs(p.y-.012)-.012); return U(vec2(g,2.),vec2(c,3.)); }
// 붙임쪽지 한 장: 윗변(-z)이 붙어 있고 아래가 들린다. s 는 반 너비, lift 들린 높이
float sheet1(vec3 q,float s,float lift,float corner){ float u=clamp((q.z+s)/(2.*s),0.,1.),v=clamp((q.x*.75+q.z)/(1.75*s),0.,1.2); float y=.01+lift*pow(u,2.4)+corner*pow(v,5.); float b=rect2(q.xz,vec2(s),.01); return max((abs(q.y-y)-.004)*.55,b*.9); }
float lift1(vec3 q,float s){ return clamp((q.z+s)/(2.*s),0.,1.); }
// 붙임쪽지 묶음: 두께 h, 맨 위 한 장의 모서리가 들린다
vec2 pad(vec3 q,float s,float h){ float b=sdBox(q-vec3(0,h*.5,0),vec3(s,h*.5,s),.012); if(b>.4)return vec2(b,5.); vec3 e=q-vec3(0,h,0); return U(vec2(b,5.),vec2(sheet1(e,s-.004,.05,.17),4.)); }
// 클립: 철사 하나를 세 번 구부린 것(납작하게 놓임)
float seg2(vec2 p,vec2 a,vec2 b){ vec2 u=p-a,v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.)); }
float arc2(vec2 p,vec2 c,float r,float s){ p-=c; return p.x*s>0.?abs(length(p)-r):min(length(p-vec2(0,r)),length(p+vec2(0,r))); }
float clip(vec3 q,float k){ q/=k; float b=sdBox(q,vec3(.56,.06,.2),0.); if(b>.15)return b*k; vec2 p=q.xz; float d=seg2(p,vec2(.2,-.17),vec2(-.34,-.17)); d=min(d,arc2(p,vec2(-.34,-.01),.16,-1.)); d=min(d,seg2(p,vec2(-.34,.15),vec2(.34,.15))); d=min(d,arc2(p,vec2(.34,.025),.125,1.)); d=min(d,seg2(p,vec2(.34,-.1),vec2(-.18,-.1))); d=min(d,arc2(p,vec2(-.18,-.01),.09,-1.)); d=min(d,seg2(p,vec2(-.18,.08),vec2(.16,.08))); return (length(vec2(d,q.y-.022))-.021)*k; }
// 커피 잔과 받침. 바닥 가운데가 원점. a 는 손잡이의 방향
vec2 mug(vec3 q,float a,float full){ float b=sdCyl(q-vec3(0,.6,0),1.5,.72,0.); if(b>.35)return vec2(b,6.); float rho=length(q.xz);
 float sy=.05+.12*smoothstep(.62,1.3,rho); float s=max(abs(q.y-sy-.03)-.035,rho-1.36)*.9; s=smax(s,-1e3,.01); vec3 e=q-vec3(0,.1,0); float r=.66+.17*smoothstep(0.,.75,e.y)-.14*smoothstep(.16,0.,e.y);
 float o=smax(rho-r,abs(e.y-.5)-.5,.05); float i=smax(rho-r+.065,.07-e.y,.12); float c=smax(o,-i,.035)*.86; q.xz*=rot(a); vec3 h=e; h.xz*=rot(a); h-=vec3(.86,.52,0); float t=length(vec2(length(h.xy*vec2(1.,.9))-.25,h.z*.7))-.062; t=smax(t,-(h.x+.1),.04); c=smin(c,t*.8,.06);
 vec2 d=U(vec2(s,6.),vec2(c,6.)); if(full>.01)d=U(d,vec2(max(abs(e.y-full)-.01,rho-r+.05),7.)); return d; }
M mugSkin(vec3 c){ M m=mk(c,.2); m.coat=1.; return m; }
M coffee(vec3 q){ float rho=length(q.xz); M m=mk(mix(srgb(38.,22.,13.),srgb(142.,92.,52.),smoothstep(.68,.79,rho+.03*vn(q.xz*9.))),.06); m.c*=.9+.3*vn(q.xz*5.); m.coat=1.; return m; }
// 연필로 그은 자국: d 는 선까지의 거리, w 는 굵기
float stroke(float d,float w,vec2 q){ return smoothstep(w,w*.35,d)*(.72+.28*vn(q*42.)); }
// 하늘 대신 쓰는 큰 창 하나와 약한 보조광
vec3 room(vec3 rd,vec3 dir,float key,float base){ vec3 c=mix(srgb(150.,140.,120.),srgb(206.,220.,226.),clamp(rd.y*.6+.5,0.,1.))*base; if(clear)c+=vec3(1.,.96,.90)*key*soft(rd,dir,.42,.12); return c; }
`;

// ---------- 표지: 책상 위 물건들(투명 바탕, 그림자 포함) ----------
const SKETCH = `
// 공책에 그린 비커: 왼쪽 쪽, 물 전체에 고루 찍은 알갱이
float sketch(vec2 q){ float k=0.; vec2 b=vec2(.62,.78); float w=.018; vec2 e=q+vec2(.012*sin(q.y*7.),.010*sin(q.x*9.+1.));
 k=max(k,stroke(seg2(e,vec2(-b.x,-b.y),vec2(-b.x,b.y-.12)),w,q)); k=max(k,stroke(seg2(e,vec2(b.x,-b.y),vec2(b.x,b.y-.12)),w,q)); k=max(k,stroke(seg2(e,vec2(-b.x+.1,b.y),vec2(b.x-.1,b.y)),w,q));
 k=max(k,stroke(abs(length(e-vec2(-b.x+.11,b.y-.11))-.11)+(e.x>-b.x+.11||e.y<b.y-.11?1.:0.),w,q)); k=max(k,stroke(abs(length(e-vec2(b.x-.11,b.y-.11))-.11)+(e.x<b.x-.11||e.y<b.y-.11?1.:0.),w,q));
 k=max(k,stroke(seg2(e,vec2(-b.x-.09,-b.y-.02),vec2(-b.x,-b.y+.05)),w,q)); k=max(k,stroke(seg2(e+vec2(0,.012*sin(q.x*16.)),vec2(-b.x,-.36),vec2(b.x,-.36)),w*.8,q));
 vec2 g=q/.165,c=floor(g),o=(vec2(h21(c+1.3),h21(c+8.7))-.5)*.5,m=(c+.5+o)*.165; if(m.y>-.29&&m.y<b.y-.07&&abs(m.x)<b.x-.08)k=max(k,stroke(length(q-m)-.013,.015,q));
 return k; }
`;
const DESK = (light = {}) => `${lib(light)}${SKETCH}
vec3 nb(vec3 p){ p-=vec3(.95,0,-.62); p.xz*=rot(.17); return p; }
vec3 pc(vec3 p){ p-=vec3(-1.75,.1,2.12); p.xz*=rot(.42); p.xy*=rot(-.115); return p; }
vec3 sp(vec3 p){ p-=vec3(3.18,0,1.62); p.xz*=rot(-.20); return p; }
vec3 cu(vec3 p){ return p-vec3(4.25,0,-1.05); }
vec2 objs(vec3 p){ if(p.y>1.6)return vec2(p.y-1.4,9.);
 vec2 d=opened(nb(p),2.05,1.55); d=U(d,vec2(pencil(pc(p),3.5,.1),1.)); d=U(d,pad(sp(p),.72,.26)); d=U(d,mug(cu(p),.75,.78));
 vec3 q=p-vec3(1.55,0,1.92); q.xz*=rot(.55); d=U(d,vec2(clip(q,.86),8.)); q=p-vec3(2.02,0,2.42); q.xz*=rot(-.35); d=U(d,vec2(clip(q,.86),8.));
 return d; }
vec4 floorAt(vec3 p){ return vec4(TEAL,.8); }
M skin(float id,vec3 p,vec3 n){
 if(id<1.5) return pencilSkin(pc(p),3.5,.1,srgb(222.,158.,82.),srgb(18.,74.,76.));
 if(id<2.5){ vec3 q=nb(p); M m=mk(CREAM,.95); if(n.y<.55)m.c*=.78+.22*step(.42,fract(p.y*95.)); else { float s=q.x<0.?sketch((q.xz-vec2(-1.02,.02))/1.28):0.; vec2 g=q.xz/.19; float l=q.x>0.?smoothstep(.09,.03,abs(fract(g.y)-.5))*step(abs(q.x-1.05),.86)*step(abs(q.z+.05),1.3):0.; m.c=mix(m.c,srgb(140.,180.,178.),l*.8); m.c=mix(m.c,srgb(44.,50.,56.),s*.95); m.c*=mix(.72,1.,smoothstep(0.,.3,abs(q.x))); } return m; }
 if(id<3.5) return mk(srgb(196.,120.,72.)*(.9+.1*vn(p.xz*60.)),.8);
 if(id<4.5) return mk(srgb(172.,224.,44.),.95); if(id<5.5) return mk(srgb(172.,224.,44.)*(.72+.28*step(.35,fract(p.y*70.))),.95);
 if(id<6.5) return mugSkin(srgb(240.,232.,214.)); if(id<7.5) return coffee(cu(p));
 M m=mk(srgb(214.,216.,214.),.22); m.metal=1.; return m; }
vec3 sky(vec3 rd){ return room(rd,vec3(-.62,.74,-.42),3.6,.62); }${lines(true)}`;

// ---------- 매트와 나무 책상: 물건 없이 비어 있는 바탕 ----------
const BASE = `${lib({ blur: 0.05, col: [2.1, 1.9, 1.65], gate: '.42+.58*smoothstep(-3.4,3.2,q.x-.5*q.y+1.2*sin(q.y*.5))' })}
vec3 mt(vec3 p){ p-=vec3(-1.2,0,2.5); p.xz*=rot(.07); return p; }
vec2 objs(vec3 p){ vec3 q=mt(p); return vec2(max(rect2(q.xz,vec2(8.4,4.62),.22),abs(q.y-.03)-.035)-.012,1.); }
vec4 floorAt(vec3 p){ return vec4(wood(srgb(148.,104.,70.),p.xz+vec2(2.,.3)),.62); }
M skin(float id,vec3 p,vec3 n){ vec3 q=mt(p); float e=rect2(q.xz,vec2(8.4,4.62),.22),st=smoothstep(.016,.006,abs(e+.13))*step(.32,fract((abs(q.z)>4.3?q.x:q.z)*7.)); M m=mk(leather(q.xz),.7); m.c=mix(m.c*mix(1.,.8,smoothstep(.03,.0,abs(e+.13))),srgb(150.,186.,176.),st*.7); return m; }
vec3 sky(vec3 rd){ return room(rd,vec3(-.62,.74,-.42),3.2,.5); }${lines(false)}`;

// ---------- 책상 위 물건 셋(투명 바탕): 바로 위에서 본 자, 연필, 커피 잔. 쪽마다 하나씩 잘라 쓴다 ----------
// 장의 너비를 100 으로 보면 세계의 1 은 10 이다. 자의 첫 눈금은 그림 왼쪽 끝에서 5 자리에 있고, 작은 눈금 하나는 .9, 큰 눈금 하나는 4.5
const TOOLS = `${lib({ sun: [-0.5, 0.78, -0.42], shade: 0.5, tint: 'srgb(20.,34.,34.)', ground: 'srgb(238.,230.,212.)' })}
vec3 ru(vec3 p){ return p-vec3(5.27,0,-2.75); }
vec3 pc(vec3 p){ return p-vec3(-4.6,.17,-1.35); }
vec3 cu(vec3 p){ return (p-vec3(-2.7,0,1.35))/1.45; }
vec2 objs(vec3 p){ if(p.y>2.)return vec2(p.y-1.8,9.); if(p.z<-1.75)return vec2(min(ruler(ru(p),vec2(10.,.6),.13),.9),1.); vec2 d=vec2(pencil(pc(p),8.3,.17),2.); d=U(d,vec2(max(-1.7-p.z,.6),9.)*step(-.9,p.z)+vec2(9.)*step(p.z,-.9)); if(p.z<-.7)return U(d,vec2(max(-.55-p.z,.05),9.)); vec2 e=mug(cu(p),2.5,.74); return U(d,vec2(e.x*1.45,e.y)); }
vec4 floorAt(vec3 p){ return vec4(CREAM,.9); }
M skin(float id,vec3 p,vec3 n){ if(id>1.5&&id<2.5)return pencilSkin(pc(p)/1.7,8.3/1.7,.1,srgb(18.,74.,76.),srgb(236.,226.,204.));
 if(id>6.5)return coffee(cu(p)); if(id>5.5)return mugSkin(srgb(240.,232.,214.));
 vec3 q=ru(p); M m=mk(wood(srgb(196.,146.,98.),q.xz*vec2(.8,.7)+5.),.45); m.coat=1.; float x=(p.x+4.5)/.09,k=floor(x+.5),e=abs(x-k)*.09; float big=mod(k,5.)<.5?1.:0.,ten=mod(k,10.)<.5?1.:0.; float L=.13+.12*big+.10*ten;
 if(n.y>.4&&k>-.5&&q.z>.6-L)m.c=mix(m.c,srgb(40.,34.,30.),smoothstep(.0105+.004*big,.0065+.004*big,e)); return m; }
vec3 sky(vec3 rd){ return room(rd,vec3(-.5,.8,-.42),2.4,.72); }${lines(true)}`;

// ---------- 붙임쪽지 셋: 바로 위에서 본 모습. 큰 연두 하나와 크림 둘 ----------
const NOTES = `${lib({ sun: [-0.60, 0.62, -0.50], blur: 0.09, gate: '.5+.5*smoothstep(-5.,2.,q.x+q.y*.35)' })}
vec3 a1(vec3 p){ return p-vec3(-2.05,0,-.03); }
vec3 b2(vec3 p){ p-=vec3(2.42,0,-1.33); p.xz*=rot(-.05); return p; }
vec3 b3(vec3 p){ p-=vec3(3.12,0,1.42); p.xz*=rot(.07); return p; }
vec2 objs(vec3 p){ if(p.y>1.)return vec2(p.y-.8,9.); vec2 d=vec2(sheet1(a1(p),2.55,.34,.34),1.); d=U(d,vec2(sheet1(b2(p),1.28,.20,.14),2.)); d=U(d,vec2(sheet1(b3(p),1.28,.24,.10),3.)); return d; }
vec4 floorAt(vec3 p){ return vec4(leather(p.xz),.75); }
M skin(float id,vec3 p,vec3 n){ float g=vn(p.xz*90.)*.05+vn(p.xz*23.)*.03; return mk((id<1.5?LIME:id<2.5?CREAM:srgb(186.,214.,204.))*(.94+g),.95); }
vec3 sky(vec3 rd){ return room(rd,vec3(-.6,.62,-.5),3.,.62); }${lines(false)}`;

// ---------- 펼친 공책(바로 위에서 본 모습): 줄 간격은 .44. 오른쪽에 연두 띠지 셋 ----------
const RECORD = `${lib({ sun: [-0.55, 0.72, -0.42], blur: 0.08, gate: '.62+.38*smoothstep(-5.,3.,q.x+q.y*.3)' })}
vec2 objs(vec3 p){ if(p.y>.8)return vec2(p.y-.6,9.); vec2 d=opened(p,4.42,2.56); for(int i=0;i<3;i++){ vec3 q=p-vec3(4.62,.09,-1.55+.62*float(i)); q.y-=.05*q.x; d=U(d,vec2(max(rect2(q.xz,vec2(.34,.2),.01),abs(q.y)-.006)*.9,1.)); } return d; }
vec4 floorAt(vec3 p){ return vec4(leather(p.xz),.75); }
M skin(float id,vec3 p,vec3 n){ if(id<1.5)return mk(LIME*vec3(.7,.84,.8),.95); if(id>2.5)return mk(srgb(196.,120.,72.),.8); M m=mk(CREAM*(.97+.03*vn(p.xz*60.)),.95); if(n.y<.5){ m.c*=.78+.22*step(.42,fract(p.y*95.)); return m; }
 float a=abs(p.x),l=smoothstep(.012,.005,abs(mod(p.z+2.56-.02,.44)-.22))*step(.36,a)*step(a,4.12)*step(-1.62,p.z)*step(p.z,2.3); m.c=mix(m.c,srgb(120.,170.,168.),l*.55); return m; }
vec3 sky(vec3 rd){ return room(rd,vec3(-.55,.72,-.42),2.6,.7); }${lines(false)}`;

// ---------- 수업에서 본 장면: 각설탕이 가라앉은 비커 ----------
const GLASSY = `
M glass(vec3 ab){ M m=mk(vec3(1),.02); m.trans=1.; m.ior=1.36; m.absorb=ab; return m; }
float cube(vec3 q,float s,float worn){ return sdBox(q,vec3(s),.02+.05*worn)-(.004+.012*worn)*vn(q.xz*26.+q.y*17.)-(.003+.007*worn)*vn(q.xy*31.); }
// 비커: 바닥 가운데가 원점. 물이 찬 곳까지는 속이 찬 한 덩어리로 본다
float beaker(vec3 q,float r,float h,float w){ float rho=length(q.xz); float lip=.07*smoothstep(h-.22,h,q.y); float o=smax(rho-r-lip,abs(q.y-h*.5)-h*.5,.06); float i=smax(rho-r-lip+.07,w-q.y,.03); return smax(o,-i,.03)*.9; }
M sugar(vec3 p){ return mk(srgb(250.,246.,238.)*(.86+.14*vn(p.xz*48.+p.y*37.)),.9); }
`;
const SUGAR = `${lib({ sun: [-0.62, 0.66, -0.36], blur: 0.06, gate: '.45+.55*smoothstep(-3.2,1.4,q.x+q.y*.4)', glass: true })}${GLASSY}
float in3(vec3 p){ vec3 q=p-vec3(-.30,.24,.18); q.xz*=rot(.5); float d=cube(q,.2,1.); q=p-vec3(.26,.24,-.12); q.xz*=rot(-.3); d=min(d,cube(q,.2,1.)); q=p-vec3(.12,.17,.46); q.xz*=rot(1.); return min(d,cube(q,.14,1.)); }
float out3(vec3 p){ vec3 q=p-vec3(1.62,.21,.62); q.xz*=rot(.35); float d=cube(q,.2,.1); q=p-vec3(1.98,.21,.16); q.xz*=rot(-.25); d=min(d,cube(q,.2,.1)); q=p-vec3(1.80,.62,.40); q.xz*=rot(.9); d=min(d,cube(q,.2,.1)); q=p-vec3(1.36,.21,1.22); q.xz*=rot(-.6); return min(d,cube(q,.2,.1)); }
float rod(vec3 p){ return sdCaps(p,vec3(-.46,.2,-.34),vec3(1.0,2.72,.5),.055); }
vec2 objs(vec3 p){ if(p.y>3.3)return vec2(p.y-3.1,9.); float k=min(in3(p),rod(p)); if(bare)return vec2(min(k,out3(p)),2.); float g=beaker(p,.95,2.25,1.38); vec2 d=vec2(g<0.?max(g,-k):min(g,k),k<abs(g)+.0008&&k<.004?(in3(p)<rod(p)?2.:3.):1.); return U(d,vec2(out3(p),2.)); }
vec4 floorAt(vec3 p){ return vec4(leather(p.xz),.7); }
M skin(float id,vec3 p,vec3 n){ if(id<1.5){ float a=atan(p.x,p.z); if(length(p.xz)>.94&&p.y>.3&&p.y<1.75&&abs(a-.42)<.13-.05*step(.5,mod(floor(p.y/.145),2.))&&abs(fract(p.y/.145)-.5)<.07)return mk(srgb(236.,240.,236.),.6); return glass(vec3(.05,.015,.02)); }
 if(id<2.5)return sugar(p); M m=mk(srgb(214.,170.,118.)*(.85+.2*vn(p.xy*vec2(40.,7.))),.6); return m; }
vec3 sky(vec3 rd){ return room(rd,vec3(-.62,.66,-.36),4.2,.6); }${lines(false)}`;

// ---------- 수업에서 본 장면: 나란한 저울. 왼쪽은 설탕을 녹인 물, 오른쪽은 물과 각설탕 ----------
const BALANCE = `${lib({ sun: [-0.55, 0.62, 0.56], blur: 0.07, col: [2.2, 2.05, 1.8], glass: true })}${GLASSY}
float brass(vec3 p){ float d=sdCyl(p-vec3(0,1.75,0),.065,1.6,.02); d=min(d,sdCyl(p-vec3(0,3.38,0),.12,.07,.03)); vec3 q=p-vec3(0,3.12,0); d=min(d,sdBox(q,vec3(1.5,.085-.045*clamp(abs(q.x)/1.5,0.,1.),.05),.02)*.9); d=min(d,max(seg2(p.xy,vec2(0,3.1),vec2(0,2.1))-.05*clamp((p.y-2.05)/1.,0.,1.)-.006,abs(p.z-.1)-.012)*.9);
 vec3 e=vec3(abs(p.x)-1.42,p.yz); d=min(d,length(e-vec3(0,3.10,0))-.07); float rho=length(e.xz); d=min(d,max(max(rho-.70,abs(e.y-.86-.10*smoothstep(.48,.70,rho))-.022),-1.)*.9);
 for(int i=0;i<3;i++){ float a=2.0944*float(i)+.5; d=min(d,sdCaps(e,vec3(0,3.06,0),vec3(cos(a)*.67,.95,sin(a)*.67),.012)); } return d; }
float cups(vec3 p){ return beaker(p-vec3(p.x<0.?-1.42:1.28,.885,-.05),.38,.95,.60); }
float cubes(vec3 p){ vec3 q=p-vec3(1.84,1.01,.20); q.xz*=rot(.4); float d=cube(q,.125,.2); q=p-vec3(1.86,1.01,-.14); q.xz*=rot(-.2); return min(d,cube(q,.125,.2)); }
vec2 objs(vec3 p){ vec2 d=vec2(p.z+2.4,5.); d=U(d,vec2(sdBox(p-vec3(0,.12,0),vec3(1.05,.12,.5),.05),3.)); d=U(d,vec2(brass(p),2.)); if(!bare)d=U(d,vec2(cups(p),1.)); return U(d,vec2(cubes(p),4.)); }
vec4 floorAt(vec3 p){ return vec4(leather(p.xz),.7); }
M skin(float id,vec3 p,vec3 n){ if(id<1.5)return glass(vec3(.16,.04,.05)); if(id<2.5){ M m=mk(srgb(222.,184.,116.),.26); m.metal=1.; return m; } if(id<3.5){ M m=mk(wood(srgb(170.,108.,64.),p.xz*vec2(1.,2.)),.5); m.coat=1.; return m; } if(id<4.5)return sugar(p); return mk(srgb(224.,212.,186.),.95); }
vec3 sky(vec3 rd){ return room(rd,vec3(-.55,.62,.56),3.6,.75); }${lines(false)}`;

// ---------- 마무리: 해가 기운 뒤의 나무 책상. 덮은 공책과 연필, 다 마신 잔 ----------
const END = `${lib({ sun: [0.80, 0.40, -0.40], blur: 0.05, col: [3.3, 2.45, 1.6], gate: '(.06+.94*smoothstep(.16,.24,abs(fract((q.x*.45+q.y*.9)*.17+.18)-.5)))*smoothstep(-9.,1.,q.x)' })}
vec3 nb(vec3 p){ p-=vec3(1.75,0,.55); p.xz*=rot(-.24); return p; }
vec3 pc(vec3 p){ p-=vec3(.42,.565,1.42); p.xz*=rot(.52); return p; }
vec3 cu(vec3 p){ return p-vec3(4.35,0,-1.75); }
vec2 closed(vec3 q){ vec3 b=vec3(1.5,.23,2.05); float c=min(sdBox(q-vec3(0,.435,0),vec3(b.x,.028,b.z),.02),sdBox(q-vec3(0,.028,0),vec3(b.x,.028,b.z),.02)); c=min(c,sdBox(q-vec3(-b.x+.03,.23,0),vec3(.04,.23,b.z),.03)); float g=sdBox(q-vec3(-.02,.23,0),vec3(b.x-.05,.19,b.z-.06),.01); return U(vec2(c,2.),vec2(g,3.)); }
vec2 objs(vec3 p){ if(p.y>1.7)return vec2(p.y-1.5,9.); vec3 q=nb(p); vec2 d=closed(q); d=U(d,vec2(pencil(pc(p),3.4,.1),1.)); d=U(d,mug(cu(p),2.4,.10));
 for(int i=0;i<3;i++){ vec3 e=q-vec3(1.62,.20+.03*float(i),.05+.52*float(i)); e.y+=.25*e.x*e.x; d=U(d,vec2(max(rect2(e.xz,vec2(.34,.15),.01),abs(e.y)-.006)*.8,4.)); }
 return d; }
vec4 floorAt(vec3 p){ return vec4(wood(srgb(112.,78.,54.),p.xz*vec2(.8,.8)+vec2(1.,4.)),.6); }
M skin(float id,vec3 p,vec3 n){ if(id<1.5)return pencilSkin(pc(p),3.4,.1,srgb(226.,160.,74.),srgb(232.,226.,208.)); if(id<2.5){ vec3 q=nb(p); M m=mk(TEAL*(1.05+.12*vn(q.xz*80.)),.7); return m; } if(id<3.5)return mk(CREAM*(.8+.2*step(.4,fract(p.y*60.))),.95); if(id<4.5)return mk(LIME,.95); if(id<6.5)return mugSkin(srgb(240.,232.,214.)); if(id<7.5){ M m=mugSkin(srgb(228.,214.,190.)); vec3 q=cu(p); m.c=mix(m.c,srgb(96.,54.,28.),smoothstep(.40,.62,length(q.xz-vec2(.06,.05))+.05*vn(q.xz*7.))); return m; } M m=mk(srgb(214.,216.,214.),.22); m.metal=1.; return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(120.,84.,64.),srgb(120.,130.,150.),clamp(rd.y*.6+.5,0.,1.))*.36; if(clear)c+=vec3(1.,.74,.46)*2.6*soft(rd,vec3(.8,.4,-.4),.36,.12); return c; }${lines(false)}`;

const top = { cam: [0, 16, 0.01], at: [0, 0, 0], fov: 19.94, apert: 0.04, focus: 15.9 };
const slant = { cam: [0.9, 11.2, 7.6], at: [0.9, 0, 0.18], fov: 24, apert: 0.05 };
// 다 그린 뒤 남은 잡티를 고른다: 둘레 가운데 색과 투명도가 비슷한 곳끼리만 섞어, 모서리와 연필 자국은 그대로 남는다
const calm = (range) => `vec4 post(vec4 c,vec2 px){ vec4 s=vec4(0),o=vec4(c.rgb*c.a,c.a); float w=0.; for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){ vec2 e=vec2(x,y); vec4 q=img(px+e); q.rgb*=q.a; vec4 d=q-o; float k=exp(-dot(e,e)/7.-dot(d,d)/${f(2 * range * range)}); s+=q*k; w+=k; } s/=w; return vec4(s.a>.002?s.rgb/s.a:c.rgb,s.a); }`;
const each = { exposure: 0.8, film: 0.6, spp: 200, quality: 0.8, step: 0.85, bounces: 6, far: 24, post: calm(0.09) };
export default {
  'share-desk': { ...each, ...slant, w: 1600, h: 1000, exposure: 0.7, spp: 260, quality: 0.74, cut: true, glsl: DESK() },
  'share-mat': { ...each, ...slant, w: 1600, h: 900, glsl: BASE },
  'share-tools': { ...each, ...top, w: 1600, h: 1168, fov: 25.7, exposure: 0.7, spp: 320, quality: 0.76, cut: true, glsl: TOOLS },
  'share-notes': { ...each, ...top, w: 1600, h: 900, glsl: NOTES },
  'share-record': { ...each, ...top, w: 1600, h: 900, glsl: RECORD },
  'share-sugar': { ...each, w: 1000, h: 1300, cam: [0.42, 7.6, 11.4], at: [0.42, 0.72, 1.0], fov: 30.5, apert: 0.05, bounces: 14, far: 40, spp: 400, glsl: SUGAR },
  'share-balance': { ...each, w: 1000, h: 900, cam: [0, 3.1, 14], at: [0, 1.78, 0], fov: 17.6, apert: 0.04, bounces: 14, glsl: BALANCE },
  'share-end': { ...each, w: 1600, h: 900, cam: [0.15, 8.6, 8.6], at: [0.15, 0, 0.1], fov: 26, apert: 0.06, post: calm(0.15), glsl: END },
};
