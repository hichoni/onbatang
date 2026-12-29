// '토기와 기와' 벌의 그림: 신라의 기와지붕과 연꽃무늬 수막새, 굽다리 접시, 발굴 구덩이, 돌탑, 흙의 층, 박물관 진열장.
// 해와 조명은 mat 안에서 바로 셈한다(빛이 가렸는지 짧게 걸어가 본다). 그래서 적게 그려도 얼룩이 적다.
const f = (v) => { const t = (+v).toFixed(4); return t.replace(/0+$/, '').replace(/\.$/, '.0'); };
const v3 = (p) => `vec3(${p.map(f).join(',')})`;

const LIB = `
vec2 map(vec3 p);
bool first=true;                       // 눈에서 바로 나간 빛인가(오려 낸 그림에서 벽과 바닥만 감춘다)
#define SEE if(distance(p,camP)<.4)first=true;
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float vis(vec3 ro,vec3 rd,float far){ float t=.012; for(int i=0;i<120;i++){ float h=map(ro+rd*t).x; if(h<.0007)return 0.; t+=h*VSTEP; if(t>far)break; } return 1.; }
vec2 disk(){ float a=rnd()*6.2831853,q=sqrt(rnd()); return q*vec2(cos(a),sin(a)); }
float speck(vec2 q,float cell,float amount){ vec2 i=floor(q/cell),g=fract(q/cell)-.5; float s=0.; float k=h21(i+7.3); if(k<amount){ vec2 o=(vec2(h21(i+1.7),h21(i+9.1))-.5)*.6; float r=.08+.22*h21(i+4.4); s=smoothstep(r,r*.5,length(g-o)); } return s; }
`;
// 해: 방향과 색, 번짐(그림자 가장자리)
const sun = ({ dir, col, blur = .016, far = 14, gate = '' }) => `
vec3 direct(vec3 p,vec3 n){ vec3 L=normalize(${v3(dir)}); vec2 j=disk(); vec3 T=normalize(cross(L,vec3(0,1,0))),B=cross(T,L); vec3 l=normalize(L+(T*j.x+B*j.y)*${f(blur)}); float nl=dot(n,l); if(nl<=0.)return vec3(0); float g=1.; ${gate} if(g<=0.)return vec3(0); return ${v3(col)}*g*nl*vis(p+n*.01,l,${f(far)}); }`;
const LIT = `
M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); m.emit+=m.c*direct(p,n); first=false; return m; }`;

// 연꽃무늬: 반지름 1 인 동그라미 위의 높이(0~1). 가운데 씨방과 씨앗 일곱, 꽃잎 여덟, 구슬 두른 테
const LOTUS = `
float lotus(vec2 q){ float r=length(q),a=atan(q.y,q.x)+PI*.5,h=0.; if(r>1.2)return 0.;
 h=.86*smoothstep(.86,.90,r);
 float k=a*24./6.2831853,g=(fract(k)-.5)*6.2831853/24.*.775,b=length(vec2(g,r-.775))/.056; h=max(h,.55*sqrt(max(1.-b*b,0.)));
 h=max(h,.36*smoothstep(.022,.008,abs(r-.69)));
 float s=a*8./6.2831853,v=(fract(s)-.5)*6.2831853/8.,x=abs(v)*r,u=(r-.25)/.39;
 if(u>0.&&u<1.){ float w=mix(.07,.182,smoothstep(0.,.6,u))*(u>.6?pow(max(1.-pow((u-.6)/.4,2.2),0.),.62):1.); float e=clamp(x/max(w,.001),0.,1.); float d=pow(max(1.-e*e*e,0.),.6); h=max(h,d*(.52+.22*u+.22*exp(-x*x/.0007)*(1.-u*.5)-.16*exp(-pow((e-.62)/.2,2.)))); }
 float x2=(.3927-abs(v))*r,u2=(r-.50)/.16; if(u2>0.&&u2<1.)h=max(h,.5*smoothstep(1.,.5,x2/(.052*u2+.004)));
 h=max(h,.80*smoothstep(.235,.205,r)); float z=1.; z=length(q); float a2=mod(a,6.2831853/6.)-6.2831853/12.; z=min(z,length(vec2(cos(a2),sin(a2))*r-vec2(.135,0.))); if(r<.22)h+=.30*sqrt(max(1.-pow(z/.043,2.),0.));
 return h; }
`;

