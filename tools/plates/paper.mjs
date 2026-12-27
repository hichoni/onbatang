// 종이 산책: 두꺼운 색종이를 오려 겹겹이 쌓은 숲과 산. 겹마다 진짜 그림자가 진다.
// 장면은 z 가 앞(보는 쪽)이고, 종이 한 장은 (평면 모양의 거리, 높이 z) 로 적는다.
const LIB = `
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// 종이 한 장: 모양의 거리 d2, 종이 가운데부터의 높이 z, 두께의 반 h, 가장자리가 말려 올라간 높이 curl
float sheet(float d2,float z,float h,float curl){ float k=smoothstep(-.5,.02,d2); return extr(d2,z-curl*k*k,h,.006)*.86; }
// 가까이 있을 때만 셈한다(멀면 그 종이는 답이 될 수 없다)
#define LAY(Z) if(abs(p.z-(Z))-.17<d.x)
float wav(float x,float s,float f){ return sin(x*f+s)+.5*sin(x*f*2.27+s*1.7)+.22*sin(x*f*5.1+s*2.9); }
float ves(vec2 p,float r,float d){ p=abs(p); float b=sqrt(r*r-d*d); return ((p.y-b)*d>p.x*b)?length(p-vec2(0,b)):length(p-vec2(-d,0))-r; }
// 뾰족한 잎: 길이의 반 l, 너비의 반 w
vec2 map(vec3 p);
float leaf(vec2 p,float l,float w){ float d=(l*l-w*w)/(2.*w); return ves(p,d+w,d); }
float tri(vec2 p,float w,float h){ return max(-p.y,dot(vec2(abs(p.x),p.y-h),normalize(vec2(h,w)))); }
float seg(vec2 p,vec2 a,vec2 b,float r1,float r2){ vec2 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
// 전나무: 세모 네 개를 포갠다. 밑동이 원점
float fir(vec2 p,float w,float h){ float d=max(abs(p.x)-w*.09,abs(p.y)-h*.2); for(int i=0;i<4;i++){ float t=float(i)*.25; d=min(d,tri(p-vec2(0,h*(.12+t*.74)),w*(1.-t*.72),h*(.42-t*.16))-.012); } return d; }
// 전나무 줄: 칸마다 키가 다르다
float firsIn(vec2 p,float c,float w,float h,float s,float lo,float hi){ float i0=floor(p.x/c),d=1e3; for(int k=-1;k<=1;k++){ float i=i0+float(k),r=h21(vec2(i,s)),r2=h21(vec2(i,s+7.)); if(r2<.16||(i+.5)*c<lo||(i+.5)*c>hi)continue; d=min(d,fir(p-vec2((i+.5+(r2-.5)*.5)*c,0),w*(.75+.5*r),h*(.6+.75*r))); } return d; }
float firs(vec2 p,float c,float w,float h,float s){ return firsIn(p,c,w,h,s,-1e3,1e3); }
float cloud(vec2 p,float s){ p/=s; float d=length(p-vec2(-.95,.12))-.4; d=min(d,length(p-vec2(-.35,.4))-.58); d=min(d,length(p-vec2(.42,.26))-.46); d=min(d,length(p-vec2(1.,.1))-.32); d=max(min(d,max(abs(p.x)-1.05,abs(p.y)-.2)),-p.y-.02); return d*s; }
// 고사리: 줄기를 따라 잎이 짝을 짓는다. 밑이 원점, 위로 자란다
float fern(vec2 p,float h,float bend){ p.x-=bend*p.y*p.y/h; float d=seg(p,vec2(0,-.6),vec2(0,h),.03,.008); float st=h/11.; float i0=clamp(floor(p.y/st),0.,10.); for(int k=-2;k<=1;k++){ float i=clamp(i0+float(k),0.,10.),t=i/11.; float L=h*.21*sin(3.14159*(.14+.84*pow(t,.8))); vec2 q=vec2(abs(p.x),p.y-i*st); q=q*rot(.95-.25*t); q.y-=L; d=min(d,leaf(q,L,L*.24)); } return d; }
vec3 grain(vec3 c,vec3 p,vec3 n,float core){ vec2 q=abs(n.z)>.55?p.xy:vec2(p.x+p.y,p.z*3.); float f=fbm(q*15.),g=fbm(q*38.+4.),g2=fbm(q*38.+4.+vec2(-.35,.42)); float fib=vn(rot(.5)*q*vec2(90.,11.)),fib2=vn(rot(-1.)*q*vec2(110.,13.)); c*=.93+.12*f+.05*(fib*fib2)+(g-g2)*.42; if(abs(n.z)<.62)c=mix(c,vec3(.86,.8,.68),core); return clamp(c,vec3(.004),vec3(.96)); }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(236.,226.,206.),srgb(236.,240.,246.),rd.y*.5+.5)*.34; c+=vec3(.8,.9,1.)*.5*soft(rd,vec3(.8,-.1,.7),.5,.2); return c; }
// 왼쪽 위의 큰 등: 닿은 곳마다 등의 한 점을 골라 곧바로 확인한다(적게 그려도 잡티가 없다)
float open(vec3 p,vec3 l){ float t=.006; for(int i=0;i<56;i++){ vec3 q=p+l*t; if(q.z>2.95)return 1.; float h=map(q).x; if(h<.0006)return 0.; t+=h*.96; } return 1.; }
M paperM(vec3 c,vec3 p,vec3 n){ M m=mk(c,.85); vec3 k=normalize(vec3(-.62,.72,.66)),u=normalize(cross(k,vec3(0,0,1))),v=cross(k,u); float z=mix(1.,cos(.24),rnd()),a=rnd()*6.2831853; vec3 l=normalize(k*z+(u*cos(a)+v*sin(a))*sqrt(1.-z*z)); float g=dot(n,l); if(g>0.)m.emit=c*vec3(1.,.93,.82)*g*open(p+n*.004,l)*1.02; return m; }
`;
const SKY = '244.,229.,203.', SUN = '243.,142.,84.', HALO = '249.,200.,156.', CLOUD = '252.,244.,229.';

