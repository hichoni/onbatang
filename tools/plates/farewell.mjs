// '마지막 종례' 벌의 그림: 저녁 볕이 드는 빈 교실, 접은 종이비행기, 의자 여섯, 돌돌 만 졸업장, 말린 꽃다발.
// 해(긴 그림자)는 mat 안에서 바로 셈한다. 얇은 종이는 뒤에서 받은 빛을 조금 비추어 낸다.
const f = (v) => { const t = (+v).toFixed(4); return t.replace(/0+$/, '').replace(/\.$/, '.0'); };
const v3 = (p) => `vec3(${p.map(f).join(',')})`;

const LIB = `
vec2 map(vec3 p);
bool first=true;                       // 눈에서 바로 나간 빛인가(오려 낸 그림에서 배경만 감춘다)
#define SEE if(distance(p,camP)<.02)first=true;
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
#define Z min(F,0)                   // 셰이더를 옮기는 도구가 반복문을 펼치지 않게 한다(그림은 같고 준비가 빨라진다)
float d2(vec3 v){return dot(v,v);}
float tri(vec3 p,vec3 a,vec3 b,vec3 c){ vec3 ba=b-a,pa=p-a,cb=c-b,pb=p-b,ac=a-c,pc=p-c,n=cross(ba,ac);
 return sqrt((sign(dot(cross(ba,n),pa))+sign(dot(cross(cb,n),pb))+sign(dot(cross(ac,n),pc))<2.)?min(min(d2(ba*clamp(dot(ba,pa)/d2(ba),0.,1.)-pa),d2(cb*clamp(dot(cb,pb)/d2(cb),0.,1.)-pb)),d2(ac*clamp(dot(ac,pc)/d2(ac),0.,1.)-pc)):dot(n,pa)*dot(n,pa)/d2(n)); }
float vis(vec3 ro,vec3 rd){ float t=.004; for(int i=Z;i<120;i++){ float h=map(ro+rd*t).x; if(h<.0004)return 0.; t+=h*.95; if(t>9.)break; } return 1.; }
vec2 disk(){ float a=rnd()*6.2831853,q=sqrt(rnd()); return q*vec2(cos(a),sin(a)); }
// 종이비행기: 코는 +z, 꼬리는 -z. 날개, 겹쳐 접은 자락, 몸통
float dart(vec3 q){ q.x=abs(q.x); q.y-=.10*q.x*q.x; float w=tri(q,vec3(.010,0,1.),vec3(.045,0,-1.),vec3(.66,.10,-1.)); w=min(w,tri(q,vec3(.012,.012,.97),vec3(.040,.014,-.42),vec3(.415,.075,-.42))); w=min(w,tri(q,vec3(.008,0,1.),vec3(.045,0,-1.),vec3(.0,-.31,-.96))); return w-.0045; }
// 교실 의자: 앉는 판의 높이 .42
vec2 chair(vec3 p){ float b=sdBox(p-vec3(0,.41,0),vec3(.22,.42,.26),0.); if(b>.2)return vec2(b,5.); vec3 q=p; q.x=abs(q.x);
 float m=sdCaps(q,vec3(.165,.405,.15),vec3(.18,.012,.185),.0115); m=min(m,sdCaps(q,vec3(.165,.405,-.14),vec3(.18,.012,-.215),.0115)); m=min(m,sdCaps(q,vec3(.165,.405,-.14),vec3(.158,.80,-.215),.0115)); m=min(m,sdCaps(q,vec3(.165,.400,.15),vec3(.165,.400,-.14),.0115)); m=min(m,sdCaps(q,vec3(0,.19,-.178),vec3(.172,.19,-.178),.009)); m=min(m,sdCaps(q,vec3(0,.19,.168),vec3(.172,.19,.168),.009));
 vec3 s=p-vec3(0,.424+.10*p.x*p.x+.25*max(0.,-p.z-.1)*max(0.,-p.z-.1),.0); float w=sdBox(s,vec3(.195,.0085,.185),.008); s=p-vec3(0,.715,-.192); s.yz*=rot(-.19); s.z-=.9*s.x*s.x; w=min(w,sdBox(s,vec3(.185,.085,.0075),.007)); return U(vec2(m,5.),vec2(w*.9,4.)); }
// 책상: 판의 윗면 높이 .70
vec2 desk(vec3 p){ float b=sdBox(p-vec3(0,.36,0),vec3(.36,.37,.27),0.); if(b>.2)return vec2(b,5.); vec3 q=vec3(abs(p.x),p.y,abs(p.z));
 float m=sdCaps(q,vec3(.285,.64,.185),vec3(.292,.014,.20),.0135); m=min(m,sdCaps(q,vec3(.285,.115,0.),vec3(.285,.115,.196),.011)); vec3 t=p-vec3(0,.622,0); m=min(m,max(sdBox(t,vec3(.275,.058,.185),.008),-sdBox(t-vec3(0,.006,.02),vec3(.266,.050,.19),.004)));
 return U(vec2(m,5.),vec2(sdBox(p-vec3(0,.689,0),vec3(.33,.0125,.225),.008),4.)); }
float planks(vec2 q,out float tone){ float w=.115,i=floor(q.x/w),u=fract(q.x/w); float y=q.y+h21(vec2(i,3.))*1.3,j=floor(y/1.25),v=fract(y/1.25); tone=h21(vec2(i,j)); return min(min(u,1.-u)*w,min(v,1.-v)*1.25); }
vec3 wood(vec3 c,vec2 q){ float g=fbm(vec2(q.x*3.,q.y*46.)); return c*(.86+.24*g+.04*vn(q*vec2(9.,160.))); }
// 리본 매듭: 부푼 고리 둘, 가운데 매듭, 늘어진 끝 둘(끝은 제비 꼬리)
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0<.2?(k0-1.)*min(r.x,min(r.y,r.z)):k0*(k0-1.)/k1; }
float bow(vec3 p,float tail){ float b=length(p)-.36-tail; if(b>.1)return b; vec3 q=vec3(abs(p.x),p.y,p.z),s=q; s.xy*=rot(.34); s.y*=1.+1.5*smoothstep(.13,.0,s.x); float g=atan(s.y,s.x+.03); float d=(ell(s-vec3(.135,0,.0),vec3(.135,.080,.050))-.006*sin(g*11.)*smoothstep(.03,.12,s.x))*.55;
 d=smin(d,ell(p-vec3(0,0,.012),vec3(.040,.046,.048)),.012); s=q-vec3(.015,-.02,.0); s.xy*=rot(-.30); s.x-=.012*sin(s.y*13.); float t=max(max(abs(s.z-.012-.016*sin(s.y*15.+p.x*9.))-.004,abs(s.x)-.040-.02*smoothstep(0.,-tail,s.y)),max(s.y,-s.y-tail+abs(s.x)*.8)); return min(d,t*.7); }
M steel(vec3 c){ M m=mk(c,.38); m.coat=1.; return m; }
`;
/** 비행기들: at(자리) · to(코가 향하는 쪽) · roll · k(크기) · c(색 r,g,b) */
const flock = (list) => { const N = list.length, rows = list.map(({ at, to, roll = 0, k = .3 }) => { const l = Math.hypot(...to), z = to.map((v) => v / l); let x = [z[2], 0, -z[0]]; const xl = Math.hypot(...x); x = x.map((v) => v / xl); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], c = Math.cos(roll), s = Math.sin(roll); return { p: [...at, k], m: [...x.map((v, i) => v * c + y[i] * s), ...y.map((v, i) => v * c - x[i] * s), ...z] }; });
  return `const vec4 PP[${N}]=vec4[${N}](${rows.map((r) => `vec4(${r.p.map(f)})`)}); const mat3 PM[${N}]=mat3[${N}](${rows.map((r) => `mat3(${r.m.map(f)})`)}); const vec3 PC[${N}]=vec3[${N}](${list.map((x) => v3(x.c))});
vec2 flock(vec3 p){ vec2 r=vec2(1e5,20.); for(int i=Z;i<${N};i++){ vec3 d=p-PP[i].xyz; float s=PP[i].w,b=length(d)-1.24*s; if(b<.12)b=dart((d*PM[i])/s)*s; if(b<r.x)r=vec2(b,20.+float(i)); } return r; }
// 공책 종이: 가로줄이 옅게 비치고, 접은 자리가 살짝 짙다
M leaf(float id,vec3 p){ int i=int(id-19.5); vec3 q=((p-PP[i].xyz)*PM[i])/PP[i].w; vec3 c=pow(PC[i]/255.,vec3(2.2)); float a=abs(q.x),fold=q.y>.004+.12*a&&q.z>-.42?1.:0.; float l=abs(fract(q.z*8.)-.5)*2.; c*=1.-.10*smoothstep(.92,.98,l)*step(.03,a)*(1.-fold); c*=.97+.05*vn(q.xz*18.); return mk(c,.95); }`; };
const PAPER = { ivory: [252, 246, 236], lilac: [214, 200, 238], peach: [252, 206, 172], rose: [246, 190, 190] };
/** 해: 방향, 빛의 세기, 번짐, 얇은 종이로 비치는 양, gate(창틀 그림자). 막힌 곳은 실제로 걸어가 보고 안다 */
const sun = ({ dir, col, size = .012, thin = .42, gate = '' }) => `
M mat(float id,vec3 p,vec3 n){ M m=skin(id,p,n); first=false; vec3 L=normalize(${v3(dir)}),T=normalize(cross(L,vec3(0,1,0))),B=cross(T,L); vec2 j=disk(); vec3 l=normalize(L+(T*j.x+B*j.y)*${f(size)}); float nl=dot(n,l);
 vec3 w=nl>0.?m.c*nl:id>19.5?pow(m.c,vec3(1.5))*${f(thin)}*(.35-.65*nl):vec3(0); ${gate ? `w*=${gate};` : ''} if(w.r>0.)m.emit+=w*${v3(col)}*vis(p+n*(nl>0.?.004:-.03),l); return m; }`;

