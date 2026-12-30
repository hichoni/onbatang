// '곧 출발합니다'(app/decks/board.js)의 그림: 글자 조각이 넘어가는 안내판을 정면에서 찍은 것. 칸은 모두 비어 있고 글자는 편집기의 글로 얹는다.
// 장면의 1 은 장의 너비 10(너비 100 기준)이다. 장의 왼쪽 위가 (0, 0)이고 아래로 갈수록 y 가 작아진다. 칸의 앞면이 z = 0, 카메라는 +z 쪽에 있다.
// 카메라가 판과 나란하므로 칸의 크기가 어디에서나 같다. 그래서 글을 칸의 자리에 맞춰 얹을 수 있다.
const LIB = `
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float rbox(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
const vec3 BLACK=vec3(.0215,.0235,.0228), ORANGE=vec3(.93,.285,.022), CREAM=vec3(.80,.755,.65);
`;
/** 큰 빛(위 왼쪽)과 약한 보조광. 판이 넓게 고르지 않도록 왼쪽 위에서 멀어질수록 조금 어둡다 */
const light = ({ dir = [-0.42, 1.0, 0.92], k = 1, size = 0.1, fill = 0.6, warm = [1, 0.98, 0.95], mid = [5, -3], fall = 0.045 } = {}) => `
vec3 keyL(vec3 p,vec3 n,vec3 c,float gloss,float pw){ vec3 L=normalize(vec3(${dir})),a=normalize(cross(L,vec3(.31,1.,.17))),b=cross(L,a); float u=rnd()*6.2831853,r=sqrt(rnd())*${size.toFixed(3)}; vec3 l=normalize(L+(a*cos(u)+b*sin(u))*r); float nl=dot(n,l); if(nl<=0.)return vec3(0);
 vec3 o=p+n*.004; float t=.006; for(int i=0;i<90;i++){ float h=map(o+l*t).x; if(h<.0006)return vec3(0); t+=max(h*.95,.003); if(t>9.)break; }
 vec3 v=normalize(camP-p); vec2 w=p.xy-vec2(${mid[0].toFixed(2)},${mid[1].toFixed(2)}); float g=clamp(1.-${fall.toFixed(3)}*(w.x*.62-w.y*.9),.45,1.45); return ${k.toFixed(2)}*g*vec3(${warm})*(c*nl+gloss*pow(max(dot(n,normalize(l+v)),0.),pw)); }
vec3 sky(vec3 rd){ return vec3(.96,.98,1.)*(${(0.34 * fill).toFixed(3)}+${(0.5 * fill).toFixed(3)}*soft(rd,vec3(.5,-.35,1.),.5,.4)+${(1.0 * fill).toFixed(3)}*soft(rd,vec3(-.3,1.,.55),.55,.35)); }
`;
// 잡티 지우기: 둘레에서 닮은 무늬를 찾아 고르게 섞는다(모서리는 그대로 남는다)
const CLEAN = (k = 0.0006) => `vec4 post(vec4 c,vec2 px){ vec3 a=vec3(0); float s=0.; for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){ vec2 o=vec2(x,y); float d=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 e=img(px+o+vec2(i,j))-img(px+vec2(i,j)); d+=dot(e,e); } vec4 v=img(px+o); float w=exp(-max(d/9.-.0003,0.)/${k.toFixed(5)})*v.a; a+=w*v.rgb; s+=w; } c.rgb=s>0.?a/s:c.rgb; return c; }`;

/**
 * 안내판 한 장. H: 장의 높이(장면 단위). rows: 위에서부터 [줄의 높이, 칸 너비들, 색(윗조각, 아랫조각)] 이고 색은 0 검정, 1 주황, 2 크림.
 * colors: { '줄:칸': [윗조각, 아랫조각] } 한 칸만 다른 색. flips: [줄, 칸, 넘어간 각도, 앞면 색, 뒷면 색]
 */
