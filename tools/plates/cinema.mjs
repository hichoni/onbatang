// '개봉박두'(app/decks/cinema.js)의 그림: 교실 물건을 배우처럼 찍은 사진. 흑백으로 바꾸고 색을 한 겹 칠한 옛 극장 포스터처럼 손질한다.
// 오려 낸 그림(cut)은 가위로 자른 흰 테두리와 옅은 그림자가 함께 들어 있다. 테두리의 꼭짓점은 CUTS 에 적는다(그림 속의 자리, 왼쪽 아래가 0, 0).
const LIB = `
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
// 지우개 가루: 가운데가 굵고 살짝 굽은 부스러기
float crumb(vec3 p,float a){ p.xz*=rot(a); p.z+=.7*p.x*p.x; p.y-=.12*p.x*p.x+.02*sin(p.x*21.+a*5.); return (length(vec3(max(abs(p.x)-.12,0.),p.yz))-.050-.016*sin(p.x*17.+a*9.)-.02*exp(-p.x*p.x*70.))*.75; }
float hexa(vec2 p,float r){ p=abs(p); return max(dot(p,vec2(.8660254,.5)),p.y)-r; }
const vec3 MINT=vec3(.352,.640,.500), TEAL=vec3(.030,.165,.150), RED=vec3(.600,.030,.024), MUS=vec3(.800,.460,.040), CREAM=vec3(.870,.790,.600), WHITE=vec3(.86,.84,.78), INKY=vec3(.022,.020,.020), STEEL=vec3(.50,.52,.52), WOOD=vec3(.72,.47,.24), PINK=vec3(.80,.40,.34);
vec2 map(vec3 p);
float gate(vec3 p);
M skin(vec3 c,vec3 p,vec3 n,float gloss);
vec3 PW;   // 장면에서의 자리(물건의 좌표로 옮겨 무늬를 셈한 다음에도 그림자는 이 자리에서 잰다)
`;
/** 큰 빛 하나와 옅은 보조광. dir 빛의 방향, k 세기, size 빛의 크기, fill 보조광의 세기, tone 보조광의 색 */
const light = ({ dir = [0.5, 0.62, 1], k = 1.25, size = 0.05, fill = 0.55, tone = 'vec3(.80,.80,.76)', side = [-0.9, 0.35, 0.5], rim = 1.2, front = 5 } = {}) => `
#define FRONT ${front.toFixed(1)}
vec3 keyL(vec3 p,vec3 n,vec3 c,float gloss){ vec3 L=normalize(vec3(${dir})),a=normalize(cross(L,vec3(.31,1.,.17))),b=cross(L,a); float u=rnd()*6.2831853,r=sqrt(rnd())*${size.toFixed(3)}; vec3 l=normalize(L+(a*cos(u)+b*sin(u))*r); float nl=dot(n,l); if(nl<=0.)return vec3(0); float g=gate(p); if(g<=0.)return vec3(0);
 vec3 o=p+n*.006; float t=.01; for(int i=0;i<120;i++){ float h=map(o+l*t).x; if(h<.0007)return vec3(0); t+=max(h*.95,.003); if(t>26.||o.z+l.z*t>FRONT)break; }
 vec3 v=normalize(camP-p); return ${k.toFixed(2)}*g*(c*nl+gloss*pow(max(dot(n,normalize(l+v)),0.),60.)); }
vec3 sky(vec3 rd){ return ${tone}*${fill.toFixed(2)}*(.55+.45*smoothstep(-.4,.8,rd.y))+vec3(1.)*${rim.toFixed(2)}*soft(rd,vec3(${side}),.30,.16); }
M skin(vec3 c,vec3 p,vec3 n,float gloss){ M m=mk(c,gloss>.2?.32:.9); m.coat=gloss>.2?1.:0.; m.emit=keyL(PW,n,c,gloss); return m; }
`;
const NOGATE = 'float gate(vec3 p){ return 1.; }';

