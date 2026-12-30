// '운동장 한 바퀴'(app/decks/field.js)의 그림: 맑은 날 운동장의 트랙과 운동회 물건들.
// 햇빛은 재질을 칠할 때 해 쪽으로 한 번 더 가 보고 더한다(그림자가 또렷하고 잡티가 적다).
const LIB = `
float march(vec3 ro,vec3 rd,float sgn,out float id);
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float sunny(vec3 p,vec3 n,vec3 L,float r){ float z=rnd()*2.-1.,a=rnd()*6.2831853; vec3 d=normalize(normalize(L)+r*sqrt(rnd())*vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z)); float c=dot(n,d),id; if(c<=0.)return 0.; return march(p+n*.006,d,1.,id)<0.?c:0.; }
M lit(M m,vec3 p,vec3 n,vec3 L,vec3 k,float r){ m.emit=m.c*k*sunny(p,n,L,r); return m; }
`;
// 잡티 지우기: 둘레에서 닮은 무늬를 찾아 고르게 섞는다
const post = `vec4 post(vec4 c,vec2 px){ vec3 a=vec3(0); float s=0.; for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){ vec2 o=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+o+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 v=img(px+o); float w=exp(-max(d/9.-.0006,0.)/.0008)*v.a; a+=w*v.rgb; s+=w; } return vec4(s>0.?a/s:c.rgb,c.a); }`;
/** 반들거리는 면에 남는 알갱이까지 고르는 조금 더 센 다듬기 */
const smooth = post.replace('.0006', '.0022').replace('.0008', '.0024');
/** 맨 아랫줄을 구석의 색으로 되돌린다. 긴 장에서 그림 아래에 같은 색 바탕이 이어진다 */
const melt = smooth.replace('return vec4(s>0.?a/s:c.rgb,c.a); }', 'vec3 k=vec3(0); for(int j=0;j<6;j++)for(int i=0;i<6;i++)k+=img(vec2(i,j)*3.+4.).rgb/36.; return vec4(mix(s>0.?a/s:c.rgb,k,smoothstep(.1,.01,px.y/R.y)),c.a); }');

// 표지: 바닥 가까이에서 본 트랙과 떠오른 바통. 하늘은 비워 두어 큰 글자가 지평선 뒤에 선다
const track = { post, cut: true, w: 1600, h: 900, cam: [0, 2.0, 9.4], at: [0, 2.08, 0], fov: 42, apert: .07, focus: 8.2, far: 130, step: 1, film: .5, exposure: .7, sat: 1.12, bounces: 5, spp: 420, quality: .8, glsl: `${LIB}
const vec3 L=vec3(-.8,.62,.3);
vec3 G(vec3 p){ p.y-=2.; p.xy*=rot(-.087); p.y+=2.; return p; }
vec2 lane(vec3 q){ return rot(.5)*(q.xz-vec2(0,9.4)); }
float tube(vec3 p){ vec2 d=vec2(abs(length(p.xz)-.36)-.035,abs(p.y)-2.45); return min(max(d.x,d.y),0.)+length(max(d,0.))-.015; }
vec3 B(vec3 p){ p-=vec3(3.1,3.05,1.7); p.xy*=rot(.86); p.yz*=rot(-1.); return p; }
vec2 map(vec3 p){ vec3 q=G(p); float far=length(q.xz-vec2(0,9.4)); float g=q.y+.014*vn(q.xz*24.)*smoothstep(20.,4.,far);
 return U(vec2(g,0.),vec2(tube(B(p)),1.)); }
M mat(float id,vec3 p,vec3 n){ if(id<.5){ vec3 q=G(p); vec2 l=lane(q); float s=vn(q.xz*31.)*.6+vn(q.xz*70.)*.4; vec3 c=mix(srgb(146.,30.,10.),srgb(212.,64.,24.),smoothstep(.2,.8,s)); c*=.86+.28*fbm(q.xz*.5);
   float x=mod(l.x+2.5,7.2)-3.6; float w=smoothstep(.03,-.03,abs(x)-.27+.05*(vn(q.xz*12.)-.5)); c=mix(c,srgb(248.,244.,234.)*(.84+.16*s),w);
   if(l.x>22.5)c=mix(srgb(24.,104.,40.),srgb(70.,156.,56.),vn(q.xz*3.));
   return lit(mk(c,.95),p,n,L,vec3(1.,.9,.74)*2.0,.03); }
 vec3 b=B(p); vec3 c=srgb(22.,150.,78.); float e=abs(b.y); if(e>1.72)c=srgb(250.,248.,240.); if(length(b.xz)<.345)c*=.6; M m=mk(c,.14); m.coat=1.; return lit(m,p,n,L,vec3(1.,.9,.74)*2.1,.03); }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.75,.88,1.),vec3(.22,.48,.95),smoothstep(-.05,.6,rd.y))*.85; if(rd.y<-.02)c=vec3(.5,.2,.1)*.6; c+=vec3(1.,.95,.85)*9.*soft(rd,L,.16,.05); c+=vec3(1.)*2.*soft(rd,vec3(.3,.5,.9),.25,.05); return c; }` };