// ---------- 표지: 기와지붕의 처마 끝. 둥근 수막새가 왼쪽으로 멀어지고, 아래 벽에 그 그림자가 진다 ----------
const SAGE = [142, 149, 132];
const EAVES = `
#define VSTEP .8
${LIB}${LOTUS}
const float TH=.42,RED=0.;
vec3 roof(vec3 p){ p.yz=vec2(cos(TH)*p.y+sin(TH)*p.z,-sin(TH)*p.y+cos(TH)*p.z); return p; }   // y: 지붕에서 솟은 높이, z: 처마 쪽
float slot(float z){ return z/1.05; }
vec2 map(vec3 p){ SEE
 vec3 q=roof(p); vec2 d=vec2(1e3,1.); if(!(cut&&first))d.x=max(p.z+1.25-.012*vn(p.xy*2.)-.0018*vn(p.xy*34.),q.y+.35);
 if(q.y>1.2||q.z>.8)return U(d,vec2(max(q.y-.9,q.z-.5),2.));
 float ix=floor(q.x+.5),x=q.x-ix; float hx=h21(vec2(ix,3.));
 // 수키와: 반원통이 이어진다
 float iz=floor(-q.z/1.05),fz=-q.z/1.05-iz; float jr=h21(vec2(ix,iz+11.)); vec2 c=vec2(x-(jr-.5)*.03,q.y-.13-(jr-.5)*.02); float r=.275-.012*fz-.02*exp(-pow(min(fz,1.-fz)*1.05/.016,2.));
 float a=max(length(c)-r,q.z+.15); a=max(a,-(length(c)-r+.07));
 // 암키와: 골이 진 기와가 세 겹씩 물린다
 float x2=q.x-floor(q.x)-.5,step1=.36,i0=floor(-q.z/step1),b=1e3; for(int k=-1;k<=1;k++){ float iy=i0+float(k),z0=-iy*step1,yy=.62*x2*x2-.02+.045*(1.+(q.z-z0)/step1)+(h21(vec2(floor(q.x),iy))-.5)*.014; b=min(b,max(abs(q.y-yy+.030)*.82-.030,max(q.z-z0,z0-step1-.10-q.z))); } b=min(b,max(abs(q.y-.62*x2*x2+.085)*.82-.035,q.z)); b=max(b,q.z-.02);
 d=U(d,vec2(min(a,b),a<b?2.:3.));
 // 수막새(둥근 기와 끝)
 vec3 e=p-vec3(ix+(hx-.5)*.035,.105+(h21(vec2(ix,8.))-.5)*.02,.055); e.yz*=rot(.10+(hx-.5)*.10); float tilt=(h21(vec2(ix,21.))-.5)*.5; e.xy*=rot(tilt);
 float k=length(e.xy)-.345; if(max(k,abs(e.z)-.2)<.12){ vec2 w=e.xy/.345; float h=lotus(w)*.062; float chip=.022*smoothstep(.66,.84,vn(e.xy*9.+ix*3.)); float dd=max(k+chip,abs(e.z)-.045); dd=smax(k+chip,e.z-.03-h+.006*vn(e.xy*30.),.014); dd=max(dd,-e.z-.05); d=U(d,vec2(dd*.55,4.)); } else d=U(d,vec2(max(k,abs(e.z)-.2)+.03,4.));
 // 암막새(수막새 사이의 초승달 띠)
 vec3 g=p-vec3(floor(p.x)+.5,0.,.02); float cy=.62*g.x*g.x-.10; float band=max(abs(g.y-cy+.08)-.105,abs(g.x)-.47); if(max(band,abs(g.z)-.2)<.12){ float t=(g.y-cy+.08)/.105,hh=.028*smoothstep(.70,.80,abs(t)); float vine=t-.42*sin(g.x*16.); hh=max(hh,.022*smoothstep(.24,.08,abs(vine))*step(abs(t),.7)); vec2 cu=vec2(fract(g.x*16./3.14159)-.5,(t-.12*sign(sin(g.x*16.)))*.55); hh=max(hh,.022*smoothstep(.07,.02,abs(length(cu)-.2))*step(abs(t),.62)); float bb=smax(band,g.z-.025-hh,.012); bb=max(bb,-g.z-.05); d=U(d,vec2(bb*.6,5.)); } else d=U(d,vec2(max(band,abs(g.z)-.2)+.03,5.));
 return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5){ m=mk(srgb(${SAGE.map((v) => v + '.').join(',')})*(.92+.13*fbm(p.xy*1.1+3.)+.04*vn(p.xy*18.)),.95); return m; }
 vec3 q=roof(p); float ix=floor(q.x+.5),iz=floor(-q.z/1.05); float a=h21(vec2(ix,iz)),w=fbm(p.xz*3.+p.y*5.);
 vec3 ash=mix(srgb(58.,60.,58.),srgb(104.,104.,96.),clamp(w*1.1-.15+.4*(a-.5),0.,1.)); if(id>2.5&&id<3.5)ash*=.72;
 float worn=0.; if(id>3.5&&id<4.5){ ash=mix(srgb(66.,67.,64.),srgb(132.,128.,116.),clamp(fbm(p.xy*6.+ix*4.)*1.2-.1,0.,1.)); worn=speck(p.xy+ix*.37,.05,.18); ash=mix(ash,srgb(150.,104.,78.),.35*smoothstep(.56,.74,fbm(p.xy*3.1+ix*2.7))); if(ix==RED)ash=mix(srgb(116.,62.,44.),srgb(156.,94.,68.),clamp(fbm(p.xy*7.)*1.3-.2,0.,1.)); }
 if(id>4.5)ash=mix(srgb(62.,63.,60.),srgb(120.,116.,104.),clamp(fbm(p.xy*7.)*1.2-.1,0.,1.));
 ash=mix(ash,srgb(176.,172.,150.),worn*.5);
 float moss=smoothstep(.50,.66,fbm(p.xz*2.3+vec2(1.7,p.y))+.16*n.y-(id<2.5?.12:0.)-(id>3.5?.2:0.)); m=mk(ash*(.85+.25*vn(p.xy*60.+p.zz*40.)),.72); m.c=mix(m.c,mix(srgb(60.,66.,46.),srgb(98.,102.,70.),vn(p.xz*24.)),moss*.75); if(moss>.4)m.rough=1.;
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(150.,150.,128.),srgb(206.,216.,214.),clamp(rd.y*.7+.4,0.,1.))*.62; c+=vec3(1.,.95,.86)*1.6*soft(rd,vec3(-.8,.5,.6),.5,.2); return c; }
${sun({ dir: [-.80, .46, .66], col: [2.6, 2.22, 1.72], blur: .014 })}${LIT}`;

// ---------- 물레로 빚은 그릇: 옆모습을 점(반지름, 높이, 두께의 반)으로 잇는다. 사슬마다 부드러운 곡선 ----------
const curve = (pts, n) => { const out = [], at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const u = k / n; out.push([0, 1, 2].map((c) => { const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]; return b + .5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); })); } out.push(pts.at(-1)); return out; };
const turn = (name, chains, n = 3) => { const A = [], T = []; let R = 0, lo = 9, hi = -9;
  for (const pts of chains) { const c = curve(pts, n); for (let i = 0; i < c.length - 1; i++) { A.push(`vec4(${[c[i][0], c[i][1], c[i + 1][0], c[i + 1][1]].map(f)})`); T.push(`vec2(${[c[i][2], c[i + 1][2]].map(f)})`); } for (const [x, y, t] of c) { R = Math.max(R, x + t); lo = Math.min(lo, y - t); hi = Math.max(hi, y + t); } }
  const N = A.length;
  return `const vec4 ${name}A[${N}]=vec4[${N}](${A}); const vec2 ${name}T[${N}]=vec2[${N}](${T});
float ${name}(vec3 p){ vec2 q=vec2(length(p.xz),p.y); float b=max(q.x-${f(R)},abs(q.y-${f((lo + hi) / 2)})-${f((hi - lo) / 2)}); if(b>.2)return b; float d=1e5; for(int i=0;i<${N};i++){ vec4 s=${name}A[i]; vec2 a=q-s.xy,e=s.zw-s.xy; float h=clamp(dot(a,e)/dot(e,e),0.,1.); d=min(d,length(a-e*h)-mix(${name}T[i].x,${name}T[i].y,h)); } return d; }`; };
// 굽다리 접시: 굽(네모 구멍이 두 줄), 접시, 뚜껑과 꼭지
const FOOT = [[.70, .04, .05], [.665, .15, .036], [.55, .38, .032], [.475, .54, .052], [.43, .64, .032], [.355, .92, .032], [.32, 1.06, .048], [.30, 1.16, .034], [.30, 1.28, .05]];
const DISH = [[.0, 1.32, .05], [.30, 1.32, .055], [.64, 1.40, .045], [.88, 1.56, .04], [.985, 1.76, .038], [1.0, 1.84, .042]];
const COVER = [[1.07, 1.905, .046], [1.05, 2.00, .036], [.95, 2.13, .036], [.72, 2.26, .036], [.40, 2.34, .036], [.0, 2.37, .036]];
const KNOB = [[.18, 2.36, .05], [.15, 2.47, .032], [.20, 2.59, .030], [.30, 2.66, .036]];
const DISHES = `${turn('gob', [FOOT, DISH, COVER, KNOB])}
float holes(vec3 p,float n,float off,float y0,float h,float w){ float r=length(p.xz),a=atan(p.z,p.x)*n/6.2831853+off; float x=(fract(a)-.5)*6.2831853/n*r; vec2 q=abs(vec2(x,p.y-y0))-vec2(w,h); return max(length(max(q,0.))+min(max(q.x,q.y),0.)-.008,-p.y*0.-1.); }
float goblet(vec3 p){ float d=gob(p); if(d>.18)return d; if(p.y<1.25){ d=smax(d,-holes(p,5.,.1,.335,.115,.100),.012); d=smax(d,-holes(p,5.,.6,.795,.115,.074),.012); } if(p.y>2.38)d=smax(d,-holes(p,4.,.2,2.50,.032,.048),.008); return d*.9; }
// 새긴 무늬: 뚜껑의 빗금 세모와 접시의 물결 줄. 0~1
float carve(vec3 p){ float r=length(p.xz),a=atan(p.z,p.x); float k=0.; if(p.y>1.95&&p.y<2.38&&r>.3){ float v=(r-.52)/.40; if(v>0.&&v<1.){ float u=fract(a*16./6.2831853)-.5; float e=.5*v-abs(u); if(e>0.){ float s=fract((u*r*6.2831853/16.+r*.8)*17.); k=smoothstep(.30,.14,abs(s-.5)); } k=max(k,smoothstep(.05,.02,abs(e))); } k=max(k,smoothstep(.014,.006,abs(r-.95))); k=max(k,smoothstep(.014,.006,abs(r-.49))); } if(p.y>1.44&&p.y<1.8){ float y=p.y-1.64-.028*sin(a*26.); k=max(k,smoothstep(.010,.004,abs(fract(y*24.)/24.-.02))*step(abs(p.y-1.64),.075)); } return k; }
`;
const COMB = `float comb(vec3 q){ if(q.y<.5||q.y>2.55)return 0.; float a=atan(q.z,q.x),k=0.,y=q.y; k=max(k,smoothstep(.013,.004,abs(abs(y-1.13)-.045))); k=max(k,smoothstep(.013,.004,abs(abs(y-.66)-.045))); k=max(k,smoothstep(.011,.004,abs(fract((y-.9-.045*sin(a*13.))*22.)/22.-.022))*step(abs(y-.9),.115)); k=max(k,smoothstep(.011,.004,abs(fract((y-2.02-.030*sin(a*11.))*24.)/24.-.02))*step(abs(y-2.02),.07)); return k; }`;
const LONG = [[.0, .04, .05], [.40, .05, .05], [.74, .30, .045], [.90, .68, .045], [.84, 1.05, .045], [.56, 1.38, .045], [.36, 1.52, .05], [.33, 1.70, .04], [.35, 1.84, .055], [.37, 2.05, .038], [.41, 2.22, .055], [.46, 2.46, .038], [.52, 2.64, .042]];
const SKINS = `
// 잿빛 토기: 물레 자국, 불에 그을린 갈색, 위쪽에 앉은 재 유약
// 재 알갱이: 칸을 입체로 나눠, 비스듬한 면에서도 늘어나지 않고 동그랗게 남는다
float ashdot(vec3 q,float cell,float amount){ vec3 i=floor(q/cell),g=fract(q/cell)-.5; vec2 j=i.xy+i.z*vec2(17.,31.); if(h21(j+7.3)>amount)return 0.; float r=.14+.22*h21(j+4.4); return smoothstep(r,r*.5,length(g-(h21(j+1.7)-.5)*.4)); }
M stone(vec3 q,vec3 n,float dark){ float r=length(q.xz); vec2 k=q.xz*1.5+vec2(q.y*1.1,-q.y*.8); float w=fbm(k+3.); M m=mk(mix(srgb(80.,84.,83.),srgb(130.,130.,121.),w),.62); m.c=mix(m.c,srgb(116.,90.,70.),smoothstep(.54,.78,fbm(k*.8+11.))*.55); m.c*=.86+.16*vn(vec2(q.y*52.,1.))+.10*vn(vec2(atan(q.z,q.x)*30.,q.y*34.)); float ash=smoothstep(.30,.9,n.y+.7*(vn(k*2.6+5.)-.5)); m.c=mix(m.c,srgb(122.,122.,84.),ash*.5); m.c=mix(m.c,srgb(204.,200.,176.),ashdot(q,.036,.30)*ash*.5); m.c*=dark; if(ash>.5){ m.coat=1.; m.rough=.36; } return m; }
M clay(vec3 c,vec2 q){ return mk(c*(.84+.2*vn(q*9.)+.12*vn(q*46.)),.95); }
`;

