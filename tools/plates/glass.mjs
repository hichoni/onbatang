// 푸른 유리(glass)의 그림. 유리 뒤에 색 띠를 세워 굴절이 보이게 한다.
// 빛을 빨강, 초록, 파랑으로 나누어 조금씩 다르게 꺾는다(유리 가장자리의 옅은 무지개). 표본마다 rst() 가 처음 상태로 되돌린다.
const KIT = `
vec3 mask=vec3(1); float bend=0.; bool parted=false;
float rst(){ mask=vec3(1); bend=0.; parted=false; return apert; }
#define apert rst()
vec2 U(vec2 a,vec2 b){ return a.x<b.x?a:b; }
M glass(vec3 absorb,float ior,float spread,float rough){ if(!parted){ parted=true; float u=rnd()*3.; if(u<1.){ mask=vec3(3,0,0); bend=-1.; } else if(u<2.){ mask=vec3(0,3,0); bend=0.; } else { mask=vec3(0,0,3); bend=1.; } }
 M m=mk(vec3(1),rough); m.trans=1.; m.ior=ior+bend*spread; m.absorb=absorb; return m; }
#define COBALT srgb(16.,52.,196.)
#define SKY srgb(128.,176.,240.)
#define LAV srgb(203.,198.,246.)
#define NAVY srgb(10.,26.,92.)
#define PALE srgb(232.,239.,250.)
float band(float x,float a,float b,float e){ return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x)); }
`;
// 그림의 끝을 투명하게 풀어 장의 바탕과 잇는다. 값은 왼쪽 위가 0, 0 인 비율이고, 앞이 투명, 뒤가 또렷한 자리다.
const fade = ({ top = [-1, -.5], bottom = [2, 1.5], left = [-1, -.5], first = '' }) => { const n = (v) => `(${v.toFixed(3)})`, s = ([a, b], v) => `smoothstep(0.,1.,clamp((${v}-${n(a)})/${n(b - a)},0.,1.))`; return `vec4 post(vec4 c,vec2 px){ vec2 u=vec2(px.x/R.x,1.-px.y/R.y); ${first} return vec4(c.rgb,c.a*${s(top, 'u.y')}*${s(bottom, 'u.y')}*${s(left, 'u.x')}); }`; };
const lit = (glsl) => `${KIT}${glsl}`;

// 표지: 둥근 기둥을 색색으로 세우고, 그 앞에 큰 물방울 유리를 띄운다. 왼쪽은 글 자리.
const drop = { w: 1600, h: 900, cam: [0, 0, 11], at: [0, 0, 0], fov: 30, apert: 0.06, focus: 10.2, exposure: 1.05, film: 0.75, bounces: 16, spp: 2400, quality: 0.87, glsl: lit(`
float pipe(vec2 q,float r){ return length(q)-r; }
vec2 front(vec3 p){ vec2 d=vec2(20.,0.); vec3 q=p-vec3(2.55,.12,.4); q/=1.24; float s=sdSphere(q-vec3(-.5,.72,0.),1.24); s=smin(s,sdSphere(q-vec3(1.1,-.42,.1),1.08),1.05); s=smin(s,sdSphere(q-vec3(-.62,-1.22,.2),.72),.95); d=U(d,vec2(s*1.24,1.));
 d=U(d,vec2(sdSphere(p-vec3(4.95,2.05,.3),.5),1.)); d=U(d,vec2(sdSphere(p-vec3(-.35,-.72,1.2),.3),1.));
 return d; }
vec2 map(vec3 p){ vec2 d=vec2(p.z+3.2,0.);
 if(p.z<-1.4){ vec2 q=p.xz-vec2(0.,-3.05); float e=pipe(q-vec2(-.1,0),.3); e=min(e,pipe(q-vec2(.72,0),.52)); e=min(e,pipe(q-vec2(2.1,.0),.86)); e=min(e,pipe(q-vec2(3.32,0),.36)); e=min(e,pipe(q-vec2(4.3,0),.62)); e=min(e,pipe(q-vec2(5.6,0),.68)); d=U(d,vec2(e,2.)); } else d=U(d,vec2(p.z+1.9,2.));
 return U(d,front(p)); }
M mat(float id,vec3 p,vec3 n){ if(id==1.) return glass(vec3(.13,.055,.01),1.47,.012,.02);
 float x=p.x; vec3 c=PALE; if(id==2.){ c=x<.2?LAV:x<1.24?SKY:x<2.96?COBALT:x<3.68?NAVY:x<4.92?SKY:LAV; }
 M m=mk(c*.95,.9); if(id==2.){ m.coat=1.; m.rough=.4; } return m; }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.26,.30,.38),vec3(.52,.57,.64),rd.y*.5+.5); c+=vec3(1.,.97,.93)*5.*soft(rd,vec3(-.62,.75,.62),.5,.08); c+=vec3(.75,.84,1.)*2.4*soft(rd,vec3(.95,.1,.5),.3,.05); return mask*c; }
`) };

