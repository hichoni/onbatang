// '전시실 한 벽' 벌의 그림: 신문지를 붙여 만든 고래, 색연필을 꽂은 흙 고슴도치, 바퀴 달린 나무 코끼리, 모시 조각보, 긴 의자, 빈 전시실.
// 모두 바탕이 투명해서 쪽의 바탕색이 그대로 벽이 된다(바탕색을 바꾸면 옆방이 된다). 벽에 지는 그림자는 post 에서 그림의 자취를 흐려 만든다.
const f = (v) => { const t = (+v).toFixed(4); return t.replace(/0+$/, '').replace(/\.$/, '.0'); };
const v3 = (p) => `vec3(${p.map(f).join(',')})`;
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// 점들을 지나는 부드러운 길을 n 배로 촘촘하게
const curve = (pts, n) => { const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], out = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const u = k / n; out.push(pts[0].map((_, c) => { const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]; return b + .5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); })); } out.push(pts.at(-1)); return out; };

const LIB = `
vec2 map(vec3 p);
bool first=true;                       // 눈에서 바로 나간 빛인가(오려 낸 그림에서 벽과 바닥을 감춘다)
#define SEE if(distance(p,camP)<.4)first=true;
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
vec2 disk(){ float a=rnd()*6.2831853,q=sqrt(rnd()); return q*vec2(cos(a),sin(a)); }
float vis(vec3 ro,vec3 rd,float far){ float t=.015; for(int i=0;i<90;i++){ float h=map(ro+rd*t).x; if(h<.0008)return 0.; t+=h*.95; if(t>far)break; } return 1.; }
// 천장의 조명 하나: 자리, 비추는 곳, 퍼지는 각(코사인), 색, 전등의 크기(그림자의 번짐)
vec3 lamp(vec3 p,vec3 n,vec3 at,vec3 aim,float wide,vec3 col,float size){ vec3 ax=normalize(aim-at),s=normalize(cross(ax,vec3(0,0,1))),u=cross(s,ax); vec2 j=disk()*size; vec3 l=at+s*j.x+u*j.y-p; float d=length(l); l/=d; float nl=dot(n,l); if(nl<=0.)return vec3(0);
 float c=smoothstep(wide,wide+.12,dot(-l,ax)); if(c<=0.)return vec3(0); float far=d-.05; return col*c*nl*vis(p+n*.014,l,far)*36./(d*d); }
`;
// 조명을 하나씩 골라 비춘다(고른 만큼 세게)
const lit = (lamps) => `M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); int k=int(rnd()*${f(lamps.length)}); vec3 L=vec3(0);
${lamps.map(({ at, aim, wide = .8, col, size = .25 }, i) => ` ${i ? 'else ' : ''}if(k==${i})L=lamp(p,n,${v3(at)},${v3(aim)},${f(wide)},${v3(col)},${f(size)});`).join('\n')}
 m.emit+=m.c*L*${f(lamps.length)}; first=false; return m; }`;
// 벽에 지는 그림자: 그림의 자취를 아래로 밀고 흐려서 깐다. off(밀기), r(번짐) 은 그림 너비에 견준 값
const cast = ({ off = [0, -.035], r = .022, dark = .36, col = [.16, .04, .02] }) => `vec4 post(vec4 c,vec2 px){ float W=R.x,s=0.; vec2 o=px-vec2(${f(off[0])},${f(off[1])})*W; for(int i=0;i<420;i++){ float a=float(i)*2.39996,q=sqrt((float(i)+.5)/420.); s+=img(o+vec2(cos(a),sin(a))*q*${f(r)}*W).a*(1.-.55*q); } s/=420.*(1.-.55*.667); float sh=${f(dark)}*smoothstep(0.,1.,s); float al=c.a+sh*(1.-c.a); return vec4(al>0.?(c.rgb*c.a+vec3(${col.map(f)})*sh*(1.-c.a))/al:vec3(0),al); }`;

