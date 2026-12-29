// '쌓고 펼치고'(app/decks/solid.js)의 그림: 색을 칠한 나무와 두꺼운 종이로 만든 입체도형. 모서리가 반듯하고, 자른 자리에는 나뭇결이 보인다.
// 재질 번호: 1 빨강 · 2 파랑 · 3 노랑 · 4 흰 종이 · 0 바탕(장면마다 다르다)
// 큰 빛(key)은 재질에서 곧바로 잰다: 빛 쪽으로 광선을 하나 쏘아 가려졌는지 보고 emit 에 더한다. 그래서 그림자가 또렷하고 잡티가 적다. sky 에는 약한 보조광만 둔다.
const LIB = `
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
const vec3 RED=vec3(.74,.032,.016), BLUE=vec3(.010,.050,.36), YEL=vec3(.95,.52,.010), PAPER=vec3(.82,.82,.83);
// 정다각형(바깥 원의 반지름 R1). 꼭짓점 하나가 +y 쪽을 본다
float ngon(vec2 p,float n,float R1){ float an=PI/n; vec2 k=vec2(cos(an),sin(an)); float b=mod(atan(p.x,p.y),2.*an)-an; p=length(p)*vec2(cos(b),abs(sin(b))); p-=R1*k; p.y+=clamp(-p.y,0.,R1*k.y); return length(p)*sign(p.x); }
// 각기둥: 밑면이 xz 에 놓이고 가운데가 원점, h 는 높이의 반
float prism(vec3 p,float n,float R1,float h,float e){ vec2 w=vec2(ngon(p.xz,n,R1-e/cos(PI/n)),abs(p.y)-h+e); return min(max(w.x,w.y),0.)+length(max(w,0.))-e; }
// 원뿔(밑면이 y=0, 꼭짓점이 y=h)
float cone(vec3 p,float r,float h,float e){ vec2 a=vec2(length(p.xz),h-e*2.2-p.y),q=vec2(r-e*1.6,h-e*3.2); vec2 u=a-q*clamp(dot(a,q)/dot(q,q),0.,1.),v=a-q*vec2(clamp(a.x/q.x,0.,1.),1.); float s=max(a.x*q.y-a.y*q.x,a.y-q.y); return sqrt(min(dot(u,u),dot(v,v)))*sign(s)-e; }
// 각뿔(밑면이 y=0): n 각형, 밑면 바깥 원의 반지름 R1
float pyr(vec3 p,float n,float R1,float h,float e){ float an=PI/n,b=mod(atan(p.x,p.z),2.*an)-an,ap=R1*cos(an); vec2 q=vec2(length(p.xz)*cos(b),p.y); return smax(dot(q-vec2(0,h),normalize(vec2(h,ap))),-p.y,e); }
// 나뭇결: 가운데 줄이 y 축인 통나무에서 깎아 낸 것처럼 자리마다 색이 정해진다
vec3 wood(vec3 p){ vec2 c=p.xz+vec2(.42,.3); c+=.10*vec2(fbm(p.xz*1.1+p.y*.12),fbm(p.zx*1.1-p.y*.12+7.)); float r=length(c)*7.5+.5*fbm(vec2(p.y*.35,atan(c.x,c.y)*1.4)); float f=fract(r),ring=smoothstep(.0,.72,f)*smoothstep(1.,.9,f);
 float fib=vn(vec2(atan(c.x,c.y)*46.,length(c)*3.+p.y*1.3))*.55+vn(vec2(dot(p.xz,vec2(61.,57.)),p.y*3.2))*.45; vec3 k=mix(srgb(238.,208.,164.),srgb(206.,157.,104.),ring*.75); return k*(.90+.17*fib); }
`;
/** 빛과 재질. dir 큰 빛의 방향, k 세기, size 빛의 크기(작을수록 그림자가 또렷하다), fill 보조광, low · high 바닥 쪽과 벽 쪽에서 되비치는 색 */
const light = ({ dir = [-1.0, 1.05, 0.72], k = 1, size = 0.06, fill = 0.86, low = GRAY, high = GRAY, warm = [1, 0.97, 0.93] } = {}) => `
vec3 keyL(vec3 p,vec3 n,vec3 c,float gloss){ vec3 L=normalize(vec3(${dir})),a=normalize(cross(L,vec3(.31,1.,.17))),b=cross(L,a); float u=rnd()*6.2831853,r=sqrt(rnd())*${size.toFixed(3)}; vec3 l=normalize(L+(a*cos(u)+b*sin(u))*r); float nl=dot(n,l); if(nl<=0.)return vec3(0);
 vec3 o=p+n*.006; float t=.01; for(int i=0;i<120;i++){ float h=map(o+l*t).x; if(h<.0007)return vec3(0); t+=max(h*.95,.003); if(t>32.)break; }
 vec3 v=normalize(camP-p); return ${k.toFixed(2)}*vec3(${warm})*(c*nl+gloss*pow(max(dot(n,normalize(l+v)),0.),46.)); }
vec3 sky(vec3 rd){ return mix(${low},${high},smoothstep(-.35,.6,rd.y))*${(0.5 * fill).toFixed(2)}+vec3(.9,.94,1.)*${(1.1 * fill).toFixed(2)}*soft(rd,vec3(.9,.45,.5),.42,.12); }
M paint(vec3 c,vec3 p,vec3 n){ float g=vn(p.xy*vec2(9.,70.)+p.z*31.)*.5+vn(p.zy*vec2(60.,11.)+p.x*17.)*.5; c*=.95+.09*g; M m=mk(c,1.); m.emit=keyL(p,n,c,.05); return m; }
M card(vec3 c,vec3 p,vec3 n){ float g=vn(p.xy*48.)*.5+vn(p.zx*61.)*.5; c*=.97+.05*g; M m=mk(c,.9); m.emit=keyL(p,n,c,0.); return m; }
M flatM(vec3 c,vec3 p,vec3 n){ M m=mk(c,.95); m.emit=keyL(p,n,c,0.); return m; }
M pick(float id,vec3 p,vec3 n){ if(id<1.5)return paint(RED,p,n); if(id<2.5)return paint(BLUE,p,n); if(id<3.5)return paint(YEL,p,n); return card(PAPER,p,n); }
`;
const GRAY = 'srgb(236.,237.,240.)';
/** 바닥과 벽이 이어지는 촬영 배경. back 벽까지의 거리, k 이어지는 둥근 자리의 크기 */
const room = (back, k = 4) => `float room(vec3 p){ return smin(p.y,p.z+${back.toFixed(1)},${k.toFixed(1)}); }`;
// 잡티 지우기: 둘레에서 닮은 무늬를 찾아 고르게 섞는다(모서리와 나뭇결은 그대로 남는다)
// edge: { rgb, top, low } 그림의 맨 위(와 맨 아래)를 한 가지 색으로 고르게 잇는다. 같은 색 바탕 위에 놓으면 이음매가 보이지 않는다. top · low 는 이어지기 시작하는 높이(아래가 0, 위가 1)
const post = (edge) => `vec4 post(vec4 c,vec2 px){ vec3 a=vec3(0); float s=0.; for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){ vec2 o=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+o+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 v=img(px+o); float w=exp(-max(d/9.-.0005,0.)/.0007)*v.a; a+=w*v.rgb; s+=w; } c.rgb=s>0.?a/s:c.rgb;${edge ? ` { vec3 K=vec3(${edge.rgb.map((v) => v.toFixed(1))})/255.; float v=px.y/R.y; c.rgb=mix(c.rgb,K,smoothstep(${edge.top.toFixed(3)},.992,v)); ${edge.low ? `c.rgb=mix(c.rgb,K,smoothstep(${edge.low.toFixed(3)},.004,v));` : ''} }` : ''} return c; }`;
const base = { post: post(), w: 1600, h: 900, film: .35, exposure: 1.0, sat: 1.04, bounces: 6, spp: 360, quality: .93, far: 90 };
const WALL = 'vec3(.797,.803,.820)', PALE = [233, 234, 237];
const ROOM = (c) => `if(id<.5)return flatM(${c},p,n);`;