// ---------- 표지: 저녁 볕이 드는 빈 교실, 책상에서 떠오르는 종이비행기 ----------
const COVERCAM = { cam: [-.95, 1.35, 3.9], at: [.42, 1.2, -.4], fov: 35, apert: .012, focus: 2.35 };
/** 그림에서 보이는 자리로 놓기: see(왼쪽에서 · 위에서 0~1, 눈에서의 거리), go(코가 향하는 쪽: 오른쪽 · 위 · 멀어지는 쪽) */
const placed = ({ cam, at, fov }, wide, list) => { const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, fw = norm(at.map((v, i) => v - cam[i])), rt = norm([-fw[2], 0, fw[0]]), up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]], t = Math.tan((fov * Math.PI) / 360);
  return list.map(({ see, go, ...more }) => (see ? { at: cam.map((v, i) => v + see[2] * (fw[i] + rt[i] * (see[0] * 2 - 1) * t * wide + up[i] * (1 - see[1] * 2) * t)), to: rt.map((_, i) => rt[i] * go[0] + up[i] * go[1] + fw[i] * go[2]), ...more } : more)); };
const RISE = placed(COVERCAM, 16 / 9, [
  { see: [.665, .652, 4.0], go: [-.5, .10, -.7], k: .14, c: PAPER.ivory },
  { see: [.735, .47, 4.0], go: [.55, .62, .3], roll: -.35, k: .15, c: PAPER.lilac },
  { see: [.645, .315, 3.5], go: [-.55, .60, .3], roll: .5, k: .17, c: PAPER.ivory },
  { see: [.505, .47, 2.15], go: [-.82, .34, -.42], roll: .62, k: .30, c: PAPER.ivory },
  { see: [.40, .115, 3.4], go: [-.8, .30, .4], roll: .35, k: .17, c: PAPER.peach },
]);
const ROOM = `${LIB}${flock(RISE)}
vec2 map(vec3 p){ SEE
 vec2 d=vec2(1e5,0.);
 if(!(cut&&first)){
  d=vec2(p.y,2.); d=U(d,vec2(sdBox(p-vec3(-5.4,2.,-2.9),vec3(8.1,3.,.3),0.),1.));
  // 창이 있는 벽: x=2.5, 창 셋
  float w=p.x-2.5; if(w>-.4){ float z=p.z+1.25,k=clamp(round(z/1.72),-1.,2.); vec3 q=vec3(p.x-2.62,p.y-1.82,z-k*1.72); float wall=max(abs(q.x)-.12,-sdBox(q,vec3(.4,.98,.76),.0)); d=U(d,vec2(wall,1.));
   float fr=max(sdBox(q,vec3(.035,.98,.76),.0),-sdBox(q,vec3(.2,.93,.71),.0)); fr=min(fr,sdBox(q,vec3(.028,.95,.028),.004)); fr=min(fr,sdBox(q-vec3(0,.42,0),vec3(.028,.022,.74),.004)); d=U(d,vec2(fr,3.));
   d=U(d,vec2(sdBox(p-vec3(2.47,.825,0),vec3(.09,.018,6.),.008),3.)); } else d=U(d,vec2(-w-.05,3.));
  d=U(d,vec2(sdBox(p-vec3(0,.05,-2.6),vec3(9.,.05,.018),.004),3.));
  vec3 q=p-vec3(1.05,0,-.15); q.xz*=rot(-.16); d=U(d,desk(q)); q=p-vec3(1.18,0,-.72); q.xz*=rot(-.42); d=U(d,chair(q));
 }
 return U(d,flock(p)); }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(srgb(206.,192.,226.)*(.96+.06*fbm(p.xy*2.+p.zz)),.95);
 else if(id<2.5){ float t,e=planks(p.zx,t); m=mk(wood(mix(srgb(206.,176.,168.),srgb(222.,192.,180.),t),p.xz)*mix(.72,1.,smoothstep(.0,.0025,e)),.30); m.coat=1.; }
 else if(id<3.5) m=mk(srgb(240.,234.,244.),.6);
 else if(id<4.5){ m=mk(wood(srgb(232.,190.,150.),p.zx),.34); m.coat=1.; }
 else if(id<5.5) m=steel(srgb(146.,128.,176.));
 else m=leaf(id,p);
 return m; }
vec3 dusk(vec3 rd){ float h=clamp(rd.y*1.7+.12,0.,1.); vec3 c=mix(srgb(255.,176.,128.),srgb(255.,206.,176.),smoothstep(0.,.25,h)); c=mix(c,srgb(206.,186.,232.),smoothstep(.2,.8,h)); return c; }
vec3 sky(vec3 rd){ if(rd.x>.05&&rd.y>-.1)return dusk(rd)*1.25; vec3 c=mix(srgb(204.,184.,214.),srgb(226.,214.,240.),clamp(rd.y*.6+.5,0.,1.))*.50; c+=vec3(.95,.92,1.)*1.7*soft(rd,vec3(-.5,.7,.75),.45,.15); return c; }
vec3 back(vec3 rd){ return dusk(rd)*1.0; }
${sun({ dir: [.80, .42, -.27], col: [3.3, 1.95, 1.12], thin: .34 })}`;

