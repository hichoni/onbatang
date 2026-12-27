// '두 잉크' 벌의 그림. 입체 장면을 그린 뒤 두 색 잉크로 찍은 인쇄물로 바꾼다.
// 재질의 색은 잉크의 양을 적는 자리다: 빨강 값이 작을수록 청록 잉크(선)가, 파랑 값에 비해 초록 값이 작을수록 다홍 잉크(망점)가 많이 묻는다. 파랑은 빛의 세기를 재는 자리라 늘 같게 둔다.
const RED = 'vec3(.9,.0,.9)', PALE = 'vec3(.9,.9,.9)', TEAL = 'vec3(.08,.9,.9)', DARK = 'vec3(.04,.0,.9)';

/** 인쇄: line 청록 선의 간격, dot 다홍 망점의 간격(너비 1200 기준 px), la · da 기울기, off 다홍 판이 어긋난 만큼, tc · rc 잉크가 묻기 시작하고 가득 차는 밝기 */
const press = ({ line = 9, dot = 10, la = 0.7, da = 0.3, off = [4, -3], tc = [0.86, 0.2], rc = [0.9, 0.35], hi = [0.86, 1.02], wide = 1200 } = {}) => {
  const f = (v) => Number(v).toFixed(4);
  return `
float nz(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
vec4 av(vec2 p,float k){vec4 a=img(p)*2.;a+=img(p+vec2(k,0));a+=img(p-vec2(k,0));a+=img(p+vec2(0,k));a+=img(p-vec2(0,k));return a/6.;}
vec4 post(vec4 c,vec2 px){ float k=R.x/${f(wide)}; const float TAU=6.2831853;
 vec4 A=av(px,1.1*k),B=av(px-vec2(${f(off[0])},${f(off[1])})*k,1.1*k); float wob=(nz(px/k*.16)-.5)*.1;
 float t=smoothstep(${f(tc[0])},${f(tc[1])},A.r),r=smoothstep(${f(rc[0])},${f(rc[1])},B.g/max(B.b,.02))*(1.-.75*smoothstep(${f(hi[0])},${f(hi[1])},B.b)); r=max(r,smoothstep(.3,.08,B.b)*step(.5,B.a));
 vec2 u=px/k; float cl=cos(${f(la)}),sl=sin(${f(la)}),cd=cos(${f(da)}),sd=sin(${f(da)});
 float ly=(-sl*u.x+cl*u.y)/${f(line)}, th=abs(fract(ly)-.5)*2.; vec2 q=vec2(cd*u.x+sd*u.y,-sd*u.x+cd*u.y)/${f(dot)}; float dh=.5+.25*(cos(TAU*q.x)+cos(TAU*q.y));
 float wl=1.5/${f(line)}/k,wd=2./${f(dot)}/k;
 float ti=t<.05?0.:t>.93?1.:smoothstep(-wl,wl,t*.96+wob-th), ri=r<.05?0.:r>.93?1.:smoothstep(-wd,wd,r+wob-dh);
 float ta=smoothstep(.3,.7,A.a),ra=smoothstep(.3,.7,B.a); ti*=ta; ri*=ra;
 vec3 P=vec3(.949,.894,.769),E=vec3(.945,.216,.106),T=vec3(.039,.322,.349),K=vec3(.04,.078,.082);
 return vec4(mix(mix(P,E,ri),mix(T,K,ri),ti),max(ta,ra*step(.01,ri))); }`;
};
const U = 'vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}\n';
/** 재질 번호마다 색 하나. 코팅은 하이라이트를 남긴다. */
const paints = (list, extra = '') => `M mat(float id,vec3 p,vec3 n){ M m=mk(${PALE},.9); ${list.map((c, i) => `if(id==${i}.)m.c=${c};`).join(' ')} ${extra} return m; }\n`;
const lamp = (key = '-.6,.8,.6', power = 9, base = 0.3, size = 0.35) => `vec3 sky(vec3 rd){ return vec3(${base})*(.7+.3*rd.y)+vec3(${power.toFixed(1)})*soft(rd,vec3(${key}),${size},.08); }\n`;