// ---------- 굽다리 접시(투명 바탕) ----------
const GOBLET = `
#define VSTEP .85
${LIB}${DISHES}${SKINS}
vec2 map(vec3 p){ SEE vec2 d=vec2(goblet(p)+.008*carve(p),2.); if(!(cut&&first))d=U(d,vec2(p.y,1.)); return d; }
M skin(float id,vec3 p,vec3 n){ if(id<1.5)return mk(srgb(60.,48.,40.),.9); M m=stone(p,n,1.); m.c*=1.-.45*carve(p); return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(70.,54.,44.),srgb(96.,104.,98.),clamp(rd.y*.6+.5,0.,1.))*.32; c+=vec3(1.,.93,.82)*3.2*soft(rd,vec3(-.9,.55,.5),.34,.08); return c; }
${sun({ dir: [-.72, .62, .55], col: [2.0, 1.76, 1.42], blur: .05 })}
vec3 rim(vec3 p,vec3 n){ vec3 l=normalize(vec3(.95,.30,-.42)+vec3(disk(),0.).xzy*.12); float nl=dot(n,l); return nl<=0.?vec3(0):vec3(1.5,1.72,1.72)*nl*vis(p+n*.01,l,8.); }
M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); m.emit+=m.c*(direct(p,n)+rim(p,n)); first=false; return m; }`;