// 만국기 그림자 한 줄: 시작점 o, 방향 ang(아래로 도는 각), 처진 정도 sag, 깃발 사이 w, 번짐 blur
const bunting = `float bunting(vec2 p,vec2 o,float ang,float sag,float w,float blur){ vec2 q=rot(ang)*(p-o); float L=92.,t=q.x/L; if(t<-.05||t>1.05)return 0.; float y=-sag*4.*t*(1.-t); float line=smoothstep(.16+blur,.03,abs(q.y-y));
  float c=floor(q.x/w),f=q.x-(c+.5)*w,yy=-(q.y-y); f+=yy*(.3+.16*sin(c*2.3+1.)); f+=.22*sin(yy*.9+c*1.7); float h=w*.74; float flag=smoothstep(blur,-blur,abs(f)-w*.38)*smoothstep(-blur,blur,yy)*smoothstep(blur,-blur,yy-h-.35*sin(f*1.1+c*2.));
  return max(line,flag); }`;
// 하루 순서: 위에서 내려다본 트랙의 굽은 곳. 곧은 레인 일곱 줄에 시각과 종목을 적는다. 만국기 그림자가 비스듬히 지난다
// 좌표는 장의 너비를 100 으로 본 값(왼쪽 위가 0, 0). 안쪽 줄은 y 12, 레인 하나의 너비는 6.3 (app/decks/field.js 의 LANE 과 같다)
const curve = { flat: true, w: 1600, h: 900, film: .3, exposure: .9, sat: 1.04, spp: 64, quality: .74, glsl: `
${bunting}
vec4 paint(vec2 p0,vec2 uv){ vec2 P=vec2(uv.x*100.,(1.-uv.y)*56.25); vec2 C=vec2(58.,-7.); float rho=P.x<C.x?P.y-C.y:length(P-C); float along=P.x<C.x?P.x:C.x+atan(P.x-C.x,P.y-C.y)*rho;
  float g=vn(P*5.2)*.5+vn(P*11.)*.5, e=.1; float gx=vn((P+vec2(e,e))*5.2)*.5+vn((P+vec2(e,e))*11.)*.5; float relief=(g-gx);
  vec3 tr=mix(srgb(184.,48.,18.),srgb(214.,74.,34.),fbm(P*.12)); tr*=1.+relief*.85+(g-.5)*.18;
  float strip=mod(floor((P.x*.86+P.y*.5)/7.5),2.); float bl=vn(vec2(P.x*4.,P.y*1.6)*1.7),bl2=vn(vec2(P.x*9.,P.y*3.)*1.3);
  vec3 gr=mix(srgb(20.,104.,48.),srgb(34.,128.,56.),strip); gr*=.72+.36*bl+.24*bl2;
  float u=(rho-19.)/6.3; vec3 c=u<0.?gr:tr;
  float k=abs(u-floor(u+.5))*6.3; float lw=.3; float wear=.05*(vn(P*3.)-.5); float ln=u>-.5&&u<7.5?smoothstep(.05,-.05,k-lw+wear):0.; vec3 wh=srgb(246.,240.,228.)*(.9+.12*g+relief*.5); 
  c=mix(c,wh,ln);
  c*=mix(1.12,.86,smoothstep(0.,110.,P.x*.6+P.y));
  float sh=max(bunting(P,vec2(105.,-14.),2.12,3.4,8.4,.16),bunting(P,vec2(134.,-2.),2.2,3.,8.4,.24)); 
  c=mix(c,c*vec3(.3,.32,.46),sh*.86);
  return vec4(c,1.); }` };