// ---------- 배우들 ----------
// 지우개: 바닥이 y=0. 1 고무, 2 종이 띠
const ERASER = `
vec2 eraser(vec3 p){ vec3 q=p-vec3(0,1.65,0); float k=sdBox(q,vec3(.84,1.65,.43),.10); vec3 w=q-vec3(.92,1.78,0); w.xy*=rot(.62); k=smax(k,w.y+.34,.24); vec2 d=vec2(k,1.); vec3 s=q-vec3(0,-.62,0); d=U(d,vec2(smax(sdBox(s,vec3(.875,1.0,.465),.075),-(1.0-abs(s.y))-.02,.01),2.)); return d; }
M eraserSkin(float id,vec3 p,vec3 n){ if(id<1.5){ float dirty=smoothstep(2.62,3.25,p.y+.35*p.x+.12*vn(p.xy*6.)); vec3 c=mix(WHITE,vec3(.30,.29,.28),dirty*.62*(.6+.6*vn(p.xy*vec2(26.,9.)))); return skin(c*(.95+.08*vn(p.xy*30.)),p,n,.03); }
 float y=p.y; vec3 c=TEAL*1.25; if(y>1.46&&y<1.72)c=CREAM; if(y>1.16&&y<1.42)c=RED; if(y<.22)c=CREAM; return skin(c*(.93+.1*vn(p.xy*18.)),p,n,.10); }
`;
// 돋보기: 테의 가운데가 원점, 손잡이는 아래로. 3 테, 4 유리(지문이 비친다), 5 손잡이
const LENS = `
vec2 lens(vec3 p){ vec3 q=p.xzy; vec2 r=vec2(length(q.xz)-1.3,q.y); float ring=length(max(abs(r)-vec2(.075,.17),0.))-.035; vec2 d=vec2(ring,3.); d=U(d,vec2(sdCyl(q,1.3,.03,.01),4.));
 d=U(d,vec2(cap2(p,vec3(0,-1.4,0),vec3(0,-1.86,0),.15,.13),3.)); d=U(d,vec2(sdCyl(p-vec3(0,-1.92,0),.21,.14,.03),3.)); d=U(d,vec2(smin(cap2(p,vec3(0,-2.1,0),vec3(0,-3.35,0),.20,.31),length(p-vec3(0,-3.5,0))-.30,.12),5.)); return d; }
float finger(vec2 p){ p*=1.12; p.y-=.12; vec2 q=p; q.x+=.10*sin(q.y*2.3+.6); q+=.07*vec2(vn(p*3.1),vn(p*3.1+9.)); float r=length(q*vec2(1.18,.80)); float bend=q.y<0.?q.y*q.y*.55*sign(q.x)*.4:0.; r+=bend; float w=.5+.5*cos(r*60.+1.3*vn(p*4.)); float line=smoothstep(.40,.66,w); float edge=smoothstep(.98,.86,length(p*vec2(1.22,.93))); float worn=smoothstep(.22,.42,vn(p*vec2(9.,7.)+3.)*.7+vn(p*21.)*.3); return line*edge*mix(.35,1.,worn); }
M lensSkin(float id,vec3 p,vec3 n,vec3 paper){ if(id<3.5){ return skin(INKY*2.6,p,n,1.1); } if(id<4.5){ vec3 c=mix(paper,INKY*1.6,finger(p.xy)*.93); float g=length(p.xy); c=mix(c,vec3(.95),.62*smoothstep(.035,.0,abs(g-1.07)-.035)*smoothstep(.55,.75,dot(normalize(p.xy),normalize(vec2(-.75,.8))))); M m=skin(c*(.98-.22*smoothstep(.8,1.28,g)),p,n,.05); return m; } return skin(RED*.9,p,n,.42); }
`;
// 전화기: 바닥이 y=0. 6 몸, 7 숫자판, 8 구멍 밑
const PHONE = `
vec3 face(vec3 p){ p-=vec3(0,.90,.80); p.yz*=rot(-.86); return p; }
vec2 phone(vec3 p){ float k=1.-.26*clamp(p.y/1.5,0.,1.2); vec3 q=vec3(p.x/k,p.y-.72,(p.z+.12*p.y)/k); float b=sdBox(q,vec3(1.28,.70,1.0),.22)*.72; vec3 f=face(p); b=smax(b,f.z-.02,.16); vec2 d=vec2(b,6.);
 d=U(d,vec2(sdBox(p-vec3(0,.06,0),vec3(1.36,.07,1.04),.05),6.));
 float r=length(f.xy); vec3 g=f.xzy; float dial=sdCyl(g-vec3(0,.06,0),.70,.05,.02); float a=atan(f.y,f.x); float st=.52,aa=mod(a+.3,st)-st*.5; float hole=length(vec2(r*cos(aa)-.50,r*sin(aa)))-.105; float skip=step(-1.35,a)*step(a,-.62); dial=smax(dial,-mix(hole,.2,skip),.015); d=U(d,vec2(dial,7.)); d=U(d,vec2(sdCyl(g-vec3(0,.02,0),.67,.03,.01),8.)); d=U(d,vec2(sdCyl(g-vec3(0,.11,0),.24,.04,.02),6.));
 float s=abs(p.x); d=U(d,vec2(sdBox(vec3(s-.62,p.y-1.52,abs(p.z+.32)-.34),vec3(.15,.20,.08),.05),6.));
 vec3 h=p-vec3(0,1.98+.10*(1.-s*s*.7),-.32); float bar=ell(h*vec3(.0,1.,1.),vec3(1.,.17,.21)); bar=max(length(h.yz*vec2(1.2,1.))-.21,s-1.05); vec3 e=vec3(s-1.12,p.y-1.80,p.z+.32); e.xy*=rot(-.20); float cup=sdCone(e-vec3(0,-.14,0),.41,.24,.30); cup=smax(cup,-(e.y+.26),.05); d=U(d,vec2(smin(bar,cup,.16),6.)); return d; }
M phoneSkin(float id,vec3 p,vec3 n){ if(id<6.5)return skin(RED*.95,p,n,.55); if(id<7.5)return skin(CREAM,p,n,.35); return skin(INKY*2.,p,n,.05); }
`;
// 몽당연필: 바닥이 y=0, 심이 위를 본다. 9 칠, 10 나무, 11 심
const PENCIL = `
vec2 stub(vec3 p,float h){ float body=max(hexa(p.xz,.44),abs(p.y-h*.5)-h*.5)-.02; float cone=dot(vec2(length(p.xz),p.y-h-1.22),normalize(vec2(1.22,.50))); float all=max(max(hexa(p.xz,.44)-.02,-p.y),cone); vec2 d=vec2(max(all,p.y-h-1.12),9.); return d; }
M stubSkin(vec3 p,vec3 n,vec3 m,float h){ float l=length(p.xz),a=atan(p.z,p.x); float up=dot(m,normalize(vec3(p.x*1.22/max(l,.001),.50,p.z*1.22/max(l,.001))));
 if(p.y>h+.76)return skin(INKY*1.6,p,n,.14); if(up>.965&&p.y>h-.45)return skin(WOOD*(.84+.2*vn(vec2(a*9.,p.y*2.))+.1*vn(vec2(a*40.,p.y*4.))),p,n,.03);
 vec3 c=MUS*1.05; if(p.y>.30&&p.y<.44)c=INKY*2.; if(p.y>.56&&p.y<.62)c=INKY*2.; return skin(c,p,n,.45); }
`;
// 자명종: 바닥이 y=0. 12 몸, 13 테, 14 앞판, 15 바늘
const CLOCK = `
vec2 clock(vec3 p){ vec3 q=p-vec3(0,1.62,0); vec3 c=q.xzy; vec2 d=vec2(sdCyl(c,1.22,.44,.10),12.); vec2 r=vec2(length(q.xy)-1.20,q.z-.44); d=U(d,vec2(length(r)-.10,13.)); d=smax(d.x,-sdCyl(c-vec3(0,.46,0),1.12,.09,.01),.01)==d.x?d:vec2(smax(d.x,-sdCyl(c-vec3(0,.46,0),1.12,.09,.01),.01),d.y); d=U(d,vec2(sdCyl(c-vec3(0,.36,0),1.14,.02,.005),14.));
 float s=abs(q.x); vec3 b=vec3(s,q.y,q.z)-vec3(.66,1.30,0); b.xy*=rot(.47); float bell=smax(length(b-vec3(0,-.02,0))-.50,-(b.y-.02),.04); bell=max(bell,-(length(b-vec3(0,-.06,0))-.45)); d=U(d,vec2(bell*.9,13.)); d=U(d,vec2(length(b-vec3(0,.51,0))-.085,12.)); d=U(d,vec2(sdCaps(b,vec3(0,-.25,0),vec3(0,.45,0),.05),13.));
 d=U(d,vec2(sdCaps(q,vec3(0,1.2,0),vec3(0,1.62,0),.045),13.)); d=U(d,vec2(sdBox(q-vec3(0,1.68,0),vec3(.20,.10,.09),.04),13.));
 vec3 l=vec3(s,q.y,q.z); d=U(d,vec2(cap2(l,vec3(.70,-.92,0),vec3(1.0,-1.50,.05),.11,.08),13.)); d=U(d,vec2(length(l-vec3(1.02,-1.52,.05))-.11,13.));
 vec3 hd=q-vec3(0,0,.43); d=U(d,vec2(sdBox(hd-vec3(0,.40,.0),vec3(.040,.50,.014),.01),15.)); vec3 hh=hd; hh.xy*=rot(1.0472); d=U(d,vec2(sdBox(hh-vec3(0,.27,.022),vec3(.062,.36,.014),.01),15.)); d=U(d,vec2(sdCyl(hd.xzy-vec3(0,.02,0),.09,.035,.01),12.)); return d; }
M clockSkin(float id,vec3 p,vec3 n,vec3 body){ if(id<12.5)return skin(body,p,n,.5); if(id<13.5)return skin(length(p.xy-vec2(0,1.62))>1.36&&p.y>2.?STEEL*.40:body,p,n,.9); if(id<14.5){ vec2 q=p.xy-vec2(0,1.62); float a=atan(q.x,q.y),r=length(q),t=mod(a+.2618,.5236)-.2618; float big=step(abs(mod(a+.7854,1.5708)-.7854),.2); float w=big>.5?.036:.02; float k=smoothstep(w+.008,w,abs(sin(t)*r))*step(big>.5?.78:.86,r)*step(r,1.0); return skin(mix(CREAM*1.08,INKY*1.5,k),p,n,.0); } return skin(INKY*1.6,p,n,.1); }
`;
// 옛 영화 촬영기: 몸의 가운데가 원점. 16 몸, 17 필름 통, 18 렌즈, 19 다리
const CAMERA = `
float reel(vec3 q,float r){ float d=sdCyl(q.xzy,r,.13,.03); float l=length(q.xy),a=atan(q.y,q.x),st=1.2566,aa=mod(a,st)-st*.5; float hole=length(vec2(l*cos(aa)-r*.56,l*sin(aa)))-r*.23; d=smax(d,-hole,.03); return min(d,sdCyl(q.xzy,r*.17,.20,.03)); }
vec2 camera(vec3 p){ vec2 d=vec2(sdBox(p,vec3(1.15,.82,.50),.11),16.); d=U(d,vec2(reel(p-vec3(-.70,1.62,0),.84),17.)); d=U(d,vec2(reel(p-vec3(.86,1.44,0),.66),17.)); d=U(d,vec2(sdBox(p-vec3(.05,.95,0),vec3(.55,.22,.12),.04),18.));
 vec3 x=p-vec3(1.3,.08,.0); d=U(d,vec2(sdCyl(x.yxz,.40,.22,.03),18.)); d=U(d,vec2(sdCyl(x.yxz-vec3(0,.34,0),.32,.20,.03),16.)); vec3 hd=x-vec3(.50,0,0); float hood=smax(sdCone(vec3(hd.y,hd.x,hd.z),.30,.52,.42),-sdCone(vec3(hd.y,hd.x-.10,hd.z),.24,.47,.44),.03); hood=max(hood,hd.x-.42); d=U(d,vec2(hood,18.));
 d=U(d,vec2(sdCyl((p-vec3(-1.32,.36,.12)).yxz,.17,.24,.03),18.));
 vec3 k=p-vec3(-.42,-.16,.55); d=U(d,vec2(sdCyl(k.xzy,.30,.06,.02),18.)); d=U(d,vec2(sdCaps(k,vec3(0,0,.12),vec3(.36,-.42,.12),.055),18.)); d=U(d,vec2(sdCaps(k,vec3(.36,-.42,.12),vec3(.36,-.42,.42),.085),17.));
 d=U(d,vec2(sdCyl(p-vec3(0,-1.0,0),.34,.20,.04),18.)); d=U(d,vec2(min(cap2(p,vec3(-.16,-1.12,.08),vec3(-1.25,-3.5,.65),.10,.075),min(cap2(p,vec3(.16,-1.12,.08),vec3(1.25,-3.5,.65),.10,.075),cap2(p,vec3(0,-1.12,-.1),vec3(.05,-3.5,-1.2),.10,.075))),19.)); return d; }
M cameraSkin(float id,vec3 p,vec3 n){ if(id<16.5){ vec3 c=TEAL*1.7; if(abs(p.y+.02)<.05&&p.x<1.2)c=CREAM; return skin(c,p,n,.5); } if(id<17.5)return skin(length((p-vec3(p.x<.12?-.70:.86,p.x<.12?1.62:1.44,0)).xy)<.19||p.y<0.?RED:STEEL*.45,p,n,.6); if(id<18.5)return skin(INKY*2.6,p,n,.8); return skin(MUS*.85,p,n,.3); }
`;