// ---------- 표지: 해와 산과 전나무 숲. front 만 남기면 글자 앞에 세울 숲이 된다 ----------
const land = (only) => `${LIB}
vec2 map(vec3 p){ vec2 d=vec2(${only ? '1e3' : 'p.z'},0.); vec2 q=p.xy;
${only ? '' : `
 LAY(.16) d=U(d,vec2(sheet(length(q-vec2(1.75,.62))-1.86,p.z-.16,.022,.03),1.));
 LAY(.42) d=U(d,vec2(sheet(length(q-vec2(1.75,.62))-1.32,p.z-.42,.022,.03),2.));
 LAY(.72){ float c=min(cloud(q-vec2(3.12,1.),.66),cloud(q-vec2(1.62,-.3),.42)); d=U(d,vec2(sheet(c,p.z-.72,.02,.04),3.)); }
 LAY(.98) d=U(d,vec2(sheet((q.y+.62-.36*wav(q.x,.6,.95)-.16*q.x)*.8,p.z-.98,.022,.05),4.));
 LAY(1.26) d=U(d,vec2(sheet((q.y+.98-.3*wav(q.x,3.3,1.05)+.05*q.x)*.8,p.z-1.26,.022,.05),5.));
 LAY(1.54){ float g=q.y+1.32-.2*wav(q.x,5.1,1.2); d=U(d,vec2(sheet(min(g*.85,firs(vec2(q.x,g+.1),.3,.13,.54,3.)),p.z-1.54,.022,.03),6.)); }`}
 LAY(1.86){ float g=q.y+1.78-.2*wav(q.x,2.2,.8)-.03*q.x*q.x; d=U(d,vec2(sheet(min(g*.85,firs(vec2(q.x+.1,g+.17),.52,.24,1.02,11.)),p.z-1.86,.024,.03),7.)); }
 LAY(2.2){ float g=q.y+2.2-.1*wav(q.x,4.,.9)-.045*q.x*q.x; float t=min(fir(q-vec2(-3.62,-2.),.52,2.35),fir(q-vec2(-2.9,-2.1),.36,1.25)); t=min(t,fir(q-vec2(3.7,-2.),.56,2.55)); t=min(t,fir(q-vec2(2.95,-2.1),.38,1.45)); t=min(t,fir(q-vec2(-1.62,-2.25),.34,1.3)); d=U(d,vec2(sheet(min(g*.85,t),p.z-2.2,.026,.03),8.)); }
 LAY(2.56){ float g=q.y+2.42-.09*wav(q.x,1.,1.3)-.02*q.x*q.x; vec2 a=(q-vec2(-3.1,-2.35))*rot(.3),b=(q-vec2(2.5,-2.4))*rot(-.35),e=(q-vec2(-2.3,-2.4))*rot(-.25); float t=min(fern(a,1.35,-.2),min(fern(b,1.25,.22),fern(e,.95,.2))); t=min(t,fern((q-vec2(3.3,-2.4))*rot(-.05),1.05,.15)); d=U(d,vec2(sheet(min(g*.85,t),p.z-2.56,.024,.05),9.)); }
 return d; }
M mat(float id,vec3 p,vec3 n){ vec3 c=srgb(${SKY}); if(id==1.)c=srgb(${HALO}); if(id==2.)c=srgb(${SUN}); if(id==3.)c=srgb(${CLOUD}); if(id==4.)c=srgb(190.,199.,160.); if(id==5.)c=srgb(148.,166.,112.); if(id==6.)c=srgb(98.,128.,76.); if(id==7.)c=srgb(52.,97.,68.); if(id==8.)c=srgb(27.,68.,51.); if(id==9.)c=srgb(122.,142.,64.); return paperM(grain(c,p,n,.3),p,n); }`;