// 표지: 공 하나 위에서 긴 육각기둥이 균형을 잡는다. 왼쪽 위에는 제목 글자가 올라서고, 오른쪽 끝에는 도형이 쌓여 있다.
// 화면의 너비 100 이 장면의 16 이다: 보 위쪽 면은 장의 37, 바닥에 닿는 곳은 52.
const hexBeam = (x, y, z, half, r) => `q=p-vec3(${x},${y},${z}); d=U(d,vec2(prism(vec3(q.y,q.x,q.z),6.,${r},${half},.03),1.));`;
const cover = { ...base, post: post({ rgb: PALE, top: .94 }), cam: [0, 2.2, 22], at: [0, 3.95, 0], fov: 23.0, glsl: `${LIB}${room(1.5, .8)}
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); vec3 q;
 d=U(d,vec2(length(p-vec3(1.9,.8,.2))-.8,3.));
 ${hexBeam('.05', '2.04', '.2', '7.45', '.508')}
 q=p-vec3(6.05,3.42,.2); q.xz*=rot(.62); d=U(d,vec2(sdBox(q,vec3(.94),.03),2.));
 d=U(d,vec2(length(p-vec3(6.0,5.04,.2))-.68,4.));
 q=p-vec3(6.05,5.83,.2); d=U(d,vec2(sdCyl(q,1.02,.11,.025),1.));
 d=U(d,vec2(cone(p-vec3(6.0,5.94,.2),.72,1.7,.02),3.));
 return d; }
${light()}
M mat(float id,vec3 p,vec3 n){ ${ROOM(WALL)} return pick(id,p,n); }` };