// ---------- 신문지 고래: 등뼈를 따라 놓은 타원 열 개를 잇고, 머리와 지느러미를 붙인다 ----------
const SPINE = { cy: [1.16, .72, .41, .20, .07, .0, -.03, -.03, .0, .05], ry: [.11, .17, .29, .46, .63, .76, .84, .84, .70, .34], rz: [.07, .14, .26, .42, .58, .72, .80, .81, .68, .34] };
const table = (name, a) => `const float ${name}[12]=float[12](${[2 * a[0] - a[1], ...a, 2 * a[9] - a[8]].map(f)});`;
const NEWS = `
// 찢은 신문지 조각: 돌려주는 값 xy 는 조각 안의 자리, z 는 조각의 번호, w 는 가장자리까지의 거리
vec4 scrap(vec2 q){ vec2 g=floor(q/.36); vec4 best=vec4(q,0.,.02); float top=-1.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 c=g+vec2(i,j); float h=h21(c+3.1),a=(h21(c+7.7)-.5)*2.6; vec2 o=(c+.5+(vec2(h21(c+1.3),h21(c+5.9))-.5)*.5)*.36,l=rot(a)*(q-o); vec2 b=vec2(.27+.08*h21(c+2.2),.20+.07*h21(c+9.4)); float e=.020*(vn(l*22.+c*3.)-.5)+.008*(vn(l*70.+c)-.5); vec2 w=b-abs(l)+e; float d=min(w.x,w.y); if(d>0.&&h>top){ top=h; best=vec4(l,h,d); } } return best; }
float ink(vec4 s){ vec2 l=s.xy; float k=fract(s.z*37.7),big=step(.80,k); float row=mix(.034,.078,big),v=l.y/row,r=floor(v),y=fract(v); float col=floor((l.x+4.)/.21),cx=fract((l.x+4.)/.21); float gut=smoothstep(.03,.06,cx)*smoothstep(.97,.94,cx); if(big>.5)gut=1.;
 float x=l.x/row; float word=step(.24,vn(vec2(x*1.5+r*17.3+col*5.,r*3.1+s.z*90.))); float g=vn(vec2(x*7.5+r*9.1,y*4.+r*5.7+s.z*40.)); float glyph=smoothstep(.40,.52,g); float line=smoothstep(.16,.26,y)*smoothstep(.86,.76,y); float txt=line*word*glyph*gut;
 float last=step(.9,h21(vec2(r,col+s.z*31.))); txt*=1.-last*step(.5,cx);
 float pic=step(.66,fract(s.z*91.3)); vec2 pc=l-vec2(.04,.02); float in1=step(abs(pc.x),.13)*step(abs(pc.y),.10); float tone=.30+.5*fbm(pc*9.+s.z*50.); return pic>.5&&in1>.5?tone*.75:txt*.82; }
`;
const WHALE = `${LIB}${NEWS}
${table('CY', SPINE.cy)}${table('RY', SPINE.ry)}${table('RZ', SPINE.rz)}
float cr(float a,float b,float c,float d,float u){ return b+.5*u*(c-a+u*(2.*a-5.*b+4.*c-d+u*(3.*(b-c)+d-a))); }
vec3 spine(float x){ float t=clamp((x+3.1)/6.3,0.,1.)*8.9999; int i=int(t); float u=t-float(i); return vec3(cr(CY[i],CY[i+1],CY[i+2],CY[i+3],u),cr(RY[i],RY[i+1],RY[i+2],RY[i+3],u),cr(RZ[i],RZ[i+1],RZ[i+2],RZ[i+3],u)); }
float lip(float x){ return -.17+.12*pow((x-2.55)/.85,2.); }                                  // 입: 코끝에서 눈 아래까지
float under(float x){ return x>1.72?lip(x):mix(-.40,-.047,smoothstep(-.6,1.72,x)); }        // 배의 흰 종이가 시작되는 높이
float trunk(vec3 p){ vec3 s=spine(p.x); vec2 q=vec2((p.y-s.x)/s.y,p.z/s.z); float d=(length(q)-1.)*min(s.y,s.z); float dx=abs(p.x-.05)-3.15; d=dx>0.?length(vec2(max(d,0.),dx)):d; d=smin(d,ell(p-vec3(2.42,.03,0),vec3(1.14,.68,.66)),.30); return smin(d,ell(p-vec3(1.95,-.26,0),vec3(1.42,.66,.70)),.22); }
// 가슴지느러미: 뿌리에서 뒤로 휘는 긴 날. z 는 뿌리가 붙은 쪽
vec3 finAt(vec3 p,float sd){ vec3 q=p-vec3(1.18,-.42,.60*sd); q.z*=sd; q.yz=rot(-.62)*q.yz; q.xy=rot(-.62)*q.xy; return q; }
float fin(vec3 p,float sd){ vec3 q=finAt(p,sd); float s=clamp(-q.y/1.95,0.,1.); q.x+=.42*s*s; q.z+=.16*s*s; float w=.30*sqrt(max(1.-s*s*s,0.))*(1.-.34*s)+.012*sin(s*26.)*s; vec2 k=vec2(abs(q.x)-w,abs(q.y+.97)-.97); float d2=min(max(k.x,k.y),0.)+length(max(k,0.)); return extr(d2,q.z,.055*(1.-.5*s),.03)*.75; }
// 꼬리지느러미: 등뼈 끝에서 조금 비틀어 넓은 면이 보이게 한다
vec3 tailAt(vec3 p){ vec3 q=p-vec3(-3.02,1.10,0); q.xy=rot(-.62)*q.xy; q.yz=rot(1.02)*q.yz; return vec3(-q.x,q.z,q.y); }
float fluke(vec3 p){ vec3 q=tailAt(p); float b=abs(q.y),k=min(b/1.28,1.2); q.z-=.12*k*k; float lead=-.06+.98*pow(k,1.2),trail=.40+.24*smoothstep(0.,.30,b)+.28*pow(k,2.4); float d2=smax((lead-q.x)*.74,(q.x-trail)*.88,.05); d2=max(d2,-q.x-.12); return extr(d2,q.z,.048,.03)*.75; }
float dorsal(vec3 p){ vec3 q=p-vec3(-1.30,.62,0); float y=clamp(q.y/.36,0.,1.); float xr=.42-.74*pow(y,.8),xl=-.22-.10*y*y; float d2=smax(smax((q.x-xr)*.6,xl-q.x,.05),abs(q.y-.08)-.28,.04); return extr(d2,q.z,.045,.03)*.75; }
vec2 whale(vec3 p){ float b=sdBox(p-vec3(-.1,.1,.1),vec3(4.1,2.1,1.9),0.); if(b>.4)return vec2(b,1.); float d=trunk(p); float id=1.; 
 float t=fluke(p); d=smin(d,t,.10); d=smin(d,dorsal(p),.10); float g=min(fin(p,1.),fin(p,-1.)); d=smin(d,g,.05);
 if(d<.06){ vec3 s=spine(p.x); float below=under(p.x)-p.y; bool throat=p.x>-1.7&&g>.03&&below>0.&&t>.03;
  if(throat){ float a=atan(p.z,-(p.y-s.x)); float fade=smoothstep(-1.7,-.6,p.x)*smoothstep(3.42,3.0,p.x)*smoothstep(0.,.06,below); d+=.020*fade*(.5+.5*cos(a*24.)); d-=.012*smoothstep(0.,.02,below); }
  float m=p.x>1.70?abs(p.y-lip(p.x)):length(p.xy-vec2(1.70,lip(1.70))); d+=.050*smoothstep(.045,.0,m)*step(.2,abs(p.z)+step(3.,p.x));
  d+=.030*(fbm(p.xy*2.1+p.z*1.3)-.5); }
 vec3 o=vec3(p.xy-vec2(1.44,.19),abs(p.z)); float e=length(o-vec3(0,0,.905))-.082; d=smin(d,length(o-vec3(0,.01,.78))-.15,.08); return U(vec2(d,id),vec2(e,2.)); }
vec2 skinUV(vec3 p){ if(fluke(p)<.02){ vec3 q=tailAt(p); return q.xy+vec2(9.,3.); } if(min(fin(p,1.),fin(p,-1.))<.02){ vec3 q=finAt(p,sign(p.z)); return q.xy+vec2(21.,7.); } vec3 s=spine(p.x); return vec2(p.x,atan(p.y-s.x,abs(p.z))*.86+(p.z<0.?5.:0.)); }
M paperSkin(vec3 p){ vec3 s=spine(p.x); M m=mk(vec3(1),.92); vec2 q=skinUV(p); vec4 c=scrap(q); float k=fract(c.z*53.1); vec3 sheet=mix(srgb(236.,229.,212.),srgb(206.,198.,180.),k*k); if(k>.93)sheet=srgb(214.,164.,66.); else if(k>.885)sheet=srgb(70.,122.,116.); else if(k>.85)sheet=srgb(216.,146.,128.);
 float below=under(p.x)-p.y; bool body=min(fluke(p),min(fin(p,1.),fin(p,-1.)))>.02; float white=body?smoothstep(-.012,.012,below+.03*(vn(p.xy*16.)-.5)):0.;
 vec3 up=sheet*(1.-ink(c)*.74); up*=mix(.60,1.,smoothstep(.0,.012,c.w)); up*=.95+.09*vn(q*30.); 
 vec3 lo=srgb(246.,241.,230.)*(.93+.08*vn(q*vec2(6.,40.))); m.c=mix(up,lo,white); float mo=p.x>1.70?abs(p.y-lip(p.x)):length(p.xy-vec2(1.70,lip(1.70))); if(body)m.c=mix(m.c,srgb(247.,242.,230.),smoothstep(.004,-.004,length(p.xy-vec2(1.44,.19))-.155-.012*vn(p.xy*30.))); if(body)m.c*=mix(.30,1.,smoothstep(.008,.03,mo)); return m; }
`;
// 실을 묶는 자리: 고래의 등에서 네 곳(고래를 돌린 만큼 옮겨 적는다)
const turn = ([x, y, z]) => { const a = -.30, b = .10, X = Math.cos(b) * x - Math.sin(b) * y, Y = Math.sin(b) * x + Math.cos(b) * y; return [Math.cos(a) * X - Math.sin(a) * z, Y, Math.sin(a) * X + Math.cos(a) * z]; };
const TIES = [[-2.55, .93, 0], [-.72, .68, 0], [.95, .78, 0], [2.42, .68, 0]].map((p) => v3(turn(p)));
const COVER = `${WHALE}
mat3 pose(){ float a=-.30,b=.10; mat3 Y=mat3(cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)),Z=mat3(cos(b),sin(b),0,-sin(b),cos(b),0,0,0,1); return Y*Z; }
const vec3 TIE[4]=vec3[4](${TIES});
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) d=vec2(min(p.z+2.6,p.y+4.6),0.); vec2 w=whale(p*pose()); d=U(d,w);
 if(p.y>.2){ float t=1e5; for(int i=0;i<4;i++){ vec3 a=TIE[i]; t=min(t,max(length((p-a).xz-vec2(.02,-.05)*(p.y-a.y))-.0062,a.y-.03-p.y)); } d=U(d,vec2(t,3.)); }
 return d; }
M skin(float id,vec3 p,vec3 n){ if(id>2.5)return mk(srgb(232.,220.,200.),.9); if(id<.5)return mk(p.z<-2.5?srgb(168.,74.,54.):srgb(176.,150.,120.),.95); if(id<1.5)return paperSkin(p*pose()); M m=mk(srgb(24.,20.,20.),.12); m.coat=1.; return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(150.,120.,100.),srgb(232.,226.,220.),smoothstep(-.3,.9,rd.y))*.55; return c; }
${lit([{ at: [-3.2, 7.4, 7.2], aim: [.4, 0, 0], wide: .86, col: [3.9, 3.6, 3.15], size: .35 }, { at: [6.5, 6.6, 3.5], aim: [1.2, 0, 0], wide: .86, col: [1.5, 1.36, 1.2], size: .3 }])}`;