const END = (cases, core = '.3', more = '') => `
M mat(float id,vec3 p,vec3 n){ vec3 c=srgb(${SKY}); ${cases} M m=paperM(grain(c,p,n,${core}),p,n); ${more} return m; }`;
const colors = (list) => list.map((c, i) => `if(id==${i + 1}.)c=srgb(${c.map((v) => `${v}.`).join(',')});`).join(' ');

// ---------- 골짜기: 냇물이 굽이쳐 내려오고 왜가리가 서 있다(세로 그림. 위는 하늘) ----------
const valley = `${LIB}
float river(float y){ return .62*sin(y*1.35+.5)*(.35+.3*(1.-y)*.6)+.1; }
float heron(vec2 p){ float d=leaf((p-vec2(0,.02))*rot(1.12),.42,.15); d=min(d,seg(p,vec2(.2,.12),vec2(.36,.34),.075,.05)); d=min(d,seg(p,vec2(.36,.34),vec2(.25,.55),.05,.04)); d=min(d,seg(p,vec2(.25,.55),vec2(.36,.74),.04,.05)); d=min(d,leaf((p-vec2(.52,.74))*rot(1.62),.2,.032)); d=min(d,seg(p,vec2(-.02,-.08),vec2(-.05,-.62),.018,.014)); d=min(d,seg(p,vec2(.1,-.05),vec2(.12,-.62),.018,.014)); return d; }
float bank(vec2 q,float s,float top,float w,float ph){ float e=s*(q.x-river(q.y))-w+.1*sin(q.y*3.4+ph); float t=q.y-top-.17*wav(q.x,ph,1.1)-s*.42*(q.x); return smax(-e,t,.4)*.7; }
vec2 map(vec3 p){ vec2 d=vec2(p.z,0.); vec2 q=p.xy;
 LAY(.2) d=U(d,vec2(sheet(length(q-vec2(-.75,.95))-.92,p.z-.2,.022,.03),2.));
 LAY(.44) d=U(d,vec2(sheet((q.y-.62-.34*wav(q.x,.9,1.1)-.1*q.x)*.8,p.z-.44,.022,.05),3.));
 LAY(.68) d=U(d,vec2(sheet((q.y-.2-.24*wav(q.x,3.9,1.3)+.12*q.x)*.8,p.z-.68,.022,.05),4.));
 LAY(.9) d=U(d,vec2(sheet((q.y+.12-.03*wav(q.x,1.,2.))*.9,p.z-.9,.02,.02),1.));
 LAY(1.16){ vec2 g=vec2(q.x,q.y-.12-.17*wav(q.x,1.,1.1)-.42*q.x); float t=bank(q,1.,-.02,.16,1.); t=min(t,firsIn(g+vec2(0,.05),.24,.11,.46,5.,.4,9.)); d=U(d,vec2(sheet(t,p.z-1.16,.022,.03),5.)); }
 LAY(1.42){ vec2 g=vec2(q.x,q.y+.46-.17*wav(q.x,2.6,1.1)+.42*q.x); float t=bank(q,-1.,-.42,.2,2.6); t=min(t,firsIn(g+vec2(0,.1),.36,.17,.72,9.,-9.,-.75)); d=U(d,vec2(sheet(t,p.z-1.42,.022,.03),6.)); }
 LAY(1.7){ float t=bank(q,1.,-1.02,.33,4.4); d=U(d,vec2(sheet(min(t,min(fir(q-vec2(1.72,-.62),.36,1.45),fir(q-vec2(1.12,-.86),.26,.95))),p.z-1.7,.024,.03),7.)); }
 LAY(1.86) d=U(d,vec2(sheet(heron(q-vec2(-.12,-1.46)),p.z-1.86,.016,.02),10.));
 LAY(2.02){ float t=bank(q,-1.,-1.75,.5,.4); d=U(d,vec2(sheet(min(t,min(fir(q-vec2(-1.9,-1.75),.52,2.35),fir(q-vec2(-1.2,-1.95),.36,1.5))),p.z-2.02,.024,.03),8.)); }
 LAY(2.36){ float g=q.y+2.72-.09*wav(q.x,1.,1.3)-.07*q.x*q.x; float t=min(fern((q-vec2(1.6,-2.7))*rot(-.28),1.5,.25),fern((q-vec2(-1.15,-2.8))*rot(.2),1.1,-.2)); t=min(t,fern((q-vec2(.75,-2.75))*rot(.12),.95,-.15)); d=U(d,vec2(sheet(min(g*.85,t),p.z-2.36,.024,.05),9.)); }
 return d; }${END(colors([[150, 190, 176], [243, 142, 84], [196, 203, 166], [156, 173, 122], [112, 141, 88], [72, 114, 74], [44, 88, 63], [25, 63, 48], [134, 152, 70], [252, 246, 232]]), '.3', 'if(id==1.)m.emit+=m.c*.24; if(id==10.)m.emit+=m.c*.06;')}`;