const horn = `${U}
vec2 map(vec3 p){ p.xz*=rot(HY); p.yz*=rot(HX); p.xy*=rot(HZ);
 float rho=length(p.xy),t=clamp(p.z/2.3,0.,1.),r=.34+.26*t+.95*t*t*t,dr=(.26+2.85*t*t)/2.3;
 float bell=max((abs(rho-r)-.035)/sqrt(1.+dr*dr),max(-p.z,p.z-2.3)); vec2 d=vec2(bell,rho<r?1.:0.);
 d=U(d,vec2(sdTorus((p-vec3(0,0,2.3)).xzy,1.56,.085),2.));
 d=U(d,vec2(sdCyl((p-vec3(0,0,.95)).xzy,.33,.5,.12),2.)); d=U(d,vec2(sdCyl((p-vec3(0,0,1.47)).xzy,.2,.05,.04),0.));
 d=U(d,vec2(sdCyl((p-vec3(0,0,-.45)).xzy,.47,.62,.06),2.)); d=U(d,vec2(sdCyl((p-vec3(0,0,.12)).xzy,.52,.09,.05),0.));
 d=U(d,vec2(sdCyl((p-vec3(0,0,-1.2)).xzy,.57,.2,.09),0.)); d=U(d,vec2(sdCyl((p-vec3(0,0,-1.45)).xzy,.36,.1,.05),2.));
 vec3 q=p-vec3(0,-1.02,-.42); q.yz*=rot(-.22); float g=sdBox(q,vec3(.17,.62,.24),.13); for(int i=0;i<4;i++)g=smax(g,-(length(q.yz-vec2(.32-.22*float(i),.3))-.09),.06); d=U(d,vec2(g,2.));
 d=U(d,vec2(sdBox(p-vec3(0,-.62,-.02),vec3(.07,.16,.07),.05),0.));
 return d; }
${paints([RED, PALE, TEAL])}`;
const angles = (y, x, z) => (g) => g.replace('HY', y.toFixed(3)).replace('HX', x.toFixed(3)).replace('HZ', z.toFixed(3));


// 북: 줄을 지그재그로 맨 행진 북과 북채 둘
const drum = `${U}
vec2 map(vec3 p){ vec3 o=p; p.xy*=rot(-.2); p.yz*=rot(-.58); float a=atan(p.z,p.x),rho=length(p.xz);
 vec2 d=vec2(sdCyl(p,1.6,.98,.04),1.); d=U(d,vec2(sdCyl(p-vec3(0,1.0,0),1.52,.06,.05),0.));
 for(int i=0;i<2;i++){ float y=i==0?.92:-.92; vec2 w=vec2(rho-1.68,abs(p.y-y)-.13); d=U(d,vec2(min(max(w.x-.05,w.y),0.)+length(max(vec2(abs(w.x)-.05,w.y),0.))-.03,2.)); }
 float n=9.,u=a*n/6.2831853,z=abs(fract(u)-.5)*4.-1.,k=6.2831853*1.64/n; float sl=4.*.8/k; float zig=abs(p.y-z*.8)/sqrt(1.+sl*sl); d=U(d,vec2((length(vec2(zig,rho-1.64))-.045)*.8,0.));
 d=U(d,vec2(sdCaps(o,vec3(-.55,1.42,1.0),vec3(-2.7,5.8,1.7),.085),0.)); d=U(d,vec2(length((o-vec3(-.45,1.37,.98))*vec3(.8,1.,1.))-.2,0.));
 d=U(d,vec2(sdCaps(o,vec3(.65,2.05,.1),vec3(3.2,5.6,-.4),.085),0.)); d=U(d,vec2(length((o-vec3(.55,1.98,.12))*vec3(.8,1.,1.))-.2,0.));
 return d; }
${paints([PALE, TEAL, RED])}vec3 back(vec3 rd){ return vec3(1.,0.,.6); }\n`;