function board({ w = 1600, H, rows, colors = {}, flips = [], lit = {}, bezel = '.0062,.0068,.0066', quality = 0.94, ...more }) {
  const D = 15, f1 = (v) => v.toFixed(4), all = [];
  let y = 0;
  rows.forEach(([h, spans, tone], r) => { let x = 0; spans.forEach((s, c) => { all.push({ r, c, x, y, w: s, h, tone: colors[`${r}:${c}`] || tone, whole: tone[2] }); x += s; }); y += h; });
  const find = (r, c) => all.find((q) => q.r === r && q.c === c);
  // 색의 셋째 값이 있으면 틈이 없는 통판이다(글을 적는 칸).
  // 줄을 먼저 찾고 그 안에서 칸을 찾는다. k: 윗조각과 아랫조각의 색(윗조각 × 4 + 아랫조각)
  const pick = rows.map((_, r) => { const line = all.filter((q) => q.r === r), last = r === rows.length - 1;
    return `${r ? 'else ' : ''}${last ? '' : `if(p.y>${f1(-(line[0].y + line[0].h))})`}{ ${line.map((q, i) => `${i ? 'else ' : ''}${i === line.length - 1 ? '' : `if(p.x<${f1(q.x + q.w)})`}{ c=vec2(${f1(q.x + q.w / 2)},${f1(-(q.y + q.h / 2))}); hs=vec2(${f1(q.w / 2)},${f1(q.h / 2)}); k=${((q.whole ? 100 : 0) + q.tone[0] * 4 + q.tone[1]).toFixed(1)}; }`).join(' ')} }`; }).join('\n ');
  const turn = flips.map(([r, c, deg, front, back], i) => { const q = find(r, c), a = (deg * Math.PI) / 180; return { i, cx: q.x + q.w / 2, cy: -(q.y + q.h / 2), hw: q.w / 2, hh: q.h / 2, cos: Math.cos(a), sin: Math.sin(a), front, back }; });
  return {
    w, h: Math.round((w * H) / 10), cam: [5, -H / 2, D], at: [5, -H / 2, 0], fov: (2 * Math.atan(H / 2 / (D + 0.07)) * 180) / Math.PI, film: 0.3, exposure: 1, bounces: 4, spp: 300, far: 30, quality, post: CLEAN(), ...more,
    glsl: `${LIB}const vec3 BEZEL=vec3(${bezel});
void cellAt(vec2 p,out vec2 c,out vec2 hs,out float k){ ${pick} }
// 조각 한 장(가운데가 원점). 가운데 틈 쪽의 두 모서리에는 축이 지나는 홈이 있다. up 이 1 이면 윗조각
float leaf(vec2 q,vec2 b,float up,float e){ float d=rbox(q,b,e); vec2 n=vec2(abs(q.x)-b.x,q.y+up*b.y); return max(d,-rbox(n,vec2(e*.75,e*1.05),.004)); }
vec2 map(vec3 p){ vec2 c,hs; float k; cellAt(p.xy,c,hs,k); vec2 q=p.xy-c; float e=min(hs.y*.115,.075), g=min(hs.y*.055,.036); vec2 w=hs-g; float s=min(hs.y*.021,.0135);
 float win=rbox(q,w,e*1.15); vec2 d=vec2(max(p.z,-win-.0)-0.,1.); { vec2 a=vec2(-win+.008,p.z+.008); d.x=min(max(a.x,a.y),0.)+length(max(a,0.))-.008; }
 d=U(d,vec2(p.z+.34,1.));
 // 윗조각은 위쪽이 뒤로 조금 누워 빛을 더 받고, 아랫조각은 아래쪽이 앞으로 들려 조금 어둡다. 윗조각이 앞에 있어 틈 아래에 그림자가 진다
 vec2 b=vec2(w.x-.012,(w.y-s)*.5-.004); float v=q.y/w.y,f;
 if(k>50.)d=U(d,vec2(extr(rbox(q,w-.012,e),p.z+.075+v*.03,.007,.004),2.)); else
 for(int h=0;h<2;h++){ float up=h==0?1.:-1.,z=h==0?p.z+.052+v*.034:p.z+.092+v*.050; d=U(d,vec2(extr(leaf(vec2(q.x,q.y-up*(s+b.y)),b,up,e),z,.007,.004),h==0?2.:3.));
  // 뒤에 겹쳐 있는 조각들: 바깥쪽 끝에서 가장자리만 가늘게 보인다
  for(int i=1;i<3;i++){ float j=float(i); vec2 b2=b+vec2(0,.0055*j); d=U(d,vec2(extr(leaf(vec2(q.x,q.y-up*(s+b2.y)),b2,up,e),z+.024*j,.006,.003),4.)); } }
 // 축
 if(k<50.){ float ax=max(length(vec2(q.y,p.z+.075))-e*.42,max(abs(q.x)-w.x-.02,w.x-e*.8-abs(q.x))); d=U(d,vec2(ax,5.)); }
 ${turn.map((t) => `{ vec3 r=vec3(p.x-(${f1(t.cx)}),p.y-(${f1(t.cy)}),p.z+.062); vec2 v=vec2(r.y*(${f1(t.cos)})+r.z*(${f1(t.sin)}),-r.y*(${f1(t.sin)})+r.z*(${f1(t.cos)})); vec2 b3=vec2(${f1(t.hw)}-g-.012,(${f1(t.hh)}-g-s)*.5-.004); f=extr(leaf(vec2(r.x,v.x-s-b3.y),b3,1.,e),v.y,.008,.004); d=U(d,vec2(f,${10 + t.i}.)); }`).join('\n ')}
 return d; }
${light(lit)}
vec3 tone(float k){ return k<.5?BLACK:k<1.5?ORANGE:CREAM; }
M mat(float id,vec3 p,vec3 n){ vec2 c,hs; float k; cellAt(p.xy,c,hs,k); if(k>50.)k-=100.; float a=floor(k/4.+.01),b=k-a*4.; vec3 col=BEZEL; float gl=.004;
 if(id<1.5){ M m=mk(BEZEL,1.); m.emit=keyL(p,n,BEZEL,.003,20.); return m; }
 if(id>4.5&&id<5.5){ col=vec3(.10,.10,.095); M m=mk(col,.6); m.emit=keyL(p,n,col,.08,30.); return m; }
 if(id<2.5)col=tone(a); else if(id<3.5)col=tone(b)*(b<.5?.80:.95); else if(id<4.5){ col=(p.y>c.y?tone(a):tone(b))*.62; }
 ${turn.map((t) => `if(id>${9.5 + t.i}&&id<${10.5 + t.i}){ vec3 r=vec3(0,p.y-(${f1(t.cy)}),p.z+.062); float s=-r.y*(${f1(t.sin)})+r.z*(${f1(t.cos)}); col=s>0.?tone(${t.front}.):tone(${t.back}.); }`).join('\n ')}
 // 칸마다 조금씩 다른 낡은 정도와 옅은 손때
 float v=h21(floor(c*7.3)+vec2(id<2.5?3.:9.,1.)); col*=.94+.12*v; col*=.95+.10*fbm(p.xy*1.7+c*3.); gl=dot(col,vec3(.33))<.1?.018:.03;
 M m=mk(col,.9); m.emit=keyL(p,n,col,gl,14.); return m; }`,
  };
}
// 챙길 것: 고무장화 한 켤레와 물병. 크림색 바닥과 벽이 이어지고, 둘레를 비워 두어 어느 모양으로 잘라도 장화가 남는다
const boots = {
  w: 1100, h: 1100, cam: [-6.0, 5.6, 21], at: [0.1, 1.66, 0], fov: 20.6, apert: 0.02, film: 0.3, exposure: 1, bounces: 6, spp: 360, far: 70, quality: 0.95, post: CLEAN(0.0007),
  glsl: `${LIB}
float ell(vec2 p,vec2 r){ float k=length(p/r); return (k-1.)*min(r.x,r.y); }
// 장화 하나: 발끝이 +x, 바닥이 y = 0
float shaft(vec3 p,float t){ float h=clamp((p.y-.8)/2.5,0.,1.); vec2 r=mix(vec2(.60,.50),vec2(.80,.66),h*h*.6+h*.4)-t; return ell(vec2(p.x+.42-.10*h,p.z),r); }
float foot(vec3 p){ vec3 a=vec3(-.42,.62,0),b=vec3(1.16,.44,0); float h=clamp(dot(p-a,b-a)/dot(b-a,b-a),0.,1.); vec3 q=p-mix(a,b,h); float r=mix(.52,.46,h); q.z*=mix(1.,.86,sin(h*3.14)); q.z/=mix(1.,1.16,smoothstep(.6,1.,h)); return (length(q)-r)*.86; }
float outline(vec2 p){ float a=length(p-vec2(-.44,0.))-.50,b=length(p-vec2(1.12,.03))-.545; vec2 q=p-vec2(.35,.02); float m=rbox(q,vec2(.75,.37),.2); return smin(smin(a,m,.3),b,.35); }
float body(vec3 p){ float d=smax(shaft(p,0.),max(.34-p.y,p.y-3.42),.05); d=smin(d,foot(p),.55); d=smin(d,extr(outline(p.xz)+.035,p.y-.36,.22,.12),.16); d=max(d,.17-p.y); float in1=max(shaft(p,.075),1.4-p.y); d=smax(d,-in1,.04); return d; }
float sole(vec3 p){ float o=outline(p.xz); float d=extr(o,p.y-.13,.13,.035); float cut=max(abs(p.x-.28)-.26,p.y-.09); d=smax(d,-cut,.03); d=max(d,-max(abs(fract(p.x*4.2)-.5)/4.2-.045,p.y-.035)); return d; }
vec2 boot(vec3 p,float id){ if(p.y>4.2)return vec2(p.y-3.6,id); if(length(p-vec3(.2,1.6,0))>3.4)return vec2(length(p-vec3(.2,1.6,0))-2.6,id); vec2 d=vec2(body(p),id); d=U(d,vec2(sole(p),3.));
 float rim=max(abs(shaft(p,.035))-.05,abs(p.y-3.37)-.045); d=U(d,vec2(rim-.02,3.)); float hoop=max(shaft(p,-.012),abs(p.y-2.95)-.055); d=U(d,vec2(hoop,4.)); return d; }
float bottle(vec3 p){ float d=sdCyl(p-vec3(0,1.12,0),.46,1.12,.07); d=smin(d,sdCyl(p-vec3(0,2.36,0),.27,.2,.04),.22); return d; }
vec2 map(vec3 p){ vec2 d=vec2(smin(p.y,p.z+3.6,2.2),0.); vec3 q;
 q=p-vec3(-.35,0,1.0); q.xz*=rot(.30); d=U(d,boot(q,1.));
 q=p-vec3(.95,0,-.85); q.xz*=rot(-.12); d=U(d,boot(q,1.));
 q=p-vec3(-1.72,0,-1.0); d=U(d,vec2(bottle(q),2.)); d=U(d,vec2(sdCyl(q-vec3(0,2.74,0),.33,.25,.05),3.));
 float ring=sdTorus((q-vec3(0,3.12,0)).xzy,.2,.045); d=U(d,vec2(ring,3.));
 return d; }
${light({ dir: [-0.95, 1.05, 0.8], k: 0.74, size: 0.09, fill: 0.78, mid: [0, 2], fall: 0 })}
M mat(float id,vec3 p,vec3 n){
 if(id<.5){ vec3 c=CREAM*1.04; M m=mk(c,1.); m.emit=keyL(p,n,c,0.,8.); return m; }
 vec3 c=id<1.5?vec3(.90,.215,.010):id<2.5?vec3(.022,.024,.023):id<3.5?vec3(.020,.021,.020):CREAM; M m=mk(c,id<1.5?.32:.42); m.coat=1.; m.emit=keyL(p,n,c,id<1.5?.55:.22,id<1.5?60.:34.); return m; }`,
};