// ---------- 숲의 구멍: 앞은 짙고 넓은 종이, 안으로 갈수록 밝다. 글은 왼쪽 넓은 색면에 ----------
const tunnel = `${LIB}
float rim(vec2 q,float R,float s,float n,float L){ q-=vec2(1.72,-.05); float a=atan(q.y,q.x),r=length(q); float e=R*(1.+.035*sin(a*3.+s)+.022*sin(a*7.+s*2.1)); float d=(e-r)*.9; if(L>0.){ float c=6.28318/n; float i=floor(a/c+s)+.5; for(int k=-1;k<=1;k++){ float j=i+float(k),b=(j-s)*c,h=h21(vec2(mod(j,n),s)); vec2 o=vec2(cos(b),sin(b))*(e+.05); vec2 v=(q-o)*rot(-(b+1.5708+(h-.5)*1.1)+0.); float l=L*(.65+.6*h); v.y-=l*.8; d=min(d,leaf(v,l,l*.3)); } } return d; }
float fly(vec2 p,float s){ p/=s; float d=leaf(p*rot(1.4),.5,.12); d=min(d,length(p-vec2(.42,.1))-.115); d=min(d,leaf((p-vec2(.58,.1))*rot(1.7),.12,.035)); d=min(d,leaf((p-vec2(-.24,.44))*rot(-.62),.56,.14)); d=min(d,leaf((p-vec2(.14,.45))*rot(-.12),.46,.12)); d=min(d,leaf((p-vec2(-.62,-.06))*rot(1.2),.28,.06)); d=min(d,leaf((p-vec2(-.58,-.16))*rot(.95),.26,.055)); return d*s; }
vec2 map(vec3 p){ vec2 d=vec2(p.z,0.); vec2 q=p.xy;
 LAY(.24) d=U(d,vec2(sheet(length(q-vec2(1.95,.28))-.74,p.z-.24,.022,.03),1.));
 LAY(.46) d=U(d,vec2(sheet((q.y+.42-.16*wav(q.x,.4,1.6))*.85,p.z-.46,.022,.04),2.));
 LAY(.7){ float g=q.y+.72-.1*wav(q.x,2.4,1.7); d=U(d,vec2(sheet(min(g*.85,firs(vec2(q.x,g+.09),.26,.11,.46,4.)),p.z-.7,.022,.03),3.)); }
 LAY(.98) d=U(d,vec2(sheet(rim(q,1.18,1.,12.,.2),p.z-.98,.022,.05),4.));
 LAY(1.2) d=U(d,vec2(sheet(fly(q-vec2(1.38,.1),.66),p.z-1.2,.016,.03),9.));
 LAY(1.42) d=U(d,vec2(sheet(rim(q,1.42,2.3,9.,.34),p.z-1.42,.022,.06),5.));
 LAY(1.8) d=U(d,vec2(sheet(rim(q,1.66,4.1,10.,0.),p.z-1.8,.024,.06),6.));
 LAY(2.16) d=U(d,vec2(sheet(rim(q,1.9,5.6,8.,.5),p.z-2.16,.024,.07),7.));
 LAY(2.6) d=U(d,vec2(sheet(rim(q,2.12,.7,8.,0.),p.z-2.6,.026,.06),8.));
 return d; }${END(colors([[243, 142, 84], [206, 208, 164], [150, 170, 110], [232, 205, 150], [160, 174, 98], [94, 130, 78], [46, 92, 66], [24, 62, 48], [253, 247, 234]]), '.3', 'if(p.z<.9&&n.z>.5)m.emit+=m.c*(id==1.?.75:.42); if(id==9.)m.emit+=m.c*.55; if(id==4.)m.emit+=m.c*.16;')}`;

