// '우리 학교 노선도' 벌의 입체 그림: 노선도의 선을 그대로 칠한 학교 복도, 계단, 복도 끝의 문.
// 벽을 똑바로 마주 보고 찍어서, 벽에 칠한 선이 그림 밖의 도형 선과 곧게 이어진다(높이는 app/decks/subway.js 에 적혀 있다).
// 창으로 드는 해는 창 모양의 그늘(pane)을 셈해 벽과 바닥에 비춘다.
const f = (v) => { const t = (+v).toFixed(4); return t.replace(/0+$/, '').replace(/\.$/, '.0'); };
const v3 = (p) => `vec3(${p.map(f).join(',')})`;

const LIB = `
vec2 map(vec3 p);
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
const vec3 BLUE=vec3(.0033,.115,.375),PURPLE=vec3(.198,.079,.367),GREEN=vec3(.006,.224,.044),ORANGE=vec3(.905,.196,.016),INK=vec3(.011,.0135,.0205),WHITE=vec3(.84,.85,.85);
float vis(vec3 ro,vec3 rd){ float t=.004; for(int i=min(F,0);i<120;i++){ float h=map(ro+rd*t).x; if(h<.0004)return 0.; t+=h*.95; if(t>5.)break; } return 1.; }
vec2 disk(){ float a=rnd()*6.2831853,q=sqrt(rnd()); return q*vec2(cos(a),sin(a)); }
float bag(vec3 p){ // 실내화 주머니: 위가 모인 네모난 천 주머니
 float w=mix(.155,.105,smoothstep(-.05,.21,p.y)); vec3 q=p; q.x*=.155/w; float puff=.030*(1.-smoothstep(.0,.19,abs(p.y+.02)))*(1.-smoothstep(.02,.15,abs(p.x)));
 float d=sdBox(q,vec3(.150,.20,.040+puff),.035)*.7; d-=.004*sin(p.x*70.+sin(p.y*20.))*smoothstep(.06,.19,p.y); return d; }
M steel(vec3 c){ M m=mk(c,.36); m.coat=1.; return m; }
vec3 wood(vec3 c,vec2 q){ float g=fbm(vec2(q.x*3.,q.y*46.)); return c*(.84+.28*g+.05*vn(q*vec2(9.,160.))); }
// 바닥: 밝은 인조석. 잔돌이 드문드문 보인다
M stone(vec2 q){ vec3 c=vec3(.66,.68,.68)*(.96+.06*fbm(q*3.)); vec2 g=q*26.,i=floor(g); float r=h21(i),d=length(fract(g)-.5-.25*(vec2(h21(i+7.),h21(i+3.))-.5)); if(d<.08+.20*r)c*=mix(vec3(.90,.91,.92),vec3(1.06,1.04,1.02),h21(i+11.)); M m=mk(c,.26); m.coat=1.; return m; }
`;
/** 창으로 드는 해: dir(해가 있는 쪽), col(세기), 창은 z=dist 의 평면에 있다. pane(q) 는 창의 살과 틀을 0~1 로 적는다 */
const sun = ({ dir, col, size = .012, dist, pane }) => `
float pane(vec2 q){ ${pane} }
M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); vec3 L=normalize(${v3(dir)}),T=normalize(cross(L,vec3(0,1,0))),B=cross(T,L); vec2 j=disk(); vec3 l=normalize(L+(T*j.x+B*j.y)*${f(size)}); float nl=dot(n,l);
 if(nl>0.){ vec2 q=(p+l*((${f(dist)}-p.z)/l.z)).xy; float g=pane(q); if(g>.001)m.emit+=m.c*nl*g*${v3(col)}*vis(p+n*.004,l); } return m; }`;