// ---------- 손질: 흑백 사진에 색 한 겹 ----------
const cream = 'vec3(.965,.930,.850)';
/** 밝기는 흑백으로, 색은 조금 어긋난 자리에서 넓게 가져와 덧칠한다. h 는 장면의 높이(초안은 절반 크기라 붓의 크기도 절반이 된다) */
const TINT = (h, { amount = 0.80, con = 0.62, lift = 0, grain = 0.075 } = {}) => `
float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
float lu(vec3 c){ return dot(c,vec3(.30,.59,.11)); }
vec3 print(vec2 px){ float S=R.y/${h.toFixed(1)}; vec4 o=img(px); vec3 a=vec3(0); float s=0.; for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){ vec2 v=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+v+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 q=img(px+v); float w=exp(-max(d/9.-.0006,0.)/.0010)*max(q.a,.0001); a+=w*q.rgb; s+=w; } vec3 b=a/max(s,1e-5);
 vec3 t=vec3(0); float ts=0.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec4 q=img(px+vec2(3.2,-2.4)*S+vec2(x,y)*1.7*S); t+=q.rgb*q.a; ts+=q.a; } t=ts>.5?t/ts:b;
 float l=lu(b)+${lift.toFixed(3)}; l=clamp(l,0.,1.); l=mix(l,l*l*(3.-2.*l),${con.toFixed(2)}); vec3 k=t/max(lu(t),.05); k=mix(vec3(1),clamp(k,.12,2.1),${amount.toFixed(2)}); k/=max(1.,max(k.r,max(k.g,k.b))*.80);
 float g=(nn(px/(1.5*S))-.5)*.62+(nn(px/(3.1*S)+40.)-.5)*.38; l+=g*${grain.toFixed(3)}*2.2*(.35+.65*smoothstep(.0,.35,l)*smoothstep(1.02,.7,l));
 return mix(vec3(.105,.088,.086),${cream},clamp(l,0.,1.))*k; }
`;
const flatPost = (h, o) => `${TINT(h, o)}\nvec4 post(vec4 c,vec2 px){ return vec4(print(px),1.); }`;
// 가위로 자른 테두리: 꼭짓점을 잇는 곧은 선 안쪽이 종이다
const cutPost = (w, h, pts, o) => `${TINT(h, o)}
const int PN=${pts.length}; const vec2 V[PN]=vec2[PN](${pts.map(([x, y]) => `vec2(${(x * w).toFixed(1)},${(y * h).toFixed(1)})`)});
float poly(vec2 p){ float d=dot(p-V[0],p-V[0]),s=1.; for(int i=0,j=PN-1;i<PN;j=i,i++){ vec2 e=V[j]-V[i],w=p-V[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(b,b)); bvec3 c=bvec3(p.y>=V[i].y,p.y<V[j].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c)))s=-s; } return s*sqrt(d); }
vec4 post(vec4 c,vec2 px){ float S=R.y/${h.toFixed(1)}; vec2 p=px/S; float d=poly(p),in1=smoothstep(.8,-.8,d); vec3 pap=${cream}*(.985+.03*(nn(p/2.2)-.5)); vec3 col=mix(pap,print(px),smoothstep(.02,.98,c.a)); col*=mix(.90,1.,smoothstep(.0,-2.6,d));
 float sh=.42*smoothstep(13.,-9.,poly(p+vec2(-7.,9.))); float A=in1+sh*(1.-in1); return A<.004?vec4(0):vec4((col*in1+vec3(.09,.07,.07)*sh*(1.-in1))/A,A); }`;