// ---------- 발굴 구덩이: 왼쪽은 글이 놓일 흙바닥, 오른쪽은 반쯤 드러난 항아리와 기와 ----------
const DIG = `
#define VSTEP .7
${LIB}${LOTUS}${SKINS}
${turn('jar', [LONG])}
${COMB}
const vec3 PC=vec3(1.75,0.,.05);
vec3 pitS(vec3 p){ vec3 b=p-PC; b.xz*=rot(.16); return b; }
float soil(vec3 p){ if(p.y>.45)return p.y-.2;
 vec3 b=pitS(p),q=abs(b)-vec3(2.2,.95,1.62)+.14; float pit=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.14; float n=.075*(vn(p.xz*.9)+.5*vn(p.xz*2.1+3.)-.75); if(smax(p.y-n,-pit,.10)>.22)return smax(p.y-n,-pit,.10)-.1;
 n+=.045*(vn(p.xz*4.3+7.)-.5)+.016*vn(p.xz*17.)+.007*vn(p.xz*52.)+.034*speck(p.xz+.3,.26,.10)+.020*speck(p.xz+4.,.12,.12); float w=.10*(vn(vec2(p.x+p.z,p.y*2.)*2.6)-.5)+.03*vn(vec2(p.x*7.+p.z*7.,p.y*22.));
 // 항아리와 기와 둘레에는 흙이 조금 쌓여 있다
 float heap=.16*exp(-dot(p.xz-vec2(.95,.35),p.xz-vec2(.95,.35))*1.6)+.20*exp(-dot(p.xz-vec2(3.05,-.5),p.xz-vec2(3.05,-.5))*3.);
 return smax(p.y-n,-(pit+w)-(n*.6+heap)*step(p.y,-.4),.10); }
vec3 jarS(vec3 p){ vec3 q=(p-vec3(.62,-1.12,.80))/.92; q.xz*=rot(1.05); q.xy*=rot(1.02); return q; }
vec3 roofS(vec3 p){ vec3 q=p-vec3(3.02,-.70,-.42); q.xz*=rot(-.30); q.yz*=rot(.86); return q; }
float shard(vec3 p,vec3 c,float a,float s,float t){ vec3 q=p-c; float b=length(q)-s*1.6; if(b>.15)return b; q.xz*=rot(a); q.xy*=rot(t); vec3 k=q+vec3(0,1.1*s,0); float sh=abs(length(k)-1.1*s)-.022; float cutS=max(max(abs(q.x+.25*q.z)-s*.6,abs(q.z-.2*q.x)-s*.5),dot(q.xz,vec2(.7,.72))-s*.52); return max(sh,cutS); }
const vec2 PG[4]=vec2[4](vec2(4.4,-1.18),vec2(-.28,-1.98),vec2(-.72,1.52),vec2(3.9,2.4));
const vec4 SA[5]=vec4[5](vec4(2.25,-.86,1.02,.5),vec4(1.92,-.87,-.62,1.9),vec4(2.72,-.88,.55,2.6),vec4(.55,-.86,-.72,.9),vec4(3.3,-.88,.95,3.4)); const vec3 SB[5]=vec3[5](vec3(.36,.2,4.),vec3(.30,-.25,5.),vec3(.24,.3,4.),vec3(.26,-.2,4.),vec3(.22,.2,5.));
float peg(vec3 p,vec2 c){ return sdCyl(p-vec3(c.x,.12,c.y),.042,.30,.012); }
vec2 map(vec3 p){ SEE vec2 d=vec2(soil(p)*.72,1.);
 vec3 q=jarS(p); float j=jar(q); if(j<.15){ float hole=length((q-vec3(.52,.72,.72))*vec3(1.,.85,1.))-.47+.12*(vn(q.xy*6.)-.5)+.05*vn(q.yz*15.); j=smax(j,-hole,.012); j+=.009*comb(q); } d=U(d,vec2(j*.82,2.));
 q=roofS(p); float k=length(q.xy)-.74; if(max(k,abs(q.z)-.3)<.12){ float h=lotus(q.xy/.74)*.115; float chip=.10*smoothstep(.55,.8,vn(q.xy*3.+2.)); float dd=smax(k+chip,q.z-.05-h,.02); dd=max(dd,-q.z-.09); d=U(d,vec2(dd*.55,3.)); } else d=U(d,vec2(max(k,abs(q.z)-.3)+.03,3.));
 if(p.y<-.5)for(int i=0;i<5;i++){ vec4 c=SA[i]; d=U(d,vec2(shard(p,c.xyz,c.w,SB[i].x,SB[i].y),SB[i].z)); }
 // 말뚝과 흰 줄
 if(p.y>-.3)for(int i=0;i<3;i++){ vec2 a=PG[i],b=PG[i+1]; d=U(d,vec2(peg(p,a),6.)); d=U(d,vec2(sdCaps(p,vec3(a.x,.33,a.y),vec3(b.x,.33,b.y),.011),7.)); }
 q=p-vec3(2.55,.13,2.25); if(length(q)<1.6){ q.xz*=rot(-.20); q.xy*=rot(.05); d=U(d,vec2(cap2(q,vec3(-1.0,0,0),vec3(.20,0,0),.052,.075),6.)); d=U(d,vec2(sdBox(q-vec3(.30,0,0),vec3(.14,.075,.15),.03),8.)); d=U(d,vec2(sdBox(q-vec3(.62,-.01,0),vec3(.24,.05,.17+.10*(q.x-.4)),.03)-.012*vn(vec2(q.z*60.,1.)),9.)); }
 return d; }
M skin(float id,vec3 p,vec3 n){ M m; if(id>8.5)return mk(srgb(206.,190.,158.)*(.6+.5*vn(vec2(p.x*9.+p.z*70.,3.))),.9); if(id>7.5){ m=mk(srgb(150.,140.,120.),.35); m.metal=1.; return m; }
 if(id<1.5){ float w=fbm(p.xz*2.+p.y*3.); vec3 c=mix(srgb(80.,62.,48.),srgb(116.,92.,70.),w); float y=p.y+.05*fbm(p.xz*3.); if(p.y<-.06&&n.y<.75){ c=mix(c,srgb(70.,50.,40.),smoothstep(-.18,-.24,y)*(1.-smoothstep(-.36,-.42,y))); c=mix(c,srgb(166.,110.,70.),smoothstep(-.44,-.50,y)); } if(p.y<-.6)c=mix(c,srgb(150.,104.,70.),.6); c=mix(c,srgb(150.,136.,116.),speck(p.xz+.3,.26,.10)*.6); c=mix(c,srgb(118.,104.,88.),speck(p.xz+4.,.12,.12)*.6); return mk(c*(.80+.3*vn(p.xz*38.)),.97); }
 if(id<2.5){ vec3 q=jarS(p); m=stone(q,n,1.12); m.c=mix(m.c,dot(m.c,vec3(.33))*vec3(1.10,1.,.84),.8); float mud=smoothstep(.42,.66,fbm(p.xz*3.4+p.y*2.)); m.c=mix(m.c,srgb(132.,92.,64.),mud*.6); return m; }
 if(id<3.5){ vec3 q=roofS(p); m=clay(mix(srgb(134.,68.,46.),srgb(170.,98.,68.),fbm(q.xy*4.)),q.xy); float low=lotus(q.xy/.74); m.c=mix(m.c,srgb(92.,68.,52.),.75*(1.-smoothstep(.1,.6,low))); return m; }
 if(id<4.5)return clay(srgb(140.,78.,54.),p.xz); if(id<5.5)return clay(srgb(110.,110.,104.),p.xz); if(id<6.5)return clay(srgb(186.,150.,106.),p.xy*vec2(3.,.4)); return mk(srgb(236.,230.,214.),.9); }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(120.,96.,74.),srgb(180.,190.,186.),clamp(rd.y*.6+.5,0.,1.))*.42; c+=vec3(1.,.9,.76)*1.2*soft(rd,vec3(-.8,.5,-.4),.5,.2); return c; }
${sun({ dir: [-.62, .52, -.42], col: [2.7, 2.28, 1.72], blur: .02, gate: 'g=.10+.90*smoothstep(-1.9,.9,p.x-.25*p.z+.5*vn(p.xz*.7));' })}${LIT}`;

