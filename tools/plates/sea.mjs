// 얕은 바다(sea)의 그림. 물속의 빛을 그리려고 flat 방식 안에 물속 전용 경로 추적을 적었다.
// 물은 붉은빛부터 삼키고(ABS), 물결이 꺾어 모은 햇빛이 바닥과 물속에 무늬를 만들며(caus), 위를 보면 수면 너머로 하늘이 둥글게 모여 보인다.
// 해파리와 봉지처럼 얇은 막(재질 번호 50 이상)은 비스듬히 볼수록 짙어지고 나머지는 비친다. 투명 바탕(cut)에서는 비친 만큼 그대로 투명해진다.
const WATER = `
#define U(a,b) ((a).x<(b).x?(a):(b))
vec2 map(vec3 p); M mat(float id,vec3 p,vec3 n); vec3 WAT(vec3 rd,float y); vec3 AIR(vec3 rd);
// 수면의 기울기와 굽은 정도(사인 물결의 합)
void wave(vec2 x,int n,out vec2 g,out vec3 hs){ g=vec2(0); hs=vec3(0); x+=.35*vec2(sin(x.y*.31+1.),sin(x.x*.27+2.)); float k=WK,a=.6;
 for(int i=min(F,0);i<n;i++){ vec2 d=vec2(cos(a),sin(a)); float ph=dot(d,x)*k+float(i)*4.1+1.3,m=WA/k; g+=d*m*cos(ph); hs-=m*k*sin(ph)*vec3(d.x*d.x,d.x*d.y,d.y*d.y); k*=1.27; a+=2.399; } }
// 물결이 모은 빛의 세기. q 는 빛줄기를 따라 올라간 수면의 자리, d 는 빛이 모이는 정도(클수록 무늬가 또렷하다가 여러 겹으로 갈라진다)
float caus(vec2 q,float d,int n){ float f=d; vec2 x=q+(vec2(rnd(),rnd())-.5)*f*1.2,g; vec3 h; float det=1.;
 for(int i=min(F,0);i<5;i++){ wave(x,n,g,h); float a=1.-f*h.x,b=-f*h.y,c=1.-f*h.z; det=a*c-b*b; vec2 e=x-f*g-q; float s=abs(det)<.15?(det<0.?-.15:.15):det; vec2 st=vec2(c*e.x-b*e.y,a*e.y-b*e.x)/s; float l=length(st); x-=st*min(1.,.8/max(l,.001)); }
 wave(x,n,g,h); float miss=length(x-f*g-q); return miss>.08?0.:min(1./(abs(det)+.05),9.); }
float fb3(vec2 p){ float s=.5*vn(p); p=rot(.6)*p*2.03; s+=.25*vn(p); p=rot(.6)*p*2.03; return s+.125*vn(p)+.06; }
float deep=0.;
float go(vec3 ro,vec3 rd,float tm,out float id){ float t=.004,h=9.; for(int i=min(F,0);i<STEPS;i++){ vec2 d=map(ro+rd*t); h=d.y<50.?d.x:abs(d.x); id=d.y; if(h<.0005*(1.+t*.5)){ deep=min(h,0.); return t; } t+=h*STP; if(t>tm)break; } deep=0.; if(t<=tm&&h<.03)return t; id=-1.; return -1.; }
vec3 nrm(vec3 p){ vec3 n=vec3(0); for(int i=min(F,0);i<4;i++){ vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.); n+=e*map(p+e*.0008).x; } return normalize(n); }
vec3 ball(){ float a=rnd()*6.2831853,z=rnd()*2.-1.; return vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z); }
// 햇빛이 p 에 닿는 양(그늘, 물이 삼킨 빛, 물결 무늬)
vec3 sun(vec3 p,int n,float top){ vec3 l=normalize(LIT+ball()*.02); vec3 o=p; float vis=1.; for(int k=min(F,0);k<4;k++){ float id,t=go(o,l,SHD,id); if(t<0.)break; if(id<50.)return vec3(0); vis*=.8; o+=l*(t+.03); }
 float d=max(SURF-p.y,0.)/LIT.y; return SUNC*vis*exp(-ABS*d)*mix(1.,CK>0.?min(caus(p.xz+LIT.xz*d,min(d*1.5,FOC),n),top):1.,CK); }
// 물속으로 내려오는 빛줄기의 굵고 가는 결
float beam(vec3 p){ vec2 q=p.xz+LIT.xz*(SURF-p.y)/LIT.y; float v=vn(q*BEAM)*.6+vn(q*BEAM*2.7+7.)*.4; return smoothstep(.38,.80,v)*3.2+.12; }
// 한 걸음마다 햇빛을 재는 곳은 두 군데(물속의 한 점, 닿은 자리). 셰이더가 커지지 않게 부르는 자리를 하나로 모았다.
vec4 tr(vec3 ro,vec3 rd){ vec3 col=vec3(0),th=vec3(1); bool prime=true; float al=1.;
 for(int b=min(F,0);b<BNC;b++){ float id,t=go(ro,rd,FARW,id),ts=rd.y>1e-4?(SURF-ro.y)/rd.y:1e9; bool up=ts>0.&&ts<(t<0.?FARW:t)&&ts<900.; float T=up?ts:t<0.?FARW:t;
  vec3 at[2],wt[2]; at[0]=at[1]=vec3(0); wt[0]=wt[1]=vec3(0); vec3 nro=ro,nrd=rd,nth=th; bool stop=false;
  if(!cut){ vec3 w=exp(-ABS*T); col+=th*WAT(rd,ro.y)*(1.-w); if(b==0){ float e=1.-exp(-.12*T),q=-log(1.-rnd()*e)/.12; at[0]=ro+rd*q; wt[0]=th*SCAT*(.35+1.3*pow(max(dot(rd,LIT),0.),6.))*exp(-ABS*q+.12*q)*e/.12*beam(at[0]); } th*=w; nth=th; }
  if(up){ if(cut){ al=prime?0.:1.; if(!prime)col+=th*AIR(rd); break; } vec2 g; vec3 h; wave((ro+rd*ts).xz,WN,g,h); vec3 n=normalize(vec3(g.x*WS,-1.,g.y*WS)); if(dot(n,rd)>0.)n=normalize(vec3(n.x*.2,-1.,n.z*.2)); vec3 q=refract(rd,n,1.33); float c=dot(-rd,n);
   nro=ro+rd*ts; nro.y=SURF-.003; nrd=reflect(rd,n); nrd.y=-abs(nrd.y); if(dot(q,q)>.01){ float fr=.02+.98*pow(1.-sqrt(max(0.,1.-1.769*(1.-c*c))),5.); if(rnd()>fr){ col+=th*AIR(q); stop=true; } } prime=false; }
  else if(t<0.){ if(cut){ al=prime?0.:1.; if(!prime)col+=th*AIR(rd); break; } if(SURF>1e3)col+=th*AIR(rd); stop=true; }
  else { vec3 p=ro+rd*t,n=nrm(p); if(!(dot(n,n)>.5))n=vec3(0,1,0); p-=n*deep; if(dot(n,rd)>0.)n=-n; M m=mat(id,p,n); float c=min(dot(-rd,n),1.);
   if(id>=50.){ float a=1.-exp(-m.sss/max(abs(c),.06)); if(rnd()>a){ nro=p+rd*.022; } else { prime=false; if(rnd()<m.coat*(.05+.5*pow(1.-abs(c),4.))){ nrd=reflect(rd,n); nro=p+n*.02; } else { col+=th*m.emit; at[1]=p+n*.02; wt[1]=th*m.c*.45; nth=th*m.c; nrd=normalize((rnd()<.5?n:-n)+ball()); nro=p+nrd*.03; } } }
   else { prime=false; col+=th*m.emit; if(m.coat>.5&&rnd()<.03+.9*pow(1.-c,5.)*(1.-m.rough)){ nrd=normalize(reflect(rd,n)+ball()*m.rough*.6); nro=p+n*.004; if(dot(nrd,n)<0.)stop=true; }
    else { float w=m.sss,k=max(0.,(dot(n,LIT)+w)/(1.+w)); at[1]=p+n*(.006+w*.04); wt[1]=th*m.c*k; nth=th*m.c; nrd=normalize(n+ball()*.999); nro=p+n*.004; } } }
  for(int k=min(F,0);k<2;k++)if(max(wt[k].r,max(wt[k].g,wt[k].b))>1e-4)col+=wt[k]*sun(at[k],k==0?5:CN,k==0?2.5:9.);
  if(stop)break; ro=nro; rd=nrd; th=nth; if(b>3){ float q=clamp(max(th.r,max(th.g,th.b)),.05,1.); if(rnd()>q)break; th/=q; }
 } return vec4(col*al,al); }
`;
const PAINT = `vec4 paint(vec2 p,vec2 uv){ vec3 f=normalize(camT-camP),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f),d=normalize(f+(p.x*r+p.y*u)*tan(fov*.5)); vec3 fp=camP+d*focusD/dot(d,f); float a=rnd()*6.2831853,q=sqrt(rnd())*apert; vec3 o=camP+(r*cos(a)+u*sin(a))*q; vec4 c=tr(o,normalize(fp-o)); if(any(isnan(c))||any(isinf(c)))return vec4(0,0,0,1); return vec4(min(c.rgb,vec3(9)),c.a); }
`;
// 장면마다 바꾸는 값: 수면 높이, 물이 삼키는 색, 햇빛의 색과 방향, 흩어짐, 물결의 촘촘함과 세기
const water = (o, glsl) => { const v = { SURF: '6.', ABS: 'vec3(.16,.05,.04)', SUNC: 'vec3(5.2,5.,4.5)', LIT: 'normalize(vec3(.3,1.,-.2))', SCAT: 'vec3(.004,.010,.012)', WK: '.9', WA: '.16', WN: '9', WS: '1.', CK: '.8', FOC: '3.8', FARW: '40.', STP: '.8', STEPS: '220', BEAM: '1.3', CN: '9', BNC: '5', SHD: '5.', ...o };
  return `${Object.entries(v).map(([k, x]) => `#define ${k} ${x}\n`).join('')}${WATER}${glsl}${/vec4 paint\(/.test(glsl) ? '' : PAINT}`; };

// 다 그린 뒤 잔 알갱이만 고르게 편다(모양의 가장자리는 남긴다)
const calm = (k = 90, r = 3) => `vec4 post(vec4 c,vec2 px){ vec3 m=vec3(0); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)m+=img(px+vec2(x,y)).rgb/9.; vec3 s=vec3(0); float w=0.; for(int y=-${r};y<=${r};y++)for(int x=-${r};x<=${r};x++){ vec3 q=img(px+vec2(x,y)).rgb,d=q-m; float k=exp(-float(x*x+y*y)*${(0.9 / (r * r)).toFixed(3)}-dot(d,d)*${k.toFixed(1)}); s+=q*k; w+=k; } return vec4(s/w,c.a); }`;

const veil = `vec4 post(vec4 c,vec2 px){ vec4 m=vec4(0),s=vec4(0); float w=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec4 q=img(px+vec2(x,y)); m+=vec4(q.rgb*q.a,q.a)/9.; }
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec4 q=img(px+vec2(x,y)); q.rgb*=q.a; vec4 d=q-m; float k=exp(-float(x*x+y*y)*.35-dot(d,d)*70.); s+=q*k; w+=k; } s/=w; vec2 u=px/R; float a=s.a*smoothstep(.0,.16,u.y)*smoothstep(.0,.05,u.x)*smoothstep(1.,.95,u.x); return vec4(s.rgb/max(s.a,.001),floor(a*40.+.5)/40.); }`;

// 해파리: 갓(막 두 겹), 가장자리의 가는 촉수, 가운데의 주름진 입다리
const JELLY = `
#ifndef JLEN
#define JLEN 1.
#endif
#define TAU 6.2831853
vec2 jelly(vec3 p){ // 갓의 반지름 1, 아래로 늘어진다
 float a=atan(p.z,p.x),r=length(p.xz); vec2 d=vec2(9.,0.);
 float rib=cos(a*16.),low=smoothstep(.55,-.25,p.y); vec3 q=vec3(p.x,p.y*1.22,p.z); float R1=1.+.018*rib*low-.10*smoothstep(-.05,-.42,p.y);
 float e=(length(q)-R1)*.82,cutY=-.30-.045*abs(cos(a*8.)); d=U(d,vec2(max(abs(e)-.002,cutY-p.y),50.));
 vec3 q2=vec3(p.x,(p.y+.06)*1.5,p.z); float e2=(length(q2)-.80+.02*cos(a*4.))*.7; d=U(d,vec2(max(abs(e2)-.002,-.20-p.y),51.));
 // 가운데의 네 잎
 vec3 g=p-vec3(0,.18,0); float sa=mod(a+TAU/8.,TAU/4.)-TAU/8.; vec2 gg=vec2(cos(sa),sin(sa))*r-vec2(.29,0.); float wr=.018*sin(atan(gg.y,gg.x)*9.); float ho=max(length(vec2(length(gg*vec2(1.12,.95))-.15-wr,g.y-.10*(1.-r)))-.034,.09-length(gg-vec2(-.16,0.))); d=U(d,vec2(ho*.75,53.));
 if(p.y<-.02){ float y=-p.y; vec2 sway=vec2(.20*sin(y*.95+.4)*y*.42,.14*sin(y*.8+2.)*y*.4); vec2 c=p.xz-sway;
  float ca=atan(c.y,c.x),cr=length(c); float N=30.; for(int k=min(F,0)-1;k<=1;k++){ float id=floor(ca/TAU*N+.5)+float(k),aa=id/N*TAU; float hh=h21(vec2(mod(id,N),3.)); float len=(1.7+3.0*hh)*JLEN; vec2 o=vec2(cos(aa),sin(aa))*(.90-.16*smoothstep(0.,2.5,y)*hh)+min(y,2.)*.075*vec2(sin(y*(1.6+hh)+hh*20.),cos(y*(1.3+hh)+hh*31.)); float th=mix(.0125,.0035,clamp(y/len,0.,1.)); float t=max(length(c-o)-th,max(y-len,.24-y)); d=U(d,vec2(t*.72,54.)); }
  for(int k=min(F,0);k<4;k++){ float aa=float(k)*TAU/4.+.5; vec2 dr=vec2(cos(aa),sin(aa)),o=dr*(.10+.10*sin(y*1.3+float(k)*2.)*min(y,1.5)*.6); vec2 l=c-o; l=rot(y*.55+float(k))*l; float len=(2.5+.55*float(k==1)+.3*float(k==3))*mix(1.,JLEN,.55),w=.27*smoothstep(0.,.5,y)*(1.-smoothstep(len*.35,len,y))+.02; float u=clamp(l.x/w,-1.3,1.3); float f=.10*u*u*sin(y*13.+float(k)*2.+sign(l.x)*1.2)+.05*sin(y*5.+float(k)); float s=max(abs(l.y-f)-.002,max(abs(l.x)-w,max(y-len,.02-y))); d=U(d,vec2(s*.42,52.)); }
 } return d; }
M jellyM(float id,vec3 p,vec3 n){ float a=atan(p.z,p.x),r=length(p.xz); M m=mk(vec3(.9),.2); m.coat=1.;
 if(id<50.5){ float line=pow(abs(cos(a*8.)),14.)*smoothstep(.15,.5,r),edge=smoothstep(-.12,-.34,p.y); m.c=mix(srgb(255.,214.,200.),srgb(255.,120.,92.),clamp(line*.8+edge,0.,1.)); m.sss=.16+.30*line+.5*edge; }
 else if(id<51.5){ m.c=mix(srgb(255.,168.,140.),srgb(255.,96.,72.),smoothstep(.2,.8,r)); m.sss=.10+.14*pow(abs(cos(a*16.)),6.); m.coat=0.; }
 else if(id<52.5){ m.c=srgb(255.,186.,164.); m.sss=.26; m.coat=0.; }
 else if(id<53.5){ m.c=srgb(255.,92.,66.); m.sss=1.6; }
 else { m.c=srgb(255.,150.,122.); m.sss=.9; m.coat=0.; } return m; }
`;

// 물고기: x 쪽이 머리. 길이 1 안팎
const FISH = `
float fish(vec3 p,float bend){ p.z+=bend*p.x*p.x; float x=p.x; vec3 q=p*vec3(1.,2.35,4.6); float b=(length(q)-.5)/3.; 
 vec2 t=vec2(-x-.40,abs(p.y)); float tail=max(max(t.y-t.x*.85-.015,-t.x),t.x-.27+.0-.42*t.y*0.); tail=max(tail,-(t.y*1.0+.13-t.x*.95+.0)*1.); float tl=max(tail*.75,abs(p.z)-.012); 
 float fin=max(max(abs(p.y-.17-.02*x)-.075+.12*abs(x-.02),abs(x-.0)-.24),abs(p.z)-.01); return min(b,min(tl,fin)); }
`;
// 표지: 물속에서 올려다본 빛
const cover = { w: 1600, h: 1000, flat: true, cam: [0, 0, 0], at: [-1.6, 4.1, -6.2], fov: 70, exposure: 1.05, film: .85, spp: 700, quality: .93, grain: .012, post: calm(160, 2), glsl: water({ SURF: '5.', LIT: 'normalize(vec3(.34,1.,-.80))', ABS: 'vec3(.20,.085,.055)', SUNC: 'vec3(4.6,5.,4.6)', SCAT: 'vec3(.0006,.0036,.0052)', WA: '.105', WN: '18', WS: '1.2', BEAM: '1.1' }, `${FISH}
// 수면 가까이를 지나가는 물고기 떼
vec2 map(vec3 p){ vec3 q=p-vec3(-1.9,3.95,-5.5); float bd=length(q*vec3(.45,1.,.8))-1.35; if(bd>.5)return vec2(bd*.8,1.); float d=9.; q.xy*=rot(-.16);
 for(int i=min(F,0);i<15;i++){ float k=float(i); vec3 o=vec3((h21(vec2(k,1.))-.5)*5.2,(h21(vec2(k,2.))-.5)*1.5,(h21(vec2(k,3.))-.5)*2.2); vec3 v=q-o; v.xz*=rot((h21(vec2(k,4.))-.5)*.5); v.xy*=rot((h21(vec2(k,5.))-.5)*.35); float s=.42+.16*h21(vec2(k,6.)); d=min(d,fish(v/s,(h21(vec2(k,7.))-.5)*.5)*s); } return vec2(d,1.); }
M mat(float id,vec3 p,vec3 n){ return mk(srgb(28.,70.,96.),.5); }
vec3 WAT(vec3 rd,float y){ return mix(srgb(2.,14.,50.),srgb(4.,88.,122.),smoothstep(.0,1.05,rd.y+.22*rd.x)); }
vec3 AIR(vec3 rd){ vec3 s=normalize(vec3(.45,.72,-1.06)); float c=max(dot(rd,s),0.); return mix(vec3(.55,.86,.95),vec3(.10,.42,.66),smoothstep(0.,.8,rd.y))*1.1+vec3(.75,.95,1.)*1.3*pow(c,5.)+vec3(1.,.97,.86)*(40.*pow(c,1800.)+4.*pow(c,60.)); }
`) };
const jelly = { w: 860, h: 1204, flat: true, cut: true, cam: [0, -1.2, 9], at: [0, -1.25, 0], fov: 31.5, exposure: 1.1, film: .5, spp: 900, quality: .72, post: veil, glsl: water({ ABS: 'vec3(0.)', SURF: '30.', CK: '0.', LIT: 'normalize(vec3(.45,1.,-.35))', SUNC: 'vec3(2.6)', STP: '.8', STEPS: '240', BNC: '12' }, `${JELLY}
vec3 J(vec3 p){ p.xy*=rot(-.32); p.yz*=rot(.22); return p-vec3(-.12,.42,0); }
vec2 map(vec3 p){ return jelly(J(p)); }
M mat(float id,vec3 p,vec3 n){ return jellyM(id,J(p),n); }
vec3 WAT(vec3 rd,float y){ return vec3(0); }
vec3 AIR(vec3 rd){ return mix(srgb(30.,90.,150.),srgb(190.,240.,250.),smoothstep(-.6,.9,rd.y))*1.1; }
`) };

// 산호와 말미잘. 색을 고를 때 쓰는 값(가지의 끝 쪽인지, 골인지)은 거리를 잴 때 함께 적어 둔다.
const REEF = `
float tipS=0.,tipL=0.,tipB=0.,tipA=0.,tipK=0.;
// 가지산호: 밑동에서 네 줄기가 벌어지고 갈라질수록 가늘어진다
float stem(vec3 p,float aa,float kk,float sd){ vec2 e=vec2(cos(aa),sin(aa)); p=vec3(dot(p.xz,e),p.y,dot(p.xz,vec2(-e.y,e.x))); p.x-=.07; p.xy*=rot(.42+.30*kk); p.xz*=rot(kk*3.);
 float d=9.,L=.50+.12*kk,r=.125,s=1.; for(int i=min(F,0);i<5;i++){ float h=clamp(p.y/L,0.,1.); float c=(length(p-vec3(0,L*h,0))-mix(r,r*.80,h))*s; if(c<d)tipK=(float(i)+h)/5.; d=smin(d,c,.06*s); p.y-=L*.86; p.xz*=rot(1.25+sd*.7+float(i)*.7+kk); p.x=abs(p.x)-.03; p.xy*=rot(.46+.12*sin(sd*5.+float(i)*2.)); p*=1.24; s/=1.24; L*=1.02; } return d; }
float stag(vec3 p,float sd){ float d=9.; for(int j=min(F,0);j<4;j++){ float ca=float(j),e=stem(p,ca*1.5708+sd,h21(vec2(ca,sd)),sd+ca*.37); if(e<d)tipS=tipK; d=smin(d,e,.05); } return d*.85; }
float brain(vec3 p,float R1){ p.y*=1.15; float d=length(p)-R1; if(d>.15)return d-.03; vec3 q=normalize(p)*R1*52.+R1*9.; float v=abs(sin(q.x+2.2*sin(q.y*.42+q.z*.31)+1.9*sin(q.z*.53-q.x*.24)+1.3*sin(q.y*.8+1.))); tipB=smoothstep(.1,.75,v); return (d-.013*tipB)*.6; }
// 말미잘: 가운데에서 위로 솟아 밖으로 휘어 떨어지는 촉수
float anem(vec3 p){ float bd=length(p-vec3(0,.35,0))-1.25; if(bd>.25)return bd; float d=(length(p*vec3(1.,1.4,1.))-.60)/1.3,a=atan(p.z,p.x); tipA=0.;
 for(int k=min(F,0);k<6;k++){ float fk=float(k),N=8.+6.*fk,r0=.06+.098*fk,off=fk*.37,c0=floor((a/6.2831853)*N+.5+off); for(int j=min(F,0)-1;j<=1;j++){ float c=c0+float(j),aa=(c-off)/N*6.2831853,h=h21(vec2(mod(c,N)+3.,fk+7.)),h2=fract(h*17.3); vec2 e=vec2(cos(aa),sin(aa)); vec2 xz=p.xz-e*r0; float tw=(h2-.5)*.8; e=rot(tw)*e; vec3 q=vec3(dot(xz,e),p.y-(.40-.05*fk),dot(xz,vec2(-e.y,e.x)));
   float len=.82+.40*h,Rk=mix(1.4,.40,pow((fk+h2*.9)/5.7,.7)),fm=len/Rk; vec2 v=vec2(Rk-q.x,q.y); float f=atan(v.y,v.x); if(f<-1.2)f+=6.2831853; f=clamp(f,0.,fm); float u=f/fm; vec3 o=vec3(Rk-Rk*cos(f),Rk*sin(f),.11*sin(u*5.+h*20.)*u); float t=length(q-o)-(.046-.012*u+.012*smoothstep(.82,.96,u)); if(t<d)tipA=u; d=smin(d,t,.015); } } return d*.66; }
float tubes(vec3 p){ float d=9.; for(int i=min(F,0);i<5;i++){ float k=float(i); vec3 q=p-vec3(cos(k*2.2)*.24,0.,sin(k*2.2)*.22); q.xy*=rot(.16*cos(k*2.2)); q.zy*=rot(.16*sin(k*2.2)); float h=.50+.62*fract(k*.618+.3),r=length(q.xz),w=.10+.022*sin(q.y*6.+k)+.045*smoothstep(h-.35,h,q.y); float t=length(max(vec2(abs(r-w)-.02,abs(q.y-h*.5)-h*.5),0.))-.018; if(t<d)tipK=q.y/h; d=min(d,t); } return d*.8; }
float rock(vec2 q){ return .55*fb3(q*.9)+.10*fb3(q*4.); }
`;
// 흰동가리: 머리는 x 쪽. 흰 띠 셋, 지느러미 끝은 검다
const CLOWN = `
float clown(vec3 p,float bend){ p.z+=bend*p.x*p.x; float x=p.x; vec3 q=(p-vec3(.02,0,0))*vec3(1.,1.95-.5*step(x,0.)*x,3.6); float b=(length(q)-.5)/2.6;
 vec2 t=p.xy-vec2(-.56,0.); float tail=max(length(t*vec2(1.,.92))-.17,t.x-.12); tail=max(tail,abs(p.z)-.012-.02*smoothstep(-.7,-.45,x));
 float dor=max(length((p.xy-vec2(-.03,.17))*vec2(.62,1.))-.17,abs(p.z)-.010),an=max(length((p.xy-vec2(-.17,-.16))*vec2(1.,.9))-.13,abs(p.z)-.010); vec3 g=p-vec3(.10,-.05,.135*sign(p.z)); g.xz*=rot(-.6*sign(p.z)); float pec=max(length(g.xy*vec2(.8,1.)-vec2(-.07,0.))-.095,abs(g.z)-.008);
 return min(smin(b,min(tail,min(dor,an)),.03),pec)*.8; }
vec3 clownC(vec3 p){ float x=p.x-.03*cos(p.y*7.); vec3 c=srgb(255.,104.,40.),k=srgb(24.,20.,30.); float w=min(min(abs(x-.235)-.045,abs(x+.035)-.055+.02*smoothstep(.0,.2,p.y)),abs(x+.375)-.028); c=mix(c,k,smoothstep(.022,.014,w)); c=mix(c,vec3(.93),smoothstep(.002,-.006,w)); c=mix(c,k,smoothstep(.655,.70,length(p.xy))); float e=length(vec2(p.x-.375,p.y-.055)); c=mix(c,srgb(240.,150.,60.),smoothstep(.052,.046,e)); return mix(c,vec3(.01),smoothstep(.036,.031,e)); }
`;
const coral = { w: 1600, h: 900, flat: true, cam: [0, 1.15, 7.4], at: [-1.05, 1.98, 0], fov: 42, apert: .03, focus: 6.4, exposure: 1.0, film: .85, spp: 130, quality: .84, post: calm(110, 3), glsl: water({ SURF: '7.4', LIT: 'normalize(vec3(-.45,1.,.38))', ABS: 'vec3(.12,.056,.042)', SUNC: 'vec3(3.9,3.5,2.9)', SCAT: 'vec3(.0008,.0056,.0070)', WA: '.115', WN: '8', WK: '2.', FOC: '3.8', BEAM: '.9', CK: '.80', STP: '.8', STEPS: '130', FARW: '26.' }, `${REEF}${CLOWN}
vec3 f1(vec3 p){ p-=vec3(.62,2.02,1.9); p.xz*=rot(.35); p.xy*=rot(.18); p.x=-p.x; return p/.72; }
vec3 f2(vec3 p){ p-=vec3(-.62,1.18,2.05); p.xz*=rot(-.4); p.xy*=rot(-.12); return p/.52; }
float bed(vec2 q){ return rock(q)-.55+.95*smoothstep(1.,4.6,q.x)+.35*smoothstep(-2.6,-6.,q.x)+.7*smoothstep(.6,-3.,q.y)*smoothstep(-1.5,3.,q.x); }
// 가지산호가 놓인 자리: 위치, 크기, 돌린 값
vec4 S(int i){ return i==0?vec4(2.55,.42,.55,1.22):i==1?vec4(4.55,1.0,-.7,1.5):i==2?vec4(-3.55,-.22,.9,.58):i==3?vec4(1.35,.35,-1.5,1.05):vec4(3.75,.72,1.75,.80); }
vec2 map(vec3 p){ vec2 d=vec2((p.y-bed(p.xz))*.6,1.); vec3 q; for(int i=min(F,0);i<5;i++){ vec4 s=S(i); float e=length(p-s.xyz-vec3(0,.75*s.w,0))-1.15*s.w; if(e>.25){ d=U(d,vec2(e,2.+float(i)*.1)); continue; } float k=stag((p-s.xyz)/s.w,float(i)*1.7+1.)*s.w; if(k<d.x){ d=vec2(k,2.+float(i)*.1); tipL=tipS; } }
 vec3 bc=p.x<-1.?vec3(-2.2,-.26,1.3):p.x<2.2?vec3(1.55,.12,1.9):vec3(3.05,.45,2.35); d=U(d,vec2(brain(p-bc,p.x<-1.?.44:p.x<2.2?.46:.36),4.));
 q=p-vec3(-1.15,-.05,-.7); float e=length(q-vec3(0,.6,0))-1.; d=U(d,vec2(e>.2?e:tubes(q),5.));
 d=U(d,vec2(anem((p-vec3(.12,-.06,1.35))/1.16)*1.16,6.));
 q=f1(p); float a=length(q)-.8; d=U(d,vec2((a>.2?a:clown(q,.12))*.72,8.)); q=f2(p); a=length(q)-.8; d=U(d,vec2((a>.2?a:clown(q,-.12))*.52,9.));
 return d; }
M mat(float id,vec3 p,vec3 n){ M m=mk(vec3(.6),.6); if(id<1.5){ float v=fbm(p.xz*3.+p.y); m.c=mix(srgb(96.,80.,92.),srgb(186.,152.,134.),v); return m; }
 if(id<3.5){ float k=floor((id-2.)*10.+.5); vec3 a=k<.5?srgb(255.,96.,74.):k<1.5?srgb(255.,146.,120.):k<2.5?srgb(255.,110.,90.):k<3.5?srgb(196.,84.,120.):srgb(250.,176.,110.); m.c=mix(a,srgb(255.,232.,212.),smoothstep(.78,1.,tipL)); m.sss=.35; return m; }
 if(id<4.5){ m.c=mix(srgb(206.,126.,96.),srgb(250.,190.,152.),tipB); m.sss=.2; return m; }
 if(id<5.5){ m.c=mix(srgb(110.,72.,150.),srgb(176.,130.,214.),tipK); m.sss=.3; return m; }
 if(id<6.5){ m.c=mix(srgb(206.,150.,112.),srgb(250.,222.,186.),smoothstep(.1,.8,tipA)); m.c=mix(m.c,srgb(255.,120.,128.),smoothstep(.70,1.,tipA)); m.sss=.6; m.coat=1.; m.rough=.35; return m; }
 m.c=clownC(id<8.5?f1(p):f2(p)); m.coat=1.; m.rough=.3; return m; }
vec3 WAT(vec3 rd,float y){ return mix(srgb(4.,34.,84.),srgb(10.,132.,160.),smoothstep(-.1,.55,rd.y+.12*rd.x)); }
vec3 AIR(vec3 rd){ return vec3(.6,.9,1.)*1.6; }
`) };

// 모래와 바닥의 생물
const SAND = `
float sand(vec2 q){ float w=1.6*fb3(q*.45),s=sin(q.y*4.6+q.x*.9+w*3.2); return .040*s+.012*sin(q.y*9.2+q.x*1.8+w*6.4+.9)+.03*vn(q*1.6)+.0016*vn(q*70.); }
// 흩어진 조약돌
vec2 grit(vec3 p,float g,float cell,float amt){ vec2 c=floor(p.xz/cell); float d=g+.08; float id=0.; for(int j=min(F,0);j<4;j++){ vec2 k=c+vec2(j&1,j>>1)-step(fract(p.xz/cell),vec2(.5)); float h=h21(k+3.); if(h>amt)continue; vec2 o=(k+.5+.55*(vec2(h21(k+9.),h21(k+17.))-.5))*cell; float r=cell*(.06+.13*h21(k+5.)); vec3 q=vec3(p.x-o.x,g-r*.25,p.z-o.y); q.xz*=rot(h*40.); float e=(length(q*vec3(1.,1.7,1.35))-r)/1.7; if(e<d){ d=e; id=h21(k+31.); } } return vec2(d,id); }
`;
const LIFE = `
float tipT=0.,tipU=0.,tipC=0.;
// 불가사리(팔 길이 1): 팔 다섯, 등에 돌기가 줄지어 있다
float star(vec3 p,float sd){ float r=length(p.xz); if(max(r-1.3,abs(p.y)-.6)>.2)return length(vec2(max(r-1.15,0.),max(abs(p.y)-.3,0.))); float T=1.2566,a=atan(p.z,p.x),k=floor(a/T+.5),h=h21(vec2(mod(k,5.),sd)); a-=k*T+(h-.5)*.62*smoothstep(.25,1.1,r); vec2 q=vec2(cos(a),sin(a))*r; float L=.90+.14*h21(vec2(mod(k,5.),sd+4.)),u=clamp(q.x/L,0.,1.),w=mix(.285,.085,pow(u,.72)); float y=p.y-.10*(h-.3)*u*u*step(.5,h);
 float d=(length(vec3(q.x-u*L,y*1.75,q.y))-w)/1.75; vec2 g=vec2(q.x*15.,q.y/w*2.6); g.x+=.5*mod(floor(g.y+.5),2.); vec2 f=g-floor(g+.5); float b=smoothstep(.40,.08,length(f*vec2(1.,.85)))*smoothstep(.0,.05,y+.02); tipT=b; return (d-.013*b)*.72; }
// 성게: 공 둘레에 가시
float urchin(vec3 p){ float r=length(p); if(r>1.25)return r-1.1; float d=(length(p*vec3(1.,1.2,1.))-.44)/1.2; tipU=0.; float th=acos(clamp(p.y/r,-1.,1.)),K=14.,k0=floor(th/PI*K+.5),ph=atan(p.z,p.x); for(int j=min(F,0)-1;j<=1;j++){ float k=clamp(k0+float(j),0.,K),t=k/K*PI,N=max(1.,floor(2.*K*sin(t)*.95+.5)); float c=floor(ph/6.2831853*N+.5); float h=h21(vec2(mod(c,N)+1.,k+2.)),pj=c/N*6.2831853+(h-.5)*.18; t+=(fract(h*13.)-.5)*.12; vec3 n=vec3(sin(t)*cos(pj),cos(t),sin(t)*sin(pj)); float L=.86+.24*fract(h*7.7),s=clamp(dot(p,n),.35,L); float e=length(p-n*s)-mix(.034,.005,(s-.35)/(L-.35)); if(e<d)tipU=(s-.35)/(L-.35); d=min(d,e); } return d*.8; }
// 가리비: 경첩은 원점, 부채는 y 쪽으로 퍼지고 z 쪽으로 볼록하다
float scal(vec3 p){ float b=length(p-vec3(0,.5,0))-.85; if(b>.2)return b; float an=atan(p.x,p.y+.10),l=length(vec2(p.x,p.y+.10)),rb=2.*sqrt(abs(cos(an*10.5)))-1.; vec3 q=vec3(p.x*.94,p.y-.54,p.z*2.3); float d=(length(q)-.575-.034*rb*smoothstep(.08,.55,l))/2.3; d=smax(d,(abs(p.x)*.70-(p.y+.09)*.72),.03); d=smin(d,sdBox(p-vec3(0,.035,0),vec3(.20,.065,.035),.02),.03); tipC=rb; return d*.85; }
`;
// 가라앉은 바닥: 낮은 눈높이. 위쪽은 글 자리
const floor = { w: 1600, h: 1000, flat: true, cam: [0, 1.75, 6.4], at: [0, 1.30, 0], fov: 42, apert: .035, focus: 5.0, exposure: 1.0, film: .85, spp: 260, quality: .82, post: calm(120, 2), glsl: water({ SURF: '6.', LIT: 'normalize(vec3(.42,1.,-.34))', ABS: 'vec3(.19,.105,.086)', SUNC: 'vec3(8.6,4.6,3.4)', SCAT: 'vec3(.0008,.0090,.0112)', WA: '.115', WN: '9', WK: '2.1', FOC: '3.8', BEAM: '.9', CK: '.90', STP: '.8', STEPS: '130', FARW: '30.' }, `${SAND}${LIFE}
vec3 st(vec3 p){ p-=vec3(1.75,.17,1.45); p.xy*=rot(-.05); p.yz*=rot(-.16); p.xz*=rot(.5); return p/1.02; }
vec3 s2(vec3 p){ p-=vec3(-2.6,.12,.2); p.yz*=rot(-.1); p.xz*=rot(1.3); return p/.62; }
vec3 sc(vec3 p){ p-=vec3(-1.45,.08,2.25); p.xz*=rot(.30); p.yz*=rot(.85); return p/.80; }
vec3 s3(vec3 p){ p-=vec3(3.5,.06,-.9); p.xz*=rot(-.5); p.yz*=rot(.9); return p/.6; }
vec2 map(vec3 p){ float g=p.y-sand(p.xz)-.06*exp(-3.*dot(p.xz-vec2(1.75,1.45),p.xz-vec2(1.75,1.45))); vec2 d=vec2(g*.8,1.); if(g<.5){ vec2 e=grit(p,g,.62,.42); d=U(d,vec2(e.x*.8,20.+e.y)); }
 d=U(d,vec2(star(st(p),2.),2.)); d=U(d,vec2(star(s2(p),7.)*.62,3.)); d=U(d,vec2(scal(sc(p))*.78,4.)); d=U(d,vec2(scal(s3(p))*.6,5.)); return d; }
M mat(float id,vec3 p,vec3 n){ M m=mk(vec3(.6),.7); if(id<1.5){ float v=vn(p.xz*60.)*.5+fbm(p.xz*2.)*.5; m.c=mix(srgb(150.,126.,104.),srgb(206.,180.,150.),v); return m; }
 if(id<3.5){ m.c=mix(id<2.5?srgb(248.,86.,58.):srgb(226.,110.,86.),srgb(255.,206.,168.),tipT*.85); m.sss=.3; m.coat=1.; m.rough=.55; return m; }
 if(id<5.5){ vec3 q=id<4.5?sc(p):s3(p); float l=length(vec2(q.x,q.y+.1)); m.c=mix(srgb(255.,232.,212.),srgb(240.,150.,128.),clamp(.55*smoothstep(.2,1.,sin(l*21.))+.55*smoothstep(.3,-.9,tipC),0.,1.)); m.sss=.25; return m; }
 float h=fract(id); m.c=mix(srgb(120.,104.,104.),srgb(236.,220.,204.),h); return m; }
vec3 WAT(vec3 rd,float y){ return mix(srgb(3.,30.,78.),srgb(8.,118.,148.),smoothstep(-.05,.42,rd.y+.22*rd.x)); }
vec3 AIR(vec3 rd){ return vec3(.6,.9,1.)*1.6; }
`) };

// 네 생물: 위에서 내려다본 모래. 한 칸에 하나씩 들어가도록 같은 사이로 놓는다
const four = { w: 1600, h: 500, flat: true, cam: [0, 8.6, 5.2], at: [0, .1, .16], fov: 14.8, apert: .05, exposure: 1.0, film: .85, spp: 260, quality: .82, post: calm(120, 2), glsl: water({ SURF: '11.', LIT: 'normalize(vec3(-.5,1.,-.28))', ABS: 'vec3(.026,.010,.010)', SUNC: 'vec3(3.7,2.75,2.1)', SCAT: 'vec3(0.)', WA: '.115', WN: '9', WK: '2.6', CK: '.52', FOC: '3.8', STP: '.8', STEPS: '130', FARW: '20.' }, `${SAND}${LIFE}${REEF}
vec3 st(vec3 p){ p-=vec3(-3.12,.11,-.30); p.xz*=rot(.32); return p/.70; }
vec3 ur(vec3 p){ return (p-vec3(-1.05,.30,-.26))/.66; }
vec3 an(vec3 p){ return (p-vec3(1.05,-.08,-.36))/.55; }
vec3 sc(vec3 p){ p-=vec3(3.05,.10,.22); p.xz*=rot(-.22); p.yz*=rot(1.40); return p/1.02; }
vec2 map(vec3 p){ float g=p.y-sand(p.xz); vec2 d=vec2(g*.8,1.); if(g<.4){ vec2 e=grit(p,g,.55,.17); d=U(d,vec2(e.x*.8,20.+e.y)); }
 d=U(d,vec2(star(st(p),2.)*.70,2.)); d=U(d,vec2(urchin(ur(p))*.66,3.)); d=U(d,vec2(anem(an(p))*.55,6.)); d=U(d,vec2(scal(sc(p))*1.02,4.)); return d; }
M mat(float id,vec3 p,vec3 n){ M m=mk(vec3(.6),.7); if(id<1.5){ float v=vn(p.xz*60.)*.5+fbm(p.xz*2.)*.5; m.c=mix(srgb(168.,146.,120.),srgb(222.,200.,170.),v); return m; }
 if(id<2.5){ m.c=mix(srgb(248.,86.,58.),srgb(255.,206.,168.),tipT*.85); m.sss=.3; m.coat=1.; m.rough=.55; return m; }
 if(id<3.5){ m.c=mix(srgb(40.,18.,58.),srgb(112.,60.,140.),tipU); m.coat=1.; m.rough=.3; return m; }
 if(id<4.5){ vec3 q=sc(p); float l=length(vec2(q.x,q.y+.1)); m.c=mix(srgb(255.,232.,212.),srgb(240.,140.,116.),clamp(.55*smoothstep(.2,1.,sin(l*21.))+.55*smoothstep(.3,-.9,tipC),0.,1.)); m.sss=.25; return m; }
 if(id<6.5){ m.c=mix(srgb(120.,150.,120.),srgb(226.,236.,196.),smoothstep(.1,.8,tipA)); m.c=mix(m.c,srgb(255.,110.,132.),smoothstep(.70,1.,tipA)); m.sss=.6; m.coat=1.; m.rough=.35; return m; }
 float h=fract(id); m.c=mix(srgb(120.,104.,104.),srgb(236.,220.,204.),h); return m; }
vec3 WAT(vec3 rd,float y){ return srgb(10.,120.,150.); }
vec3 AIR(vec3 rd){ return vec3(.72,.92,1.)*.8; }
`) };

// 해파리와 비닐봉지: 같은 물, 같은 크기, 같은 자세
const BAG = `
float crease=0.;
float bag(vec3 p){ float b=length(p-vec3(0,-.25,0))-1.75; if(b>.3)return b; float y=p.y; vec3 q=p; q.x+=.05*sin(y*2.3); q.z+=.06*sin(y*1.7+1.); float a=atan(q.z*1.5,q.x);
 float top=smoothstep(.98,.55,y),hang=smoothstep(-.35,-1.5,y); vec2 ax=vec2(mix(.80,.50,hang),mix(.56,.12,hang))*mix(.35,1.,pow(top,.45));
 float f1=abs(sin(a*4.+2.2*sin(y*2.1)+1.1*sin(a*2.+y*3.))),f2=abs(sin(a*9.+3.*sin(y*3.7+a)+y*2.)); crease=pow(1.-f1,6.)+.7*pow(1.-f2,8.); float r=length(q.xz/ax); float d=(r-1.-.06*(f1-.5)-.022*(f2-.5))*min(ax.x,ax.y); d=max(d,y-.93+.05*sin(q.x*9.)*.4);
 // 손잡이: 가운데를 둥글게 도려내고 끝을 둥글린다
 float sh=max(abs(d)-.002,-(length(vec2(q.x,max(y+.66,0.)))-.23)); if(y<-1.20)sh=max(sh,length(vec2(abs(q.x)-.37,y+1.20))-.19); sh=max(sh,-1.6-y); return sh*.62; }
`;
const pair = { w: 1600, h: 1100, flat: true, cam: [0, -.1, 10], at: [0, -.1, 0], fov: 36, exposure: 1.05, film: .85, spp: 500, quality: .88, post: calm(120, 2), glsl: water({ SURF: '6.', LIT: 'normalize(vec3(.10,1.,-.30))', ABS: 'vec3(.12,.050,.034)', SUNC: 'vec3(9.5,6.0,5.2)', SCAT: 'vec3(.0006,.0052,.0068)', WA: '.10', WN: '8', BEAM: '1.', CK: '.35', STP: '.8', STEPS: '130', FARW: '26.', BNC: '9' }, `
#define JLEN .34
${JELLY}${BAG}
vec3 J(vec3 p){ p-=vec3(-2.42,.75,0.); p.xy*=rot(-.16); p.yz*=rot(.30); return p/1.32; }
vec3 B(vec3 p){ p-=vec3(2.32,.62,0.); p.xy*=rot(-.16); p.yz*=rot(.16); p.xz*=rot(.42); return p/1.36; }
vec2 map(vec3 p){ vec2 d=p.x<0.?jelly(J(p)):vec2(bag(B(p)),60.); d.x=min(d.x*1.28,abs(p.x)+.25); return d; }
M mat(float id,vec3 p,vec3 n){ if(id<59.){ M m=jellyM(id,J(p),n); float l=dot(m.c,vec3(.3,.5,.2)); m.c=mix(vec3(.80,.90,.96),m.c,id>52.5&&id<53.5?.55:.10); m.sss*=1.25; return m; }
 bag(B(p)); M m=mk(vec3(.93,.96,.98),.2); m.coat=1.; m.sss=.20+.75*clamp(crease,0.,1.); return m; }
vec3 WAT(vec3 rd,float y){ return mix(srgb(2.,18.,58.),srgb(5.,86.,122.),smoothstep(-.30,.44,rd.y+.10*rd.x)); }
vec3 AIR(vec3 rd){ return vec3(.6,.9,1.)*1.6; }
`) };

// 물 밖과 물속이 반씩: 렌즈 앞에 걸린 수면을 따라 위는 하늘과 섬, 아래는 잘피와 모래
const half = { w: 1600, h: 1000, flat: true, cam: [0, 4.0, 6.8], at: [0, 3.62, 0], fov: 52, exposure: 1.0, film: .85, spp: 120, quality: .84, post: calm(110, 3), glsl: water({ SURF: '4.', LIT: 'normalize(vec3(.40,1.,-.30))', ABS: 'vec3(.17,.082,.062)', SUNC: 'vec3(4.4,3.4,2.7)', SCAT: 'vec3(.0009,.0072,.0090)', WA: '.115', WN: '9', WK: '2.1', FOC: '3.8', BEAM: '1.', CK: '.85', STP: '.8', STEPS: '130', FARW: '26.' }, `${SAND}${REEF}
float tipG=0.;
// 잘피: 물살에 한쪽으로 눕는 긴 잎
float grass(vec3 p){ vec2 q=p.xz; float C=.26; float y=p.y; if(y>2.1)return y-1.95; float sw=.16*y*y*(1.+.25*sin(p.x*1.3+p.z)); q.x-=sw; q.y-=.05*sin(y*2.+p.x*2.); vec2 c=floor(q/C); float d=max(.12,max((q.x+.15)*.7,(-5.4-q.y)*.8)); if(d>.12)return d; for(int j=min(F,0);j<4;j++){ vec2 k=c+vec2(j&1,j>>1)-step(fract(q/C),vec2(.5)); float h=h21(k+11.); vec2 m=(k+.5)*C; float patchy=smoothstep(.30,.52,vn(m*.55+4.))*smoothstep(-.4,-2.,m.x)*smoothstep(-5.4,-4.2,m.y); if(h>patchy)continue; vec2 o=q-(k+.5+.6*(vec2(h21(k),h21(k+5.))-.5))*C; o=rot(h*30.)*o; float H=.9+1.0*h21(k+2.); float w=.030*(1.-pow(clamp(y/H,0.,1.),4.)); float e=max(length(max(abs(o)-vec2(w,.003),0.))-.004,y-H); if(e<d)tipG=y/H; d=min(d,e); } return d*.62; }
float bed(vec2 q){ return sand(q)+.5*smoothstep(1.2,5.,q.x)*fb3(q*.8+2.)+.2*smoothstep(0.,-6.,q.y); }
vec2 map(vec3 p){ float g=p.y-bed(p.xz); vec2 d=vec2(g*.7,1.); d=U(d,vec2(grass(p),2.));
 vec3 q=p-vec3(3.5,.35,1.2); float e=length(q-vec3(0,.8,0))-1.15; d=U(d,vec2(e>.2?e:min(stag(q/1.05,1.)*1.05,.3),4.)); d=U(d,vec2(brain(p-vec3(2.35,.10,1.9),.40),6.)); return d; }
M mat(float id,vec3 p,vec3 n){ M m=mk(vec3(.6),.7); if(id<1.5){ float v=vn(p.xz*60.)*.5+fbm(p.xz*2.)*.5; m.c=mix(srgb(150.,126.,104.),srgb(206.,180.,150.),v); return m; }
 if(id<2.5){ m.c=mix(srgb(30.,92.,70.),srgb(150.,196.,96.),tipG); m.sss=.6; return m; }
 if(id<4.5){ m.c=mix(srgb(255.,84.,60.),srgb(255.,232.,212.),smoothstep(.8,1.,tipS)); m.sss=.35; return m; }
 m.c=mix(srgb(206.,126.,96.),srgb(250.,190.,152.),tipB); return m; }
vec3 WAT(vec3 rd,float y){ return mix(srgb(3.,38.,86.),srgb(12.,140.,162.),smoothstep(-.45,.10,rd.y)); }
vec3 heaven(vec3 rd){ float y=max(rd.y,0.); vec3 c=mix(srgb(190.,238.,242.),srgb(72.,186.,222.),smoothstep(-.02,.36,y)); vec2 q=rd.xz/(y+.16); float k=smoothstep(.50,.72,fbm(q*vec2(.42,.8)+5.)); c=mix(c,vec3(.97,.98,.97),k*.55*smoothstep(.02,.12,y)); return c; }
vec3 AIR(vec3 rd){ return heaven(rd)*1.5; }
// 물 위: 하늘, 옅은 섬 두 겹, 잔물결
vec3 above(vec3 rd){ float az=rd.x/-rd.z; float h1=.030*smoothstep(.62,.05,abs(az-.52))*(.75+.5*fbm(vec2(az*7.,2.)))+.0035*fbm(vec2(az*70.,1.)),h2=.048*smoothstep(.44,.0,abs(az+.60))*(.7+.6*fbm(vec2(az*9.,5.)))+.005*fbm(vec2(az*80.,3.)); vec3 c=heaven(rd);
 if(rd.y<h1)c=mix(srgb(126.,176.,186.),srgb(150.,196.,202.),rd.y/.03); if(rd.y<h2)c=mix(srgb(70.,124.,120.),srgb(96.,150.,140.),rd.y/.05);
 if(rd.y<0.){ float t=.14/max(-rd.y,.0008); vec2 q=camP.xz+rd.xz*t; vec2 g=vec2(vn(q*3.+7.)-.5,vn(q*3.+31.)-.5)*.34+vec2(vn(q*9.)-.5,vn(q*9.+3.)-.5)*.22; g*=exp(-t*.09); vec3 n=normalize(vec3(g.x,1.,g.y)),r=reflect(rd,n); r.y=abs(r.y)*.7+.10; float f=.04+.96*pow(1.-max(dot(-rd,n),0.),5.); vec3 a=heaven(r); c=mix(srgb(6.,104.,128.),a*vec3(.62,.80,.86),f); c=mix(c,srgb(96.,186.,204.),smoothstep(3.,40.,t)*.75); } return c; }
vec4 paint(vec2 p,vec2 uv){ float l=.10+.034*sin(p.x*1.75+.7)+.016*sin(p.x*4.3+2.)+.006*sin(p.x*10.5+1.),e=p.y-l; vec3 f=normalize(camT-camP),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f); float z=tan(fov*.5);
 float band=.030+.008*sin(p.x*3.+1.); if(e>0.){ vec2 b=(vec2(rnd(),rnd())-.5)*.006; vec2 q=p+b; q.y+=.05*exp(-e*26.); return vec4(above(normalize(f+(q.x*r+(q.y-.085)*u)*z))*vec3(1.42,1.40,1.38),1.); }
 vec2 q=p; float m=smoothstep(-band,0.,e); q.y-=.35*m*m; vec3 d=normalize(f+(q.x*r+(q.y-.20)*u)*z*.86); vec4 c=tr(camP-vec3(0,.06,0),d); c.rgb*=mix(1.,.62,m*(1.-m)*2.6); c.rgb=mix(c.rgb,vec3(.72,.95,.96),smoothstep(-.0065,-.0015,e)*.8); if(any(isnan(c)))c=vec4(0,0,0,1); return vec4(min(c.rgb,vec3(9)),1.); }
`) };

// 바닷가: 위에서 내려다본 모래와 밀려온 물, 떠밀려 온 쓰레기. 왼쪽은 차트 자리
const shore = { w: 1600, h: 900, flat: true, cam: [0, 12, 3.2], at: [0, 0, .1], fov: 26, apert: .04, exposure: 1.0, film: .8, spp: 360, quality: .86, post: calm(120, 2), glsl: water({ SURF: '1e4', LIT: 'normalize(vec3(-.80,.92,-.58))', ABS: 'vec3(0.)', SUNC: 'vec3(1.75,1.62,1.4)', SCAT: 'vec3(0.)', CK: '0.', STP: '.8', STEPS: '140', FARW: '30.', BNC: '7' }, `
float edge(float z){ return 3.45+.42*sin(z*.95+.6)+.16*sin(z*2.3+2.)+.05*sin(z*6.1); }
// 거품이 남긴 그물 무늬: 가장 가까운 두 점까지의 거리 차
float lace(vec2 p){ vec2 c=floor(p); float a=9.,b=9.; for(int y=min(F,0)-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 k=c+vec2(x,y); float d=length(p-k-.1-.8*vec2(h21(k+2.),h21(k+13.))); if(d<a){ b=a; a=d; } else b=min(b,d); } return b-a; }
float dune(vec2 q){ return .20*fbm(q*.55)+.045*fbm(q*2.3)+.0022*vn(q*85.); }
vec3 bo(vec3 p){ p=(p-vec3(2.05,.50,-1.20))/1.12; p.xz*=rot(-.62); return p.yxz; }  // 병의 길이는 y
float prof(float y){ float r=.36+.012*sin(y*26.)*step(-.55,y)*step(y,.30); r=mix(r,.31,smoothstep(.22,.04,abs(y+.12))*.5); r=mix(r,.125,smoothstep(.42,.86,y)); return mix(r,.27,smoothstep(-.92,-1.0,y)); }
float bottle(vec3 p){ float b=length(p)-1.35; if(b>.2)return b; return max((length(p.xz)-prof(p.y))*.72,max(-p.y-.99,p.y-1.02)); }
float cap(vec3 p,float r){ float a=atan(p.z,p.x); return sdCyl(p,r+.006*cos(a*28.),.085,.025)*.8; }
vec3 ro(vec3 p){ return p-vec3(1.72,.10,1.66); }
vec2 rope(vec3 p){ vec3 q=ro(p); float x=clamp(q.x,-.95,1.25); float cz=.30*sin(x*2.6+.5)+.12*sin(x*5.3),dz=.78*cos(x*2.6+.5)+.63*cos(x*5.3); vec2 l=vec2(q.y,(q.z-cz)/sqrt(1.+dz*dz)); float a=atan(l.x,l.y)+x*17.; float d=length(vec3(q.x-x,l))-.082-.016*cos(a*3.); return vec2(d*.55,a); }
vec3 fo(vec3 p){ p-=vec3(2.78,.24,.66); p.xz*=rot(.5); return p; }
float foam(vec3 p){ vec3 q=fo(p); float d=sdBox(q,vec3(.50,.26,.34),.10); d=smax(d,-(length(q-vec3(.52,.22,.30))-.30),.05); vec3 g=fract(q*13.)-.5; return (d+.010*length(g))*.8; }
vec3 stw(vec3 p){ p-=vec3(1.18,.175,-.20); p.xz*=rot(.95); return p; }
float straw(vec3 p){ vec3 q=stw(p); return min(sdCaps(q,vec3(-.75,0,0),vec3(.30,0,0),.045),sdCaps(q,vec3(.30,0,0),vec3(.62,.03,.22),.045)); }
vec2 map(vec3 p){ float e=p.x-edge(p.z),g=p.y-dune(p.xz)*(1.-smoothstep(-.2,.3,e)); vec2 d=vec2(g*.8,1.);
 float lip=.055*smoothstep(.42,.0,abs(e-.10))*(.55+.75*vn(p.xz*9.)+.25*vn(p.xz*27.)); if(e>-.5)d=U(d,vec2((p.y-lip-.008)*.6+max(-e-.02,0.)*.5,2.));
 d=U(d,vec2(bottle(bo(p))*1.12,50.)); d=U(d,vec2(cap(bo(p)-vec3(0,1.06,0),.155)*1.12,3.)); d=U(d,vec2(cap((p-vec3(1.02,.13,.72)),.17),4.)); vec3 q=p-vec3(1.86,.14,.50); q.xy*=rot(.35); d=U(d,vec2(cap(q,.17),3.));
 d=U(d,vec2(rope(p).x,5.)); d=U(d,vec2(foam(p),6.)); d=U(d,vec2(straw(p),7.)); return d; }
M mat(float id,vec3 p,vec3 n){ M m=mk(vec3(.6),.7); float e=p.x-edge(p.z); if(id<1.5){ float v=vn(p.xz*90.)*.45+fbm(p.xz*1.6)*.55,wet=smoothstep(-1.5,-.35,e+.35*fbm(p.xz*1.7)); m.c=mix(mix(srgb(222.,198.,160.),srgb(246.,228.,196.),v),mix(srgb(150.,122.,94.),srgb(182.,152.,118.),v),wet); m.coat=wet; m.rough=mix(.8,.28,wet); return m; }
 if(id<2.5){ float dp=smoothstep(.0,2.6,e); vec3 w=mix(srgb(126.,196.,184.),srgb(10.,120.,142.),dp); vec2 q=p.xz+.55*vec2(fbm(p.xz*1.3),fbm(p.xz*1.3+9.)); float la=lace(q*1.5),lb=lace(q*3.4+5.); float f=max(smoothstep(.17,.02,la)*.85,smoothstep(.13,.02,lb)*.5)*smoothstep(3.2,.3,e); f=max(f,smoothstep(.40,.16,abs(e-.08))); m.c=mix(w,vec3(.92),clamp(f,0.,1.)); m.coat=1.; m.rough=mix(.12,.7,f); return m; }
 if(id<3.5){ m.c=srgb(248.,86.,58.); m.coat=1.; m.rough=.35; return m; } if(id<4.5){ m.c=srgb(24.,96.,150.); m.coat=1.; m.rough=.35; return m; }
 if(id<5.5){ float a=rope(p).y; m.c=mix(srgb(16.,120.,112.),srgb(56.,176.,160.),.5+.5*cos(a*3.)); return m; }
 if(id<6.5){ m.c=vec3(.88,.89,.88); m.sss=.2; return m; } if(id<8.){ float x=stw(p).x; m.c=mix(vec3(.9),srgb(248.,96.,70.),step(.5,fract(x*5.))); m.coat=1.; m.rough=.3; return m; }
 m.c=vec3(.66,.88,.94); m.coat=1.; m.sss=.12; return m; }
vec3 WAT(vec3 rd,float y){ return vec3(0); }
vec3 AIR(vec3 rd){ return mix(vec3(.80,.90,1.),vec3(.45,.66,.95),max(rd.y,0.))*.72; }
`) };

export default { 'sea-cover': cover, 'sea-jelly': jelly, 'sea-coral': coral, 'sea-floor': floor, 'sea-four': four, 'sea-pair': pair, 'sea-half': half, 'sea-shore': shore };