// 종목 소개: 화면을 가로지르는 굵은 줄다리기 밧줄. 세 가닥을 꼬고 오른쪽 위에 주황 천을 묶었다
const rope = { post, w: 1600, h: 900, cam: [0, 0, 18], at: [0, 0, 0], fov: 24, apert: .1, focus: 16.6, film: .5, exposure: 1, sat: 1.08, bounces: 6, spp: 180, quality: .8, step: .8, glsl: `${LIB}
const vec3 L=vec3(-.55,.75,.62); const float R0=.56,SR=.62,TW=.92;
vec3 A(vec3 p){ p-=vec3(.2,.1,.0); p.xy*=rot(-.46); p.y-=.0005*p.x*p.x*p.x; return p; }
vec3 strand(vec3 q){ float best=1e5; vec3 o=vec3(0); for(int i=0;i<3;i++){ float a=q.x*TW+float(i)*2.0943951; vec2 d=q.yz-R0*vec2(cos(a),sin(a)); float l=length(d); if(l<best){ best=l; o=vec3(l,atan(d.y,d.x)-a,float(i)); } } return o; }
float ropeD(vec3 q){ vec3 s=strand(q); float yarn=.022*abs(sin(s.y*4.5-q.x*5.2)); return (s.x-SR+.02-yarn)*.78; }
float cloth(vec3 q){ float a=atan(q.y,q.z),rh=length(q.yz); float w=.62+.09*sin(a*2.+1.); float d=max(abs(rh-1.22-.045*sin(q.x*15.+a*2.)-.05*sin(a*3.))-.06,abs(q.x)-w); return d*.6; }
float tail(vec3 q,vec3 o,float a,float len){ q-=o; q.xy*=rot(a); float t=clamp(-q.y/len,0.,1.); q.z+=-.22*sin(t*4.)-.1*sin(q.x*7.+t*3.); q.x*=1.-.28*t; return (sdBox(q-vec3(0,-len*.5,0),vec3(.42,len*.5,.035),.03))*.7; }
vec2 map(vec3 p){ vec2 d=vec2(p.z+1.42,0.); vec3 q=A(p); if(length(q.yz)<1.7)d=U(d,vec2(ropeD(q),1.)); else d=U(d,vec2(length(q.yz)-1.45,1.)); vec3 r=q; r.x-=3.1; d=U(d,vec2(cloth(r),2.)); d=U(d,vec2(length((r-vec3(.1,-.35,1.32))/vec3(.42,.36,.3))*.3-.3,2.));
 d=U(d,vec2(tail(r,vec3(-.1,-.4,1.38),.7,1.5),2.)); d=U(d,vec2(tail(r,vec3(.2,-.4,1.34),.05,1.3),2.)); return d; }
M mat(float id,vec3 p,vec3 n){ if(id<.5){ vec3 c=srgb(10.,96.,50.); c*=.92+.14*vn(p.xy*21.)+.05*vn(p.xy*60.); return lit(mk(c,.95),p,n,L,vec3(1.,.93,.8)*1.9,.05); }
 if(id<1.5){ vec3 q=A(p); vec3 s=strand(q); vec3 c=mix(srgb(168.,132.,84.),srgb(236.,214.,170.),smoothstep(0.,1.,abs(sin(s.y*4.5-q.x*5.2)))); c*=.84+.26*vn(vec2(s.y*16.-q.x*20.,q.x*3.)); return lit(mk(c,.9),p,n,L,vec3(1.,.93,.8)*1.9,.05); }
 vec3 c=srgb(236.,70.,24.); c*=.92+.12*vn(p.xy*34.); return lit(mk(c,.8),p,n,L,vec3(1.,.93,.8)*1.9,.05); }
vec3 sky(vec3 rd){ return mix(vec3(.42,.5,.55),vec3(.8,.9,1.),smoothstep(-.4,.8,rd.y+rd.z*.4))*.62; }` };

// 종목 소개의 세로 모양: 같은 밧줄을 멀리서 보아 매듭이 온전히 들어온다. 왼쪽 위와 아래는 글 자리로 비운다
const ropeTall = { ...rope, w: 1000, h: 1400, cam: [0, 0, 34], focus: 32.6, far: 60, fov: 24, glsl: rope.glsl.replace('p-=vec3(.2,.1,.0); p.xy*=rot(-.46);', 'p-=vec3(0.,.8,.0); p.xy*=rot(-.61);').replace('r.x-=3.1;', 'r.x-=1.5;') };