// 가위 자국: 초안의 알파에서 뽑은 꼭짓점(0~1)
const CUTS = {
  lens: [[0.316, 0.977], [0.414, 0.971], [0.498, 0.945], [0.592, 0.879], [0.646, 0.804], [0.67, 0.727], [0.67, 0.65], [0.65, 0.582], [0.598, 0.5], [0.598, 0.48], [0.638, 0.457], [0.686, 0.4], [0.866, 0.232], [0.896, 0.175], [0.894, 0.141], [0.88, 0.116], [0.85, 0.093], [0.82, 0.084], [0.754, 0.098], [0.696, 0.161], [0.524, 0.384], [0.508, 0.42], [0.482, 0.421], [0.37, 0.395], [0.29, 0.398], [0.232, 0.412], [0.13, 0.468], [0.088, 0.509], [0.046, 0.573], [0.024, 0.639], [0.02, 0.713], [0.03, 0.764], [0.06, 0.829], [0.1, 0.879], [0.164, 0.929], [0.246, 0.964]],
  stub: [[0.489, 0.913], [0.532, 0.911], [0.561, 0.895], [0.771, 0.616], [0.764, 0.087], [0.696, 0.053], [0.493, 0.045], [0.432, 0.044], [0.25, 0.062], [0.229, 0.073], [0.221, 0.365], [0.232, 0.636], [0.436, 0.895]],
  clock: [[0.722, 0.912], [0.767, 0.894], [0.822, 0.794], [0.822, 0.719], [0.782, 0.667], [0.838, 0.583], [0.864, 0.494], [0.864, 0.425], [0.847, 0.358], [0.822, 0.31], [0.751, 0.223], [0.778, 0.158], [0.809, 0.119], [0.809, 0.081], [0.773, 0.052], [0.727, 0.056], [0.702, 0.077], [0.671, 0.144], [0.64, 0.162], [0.504, 0.127], [0.436, 0.127], [0.342, 0.146], [0.309, 0.129], [0.291, 0.092], [0.26, 0.071], [0.22, 0.073], [0.191, 0.096], [0.189, 0.137], [0.222, 0.175], [0.229, 0.208], [0.144, 0.306], [0.109, 0.4], [0.104, 0.49], [0.118, 0.556], [0.196, 0.687], [0.176, 0.746], [0.189, 0.81], [0.238, 0.888], [0.262, 0.904], [0.409, 0.881], [0.493, 0.896], [0.587, 0.883]],
  camera: [[0.348, 0.975], [0.408, 0.972], [0.442, 0.962], [0.482, 0.938], [0.522, 0.9], [0.576, 0.914], [0.644, 0.917], [0.704, 0.898], [0.742, 0.865], [0.762, 0.809], [0.756, 0.768], [0.726, 0.718], [0.736, 0.691], [0.756, 0.682], [0.804, 0.698], [0.854, 0.698], [0.886, 0.678], [0.906, 0.646], [0.908, 0.574], [0.874, 0.528], [0.828, 0.517], [0.748, 0.534], [0.734, 0.523], [0.73, 0.474], [0.714, 0.458], [0.592, 0.449], [0.568, 0.431], [0.57, 0.412], [0.782, 0.092], [0.782, 0.068], [0.748, 0.051], [0.716, 0.063], [0.614, 0.209], [0.528, 0.335], [0.496, 0.342], [0.484, 0.328], [0.412, 0.094], [0.38, 0.072], [0.354, 0.02], [0.312, 0.015], [0.292, 0.031], [0.292, 0.055], [0.406, 0.391], [0.38, 0.437], [0.254, 0.449], [0.226, 0.469], [0.224, 0.577], [0.192, 0.611], [0.186, 0.649], [0.222, 0.691], [0.232, 0.722], [0.194, 0.772], [0.18, 0.84], [0.194, 0.889], [0.226, 0.931], [0.284, 0.965]],
};
const base = { film: 0.35, exposure: 1, bounces: 4, spp: 260, quality: 0.84, far: 90 };