// 표지(세로로 긴 장): 같은 짜임을 좁게. 글자 두 줄이 보 위에 서고 오른쪽에 탑이 높이 선다
const coverTall = { ...base, w: 900, h: 1600, cam: [0, 3.4, 30], at: [0, 5.5, 0], fov: 29.9, glsl: `${LIB}${room(1.5, .8)}
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); vec3 q;
 d=U(d,vec2(length(p-vec3(.9,.75,.2))-.75,3.));
 ${hexBeam('0.', '1.9', '.2', '4.1', '.46')}
 q=p-vec3(2.55,3.3,.2); q.xz*=rot(.62); d=U(d,vec2(sdBox(q,vec3(1.0),.03),2.));
 d=U(d,vec2(length(p-vec3(2.5,5.0,.2))-.7,4.));
 q=p-vec3(2.55,5.81,.2); d=U(d,vec2(sdCyl(q,1.06,.11,.025),1.));
 d=U(d,vec2(cone(p-vec3(2.5,5.92,.2),.74,1.75,.02),3.));
 return d; }
${light()}
M mat(float id,vec3 p,vec3 n){ ${ROOM(WALL)} return pick(id,p,n); }` };

// 차례: 온통 파란 방. 바닥도 벽도 도형도 파랗고, 맨 위의 공 하나만 노랗다
const SKY = 'vec3(.0085,.043,.315)';
const blue = { ...base, w: 1000, h: 1200, cam: [-5.4, 5.6, 17], at: [.15, 2.75, 0], fov: 21, apert: .03, glsl: `${LIB}${room(3.2, 1.2)}
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); vec3 q;
 q=p-vec3(-.2,1.0,0); q.xz*=rot(.2); d=U(d,vec2(sdBox(q,vec3(1.3,1.,1.3),.03),2.));
 q=p-vec3(.1,3.0,-.1); d=U(d,vec2(sdCyl(q,.86,1.,.03),2.));
 q=p-vec3(.0,4.32,-.1); q.xz*=rot(.5); d=U(d,vec2(prism(q,3.,1.35,.32,.03),2.));
 d=U(d,vec2(length(p-vec3(.0,5.16,-.1))-.52,3.));
 d=U(d,vec2(cone(p-vec3(2.35,0.,1.2),.95,2.5,.02),2.));
 q=p-vec3(-1.9,.0,2.3); q.xz*=rot(.3); d=U(d,vec2(pyr(q,4.,1.05,1.25,.02),2.));
 return d; }
${light({ dir: [-0.75, 0.8, 0.62], k: 1.5, low: 'srgb(120.,150.,235.)', high: 'srgb(190.,205.,255.)', fill: 1.5 })}
M mat(float id,vec3 p,vec3 n){ ${ROOM(SKY)} if(id<2.5)return paint(${SKY},p,n); return pick(id,p,n); }` };

// 큰 한마디: 펼쳐지다 멈춘 정육면체. 바닥 한 면에 옆면 네 장, 뒷면 끝에 뚜껑 한 장이 이어져 있다
const net = { ...base, post: post({ rgb: [215, 30, 26], top: .93, low: .02 }), cam: [2.2, 8.6, 15.5], at: [-3.0, 1.75, 0], fov: 28.5, apert: .04, glsl: `${LIB}${room(60)}
const float A=1.5, T=.045;
// 바닥에 이어진 한 장: 접힌 줄이 z=A 에 있고, 그 줄을 축으로 a 만큼 일어선다. 돌려주는 값은 그 장의 좌표
vec3 leaf(vec3 p,float turn,float a){ p.xz*=rot(turn); p.z-=A; p.yz*=rot(a); return p-vec3(0,0,A); }
float sheet(vec3 q){ return sdBox(q,vec3(A-.022,T,A-.022),.015); }
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); p.y-=T; p.xz*=rot(.42); d=U(d,vec2(sheet(p),4.));
 d=U(d,vec2(sheet(leaf(p,0.,.2)),4.)); d=U(d,vec2(sheet(leaf(p,PI*.5,.8)),4.)); d=U(d,vec2(sheet(leaf(p,-PI*.5,1.02)),4.));
 vec3 q=leaf(p,PI,1.32); d=U(d,vec2(sheet(q),4.)); q.z-=A; q.yz*=rot(.85); q.z-=A; d=U(d,vec2(sheet(q),4.));
 return d; }
${light({ dir: [-0.72, 0.9, 0.35], low: 'srgb(255.,190.,175.)', high: 'srgb(255.,225.,218.)', fill: 1.1 })}
M mat(float id,vec3 p,vec3 n){ ${ROOM('vec3(.505,.0106,.0088)')} return card(vec3(.90,.89,.87),p,n); }` };