// 해 질 녘 갯벌: 젖은 바닥에 하늘이 비치고 말뚝이 등대 쪽으로 늘어서 있다. 여러 칸에 걸쳐 놓는 넓은 사진
const dusk = {
  w: 1600, h: 1000, cam: [0, 1.5, 12], at: [0, 2.35, -20], fov: 27, film: 0.45, exposure: 1.05, bounces: 5, spp: 360, far: 160, quality: 0.93, post: CLEAN(0.0008),
  glsl: `${LIB}
const vec3 SUN=normalize(vec3(-.115,.036,-1.));
float high(vec2 p){ return .030*sin(p.y*5.5+2.6*fbm(p*.55)+.4*p.x)*smoothstep(-16.,4.,p.y)+.10*(fbm(p*vec2(.20,.42)+3.)-.5); }
float post1(vec3 p,vec3 c,float h,float a){ p-=c; p.xy*=rot(a); return sdCyl(p-vec3(0,h*.5,0),.085,h*.5,.03); }
vec2 map(vec3 p){ vec2 d=vec2((p.y-high(p.xz))*.8,0.);
 for(int i=0;i<9;i++){ float k=float(i); vec3 c=vec3(-5.0+k*.82+.12*sin(k*3.1),0.,3.5-k*4.4); d=U(d,vec2(post1(p,c,1.25+.18*sin(k*5.7),.05*sin(k*2.3)),2.)); }
 // 등대가 선 바위섬
 vec3 q=p-vec3(6.6,0.,-46.); float r=length(q*vec3(.42,1.25,.6))-2.5; r+=.55*(fbm(q.xz*1.1+q.y*.9)-.5)+.25*(fbm(q.xy*2.6)-.5); d=U(d,vec2(r*.62,1.));
 q=p-vec3(6.43,1.5,-46.); if(length(q-vec3(0,4.,0))<9.){ float w=mix(1.12,.74,clamp(q.y/6.6,0.,1.)); float t=max((length(q.xz)-w)*.97,max(-q.y,q.y-6.6)); d=U(d,vec2(t,3.)); d=U(d,vec2(sdCyl(q-vec3(0,6.72,0),1.14,.13,.03),4.)); d=U(d,vec2(sdCyl(q-vec3(0,7.55,0),.56,.75,.03),5.)); d=U(d,vec2(sdCyl(q-vec3(0,8.36,0),.76,.08,.03),4.)); d=U(d,vec2(max(length(q-vec3(0,8.4,0))-.62,8.38-q.y),4.)); d=U(d,vec2(sdCaps(q,vec3(0,8.9,0),vec3(0,9.6,0),.05),4.));
  d=U(d,vec2(max(abs(length(q.xz)-1.10)-.03,abs(q.y-7.30)-.035),4.)); }
 return d; }
vec3 sky(vec3 rd){ float h=max(rd.y,0.); vec3 lo=srgb(255.,176.,84.),m1=srgb(236.,112.,34.),m2=srgb(120.,62.,40.),hi=srgb(34.,36.,38.);
 vec3 c=mix(lo,m1,smoothstep(0.,.085,h)); c=mix(c,m2,smoothstep(.06,.21,h)); c=mix(c,hi,smoothstep(.17,.42,h));
 float cl=fbm(vec2(rd.x*2.2,rd.y*19.)+vec2(4.,1.3)); c=mix(c,c*vec3(.50,.42,.40),smoothstep(.50,.72,cl)*smoothstep(.02,.07,h)*(1.-smoothstep(.3,.45,h))*.8);
 float s=dot(rd,SUN); c+=vec3(1.,.42,.10)*.75*pow(max(s,0.),260.); c+=vec3(1.,.40,.12)*.28*pow(max(s,0.),26.); c+=vec3(1.,.62,.20)*.55*pow(max(s,0.),1500.); c=mix(c,vec3(3.1,1.72,.50),smoothstep(.99970,.99980,s)); return c; }
M mat(float id,vec3 p,vec3 n){ if(id<.5){ float w=fbm(p.xz*vec2(.22,.46)+3.)+.10*fbm(p.xz*2.3)-.05; float pool=1.-smoothstep(.50,.555,w); if(p.z<-24.)pool=1.;
  if(rnd()<pool){ M m=mk(vec3(.80,.78,.76),.045+.05*smoothstep(-5.,-40.,p.z)); m.metal=1.; return m; }
  vec3 c=mix(vec3(.040,.026,.019),vec3(.085,.055,.038),fbm(p.xz*3.)); M m=mk(c,.34); m.coat=1.; return m; }
 if(id<1.5)return mk(vec3(.030,.024,.021),.9);
 if(id<2.5)return mk(vec3(.030,.021,.016),.8);
 if(id<3.5){ float y=p.y-1.5; vec3 c=(y>2.1&&y<4.0)?vec3(.62,.12,.012):vec3(.60,.55,.47); return mk(c,.7); }
 if(id<4.5)return mk(vec3(.022,.022,.022),.6);
 M m=mk(vec3(.05),.3); m.emit=vec3(3.4,1.9,.62); return m; }`,
};