// 안전 약속: 하늘색 바닥에 놓인 주황 호루라기. 두 색으로 꼰 목줄이 화면 밖으로 이어진다
const whistle = { post: melt, w: 1600, h: 900, cam: [-.2, 7.6, 15.4], at: [.05, .55, 0], fov: 21.5, apert: .13, focus: 15.6, film: .45, exposure: 1, sat: 1.06, bounces: 6, spp: 420, quality: .82, glsl: `${LIB}
const vec3 L=vec3(-.4,.8,.62);
vec3 W(vec3 p){ p-=vec3(1.75,.86,.1); p.xz*=rot(.62); p.xy*=rot(-.1); return p; }
float body(vec3 q){ float cyl=sdCyl(q.xzy,1.42,.86,.16); vec3 m=q-vec3(-1.9,.88,0); float t=clamp((-q.x-.6)/2.6,0.,1.); float mo=sdBox(m,vec3(1.75,mix(.54,.36,t),mix(.86,.72,t)),.14)*.95; float d=smin(cyl,mo,.18);
 d=smax(d,-sdBox(q-vec3(-.98,1.35,0),vec3(.34,.62,.6),.05),.06); d=smax(d,-sdBox(q-vec3(-3.1,.92,0),vec3(1.7,.17,.5),.06),.05);
 vec2 c=vec2(length(q.xy),abs(q.z)-.86); d=smax(d,-(length(c-vec2(1.02,.03))-.075),.05); d=smin(d,length(vec2(length(q.xy)-.52,abs(q.z)-.84))-.06,.06); return d; }
vec3 bez(vec3 a,vec3 b,vec3 c,vec3 d,float t){ float u=1.-t; return a*u*u*u+b*3.*u*u*t+c*3.*u*t*t+d*t*t*t; }
vec3 path(float t){ return t<1.?bez(vec3(3.42,1.3,-1.07),vec3(4.5,-1.1,-1.6),vec3(5.3,-.47,.5),vec3(4.3,-.46,1.6),t):bez(vec3(4.3,-.46,1.6),vec3(3.4,-.45,2.6),vec3(4.9,-.46,3.7),vec3(9.5,-.46,1.5),t-1.); }
vec2 cord(vec3 p){ float best=1e5,bt=0.; vec3 a=path(0.); for(int i=1;i<=22;i++){ vec3 b=path(float(i)/11.); vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.),l=length(pa-ba*h); if(l<best){ best=l; bt=float(i)-1.+h; } a=b; } return vec2(best,bt); }
// 끈의 줄무늬: 끈을 따라간 길이와 끈을 두른 각도로 정해 꺾이는 곳에서도 이어진다
float twist(vec3 p){ float best=1e5,run=0.,at=0.; vec3 a=path(0.),c=a,T=vec3(1,0,0); for(int i=1;i<=64;i++){ vec3 b=path(float(i)/32.); vec3 pa=p-a,ba=b-a; float len=length(ba),h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.),l=length(pa-ba*h); if(l<best){ best=l; at=run+h*len; c=a+ba*h; T=ba/len; } run+=len; a=b; } vec3 N=normalize(cross(T,vec3(0,1,0))),B=cross(T,N),v=p-c; return sin(at*5.4+atan(dot(v,B),dot(v,N))); }
vec2 map(vec3 p){ vec2 d=vec2(p.y+.62,0.); float b=length(p-vec3(1.2,1.1,.3))-3.9; if(b>.5)d=U(d,vec2(b,1.)); else { vec3 q=W(p); d=U(d,vec2(body(q)*.9,1.)); d=U(d,vec2(length(q-vec3(-.62,.42,.05))-.56,3.));
 vec3 r=q-vec3(1.7,.35,0); d=U(d,vec2(length(vec2(length(r.xz)-.36,r.y))-.1,1.)); }
 float e=max(max(2.9-p.x,p.y-1.6),-p.z-2.); if(e>.4)d=U(d,vec2(e,4.)); else d=U(d,vec2(cord(p).x-.15,4.));
 return d; }
M mat(float id,vec3 p,vec3 n){ if(id<.5){ vec3 c=srgb(34.,134.,220.); return lit(mk(c,.95),p,n,L,vec3(1.,.93,.8)*1.7,.03); } if(id<1.5){ M m=mk(srgb(238.,66.,16.),.16); m.coat=.55; return lit(m,p,n,L,vec3(1.,.93,.8)*1.7,.03); } if(id<3.5)return lit(mk(srgb(214.,160.,100.)*(.7+.5*vn(p.xy*18.)),.9),p,n,L,vec3(1.6),.03);
 float k=twist(p); return lit(mk(k>0.?srgb(246.,244.,236.):srgb(14.,40.,92.),.8),p,n,L,vec3(1.,.93,.8)*1.7,.03); }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(120.,180.,230.),srgb(236.,244.,255.),smoothstep(-.2,.7,rd.y))*.62; c+=vec3(1.,.97,.92)*2.8*soft(rd,vec3(-.35,.75,-.75),.36,.06); return c; }` };