// 유리판 셋: 왼쪽은 맑고 오른쪽으로 갈수록 짙다. 맨 왼쪽은 비워 둔다(공기의 자리). 위는 제목, 아래는 설명 자리.
const panes = { w: 1600, h: 1000, cam: [0, 0.75, 12], at: [0, -.62, 0], fov: 31, apert: 0.05, focus: 11.4, exposure: 1.05, film: 0.75, bounces: 18, spp: 1500, quality: 0.88, glsl: lit(`
float pane(vec3 p,vec3 c){ vec3 q=p-c; q.xz*=rot(.42); return sdBox(q,vec3(1.44,1.56,.3),.26); }
vec2 map(vec3 p){ vec2 d=vec2(smin(p.z+3.4,p.y+1.56,2.2),0.);
 d=U(d,vec2(pane(p,vec3(-.92,.02,-.5)),1.)); d=U(d,vec2(pane(p,vec3(1.52,.02,.1)),2.)); d=U(d,vec2(pane(p,vec3(3.86,.02,.7)),3.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id==1.) return glass(vec3(.22,.08,.02),1.5,.012,.02); if(id==2.) return glass(vec3(1.0,.42,.05),1.5,.012,.02); if(id==3.) return glass(vec3(2.9,1.7,.14),1.5,.012,.02);
 float x=p.x*.82-p.y*.57; vec3 c=PALE; float k=smoothstep(-1.4,-.8,p.y); c=mix(c,SKY,k*band(x,-1.7,-.8,.01)); c=mix(c,LAV,k*band(x,-.8,.35,.01)); c=mix(c,COBALT,k*band(x,.35,.95,.01)); c=mix(c,SKY,k*band(x,2.0,2.9,.01)); c=mix(c,LAV,k*band(x,2.9,3.9,.01)); c=mix(c,COBALT,k*band(x,4.5,5.1,.01)); c=mix(c,SKY,k*band(x,5.1,9.,.01));
 return mk(c*.95,.9); }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.30,.34,.42),vec3(.55,.6,.68),rd.y*.5+.5); c+=vec3(1.,.97,.93)*5.*soft(rd,vec3(-.62,.8,.5),.5,.08); c+=vec3(.75,.84,1.)*2.4*soft(rd,vec3(.95,.1,.5),.3,.05); return mask*c; }
`) };

// 짙은 남색 벽 앞에서 이어지는 큰 물방울 유리. 왼쪽 위는 글 자리.
const night = { w: 1600, h: 900, cam: [0, 0, 11], at: [0, 0, 0], fov: 30, apert: 0.06, focus: 9.8, exposure: 1.15, film: 0.8, bounces: 18, spp: 3200, quality: 0.84, glsl: lit(`
float pipe(vec2 q,float r){ return length(q)-r; }
vec2 turn(vec3 p){ return vec2(dot(p.xy,vec2(.82,-.572)),p.z+3.05); }
vec2 map(vec3 p){ vec2 d=vec2(p.z+3.2,0.);
 if(p.z<-1.4){ vec2 q=turn(p); float e=pipe(q-vec2(1.1,0),.42); e=min(e,pipe(q-vec2(2.15,0),.63)); e=min(e,pipe(q-vec2(3.3,.0),.52)); e=min(e,pipe(q-vec2(4.2,0),.38)); e=min(e,pipe(q-vec2(5.3,0),.72)); e=min(e,pipe(q-vec2(6.7,0),.68)); d=U(d,vec2(e,2.)); } else d=U(d,vec2(p.z+1.9,2.));
 float s=sdSphere(p-vec3(3.7,1.55,.3),1.5); s=smin(s,sdSphere(p-vec3(3.15,-1.25,.5),1.25),1.1); s=smin(s,sdSphere(p-vec3(.85,-2.45,.7),1.15),1.0); s=smin(s,sdSphere(p-vec3(5.5,-1.6,.3),1.0),.9); d=U(d,vec2(s,1.));
 d=U(d,vec2(sdSphere(p-vec3(-1.35,-1.75,1.),.3),1.)); d=U(d,vec2(sdSphere(p-vec3(1.35,.35,.9),.42),1.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id==1.) return glass(vec3(.12,.05,.01),1.47,.014,.02);
 float x=turn(p).x; vec3 c=srgb(9.,20.,70.); if(id==2.){ c=x<1.52?COBALT:x<2.78?SKY:x<3.82?LAV:x<4.58?NAVY:x<6.02?COBALT:SKY; }
 M m=mk(c,.9); if(id==2.){ m.coat=1.; m.rough=.4; } return m; }
vec3 sky(vec3 rd){ vec3 c=vec3(.10,.13,.22); c+=vec3(.95,.97,1.)*4.*soft(rd,vec3(.6,.8,.6),.5,.1); c+=vec3(.6,.7,1.)*1.4*soft(rd,vec3(-.9,.1,.45),.4,.1); return mask*c; }
`) };