// ---------- 흙 고슴도치: 등에 색연필을 꽂은 연필꽂이. 좌대 위에 선다 ----------
const QUILLS = (() => { const r = rng(41), out = []; for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) { const u = -.22 + i * .235 + (k % 2) * .1, w = -1.12 + k * .448 + (r() - .5) * .12; if (Math.abs(w) > 1.2) continue; const x = u + (r() - .5) * .06, sx = Math.max(-1, Math.min(1, (x - .12) / .80)), rad = Math.sqrt(1 - sx * sx * .92), y = .47 + .50 * rad * Math.cos(w * .95), z = .52 * rad * Math.sin(w * .95);
  const n = [(x - .12) / .64 + .42, (y - .47) / .25 + .55, z / .27 * .82], l = Math.hypot(...n); out.push({ at: [x, y, z], dir: n.map((v) => v / l), len: .78 + r() * .26, tone: Math.floor(r() * 7.99) }); } return out; })();
const HOG = `${LIB}
const vec4 QA[${QUILLS.length}]=vec4[${QUILLS.length}](${QUILLS.map((q) => `vec4(${[...q.at, q.len].map(f)})`)}); const vec4 QD[${QUILLS.length}]=vec4[${QUILLS.length}](${QUILLS.map((q) => `vec4(${[...q.dir, q.tone].map(f)})`)});
float hogBody(vec3 p){ vec3 q=p; q.z=abs(q.z); float d=ell(p-vec3(.14,.47,0),vec3(.82,.50,.54)); d=smin(d,cap2(p,vec3(-.42,.42,0),vec3(-1.02,.31,0),.31,.085),.26); d=smin(d,ell(q-vec3(-.36,.80,.29),vec3(.06,.135,.12)),.06); d=smin(d,ell(q-vec3(-.36,.07,.30),vec3(.17,.09,.12)),.05); d=smin(d,ell(q-vec3(.52,.07,.32),vec3(.18,.09,.13)),.05); d=smax(d,-p.y+.005,.03);
 if(d<.08) d+=.030*(fbm(p.xy*3.1+p.zz*2.3)-.5)+.006*(vn(p.xy*17.+p.zz*13.)-.5); return d; }
vec3 axisAt(vec3 p,int k){ vec3 u=QD[k].xyz,t=normalize(cross(u,vec3(.3,.1,1.))),b=cross(u,t),w=p-QA[k].xyz; return vec3(dot(w,t),dot(w,b),dot(w,u)); }
vec2 quills(vec3 p){ float b=length(p-vec3(.5,.95,0))-1.45; if(b>.3)return vec2(b,10.); float m=1e5; int k=0; for(int i=0;i<${QUILLS.length};i++){ vec3 a=QA[i].xyz; float h=clamp(dot(p-a,QD[i].xyz),0.,QA[i].w); float d=length(p-a-QD[i].xyz*h); if(d<m){m=d;k=i;} } if(m>.16)return vec2(m-.06,10.); vec3 q=axisAt(p,k); float len=QA[k].w; float r=min(.046,(len-q.z)*.25+.003); vec2 a=abs(q.xy); float hx=max(a.x*.866+a.y*.5,a.y)-r; float d=max(hx*.95,max(q.z-len,-q.z-.12)); return vec2(d,10.+float(k)); }
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) d=vec2(min(p.z+3.4,p.y+4.2),0.);
 d=U(d,vec2(sdBox(p-vec3(.02,-2.6,0),vec3(1.30,2.6,.95),.014),1.)); float bb=sdBox(p-vec3(.2,.5,0),vec3(1.6,.75,.9),0.); d=U(d,bb>.3?vec2(bb,2.):vec2(hogBody(p),2.)); d=U(d,quills(p)); if(bb<.3){ d=U(d,vec2(length(p-vec3(-1.09,.345,0))-.088,3.)); d=U(d,vec2(length(vec3(p.x+.665,p.y-.545,abs(p.z)-.222))-.056,3.)); } return d; }
M skin(float id,vec3 p,vec3 n){ if(id<.5)return mk(p.z<-3.3?srgb(48.,96.,92.):srgb(176.,150.,120.),.95); if(id<1.5)return mk(srgb(244.,240.,230.)*(.98+.02*vn(p.xy*30.)),.9);
 if(id<2.5){ M m=mk(srgb(214.,186.,152.)*(.86+.2*fbm(p.xy*5.+p.zz*3.)+.05*vn(p.xy*60.)),.93); float g=p.x+.30*p.y+.12*sin(p.y*7.+1.)+.05*sin(p.y*19.+p.z*5.)-.02; float k=smoothstep(-.012,.012,g)*step(.20+.05*sin(p.x*8.)+.03*sin(p.x*21.+1.),p.y); vec3 gl=mix(srgb(116.,62.,38.),srgb(152.,86.,48.),fbm(p.xy*6.+p.zz*4.)); if(k>.5){ m.c=gl*(.8+.3*vn(p.xy*22.)); m.coat=1.; m.rough=.3; } return m; }
 if(id<3.5){ M m=mk(srgb(26.,20.,18.),.10); m.coat=1.; return m; }
 int k=int(id-9.5); vec3 q=axisAt(p,k); float len=QA[k].w,h=len-q.z,a=atan(q.y,q.x); int t=int(QD[k].w); vec3 c=t==0?srgb(196.,62.,40.):t==1?srgb(226.,170.,52.):t==2?srgb(40.,122.,112.):t==3?srgb(236.,152.,134.):t==4?srgb(240.,232.,212.):t==5?srgb(112.,56.,72.):t==6?srgb(214.,112.,58.):srgb(134.,160.,120.);
 if(h<.060){ return mk(c*.92,.6); } if(h<.178+.012*cos(a*6.)) return mk(srgb(226.,188.,140.)*(.9+.14*vn(vec2(a*6.,h*30.))),.85); M m=mk(c,.28); m.coat=1.; return m; }
vec3 sky(vec3 rd){ return mix(srgb(96.,112.,108.),srgb(226.,226.,222.),smoothstep(-.3,.9,rd.y))*.50; }
${lit([{ at: [-4.6, 6.8, 6.2], aim: [.1, .5, 0], wide: .86, col: [3.6, 3.3, 2.9], size: .32 }, { at: [5.6, 6.4, 1.6], aim: [.3, .5, 0], wide: .86, col: [1.9, 1.75, 1.55], size: .3 }])}`;