// 빈 무대의 나무 의자: 둥근 조명 안에 놓인 학교 의자
const chair = `${U}
float bar(vec3 p,vec3 a,vec3 b){ return sdCaps(p,a,b,.07); }
vec2 map(vec3 p){ vec2 d=vec2(p.y,5.); d=U(d,vec2(p.z+4.5,6.)); p.xz*=rot(-.55);
 vec3 q=vec3(abs(p.x),p.yz); float m=bar(q,vec3(.86,.07,.95),vec3(.78,1.72,.7)); m=min(m,bar(q,vec3(.78,1.72,.7),vec3(.78,1.72,-.75)));
 m=min(m,bar(q,vec3(.86,.07,-1.1),vec3(.78,1.72,-.75))); m=min(m,bar(q,vec3(.78,1.72,-.75),vec3(.78,3.5,-1.1))); m=min(m,bar(p,vec3(-.82,.75,.84),vec3(.82,.75,.84))); m=min(m,bar(q,vec3(.83,.75,.84),vec3(.83,.75,-.96)));
 d=U(d,vec2(m,2.)); vec3 s=p-vec3(0,1.86,-.02); s.y-=.05*s.x*s.x; d=U(d,vec2(sdBox(s,vec3(.96,.075,.92),.07),1.));
 s=p-vec3(0,3.12,-.93); s.yz*=rot(-.19); s.z-=.13*s.x*s.x; d=U(d,vec2(sdBox(s,vec3(.96,.46,.075),.07),1.)); return d; }
M mat(float id,vec3 p,vec3 n){ M m=mk(${PALE},.9); if(id==1.)m.c=${RED}; if(id==5.)m.c=length((p.xz-vec2(.1,-.1))*vec2(1.,1.15))<2.75?${PALE}:vec3(.0,.9,.9); if(id==6.){ m.c=vec3(.0,.9,.9); } return m; }
`;

// 농구공과 골대 그물
const ball = `${U}
vec3 gb; vec2 map(vec3 p){ vec3 q=p-vec3(.12,1.12,.1); q.xy*=rot(.5); q.yz*=rot(.55); gb=q; float r=length(q); vec3 n=q/max(r,.01);
 float s=min(abs(n.x),abs(n.y)); s=min(s,abs(length(n.xy-vec2(1.25*sign(n.x),0.))-.82)); float g=smoothstep(.045,.01,s); vec2 d=vec2((r-1.16+.03*g)*.8,g>.5?3.:1.);
 d=U(d,vec2(sdTorus(p,1.62,.075),2.)); float h=-p.y; if(h>-.2&&h<2.7){ float R0=mix(1.6,.92,smoothstep(0.,1.9,h))+.1*smoothstep(1.7,2.5,h),a=atan(p.z,p.x)*12./6.2831853,v=h*1.55,w=6.2831853*R0/12.; float e=min(abs(fract(a+v)-.5),abs(fract(a-v)-.5))*w*.72; float nd=length(vec2(e,length(p.xz)-R0))-.034; d=U(d,vec2(max(nd,max(-h,h-2.42))*.6,0.)); }
 d=U(d,vec2(sdBox(p-vec3(0,-.02,-1.98),vec3(.34,.12,.36),.04),2.)); return d; }
${paints([PALE, RED, RED, DARK])}vec3 back(vec3 rd){ return vec3(0.,1.,.6); }\n`;