// ---------- 길 그림: 위에서 내려다본 학교 둘레. 살구색 길, 가운데 학교, 오른쪽 위는 뒷산, 아래는 냇물 ----------
const plan = `${LIB}
float box2(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float loop(vec2 q){ q-=vec2(1.2,.02); q+=.07*vec2(sin(q.y*2.6+1.),sin(q.x*2.1)); return box2(q,vec2(2.02,1.38),.62); }
float hill(vec2 q){ return length((q-vec2(4.1,2.5))*vec2(.72,1.))+.16*sin(q.x*2.2+1.)+.13*sin(q.y*3.1+q.x)+.05*sin(q.x*6.); }
float water(vec2 q){ return abs(q.y+1.98+1.1*(1.-smoothstep(-3.6,-.7,q.x))-.2*sin(q.x*1.15+.4)-.07*sin(q.x*2.9)-.03*q.x*q.x)-.27-.05*sin(q.x*1.7); }
vec2 map(vec3 p){ vec2 d=vec2(p.z,1.); vec2 q=p.xy; float w=water(q);
 LAY(.16) d=U(d,vec2(sheet(-w*.85,p.z-.16,.022,.02),2.));
 LAY(.34) d=U(d,vec2(sheet((.17+.03*sin(q.x*4.)-w)*.85,p.z-.34,.022,.03),3.));
 LAY(.5) d=U(d,vec2(sheet(abs(loop(q))-.085,p.z-.5,.02,0.),4.));
 LAY(.5) d=U(d,vec2(sheet(max(loop(q)+.3,.42-w),p.z-.5,.022,.03),5.));
 LAY(.66){ float t=length(max(abs(q-vec2(1.75,-.35))-vec2(.42,0),0.))-.36; d=U(d,vec2(sheet(t,p.z-.66,.02,.02),6.)); }
 LAY(.78){ float t=length(max(abs(q-vec2(1.75,-.35))-vec2(.42,0),0.))-.23; d=U(d,vec2(sheet(t,p.z-.78,.02,.02),5.)); }
 LAY(.72){ float t=min(box2(q-vec2(1.15,.62),vec2(1.02,.17),.02),box2(q-vec2(.3,.18),vec2(.17,.6),.02)); d=U(d,vec2(sheet(t,p.z-.72,.09,0.),7.)); }
 LAY(.5){ vec2 g=q-vec2(-1.28,-.98); g=g*rot(.12); float t=max(abs(g.x)-.0,0.); t=max(abs(mod(g.y,.17)-.085)-.05,max(abs(g.x)-.3,abs(g.y)-.42)); if(q.x<-.5)d=U(d,vec2(sheet(t,p.z-.5,.03,0.),9.)); }
 for(int i=0;i<5;i++){ float z=.52+float(i)*.2; LAY(z) d=U(d,vec2(sheet((hill(q)-(1.62-float(i)*.3))*.72,p.z-z,.022,.04),i<2?8.:i<4?9.:10.)); }
 for(int i=0;i<11;i++){ float k=float(i),r=h21(vec2(k,3.)); vec2 o=i<5?vec2(-.55+k*.86,1.86+.1*sin(k*3.)):i<8?vec2(-1.22+.06*sin(k*5.),1.05-(k-5.)*.62):vec2(.1+(k-8.)*.95,-1.02+.05*sin(k*4.)); if(i>2&&i<5)continue; float z=.62+.1*r,R=.13+.07*r,L=length(q-o),A=atan(q.y-o.y,q.x-o.x); LAY(z) d=U(d,vec2(sheet((L-R*(1.+.075*sin(A*7.+k)))*.9,p.z-z,.02,.05),10.)); LAY(z+.13) d=U(d,vec2(sheet((L-R*.58*(1.+.08*sin(A*6.+k*2.)))*.9,p.z-z-.13,.02,.04),9.)); }
 return d; }${END(colors([[122, 172, 160], [238, 219, 184], [214, 214, 168], [243, 142, 84], [226, 222, 182], [238, 168, 116], [253, 247, 234], [170, 184, 118], [110, 142, 84], [44, 92, 66]]))}`;