// ---------- 의자 여섯: 해마다 조금씩 커진다 ----------
const SIT = [{ at: [1.51, .487, .03], to: [-.75, .10, .55], roll: .04, k: .15, c: PAPER.ivory }];
const CHAIRS = `${LIB}${flock(SIT)}
float cell(float x){ return clamp(round((x+1.5)/.6),0.,5.); }
vec2 map(vec3 p){ SEE
 vec2 d=vec2(smin(p.y,p.z+7.,4.),1.);
 float i=cell(p.x),k=.58+.084*i; vec3 q=p-vec3(-1.5+.6*i,0,0); float side=.335-abs(q.x); q.xz*=rot(.52); vec2 c=chair(q/k); c.x*=k; c.x=min(c.x,max(max(side,.02),sdBox(p-vec3(0,.46,0),vec3(1.95,.48,.4),0.))); d=U(d,c);
 return U(d,flock(p)); }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(mix(srgb(246.,196.,166.),srgb(222.,204.,238.),smoothstep(.6,5.5,p.y-p.z))*(.97+.04*fbm(p.xz*2.)),.95);
 else if(id<4.5){ m=mk(wood(srgb(236.,202.,166.),p.xz),.34); m.coat=1.; }
 else if(id<5.5) m=steel(mix(srgb(176.,150.,214.),srgb(104.,58.,112.),cell(p.x)/5.));
 else m=leaf(id,p);
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(236.,190.,180.),srgb(222.,204.,240.),clamp(rd.y*.6+.5,0.,1.))*.50; c+=vec3(.96,.92,1.)*1.5*soft(rd,vec3(-.6,.7,.6),.45,.15); return c; }
${sun({ dir: [.62, .36, -.40], col: [2.3, 1.42, .92], size: .02 })}`;