// 점수판: 고리에 걸어 넘기는 숫자판. 숫자는 틀에서 글로 얹는다. 판의 자리는 app/decks/field.js 의 score 와 같다
const board = { post: smooth, cut: true, w: 1600, h: 860, cam: [0, .6, 30], at: [0, -.05, 0], fov: 12.6, film: .4, exposure: 1.02, sat: 1.08, bounces: 6, spp: 640, quality: .84, glsl: `${LIB}
const vec3 L=vec3(-.62,.95,.62);
float card(vec3 p,float i){ p.y-=2.0; p.yz*=rot(-.022*i-.01); p.z-=.05+.035*i; p.x+=.03*sin(i*2.7); return sdBox(p-vec3(0,-2.05-.055*(5.-i),0),vec3(2.5,2.12,.012),.012); }
float hole(vec3 p){ return length(vec2(abs(p.x)-1.45,p.y-1.78)); }
float ring(vec3 p){ return length(vec2(length(p.yz)-.36,p.x))-.06; }
vec2 map(vec3 p){ vec2 d=vec2(sdBox(p-vec3(0,-.02,-.2),vec3(5.75,3.0,.2),.16),0.); d=U(d,vec2(sdBox(p-vec3(0,2.62,.02),vec3(5.75,.36,.3),.14),0.));
 vec3 q=p; float s=q.x<0.?-1.:1.; q.x=abs(q.x)-2.78; for(int i=0;i<6;i++){ d=U(d,vec2(card(q,float(i)),s<0.?1.:2.)); }
 vec3 r=q; r.x=abs(r.x)-1.45; r-=vec3(0,2.12,.2); d=U(d,vec2(ring(r),3.)); return d; }
M mat(float id,vec3 p,vec3 n){ vec3 k=vec3(1.,.95,.86)*1.5; if(id<.5){ M m=mk(srgb(222.,62.,18.)*(.95+.08*vn(p.xy*3.)),.3); m.coat=1.; return lit(m,p,n,L,k,.06); } if(id<1.5){ vec3 q=p; q.x=abs(q.x)-2.78; float h=smoothstep(.12,.14,hole(q)); return lit(mk(srgb(16.,58.,184.)*mix(.12,1.,h),.6),p,n,L,k,.06); } if(id<2.5){ vec3 q=p; q.x=abs(q.x)-2.78; float h=smoothstep(.12,.14,hole(q)); return lit(mk(srgb(244.,241.,232.)*mix(.12,1.,h),.6),p,n,L,k*.8,.06); } M m=mk(vec3(.95),.12); m.metal=1.; return m; }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.4,.45,.5),vec3(.85,.92,1.),smoothstep(-.3,.7,rd.y))*.7; c+=vec3(3.)*soft(rd,vec3(-.5,.6,.7),.3,.05); return c; }` };