// 물컵 속에서 꺾여 보이는 연필
const cup = { w: 1100, h: 1300, cam: [-.25, 2.3, 12.4], at: [-.25, 1.8, 0], fov: 25, apert: 0.07, focus: 12.3, exposure: 1.05, film: 0.75, bounces: 20, spp: 2000, quality: 0.89, step: 0.8, post: fade({ left: [0, 0.17], bottom: [0.925, 0.8] }), glsl: lit(`
float hexa(vec2 p,float r){ p=abs(p); return max(p.x*.866025+p.y*.5,p.y)-r; }
vec3 pq(vec3 p){ vec3 q=p-vec3(-.62,1.75,-.38); q.xy*=rot(-.36); return q; }
float pencil(vec3 p){ vec3 q=pq(p); float h=hexa(q.xz,.135)-.02; float c=(length(q.xz)-(2.5-q.y)*.27)*.965; return max(max(h,c),abs(q.y-.48)-1.98); }
float cup(vec3 p){ float o=sdCyl(p-vec3(0,1.25,0),1.02,1.25,.07); vec3 i=p-vec3(0,2.05+.0,0); float in_=sdCyl(i-vec3(0,.12,0),.93,1.86-1.0,.05); return smax(o,-in_,.03); }
vec2 map(vec3 p){ vec2 d=vec2(smin(p.y,p.z+3.4,1.6),0.); float g=cup(p),k=pencil(p); g=g<0.?max(g,-k):g;
 float m=g<0.?g:min(g,k); return U(d,vec2(m,abs(k)<abs(cup(p))?2.:1.)); }
M mat(float id,vec3 p,vec3 n){ if(id==1.) return glass(vec3(.09,.035,.01),1.4,.01,.02);
 if(id==2.){ vec3 q=pq(p); vec3 c=COBALT; float e=length(q.xz); if((2.5-q.y)*.27<.155) c=srgb(238.,206.,168.); if(q.y>2.22) c=srgb(30.,34.,60.); M m=mk(c,.35); m.coat=1.; return m; }
 vec3 c=mix(PALE,LAV,.35); if(p.z<-1.9||p.y>.6){ float x=p.x; c=LAV; c=mix(c,SKY,band(x,-1.9,-.62,.01)); c=mix(c,PALE,band(x,-.62,.5,.01)); c=mix(c,COBALT,band(x,.5,1.2,.01)); c=mix(c,SKY,band(x,1.2,2.2,.01)); }
 return mk(c*.95,.9); }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.30,.34,.42),vec3(.5,.55,.62),rd.y*.5+.5); c+=vec3(1.,.97,.93)*6.*soft(rd,vec3(-.75,.7,.5),.45,.08); c+=vec3(.75,.84,1.)*2.*soft(rd,vec3(.95,.1,.5),.3,.05); return mask*c; }
`) };