// 표지의 주인공: 벽에 비친 손 그림자가 지우개를 잡으려 한다
const star = { ...base, quality: 0.62, w: 1200, h: 1200, cam: [0, 1.7, 17], at: [0, 2.42, 0], fov: 20.6, post: flatPost(1200), glsl: `${LIB}${ERASER}
float c2(vec2 p,vec2 a,vec2 b,float r1,float r2){ vec2 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float hand(vec2 p){ p.x-=.42; float d=smin(c2(p,vec2(6.4,5.3),vec2(3.55,3.72),.70,.36),c2(p,vec2(3.55,3.72),vec2(2.75,3.24),.36,.50),.2); d=smin(d,c2(p,vec2(2.62,3.18),vec2(2.12,3.0),.50,.44),.35);
 float f=1e3;
 f=min(f,smin(smin(c2(p,vec2(2.02,3.42),vec2(1.62,3.86),0.18,0.15),c2(p,vec2(1.62,3.86),vec2(1.22,3.95),0.15,0.125),.05),c2(p,vec2(1.22,3.95),vec2(0.94,3.74),0.125,0.085),.05));
 f=min(f,smin(smin(c2(p,vec2(1.86,3.25),vec2(1.18,3.6),0.19,0.165),c2(p,vec2(1.18,3.6),vec2(0.7,3.5),0.165,0.135),.05),c2(p,vec2(0.7,3.5),vec2(0.42,3.18),0.135,0.09),.05));
 f=min(f,smin(smin(c2(p,vec2(1.76,2.99),vec2(1.0,3.1),0.195,0.17),c2(p,vec2(1.0,3.1),vec2(0.52,2.88),0.17,0.14),.05),c2(p,vec2(0.52,2.88),vec2(0.3,2.5),0.14,0.09),.05));
 f=min(f,smin(smin(c2(p,vec2(1.8,2.72),vec2(1.16,2.58),0.19,0.16),c2(p,vec2(1.16,2.58),vec2(0.78,2.28),0.16,0.13),.05),c2(p,vec2(0.78,2.28),vec2(0.66,1.9),0.13,0.085),.05));
 float t=smin(smin(c2(p,vec2(2.36,2.72),vec2(2.14,2.16),0.24,0.19),c2(p,vec2(2.14,2.16),vec2(1.86,1.82),0.19,0.155),.05),c2(p,vec2(1.86,1.82),vec2(1.52,1.66),0.155,0.095),.05); return smin(d,min(f,t),.12); }
float gate(vec3 p){ vec3 L=normalize(vec3(.42,.36,1.)); float r=length(cross(p-vec3(.1,2.3,-1.),L)); float g=mix(.10,1.,smoothstep(3.7,2.2,r)); if(p.z<-1.4)g*=1.-.94*smoothstep(.07,-.07,hand(p.xy)); return g; }
vec2 map(vec3 p){ vec2 d=vec2(min(p.y,p.z+1.5),0.); vec3 q=p-vec3(-.92,0,.1); q.xz*=rot(-.30); if(length(q-vec3(0,1.6,0))<2.6)d=U(d,eraser(q)); else d=U(d,vec2(length(q-vec3(0,1.6,0))-2.2,1.));
 d=U(d,vec2(crumb(p-vec3(.72,.06,1.2),.5),1.)); d=U(d,vec2(crumb(p-vec3(-.1,.05,1.75),2.2),1.)); d=U(d,vec2(crumb(p-vec3(1.45,.05,.9),-.4),1.)); d=U(d,vec2(crumb((p-vec3(1.2,.04,1.75))*1.4,1.3)/1.4,1.)); return d; }
${light({ dir: [0.42, 0.36, 1], k: 1.55, fill: 0.27, size: 0.03 })}
M mat(float id,vec3 p,vec3 n){ PW=p; if(id<.5){ vec3 c=p.y<.01&&n.y>.5?RED*.75*(.8+.35*vn(p.xz*vec2(3.,26.))):MUS*(.92+.12*vn(p.xy*1.4)); return skin(c,p,n,0.); } vec3 q=p-vec3(-.92,0,.1); q.xz*=rot(-.30); if(id<1.5&&length(q.xz)>1.1)return skin(WHITE,p,n,0.); return eraserSkin(id,q,n); }` };