// ---------- 돌 두 가지(한 장의 왼쪽 반과 오른쪽 반): 해 질 녘의 삼층석탑, 밤의 첨성대 ----------
// 삼층석탑은 이층 받침, 세 층, 다섯 단 지붕받침. 첨성대는 둥글게 둘러 쌓은 돌, 가운데 네모난 창, 꼭대기의 우물 정 자 돌.
const HALF = 2.8, STONES = `
#define VSTEP .8
${LIB}
const float CH=.176,SC=1.36;
float side=0.;                          // 지금 빛이 닿은 곳이 어느 쪽인가
vec3 TW(vec3 p){ p.x+=${f(HALF)}; p.xz*=rot(.62); return p; }
vec3 ST(vec3 p){ p.x-=${f(HALF)}; p.xz*=rot(.30); return p/SC; }
float bx(vec3 p,float y0,float h,float w,float e){ return sdBox(p-vec3(0,y0+h*.5,0),vec3(w,h*.5,w),e); }
// 네 모서리와 가운데에 기둥을 새긴 몸돌
float body(vec3 p,float y0,float h,float w,float mid){ float d=bx(p,y0,h,w,.012); if(d>.1)return d; vec2 a=abs(p.xz); float s=a.x>a.y?a.y:a.x; float edge=smoothstep(w-.17,w-.15,s); if(mid>0.)edge=max(edge,smoothstep(.10,.08,s)); return d+.030*(1.-edge)*step(y0+.05,p.y)*step(p.y,y0+h-.05); }
float eave(vec3 p,float y0,float W,float h){ vec3 q=p-vec3(0,y0,0); vec2 a=abs(q.xz); float m=max(a.x,a.y),o=max(m-W,max(q.y-h-.1,-q.y-.45)); if(o>.3)return o; float y=q.y-.065*pow(min(a.x,a.y)/W,5.)*pow(m/W,5.); float t=clamp((y-.11)/(h-.11),0.,1.); float w=W*mix(1.,.44,pow(t,.72)); float d=max((m-w)*.62,max(y-h,-y)); for(int i=0;i<5;i++){ float k=float(i); d=min(d,sdBox(q-vec3(0,-.035-.066*k,0),vec3(W*.76-.082*k,.035,W*.76-.082*k),.006)); } return d*.92; }
float tower(vec3 q){ float s=bx(q,-.1,.22,2.55,.03); s=min(s,body(q,.12,.46,2.2,1.)); s=min(s,bx(q,.58,.12,2.36,.02)); s=min(s,body(q,.70,1.12,1.62,1.)); s=min(s,bx(q,1.82,.14,1.86,.02)); s=min(s,bx(q,1.96,.06,1.24,.01));
 s=min(s,body(q,2.02,1.12,1.08,0.)); s=min(s,eave(q,3.48,1.74,.52)); s=min(s,bx(q,4.0,.05,.80,.01)); s=min(s,body(q,4.05,.44,.90,0.)); s=min(s,eave(q,4.83,1.50,.47)); s=min(s,bx(q,5.30,.05,.70,.01)); s=min(s,body(q,5.35,.42,.78,0.)); s=min(s,eave(q,6.11,1.28,.42));
 float t=max(length(q.xz)-.6,6.5-q.y); if(t>.2)return min(s,t); s=min(s,bx(q,6.53,.20,.36,.02)); s=min(s,bx(q,6.73,.05,.42,.01)); s=min(s,ell(q-vec3(0,6.82,0),vec3(.27,.20,.27))); s=min(s,cap2(q,vec3(0,6.95,0),vec3(0,7.95,0),.045,.028)); for(int i=0;i<4;i++){ float k=float(i); s=min(s,ell(q-vec3(0,7.12+.18*k,0),vec3(.20-.028*k,.05,.20-.028*k))); } return min(s,ell(q-vec3(0,7.96,0),vec3(.07,.09,.07))); }
float rad(float y){ float t=clamp((y-.42)/4.75,0.,1.); return .855+.60*(1.-smoothstep(.02,.94,t))+.035*sin(t*3.14159); }
float drum(vec3 q){ float s=min(sdBox(q-vec3(0,.10,0),vec3(1.76,.12,1.76),.03),sdBox(q-vec3(0,.32,0),vec3(1.62,.11,1.62),.03));
 float r=length(q.xz),top=5.17,c=max(r-1.6,abs(q.y-2.8)-2.4); if(c<.2){ float i=floor((q.y-.42)/CH),v=fract((q.y-.42)/CH),yy=.42+(i+.5)*CH,N=13.,a=atan(q.z,q.x)*N/6.2831853+h21(vec2(i,3.)); float k=floor(a),u=fract(a),rr=rad(mix(yy,q.y,.6))+(h21(vec2(i,mod(k,N)))-.5)*.045; float g=min(min(u,1.-u)*6.2831853/N*r,min(v,1.-v)*CH); rr-=.030*smoothstep(.030,.0,g)+.012*vn(vec2(a*4.,q.y*9.)); float b=max(r-rr,abs(q.y-(top+.42)*.5)-(top-.42)*.5); b=smax(b,-(r-.52),.02); b=smax(b,-sdBox(q-vec3(0,2.82,1.2),vec3(.235,.262,.9),.01),.02); s=min(s,b*.75); s=min(s,max(r-.6,abs(q.y-1.4)-1.0)); } else s=min(s,c);
 for(int i=0;i<2;i++){ float y=5.27+float(i)*.20; s=min(s,sdBox(vec3(q.x,q.y-y,abs(q.z)-.60),vec3(1.02,.095,.115),.02)); s=min(s,sdBox(vec3(abs(q.x)-.60,q.y-y,q.z),vec3(.115,.095,1.02),.02)); } return s; }
vec2 map(vec3 p){ SEE vec2 d=vec2(p.y+.03*vn(p.xz*2.)-(p.y<.2?.022*vn(p.xz*vec2(70.,16.))+.014*vn(p.xz*vec2(31.,8.)+5.):0.),1.); float s; vec3 q; if(p.x<0.){ q=TW(p); s=tower(q); if(s<.05)s-=.010*vn(q.xy*7.+q.zz*5.)+.004*vn(q.xy*30.+q.zz*21.); } else { q=ST(p); s=drum(q); if(s<.05)s-=.006*vn(q.xy*9.+q.zz*7.); s*=SC; } s=min(s,abs(p.x)+.06); return U(d,vec2(s,p.x<0.?2.:3.)); }
vec3 back(vec3 rd){ if(rd.x<0.)return mix(srgb(222.,208.,180.),srgb(112.,126.,114.),smoothstep(-.03,.40,rd.y)); vec3 c=mix(srgb(60.,70.,64.),srgb(17.,23.,24.),smoothstep(-.03,.36,rd.y)); vec2 u=vec2(rd.x/rd.z,rd.y/rd.z)*52.,i=floor(u),g=fract(u)-.5; float k=h21(i+2.); if(k<.13&&rd.y>.03){ vec2 o=(vec2(h21(i+1.7),h21(i+9.1))-.5)*.7; float z=.022+.05*pow(h21(i+5.),4.); c+=vec3(1.,.95,.84)*(.25+1.2*h21(i+8.))*smoothstep(z,z*.4,length(g-o)); } return c; }
M skin(float id,vec3 p,vec3 n){ side=p.x; if(id<1.5){ bool day=p.x<0.; M m=mk((day?mix(srgb(66.,72.,48.),srgb(104.,104.,70.),fbm(p.xz*2.)):mix(srgb(54.,62.,46.),srgb(84.,90.,62.),fbm(p.xz*3.)))*(.70+.22*vn(p.xz*vec2(74.,18.))+.26*vn(p.xz*vec2(8.,3.))),.95); float fog=smoothstep(-3.,-22.,p.z); m.c*=1.-fog; m.emit=back(vec3(day?-1.:1.,-.03,-1.))*fog; return m; }
 if(id<2.5){ vec3 q=TW(p); vec2 u=abs(n.y)>.6?q.xz:vec2(q.x+q.z,q.y); vec3 c=mix(srgb(136.,132.,120.),srgb(186.,181.,166.),fbm(u*1.7+2.)); c*=.86+.22*vn(u*44.)*vn(u*61.)+.1*vn(u*17.); c=mix(c,srgb(92.,90.,80.),smoothstep(.48,.80,fbm(vec2(u.x*3.6,u.y*.55)+5.))*.55*(1.-abs(n.y))); c=mix(c,srgb(112.,116.,82.),smoothstep(.52,.72,fbm(u*2.6+9.))*.6*smoothstep(-.2,.6,n.y+.3)); return mk(mix(c,srgb(206.,202.,184.),speck(u,.16,.14)*.4),.95); }
 vec3 q=ST(p); float i=floor((q.y-.42)/CH),a=atan(q.z,q.x)*13./6.2831853+h21(vec2(i,3.)),h=h21(vec2(i,floor(a)+.5)); vec2 u=vec2(atan(q.z,q.x)*1.2,q.y); if(q.y>5.17||q.y<.42)u=q.xz+q.yy; vec3 c=mix(srgb(128.,124.,112.),srgb(184.,177.,160.),fbm(u*3.)*.6+h*.45); c*=.84+.26*vn(u*42.)*vn(u*57.)+.1*vn(u*15.); return mk(mix(c,srgb(88.,88.,76.),smoothstep(.5,.78,fbm(vec2(u.x*4.,u.y*.7)+2.))*.45),.95); }
vec3 sky(vec3 rd){ if(side<0.)return mix(srgb(168.,160.,134.),srgb(146.,160.,152.),clamp(rd.y*.8+.3,0.,1.))*.72; vec3 c=mix(srgb(46.,48.,40.),srgb(70.,86.,92.),clamp(rd.y*.8+.4,0.,1.))*.5; c+=vec3(.66,.8,.9)*1.2*soft(rd,vec3(-.8,.7,.3),.4,.1); return c; }
${sun({ dir: [-.88, .34, .42], col: [2.9, 2.36, 1.72], blur: .02, gate: 'if(p.x>0.)return vec3(0);' })}
vec3 lamp(vec3 p,vec3 n,vec3 o,vec3 col){ o+=vec3(disk(),0.).xzy*.12; vec3 l=o-p; float r=length(l); l/=r; float nl=dot(n,l); if(nl<=0.)return vec3(0); return col*nl/(1.+r*r*.09)*vis(p+n*.012,l,r); }
M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); if(p.x<0.)m.emit+=m.c*direct(p,n); else m.emit+=m.c*(lamp(p,n,vec3(7.0,.4,5.0),vec3(4.8,3.7,2.5))+lamp(p,n,vec3(.5,.3,4.2),vec3(1.5,1.2,.86))); first=false; return m; }`;