// ---------- 느티나무 네 철: 네 칸(너비의 1/4씩)을 그대로 네 장으로 잘라 쓴다. 왼쪽 종이가 오른쪽 종이를 조금 덮어 칸 사이에는 얇은 그림자만 진다 ----------
const seasons = `${LIB}
float tree(vec2 p){ float d=seg(p,vec2(0,-1.5),vec2(0,-.55),.1,.075); d=min(d,seg(p,vec2(0,-.6),vec2(-.34,.12),.065,.04)); d=min(d,seg(p,vec2(0,-.6),vec2(.32,.2),.065,.04)); d=min(d,seg(p,vec2(0,-.62),vec2(-.02,.45),.055,.03)); return d; }
float twig(vec2 p){ float d=1e3; d=min(d,seg(p,vec2(-.34,.12),vec2(-.7,.42),.036,.012)); d=min(d,seg(p,vec2(-.34,.12),vec2(-.36,.74),.036,.012)); d=min(d,seg(p,vec2(.32,.2),vec2(.68,.55),.036,.012)); d=min(d,seg(p,vec2(.32,.2),vec2(.3,.84),.036,.012)); d=min(d,seg(p,vec2(-.02,.45),vec2(-.12,1.02),.03,.012)); d=min(d,seg(p,vec2(-.02,.45),vec2(.12,.98),.026,.012)); d=min(d,seg(p,vec2(-.2,-.18),vec2(-.66,.02),.036,.012)); d=min(d,seg(p,vec2(.18,-.14),vec2(.68,.12),.036,.012)); d=min(d,seg(p,vec2(-.5,.25),vec2(-.56,.6),.022,.01)); d=min(d,seg(p,vec2(.5,.37),vec2(.52,.78),.022,.01)); return d; }
float crown(vec2 p,float g,float s){ p.y-=.36; float w=.04*sin(p.x*11.+s)*sin(p.y*12.+s*2.)+.012*sin(p.x*31.+s)*sin(p.y*29.); float d=length(p-vec2(-.33,-.06))-.42; d=min(d,length(p-vec2(.33,-.02))-.43); d=min(d,length(p-vec2(-.12,.34))-.4); d=min(d,length(p-vec2(.2,.32))-.38); d=min(d,length(p-vec2(0,-.02))-.4); return (d+g+w)*.85; }
float bits(vec2 p,float s,float L,float keep){ float d=1e3; for(int i=0;i<13;i++){ float k=float(i),r=h21(vec2(k,s)),r2=h21(vec2(k,s+3.)); if(r2>keep)continue; vec2 o=vec2(-.72+1.44*fract(k*.618+s*.1),.02+.95*r); o.y=min(o.y,1.12-abs(o.x)*.62); float l=L*(.8+.5*r2); d=min(d,leaf((p-o)*rot(r*6.),l,l*.42)); } return d; }
vec2 map(vec3 p){ vec2 d=vec2(p.z,0.); float W=2.,px=p.x/(1.-p.z/40.),i=clamp(floor(px/W+2.),0.,3.),x=px-(i-1.5)*W; vec2 q=vec2(x,p.y); float s=i,up=(3.-s)*.045;
 float cl=max(s<.5?-9.:-x-1.,s>2.5?-9.:x-1.); // 칸의 경계는 카메라에서 본 줄에 맞춰 층마다 어긋나 보이지 않는다
 LAY(.14+up) d=U(d,vec2(sheet(max(cl,abs(q.y)-2.6),p.z-.14-up,.024,0.),1.+s));
 vec2 su=s<.5?vec2(-.48,.76):s<1.5?vec2(.5,.77):s<2.5?vec2(.48,.76):vec2(-.34,-.26); LAY(.38) d=U(d,vec2(sheet(max(length(q-su)-(s>2.5?.44:.29),cl),p.z-.38,.02,.02),5.));
 LAY(.52+up) d=U(d,vec2(sheet(max((q.y+.69-.12*wav(px,s,1.7))*.85,cl),p.z-.52-up,.022,.04),6.+s));
 LAY(1.36+up) d=U(d,vec2(sheet(max((q.y+.83-.06*wav(px,s+2.,1.9))*.88,cl),p.z-1.36-up,.022,.04),10.+s));
 vec2 t=(q-vec2(0,-.03))/.88;
 if(s>.5&&s<2.5){ LAY(.96) d=U(d,vec2(sheet(crown(t,0.,s*2.),p.z-.96,.022,.06),14.+s)); }
 LAY(1.12) d=U(d,vec2(sheet(tree(t),p.z-1.12,.022,.02),18.));
 if(s<.5||s>2.5)LAY(1.12) d=U(d,vec2(sheet(twig(t),p.z-1.12,.022,.01),18.));
 if(s<.5){ LAY(1.26) d=U(d,vec2(sheet(bits(t,1.,.17,1.),p.z-1.26,.014,.05),14.)); LAY(1.36) d=U(d,vec2(sheet(bits(t*vec2(-1,1),2.,.15,1.),p.z-1.4,.014,.05),19.)); LAY(.98) d=U(d,vec2(sheet(bits(t*vec2(-1,1),6.,.16,1.),p.z-.98,.014,.05),10.)); }
 if(s>.5&&s<2.5){ LAY(1.32) d=U(d,vec2(sheet(min(crown((t-vec2(-.2,.12))*1.75,0.,s+4.),crown((t-vec2(.34,.3))*2.1,0.,s+7.))*.5,p.z-1.32,.022,.06),19.+s)); LAY(1.52) d=U(d,vec2(sheet(min(crown((t-vec2(-.3,.32))*3.3,0.,s+1.),crown((t-vec2(.3,.14))*3.6,0.,s+2.))*.3,p.z-1.52,.02,.05),21.+s)); }
 if(s>1.5&&s<2.5){ vec2 g=q; g.y+=.85; LAY(1.26) d=U(d,vec2(sheet(max(bits(g,5.,.1,.8),cl),p.z-1.26,.014,.05),21.)); }
 if(s>2.5){ float b=1e3; for(int k=0;k<3;k++){ vec2 v=(t-(k==0?vec2(-.58,.69):k==1?vec2(.13,1.07):vec2(.55,.87))); if(k==1)v.x=-v.x; b=min(b,min(length(v*vec2(.8,1.))-.078,length(v-vec2(.075,.075))-.056)); b=min(b,min(leaf((v-vec2(-.15,-.045))*rot(1.2),.11,.026),leaf((v-vec2(.145,.075))*rot(1.7),.035,.015))); } LAY(1.3) d=U(d,vec2(sheet(b,p.z-1.3,.02,.02),24.)); }
 if(p.z<1.9)d.x=min(d.x,max(W*.5-abs(x),0.)+.035); return d; }${END(colors([[226, 229, 192], [170, 187, 126], [247, 214, 172], [232, 224, 206], [243, 142, 84], [186, 201, 138], [96, 134, 80], [214, 170, 108], [204, 200, 178], [138, 164, 88], [48, 96, 68], [206, 164, 92], [176, 178, 156], [150, 178, 82], [52, 104, 70], [206, 104, 52], [0, 0, 0], [62, 52, 42], [196, 208, 120], [84, 134, 80], [232, 142, 74], [122, 160, 92], [246, 182, 110], [58, 74, 64]]))}`;