// 나오는 사람: 돋보기, 전화기, 몽당연필, 자명종. 네 칸을 나란히 찍고, 쪽에서는 한 칸씩 동그랗게 잘라 쓴다(칸의 가운데는 가로 1/8, 3/8, 5/8, 7/8)
const cast = { ...base, w: 2200, h: 550, cam: [0, 5.2, 70], at: [0, 1.95, 0], fov: 4.18, spp: 160, quality: 0.6, post: flatPost(550, { grain: 0.06 }), glsl: `${LIB}${LENS}${PHONE}${PENCIL}${CLOCK}
float cell(float x){ return clamp(floor(x/5.1)+2.,0.,3.); }
float mid(float c){ return (c-1.5)*5.1; }
float gate(vec3 p){ float c=cell(p.x); return mix(.30,1.,smoothstep(2.9,1.5,length((p-vec3(mid(c)+.1,1.9,-.6)).xy))); }
vec3 at(vec3 p,float c){ p.x-=mid(c); if(c<.5){ p-=vec3(-.30,2.62,.2); p.yz*=rot(.10); p.xy*=rot(.60); return p*1.20; } if(c<1.5){ p.y-=.02; p.xz*=rot(.42); return p*.90; } if(c<2.5){ p.xz*=rot(.32); return p*.98; } p.xz*=rot(-.30); return p*1.02; }
vec2 map(vec3 p){ float c=cell(p.x); vec2 d=vec2(min(p.y,p.z+1.5),0.); d.x=min(d.x,p.z>2.2?p.z-2.1:max(.12,2.55-abs(p.x-mid(c)))); vec3 q=at(p,c); vec2 e; if(c<.5){ e=lens(q); e.x/=1.20; } else if(c<1.5){ e=phone(q); e.x/=.90; } else if(c<2.5){ e=stub(q,2.35); e.x/=.98; } else { e=clock(q); e.x/=1.02; } d=U(d,e); return d; }
${light({ dir: [-0.62, 0.58, 1], k: 1.4, fill: 0.5, side: [0.95, 0.4, 0.4], front: 2.4 })}
M mat(float id,vec3 p,vec3 n){ PW=p; float c=cell(p.x); if(id<.5){ vec3 w=c<.5?TEAL*1.2:c<1.5?MINT:c<2.5?RED*.95:MUS; return skin(w*(p.y<.01?.8:1.),p,n,0.); } vec3 q=at(p,c); if(c<.5)return lensSkin(id,q,n,CREAM); if(c<1.5)return phoneSkin(id,q,n); if(c<2.5){ vec3 m=n; m.xz*=rot(.32); return stubSkin(q,n,m,2.35); } return clockSkin(id,q,n,TEAL*1.5); }` };

// 오려 낸 배우들. q 는 물건의 좌표로 옮기는 식이다(p 를 고친다)
const actor = (w, h, key, { lib, dist, skin, cam, at, fov, lit = {}, tint = {} }) => ({ ...base, w, h, cut: true, spp: 200, quality: 0.84, cam, at, fov, post: cutPost(w, h, CUTS[key], { grain: 0.06, ...tint }), glsl: `${LIB}${lib}
${NOGATE}
${light({ dir: [-0.62, 0.62, 1], k: 1.45, fill: 0.62, side: [0.95, 0.4, 0.4], front: 9, ...lit })}
${dist}
${skin}` });
const lens = actor(1000, 1120, 'lens', { lib: LENS, cam: [0, 0, 24], at: [0.72, -0.98, 0], fov: 12.6,
  dist: 'vec3 loc(vec3 p){ p.yz*=rot(.16); p.xy*=rot(-.66); return p; } vec2 map(vec3 p){ return lens(loc(p)); }',
  skin: 'M mat(float id,vec3 p,vec3 n){ PW=p; return lensSkin(id,loc(p),n,CREAM); }' });
const stub = actor(560, 1100, 'stub', { lib: PENCIL, cam: [0, 4.4, 21], at: [0, 1.80, 0], fov: 11.6,
  dist: 'const float H=2.35; vec3 loc(vec3 p){ p.xz*=rot(.30); return p; } vec2 map(vec3 p){ return stub(loc(p),H); }',
  skin: 'M mat(float id,vec3 p,vec3 n){ PW=p; vec3 m=n; m.xz*=rot(.30); return stubSkin(loc(p),n,m,H); }' });