// 색 띠를 칠한 판 위에 맺힌 물방울들(위에서 내려다본 모습). 큰 방울 하나가 띠를 뒤집어 비춘다.
const dew = { w: 1100, h: 1200, cam: [0, 9, 2.6], at: [0, 0, .1], fov: 27, apert: 0.05, exposure: 1.05, film: 0.75, bounces: 14, spp: 1500, quality: 0.86, glsl: lit(`
float cap(vec3 p,float r,float k){ return max((length(p+vec3(0,r*k,0))-r),-p.y+.003); }
const vec2 HERO=vec2(.42,.18);
vec2 map(vec3 p){ if(p.y>1.3) return vec2(p.y-1.2,0.); vec2 d=vec2(p.y,0.);
 float g=1e5; vec2 c=floor(p.xz/.95); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 q=c+vec2(i,j); float h=h21(q+3.7),r=mix(.09,.5,h*h*h); vec2 o=(q+.5+(vec2(h21(q+11.),h21(q+29.))-.5)*.5)*.95; if(length(o-HERO)<1.22+r) continue; g=min(g,cap(p-vec3(o.x,0.,o.y),r,.5)); }
 vec3 b=p-vec3(HERO.x,0.,HERO.y); float big=cap(b,1.16,.16); big=min(big,cap(p-vec3(-1.02,0.,1.12),.36,.3)); g=min(g*.9,big); return U(d,vec2(g,1.)); }
M mat(float id,vec3 p,vec3 n){ if(id==1.) return glass(vec3(.12,.05,.01),1.45,.014,.02);
 float x=mod(p.x*.82+p.z*.57+.75,4.2); vec3 c=PALE; c=mix(c,COBALT,band(x,.0,1.1,.006)); c=mix(c,SKY,band(x,1.1,2.0,.006)); c=mix(c,LAV,band(x,2.0,3.1,.006)); return mk(c*.95,.9); }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.30,.34,.42),vec3(.5,.55,.62),rd.y*.5+.5); c+=vec3(1.,.97,.93)*8.*soft(rd,vec3(-.75,.6,-.45),.36,.06); c+=vec3(.75,.84,1.)*2.*soft(rd,vec3(.8,.4,.4),.3,.05); return mask*c; }
`) };

// 코발트 바닥을 가로지르는 곧은 빛줄기와 그 위의 물방울 넷. 줄기는 물방울 속에서만 휘어 보인다. 크기는 10분, 15분, 15분, 10분.
// 자리는 장의 너비를 100 으로 본 값(왼쪽 위가 0, 0. 그림의 위 9.4 는 여백)으로 at() 에 적는다.
const beads = { w: 1600, h: 1200, cam: [0, 14, 5], at: [0, 0, 0], fov: 43.9, apert: 0.05, focus: 13.8, exposure: 1.1, film: 0.75, bounces: 16, spp: 1300, quality: 0.82, glsl: lit(`
vec2 at(vec2 u){ return vec2(u.x-50.,(u.y-28.1)/.94)*.16; }
float bead(vec3 p,vec2 u,float r){ vec2 c=at(u); vec3 q=p-vec3(c.x,r*.62,c.y); float s=(length(q*vec3(1.,1.22,1.))-r)*.8; return smax(s,-p.y+.004,.05); }
vec2 map(vec3 p){ vec2 d=vec2(p.y,0.); if(p.y>2.4) return vec2(p.y-2.2,0.); float b=bead(p,vec2(20.,8.),1.02); b=min(b,bead(p,vec2(34.,19.5),1.32)); b=min(b,bead(p,vec2(48.,31.),1.32)); b=min(b,bead(p,vec2(62.,42.5),1.02)); return U(d,vec2(b,1.)); }
M mat(float id,vec3 p,vec3 n){ if(id==1.) return glass(vec3(.10,.04,.01),1.46,.014,.02);
 vec2 a=at(vec2(20.,8.)),e=normalize(at(vec2(62.,42.5))-a),q=p.xz-a; float y=q.x*e.y-q.y*e.x; vec3 c=COBALT; c=mix(c,SKY,band(y,.0,.34,.006)); c=mix(c,PALE*1.05,band(y,-.34,.0,.006)); return mk(c,.9); }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.22,.26,.36),vec3(.5,.55,.65),rd.y*.5+.5); c+=vec3(1.,.97,.93)*6.*soft(rd,vec3(-.6,.8,-.35),.42,.08); c+=vec3(.75,.84,1.)*2.*soft(rd,vec3(.9,.45,.3),.3,.05); return mask*c; }
`) };