// 층층이: 아래에서부터 육각기둥, 오각기둥, 정육면체, 삼각기둥, 사각뿔. 다섯 층의 높이가 모두 같아서 표의 줄과 나란하다(한 층 2, 바닥이 0)
// 조금 높은 곳에서 내려다본다: 층마다 윗면이 보여서 세모, 네모, 오각형, 육각형을 눈으로 가려낼 수 있다
const tower = { ...base, post: post({ rgb: PALE, top: .86, low: .024 }), cam: [-7.6, 21.2, 41.4], at: [2.25, 5.35, 0], fov: 16.46, glsl: `${LIB}${room(9)}
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); vec3 q;
 q=p-vec3(0,1.,0); q.xz*=rot(.12); d=U(d,vec2(prism(q,6.,2.36,1.,.03),2.));
 q=p-vec3(0,3.,0); q.xz*=rot(.47); d=U(d,vec2(prism(q,5.,2.0,1.,.03),4.));
 q=p-vec3(0,5.,0); q.xz*=rot(.42); d=U(d,vec2(sdBox(q,vec3(1.02,1.,1.02),.03),1.));
 q=p-vec3(0,7.,.08); q.xz*=rot(1.78); d=U(d,vec2(prism(q,3.,1.55,1.,.03),3.));
 q=p-vec3(0,8.,.08); q.xz*=rot(1.2); d=U(d,vec2(pyr(q,4.,.94,2.,.02),2.));
 return d; }
${light({ dir: [-0.74, 1.9, 0.9], k: 1.04 })}
M mat(float id,vec3 p,vec3 n){ ${ROOM('mix(vec3(.650,.657,.675),vec3(.835,.842,.86),smoothstep(.1,.95,n.z))')} return pick(id,p,n); }` };

// 자르기: 같은 원기둥 셋을 다르게 잘랐다. 밑면과 평행하게(떼어 낸 조각을 기대어 세워 원이 보인다), 축을 지나게 세로로(직사각형), 비스듬히(타원). 자른 자리에 나뭇결이 보인다
// 조각마다 제 원기둥의 좌표(q, 가운데가 원점)로 옮겨 놓고 자른 면인지 본다. id 뒤의 숫자는 조각의 차례
const cuts = { ...base, post: post({ rgb: [248, 191, 25], top: .82 }), cam: [1.85, 6.4, 26], at: [1.85, 2.345, 0], fov: 22.2, apert: .02, glsl: `${LIB}${room(6)}
const vec3 SL=normalize(vec3(-.12,1.,.86));
float cyl(vec3 p){ return sdCyl(p,1.35,1.8,.03); }
vec3 part(int k,vec3 p){ vec3 q; if(k==0){ q=p-vec3(-5.,1.8,0); } else if(k==1){ q=p-vec3(-3.95,1.30,1.75); q.xz*=rot(-.16); q.yz*=rot(.24); q=vec3(q.x,-q.z,q.y); q.y+=1.25; } else if(k==2){ q=p-vec3(.6,1.8,0); q.xz*=rot(-.36); } else if(k==3){ q=p-vec3(2.92,1.8,-.15); q.xz*=rot(.62); } else { q=p-vec3(6.5,1.8,0); q.xz*=rot(.2); } return q; }
float piece(int k,vec3 q){ float c=cyl(q); if(k==0)return max(c,q.y-.75); if(k==1)return max(c,.80-q.y); if(k==2)return max(c,q.z); if(k==3)return max(c,-q.z); return max(c,dot(q,SL)-.25); }
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.); for(int k=0;k<5;k++)d=U(d,vec2(piece(k,part(k,p)),10.+float(k))); return d; }
${light({ dir: [-0.85, 0.95, 0.75], low: 'srgb(255.,226.,150.)', high: 'srgb(255.,244.,214.)' })}
M mat(float id,vec3 p,vec3 n){ ${ROOM('vec3(.93,.50,.012)')} int k=int(id-9.5); vec3 q=part(k,p); float c=k==0?q.y-.75:k==1?.80-q.y:k==2?q.z:k==3?-q.z:dot(q,SL)-.25; if(abs(c)<.004)return flatM(wood(q),p,n); return paint(BLUE,p,n); }` };