// 막대풍선: 부풀려서 두드리는 응원 막대 세 개
const sticks = { post: smooth, cut: true, w: 1100, h: 1200, cam: [0, 0, 26], at: [0, 0, 0], fov: 22, film: .4, exposure: 1.02, sat: 1.08, bounces: 7, spp: 1000, quality: .84, step: .8, glsl: `${LIB}
const vec3 L=vec3(-.6,.7,.6);
float stick(vec3 p,float ln,float r){ float t=smoothstep(ln-1.5,ln,abs(p.y)); float rx=mix(r,r*1.5,t),rz=mix(r,.05,t*(2.-t)); float w=.05*sin(p.x*13.+sin(p.y*2.))*t*(1.-t)*3.+.02*sin(p.y*3.1+p.x*2.); vec2 q=vec2(p.x/rx,(p.z+w)/rz); float l=length(q),g=length(vec2(q.x/rx,q.y/rz)); float d=l*(l-1.)/max(g,.001); return max(d,abs(p.y)-ln)*.55; }
vec3 P(vec3 p,vec3 o,float a,float b){ p-=o; p.xy*=rot(a); p.yz*=rot(b); return p; }
vec2 map(vec3 p){ vec2 d=vec2(stick(P(p,vec3(2.1,-1.5,-1.2),-.16,.1),5.4,.98),1.); d=U(d,vec2(stick(P(p,vec3(-.1,-1.3,.9),.42,-.1),5.4,.98),2.)); d=U(d,vec2(stick(P(p,vec3(1.2,-3.6,2.7),.98,-.05),5.,.98),3.)); return d; }
M mat(float id,vec3 p,vec3 n){ vec3 c=id<1.5?srgb(248.,248.,246.):id<2.5?srgb(24.,84.,212.):srgb(20.,146.,72.); M m=mk(c,.12); m.coat=1.; m.sss=.5; return lit(m,p,n,L,vec3(1.,.95,.86)*1.5,.05); }
vec3 sky(vec3 rd){ vec3 c=mix(vec3(.35,.5,.8),vec3(.85,.93,1.),smoothstep(-.4,.7,rd.y))*.7; c+=vec3(1.,.97,.92)*5.*soft(rd,vec3(-.8,.5,.55),.26,.03); c+=vec3(1.,.97,.92)*3.*soft(rd,vec3(.9,.3,.4),.18,.03); return c; }` };