// ---------- 졸업장 스물넷: 한 사람에 하나씩 돌돌 말아 쌓았다 ----------
const ROLLS = `${LIB}
#define RR .2
// 돌돌 만 종이: 축은 z, 반길이 h
float roll(vec3 p,float h,float ph){ float r=length(p.xy),b=max(r-RR,abs(p.z)-h); if(b>.05)return b; float w=.021,a=atan(p.y,p.x)/6.2831853+ph,x=(r-(RR-.004))/w+a; float c=clamp(round(x),-6.,0.); float e=abs(x-c)*w-.0042; e=max(e,r-RR); return max(e,abs(p.z)-h)*.8; }
float band(vec3 p){ return max(abs(length(p.xy)-RR-.004)-.0045,abs(p.z)-.055); }
vec2 pile(vec3 p){ float r=1e5,id=0.; float row=clamp(floor((p.y-RR)/.3464),0.,2.); for(int k=Z;k<2;k++){ float j=row+float(k),n=7.-j; float x=clamp(round(p.x/.4+(n-1.)*.5),0.,n-1.); vec3 q=p-vec3((x-(n-1.)*.5)*.4,RR+j*.3464,.05*sin(x*4.+j*7.)); float ph=h21(vec2(x,j+2.)); vec2 e=U(vec2(roll(q,.62,ph),10.+floor(ph*2.99)),vec2(band(q-vec3(0,0,.34)),8.)); if(e.x<r){ r=e.x; id=e.y; } } return vec2(r,id); }
vec2 map(vec3 p){ SEE
 vec2 d=vec2(smin(p.y,p.z+2.4,1.4),1.); d=U(d,pile(p));
 vec3 q=p-vec3(-.62,.2,1.72); q.xz*=rot(1.20); d=U(d,vec2(roll(q,.62,.3),10.)); d=U(d,vec2(band(q),8.)); q=p-vec3(-.61,.425,1.80); q.xz*=rot(-.34); q.yz*=rot(-.55); d=U(d,vec2(bow(q/1.3,.22)*1.3,8.));
 q=p-vec3(.80,.2,1.92); q.xz*=rot(-1.02); d=U(d,vec2(roll(q,.62,.7),12.)); d=U(d,vec2(band(q),8.));
 return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(srgb(238.,176.,146.)*(.97+.04*fbm(p.xz*2.)),.95);
 else if(id<8.5){ m=mk(srgb(120.,44.,104.),.42); m.coat=1.; }
 else m=mk((id<10.5?srgb(252.,244.,232.):id<11.5?srgb(226.,214.,244.):srgb(253.,222.,196.))*(.97+.05*vn(p.xy*30.+p.zz*9.)),.95);
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(232.,180.,170.),srgb(222.,208.,240.),clamp(rd.y*.6+.5,0.,1.))*.55; c+=vec3(.97,.93,1.)*1.6*soft(rd,vec3(-.5,.7,.75),.45,.15); return c; }
${sun({ dir: [-.78, .50, .42], col: [1.55, 1.02, .70], size: .03 })}`;

// ---------- 말린 꽃다발: 자두색 바탕에 눕힌 천일홍, 토끼꼬리풀, 라벤더 ----------
const HEADS = (() => { const out = []; let a = 1.1; const put = (t, h, r, k = 1) => { a += 2.39996; out.push([Math.cos(a) * r, h, Math.sin(a) * r * .5, t, k]); };
  // t: 0 천일홍 · 1 토끼꼬리풀 · 2 라벤더 · 3 밀짚꽃 · 4 유칼립투스
  [[3, .84, .06, 1.6], [0, .74, .26, 1.45], [1, 1.06, .22, 1.45], [0, 1.02, .34, 1.35], [3, .70, .40, 1.45], [4, 1.24, .30, 1.5], [0, .60, .26, 1.35], [1, 1.10, .46, 1.35], [2, 1.36, .24, 1.35], [3, 1.02, .50, 1.4], [0, .84, .54, 1.3], [4, 1.02, .64, 1.45], [1, .88, .62, 1.3], [2, 1.24, .56, 1.35], [0, 1.20, .10, 1.4], [3, .60, .46, 1.3], [4, 1.40, .06, 1.4], [2, 1.06, .74, 1.3], [0, .98, .68, 1.2], [1, 1.32, .16, 1.3], [2, 1.46, .38, 1.3], [0, .90, .16, 1.3], [3, 1.18, .30, 1.3]].forEach((x) => put(...x)); return out; })();