// ---------- 바퀴 달린 나무 코끼리: 합판을 오려 겹쳤다. trunkLine 은 연필 밑그림(gallery-ink.mjs)과 같은 모양이다 ----------
const TRUNK = curve([[-1.02, 1.22, .30], [-1.40, .98, .215], [-1.545, .64, .160], [-1.66, .40, .130], [-1.98, .33, .110], [-2.16, .47, .100]], 3);
const ROPE = curve([[-.62, .36, 0], [-1.05, .10, .22], [-1.55, .025, .56], [-2.05, .025, .62], [-2.32, .025, .40], [-2.16, .025, .16], [-2.50, .025, -.02]], 3), SEG = (list, name) => `const vec3 ${name}[${list.length}]=vec3[${list.length}](${list.map(v3)});`;
const ELE = `${LIB}
${SEG(TRUNK, 'TRK')}
float box2(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
float seg2(vec2 p,vec2 a,vec2 b,float r1,float r2){ vec2 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float cutout(vec2 p){ float d=ell(vec3(p-vec2(.22,1.16),0),vec3(1.04,.62,1.)); d=smin(d,length(p-vec2(-.84,1.40))-.47,.22); float t=1e5; for(int i=0;i<${TRUNK.length - 1};i++)t=min(t,seg2(p,TRK[i].xy,TRK[i+1].xy,TRK[i].z,TRK[i+1].z)); d=smin(d,t,.10); float l=min(box2(p-vec2(-.42,.56),vec2(.235,.40),.10),box2(p-vec2(.80,.56),vec2(.235,.40),.10)); return smin(d,l,.10); }
float wheel(vec3 p){ float l=length(p.xy); float d=extr(l-.315,p.z,.055,.018); return max(d,-max(l-.20,.018-abs(p.z)+.022)); }
mat3 pose(){ float a=.34; return mat3(cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)); }
${SEG(ROPE, 'CORD')}
vec2 map(vec3 w){ vec3 p=w; SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) d=vec2(min(w.y,w.z+3.4),0.); p=w*pose(); float bb=sdBox(p-vec3(-.3,1.,0),vec3(2.7,1.1,1.),0.); if(bb>.3)return U(d,vec2(bb,1.)); vec2 c=p.xy; vec3 q=vec3(p.xy,abs(p.z));
 float e=cutout(c); d=U(d,vec2(extr(e,p.z,.085,.02),1.)); 
 float ear=length((c-vec2(-.52,1.36))/vec2(.86,1.))-.40; ear=smax(ear,-(c.x+.98)*1.,.06); d=U(d,vec2(extr(ear*.86,q.z-.135,.045,.018),2.));
 d=U(d,vec2(wheel(vec3(c-vec2(-.42,.315),q.z-.21)),3.)); d=U(d,vec2(wheel(vec3(c-vec2(.80,.315),q.z-.21)),3.)); d=U(d,vec2(min(sdCyl(vec3(c.x+.42,p.z,c.y-.315),.055,.30,.01),sdCyl(vec3(c.x-.80,p.z,c.y-.315),.055,.30,.01)),4.));
 d=U(d,vec2(sdCyl(vec3(c.x+1.06,p.z,c.y-1.50),.052,.095,.01),5.)); float tl=cap2(p,vec3(1.16,1.36,0),vec3(1.36,1.12,.05),.030,.026); tl=smin(tl,cap2(p,vec3(1.36,1.12,.05),vec3(1.38,.86,.08),.026,.03),.03); tl=smin(tl,ell(p-vec3(1.385,.78,.08),vec3(.05,.10,.05)),.04); d=U(d,vec2(tl,6.));
 float s=1e5; for(int i=0;i<${ROPE.length - 1};i++)s=min(s,cap2(p,CORD[i],CORD[i+1],.020,.020)); d=U(d,vec2(s,6.)); d=U(d,vec2(length(p-CORD[${ROPE.length - 1}]-vec3(-.07,.085,0))-.11,7.)); return d; }
vec3 wood(vec3 c,vec2 q,float k){ float g=fbm(vec2(q.x*1.6+k,q.y*13.+1.4*vn(q*1.7+k)))+.35*vn(vec2(q.x*5.,q.y*70.)); return c*(.66+.46*g); }
M skin(float id,vec3 w,vec3 n){ vec3 p=w*pose(); if(id<.5)return mk(w.z<-3.3?srgb(206.,162.,70.):srgb(196.,156.,108.),.95); float side=abs((n*pose()).z); if(id<1.5){ M m=mk(wood(srgb(226.,196.,152.),p.xy,2.),.62); if(side<.6){ float l=fract(p.z/.0425+.5); m.c=mix(srgb(214.,170.,116.),srgb(158.,110.,68.),step(.5,l)); } return m; }
 if(id<2.5){ M m=mk(srgb(158.,58.,42.)*(.88+.16*vn(p.xy*vec2(5.,40.))),.42); if(side<.6)m.c=srgb(206.,160.,108.); return m; } if(id<3.5){ M m=mk(srgb(32.,80.,76.)*(.88+.16*vn(p.xy*vec2(40.,5.))),.4); float l=length(p.xy-vec2(p.x<.2?-.42:.80,.315)); if(side<.6&&l>.25)m.c=srgb(200.,154.,102.); return m; }
 if(id<4.5)return mk(srgb(232.,204.,160.),.6); if(id<5.5){ M m=mk(srgb(30.,24.,22.),.2); m.coat=1.; return m; } if(id<6.5)return mk(srgb(236.,226.,204.)*(.75+.35*step(.5,fract((p.x+p.y+p.z)*16.))),.95); M m=mk(srgb(196.,66.,42.),.3); m.coat=1.; return m; }
vec3 sky(vec3 rd){ return mix(srgb(150.,128.,96.),srgb(232.,228.,220.),smoothstep(-.3,.9,rd.y))*.55; }
${lit([{ at: [-3.6, 7.2, 6.4], aim: [-.2, .8, 0], wide: .86, col: [3.7, 3.4, 2.95], size: .32 }, { at: [5.8, 6.4, 2.4], aim: [0, .8, 0], wide: .86, col: [1.7, 1.55, 1.38], size: .3 }])}`;
// 바닥에 닿은 자리의 그늘: [가운데 x, y, 반너비, 반높이, 진하기]. 그림의 너비, 높이에 견준 값(아래가 0)
const ground = (spots, wall) => `${wall ? cast(wall).replace('vec4 post', 'vec4 behind') : 'vec4 behind(vec4 c,vec2 px){return c;}'}
vec4 post(vec4 c0,vec2 px){ vec4 c=behind(c0,px); vec2 u=px/R; float s=0.; ${spots.map(([x, y, w, h, k]) => `{ vec2 q=(u-vec2(${f(x)},${f(y)}))/vec2(${f(w)},${f(h)}); s=1.-(1.-s)*(1.-${f(k)}*exp(-dot(q,q)*2.2)); }`).join(' ')} float al=c.a+s*(1.-c.a); return vec4(al>0.?(c.rgb*c.a+vec3(.10,.05,.02)*s*(1.-c.a))/al:vec3(0),al); }`;