const clock = actor(900, 1040, 'clock', { lib: CLOCK, cam: [0, 2.6, 21], at: [0, 1.80, 0], fov: 11.8,
  dist: 'vec3 loc(vec3 p){ p.xz*=rot(-.34); return p; } vec2 map(vec3 p){ return clock(loc(p)); }',
  skin: 'M mat(float id,vec3 p,vec3 n){ PW=p; return clockSkin(id,loc(p),n,RED); }' });

const camera = actor(1000, 1300, 'camera', { lib: CAMERA, cam: [0, 1.4, 25], at: [0.1, -0.60, 0], fov: 15.4,
  dist: 'vec3 loc(vec3 p){ p.xz*=rot(.52); return p; } vec2 map(vec3 p){ return camera(loc(p)); }',
  skin: 'M mat(float id,vec3 p,vec3 n){ PW=p; return cameraSkin(id,loc(p),n); }' });

// 큰 한마디: 조금 열린 문틈의 빛 속으로 가루가 이어지고, 그 끝에 지우개가 서 있다
const CRUMBS = [[.42, 3.9, 1.3, .4], [-.35, 2.9, 1.2, 1.9], [.35, 1.9, 1.2, -.6], [-.42, 1.0, 1.15, .9], [.0, 0.1, 1.1, 2.4], [-.62, -.75, 1.1, .1], [-.55, -1.7, 1.05, 1.4], [-1.15, -2.4, 1, -.8], [-1.3, -3.4, 1, .6]];
const trail = { ...base, w: 1600, h: 900, cam: [0, 2.5, 10.5], at: [0, 1.9, -6], fov: 28.5, spp: 260, far: 60, post: flatPost(900, { grain: 0.07, con: 0.7 }), glsl: `${LIB}${ERASER}
${NOGATE}
const vec3 LAMP=vec3(-4.3,3.7,-13.5);
vec3 hinge(vec3 p){ p-=vec3(-5.6,0,-5.92); p.xz*=rot(.30); return p; }
vec2 map(vec3 p){ vec2 d=vec2(p.y,20.); float op=max(abs(p.x+3.7)-1.9,p.y-6.0); float w=max(abs(p.z+6.15)-.15,-op); w=min(w,max(max(abs(p.z+5.95)-.12,abs(op-.16)-.16),0.-p.y)); d=U(d,vec2(w,21.));
 vec3 q=hinge(p); vec3 b=q-vec3(1.40,3.0,0); float leaf=sdBox(b,vec3(1.40,2.97,.09),.02); vec3 m=vec3(b.x,abs(b.y+.1)-1.42,abs(b.z)-.09); leaf=max(leaf,-sdBox(m,vec3(.92,1.12,.05),.02)); leaf=min(leaf,sdBox(vec3(m.xy,abs(b.z)-.05),vec3(.74,.94,.05),.03)); d=U(d,vec2(leaf,22.)); d=U(d,vec2(length(q-vec3(2.58,2.85,.26))-.15,23.)); d=U(d,vec2(sdCaps(q,vec3(2.58,2.85,0),vec3(2.58,2.85,.2),.06),23.));
 vec3 e=(p-vec3(-2.25,0,-4.6))/.46; e.xz*=rot(-.42); float far1=length(e-vec3(0,1.6,0))-2.1; if(far1<.4){ vec2 k=eraser(e); d=U(d,vec2(k.x*.46,k.y)); } else d.x=min(d.x,far1*.46);
 if(p.y<.4){ ${CRUMBS.map(([x, z, k, r]) => `d=U(d,vec2(crumb((p-vec3(${x.toFixed(2)},${(.05 * k).toFixed(3)},${z.toFixed(2)}))/${(k * .95).toFixed(3)},${r.toFixed(2)})*${(k * .95).toFixed(3)},24.));`).join(' ')} } else d.x=min(d.x,p.y-.2);
 return d; }
#define FRONT 99.
vec3 keyL(vec3 p,vec3 n,vec3 c,float gloss){ float u=rnd()*6.2831853,r=sqrt(rnd())*.22; vec3 l=LAMP+vec3(cos(u),sin(u),0.)*r-p; float far1=length(l); l/=far1; float nl=dot(n,l); if(nl<=0.)return vec3(0); vec3 o=p+n*.006; float t=.01; for(int i=0;i<150;i++){ float h=map(o+l*t).x; if(h<.0007)return vec3(0); t+=max(h*.95,.004); if(t>far1||(o+l*t).z<-6.4)break; } vec3 v=normalize(camP-p); return 2.6*vec3(1.,.90,.70)*(c*min(1.,nl*1.7)+gloss*pow(max(dot(n,normalize(l+v)),0.),40.)); }
vec3 sky(vec3 rd){ return rd.z<-.2?vec3(1.15,.88,.42):vec3(.17,.19,.20)*(.6+.6*rd.y); }
vec3 back(vec3 rd){ return vec3(1.3,.98,.45); }
M skin(vec3 c,vec3 p,vec3 n,float gloss){ M m=mk(c,.9); m.emit=keyL(PW,n,c,gloss); return m; }
M mat(float id,vec3 p,vec3 n){ PW=p; if(id<2.5){ vec3 e=(p-vec3(-2.25,0,-4.6))/.46; e.xz*=rot(-.42); return eraserSkin(id,e,n); } if(id<20.5){ float bx=p.x/.92,ix=floor(bx),off=h21(vec2(ix,2.))*7.,iz=floor((p.z+off)/5.2); float gap=min(abs(fract(bx)-.5)<.482?1.:0.,abs(fract((p.z+off)/5.2)-.5)<.496?1.:0.); vec3 c=WOOD*.80*(.72+.42*h21(vec2(ix,iz)))*(.80+.36*fbm(vec2(p.x*14.,p.z*.9+ix*9.))); return skin(mix(INKY,c,gap),p,n,.10); }
 if(id<21.5)return skin(op_(p)?CREAM*.6:TEAL*1.1,p,n,0.); if(id<22.5)return skin(TEAL*1.6,p,n,.1); if(id<23.5)return skin(MUS*.8,p,n,.8); return skin(WHITE*1.05,p,n,0.); }`.replace('M mat(', 'bool op_(vec3 p){ return p.z>-5.99&&abs(max(abs(p.x+3.7)-1.9,p.y-6.0)-.16)<.18; }\nM mat(') };