// 화분: 줄무늬 화분에 넓은 잎
const pot = `${U}
vec3 LF; vec2 map(vec3 p){ float rho=length(p.xz); float R0=mix(.78,1.06,clamp((p.y+1.)/1.5,0.,1.)); vec2 d=vec2(smax(rho-R0,abs(p.y+.27)-.73,.08)*.95,p.y>-.62&&p.y<-.05?3.:0.);
 d=U(d,vec2(sdCyl(p-vec3(0,.62,0),1.22,.2,.06),0.)); d=vec2(smax(d.x,-sdCyl(p-vec3(0,.95,0),1.06,.4,.04),.03),d.y); d=U(d,vec2(sdCyl(p-vec3(0,.5,0),1.04,.12,.02),4.));
 d=U(d,vec2(sdCyl(p-vec3(0,-1.1,0),1.2,.1,.06),2.));
 for(int i=0;i<13;i++){ float f=float(i),a=f*2.4+1.1,tl=.08+.075*f,L=3.1-.1*f,W=.6+.04*mod(f,3.); vec3 q=p-vec3(0,.55,0); q.xz*=rot(a); q.xy*=rot(tl); float y=q.y; q.x-=.13*y*y*(.3+tl); float t=clamp(y/L,0.,1.),st=.32; float w=t<st?.035:.035+W*pow(sin(3.14159*clamp((t-st)/(1.-st),0.,1.)),.72);
  float lz=q.z; float fold=q.x-abs(lz)*.32; float e=max(max(abs(lz)-w,abs(fold)-.03),max(-y,y-L))*.5; if(e<d.x){ LF=vec3(lz,y,w); d=vec2(e,1.); } }
 return d; }
M mat(float id,vec3 p,vec3 n){ M m=mk(${PALE},.9); if(id==1.){ map(p); m.c=${TEAL}; float vein=min(abs(LF.x)-.035,abs(fract((LF.y-abs(LF.x)*.8)*2.2)-.5)/2.2-.024); if(vein<0.&&LF.z>.08)m.c=${PALE}; } if(id==2.)m.c=${TEAL}; if(id==3.){ m.c=${TEAL}; } if(id==4.)m.c=${DARK}; return m; }
vec3 back(vec3 rd){ return vec3(1.,0.,.6); }\n`;

// 장갑 낀 손. pose 0 가리키기 · 1 활짝 편 손 · 2 브이. 손목이 아래(-y), 손가락이 위(+y), 손바닥이 앞(+z)
const hand = `${U}
vec2 hand(vec3 p,int k,float stripe){ float d=sdBox(p-vec3(0,.05,0),vec3(.76,.76,.36),.33); d=min(d,sdCyl(p-vec3(0,-.9,0),.52,.4,.05)); vec3 q=p-vec3(0,.0,.0);
 for(int i=0;i<4;i++){ float f=float(i),x=-.54+.36*f; bool up=k==1||(k==0&&i==0)||(k==2&&i<2); float L=i==0?1.2:i==1?1.38:i==2?1.26:.95,sp=k==1?(f-1.5)*.17:k==2?(f==0.?-.26:.2):0.;
  if(up)d=smin(d,sdCaps(p,vec3(x,.62,0),vec3(x+sp*L,.55+L*.9,.03),.245),.13); else { float g=min(sdCaps(p,vec3(x,.7,.05),vec3(x,.78,.46),.225),sdCaps(p,vec3(x,.78,.46),vec3(x,.22,.56),.215)); d=smin(d,g,.05); } }
 if(k==1){ d=smin(d,sdCaps(p,vec3(-.42,-.3,.1),vec3(-1.3,.4,.2),.27),.2); } else { float g=min(sdCaps(p,vec3(-.5,-.38,.2),vec3(-.64,.06,.58),.26),sdCaps(p,vec3(-.64,.06,.58),vec3(.1,.16,.88),.24)); d=smin(d,g,.06); }
 vec2 r=vec2(d,0.); r=U(r,vec2(sdTorus(p-vec3(0,-.82,0),.5,.17),2.)); r=U(r,vec2(sdTorus(p-vec3(0,-1.08,0),.55,.15),2.));
 r=U(r,vec2(sdCone(vec3(p.x,-p.y-1.2,p.z),.6,.86,3.4),fract(p.y*stripe)<.5?1.:3.)); return r; }\n`;