// ---------- 모시 조각보: 크기가 다른 네모를 이어 붙여 대나무 막대에 걸었다 ----------
const PATCH = (() => { const r = rng(77), out = []; const cutUp = (x0, y0, x1, y1, n) => { const w = x1 - x0, h = y1 - y0; if (!n || Math.max(w, h) < .46 || (n < 3 && w * h < .75 && r() < .42)) { out.push([x0, y0, x1, y1]); return; } const t = r() < .5 ? .24 + r() * .14 : .62 + r() * .14; if (w > h * (.75 + r() * .5)) { const c = x0 + w * t; cutUp(x0, y0, c, y1, n - 1); cutUp(c, y0, x1, y1, n - 1); } else { const c = y0 + h * t; cutUp(x0, y0, x1, c, n - 1); cutUp(x0, c, x1, y1, n - 1); } }; cutUp(-1.2, -1.55, 1.2, 1.55, 5);
  // 맞닿은 조각에는 같은 색을 쓰지 않는다. 옅은 모시가 반쯤, 나머지가 물들인 천
  const touch = (a, b) => a[0] < b[2] + .01 && b[0] < a[2] + .01 && a[1] < b[3] + .01 && b[1] < a[3] + .01, done = []; for (const b of out) { const near = done.filter((d) => touch(b, d)).map((d) => d[4]); let t, n = 0; do t = r() < .5 ? [0, 4, 7, 10, 11][Math.floor(r() * 4.99)] : [1, 2, 3, 5, 6, 8, 9][Math.floor(r() * 6.99)]; while (near.includes(t) && n++ < 40); done.push([...b, t]); } return done; })();