// ---------- 복도 벽: 파란 선이 지나는 걸이와 긴 의자 ----------
const WALL = `${LIB}
#define SY 1.02
#define ST .098
vec2 map(vec3 p){
 vec2 d=vec2(min(p.y,p.z),1.);
 d=U(d,vec2(sdBox(p-vec3(0,.05,0),vec3(9.,.05,.014),.003),2.));
 // 걸이: 벽에 붙은 흰 원판과 짧은 봉
 vec3 h=p-vec3(-.36,SY,0.); d=U(d,vec2(sdCyl(h.xzy-vec3(0,.012,0),.135,.014,.004),6.)); d=U(d,vec2(sdCaps(h,vec3(0,.0,.02),vec3(0,.022,.105),.016),3.)); d=U(d,vec2(sdSphere(h-vec3(0,.026,.110),.024),3.));
 // 주머니와 끈
 vec3 b=h-vec3(.012,-.405,.075); b.xy*=rot(-.05); d=U(d,vec2(bag(b),4.));
 vec3 s=h; float a=sdCaps(s,vec3(.0,.036,.085),vec3(-.058,-.205,.070),.0085); a=min(a,sdCaps(s,vec3(.0,.036,.085),vec3(.066,-.205,.070),.0085)); d=U(d,vec2(a,5.));
 // 긴 의자
 vec3 q=p-vec3(.42,.40,.27); d=U(d,vec2(sdBox(q,vec3(.62,.024,.18),.008),7.)); vec3 r=vec3(abs(q.x)-.50,q.y,q.z); float l=max(sdBox(r-vec3(0,-.21,0),vec3(.014,.19,.15),.004),-sdBox(r-vec3(0,-.21,0),vec3(.1,.164,.122),.0)); d=U(d,vec2(l,3.));
 // 책 세 권
 vec3 k=p-vec3(.60,.424,.27); float bb=length(k)-.4; if(bb<.1){ vec3 e=k-vec3(0,.022,0); e.xz*=rot(.10); d=U(d,vec2(sdBox(e,vec3(.150,.021,.108),.004),8.)); e=k-vec3(.01,.060,0); e.xz*=rot(-.16); d=U(d,vec2(sdBox(e,vec3(.130,.016,.095),.004),9.)); e=k-vec3(-.012,.094,0); e.xz*=rot(.32); d=U(d,vec2(sdBox(e,vec3(.118,.017,.085),.004),10.)); }
 return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5){ if(n.y>.5)m=stone(p.xz); else { vec3 c=WHITE*(.985+.03*fbm(p.xy*2.)); if(abs(p.y-SY)<ST)c=BLUE*.86; m=mk(c,.75); } }
 else if(id<2.5) m=mk(vec3(.60,.62,.63),.5);
 else if(id<3.5) m=steel(INK*1.6);
 else if(id<4.5){ m=mk(ORANGE*(.93+.10*vn(p.xy*vec2(420.,420.))),.95); }
 else if(id<5.5) m=mk(vec3(.80,.79,.75),.9);
 else if(id<6.5){ float r=length(p.xy-vec2(-.36,SY)); m=mk(r>.098?INK:WHITE,.45); }
 else if(id<7.5){ m=mk(wood(srgb(226.,190.,146.),p.xz),.36); m.coat=1.; }
 else { bool page=abs(n.y)<.5&&n.x+n.z>-.2; vec3 c=id<8.5?GREEN:id<9.5?vec3(.80,.79,.74):PURPLE; m=mk(c,.5); }
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.40,.42,.44),vec3(.62,.66,.70),clamp(rd.y*.6+.5,0.,1.)); c+=vec3(1.,1.02,1.05)*1.1*soft(rd,vec3(.2,.5,.9),.7,.3); return c; }
${sun({ dir: [-.62, .56, .78], col: [.92, .84, .70], size: .010, dist: 3, pane: `vec2 g=q-vec2(-2.3,2.95); vec2 c=vec2(mod(g.x,1.30)-.65,g.y); float o=step(abs(c.x),.58)*step(abs(c.y),.95); o*=1.-step(abs(c.x),.028); o*=1.-step(abs(c.y-.38),.028); return o;` })}`;

// ---------- 계단: 초록 선과 주황 선이 칸칸이 접혀 내려와 바닥으로 이어진다 ----------
const STEPS = `${LIB}
#define RISE .155
#define RUN .30
#define NS 18.
vec2 map(vec3 p){
 vec2 d=vec2(min(p.y,p.z+NS*RUN+1.2),1.);
 float k=clamp(floor(-p.z/RUN),0.,NS-1.); for(int i=-1;i<2;i++){ float j=clamp(k+float(i),0.,NS-1.); vec3 q=p-vec3(0,(j+1.)*RISE*.5,-j*RUN-3.); d=U(d,vec2(sdBox(q,vec3(6.,(j+1.)*RISE*.5,3.),.010),2.)); }
 return d; }
M skin(float id,vec3 p,vec3 n){ M m; float a=p.x+.145,b=p.x-.145; bool g=abs(a)<.125,o=abs(b)<.125;
 bool wall=id<1.5&&n.z>.5&&p.y>.02; if(wall)m=mk(WHITE*(.98+.03*fbm(p.zy*2.)),.8); else if(g||o)m=mk(g?GREEN*1.1:ORANGE,.55); else { m=stone(p.xz+vec2(0,p.y)); if(id>1.5)m.c*=1.04; } if(id>1.5&&n.y>.5&&fract(-p.z/RUN)<.075&&!g&&!o)m=mk(vec3(.42,.44,.45),.6);
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.20,.21,.23),vec3(.78,.81,.85),smoothstep(-.2,.9,rd.y)); c+=vec3(1.,1.02,1.05)*.8*soft(rd,vec3(-.3,.9,.2),.7,.3); return c; }
${sun({ dir: [.70, .95, .42], col: [1.05, .94, .76], size: .010, dist: 3, pane: `q.x+=(q.y-6.)*.18; vec2 c=vec2(mod(q.x-.55,1.30)-.65,mod(q.y-.25,2.70)-1.35); float o=step(abs(c.x),.52)*step(abs(c.y),1.18); o*=1.-step(abs(c.x),.03); return o;` })}`;

