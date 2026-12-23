// The comb. One pass draws lit wax, honey and open cells with an app at the bottom of each; a second pass lays liquid glass on top.
// Apps that run are real iframes BEHIND this canvas: the wax leaves a hole where the app is, so the rim, the shade and the shine stay in front of it.
// Units are CSS pixels, y down. Depth goes into the page. Nothing here loads anything but the pictures it is given.

const VS = `#version 300 es
void main(){ vec2 c=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(c*2.-1.,0.,1.); }`;

export const MAX_BUMP = 4, MAX_SLOT = 26, MAX_CALM = 6;
const SCENE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform vec2 uRes; uniform float uK, uT, uR, uF, uDepth, uDim; uniform vec4 uBand, uPale, uDusk; float gN=0., gP=0., gD=0.;   // light down the page, each: starts, ends, how soft, how much. Night, new pale wax, dusk
uniform vec2 uG, uEye, uLamp; uniform vec4 uBump[${MAX_BUMP}];     // bump: middle, size, reach
uniform vec4 uSt, uSt2;                                             // the phone: middle, half size | open 0..1, corner, reach of the push, live 0..1
uniform int uSlots; uniform vec4 uSl[${MAX_SLOT}], uSm[${MAX_SLOT}]; // carved pools: middle, half size | corner, honey 0..1 along x, depth, 0 or .3 for a notch through a wall. Loose cells: the same | cap, honey, depth, 1 or 2 + picture + live * .9
uniform vec4 uPour[2];                                              // honey falling: x, from y, to y, thickness
uniform vec4 uPulse;                                                // ripple: x, y, age, strength
uniform vec4 uCalm[${MAX_CALM}];                                                 // a quieter patch of sealed wax under words: middle, half size
uniform sampler2D uCells; uniform sampler2DArray uApps; uniform sampler2D uPhone; uniform float uPhoneOn;
out vec4 o;
const float S3=1.7320508;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return ns(p)*.5+ns(p*2.03+7.1)*.27+ns(p*4.1+3.7)*.15+ns(p*8.3+1.3)*.08; }
float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
float hexd(vec2 p,float ap,float k){ float a=abs(p.x),b=abs(.5*p.x+.8660254*p.y),c=abs(.5*p.x-.8660254*p.y); return smax(smax(a,b,k),c,k)-ap; }
float rr(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec2 warp(vec2 p){ vec2 q=p; for(int i=0;i<${MAX_BUMP};i++){ if(uBump[i].z<.002) continue; vec2 d=p-uBump[i].xy; float r=length(d),r0=uR*.86*(1.+uBump[i].z); float g=1./(1.+uBump[i].z*(1.-smoothstep(r0,r0+uBump[i].w,r))); q+=d*(g-1.); }
  if(uSt2.x>.001&&uSt2.z>2.){ vec2 d=p-uSt.xy; float r=length(d)+1e-3; vec2 u=abs(d)/r; float rs=min(uSt.z/max(u.x,1e-3),uSt.w/max(u.y,1e-3)); float rh=uR*.9; float w=1.-smoothstep(0.,uSt2.z,r-rs); q+=d*(mix(1.,rh/max(rs,rh),w)-1.)*step(rh,rs); }
  return q; }
// the room the wax is in: a big soft window up on the left, a thin one low on the right
vec3 sky(vec3 r){ vec2 q=r.xy/max(r.z,.12); float win=smoothstep(.34,.16,abs(q.x+.62))*smoothstep(.30,.12,abs(q.y+.70)); win*=.72+.28*smoothstep(.02,.05,abs(q.x+.62));
  float lo=smoothstep(.10,.03,abs(q.x-.9))*smoothstep(.8,.3,abs(q.y-.2)); return vec3(1.,.93,.78)*(win*2.6+lo*.55)*(1.-gN*.8)+mix(vec3(.10,.055,.02),vec3(.62,.40,.17),clamp(.5-.5*r.y,0.,1.))*.34*(1.-gN*.6); }
const vec3 L=normalize(vec3(-.52,-.66,.78));
// wax seen from outside: n points at you with +z
vec3 wax(vec3 n,vec2 p,float thin,float ao,float pale){
  float b=fbm(p*.045), c=fbm(p*.007+9.); vec3 alb=mix(mix(vec3(.88,.47,.12),vec3(1.,.66,.25),clamp(.35+.7*c+.2*b,0.,1.)),mix(vec3(.96,.60,.24),vec3(1.,.72,.36),clamp(.15+.9*c+.12*b,0.,1.)),pale);
  float d=max(dot(n,L),0.), wrap=max((dot(n,L)+.45)/1.45,0.); alb=mix(alb,mix(vec3(.93,.80,.60),vec3(1.,.93,.78),clamp(.2+.8*c+.12*b,0.,1.)),gP*.92); alb=mix(alb,alb*vec3(1.05,.66,.52),gD); vec3 day=alb*(d*.95*vec3(1.10,.95,.80)+wrap*.42*vec3(1.,.70,.40)+.20*vec3(1.,.68,.42)*(.6+.4*n.z));
  day+=vec3(1.,.55,.13)*thin*.20; vec3 r=reflect(vec3(0,0,-1),n); day+=sky(r)*mix(.13,.05,pale);
  float k=distance(p,uLamp)/(uR*3.4); vec3 night=alb*vec3(.058,.047,.032)*(1.+wrap*1.3)+vec3(1.,.42,.08)*thin*.10*exp(-k*1.2);
  night=mix(night,alb*vec3(.17,.105,.075)*(.75+wrap*1.5)+vec3(1.,.42,.08)*thin*.05,gD); return mix(day,night,gN)*ao; }
vec3 honeyCol(float dep,float lit){ vec3 c=mix(vec3(1.,.64,.13),vec3(.62,.25,.02),clamp(dep*.9,0.,1.)); c=mix(c,vec3(1.,.47,.05),gD*.55); return c*mix(mix(.42+.75*lit,.16+.2*lit,gN),.80+.42*lit,gD); }
// film curve, then a honey grade: the darker it is the redder it gets, so wax never turns olive
vec3 tone(vec3 c){ c*=1.22; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); return pow(c,mix(mix(vec3(.74,1.03,1.22),vec3(.88,1.,1.16),gN),vec3(.80,.94,1.10),gP)); }
float bandOf(vec4 b,float y){ return b.w*smoothstep(b.x-b.z,b.x+b.z,y)*(1.-smoothstep(b.y-b.z,b.y+b.z,y)); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uK; float px=1./uK; gD=bandOf(uDusk,p.y); gP=bandOf(uPale,p.y); gN=max(bandOf(uBand,p.y),gD*.9); vec2 ray=(p-uEye)/uF;
  if(uPulse.w>.001){ vec2 d=p-uPulse.xy; float r=length(d)+1e-3, w=r-uPulse.z*760.; p+=d/r*sin(w*.045)*exp(-abs(w)/70.)*exp(-uPulse.z*2.1)*uPulse.w; }
  vec2 q=warp(p), qx=warp(p+vec2(1.,0.))-q, qy=warp(p+vec2(0.,1.))-q; float sc=1./max(.2,sqrt(abs(qx.x*qy.y-qx.y*qy.x)));   // how much bigger this spot is drawn
  // which cell
  vec2 g=q-uG, s=vec2(S3,3.)*uR; g+=(vec2(fbm(g*.013+4.),fbm(g*.013+31.))-.5)*uR*.05; // the wobble goes in before the cell is chosen, so walls meet without a seam
  vec2 ia=round(g/s), ib=round(g/s-.5), a=g-ia*s, b=g-(ib+.5)*s; bool A=dot(a,a)<dot(b,b);
  vec2 l=A?a:b; ivec2 id=A?ivec2(ia.x,2.*ia.y):ivec2(ib.x,2.*ib.y+1.); ivec2 t0=ivec2((id.x+16)&31,(id.y+16)&31);
  vec4 cell=texelFetch(uCells,t0,0), cel2=texelFetch(uCells,t0+ivec2(32,0),0);
  float wall=uR*.066, ap=uR*S3*.5-wall, rk=uR*.20; float jit=h12(vec2(id)+3.7);
  float d=hexd(l,ap,rk); vec2 e=vec2(.75,0.); vec2 gr=vec2(hexd(l+e.xy,ap,rk)-hexd(l-e.xy,ap,rk),hexd(l+e.yx,ap,rk)-hexd(l-e.yx,ap,rk)); gr/=max(length(gr),1e-3);
  float W=wall, D=uDepth*uR, cap=cell.g, honey=cell.b, light=cell.a, kind=0.; int app=int(cell.r*255.+.5)-1; vec2 gcoord=g; vec2 hs=vec2(ap,uR-wall*1.155); float live=cel2.r, up=cel2.g; bool phone=false; vec2 bx=vec2(0); float br=0.;
  // carved pools and the phone sit over the comb
  float near=1e4, cR=uR, amber=0.; for(int i=0;i<${MAX_SLOT};i++){ if(i>=uSlots) break; vec2 m=p-uSl[i].xy; vec2 am=abs(m)-uSl[i].zw; if(max(am.x,am.y)>W*4.) continue;
    if(uSm[i].w>.5){ float a2=uSl[i].z, rk2=a2*.23, w2=min(W,a2*.085), sd=hexd(m,a2,rk2); near=min(near,sd-w2); if(sd<w2*1.05){ kind=0.; W=w2; ap=a2; rk=rk2; l=m; d=sd; D=uSm[i].z; cap=uSm[i].x; honey=uSm[i].y; float kd=uSm[i].w-2.; app=kd<-.5?-1:int(floor(kd)); live=kd<0.?0.:fract(kd)/.9; light=1.; gcoord=p; sc=1.; up=0.; hs=vec2(a2,a2*1.1547); cR=a2*1.1547; amber=1.; near=0.; vec2 g3=vec2(hexd(l+e.xy,ap,rk)-hexd(l-e.xy,ap,rk),hexd(l+e.yx,ap,rk)-hexd(l-e.yx,ap,rk)); gr=g3/max(length(g3),1e-3); } continue; }
    float c=min(uSm[i].x,min(uSl[i].z,uSl[i].w)); float wn=uSm[i].w>.1?2.:wall, sd=rr(m,uSl[i].zw,c); near=min(near,sd-wn); if(sd<wn*1.05){ W=wn; ap=uR*S3*.5-wall; rk=uR*.20; near=0.; amber=1.; kind=1.; l=m; bx=uSl[i].zw; br=c; d=sd; honey=uSm[i].y; D=uSm[i].z; cap=0.; app=-1; light=1.; gcoord=p; sc=1.; live=0.; up=0.; } }
  if(uSt2.x>.001){ vec2 m=p-uSt.xy; float c=mix(min(uSt.z,uSt.w)*.6,uSt2.y,uSt2.x), sd=mix(hexd(l,ap,rk)*sc,rr(m,uSt.zw,c),smoothstep(0.,.6,uSt2.x)); bool mine=cel2.b>.5&&sd<W*1.2; if(rr(m,uSt.zw,c)<W*1.05||mine){ kind=2.; phone=true; l=m; bx=uSt.zw; br=c; d=sd; D=mix(uDepth*uR,uDepth*uR*.42,uSt2.x); cap=0.; honey=0.; light=1.; gcoord=p; sc=1.; live=uSt2.w; up=0.; hs=uSt.zw; } }
  if(kind>.5){ gr=vec2(rr(l+e.xy,bx,br)-rr(l-e.xy,bx,br),rr(l+e.yx,bx,br)-rr(l-e.yx,bx,br)); gr/=max(length(gr),1e-3); }
  #define SD(v) (kind>.5?rr(v,bx,br):hexd(v,ap,rk))
  vec3 col; float hole=1.; float dimc=light*(near>.5?1.-.30*exp(-near/(uR*.09)):1.);
  // ---- the rim
  float u=clamp(d/W,0.,1.), th=(1.-u)*1.38; vec2 mb=vec2(fbm(gcoord*.09+2.),fbm(gcoord*.09+17.))-.47; vec3 n=normalize(vec3(-gr*sin(th)+mb*.30,cos(th)+.02));
  vec3 rim=wax(n,gcoord,(1.-u)*.9+.2,mix(.80,1.,u),0.); if(app>=0||phone){ float lod=6.; vec3 sp=phone?mix(textureLod(uApps,vec3(clamp(l/hs*.5+.5,.12,.88),float(max(app,0))),lod).rgb,textureLod(uPhone,clamp(l/hs*.5+.5,.1,.9),lod).rgb,uPhoneOn):textureLod(uApps,vec3(clamp(l/hs*.5+.5,.12,.88),float(app)),lod).rgb; rim+=sp*sp*(1.-u)*mix(.14,.34,gN); }
  // a cell that is opening melts from the middle out, with a thick soft edge
  float gap=1e3; if(cap>.004&&cap<.99){ gap=cap*ap*1.3-ap*.15+(ns(gcoord*2.1/ap+jit*9.)-.5)*ap*.34*min(1.,cap*4.)+d; cap=smoothstep(-1.4,1.4,gap*sc/px); }
  // ---- sealed wax: a thin skin, a little sunk and domed, hardly any relief where words go
  if(cap>.004){ float calm=0.; for(int i=0;i<${MAX_CALM};i++){ if(uCalm[i].z<1.) continue; vec2 cd=abs(p-uCalm[i].xy)-uCalm[i].zw; calm=max(calm,1.-smoothstep(-20.,130.,length(max(cd,0.))+min(max(cd.x,cd.y),0.))); } float into=-d; float edge=smoothstep(W*2.6,0.,into);
    vec2 un=vec2(fbm(gcoord*.026+5.)-fbm(gcoord*.026+vec2(5.6,5.)),fbm(gcoord*.026+5.)-fbm(gcoord*.026+vec2(5.,5.6)))*mix(.62,.34,calm); vec3 cn=normalize(vec3(gr*edge*mix(.62,.20,calm)+un+mb*.05+l/cR*.16,1.));
    vec3 cw=wax(cn,gcoord+40.*jit,.45+.25*jit,mix(1.-.26*edge,1.-.06*edge,calm),1.)*mix(.95+.10*jit,1.02,calm); vec3 rn=wax(normalize(vec3(n.xy*mix(.62,.16,calm),1.)),gcoord,.5,1.,mix(.35,1.,calm)); vec3 capc=mix(cw,rn,smoothstep(-1.5,1.5,d*sc/px)); 
    if(gap<ap*.4) capc=mix(capc,wax(normalize(vec3(gr*smoothstep(ap*.20,0.,gap)*1.1,1.)),gcoord,.95,1.,.4)*1.08,smoothstep(ap*.24,ap*.03,gap));
    rim=mix(rim,capc,cap); if(gap>1e2&&cap>.99&&uPour[0].w+uPour[1].w<.1){ col=capc; o=vec4(tone(col*dimc*uDim),1.); if(kind<.5) return; } }
  // ---- inside the cell
  float lvl=kind<.5?mix(D,D*.10,honey):D; if(kind==1.) lvl=D; float De=lvl; vec2 k=ray/ (kind>.5?1.:sc); // k: how far sideways per unit of depth, in this cell's own size
  k=ray; vec2 fl=l+k*De; float fd=SD(fl); float lo=0.,hi=De; if(fd>0.){ for(int i=0;i<9;i++){ float mi=(lo+hi)*.5; if(SD(l+k*mi)>0.) hi=mi; else lo=mi; } }
  float wz=(lo+hi)*.5; vec2 wp=l+k*wz; vec2 wg=vec2(SD(wp+e.xy)-SD(wp-e.xy),SD(wp+e.yx)-SD(wp-e.yx)); wg/=max(length(wg),1e-3);
  vec2 sh=L.xy/L.z; float ws=smoothstep(cR*.05,-cR*.05,SD(wp+sh*wz)); vec3 wn=vec3(-wg,.0); float wd=max(dot(normalize(vec3(-wg,.12)),L),0.);
  float up1=clamp(wz/De,0.,1.); vec3 walb=mix(vec3(.80,.47,.13),vec3(.93,.63,.22),fbm(vec2(atan(wp.y,wp.x)*9.,wz*.06)+jit*9.)); 
  vec3 wc=walb*mix(ws*wd*1.35*vec3(1.,.9,.7)+vec3(1.,.62,.26)*mix(.52,.12,up1),vec3(.03,.014,.005)*(1.2-up1),gN);
  wc+=vec3(1.,.5,.1)*.16*(1.-up1)*(1.-gN);
  float pm=0.; vec3 pd=vec3(0.); float fs=smoothstep(cR*.07,-cR*.07,SD(fl+sh*De)), inside=-fd; vec3 fc;
  if(app>=0||phone){
    vec2 uv=fl/hs*.5+.5; vec3 pic=vec3(0); if(app>=0) pic=texture(uApps,vec3(uv,float(app))).rgb; if(phone){ pic=mix(pic,texture(uPhone,uv).rgb,uPhoneOn); pic=mix(pic,mix(textureLod(uApps,vec3(uv,float(max(app,0))),8.).rgb,textureLod(uPhone,uv,8.).rgb,uPhoneOn),live*smoothstep(14.,6.,inside)); } // round a running app only its colour, never words from the still picture
    vec3 lp=pic; pic=pow(pic,vec3(2.2));
    // the screen lights its own walls
    vec2 wuv=clamp((wp-wg*cR*.2)/hs*.5+.5,.05,.95); vec3 gl=phone?mix(textureLod(uApps,vec3(wuv,float(max(app,0))),5.).rgb,textureLod(uPhone,wuv,5.).rgb,uPhoneOn):textureLod(uApps,vec3(wuv,float(app)),5.).rgb; gl=pow(gl,vec3(1.8)); wc+=walb*gl*mix(1.25,1.7,gN)*pow(up1,1.6)+gl*.10*up1;
    float men=smoothstep(cR*.11,0.,inside); vec3 fn=normalize(vec3(-(-wg)*-1.*men*men*1.15,1.)); vec2 fg=vec2(SD(fl+e.xy)-SD(fl-e.xy),SD(fl+e.yx)-SD(fl-e.yx)); fg/=max(length(fg),1e-3); fn=normalize(vec3(-fg*men*men*1.25,1.));
    fc=pic*1.16; vec3 rl=sky(reflect(normalize(vec3(ray,-1.)),fn)); fc=mix(fc,fc*vec3(1.,.66,.26)*.62,men*.75); fc+=rl*men*.62*smoothstep(0.,3.,inside); fc+=pic*fs*.10*(1.-gN);
    // keep the picture's own colours: undo the film curve for it
    pm=1.-men; pd=lp*mix(vec3(1.),vec3(.93,.88,.82),(1.-fs)*.55*(1.-gN))+sky(reflect(normalize(vec3(ray*.9,-1.)),vec3(0.,0.,1.)))*.0; hole=1.-live*smoothstep(0.,phone?5.:cR*.13,inside)*smoothstep(-.7,.7,inside/px);
  } else if(honey>.004||kind==1.){
    float dw=inside; float men=smoothstep(cR*.20,0.,dw); vec2 fg=vec2(SD(fl+e.xy)-SD(fl-e.xy),SD(fl+e.yx)-SD(fl-e.yx)); fg/=max(length(fg),1e-3);
    vec2 wv=vec2(ns(gcoord*.018+uT*.16)-ns(gcoord*.018+vec2(1.3,0.)+uT*.16),ns(gcoord*.018+uT*.16)-ns(gcoord*.018+vec2(0.,1.3)+uT*.16));
    vec3 fn=normalize(vec3(-fg*men*men*1.35+wv*.42,1.)); float th2=(kind<.5?honey:1.); fc=honeyCol(1.25-th2*.55-fs*.5+men*.25,fs)*(1.+.25*wv.x); vec3 bed=honeyCol(.4,fs)*.35; fc+=bed*fbm(fl*.03)*.6; fc+=sky(reflect(normalize(vec3(ray,-1.)),fn))*.62*smoothstep(0.,3.,inside)*(1.-.35*gD);
    fc*=mix(vec3(1.),mix(vec3(1.06,.80,.42),vec3(1.14,.80,.36),gD),amber); fc*=mix(1.,mix(.52,1.14,smoothstep(0.,cR*.62,inside)),gD); if(kind==1.){ float x=(l.x+bx.x)/(2.*bx.x), f=honey; float ed=x-f-.006*sin(l.y*.16+uT*1.3)-.004*sin(l.y*.41-uT); float emp=smoothstep(-.001,.004,ed); vec3 dry=walb*vec3(.34,.24,.14)*(.5+.6*fs)*mix(1.,.25,gN); fc=mix(fc+vec3(1.,.8,.4)*smoothstep(-.02,-.002,ed)*(1.-emp)*.5,dry,f>=.999?0.:emp); }
  }
  if(app<0&&!phone&&kind<.5&&honey<.34){ vec3 dry=walb*vec3(.42,.30,.17)*(.32+.95*fs)*mix(1.,.10,gN)*mix(.62,1.,smoothstep(0.,cR*.3,inside)); fc=honey>.004?mix(dry,fc,smoothstep(.004,.34,honey)):dry; } // the last thin layer lets the floor through, so a cell fades dark instead of switching
  vec3 inn=mix(fc,wc,smoothstep(-.8,.8,fd/px*sc)); if(fd>0.) hole=1.; 
  float rimA=smoothstep(-.8,.8,d*sc/px); vec3 shade=vec3(1.); float lip=smoothstep(W*1.5,0.,-d); inn*=1.-.35*lip*(1.-ws*.6); if(gap<1e2) inn*=1.-.55*smoothstep(-ap*.30,0.,gap);
  col=mix(inn,rim,max(rimA,cap)); hole=max(hole,max(rimA,cap));
  col*=mix(dimc,1.,up*.0); vec3 oc=tone(col*uDim); pm*=(1.-smoothstep(-.8,.8,fd/px*sc))*(1.-max(rimA,cap)); oc=mix(oc,pd*(1.-.22*lip)*mix(vec3(.30,.18,.08),vec3(1.),light)*uDim,pm);
  // honey falling: a thin round thread, brighter down its middle, that swells where it lands
  for(int i=0;i<2;i++){ vec4 P=uPour[i]; if(P.w<.2||p.y<P.y||p.y>P.z+P.w) continue; float dy=P.z-p.y, w=P.w*(.62+.38*exp(-(p.y-P.y)/(uR*.35))+.9*exp(-max(dy,0.)/(P.w*1.6))), x=p.x-P.x-sin(p.y*.03-uT*9.)*P.w*.22*smoothstep(0.,uR*.5,p.y-P.y), a=clamp(x/w,-1.,1.), in1=smoothstep(.9,-.9,(abs(x)-w)/px*.7)*smoothstep(P.z+P.w,P.z,p.y);
    vec3 tn=normalize(vec3(a,0.,sqrt(max(1.-a*a,.02)))); vec3 hc=mix(vec3(1.,.63,.10),vec3(.80,.36,.03),a*a)*(1.05-.35*a)+sky(reflect(vec3(0,0,-1),tn))*.55+vec3(1.,.9,.6)*.55*smoothstep(.22,.05,abs(a+.42)); oc=mix(oc,tone(hc)*uDim,in1); hole=max(hole,in1); }
  o=vec4(oc,hole);
}`;

// ---- liquid glass, tinted like honey. Reads every [data-glass] box in the section
const KINDS = { box: [30, 7, .56, 1.9], bar: [18, 6, .42, 1.6], panel: [26, 13, .86, 1.7], dark: [26, 9, .62, 1.75] }; // bevel, blur, tint, pull
const MAX_GLASS = 7;
const GLASS = `#version 300 es
precision highp float;
uniform sampler2D uS; uniform vec2 uRes; uniform float uK, uT; uniform int uN;
uniform vec4 uGR[${MAX_GLASS}], uP[${MAX_GLASS}], uQ[${MAX_GLASS}]; uniform vec3 uTint[${MAX_GLASS}];
out vec4 o;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float sd(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec3 soft(vec2 q,float r){ q=clamp(q,vec2(1.),uRes-1.); if(r<.75) return textureLod(uS,q/uRes,0.).rgb; vec3 c=vec3(0); float l=max(0.,log2(r*.55));
  for(int i=0;i<10;i++){ float a=float(i)*2.39996,d=sqrt((float(i)+.5)/10.)*r; c+=textureLod(uS,clamp(q+vec2(cos(a),sin(a))*d,vec2(1.),uRes-1.)/uRes,l).rgb; } return c/10.; }
void main(){
  vec2 p=gl_FragCoord.xy; vec4 s0=texelFetch(uS,ivec2(p),0); vec3 c=s0.rgb; float al=s0.a;
  for(int i=0;i<${MAX_GLASS};i++){ if(i>=uN) break; vec2 m=p-uGR[i].xy,b=uGR[i].zw; float r=min(uP[i].x,min(b.x,b.y)),d=sd(m,b,r),on=uQ[i].w;
    if(d>60.*uK) continue; float s=sd(m+vec2(0.,14.*uK),b,r); if(d>0.) c*=mix(vec3(1.),vec3(.80,.66,.50),on*exp(-max(s,0.)/(15.*uK))); if(d>1.) continue;
    vec2 e=vec2(1.,0.),n=vec2(sd(m+e.xy,b,r)-sd(m-e.xy,b,r),sd(m+e.yx,b,r)-sd(m-e.yx,b,r)); n/=max(length(n),1e-4);
    float bev=min(uP[i].y,min(b.x,b.y)),t=clamp(-d/bev,0.,1.),k=1.-t,bend=k*k*(.35+.65*k); vec2 off=-n*bend*bev*uQ[i].x;
    float age=uQ[i].y; if(age<1.8){ float w=abs(m.x-uQ[i].z)-age*560.*uK; off.x+=sign(m.x-uQ[i].z)*sin(w*.05/uK)*exp(-abs(w)/(50.*uK))*exp(-age*2.4)*13.*uK; }
    float bl=mix(uP[i].z*.10,uP[i].z,smoothstep(0.,.9,t)); vec3 g; if(t<1.) g=vec3(soft(p+off*.88,bl).r,soft(p+off,bl).g,soft(p+off*1.13,bl).b); else g=soft(p+off,bl);
    vec3 tint=uTint[i]; g=mix(g,mix(g*tint*1.25,tint,.62),uP[i].w*2.*mix(.22,.86,t)*.86);
    float a=dot(n,normalize(vec2(-.5,.86))),line=exp(d/(1.1*uK)),glow=exp(d/(8.*uK)); vec3 env=textureLod(uS,clamp((p-n*bev*3.)/uRes,0.,1.),6.).rgb;
    g+=mix(vec3(1.,.95,.82),env*1.5,.3)*(line*(.10+.75*pow(max(a,0.),2.)+.30*pow(max(-a,0.),3.))+glow*.16*pow(max(a,0.),2.)); g*=1.-.20*glow*pow(max(-a,0.),2.);
    float cv=clamp(.5-d,0.,1.)*on; c=mix(c,g,cv); al=max(al,cv); }
  vec2 v=p/uRes-.5; c+=(h12(p+fract(uT)*91.)-.5)*.022;
  o=vec4(c*al,al);
}`;

// Compiling the scene takes a couple of seconds on a cold visit, and asking the browser how it went makes the page wait for it.
// So: start both programs, let the driver work on its own threads, and only ask once it says it is done.
function begin(gl, fs) {
  const pr = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); return x; });
  gl.linkProgram(pr); return { pr, sh };
}
function finish(gl, { pr, sh }) {
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(sh.map(x => gl.getShaderInfoLog(x)).join(' ').trim() || gl.getProgramInfoLog(pr) || 'link');
  const u = {}, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i).name.replace(/\[0\]$/, ''); u[a] = gl.getUniformLocation(pr, a); }
  for (const x of sh) gl.deleteShader(x); return { pr, u };
}
export const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PLAIN = matchMedia('(prefers-reduced-transparency: reduce)').matches;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const S3 = Math.sqrt(3);
export const TEX = [512, 592];

export class Comb {
  constructor(canvas, { night = 0, depth = .62, layers = 16, later = false } = {}) {
    this.canvas = canvas; this.ok = false; this.ready = false; // ok: WebGL is here. ready: it has compiled and can draw
    this.band = { a: 0, b: 0, soft: 160, on: night }; this.pale = { a: 0, b: 0, soft: 160, on: 0 }; this.dusk = { a: 0, b: 0, soft: 160, on: 0 }; this.pours = []; this.depth = depth; this.dim = 1;
    this.W = this.H = 1; this.R = 120; this.G = { x: 0, y: 0 }; this.eye = { x: 0, y: 0 }; this.F = 1200; this.lamp = { x: 0, y: 0 }; this.calm = [];
    this.bumps = []; this.slots = []; this.stage = { x: 0, y: 0, w: 0, h: 0, t: 0, r: 40, push: 520, live: 0 }; this.pulse = { x: 0, y: 0, at: -9e9, s: 0 };
    this.scale = 1; this.slow = 0; this.last = 0; this.t0 = performance.now(); this.waves = new WeakMap(); this.seen = new WeakMap(); this.phoneOn = 0; this.maxDpr = 2; this.root = canvas.parentElement; this.layers = layers; this.data = new Uint8Array(64 * 32 * 4); this.ok = true; // the cells' table, there before WebGL is: an app can open first
    if (!later) this.start();
  }
  // asking for WebGL can take a tenth of a second or two on a cold start, so a page may paint first and call this after
  start() {
    const { canvas, layers } = this; this.ok = false;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return;
    this.gl = gl;
    this.par = gl.getExtension('KHR_parallel_shader_compile'); this.asked = 0; this.scene = begin(gl, SCENE); this.glass = begin(gl, GLASS);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    const par = (t, min, mag) => { gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
    gl.activeTexture(gl.TEXTURE0); this.cells = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.cells); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 64, 32); par(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, TEX[0], TEX[1], layers); par(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    gl.activeTexture(gl.TEXTURE2); this.ph = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.ph); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, 780, 1688); par(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) { gl.activeTexture(gl.TEXTURE1); gl.texParameteri(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    this.fb = gl.createFramebuffer(); this.ok = true; if (this.W > 1) this.size(this.W, this.H);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = this.ready = false; canvas.style.opacity = 0; this.onLost && this.onLost(); });
  }
  // call it every frame until it says true. It never waits for the compiler where the browser can say how far it is
  poll() {
    if (this.ready || !this.ok || !this.gl) return this.ready; const gl = this.gl; if (this.par ? ![this.scene, this.glass].every(p => gl.getProgramParameter(p.pr, this.par.COMPLETION_STATUS_KHR)) : ++this.asked < 4) return false;
    try { this.scene = finish(gl, this.scene); this.glass = finish(gl, this.glass); this.ready = true; } catch (e) { if (!gl.isContextLost()) console.warn('comb off:', e.message); this.ok = false; this.canvas.style.opacity = 0; this.onLost && this.onLost(); }
    return this.ready;
  }
  // true once the graphics card has finished everything asked of it so far
  drawn() { const g = this.gl; this.fence ??= (() => { const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); return f; })(); if (g.getSyncParameter(this.fence, g.SYNC_STATUS) !== g.SIGNALED) return false; g.deleteSync(this.fence); this.fence = null; return true; }
  picture(layer, src) { // a cell's picture
    const gl = this.gl; let c = src; if (src.width !== TEX[0] || src.height !== TEX[1]) { c = document.createElement('canvas'); c.width = TEX[0]; c.height = TEX[1]; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, TEX[0], TEX[1]); }
    gl.activeTexture(gl.TEXTURE1); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, TEX[0], TEX[1], 1, gl.RGBA, gl.UNSIGNED_BYTE, c); this.mips = true;
  }
  phone(src) { const gl = this.gl, c = this.pc ||= Object.assign(document.createElement('canvas'), { width: 780, height: 1688 }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const k = Math.max(780 / src.width, 1688 / src.height); x.drawImage(src, (780 - src.width * k) / 2, 0, src.width * k, src.height * k); gl.activeTexture(gl.TEXTURE2); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 780, 1688, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); }
  cell(col, row, { app = -1, cap = 0, honey = 0, light = 1, live = 0, up = 0, mine = 0 }) {
    const i = (((row + 16) & 31) * 64 + ((col + 16) & 31)) * 4, d = this.data, b = v => Math.max(0, Math.min(255, Math.round(v * 255)));
    d[i] = app + 1; d[i + 1] = b(cap); d[i + 2] = b(honey); d[i + 3] = b(light); const j = i + 128; d[j] = b(live); d[j + 1] = b(up); d[j + 2] = mine ? 255 : 0; d[j + 3] = 0;
  }
  // middle of a cell before anything pushes it
  home(col, row) { return { x: this.G.x + (col + (row & 1 ? .5 : 0)) * S3 * this.R, y: this.G.y + row * 1.5 * this.R }; }
  warp(x, y) {
    let qx = x, qy = y; const R = this.R;
    for (const b of this.bumps.slice(0, MAX_BUMP)) { if (b.a < .002) continue; const dx = x - b.x, dy = y - b.y, r = Math.hypot(dx, dy), r0 = R * .86 * (1 + b.a), g = 1 / (1 + b.a * (1 - ss(r0, r0 + b.w, r))); qx += dx * (g - 1); qy += dy * (g - 1); }
    const s = this.stage; if (s.t > .001 && s.push > 2) { const dx = x - s.x, dy = y - s.y, r = Math.hypot(dx, dy) + 1e-3, rs = Math.min(s.w / 2 / Math.max(Math.abs(dx) / r, 1e-3), s.h / 2 / Math.max(Math.abs(dy) / r, 1e-3)), rh = R * .9; if (rs >= rh) { const w = 1 - ss(0, s.push, r - rs), k = (1 + (rh / Math.max(rs, rh) - 1) * w) - 1; qx += dx * k; qy += dy * k; } }
    return [qx, qy];
  }
  // where a cell really is on screen, and how much bigger it is drawn
  place(col, row) {
    const h = this.home(col, row); let x = h.x, y = h.y;
    for (let i = 0; i < 7; i++) { const [a, b] = this.warp(x, y); x += (h.x - a) * .9; y += (h.y - b) * .9; }
    const [a] = this.warp(x - 6, y), [c] = this.warp(x + 6, y), [, e] = this.warp(x, y - 6), [, f] = this.warp(x, y + 6);
    return { x, y, g: Math.max(.2, Math.sqrt(Math.abs((c - a) * (f - e)) / 144)) };
  }
  // the box, in canvas pixels, where the floor of a cell shows: scale and middle for the iframe behind it
  floor(col, row) { const p = this.place(col, row), D = this.depth * this.R / this.F, k = 1 / (p.g + D); return { x: (p.x * p.g + this.eye.x * D) * k, y: (p.y * p.g + this.eye.y * D) * k, k, w: S3 * this.R - this.R * .132, h: 2 * (this.R - this.R * .066 * 1.155) }; }
  stageFloor() { const s = this.stage, D = this.depth * this.R * (1 + (.42 - 1) * s.t) / this.F, k = 1 / (1 + D); return { x: (s.x + this.eye.x * D) * k, y: (s.y + this.eye.y * D) * k, k, w: s.w, h: s.h }; }
  // the same for a loose cell: middle and half width as given to `slots`
  slotFloor(s) { const D = s.depth / this.F, k = 1 / (1 + D); return { x: (s.x + this.eye.x * D) * k, y: (s.y + this.eye.y * D) * k, k, w: s.w, h: s.w * 1.1547 }; }
  at(x, y) { const [qx, qy] = this.warp(x, y), sx = S3 * this.R, sy = 3 * this.R, gx = qx - this.G.x, gy = qy - this.G.y, ia = [Math.round(gx / sx), Math.round(gy / sy)], ib = [Math.round(gx / sx - .5), Math.round(gy / sy - .5)], da = Math.hypot(gx - ia[0] * sx, gy - ia[1] * sy), db = Math.hypot(gx - (ib[0] + .5) * sx, gy - (ib[1] + .5) * sy); return da < db ? [ia[0], 2 * ia[1]] : [ib[0], 2 * ib[1] + 1]; }
  size(w, h) {
    const k = Math.min(devicePixelRatio || 1, this.maxDpr) * this.scale, cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k)); this.W = w; this.H = h; this.k = k;
    if (this.canvas.width === cw && this.canvas.height === ch && this.tex) return; this.canvas.width = cw; this.canvas.height = ch; const g = this.gl; if (!this.ok || !g) return;
    g.deleteTexture(this.tex); g.activeTexture(g.TEXTURE3); this.tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.tex); g.texStorage2D(g.TEXTURE_2D, Math.floor(Math.log2(Math.max(cw, ch))) + 1, g.RGBA8, cw, ch);
    for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
    g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tex, 0);
  }
  tap(el, clientX) { if (!STILL) this.waves.set(el, { t: performance.now(), x: clientX }); }
  // slow machines get fewer pixels, never fewer frames
  pace(now) { const dt = now - this.last; this.last = now; if (dt > 24 && dt < 200) { if (++this.slow > 40 && this.scale > .55) { this.scale *= .85; this.slow = 0; const { W, H } = this; this.size(W, H); } } else this.slow = Math.max(0, this.slow - 1); return Math.min(.033, dt / 1000 || .016); }
  draw(now = performance.now()) {
    if (!this.ready) return; const g = this.gl, k = this.k, T = STILL ? 1 : (now - this.t0) / 1000 % 900; let { u, pr } = this.scene;
    g.bindVertexArray(this.vao); g.disable(g.BLEND); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.cells); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 64, 32, g.RGBA, g.UNSIGNED_BYTE, this.data);
    if (this.mips) { g.activeTexture(g.TEXTURE1); g.generateMipmap(g.TEXTURE_2D_ARRAY); this.mips = false; }
    g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.canvas.width, this.canvas.height); g.useProgram(pr);
    g.uniform2f(u.uRes, this.canvas.width, this.canvas.height); g.uniform1f(u.uK, k); g.uniform1f(u.uT, T); g.uniform1f(u.uR, this.R); g.uniform1f(u.uF, this.F); g.uniform1f(u.uDepth, this.depth); g.uniform4f(u.uBand, this.band.a, this.band.b, this.band.soft, this.band.on); for (const n of ['pale', 'dusk']) { const b = this[n]; g.uniform4f(n === 'pale' ? u.uPale : u.uDusk, b.a, b.b, b.soft, b.on); } const PO = new Float32Array(8); this.pours.slice(0, 2).forEach((q, i) => PO.set([q.x, q.y0, q.y1, q.w], i * 4)); g.uniform4fv(u.uPour, PO); g.uniform1f(u.uDim, this.dim);
    g.uniform2f(u.uG, this.G.x, this.G.y); g.uniform2f(u.uEye, this.eye.x, this.eye.y); g.uniform2f(u.uLamp, this.lamp.x, this.lamp.y); const Q4 = new Float32Array(MAX_CALM * 4); this.calm.slice(0, MAX_CALM).forEach((c, i) => Q4.set(c, i * 4)); g.uniform4fv(u.uCalm, Q4);
    const B = new Float32Array(MAX_BUMP * 4); this.bumps.slice(0, MAX_BUMP).forEach((b, i) => B.set([b.x, b.y, b.a, b.w], i * 4)); g.uniform4fv(u.uBump, B);
    const s = this.stage; g.uniform4f(u.uSt, s.x, s.y, s.w / 2, s.h / 2); g.uniform4f(u.uSt2, s.t, s.r, s.push, s.live); g.uniform1f(u.uPhoneOn, this.phoneOn);
    const n = Math.min(MAX_SLOT, this.slots.length), A = new Float32Array(MAX_SLOT * 4), M = new Float32Array(MAX_SLOT * 4); this.slots.slice(0, n).forEach((q, i) => { A.set([q.x, q.y, q.w / 2, q.h / 2], i * 4); M.set(q.hex ? [q.cap || 0, q.fill || 0, q.depth, q.app >= 0 ? 2 + q.app + (q.live || 0) * .9 : 1] : [q.r ?? 18, q.fill ?? 1, q.depth ?? 26, q.notch ? .3 : 0], i * 4); }); g.uniform1i(u.uSlots, n); g.uniform4fv(u.uSl, A); g.uniform4fv(u.uSm, M);
    const pa = (now - this.pulse.at) / 1000; g.uniform4f(u.uPulse, this.pulse.x, this.pulse.y, pa, pa < 2.4 && !STILL ? this.pulse.s : 0);
    g.uniform1i(u.uCells, 0); g.uniform1i(u.uApps, 1); g.uniform1i(u.uPhone, 2); g.drawArrays(g.TRIANGLES, 0, 3);
    // glass
    const box = this.canvas.getBoundingClientRect(), GR = new Float32Array(MAX_GLASS * 4), P = new Float32Array(MAX_GLASS * 4), Q = new Float32Array(MAX_GLASS * 4), C = new Float32Array(MAX_GLASS * 3); let m = 0;
    if (!PLAIN) for (const el of this.root.querySelectorAll('[data-glass]')) {
      if (m >= MAX_GLASS) break; const b = el.getBoundingClientRect(); if (b.width < 2 || b.bottom < box.top || b.top > box.bottom) continue;
      let q = this.seen.get(el); if (!q || now - q.at > 240) { const c = getComputedStyle(el); q = { r: parseFloat(c.borderTopLeftRadius) || 0, at: now, on: c.visibility === 'hidden' ? 0 : parseFloat(c.opacity), tint: (c.getPropertyValue('--tint').trim() || '255 205 116').split(/[ ,]+/).map(Number) }; this.seen.set(el, q); }
      const on = el.dataset.fade ? parseFloat(getComputedStyle(el).opacity) : q.on, f = this.fade ? this.fade(el) : 1; if (on * f < .01) continue;
      const K = KINDS[el.dataset.glass] || KINDS.box, w = this.waves.get(el);
      GR.set([(b.left + b.width / 2 - box.left) * k, this.canvas.height - (b.top + b.height / 2 - box.top) * k, b.width / 2 * k, b.height / 2 * k], m * 4); P.set([q.r * k, K[0] * k, K[1] * k, K[2]], m * 4); Q.set([K[3], w ? (now - w.t) / 1000 : 9, w ? (w.x - b.left - b.width / 2) * k : 0, on * f], m * 4); C.set(q.tint.map(v => v / 255), m * 3); m++;
    }
    g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, this.tex); if (m) g.generateMipmap(g.TEXTURE_2D);
    ({ u, pr } = this.glass); g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(pr); g.uniform1i(u.uS, 3); g.uniform2f(u.uRes, this.canvas.width, this.canvas.height); g.uniform1f(u.uK, k); g.uniform1f(u.uT, STILL ? 0 : T); g.uniform1i(u.uN, m); g.uniform4fv(u.uGR, GR); g.uniform4fv(u.uP, P); g.uniform4fv(u.uQ, Q); g.uniform3fv(u.uTint, C);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