// ---------- 땅을 자른 옆모습(하늘은 투명): 위로 갈수록 가까운 때. 오른쪽 층마다 그때의 것이 박혀 있다 ----------
// LAYERS: 층의 아래 끝(땅 높이 GY 에서 내려온 깊이). 쪽을 짜는 history.js 의 BANDS 와 같은 값이다
const LAYERS = [.32, .66, 1.05, 1.41, 9];
const STRATA = `
#define VSTEP .8
${LIB}${LOTUS}${SKINS}
${turn('jar', [LONG])}
${COMB}
const float GY=.80; const float LB[5]=float[5](${LAYERS.map(f)}); const float LZ[5]=float[5](.018,-.010,.012,-.014,.004);
float wob(float x,float i){ return .050*(vn(vec2(x*.9,i*7.))-.5)+.026*(vn(vec2(x*3.6,i*3.+2.))-.5)+.010*(vn(vec2(x*13.,i))-.5)+.004*vn(vec2(x*46.,i)); }
// x: 층의 번호, y: 가장 가까운 경계까지의 거리
vec2 layer(vec2 q){ float i=0.,m=9.; for(int k=0;k<4;k++){ float y=GY-LB[k]+wob(q.x,float(k)); if(q.y<y)i=float(k)+1.; m=min(m,abs(q.y-y)); } return vec2(i,m); }
float blade(vec2 q,float c,float s,float hi){ float d=1e3,i0=floor(q.x/c); for(int k=-3;k<=3;k++){ float i=i0+float(k),r=h21(vec2(i,s)),r2=h21(vec2(i,s+5.)); float h=hi*(.30+.70*r*r),b=(r2-.5)*1.3; vec2 a=vec2(q.x-(i+.5+(r2-.5)*.6)*c,q.y); float t=clamp(a.y/h,0.,1.); a.x-=b*h*t*t; d=min(d,max(abs(a.x)-.0056*(1.-t*t),a.y-h)); } return d*.55; }
float fb3(vec2 p){ return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15; }
// 1. 붉은 수막새  2. 항아리  3. 동전
vec3 A1(vec3 p){ vec3 q=p-vec3(1.90,GY-.845,.015); q.xy*=rot(.35); q.yz*=rot(.20); q.xz*=rot(-.24); return q; }
vec3 A2(vec3 p){ vec3 q=(p-vec3(1.53,GY-1.80,-.10))/.43; q.xy*=rot(-.36); q.yz*=rot(-.12); return q; }
vec3 A3(vec3 p){ vec3 q=p-vec3(1.60,GY-.150,.058); q.xy*=rot(.3); q.xz*=rot(-.5); q.yz*=rot(.35); return q; }
float shard(vec3 p,vec2 c,float a,float s,float t){ vec3 q=p-vec3(c,.0); float b=length(q)-s*1.7; if(b>.08)return b; q.xy*=rot(a); q.yz*=rot(t); vec3 k=q+vec3(0,0,1.7*s); float sh=abs(length(k.xz)-1.7*s)-.016; float e=max(max(abs(q.x+.22*q.y)-s*.8,abs(q.y-.18*q.x)-s*.52),dot(q.xy,vec2(.7,.72))-s*.62); return smax(sh,e+.05*s*vn(q.xy*30.),.006); }
float ground(vec2 q){ vec2 l=layer(q); int i=int(l.x); float r=LZ[i],k=l.x*5.3,calm=mix(.62,1.,smoothstep(.5,1.1,q.x));
 r+=.040*(fb3(q*vec2(1.7,3.)+k)-.5)+calm*(.022*(fb3(q*vec2(7.,13.)+k)-.5)+.010*(fb3(q*vec2(30.,44.)+k)-.5))+.004*vn(q*110.);
 r+=.010*speck(q+k,.052,.10*calm*calm)+.006*speck(q+k+3.,.024,.16*calm*calm); r-=.018*smoothstep(.020,.0,l.y);
 // 항아리와 기와는 판 자리에 놓인 듯 둘레가 조금 파였다
 r-=.05*exp(-dot((q-vec2(1.90,GY-.86))*4.2,(q-vec2(1.90,GY-.86))*4.2)); return r; }
vec2 map(vec3 p){ SEE vec2 q=p.xy,d; if(p.z>.16)d=vec2(p.z-.10,1.); else d=vec2((p.z-ground(q))*.55,1.);
 float top=GY+.022*(vn(vec2(q.x*2.4,1.))-.5)+.008*vn(vec2(q.x*18.,2.)); d.x=max(max(d.x,p.y-top),-p.z-.5);
 if(p.y>GY-.06&&p.y<GY+.24&&abs(p.z+.06)<.16){ float g=1e3; for(int k=0;k<4;k++){ float fk=float(k); g=min(g,max(blade(q-vec2(.013*fk,GY-.03),.019+.004*fk,2.+4.*fk,.19-.03*fk),abs(p.z+.012+.032*fk)-.002)); } d=U(d,vec2(g,2.)); }
 // 풀뿌리
 if(p.y>GY-.30&&p.y<GY){ float c=.085,i0=floor(q.x/c),g=1e3; for(int k=-1;k<=1;k++){ float i=i0+float(k),r=h21(vec2(i,31.)),dep=(.03+(q.x<.8?.07:.17)*r*r*r)*step(.35,h21(vec2(i,77.))),y=GY-q.y; float x=(i+.5+(r-.5)*.7)*c+.016*sin(y*26.+r*40.)+.010*sin(y*61.+r*9.); g=min(g,max(length(vec2(q.x-x,p.z-LZ[0]-.012))-.0030*(1.-y/max(dep,.01)*.8),y-dep)); } d=U(d,vec2(g*.5,7.)); }
 vec3 a=A1(p); float k=length(a.xy)-.185; if(max(k,abs(a.z)-.10)<.06){ float h=lotus(a.xy/.185)*.032; float chip=.030*smoothstep(.55,.8,vn(a.xy*13.+4.)); float dd=smax(k+chip,a.z-.060-h,.007); d=U(d,vec2(max(dd,-a.z-.05)*.5,3.)); } else d=U(d,vec2(max(k,abs(a.z)-.10)+.02,3.));
 a=A2(p); float j=jar(a); if(j<.15)j+=.010*comb(a); d=U(d,vec2(j*.43*.85,5.));
 a=A3(p); d=U(d,vec2(max(length(a.xy)-.062+.0,abs(a.z)-.007-.004*smoothstep(.050,.054,length(a.xy))),6.));
 if(q.x>.6&&q.y<GY-.30&&q.y>GY-.72){ d=U(d,vec2(shard(p,vec2(1.42,GY-.46),.5,.095,.35),4.)); d=U(d,vec2(shard(p,vec2(1.72,GY-.52),-.4,.125,-.30),4.)); d=U(d,vec2(shard(p,vec2(1.98,GY-.55),1.3,.070,.4),4.)); }
 return d; }
M skin(float id,vec3 p,vec3 n){ vec2 q=p.xy; if(id<1.5){ vec2 l=layer(q); float i=l.x,k=i*5.3,w=fb3(q*vec2(2.2,20.)+k),w2=fbm(q*vec2(2.6,4.)+k); vec3 a,b;
  if(i<.5){a=srgb(44.,34.,26.);b=srgb(72.,56.,42.);} else if(i<1.5){a=srgb(56.,55.,45.);b=srgb(80.,77.,63.);} else if(i<2.5){a=srgb(160.,140.,108.);b=srgb(196.,176.,142.);} else if(i<3.5){a=srgb(94.,48.,34.);b=srgb(124.,66.,46.);} else {a=srgb(36.,31.,28.);b=srgb(58.,48.,41.);}
  vec3 c=mix(a,b,clamp(w*.55+w2*.75-.12,0.,1.)); c*=1.-.34*smoothstep(.034,.0,l.y)*vn(vec2(q.x*7.,i)); c*=.80+.20*vn(q*70.)+.16*vn(q*150.);
  float calm=mix(.62,1.,smoothstep(.5,1.1,q.x)),s=max(speck(q+k,.052,.10*calm*calm),speck(q+k+3.,.024,.16*calm*calm)); c=mix(c,i==2.?srgb(220.,204.,170.):mix(b,srgb(150.,138.,118.),.45),s*.6); return mk(c,.97); }
 if(id<2.5)return mk(mix(srgb(58.,72.,40.),srgb(112.,118.,66.),h21(vec2(floor(q.x*46.),floor(p.z*30.))))*(.75+1.6*clamp(p.y-GY,0.,.2)),.9);
 if(id<3.5){ vec3 a=A1(p); M m=clay(mix(srgb(140.,66.,42.),srgb(178.,96.,64.),fbm(a.xy*14.)),a.xy*4.); m.c*=.56+.5*smoothstep(.0,.6,lotus(a.xy/.185)); return m; }
 if(id<4.5)return clay(mix(srgb(84.,86.,82.),srgb(126.,122.,110.),fbm(q*9.)),q*5.); if(id>6.5)return mk(srgb(104.,86.,62.),.9);
 if(id>5.5){ M m=mk(srgb(206.,140.,72.)*(.8+.3*vn(q*60.)),.34); m.metal=1.; return m; }
 vec3 a=A2(p); M m=stone(a,n,1.12); m.c*=1.-.4*comb(a); float mud=smoothstep(.46,.70,fbm(q*7.+3.)); m.c=mix(m.c,srgb(98.,70.,52.),mud*.5); return m; }
vec3 sky(vec3 rd){ return mix(srgb(150.,130.,108.),srgb(200.,206.,196.),clamp(rd.y*.6+.5,0.,1.))*.62; }
${sun({ dir: [-.74, .52, .56], col: [2.5, 2.16, 1.70], blur: .03, far: 1.4 })}${LIT}`;