const BOUQUET = `${LIB}
const vec4 HP[${HEADS.length}]=vec4[${HEADS.length}](${HEADS.map((h) => `vec4(${[h[0], h[1], h[2], h[4]].map(f)})`)}); const float HT[${HEADS.length}]=float[${HEADS.length}](${HEADS.map((h) => f(h[3]))});
vec2 blooms(vec3 p){ vec2 d=vec2(1e5,2.); for(int i=Z;i<${HEADS.length};i++){ vec3 c=HP[i].xyz,u=normalize(c-vec3(0,-.25,0)); float k=HP[i].w,t=HT[i]; vec3 q=(p-c)/k; float b=length(q)*k-.32*k; d.x=min(d.x,1e5); float st=sdCaps(p,vec3(c.x*.07,-.02,c.z*.07),c,.0085); if(st<d.x)d=vec2(st,2.); if(b<d.x){ if(b>.03){ d.x=b; } else {
  float y=dot(q,u); vec3 r=q-u*y,s1=normalize(cross(u,vec3(0,0,1))),s2=cross(u,s1); float l=length(r),a=atan(dot(r,s2),dot(r,s1)),e;
  if(t<.5){ float s=length(q),v=acos(clamp(y/max(s,1e-3),-1.,1.)); e=(s-.100-.016*abs(sin(a*6.+v*8.))*abs(sin(v*10.-a*2.)))*.55; }
  else if(t<1.5){ e=length(vec2(l,(y-.03)*.46))-.066-.009*vn(vec2(a*7.+y*24.,y*46.))-.008*vn(vec2(a*16.,y*120.)); e*=.5; }
  else if(t<2.5){ float w=.050,j=clamp(round((y+.12)/w),0.,5.),z=y+.12-j*w,rr=.036*(1.-.10*j); e=(length(vec2(l-.012,z))-rr*(.70+.30*cos(a*5.+j*1.9)))*.6; }
  else if(t<3.5){ float w=.115*(1.-.10*cos(a*15.)); e=max(abs(y-.03-l*l*2.2+.012*cos(a*15.))-.012,l-w); float a2=a+.21,w2=.080*(1.-.12*cos(a2*13.)); e=min(e,max(abs(y-.045-l*l*4.+.010*cos(a2*13.))-.010,l-w2)); e=min(e*.5,ell(vec3(r.x,0.,0.)+vec3(l-r.x,y-.045,0.),vec3(.042,.028,.042))); }
  else { float w=.15,j=clamp(round((y+.24)/w),0.,2.),z=y+.24-j*w; float sg=mod(j,2.)<.5?1.:-1.; vec2 h=vec2(dot(r,s1)*sg,dot(r,s2)); float R1=.066-.009*j; vec3 v=vec3(h.x-R1*.92,z-h.x*.35,h.y+.03*j-.04); e=min(ell(v,vec3(R1,R1*.80,.010)),length(vec2(l,max(abs(y+.06)-.17,0.)))-.006)*.7; }
  e*=k; if(e<d.x)d=vec2(e,10.+t); } } } return d; }
// 둘러싼 종이: 앞쪽은 낮게 열려 꽃이 보이고, 뒤쪽은 높이 선다
float wrap(vec3 p){ float r=length(vec2(p.x,p.z*1.45)),a=atan(p.z*1.45,p.x),y=p.y; float R1=.060+max(y+.02,0.)*.62+.20*max(-y,0.); R1*=1.+.055*cos(a*7.+1.)*smoothstep(0.,.5,y); float top=mix(1.02,.36,smoothstep(-.35,.85,sin(a)))+.05*cos(a*7.+1.); return max(abs(r-R1)*.80-.0045,max(y-top,-y-.34+.03*cos(a*7.+1.)))*.8; }
vec2 map(vec3 p){ SEE
 vec2 d=vec2(cut&&first?1e5:p.z+.46,1.); vec3 q=p-vec3(.34,-.66,0.); q.xy*=rot(.50); float b=length(q-vec3(0,.52,0))-1.36; if(b>.2)return U(d,vec2(b,2.));
 d=U(d,blooms(q)); d=U(d,vec2(wrap(q),7.)); d=U(d,vec2(max(abs(length(vec2(q.x,q.z*1.45))-.072)-.010,abs(q.y)-.050),8.)); d=U(d,vec2(bow(q-vec3(0,0,.09),.40),8.));
 return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(srgb(84.,48.,100.)*(.94+.1*fbm(p.xy*3.)),.95);
 else if(id<2.5) m=mk(srgb(150.,140.,104.),.9);
 else if(id<7.5) m=mk(srgb(232.,216.,242.)*(.95+.07*vn(p.xy*26.)),.95);
 else if(id<8.5){ m=mk(srgb(246.,146.,100.),.42); m.coat=1.; }
 else if(id<10.5) m=mk(mix(srgb(186.,54.,116.),srgb(222.,112.,156.),vn(p.xy*30.)),.95);
 else if(id<11.5) m=mk(srgb(250.,232.,210.)*(.9+.12*vn(p.xy*60.)),.95);
 else if(id<12.5) m=mk(mix(srgb(142.,110.,196.),srgb(182.,154.,226.),vn(p.xy*24.)),.95);
 else if(id<13.5) m=mk(mix(srgb(250.,170.,118.),srgb(253.,212.,176.),vn(p.xy*20.)),.95);
 else m=mk(srgb(140.,158.,142.)*(.9+.15*vn(p.xy*20.)),.8);
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(120.,80.,120.),srgb(176.,156.,206.),clamp(rd.y*.6+.5,0.,1.))*.50; c+=vec3(1.,.93,.92)*2.4*soft(rd,vec3(-.6,.6,.55),.45,.15); return c; }
${sun({ dir: [-.76, .34, .46], col: [2.3, 1.55, 1.10], size: .03 })}`;