// 버스(바탕이 투명하다): 오른쪽으로 달리는 관광버스. 낮은 곳에서 길게 당겨 찍어 바퀴가 한 줄에 놓인다
const bus = {
  w: 1200, h: 470, cut: true, cam: [21, 1.9, 52], at: [0.32, 1.9, 0], fov: 4.75, film: 0.3, exposure: 1, bounces: 6, spp: 360, far: 110, quality: 0.95, post: CLEAN(0.0006),
  glsl: `${LIB}
const float L=5.6,W=1.24;
float shell(vec3 p){ vec3 q=p-vec3(0,2.05,0); q.x+=(.34*smoothstep(-.6,1.7,q.y)+.10*smoothstep(-1.0,-1.7,q.y))*smoothstep(4.4,5.6,p.x)-.06; return sdBox(q,vec3(L,1.62,W),.30); }
float arch(vec3 p,float x){ return length(vec2(p.x-x,p.y-.56))-.70; }
float wheel(vec3 p,float x){ vec3 q=vec3(p.x-x,p.y-.56,abs(p.z)-1.02); float d=extr(length(q.xy)-.555,q.z,.17,.05); d=max(d,-max(length(q.xy)-.36,.10-q.z)); return d; }
float rim(vec3 p,float x){ vec3 q=vec3(p.x-x,p.y-.56,abs(p.z)-1.05); float r=length(q.xy),a=atan(q.y,q.x); float d=extr(r-.36,q.z,.07,.02); float hole=length(vec2(r-.255,(mod(a+.314,.628)-.314)*.255))-.045; d=max(d,-hole); d=min(d,extr(r-.13,q.z-.05,.08,.02)); return d; }
vec2 map(vec3 p){ float s=shell(p); s=max(s,-max(min(arch(p,3.35),min(arch(p,-2.45),1e3)),.72-abs(p.z)));
 // 옆면의 가는 홈(짐칸 문)과 앞문
 float gx=1e3; for(int i=0;i<4;i++)gx=min(gx,abs(p.x-(-1.35+float(i)*1.22))-.010); float groove=max(max(gx,abs(p.y-1.02)-.46),-(p.z-W+.018)); s=max(s,-groove);
 groove=max(max(abs(p.y-1.50)-.010,abs(p.x-.48)-1.85),-(p.z-W+.018)); s=max(s,-groove);
 groove=max(max(abs(abs(p.x-4.72)-.40)-.012,abs(p.y-1.82)-1.26),-(p.z-W+.02)); s=max(s,-groove);
 vec2 d=vec2(s,1.);
 d=U(d,vec2(sdBox(p-vec3(-1.2,3.74,0),vec3(1.5,.13,.82),.08),6.));
 d=U(d,vec2(min(wheel(p,3.35),wheel(p,-2.45)),3.)); d=U(d,vec2(min(rim(p,3.35),rim(p,-2.45)),4.));
 d=U(d,vec2(sdBox(p-vec3(0,.62,0),vec3(5.1,.30,.95),.05),3.));
 // 앞쪽 위에서 앞으로 늘어진 거울
 float m=sdCaps(p,vec3(5.35,3.35,1.12),vec3(5.98,3.42,1.36),.045); m=min(m,sdCaps(p,vec3(5.98,3.42,1.36),vec3(6.02,3.05,1.38),.045)); m=min(m,sdBox(p-vec3(6.02,2.78,1.38),vec3(.09,.30,.15),.06)); d=U(d,vec2(m,3.));
 return d; }
${light({ dir: [0.35, 1.05, 0.95], k: 1.0, size: 0.1, fill: 1.0, mid: [0, 2], fall: 0 })}
float band(float v,float a,float b){ return step(a,v)*step(v,b); }
M mat(float id,vec3 p,vec3 n){ vec3 c=CREAM; float ro=.3,gl=.35,pw=70.;
 if(id<1.5){ float side=step(.6,abs(n.z)),front=step(.45,n.x);
  // 옆 창: 앞에서 뒤까지 이어진 검은 유리, 기둥은 가늘게. 앞 유리는 크고 높다
  float glass=band(p.y,1.92,3.18)*band(p.x,-5.15,6.)*side; float pil=0.; for(int i=0;i<6;i++)pil=max(pil,band(p.x,-3.62+float(i)*1.42,-3.57+float(i)*1.42)); float door=band(p.x,4.36,5.08)*band(p.y,.98,3.02)*side;
  float shield=band(p.y,1.50,3.34)*step(5.10,p.x)*max(front,step(.12,n.x));
  float g=max(max(glass,door),shield);
  float st=band(p.y,.74+.0*p.x,1.42-.16*smoothstep(-1.,4.,p.x))*(1.-g); float sw=band(p.y-1.62-.36*smoothstep(-5.2,-2.6,-abs(p.x+5.2)-.0),-.10,.20)*0.;
  if(g>.5){ c=vec3(.012,.0135,.014); if(pil>.5&&glass>.5&&door<.5)c=vec3(.030,.032,.032); ro=.06; gl=.5; pw=160.; if(side>.5){ float k=fract((p.x+p.y*.75)*.236+.1); c+=.034*band(k,.30,.52)+.020*band(k,.56,.61); } else c+=.03*smoothstep(2.0,3.3,p.y); }
  else if(st>.5)c=vec3(.93,.265,.015);
  if(front>.5&&band(p.y,.86,1.12)*band(abs(p.z),.62,1.08)>.5){ M m=mk(vec3(.8),.2); m.emit=vec3(1.25,1.12,.86); return m; }
  if(n.x<-.5&&band(p.y,1.0,1.6)*step(.85,abs(p.z))>.5)c=vec3(.5,.02,.01);
  if(p.y<.52)c=vec3(.03);
 } else if(id<3.5){ c=vec3(.016,.0165,.0165); ro=.6; gl=.06; pw=18.; } else if(id<4.5){ c=vec3(.46,.455,.44); ro=.35; gl=.3; pw=40.; } else { c=CREAM*.9; }
 M m=mk(c,ro); m.coat=1.; m.emit=keyL(p,n,c,gl,pw); return m; }`,
};