// ---------- 박물관: 어두운 방, 좁은 조명 ----------
const ROOM = (spots, amb = .10, strip = 0) => `
vec3 lamp(vec3 p,vec3 n,vec3 o,vec3 at,float half1,vec3 col){ vec3 ax=normalize(at-o); o+=vec3(disk(),0.).xzy*.10; vec3 l=o-p; float r=length(l); l/=r; float nl=dot(n,l); if(nl<=0.)return vec3(0); float g=smoothstep(cos(half1),cos(half1*.62),dot(-l,ax)); if(g<=0.)return vec3(0); return col*g*nl/(r*r)*vis(p+n*.012,l,r); }
vec3 direct(vec3 p,vec3 n){ return ${spots.map(([o, at, half, col]) => `lamp(p,n,${v3(o)},${v3(at)},${f(half)},${v3(col)})`).join('+')}; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(60.,50.,42.),srgb(84.,96.,90.),clamp(rd.y*.6+.5,0.,1.))*${f(amb)}; ${strip ? 'c+=vec3(1.,.9,.74)*1.6*soft(rd,vec3(-.35,.8,.55),.30,.10);' : ''} return c; }
M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); m.emit+=m.c*direct(p,n)*(m.metal>.5?.30:1.); first=false; return m; }`;
const WALLS = `
float room(vec3 p){ return smin(p.z+2.2,p.y,.5)-.004*vn(p.xy*3.+p.zz*2.); }
M paint(vec3 p){ return mk(srgb(92.,100.,86.)*(.94+.08*fbm(p.xy*1.4+p.zz)),.9); }
M linen(vec3 c,vec3 p){ return mk(c*(.92+.06*vn(p.xz*70.)+.05*vn(p.xy*70.)),.92); }
`;
const CASE = `
#define VSTEP .85
${LIB}${LOTUS}${SKINS}${WALLS}
${turn('jar', [LONG])}
${COMB}
vec3 T1(vec3 p){ vec3 q=p-vec3(1.12,1.02,.95); q.xz*=rot(.22); q.yz*=rot(.24); q.xy*=rot(.2); return q; }
// 굵은고리 귀걸이: 굵은 고리, 작은 고리, 알갱이를 두른 구슬, 하트 모양 드리개
float heart(vec2 p){ p.x=abs(p.x); if(p.x+p.y>1.)return length(p-vec2(.25,.75))-.35355; vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y); }
float ring(vec3 p){ float d=length(vec2(length(p.xy)-.158,p.z))-.100; d=min(d,length(vec2(length((p-vec3(0,-.31,0)).zy)-.07,p.x))-.015); vec3 q=p-vec3(0,-.46,0); d=min(d,length(q)-.060); float a=mod(atan(q.z,q.x),.7854)-.3927,r=length(q.xz); d=min(d,length(vec3(r*cos(a)-.064,q.y,r*sin(a)))-.020); d=min(d,length(q+vec3(0,.075,0))-.026); d=min(d,cap2(q,vec3(0,-.06,0),vec3(0,-.20,0),.011,.011)); q.y+=.44; float h=heart(q.xy/.235)*.235; return min(d,extr(h,q.z+.5*q.x*q.x,.014,.008)); }
vec2 map(vec3 p){ SEE vec2 d=vec2(room(p),1.);
 d=U(d,vec2(sdBox(p-vec3(-.86,.55,-.1),vec3(1.05,.55,1.05),.015),2.)); d=U(d,vec2(sdBox(p-vec3(1.12,.20,1.0),vec3(.82,.20,.72),.015),2.)); d=U(d,vec2(sdBox(p-vec3(1.18,1.02,-.55),vec3(.46,1.02,.46),.015),2.));
 vec3 q=p-vec3(-.86,1.10,-.1); q.xz*=rot(.7); d=U(d,vec2((jar(q)+.009*comb(q))*.9,3.)); d=U(d,vec2(sdTorus(p-vec3(-.86,1.135,-.1),.50,.045),6.));
 q=T1(p); float k=length(q.xy)-.60; if(max(k,abs(q.z)-.3)<.12){ float h=lotus(q.xy/.60)*.095; float dd=smax(k+.03*smoothstep(.6,.85,vn(q.xy*5.)),q.z-.05-h,.018); d=U(d,vec2(max(dd,-q.z-.09)*.55,4.)); } else d=U(d,vec2(max(k,abs(q.z)-.3)+.03,4.));
 d=U(d,vec2(sdBox(p-vec3(1.12,.62,.72),vec3(.10,.24,.02),.008),6.));
 // 귀걸이는 가는 놋쇠 걸이에 걸려 있다
 const vec3 E=vec3(1.10,3.30,-.45); d=U(d,vec2(min(min(cap2(p,vec3(1.52,2.04,-.60),vec3(1.52,3.62,-.60),.017,.017),cap2(p,vec3(1.52,3.62,-.60),vec3(1.10,3.62,-.45),.017,.013)),min(cap2(p,vec3(1.10,3.62,-.45),vec3(1.10,3.35,-.45),.010,.010),sdCyl(p-vec3(1.52,2.055,-.60),.11,.016,.006))),7.));
 q=p-E; q.xz*=rot(.42); d=U(d,vec2(ring(q/1.06)*1.06*.85,5.));
 return d; }
M skin(float id,vec3 p,vec3 n){ if(id<1.5)return paint(p); if(id<2.5)return linen(srgb(132.,134.,118.),p); if(id<3.5){ vec3 q=p-vec3(-.86,1.10,-.1); q.xz*=rot(.7); M m=stone(q,n,1.1); m.c*=1.-.35*comb(q); return m; }
 if(id<4.5){ vec3 q=T1(p); M m=clay(mix(srgb(150.,76.,50.),srgb(186.,106.,72.),fbm(q.xy*4.)),q.xy); m.c*=.62+.45*smoothstep(0.,.6,lotus(q.xy/.60)); return m; }
 M m=mk(srgb(244.,190.,92.),.24); m.metal=1.; if(id>6.5){ m=mk(srgb(150.,112.,62.),.36); m.metal=1.; } else if(id>5.5)m=mk(srgb(40.,42.,38.),.5); return m; }
${ROOM([[[-4.4, 5.4, 4.6], [-.86, 2.1, -.1], .27, [70, 60, 46]], [[-1.7, 4.4, 6.4], [1.12, 1.0, .95], .13, [58, 49, 36]], [[3.9, 5.6, 3.4], [1.18, 2.95, -.5], .15, [44, 38, 28]], [[-.4, 6.6, 1.2], [.2, 2.2, -2.2], .62, [26, 24, 18]]], 1.1, 1)}`;
// 유리는 대부분 그대로 지나가고 조금만 비친다. 조명을 셈할 때에는 없는 것으로 친다(ghost)
const EMPTY = `
#define VSTEP .85
${LIB}${WALLS}
bool ghost=false; const vec3 GC=vec3(-1.95,1.74,.0),GB=vec3(.98,.80,.86);
vec2 map(vec3 p){ SEE vec2 d=vec2(room(p),1.);
 d=U(d,vec2(sdBox(p-vec3(-1.95,.46,.0),vec3(1.14,.46,1.02),.015),2.)); d=U(d,vec2(sdCyl(p-vec3(-1.95,.975,-.16),.50,.055,.012),3.));
 vec3 q=p-vec3(-1.42,.985,.66); q.xz*=rot(.22); q.yz*=rot(.75); d=U(d,vec2(sdBox(q,vec3(.19,.115,.008),.004),4.));
 if(!ghost){ q=p-GC; float g=abs(sdBox(q,GB,.004))-.008; g=max(g,-(q.y+GB.y-.03)); d=U(d,vec2(g,6.)); vec3 a=abs(q)-GB; float e=min(max(length(max(abs(a.xz)-.011,0.)),abs(q.y)-GB.y),min(max(length(max(abs(a.xy)-.011,0.)),abs(q.z)-GB.z),max(length(max(abs(a.yz)-.011,0.)),abs(q.x)-GB.x))); d=U(d,vec2(e-.003,5.)); }
 return d; }
M skin(float id,vec3 p,vec3 n){ if(id<1.5)return paint(p); if(id<2.5)return linen(srgb(132.,134.,118.),p); if(id<3.5)return linen(srgb(176.,172.,152.),p); if(id<4.5)return mk(srgb(226.,218.,198.),.9);
 if(id<5.5){ M m=mk(srgb(150.,176.,158.),.3); m.emit=srgb(168.,190.,168.)*.10; return m; }
 M m=mk(vec3(1),.02); vec3 v=normalize(p-camP); float c=abs(dot(v,n)),F=.045+.5*pow(1.-c,5.); if(rnd()<F){ m.metal=1.; m.c=vec3(.95,1.,.96); } else { m.trans=1.; m.ior=1.0001; } return m; }
${ROOM([[[-1.4, 6.4, 1.3], [-1.95, 1.0, -.1], .25, [66, 57, 43]], [[-1.9, 6.2, .4], [-1.95, 1.6, -2.2], .52, [13, 12, 9]], [[-.9, 6.6, 3.4], [-1.95, 2.3, -2.2], .20, [40, 36, 27]]], 1.0)
  .replace('M m=skin(id,p,n);', 'M m=skin(id,p,n); if(m.trans>.5||id>5.5)return m; ghost=true;').replace('first=false;', 'ghost=false; first=false;')
  .replace('return c; }', 'if(rd.z>.5){ float u=rd.x/rd.z+.42*rd.y/rd.z; c+=vec3(1.,.98,.84)*1.5*(smoothstep(-.158,-.144,u)*smoothstep(-.106,-.118,u)+.6*smoothstep(-.098,-.092,u)*smoothstep(-.080,-.086,u)); } return c; }')}`;