// ---------- 편지지: 비행기로 접었다가 다시 편 종이 ----------
const NOTES = [{ at: [2.02, .16, -.72], to: [-.55, .16, -.8], roll: .1, k: .42, c: PAPER.peach }, { at: [2.10, .13, .62], to: [.35, .10, -.9], roll: -.12, k: .34, c: PAPER.lilac }];
const SHEET = `${LIB}${flock(NOTES)}
float ridge(vec2 q,vec2 a,vec2 b,float s){ vec2 u=normalize(b-a); float e=abs(dot(q-a,vec2(-u.y,u.x))); return s*exp(-e*5.); }
float height(vec2 q){ float s=sign(q.y); vec2 m=vec2(q.x,abs(q.y)); float h=ridge(q,vec2(-1.6,0),vec2(1.6,0),-.030); h+=ridge(m,vec2(-1.62,0),vec2(-.62,1.),.034); h+=ridge(m,vec2(-1.62,0),vec2(.75,1.),-.022); h+=ridge(m,vec2(-1.62,0),vec2(1.62,.40),.020); return h+.006*vn(q*2.)+.03*smoothstep(.75,1.05,m.y)*vn(q*1.3+3.)+.04*smoothstep(1.2,1.66,abs(q.x))*vn(q*1.1); }
vec2 map(vec3 p){ SEE
 vec2 d=vec2(p.y,1.); vec3 q=p-vec3(-.42,.0,.02); q.xz*=rot(.035); float b=sdBox(q-vec3(0,.05,0),vec3(1.64,.09,1.02),0.); if(b>.05)d=U(d,vec2(b,20.5)); else d=U(d,vec2(max(sdBox(q-vec3(0,.05,0),vec3(1.62,.2,1.0),.0),abs(q.y-.036-height(q.xz))-.003)*.75,9.));
 return U(d,flock(p)); }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(srgb(176.,152.,212.)*(.96+.06*fbm(p.xz*2.)),.9);
 else if(id<9.5) m=mk(srgb(254.,248.,238.)*(.985+.02*vn(p.xz*30.)),.95);
 else m=leaf(id,p);
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(214.,180.,200.),srgb(224.,212.,244.),clamp(rd.y*.6+.5,0.,1.))*.52; c+=vec3(.97,.94,1.)*1.1*soft(rd,vec3(.4,.8,.5),.5,.15); return c; }
${sun({ dir: [-.76, .34, -.50], col: [1.55, 1.02, .70], size: .03 })}`;

// ---------- 빈 교실: 창가 책상에 놓고 간 비행기 ----------
const LEFT = [{ at: [.98, .752, .60], to: [-.62, .13, .52], roll: -.05, k: .15, c: PAPER.ivory }];
const DESKS = `${LIB}${flock(LEFT)}
vec2 map(vec3 p){ SEE
 vec2 d=vec2(p.y,2.); float w=p.x-2.5; float z=p.z+1.0,k=clamp(round(z/1.72),-3.,2.); vec3 q=vec3(p.x-2.62,p.y-1.82,z-k*1.72); d=U(d,vec2(max(abs(q.x)-.12,-sdBox(q,vec3(.4,.98,.76),0.)),1.));
 float fr=max(sdBox(q,vec3(.035,.98,.76),0.),-sdBox(q,vec3(.2,.93,.71),0.)); fr=min(fr,sdBox(q,vec3(.028,.95,.028),.004)); fr=min(fr,sdBox(q-vec3(0,.42,0),vec3(.028,.022,.74),.004)); fr=min(fr,sdBox(p-vec3(2.47,.825,0),vec3(.09,.018,9.),.008)); d=U(d,vec2(fr,3.)); d=U(d,vec2(sdBox(p-vec3(-5.4,2.,-6.5),vec3(8.1,3.,.3),0.),1.));
 vec2 c=vec2(clamp(round((p.x+.1)/1.05),-2.,1.),clamp(round((p.z-.5)/1.2),-4.,0.)); q=p-vec3(c.x*1.05-.1,0,c.y*1.2+.5); float side=min(.525-abs(q.x),.6-abs(q.z)); vec2 e=desk(q); e=U(e,chair(q-vec3(0,0,-.40))); e.x=min(e.x,max(max(side,.03),sdBox(p-vec3(-.6,.42,-1.9),vec3(2.3,.44,3.2),0.))); d=U(d,e);
 return U(d,flock(p)); }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<1.5) m=mk(srgb(206.,192.,226.),.95);
 else if(id<2.5){ m=mk(srgb(200.,168.,164.),.35); m.coat=1.; }
 else if(id<3.5) m=mk(srgb(240.,234.,244.),.6);
 else if(id<4.5){ m=mk(wood(srgb(232.,190.,150.),p.zx),.36); m.coat=1.; }
 else if(id<5.5) m=steel(srgb(146.,128.,176.)); else m=leaf(id,p);
 return m; }
vec3 dusk(vec3 rd){ float h=clamp(rd.y*1.7+.12,0.,1.); vec3 c=mix(srgb(255.,176.,128.),srgb(255.,206.,176.),smoothstep(0.,.25,h)); return mix(c,srgb(206.,186.,232.),smoothstep(.2,.8,h)); }
vec3 sky(vec3 rd){ if(rd.x>.05&&rd.y>-.1)return dusk(rd)*1.25; vec3 c=mix(srgb(204.,184.,214.),srgb(226.,214.,240.),clamp(rd.y*.6+.5,0.,1.))*.46; c+=vec3(.95,.92,1.)*1.4*soft(rd,vec3(-.5,.7,.75),.45,.15); return c; }
vec3 back(vec3 rd){ return dusk(rd); }
${sun({ dir: [.80, .40, -.20], col: [3.3, 1.95, 1.12], thin: .34 })}`;