/**
 * 위에서 내려다본 버스의 몸통(지붕을 벗긴 모습, 바탕이 투명하다). 좌석은 편집기의 표로 얹으므로 바닥은 한 가지 색(화면에서 #171918)으로 비워 둔다.
 * L 길이, B 너비(장면 단위), tall 이면 앞이 위를 본다. 문 쪽이 +v, 운전석 쪽이 -v 다. 둘레로 pad 만큼 비워 거울이 나온다
 */
const shell = (w, L, B, tall, pad = 0.26) => {
  const X = (tall ? B : L) + pad * 2, Y = (tall ? L : B) + pad * 2, D = 26, f = (v) => v.toFixed(4), h = L / 2, b = B / 2;
  return {
    w, h: Math.round((w * Y) / X), cut: true, cam: [0, 0, D], at: [0, 0, 0], fov: (2 * Math.atan(Y / 2 / D) * 180) / Math.PI, film: 0.3, exposure: 1, bounces: 5, spp: 360, far: 60, quality: 0.95, post: CLEAN(0.0006),
    glsl: `${LIB}
vec3 toBus(vec3 p){ return ${tall ? 'vec3(-p.y,p.x,p.z)' : 'p'}; }
float plan(vec2 q,float k){ float r=q.x<0.?.62:.36; return rbox(q,vec2(${f(h)},${f(b)})-k,max(r-k,.05)); }
vec2 map(vec3 p){ vec3 q=toBus(p); float o=plan(q.xy,.0),i=plan(q.xy,.15);
 float door=max(abs(q.x+${f(h - 0.86)})-.36,-(q.y-${f(b - 0.3)}));
 vec2 a=vec2(max(o,-i)+.05,abs(q.z-.14)-.30+.05); float wall=min(max(a.x,a.y),0.)+length(max(a,0.))-.05; wall=max(wall,-door);
 vec2 d=vec2(wall,1.); d=U(d,vec2(max(o,abs(q.z+.1)-.1),2.));
 d=U(d,vec2(sdBox(q-vec3(-${f(h - 0.86)},${f(b - 0.10)},.02),vec3(.34,.10,.06),.02),3.));
 // 앞 유리와 계기판
 float glass=max(max(o+.045,-(i-.045)),abs(q.z-.16)-.31); glass=max(glass,max(q.x+${f(h - 0.42)},abs(q.y)-${f(b - 0.34)})); d=U(d,vec2(glass-.012,4.));
 d=U(d,vec2(sdBox(q-vec3(-${f(h - 0.34)},-${f(b * 0.44)},.10),vec3(.13,${f(b * 0.4)},.13),.06),5.));
 // 핸들과 운전석
 vec3 t=q-vec3(-${f(h - 0.70)},-${f(b * 0.52)},.30); t.xz*=rot(.42); d=U(d,vec2(sdTorus(t.xzy,.225,.033),6.)); d=U(d,vec2(sdCaps(t,vec3(-.2,0,0),vec3(.0,0,0),.026),6.)); d=U(d,vec2(sdCaps(t,vec3(0,-.2,0),vec3(0,.2,0),.026),6.)); d=U(d,vec2(length(t)-.065,6.));
 t=q-vec3(-${f(h - 1.14)},-${f(b * 0.52)},.06); d=U(d,vec2(sdBox(t-vec3(-.02,0,.02),vec3(.17,.23,.09),.07),5.)); d=U(d,vec2(sdBox(t-vec3(.16,0,.14),vec3(.065,.22,.20),.06),5.));
 // 거울
 t=vec3(q.x+${f(h - 0.30)},abs(q.y)-${f(b)},q.z-.2); d=U(d,vec2(sdCaps(t,vec3(.12,-.10,0),vec3(-.18,.12,.05),.030),1.)); d=U(d,vec2(sdBox(t-vec3(-.22,.13,.04),vec3(.055,.105,.10),.04),1.));
 // 뒷유리
 float rear=max(max(o+.05,-(i-.045)),abs(q.z-.16)-.31); rear=max(rear,max(${f(h - 0.3)}-q.x,abs(q.y)-${f(b - 0.45)})); d=U(d,vec2(rear-.008,4.));
 return d; }
${light({ dir: [-0.62, 0.85, 1.15], k: 1.0, size: 0.12, fill: 0.85, mid: [0, 0], fall: 0 })}
M mat(float id,vec3 p,vec3 n){ vec3 q2=toBus(p); vec3 c=id<1.5&&abs(q2.y)<${f(b)}?ORANGE:vec3(.022,.024,.0232); float gl=.16,pw=30.,ro=.35;
 if(id>1.5&&id<2.5&&n.z>.5){ M m=mk(vec3(0),1.); m.ior=1.; m.emit=srgb(26.,29.,28.); return m; }
 if(id>2.5&&id<3.5){ c=CREAM; gl=.05; } else if(id>3.5&&id<4.5){ c=vec3(.16,.175,.17); gl=.5; pw=60.; ro=.08; } else if(id>4.5&&id<5.5){ c=vec3(.050,.054,.052); gl=.06; pw=14.; ro=.7; } else if(id>5.5)c=CREAM,gl=.1;
 M m=mk(c,ro); m.coat=id<1.5||(id>3.5&&id<4.5)?1.:0.; m.emit=keyL(p,n,c,gl,pw); return m; }`,
  };
};