const point = `${hand}vec2 map(vec3 p){ p.xy*=rot(PZ); p.xz*=rot(PY); vec3 q=vec3(-p.y,-p.x,p.z); return hand(q,0,.0001); }
${paints([PALE, RED, PALE, RED])}`;
const hands = `${hand}vec2 map(vec3 p){ vec3 a=p-vec3(-2.75,-.3,0.),b=p-vec3(.15,-.05,.5),c=p-vec3(2.85,-.55,-.1); a.xy*=rot(-.16); a.xz*=rot(.25); b.xy*=rot(.05); b.xz*=rot(-.15); c.x=-c.x; c.xy*=rot(-.2); c.xz*=rot(.2);
 vec2 d=hand(a,2,1.5),e=hand(b,1,1.5),g=hand(c,0,1.5); if(d.y==0.)d.y=4.; if(g.y==0.)g.y=5.; if(e.y>2.5)e.y=0.; return U(d,U(e,g)); }
${paints([PALE, TEAL, TEAL, PALE, TEAL, PALE])}`;

// 종이 두 개 달린 자명종. 바늘은 9시 30분
const clock = `${U}
vec2 map(vec3 p){ p.xz*=rot(-.38); p.yz*=rot(.12); p.xy*=rot(.1); vec3 c=p.xzy; vec2 d=vec2(sdCyl(c,1.7,.5,.16),1.); d.x=max(d.x,-sdCyl(c-vec3(0,.52,0),1.42,.12,.02)); d=U(d,vec2(sdCyl(c-vec3(0,.36,0),1.44,.05,.01),0.));
 float a=atan(p.x,p.y),k=a*12./6.2831853,b=(fract(k+.5)-.5)*6.2831853/12.,l=length(p.xy); bool big=mod(floor(k+.5),3.)==0.; d=U(d,vec2(sdBox(vec3(l*sin(b),l*cos(b)-1.18,p.z-.42),vec3(big?.065:.035,big?.17:.1,.03),.015),2.));
 vec3 q=p-vec3(0,0,.5); q.xy*=rot(-1.309); d=U(d,vec2(sdBox(q-vec3(0,.36,0),vec3(.075,.45,.03),.02),2.)); q=p-vec3(0,0,.58); q.xy*=rot(3.14159); d=U(d,vec2(sdBox(q-vec3(0,.48,0),vec3(.055,.62,.03),.02),2.)); d=U(d,vec2(sdCyl((p-vec3(0,0,.6)).xzy,.13,.1,.03),1.));
 vec3 m=vec3(abs(p.x),p.yz); q=m-vec3(1.02,1.72,0); q.xy*=rot(.52); float dome=max(abs(length(q*vec3(1.,1.25,1.))-.72)-.05,-q.y); d=U(d,vec2(dome*.75,0.)); d=U(d,vec2(length(q-vec3(0,.64,0))-.1,1.)); d=U(d,vec2(sdCaps(q,vec3(0,-.4,0),vec3(0,.5,0),.07),0.));
 q=m-vec3(1.0,-1.5,0); q.xy*=rot(2.6); d=U(d,vec2(sdCone(q,.17,.1,.6),0.));
 d=U(d,vec2(sdCaps(p,vec3(0,1.6,0),vec3(0,2.15,0),.06),0.)); d=U(d,vec2(sdCaps(p,vec3(-.13,2.15,0),vec3(.13,2.15,0),.13),1.));
 d=U(d,vec2(length(vec2(length(p.xy-vec2(0,2.2))-.75,p.z))-.07+max(0.,1.75-p.y)*2.,0.)); return d; }
${paints([PALE, RED, TEAL])}`;