// ---------- 실내화 한 켤레: 창문 볕이 든 복도 바닥 ----------
const SHOES = `${LIB}
float foot(vec2 q){ q.x+=.010*smoothstep(-.02,.10,q.y)-.004; float a=length(q-vec2(.004,.066))-.046,b=length(q-vec2(0,-.086))-.037; vec2 m=vec2(0,-.088),e=vec2(.004,.068)-m; float h=clamp(dot(q-m,e)/dot(e,e),0.,1.); return smin(min(a,b),length(q-m-e*h)-mix(.037,.046,h)+.002*sin(h*3.14159),.02); }
vec2 shoe(vec3 p){ float b=sdBox(p-vec3(0,.035,-.005),vec3(.06,.045,.135),0.); if(b>.05)return vec2(b,6.); float g=foot(p.xz); float sole=max(g-.004,abs(p.y-.0065)-.0065)-.002; float top=mix(.054,.046,smoothstep(-.10,.0,p.z))-.018*smoothstep(.03,.115,p.z); float body=smax(g+.001,p.y-top,.026); body=max(body,.008-p.y); float in1=smax(g+.0055,p.y-top+.0045,.022); in1=max(in1,.016-p.y); float mouth=ell(p-vec3(.0,.064,-.042),vec3(.034,.040,.072)); float up=smax(max(body,-in1),-mouth,.003); float rim=max(length(vec2(mouth,max(body,-in1-.004)))-.0024,.034-p.y); return U(vec2(sole,7.),vec2(min(up,rim)*.7,p.y<.0165?7.:6.)); }
vec2 map(vec3 p){ SEE
 vec2 d=vec2(p.y,2.); vec3 q=p-vec3(-.068,0,.0); q.xz*=rot(.05); d=U(d,shoe(q)); q=p-vec3(.075,0,.022); q.x=-q.x; q.xz*=rot(.16); d=U(d,shoe(q)); return d; }
M skin(float id,vec3 p,vec3 n){ M m;
 if(id<2.5){ float t,e=planks(p.xz*2.1+.03,t); m=mk(wood(mix(srgb(206.,170.,160.),srgb(224.,190.,176.),t),p.zx*3.)*mix(.70,1.,smoothstep(0.,.004,e)),.32); m.coat=1.; }
 else if(id<6.5) m=mk(srgb(246.,242.,246.),.75);
 else m=mk(srgb(178.,152.,216.),.6);
 return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(206.,176.,196.),srgb(216.,204.,240.),clamp(rd.y*.6+.5,0.,1.))*.50; c+=vec3(.96,.93,1.)*1.4*soft(rd,vec3(-.4,.8,.4),.5,.15); return c; }
float gate(vec3 p,vec3 l){ vec2 w=p.xz-l.xz/l.y*p.y+disk()*.010; w*=rot(.42); w.x+=.11; vec2 m=abs(fract(w/vec2(.36,.52)+.5)-.5)*vec2(.36,.52); return m.x<.165&&m.y<.245?1.:0.; }
${sun({ dir: [.74, .44, -.42], col: [2.2, 1.35, .85], gate: 'gate(p,l)' })}`;

// ---------- 바닥에 내려앉은 비행기들 ----------
const LAND = [[.02, .10, 2.2, .165, 'ivory', .34], [-.42, -.28, .9, .15, 'peach', -.36], [.47, -.33, -2.5, .15, 'lilac', .32], [-.47, .34, -.5, .15, 'lilac', .38], [.52, .30, 3.9, .15, 'peach', -.30], [.06, -.62, 1.9, .15, 'ivory', -.34], [-.90, .02, 2.8, .15, 'ivory', .3], [.98, -.02, .4, .15, 'rose', .34]].map(([x, z, turn, k, c, roll]) => ({ at: [x, k * .13, z], to: [Math.sin(turn), .02, Math.cos(turn)], roll, k, c: PAPER[c] }));
const FLOOR = `${LIB}${flock(LAND)}
vec2 map(vec3 p){ SEE return U(vec2(p.y,2.),flock(p)); }
M skin(float id,vec3 p,vec3 n){ if(id>19.5)return leaf(id,p); float t,e=planks(p.xz+.03,t); M m=mk(wood(mix(srgb(206.,170.,160.),srgb(224.,190.,176.),t),p.zx*1.6)*mix(.70,1.,smoothstep(0.,.003,e)),.32); m.coat=1.; return m; }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(206.,176.,196.),srgb(216.,204.,240.),clamp(rd.y*.6+.5,0.,1.))*.50; c+=vec3(.96,.93,1.)*1.4*soft(rd,vec3(-.4,.8,.4),.5,.15); return c; }
float gate(vec3 p,vec3 l){ vec2 w=p.xz-l.xz/l.y*p.y+disk()*.016; w*=rot(.40); w.x+=.30; vec2 m=abs(fract(w/vec2(.80,1.25)+.5)-.5)*vec2(.80,1.25); return m.x<.355&&m.y<.585?1.:0.; }
${sun({ dir: [.74, .44, -.42], col: [2.2, 1.35, .85], gate: 'gate(p,l)' })}`;