const CLOTH = `${LIB}
const vec4 PB[${PATCH.length}]=vec4[${PATCH.length}](${PATCH.map((b) => `vec4(${b.slice(0, 4).map(f)})`)}); const float PT[${PATCH.length}]=float[${PATCH.length}](${PATCH.map((b) => f(b[4]))});
float fold(vec2 q){ float k=smoothstep(1.55,-1.2,q.y); return k*(.105*sin(q.x*5.2+.7*sin(q.y*1.3))+.055*sin(q.x*10.3+1.3+.9*q.y))+.02*(vn(q*2.6)-.5); }
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) d=vec2(min(p.z+.55,p.y+4.),0.); vec2 q=p.xy; q.x+=.02*sin(q.y*2.1)*smoothstep(1.4,-1.5,q.y); float e=.010*sin(q.x*7.)*step(q.y,0.); vec2 k=abs(q)-vec2(1.2,1.55+e); float d2=min(max(k.x,k.y),0.)+length(max(k,0.)); d=U(d,vec2(extr(d2,p.z-fold(q),.010,.006)*.62,1.));
 vec3 b=p-vec3(0,1.60,.0); float nd=length(vec2(b.x-.62*floor(b.x/.62+.5)-.11,0.)); d=U(d,vec2(sdCyl(b.yxz,.048+.010*smoothstep(.03,.0,nd),1.42,.02),2.)); if(p.y>1.5){ float s=min(length(p.xz-vec2(-1.30+.12*(p.y-1.6),0.)),length(p.xz-vec2(1.30-.12*(p.y-1.6),0.)))-.0058; d=U(d,vec2(max(s,1.6-p.y),3.)); } return d; }
vec3 dye(float t){ return t<.5?srgb(240.,228.,204.):t<1.5?srgb(224.,166.,58.):t<2.5?srgb(186.,72.,48.):t<3.5?srgb(36.,92.,88.):t<4.5?srgb(238.,212.,196.):t<5.5?srgb(128.,164.,150.):t<6.5?srgb(108.,54.,70.):t<7.5?srgb(240.,232.,214.):t<8.5?srgb(222.,126.,98.):t<9.5?srgb(70.,88.,116.):t<10.5?srgb(232.,202.,130.):srgb(196.,204.,190.); }
M skin(float id,vec3 p,vec3 n){ if(id<.5)return mk(p.z<-.4?srgb(222.,176.,162.):srgb(196.,156.,108.),.95); if(id<1.5){ vec2 q=p.xy; q.x+=.02*sin(q.y*2.1)*smoothstep(1.4,-1.5,q.y); q+=.008*(vec2(vn(q*5.),vn(q*5.+9.))-.5); float e=1.; vec3 c=vec3(.8); float t=0.; for(int i=0;i<${PATCH.length};i++){ vec4 b=PB[i]; vec2 w=min(q-b.xy,b.zw-q); float m=min(w.x,w.y); if(m>=-.012&&m>-.5){ if(m>=0.){ c=dye(PT[i]); e=m; t=float(i); } } }
  vec2 g=q*92.; float th=.5+.5*sin(g.x*6.2831)*sin(g.y*6.2831); float sl=vn(vec2(q.x*3.+t,q.y*160.))*.6+vn(vec2(q.x*160.,q.y*3.+t*2.))*.6; c*=.86+.10*sl+.05*th; float seam=smoothstep(.030,.024,e); c*=mix(1.,.70,seam); c*=mix(1.,1.16,smoothstep(.006,.0,abs(e-.027))); float along=fract((q.x+q.y)*17.); c=mix(c,srgb(246.,238.,220.),smoothstep(.0045,.002,abs(e-.040))*step(.38,along)*.8); return mk(c,.95); }
 if(id<2.5){ float nd=abs(p.x-.62*floor(p.x/.62+.5)-.11); return mk(srgb(206.,170.,104.)*(.82+.25*vn(vec2(p.x*3.,p.y*90.)))*mix(.62,1.,smoothstep(.004,.016,nd)),.5); } return mk(srgb(232.,220.,200.),.9); }
vec3 sky(vec3 rd){ return mix(srgb(170.,140.,120.),srgb(236.,232.,226.),smoothstep(-.3,.9,rd.y))*.62; }
${lit([{ at: [-6.6, 3.8, 3.0], aim: [0, 0, 0], wide: .80, col: [4.6, 4.25, 3.7], size: .3 }, { at: [3.6, 6.6, 6.2], aim: [0, 0, 0], wide: .86, col: [1.3, 1.2, 1.08], size: .3 }])}`;