// ---------- 복도 끝: 다섯 선이 한 역에서 끝나고, 그 옆의 문이 열려 있다. 주머니 하나가 남아 있다 ----------
const END = `${LIB}
#define DX 1.62
#define DW .50
#define DH 2.02
vec2 map(vec3 p){
 vec2 d=vec2(p.y,1.); vec3 w=p-vec3(0,0,-.10); float hole=sdBox(p-vec3(DX,DH*.5-.5,0),vec3(DW,DH*.5+.5,1.),0.); d=U(d,vec2(max(abs(w.z)-.10,-hole),2.));
 float fr=max(sdBox(p-vec3(DX,DH*.5-.5,-.09),vec3(DW+.045,DH*.5+.545,.115),.006),-hole-.0); d=U(d,vec2(fr,3.));
 d=U(d,vec2(max(sdBox(p-vec3(0,.05,0),vec3(9.,.05,.014),.003),-sdBox(p-vec3(DX,0,0),vec3(DW+.04,1.,1.),0.)),4.));
 // 바깥으로 열린 문짝
 vec3 q=p-vec3(DX+DW-.02,DH*.5,-.20); q.xz*=rot(-1.22); q.x+=DW; d=U(d,vec2(max(sdBox(q,vec3(DW-.02,DH*.5-.02,.02),.004),-sdBox(q-vec3(0,.36,0),vec3(DW-.14,.48,.2),.0)),5.));
 // 걸이와 주머니
 vec3 h=p-vec3(.80,1.47,0.); d=U(d,vec2(sdCaps(h,vec3(0,.0,.0),vec3(0,.022,.095),.016),3.)); d=U(d,vec2(sdSphere(h-vec3(0,.026,.10),.024),3.)); d=U(d,vec2(sdCyl(h.xzy-vec3(0,.006,0),.045,.007,.002),3.));
 vec3 b=h-vec3(.012,-.405,.070); b.xy*=rot(-.05); d=U(d,vec2(bag(b),6.)); float a=sdCaps(h,vec3(.0,.036,.080),vec3(-.058,-.205,.066),.0085); a=min(a,sdCaps(h,vec3(.0,.036,.080),vec3(.066,-.205,.066),.0085)); d=U(d,vec2(a,7.));
 // 운동장 끝의 나무 울타리
 d=U(d,vec2(sdBox(p-vec3(3.,.5,-14.),vec3(14.,.62,.5),.2)-.10*vn(p.xy*3.),8.));
 return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5){ if(p.z>-.14)m=stone(p.xz); else m=mk(vec3(.62,.50,.36)*(.9+.2*fbm(p.xz*2.)),.95); }
 else if(id<2.5){ vec3 c=WHITE*(.985+.03*fbm(p.xy*2.)); if(p.z>-.05){ float y=(p.y-.80)/.232,k=floor(y+.5); if(abs(k)<2.5&&abs(y-k)<.43&&p.x<.18){ c=k>1.5?BLUE*.86:k>.5?PURPLE*.86:k>-.5?GREEN*.88:k>-1.5?ORANGE:INK; if(k<-1.5&&abs(y-k)<.255&&fract((p.x+.02)/.46)<.5)c=WHITE; }
   vec2 e=vec2(p.x-.18,max(abs(p.y-.80)-.464,0.)); float r=length(e); if(r<.215)c=r>.155?INK:WHITE; } m=mk(c,.75); }
 else if(id<3.5) m=steel(INK*1.6);
 else if(id<4.5) m=mk(vec3(.60,.62,.63),.5);
 else if(id<5.5) m=mk(vec3(.78,.79,.79),.5);
 else if(id<6.5) m=mk(ORANGE*(.93+.10*vn(p.xy*vec2(420.,420.))),.95);
 else if(id<7.5) m=mk(vec3(.80,.79,.75),.9);
 else m=mk(vec3(.10,.22,.07)*(.6+.8*fbm(p.xy*5.)),.95);
 return m; }
vec3 day(vec3 rd){ return mix(vec3(.86,.93,1.),vec3(.40,.64,.95),smoothstep(.0,.45,rd.y))*1.55; }
vec3 sky(vec3 rd){ if(rd.z<-.02)return day(rd); vec3 c=mix(vec3(.46,.48,.50),vec3(.66,.69,.72),clamp(rd.y*.6+.5,0.,1.)); c+=vec3(1.,1.01,1.03)*1.0*soft(rd,vec3(-.3,.6,.8),.7,.3); return c; }
${sun({ dir: [.52, .50, -.62], col: [3.0, 2.62, 2.0], size: .012, dist: 3, pane: 'return 1.;' })}`;

export default {
  'subway-wall': { w: 1200, h: 1300, quality: 0.84, cam: [0.06, 1.12, 9], at: [0.06, 1.12, 0], fov: 17.6, exposure: .80, film: 0.4, spp: 320, bounces: 5, grain: 0.01, glsl: WALL },
  'subway-steps': { w: 1100, h: 1400, quality: 0.82, cam: [0, 2.6, 11], at: [0, .98, -1.2], fov: 10.6, exposure: .84, film: 0.4, spp: 320, bounces: 5, grain: 0.01, glsl: STEPS },
  'subway-end': { w: 1600, h: 900, quality: 0.84, cam: [0, 1.28, 9], at: [0, 1.28, 0], fov: 18.2, exposure: .95, film: 0.4, spp: 320, bounces: 5, grain: 0.01, glsl: END },
};