// ---------- 비행기 한 대(오려 낸 그림) ----------
const ONE = `${LIB}${flock([{ at: [0, 0, 0], to: [-.74, .36, .36], roll: .55, k: 1, c: PAPER.ivory }])}
vec2 map(vec3 p){ SEE return flock(p); }
M skin(float id,vec3 p,vec3 n){ return leaf(id,p); }
vec3 sky(vec3 rd){ vec3 c=mix(srgb(232.,186.,176.),srgb(220.,206.,244.),clamp(rd.y*.6+.5,0.,1.))*.70; c+=vec3(1.,.95,.92)*.5*soft(rd,vec3(-.35,.05,1.),.6,.2); return c; }
${sun({ dir: [.30, .82, .48], col: [1.7, 1.18, .80], size: .02, thin: .5 })}`;

// ---------- 저녁 하늘 ----------
const EVENING = `
vec4 paint(vec2 p,vec2 uv){ float y=uv.y; vec3 c=mix(srgb(255.,190.,140.),srgb(253.,214.,188.),smoothstep(0.,.30,y)); c=mix(c,srgb(226.,200.,232.),smoothstep(.22,.62,y)); c=mix(c,srgb(182.,162.,222.),smoothstep(.55,1.05,y));
 vec2 q=vec2(p.x*.55+3.,p.y*2.3+p.x*.18); vec2 w=vec2(fbm(q*1.1),fbm(q*1.1+7.)); float a=fbm(q*1.25+w*1.5),b=fbm(q*2.6+w*2.2+4.); float k=smoothstep(.46,.80,a*.72+b*.34); vec3 lit=mix(srgb(255.,214.,184.),srgb(250.,226.,236.),smoothstep(.15,.8,y)); c=mix(c,lit,k*.85); float s=smoothstep(.50,.78,fbm(q*1.25+w*1.5+vec2(.05,.16)))*(1.-k); c=mix(c,srgb(206.,150.,186.),s*.42*smoothstep(1.1,.2,y));
 return vec4(c,1.); }`;

const scenes = {
  'farewell-cover': { w: 1600, h: 900, ...COVERCAM, exposure: 1, film: .5, spp: 600, quality: .9, step: .85, bounces: 6, far: 16, glsl: ROOM },
  'farewell-chairs': { w: 1600, h: 900, cam: [0, 1.75, 7.3], at: [0, .80, 0], fov: 17.3, apert: .02, focus: 7.4, exposure: 1, film: .5, spp: 480, quality: .9, step: .85, bounces: 6, far: 20, glsl: CHAIRS },
  'farewell-rolls': { w: 1600, h: 900, cam: [-.25, 2.35, 7.6], at: [-1.12, .60, .4], fov: 19.5, apert: .03, focus: 7.0, exposure: 1, film: .5, spp: 480, quality: .8, step: .8, bounces: 6, far: 20, glsl: ROLLS },
  'farewell-bouquet': { w: 1440, h: 810, cam: [-.35, -.5, 7.2], at: [-.35, .02, 0], fov: 17, apert: .02, focus: 7.1, exposure: 1, film: .5, spp: 300, quality: .9, step: .85, bounces: 5, far: 20, glsl: BOUQUET },
  'farewell-sheet': { w: 1600, h: 900, cam: [0, 6.2, 1.5], at: [0, 0, .02], fov: 21.5, apert: .02, focus: 6.3, exposure: 1.1, film: .5, spp: 480, quality: .9, step: .85, bounces: 5, far: 20, glsl: SHEET },
  'farewell-desks': { w: 1200, h: 900, cam: [-.35, 1.12, 2.35], at: [1.02, .78, -.6], fov: 36, apert: .035, focus: 2.25, exposure: 1, film: .5, spp: 480, quality: .9, step: .85, bounces: 6, far: 16, glsl: DESKS },
  'farewell-shoes': { w: 900, h: 1000, cam: [.10, .62, .62], at: [.0, .01, .0], fov: 25, apert: .006, focus: .85, exposure: 1, film: .5, spp: 480, quality: .9, step: .8, bounces: 6, far: 6, glsl: SHOES },
  'farewell-floor': { w: 1000, h: 750, cam: [.10, 1.75, 1.15], at: [.02, 0, -.02], fov: 31, apert: .006, focus: 2.1, exposure: 1, film: .5, spp: 480, quality: .9, step: .85, bounces: 6, far: 10, glsl: FLOOR },
  'farewell-one': { w: 1100, h: 800, cam: [0, .9, 6.5], at: [0, -.02, 0], fov: 19, apert: 0, exposure: 1, film: .5, spp: 480, quality: .9, step: .85, bounces: 6, far: 14, cut: true, glsl: ONE },
  'farewell-sky': { w: 1600, h: 900, flat: true, exposure: 1, film: 0, spp: 64, quality: .9, glsl: EVENING },
};
scenes['farewell-planes'] = { ...scenes['farewell-cover'], cut: true };
export default scenes;