// ---------- 전시실의 긴 의자: 사람 대신 놓여 크기를 알려 준다 ----------
const BENCH = `${LIB}
vec2 map(vec3 p){ SEE vec2 d=vec2(1e5,0.); if(!(cut&&first)) d=vec2(min(p.y,p.z+1.6),0.); vec3 q=vec3(abs(p.x),p.yz); float top=1e5; for(int i=0;i<4;i++)top=min(top,sdBox(p-vec3(0,.43,-.165+.11*float(i)),vec3(.86,.035,.050),.008)); d=U(d,vec2(top,1.)); d=U(d,vec2(min(sdBox(q-vec3(.62,.197,0),vec3(.022,.197,.19),.004),sdBox(q-vec3(0,.36,0),vec3(.62,.022,.03),.004)),2.)); return d; }
M skin(float id,vec3 p,vec3 n){ if(id<.5)return mk(p.z<-1.5?srgb(176.,74.,52.):srgb(196.,156.,108.),.95); if(id<1.5){ float k=floor((p.z+.22)/.11); return mk(srgb(214.,168.,112.)*(.78+.34*fbm(vec2(p.x*1.6+k*7.,p.z*30.+k*3.))),.5); } return mk(srgb(44.,38.,36.),.5); }
vec3 sky(vec3 rd){ return mix(srgb(150.,128.,96.),srgb(232.,228.,220.),smoothstep(-.3,.9,rd.y))*.55; }
${lit([{ at: [-2.6, 5.4, 4.4], aim: [0, .3, 0], wide: .86, col: [2.2, 2.0, 1.75], size: .3 }, { at: [3.6, 5.4, 1.4], aim: [0, .3, 0], wide: .86, col: [1.0, .9, .8], size: .3 }])}`;