// 오려 낸 그림: 맞물린 유리 고리 둘. 색 기둥은 유리 속에서만 보인다(parted).
const rings = { w: 1200, h: 1050, cut: true, cam: [0, 0, 11], at: [0, 0, 0], fov: 27, apert: 0, exposure: 1.1, film: 0.75, bounces: 18, spp: 1600, quality: 0.86, glsl: lit(`
float pipe(vec2 q,float r){ return length(q)-r; }
vec2 map(vec3 p){ vec2 d=vec2(20.,0.);
 if(parted){ d=vec2(p.z+3.2,0.); if(p.z<-1.4){ vec2 q=p.xz-vec2(-.3,-3.05); float e=pipe(q-vec2(-2.6,0),.6); e=min(e,pipe(q-vec2(-1.4,0),.6)); e=min(e,pipe(q-vec2(0.,.0),.8)); e=min(e,pipe(q-vec2(1.15,0),.35)); e=min(e,pipe(q-vec2(2.05,0),.55)); e=min(e,pipe(q-vec2(3.2,0),.6)); d=U(d,vec2(e,2.)); } else d=U(d,vec2(p.z+1.9,2.)); }
 vec3 q=p-vec3(-.95,.42,0.); q.xy*=rot(.55); q.yz*=rot(.95); d=U(d,vec2(sdTorus(q,1.42,.5),1.));
 q=p-vec3(1.05,-.45,.1); q.xy*=rot(-.95); q.yz*=rot(.42); d=U(d,vec2(sdTorus(q,1.4,.45),1.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id==1.) return glass(vec3(.15,.06,.01),1.5,.014,.02);
 float x=p.x+.3; vec3 c=PALE; if(id==2.) c=x<-2.?LAV:x<-.8?SKY:x<.8?COBALT:x<1.5?NAVY:x<2.6?SKY:LAV; M m=mk(c*.95,.9); if(id==2.){ m.coat=1.; m.rough=.4; } return m; }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.30,.34,.44),vec3(.55,.6,.68),rd.y*.5+.5); c+=vec3(1.,.97,.93)*5.*soft(rd,vec3(-.62,.75,.62),.5,.08); c+=vec3(.75,.84,1.)*2.4*soft(rd,vec3(.95,.1,.5),.3,.05); return mask*c; }
`) };

// 마무리: 라벤더 벽 앞의 큰 유리구슬 하나
const last = { w: 1600, h: 900, cam: [0, 0, 11], at: [0, 0, 0], fov: 30, apert: 0.05, focus: 9.6, exposure: 1.05, film: 0.75, bounces: 16, spp: 2000, quality: 0.90, post: fade({ top: [0, 0.3] }), glsl: lit(`
vec2 map(vec3 p){ vec2 d=vec2(p.z+9.,0.); d=U(d,vec2(sdSphere(p-vec3(2.75,-.35,1.),1.95),1.)); d=U(d,vec2(sdSphere(p-vec3(-.45,-1.55,.9),.36),1.)); return d; }
M mat(float id,vec3 p,vec3 n){ if(id==1.) return glass(vec3(.09,.04,.008),1.5,.014,.02);
 float y=(p.y+.1)*.66; vec3 c=LAV; c=mix(c,SKY,band(y,-1.75,-1.05,.01)); c=mix(c,COBALT,band(y,-9.,-1.75,.01)); return mk(c*.97,.9); }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.30,.34,.42),vec3(.52,.57,.64),rd.y*.5+.5); c+=vec3(1.,.97,.93)*5.*soft(rd,vec3(-.62,.75,.62),.5,.08); c+=vec3(.75,.84,1.)*2.*soft(rd,vec3(.95,.1,.5),.3,.05); return mask*c; }
`) };
// 표지의 물방울만 오려 낸 그림(같은 자리에 겹쳐, 제목이 물방울 뒤로 들어가게 한다). 뒤의 기둥은 유리 속에서만 보인다.
const bubble = { ...drop, cut: true, quality: 0.86, glsl: drop.glsl.replace('vec2 map(vec3 p){ vec2 d=vec2(p.z+3.2,0.);', 'vec2 map(vec3 p){ if(!parted) return front(p); vec2 d=vec2(p.z+3.2,0.);') };
// 표지의 세로 모양에 까는 기둥만의 그림. 위아래 끝이 풀린다. 세로로는 색이 같으므로 위아래 이웃을 고르게 섞어 잡티를 없앤다. 물방울은 bubble 을 겹친다(카메라의 배율이 drop 과 같다).
const pipes = { ...drop, h: 1100, fov: 36.27, bounces: 8, spp: 240, quality: 0.86, post: fade({ top: [0.08, 0.28], bottom: [1, 0.86], first: 'c.rgb=vec3(0); for(int i=-24;i<=24;i++) c.rgb+=img(px+vec2(0,i)).rgb/49.;' }), glsl: drop.glsl.replace('return U(d,front(p)); }', 'return d; }') };
// 유리판의 세로 모양. 벽의 줄무늬가 제목 아래에서 풀린다.
const wall = { ...panes, post: fade({ top: [0.01, 0.2], bottom: [0.93, 0.8] }) };

export default { 'glass-drop': drop, 'glass-bubble': bubble, 'glass-pipes': pipes, 'glass-panes': panes, 'glass-wall': wall, 'glass-night': night, 'glass-cup': cup, 'glass-dew': dew, 'glass-beads': beads, 'glass-rings': rings, 'glass-last': last };