// 사건 앞과 뒤: 같은 책상을 두 번 찍었다. 왼쪽 절반에는 지우개가 있고, 오른쪽 절반에는 분필로 그린 자리만 남았다
const desk = { ...base, w: 1600, h: 800, cam: [0, 42, 42], at: [0, 0, 0], fov: 6.3, spp: 220, post: flatPost(800, { grain: 0.065 }), glsl: `${LIB}${ERASER}${PENCIL}
float side(vec3 p){ return p.x<0.?0.:1.; }
vec3 set1(vec3 p){ p.x+=p.x<0.?3.27:-3.27; return p; }
float gate(vec3 p){ vec3 q=set1(p); if(side(p)<.5)return mix(.40,1.,smoothstep(4.6,1.6,length(q.xz-vec2(.1,.2)))); return mix(.05,1.,smoothstep(2.50,2.28,length((q.xz-vec2(.42,.12))*vec2(1.,.74)))); }
vec3 note(vec3 p){ p-=vec3(-2.1,0,-3.5); p.xz*=rot(-.24); return p; }
vec3 lie(vec3 p){ p-=vec3(.42,.46,.12); p.xz*=rot(.88); p=vec3(p.x,-p.z,p.y); p.y+=1.65; return p; }
vec3 pen(vec3 p){ p-=vec3(-2.35,.36,3.0); p.xz*=rot(.10); p=vec3(p.x,-p.z,p.y); p/=.80; return p; }
vec2 map(vec3 w){ vec3 p=set1(w); vec2 d=vec2(p.y,20.); d.x=min(d.x,max(.2,3.6-abs(p.x))); vec3 n=note(p); d=U(d,vec2(sdBox(n-vec3(0,.07,0),vec3(1.9,.07,2.0),.05),25.)); d=U(d,vec2(sdBox(n-vec3(0,.19,0),vec3(1.82,.09,1.92),.03),26.));
 vec3 e=lie(p); if(side(w)<.5){ vec2 k=eraser(e); d=U(d,k); }
 vec2 b=stub(pen(p),2.2); d=U(d,vec2(b.x*.80,9.));
 if(side(w)>.5){ d=U(d,vec2(crumb((p-vec3(1.65,.07,-.75))/1.3,.6)*1.3,24.)); d=U(d,vec2(crumb((p-vec3(1.2,.07,1.75))/1.3,2.1)*1.3,24.)); d=U(d,vec2(crumb((p-vec3(-.65,.07,.95))/1.2,-.5)*1.2,24.)); d=U(d,vec2(crumb((p-vec3(2.25,.07,.95))/1.4,1.2)*1.4,24.)); d=U(d,vec2(crumb((p-vec3(2.0,.06,1.5))/1.1,.2)*1.1,24.)); }
 return d; }
${light({ dir: [-0.72, 1.05, 0.16], k: 1.35, fill: 0.42, side: [0.8, 0.7, 0.4], rim: 0.7, front: 60 })}
M mat(float id,vec3 w,vec3 n){ PW=w; vec3 p=set1(w); if(id<2.5)return eraserSkin(id,lie(p),n); if(id<9.5){ vec3 m=n; m.xz*=rot(.10); m=vec3(m.x,-m.z,m.y); return stubSkin(pen(p),n,m,2.2); }
 if(id<20.5){ float g=fbm(vec2(p.x*.55+fbm(p.xz*.5)*1.6,p.z*5.)); g=.5+.5*sin(g*26.); vec3 c=mix(WOOD*.92,WOOD*.56,g*.6)*(.92+.14*vn(vec2(p.x*3.,p.z*60.)));
  if(side(w)>.5){ vec3 e=lie(p); vec2 u=abs(e.xy-vec2(0.,1.65))-vec2(.70,1.50); float box=length(max(u,0.))+min(max(u.x,u.y),0.)-.22; float r=abs(box+.03*(vn(e.xy*3.)-.5))-.055; c=mix(c,vec3(.92,.90,.85),smoothstep(.025,-.02,r)*smoothstep(.16,.42,vn(e.xy*vec2(17.,15.))*.6+vn(e.xy*41.)*.4)); }
  return skin(c,p,n,.04); }
 if(id>23.5&&id<24.5)return skin(WHITE*1.1,p,n,0.); if(id<25.5)return skin(RED,p,n,.1);
 vec3 q=note(p); vec3 c=WHITE*1.02; float ln=smoothstep(.026,.010,abs(fract((q.z+1.42)/.36)-.5)*.36)*step(q.x,1.7); c=mix(c,TEAL*2.2,ln*.6); return skin(c,p,n,0.); }` };

export default { 'cinema-star': star, 'cinema-cast': cast, 'cinema-trail': trail, 'cinema-desk': desk, 'cinema-lens': lens, 'cinema-stub': stub, 'cinema-clock': clock, 'cinema-camera': camera };