// ---------- 곤줄박이(바탕이 투명한 그림): 배는 살구색, 머리는 검고 뺨은 크림색 ----------
const bird = `${LIB}
float ell(vec2 p,vec2 r){ return (length(p/r)-1.)*min(r.x,r.y); }
float torso(vec2 p){ return smin(ell(p*rot(-.42),vec2(1.2,.8)),length(p-vec2(.86,.72))-.6,.42); }
vec2 map(vec3 p){ vec2 d=vec2(1e3,0.); vec2 q=p.xy; float b=torso(q),hd=length(q-vec2(.88,.75))-.62;
 LAY(.0){ float t=min(leaf((q-vec2(-1.55,-.82))*rot(1.13),.86,.13),leaf((q-vec2(-1.45,-.9))*rot(1.02),.8,.13)); d=U(d,vec2(sheet(t,p.z,.022,.03),1.)); }
 LAY(.16){ float t=min(seg(q,vec2(.05,-.6),vec2(.16,-1.32),.045,.035),seg(q,vec2(-.32,-.62),vec2(-.26,-1.32),.045,.035)); t=min(t,seg(q,vec2(.0,-1.33),vec2(.42,-1.35),.03,.02)); t=min(t,seg(q,vec2(-.42,-1.33),vec2(.0,-1.35),.03,.02)); d=U(d,vec2(sheet(t,p.z-.16,.02,0.),2.)); }
 LAY(.16) d=U(d,vec2(sheet(leaf((q-vec2(-1.5,-.72))*rot(1.2),.8,.12),p.z-.16,.022,.03),3.));
 LAY(.34) d=U(d,vec2(sheet(b,p.z-.34,.026,.05),4.));
 LAY(.44){ float t=max(b+.13,-(q.y+.42-.3*q.x-.1*sin(q.x*3.+.6))); t=smax(b+.13,q.y+.02+.1*q.x-.12*sin(q.x*2.2+1.),.3); d=U(d,vec2(sheet(max(t,-q.x-1.3),p.z-.44,.02,.03),5.)); }
 LAY(.52) d=U(d,vec2(sheet(max(b+.015,.78*q.x-.62*q.y+.08),p.z-.52,.022,.04),1.));
 LAY(.72){ float t=max(min(b+.015,hd),-(dot(q-vec2(.42,.3),normalize(vec2(.72,.52))))); d=U(d,vec2(sheet(t*.9,p.z-.72,.022,.04),2.)); }
 LAY(.88){ vec2 c=(q-vec2(1.02,.72))*rot(.1); float t=max(max(ell(c,vec2(.6,.25)),hd+.03),-.05-q.x+.42); d=U(d,vec2(sheet(t,p.z-.88,.022,.04),6.)); }
 LAY(1.02) d=U(d,vec2(sheet(length(q-vec2(1.06,.86))-.1,p.z-1.02,.02,0.),2.));
 LAY(1.1) d=U(d,vec2(sheet(length(q-vec2(1.095,.895))-.026,p.z-1.1,.012,0.),6.));
 LAY(.8) d=U(d,vec2(sheet(leaf((q-vec2(1.62,.7))*rot(1.66),.27,.085),p.z-.8,.024,0.),2.));
 for(int i=0;i<5;i++){ float k=float(i),z=.72+k*.13; LAY(z){ vec2 o=vec2(-.62+k*.1,-.28+k*.075); float t=leaf((q-o)*rot(1.08+k*.05),1.12-k*.12,.2+k*.012); d=U(d,vec2(sheet(t,p.z-z,.02,.05),mod(k,2.)<.5?1.:3.)); } }
 LAY(1.4) d=U(d,vec2(sheet(ell((q-vec2(-.04,.1))*rot(-.46),vec2(.56,.32)),p.z-1.4,.022,.07),7.));
 return d; }${END(colors([[74, 104, 98], [28, 38, 34], [112, 140, 128], [226, 122, 68], [240, 164, 106], [252, 240, 214], [92, 122, 112]]))}`;