// 길이가 저마다 다른 육각 연필 여섯 자루가 아래에서 솟는다. 왼쪽이 짧고 오른쪽이 길다
const pencils = `${U}
vec2 one(vec3 p,float body,float turn){ p.xz*=rot(turn); float y=-p.y,rho=length(p.xz); vec2 h=abs(p.xz); float hex=max(h.x*.866+h.y*.5,h.y)-.5; float cone=(rho-(y+1.18)*.40)*.92; float b=smax(hex,cone,.02); return vec2(b,cone>hex-.012?(y<-.78?body:0.):body); }
vec2 map(vec3 p){ vec2 d=vec2(1e3,0.);
 for(int i=0;i<6;i++){ float f=float(i); vec3 q=p-vec3(-2.95+1.18*f,i==0?-1.55:i==1?-.35:i==2?.05:i==3?1.15:i==4?1.6:2.75,mod(f,2.)*-.35); q.xy*=rot(i==0?.05:i==1?-.045:i==2?.03:i==3?-.03:i==4?.04:-.035); d=U(d,one(q,mod(f,2.)+1.,.2+f*.37)); }
 return d; }
${paints([PALE, TEAL, RED])}`;

const flat = { film: 0, exposure: 1, spp: 400, far: 24, step: 0.8 };
export default {
  'duo-horn': { ...flat, w: 1200, h: 1000, cut: true, cam: [0, 0, 10], at: [-0.25, 0.1, 0], fov: 28, quality: 0.6, glsl: angles(-0.85, -0.12, -0.1)(horn) + lamp('-.3,.9,.6'), post: press() },
  'duo-drum': { ...flat, w: 1600, h: 900, cam: [-.4, 1.2, 12], at: [-1.75, .95, 0], fov: 25, quality: 0.6, glsl: drum + lamp('-.6,.9,.5'), post: press({ wide: 1600, line: 11, dot: 12 }) },
  'duo-chair': { ...flat, w: 1000, h: 1200, cam: [0, 3.4, 12], at: [0, 2.3, 0], fov: 28.5, quality: 0.6, glsl: chair + lamp('-.5,.95,.45', 9, 0.25, 0.25), post: press({ wide: 1000 }) },
  'duo-ball': { ...flat, w: 1000, h: 1125, cam: [0, 2.6, 9], at: [0, 0, 0], fov: 33, quality: 0.6, glsl: ball + lamp('-.6,.8,.5'), post: press({ wide: 1000 }) },
  'duo-pot': { ...flat, w: 1000, h: 1125, cam: [0, 2.6, 10], at: [0, 1.2, 0], fov: 32, quality: 0.6, step: 0.7, glsl: pot + lamp('-.6,.8,.6'), post: press({ wide: 1000 }) },
  'duo-clock': { ...flat, w: 1100, h: 1200, cut: true, cam: [0, .3, 12], at: [0, .42, 0], fov: 27, quality: 0.6, step: 0.7, glsl: clock + lamp('-.6,.8,.6'), post: press({ wide: 1100 }) },
  'duo-pencils': { ...flat, w: 1100, h: 1200, cut: true, cam: [0, 0, 16], at: [0, -.1, 0], fov: 29, quality: 0.6, glsl: pencils + lamp('-.8,.6,.5'), post: press({ wide: 1100 }) },
  'duo-point': { ...flat, w: 1200, h: 660, cut: true, cam: [0, 0, 10], at: [0.4, 0, 0], fov: 20, quality: 0.6, glsl: point.replace('PZ', '.06').replace('PY', '.2') + lamp('-.55,.85,.12', 9, 0.22), post: press() },
  'duo-hands': { ...flat, w: 1600, h: 800, cut: true, cam: [0, 0, 12], at: [0, -0.1, 0], fov: 22.5, quality: 0.6, glsl: hands + lamp('-.9,.55,.2', 9, 0.22), post: press({ wide: 1600, line: 10, dot: 11 }) },
};