const S = 10 / 7, WORD = [S * 2, S * 2, S * 3];
// 16:9 에서 네 줄이 꼭 맞게 한 줄을 1.40625 로 한다(칸은 거의 정사각형). 이름이 T 로 시작하는 것은 세로로 긴 장의 줄(한 칸 2.5)
const R = 1.40625, row = (t) => [R, Array(7).fill(S), [t, t]], word = (t) => [R / 2, WORD, [t, t]], label = (t) => [R / 2, WORD, [t, t, true]];
const T = 2.5, trow = (t) => [T, Array(4).fill(T), [t, t]], tword = (t, spans = [10]) => [T / 2, spans, [t, t]];
const times = (n, line) => Array.from({ length: n }, () => line);

export default {
  // 표지: 둘째 줄이 왼쪽부터 주황으로 바뀌는 중이다. 16:9 는 위의 네 줄, A4 가로는 다섯 줄을 쓴다
  'board-cover': board({ H: 7.075, rows: [row(0), row(1), row(0), word(0), word(0), row(0), row(0)], colors: { '1:3': [1, 0], '1:4': [1, 0], '1:5': [1, 0], '1:6': [0, 0] }, flips: [[1, 3, 146, 0, 1], [1, 4, 104, 0, 1], [1, 5, 44, 0, 1]] }),
  // 표지(세로로 긴 장): 셋째 줄이 주황이다. 짧은 장은 위의 빈 줄을 뺀다
  'board-tall': board({ w: 900, H: 17.78, rows: [trow(0), trow(0), trow(1), trow(0), trow(0), tword(0), tword(0), trow(0), trow(0)], colors: { '2:3': [1, 0] }, flips: [[2, 3, 122, 0, 1]], lit: { mid: [5, -8], fall: 0.03 } }),
  // 하루 차례: 낱말이 통째로 들어가는 넓은 칸
  'board-rows': board({ H: 5.63, rows: times(9, word(0)), lit: { mid: [5, -2.5] } }),
  'board-lines': board({ w: 900, H: 12.8, rows: times(11, tword(0, [2.5, 3.75, 3.75])), lit: { mid: [5, -6], fall: 0.03 } }),
  // 큰 한마디: 판 전체가 주황이 되었다
  'board-orange': board({ H: 7.075, rows: [[2.8125, times(4, 2.5), [1, 1]], [2.8125, times(4, 2.5), [1, 1]], [1.46, [5, 5], [1, 1]]], colors: { '1:3': [0, 1] }, flips: [[1, 3, 62, 1, 0]] }),
  // 크림색 판: 챙길 것과 활동
  'board-cream': board({ H: 7.075, rows: [row(2), row(2), row(2), label(2), label(2), row(2), row(2)], bezel: '.40,.365,.30', lit: { fall: 0.02 } }),
  'board-boots': boots,
  'board-dusk': dusk,
  'board-bus': bus,
  'board-shell': shell(1500, 9.32, 3.34, false),
  'board-upright': shell(720, 9.24, 4.2, true),
};