// ---------- 저녁: 해가 언덕 너머로 진다. 글은 오른쪽 위 넓은 하늘에 ----------
const dusk = `${LIB}
float fly(vec2 p,float s){ p/=s; float d=leaf((p-vec2(-.3,.12))*rot(-1.15),.4,.075); d=min(d,leaf((p-vec2(.3,.12))*rot(1.15),.4,.075)); d=min(d,leaf(p*rot(1.5708),.22,.07)); return d*s; }
vec2 map(vec3 p){ vec2 d=vec2(p.z,0.); vec2 q=p.xy,o=vec2(-2.05,-.62);
 LAY(.16) d=U(d,vec2(sheet(length(q-o)-2.85,p.z-.16,.022,.04),1.));
 LAY(.36) d=U(d,vec2(sheet(length(q-o)-2.12,p.z-.36,.022,.04),2.));
 LAY(.56) d=U(d,vec2(sheet(length(q-o)-1.5,p.z-.56,.022,.04),3.));
 LAY(.78) d=U(d,vec2(sheet(length(q-o)-.98,p.z-.78,.022,.04),4.));
 LAY(1.02) d=U(d,vec2(sheet((q.y+.78-.24*wav(q.x,2.7,.9)-.05*q.x)*.8,p.z-1.02,.022,.05),5.));
 LAY(1.02){ float t=min(fly(q-vec2(-.5,.92),.34),fly(q-vec2(-.05,1.22),.26)); t=min(t,fly(q-vec2(-1.02,1.3),.22)); d=U(d,vec2(sheet(t,p.z-1.02,.012,.02),10.)); }
 LAY(1.3){ float g=q.y+1.18-.2*wav(q.x,.3,1.); d=U(d,vec2(sheet(min(g*.85,firs(vec2(q.x,g+.1),.3,.13,.54,8.)),p.z-1.3,.022,.03),6.)); }
 LAY(1.6) d=U(d,vec2(sheet((q.y+1.42-.16*wav(q.x,3.6,.8))*.85,p.z-1.6,.022,.05),7.));
 LAY(1.74){ float y=q.y,u=clamp((-1.2-y)/1.3,0.,1.2); float cx=-.5+1.05*sin(u*3.7+.3)*(1.-.35*u)+.7*u; float t=max(abs(q.x-cx)*.62-(.025+.26*u*u+.06*u),y+1.36-.16*wav(q.x,3.6,.8)+.06); d=U(d,vec2(sheet(t*.8,p.z-1.74,.016,.02),10.)); }
 LAY(2.05){ float g=q.y+2.12-.1*wav(q.x,4.,.9)-.05*q.x*q.x; float t=min(fir(q-vec2(3.55,-2.),.52,2.2),fir(q-vec2(2.75,-2.1),.38,1.4)); t=min(t,fir(q-vec2(-3.9,-2.),.42,1.5)); d=U(d,vec2(sheet(min(g*.85,t),p.z-2.05,.026,.03),8.)); }
 LAY(2.4){ float g=q.y+2.42-.07*wav(q.x,1.,1.3)-.015*q.x*q.x; float t=min(fern((q-vec2(2.1,-2.4))*rot(-.2),1.05,.2),fern((q-vec2(-3.2,-2.4))*rot(.1),1.1,-.2)); d=U(d,vec2(sheet(min(g*.85,t),p.z-2.4,.024,.05),9.)); }
 return d; }
M mat(float id,vec3 p,vec3 n){ vec3 c=srgb(30.,72.,57.); ${colors([[56, 100, 72], [122, 138, 82], [226, 176, 112], [246, 152, 90], [104, 128, 78], [54, 96, 66], [86, 122, 72], [122, 142, 72], [26, 66, 51], [250, 236, 206]])} return paperM(grain(c,p,n,.25),p,n); }`;

const VIEW = { cam: [-1.1, 1.5, 12.6], at: [0, 0, 1], fov: 21.6, apert: .05, focus: 10.9, exposure: .95, film: .55, sat: 1.05, spp: 160, bounces: 4, quality: .78, step: .9 };
export default {
  'paper-cover': { w: 1600, h: 900, ...VIEW, glsl: land(false) },
  'paper-front': { w: 1600, h: 900, ...VIEW, cut: true, glsl: land(true) },
  'paper-valley': { w: 1000, h: 1500, ...VIEW, cam: [-.8, 1.9, 13.2], at: [0, .38, 1], fov: 27, glsl: valley },
  'paper-tunnel': { w: 1600, h: 900, ...VIEW, cam: [.5, .5, 12.6], glsl: tunnel },
  'paper-map': { w: 1600, h: 900, ...VIEW, cam: [-.4, -1.6, 12.2], at: [0, 0, .4], apert: .03, focus: 11.8, glsl: plan },
  'paper-seasons': { w: 1600, h: 900, ...VIEW, cam: [0, .8, 40], at: [0, 0, .5], fov: 6.439, apert: .05, focus: 38.8, far: 60, glsl: seasons },
  'paper-bird': { w: 1300, h: 900, ...VIEW, cam: [-.4, .5, 12], at: [-.2, 0, .6], fov: 15, apert: .02, focus: 11.2, cut: true, glsl: bird },
  'paper-dusk': { w: 1600, h: 900, ...VIEW, glsl: dusk },
};