// 아래 끝을 장의 바탕색으로 풀어, 세로로 긴 장에서 그림 아래로 바탕이 이어지게 한다(high: 그림 높이의 몇 배)
const fade = (rgb, high) => `vec4 post(vec4 c,vec2 px){ return vec4(mix(${v3(rgb.map((v) => v / 255))},c.rgb,smoothstep(0.,R.y*${f(high)},px.y)),c.a); }`;

export default {
  'history-eaves': { w: 1600, h: 900, cam: [1.72, .92, 3.3], at: [-.66, -.62, -.2], fov: 37, apert: .022, focus: 3.5, exposure: 1, film: .6, spp: 640, quality: .88, step: .75, bounces: 5, post: fade([204, 203, 172], .12), glsl: EAVES },
  'history-roof': { w: 1600, h: 470, cam: [-1.1, 2.0, 9.4], at: [0, .66, 0], fov: 12.4, apert: 0, exposure: 1, film: .6, spp: 480, quality: .8, step: .75, bounces: 5, cut: true, glsl: EAVES.replace('RED=0.', 'RED=99.') },
  'history-goblet': { w: 1000, h: 1200, cam: [0, 2.5, 13], at: [0, 1.38, 0], fov: 13.6, apert: .02, focus: 12.6, exposure: 1, film: .6, spp: 480, quality: .82, step: .85, bounces: 6, cut: true, glsl: GOBLET },
  'history-dig': { w: 1600, h: 900, cam: [-.92, 5.5, 6.65], at: [-.92, -.42, 1.0], fov: 37, apert: .03, focus: 8.4, exposure: .95, film: .6, spp: 240, quality: .76, step: .75, bounces: 5, glsl: DIG },
  'history-stones': { w: 1600, h: 1480, cam: [0, 1.3, 20], at: [0, 4.35, 0], fov: 29.4, apert: .02, focus: 19.6, exposure: 1, film: .6, spp: 400, quality: .76, step: .85, bounces: 5, far: 60, glsl: STONES },
  'history-strata': { w: 1600, h: 740, cam: [0, 0, 20], at: [0, 0, 0], fov: 5.7248, exposure: 1, film: .6, spp: 400, quality: .72, step: .8, bounces: 4, cut: true, glsl: STRATA },
  'history-case': { w: 1100, h: 1240, cam: [.02, 2.5, 12], at: [.02, 1.92, 0], fov: 23, apert: .04, focus: 11.6, exposure: 1, film: .6, spp: 640, quality: .92, step: .8, bounces: 6, glsl: CASE },
  'history-empty': { w: 1600, h: 900, cam: [0, 2.3, 12], at: [0, 2.0, 0], fov: 23, apert: .03, focus: 11.4, exposure: 1, film: .6, grain: .012, spp: 900, quality: .94, step: .85, bounces: 12, post: fade([28, 33, 25], .10), glsl: EMPTY },
};