// 채우기: 밑면의 지름과 높이가 같은 원뿔, 공, 원기둥(바탕이 투명하다). 부피의 비가 1 : 2 : 3 이다
const trio = { ...base, cut: true, w: 1500, h: 520, cam: [0, 2.4, 40], at: [0, 1.37, 0], fov: 4.225, spp: 300, quality: .93, glsl: `${LIB}
vec2 map(vec3 p){ vec2 d=vec2(cone(p-vec3(-2.8,0,0),1.35,2.7,.02),3.); d=U(d,vec2(length(p-vec3(0,1.35,0))-1.35,1.)); d=U(d,vec2(sdCyl(p-vec3(2.8,1.35,0),1.35,1.35,.025),4.)); return d; }
${light({ dir: [-0.36, 0.65, 1.0] })}
M mat(float id,vec3 p,vec3 n){ return pick(id,p,n); }` };

// 마무리: 쌓기나무 열네 개. 뒤쪽 모서리에서 멀어질수록 낮아져서 숨은 기둥이 없다
const PILE = [[4, 2, 1], [3, 1, 1], [1, 1, 0]]; // PILE[앞뒤][좌우], 0 이 뒤쪽 모서리. 합이 14
const cubes = { ...base, post: post({ rgb: [24, 58, 160], top: .92, low: .03 }), cam: [16.73, 17.07, 32.42], at: [1.47, 1.72, -2.24], focus: 39.5, fov: 8.78, apert: .03, glsl: `${LIB}${room(60)}
vec2 map(vec3 p){ vec2 d=vec2(room(p),0.);
 ${PILE.flatMap((line, z) => line.flatMap((n, x) => Array.from({ length: n }, (_, y) => `d=U(d,vec2(sdBox(p-vec3(${(x - 1).toFixed(3)},${(y + .5).toFixed(3)},${(z - 1).toFixed(3)}),vec3(.493),.028),${10 + z * 16 + x * 4 + y}.));`))).join('\n ')}
 return d; }
${light({ dir: [-0.75, 0.9, 0.5], low: 'srgb(150.,175.,245.)', high: 'srgb(215.,226.,255.)' })}
M mat(float id,vec3 p,vec3 n){ ${ROOM('vec3(.0072,.0375,.286)')} float k=id-10.; vec3 o=vec3(h21(vec2(k,3.1)),h21(vec2(k,7.7)),h21(vec2(k,11.3)))*5.; vec3 q=p; if(mod(k,3.)<1.)q=q.yxz; else if(mod(k,3.)<2.)q=q.xzy; return flatM(wood(q*.8+o)*(.92+.14*h21(vec2(k,1.7))),p,n); }` };

// 활동: 접히고 있는 빨간 전개도(바탕이 투명하다). 모눈에 칠해 둔 십자 모양과 같은 것이 상자로 일어선다
const fold = { ...base, cut: true, w: 1000, h: 900, cam: [3.2, 7.6, 14], at: [.1, 1.12, .1], fov: 21, spp: 300, quality: .93, glsl: `${LIB}
const float A=1.5, T=.05;
vec3 leaf(vec3 p,float turn,float a){ p.xz*=rot(turn); p.z-=A; p.yz*=rot(a); return p-vec3(0,0,A); }
float sheet(vec3 q){ return sdBox(q,vec3(A-.022,T,A-.022),.015); }
vec2 map(vec3 p){ p.y-=T; p.xz*=rot(.5); vec2 d=vec2(sheet(p),1.);
 d=U(d,vec2(sheet(leaf(p,0.,.62)),1.)); d=U(d,vec2(sheet(leaf(p,PI*.5,1.12)),1.)); d=U(d,vec2(sheet(leaf(p,-PI*.5,1.2)),1.));
 vec3 q=leaf(p,PI,1.42); d=U(d,vec2(sheet(q),1.)); q.z-=A; q.yz*=rot(.55); q.z-=A; d=U(d,vec2(sheet(q),1.));
 return d; }
${light({ dir: [-0.8, 1.0, 0.45] })}
M mat(float id,vec3 p,vec3 n){ return card(RED,p,n); }` };

export default { 'solid-cover': cover, 'solid-tall': coverTall, 'solid-blue': blue, 'solid-net': net, 'solid-tower': tower, 'solid-cuts': cuts, 'solid-trio': trio, 'solid-cubes': cubes, 'solid-fold': fold };