// 마무리: 둘로 갈라진 박에서 흰 천이 내려온다. 천은 비워 두고 틀에서 글을 세로로 얹는다
const gourd = { post, cut: true, w: 1100, h: 1300, cam: [0, -.6, 30], at: [0, -2.2, 0], fov: 21, film: .45, exposure: 1, sat: 1.08, bounces: 6, spp: 200, quality: .84, step: .8, glsl: `${LIB}
const vec3 L=vec3(-.6,.7,.65);
float half1(vec3 p,float s,out vec3 q){ q=p-vec3(0,2.5,0); q.xy*=rot(s*-.62); q-=vec3(s*.0,-2.05,0); float d=abs(length(q)-2.1)-.05; return smax(d,-s*q.x+.0,.03); }
float bag(vec3 p,vec3 o,float a,float b){ p-=o; p.xy*=rot(a); p.yz*=rot(b); vec2 q=abs(p.xy),k=clamp(q/.62,0.,1.),ext=.62-.06*(1.-k.yx*k.yx); vec2 e=q-ext,u=clamp(q/ext,0.,1.); float edge=length(max(e,0.))+min(max(e.x,e.y),0.); float puff=pow(max((1.-u.x*u.x*u.x)*(1.-u.y*u.y*u.y),0.),.6); float th=.4*puff+.014*sin(p.x*15.+p.y*7.)*(1.-puff)*puff; return max(edge-.02,(abs(p.z)-th-.014)*.4)*.8; }
float paper(vec3 p,out float hue){ float best=1e5; hue=0.; vec3 g=vec3(1.25,1.15,1.6); vec3 c=floor(p/g); vec3 f=p-(c+.5)*g; if(abs(c.z)>1.)return 1.; vec3 o=(c+.5)*g; if(abs(o.x)<1.9||(o.z>0.&&abs(o.x+.92*o.z)<1.9))return .4; float h=h21(c.xy+c.z*17.3); hue=h21(c.yx*3.1+c.z); if(h>.56||length((p-vec3(0,-2.6,0)).xy/vec2(1.,1.15))>5.||p.y>1.4)return .5; f-=(vec3(h21(c.xy+3.),h21(c.xy+7.),h21(c.xy+11.))-.5)*.5; f.xy*=rot(h*40.); f.yz*=rot(hue*9.); return (sdBox(f,vec3(.15,.11,.008),.004))*.8; }
vec2 map(vec3 p){ vec3 q; vec2 d=vec2(half1(p,1.,q),1.); d=U(d,vec2(half1(p,-1.,q),1.)); d=U(d,vec2(sdCaps(p,vec3(0,2.4,0),vec3(0,9.,0),.07),4.));
 vec3 b=p-vec3(0,-2.9,0); b.z+=.16*sin(b.y*1.15+.6)*smoothstep(4.6,-2.,b.y)+.05*sin(b.x*2.4+b.y*.7); d=U(d,vec2(sdBox(b,vec3(1.16,5.3,.02),.015)*.8,3.));
 d=U(d,vec2(bag(p,vec3(-3.3,-2.6,1.2),.5,.6),5.)); d=U(d,vec2(bag(p,vec3(3.2,-4.9,1.),-.4,.8),6.)); d=U(d,vec2(bag(p,vec3(-2.6,-6.6,1.),.2,-.5),6.)); d=U(d,vec2(bag(p,vec3(3.6,-.9,.6),.9,.3),5.));
 float h; float c=paper(p,h); d=U(d,vec2(c,h<.34?7.:h<.67?8.:9.)); return d; }
M mat(float id,vec3 p,vec3 n){ vec3 k=vec3(1.,.95,.86)*1.6; vec3 c=vec3(.9); if(id<1.5){ vec3 q; float s=half1(p,1.,q)<half1(p,-1.,q)?1.:-1.; half1(p,s,q); float a=atan(q.z,q.x); float g=sin(a*7.); c=length(q)<2.1?srgb(250.,214.,92.):(g>0.?srgb(20.,74.,200.):srgb(248.,246.,240.)); c*=.94+.1*vn(p.xy*20.); }
 else if(id<3.5)c=srgb(250.,248.,242.); else if(id<4.5)c=srgb(230.,214.,180.); else if(id<5.5)c=srgb(24.,80.,206.); else if(id<6.5)c=srgb(248.,246.,240.); else if(id<7.5)c=srgb(255.,206.,40.); else if(id<8.5)c=srgb(250.,248.,242.); else c=srgb(30.,130.,220.);
 return lit(mk(c,.85),p,n,L,k,.05); }
vec3 sky(vec3 rd){ return mix(vec3(.6,.4,.3),vec3(.8,.9,1.),smoothstep(-.5,.6,rd.y))*.66; }` };

// 응원 구호: 잔디 위에 비스듬히 그은 굵은 흰 줄과 만국기 그림자. 글과 쓰는 칸이 위에 올라가므로 어둡고 고르게 둔다
const lawn = { flat: true, w: 1600, h: 900, film: .3, exposure: 1, sat: 1.04, spp: 64, quality: .72, glsl: `
${bunting}
vec4 paint(vec2 p0,vec2 uv){ vec2 P=vec2(uv.x*100.,(1.-uv.y)*56.25); float strip=mod(floor((P.x*.42+P.y)/11.),2.); float bl=vn(rot(.4)*P*vec2(5.,1.9)),bl2=vn(rot(-.5)*P*vec2(11.,3.6)),bl3=vn(P*vec2(19.,7.));
  vec3 c=mix(srgb(12.,92.,44.),srgb(22.,112.,52.),strip); c*=.62+.34*bl+.26*bl2+.2*bl3; vec2 g=P-vec2(105.,63.); float k=abs(length(g)-26.)-1.5; float chalk=smoothstep(.35,-.35,k+1.1*(vn(P*2.4)-.5)+.8*(bl2-.5)); c=mix(c,srgb(240.,238.,228.)*(.72+.3*bl2+.12*bl3),chalk*.94);
  float sh=max(bunting(P,vec2(112.,8.),2.62,3.,10.,.3),bunting(P,vec2(96.,-22.),2.56,3.,10.,.22)); c=mix(c,c*vec3(.34,.36,.5),sh*.8); c*=mix(1.12,.84,smoothstep(0.,110.,P.x*.5+P.y)); return vec4(c,1.); }` };

export default { 'field-track': track, 'field-curve': curve, 'field-rope': rope, 'field-tall-rope': ropeTall, 'field-whistle': whistle, 'field-board': board, 'field-sticks': sticks, 'field-gourd': gourd, 'field-lawn': lawn };
