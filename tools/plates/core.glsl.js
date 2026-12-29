// 경로 추적 렌더러의 공통 부분. 장면은 map(p) → vec2(거리, 재질 번호), mat(id, p, n) → 재질, sky(rd) → 빛 을 GLSL 로 적는다.
export const HEAD=`#version 300 es
precision highp float; precision highp int;
uniform vec2 R; uniform int F; uniform vec3 camP, camT; uniform float fov, apert, focusD, seed; uniform bool cut; uniform int BOUNCES;
out vec4 outC;
uint s0; uint pcg(){ s0=s0*747796405u+2891336453u; uint w=((s0>>((s0>>28u)+4u))^s0)*277803737u; return (w>>22u)^w; }
float rnd(){ return float(pcg())/4294967296.0; }
#define PI 3.14159265
struct M{ vec3 c; float rough; float metal; float coat; vec3 emit; float trans; float ior; float sss; vec3 absorb; };
M mk(vec3 c,float r){ return M(c,r,0.,0.,vec3(0),0.,1.5,0.,vec3(0)); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*h*k/6.; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float sdSphere(vec3 p,float r){ return length(p)-r; }
float sdBox(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sdTorus(vec3 p,float R1,float r){ return length(vec2(length(p.xz)-R1,p.y))-r; }
float sdCaps(vec3 p,vec3 a,vec3 b,float r){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
float sdCyl(vec3 p,float r,float h,float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float sdCone(vec3 p,float r1,float r2,float h){ vec2 q=vec2(length(p.xz),p.y); float b=(r1-r2)/h,a=sqrt(1.-b*b),k=dot(q,vec2(-b,a)); if(k<0.)return length(q)-r1; if(k>a*h)return length(q-vec2(0,h))-r2; return dot(q,vec2(a,b))-r1; }
float extr(float d2,float z,float h,float e){ vec2 w=vec2(d2+e,abs(z)-h+e); return min(max(w.x,w.y),0.)+length(max(w,0.))-e; }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=rot(.6)*p*2.03; a*=.5; } return s; }
vec3 srgb(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
float soft(vec3 rd,vec3 dir,float size,float edge){ return smoothstep(cos(size+edge),cos(max(size-edge,0.)),dot(rd,normalize(dir))); }
`;
export const TAIL=`
vec3 nrm(vec3 p){ vec2 e=vec2(.0006,-.0006); return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x); }
float march(vec3 ro,vec3 rd,float sgn,out float id){ float t=.002; for(int i=0;i<260;i++){ vec2 d=map(ro+rd*t); float h=d.x*sgn; if(h<.00025*(1.+t*.3)){ id=d.y; return t; } t+=h*STEP; if(t>FAR)break; } id=-1.; return -1.; }
vec3 cosH(vec3 n){ float a=rnd()*6.2831853,z=rnd()*2.-1.; vec3 u=vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z); return normalize(n+u*.9999); }
vec3 ggx(vec3 n,float r){ float a=r*r,u=rnd(),v=rnd()*6.2831853; float c=sqrt((1.-u)/(1.+(a*a-1.)*u)),s=sqrt(max(0.,1.-c*c)); vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t); return normalize(t*s*cos(v)+b*s*sin(v)+n*c); }
vec4 trace(vec3 ro,vec3 rd){ vec3 col=vec3(0),th=vec3(1); float sgn=1.,alpha=1.; vec3 ab=vec3(0);
 for(int b=0;b<BOUNCES;b++){ float id; float t=march(ro,rd,sgn,id);
  if(t<0.){ if(b==0&&cut){ alpha=0.; break; } vec3 s=sky(rd); col+=th*(b==0?back(rd):min(s,vec3(12))); break; }
  vec3 p=ro+rd*t,n=nrm(p)*sgn; if(sgn<0.)th*=exp(-ab*t);
  M m=mat(id,p,n); col+=th*m.emit;
  float f0=m.metal>.5?1.:pow((m.ior-1.)/(m.ior+1.),2.); vec3 h=ggx(n,max(m.rough,.02)); float c=clamp(dot(-rd,h),0.,1.); float fr=f0+(1.-f0)*pow(1.-c,5.);
  if(m.metal>.5){ vec3 r=reflect(rd,h); if(dot(r,n)<=0.)break; th*=m.c+(1.-m.c)*pow(1.-c,5.); rd=r; ro=p+n*.003; }
  else if(m.trans>.5){ float eta=sgn>0.?1./m.ior:m.ior; vec3 q=refract(rd,h,eta); if(dot(q,q)<.01||rnd()<fr){ rd=reflect(rd,h); ro=p+n*.003; } else { rd=q; ro=p-n*.004; if(sgn>0.){ ab=m.absorb; th*=mix(vec3(1),m.c,.0);} sgn=-sgn; } }
  else { if(m.coat>.5){ vec3 hc=ggx(n,max(m.rough,.02)); float cc=clamp(dot(-rd,hc),0.,1.),fc=.04+.96*pow(1.-cc,5.); if(rnd()<fc){ vec3 r=reflect(rd,hc); if(dot(r,n)<=0.)break; rd=r; ro=p+n*.003; continue; } }
   else { if(rnd()<fr*(1.-m.rough)){ vec3 r=reflect(rd,h); if(dot(r,n)>0.){ rd=r; ro=p+n*.003; continue; } } }
   vec3 nn=n; if(m.sss>0.){ float w=rnd()<.5?m.sss:0.; vec3 d=cosH(n); if(w>0.){ float thick=clamp(map(p-n*w).x/-w,0.,1.); nn=n; th*=mix(vec3(1),pow(m.c,vec3(-.35)),.5*(1.-thick)); } }
   th*=m.c; rd=cosH(nn); ro=p+n*.003; }
  if(b>2){ float q=clamp(max(th.r,max(th.g,th.b)),.05,1.); if(rnd()>q)break; th/=q; }
 } return vec4(col*alpha,alpha); }
void main(){ uvec2 px=uvec2(gl_FragCoord.xy); s0=px.x*1973u+px.y*9277u+uint(F)*26699u+uint(seed*1000.)+1u; pcg(); pcg();
 vec3 f=normalize(camT-camP),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f); vec4 acc=vec4(0);
 for(int k=0;k<SPP;k++){ vec2 j=vec2(rnd()+rnd(),rnd()+rnd())*.5; vec2 uv=(2.*(gl_FragCoord.xy-.5+j)-R)/R.y; vec3 d=normalize(f+(uv.x*r+uv.y*u)*tan(fov*.5));
  vec3 fp=camP+d*focusD/dot(d,f); float a=rnd()*6.2831853,q=sqrt(rnd())*apert; vec3 o=camP+(r*cos(a)+u*sin(a))*q; vec4 c=trace(o,normalize(fp-o)); if(any(isnan(c))||any(isinf(c)))c=vec4(0,0,0,1); acc+=vec4(min(c.rgb,vec3(20)),c.a); }
 outC=acc; }`;