export default {
  'gallery-whale': { w: 1360, h: 1105, cam: [-.55, -1.5, 15], at: [-.55, .95, 0], fov: 24.6, cut: true, spp: 128, bounces: 5, exposure: .92, sat: 1.05, quality: .62, far: 40, glsl: COVER, post: cast({}) },
  'gallery-near': { w: 1200, h: 1200, cam: [2.4, -.5, 7.4], at: [1.30, -.02, .55], fov: 19, spp: 200, bounces: 5, exposure: .84, sat: 1.05, quality: .62, far: 40, glsl: COVER },
  'gallery-hog': { w: 1200, h: 1400, cam: [.16, 1.5, 9.5], at: [.16, .16, 0], fov: 23.6, cut: true, spp: 260, bounces: 5, exposure: .92, sat: .96, quality: .62, far: 30, glsl: HOG, post: cast({ off: [.05, -.05], r: .04, dark: .34, col: [.01, .05, .05] }) },
  'gallery-elephant': { w: 1300, h: 900, cam: [-.2, 1.9, 11], at: [-.42, .90, 0], fov: 14.8, cut: true, spp: 260, bounces: 5, exposure: .80, sat: 1.05, quality: .8, far: 30, glsl: ELE, post: ground([[.62, .165, .27, .030, .45], [.475, .175, .085, .026, .55], [.765, .155, .085, .026, .55], [.20, .195, .16, .012, .30]]) },
  'gallery-cloth': { w: 1000, h: 1300, cam: [0, .2, 13], at: [0, .16, 0], fov: 17.4, cut: true, spp: 240, bounces: 4, exposure: .86, sat: .94, quality: .78, far: 30, glsl: CLOTH, post: cast({ off: [.02, -.022], r: .02, dark: .34, col: [.20, .07, .05] }) },
  'gallery-bench': { w: 760, h: 300, cam: [0, 2.0, 9], at: [0, .24, 0], fov: 4.7, cut: true, spp: 240, bounces: 4, exposure: .92, quality: .82, far: 30, glsl: BENCH, post: ground([[.5, .2, .42, .10, .55]]) },
};
