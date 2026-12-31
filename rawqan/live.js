import { ic } from './icons.js';
/* 🎬 روقان: مشاهد حيّة للشاشة الكبيرة
   كل مشهد يترسم لحظة بلحظة على كرت الشاشة نفسه (WebGL)، بدقة الشاشة نفسها: على تلفزيون 4K يترسم 4K.
   ما فيه ملف فيديو، فما فيه نقطة تكرار ولا قطع، ولا تحميل كبير، وكل الرسم من تصميمنا.
   الدقة تتكيّف: لو الجهاز ضعيف نخفّفها شوي ونكبّرها بنعومة، ولو قوي نرفعها لين دقة الشاشة الكاملة. */

const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R; uniform float T; uniform vec3 G;`;
/* دوال الرسم المشتركة (ضجيج، نار، شرار): يستخدمها كمان وضع النظارة (vr-kit.js) */
export const GL_FN = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*vn(p);p=p*2.07+vec2(5.1,1.3);a*=.5;}return s;}
float sdSeg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
vec3 heat(float k){k=max(k,0.);return vec3(1.5,.38,.06)*smoothstep(.02,.42,k)+vec3(.9,.55,.18)*smoothstep(.3,.8,k)+vec3(1.,.92,.75)*smoothstep(.7,1.25,k);}
float flick(float t){return .82+.1*sin(t*7.3)+.07*sin(t*13.1+1.)+.08*(vn(vec2(t*4.,1.))-.5);}
/* لهب: q = إحداثيات محلية (القاعدة y=0، العرض تقريباً ±0.4) */
float flame(vec2 q,float t,float seed){
  float base=exp(-pow((q.x+.17)/.12,2.))*.95+exp(-pow(q.x/.15,2.))*1.15+exp(-pow((q.x-.19)/.11,2.))*.85;
  vec2 w=vec2(q.x*3.4+seed,q.y*2.3-t*1.3);
  float n=fbm(w+vec2(fbm(w*.8+vec2(t*.35,seed))*1.7-.85,0.));
  float n2=fbm3(vec2(q.x*8.+seed,q.y*5.-t*2.6));
  float tg=fbm3(vec2(q.x*7.5+seed*3.,q.y*1.6-t*1.9));
  float h=.34*(.65+.7*n)*(.75+.5*tg);
  float shape=base*smoothstep(-.04,.03,q.y)*exp(-max(q.y,0.)/h);
  float f=shape*(.4+1.1*n)-.45*n2*smoothstep(.0,.22,q.y)-max(q.y,0.)*(.35+.5*(1.-tg));
  return max(f,0.)*1.3;
}
/* شرار يطلع لفوق */
float sparks(vec2 q,float t,float width){
  float s=0.;
  for(int L=0;L<2;L++){
    float fl=float(L),sc=11.+fl*7.;
    vec2 g=vec2(q.x*sc,q.y*sc-t*(1.6+fl*.7)*sc*.12);
    vec2 id=floor(g),f=fract(g)-.5;
    vec2 r=h22(id+fl*17.);
    if(r.x>.86){
      vec2 c=vec2((r.y-.5)*.6+.18*sin(t*2.+r.x*30.+q.y*6.),0.);
      float d=length(f-c);
      float life=smoothstep(.55,.0,q.y)*smoothstep(-.02,.06,q.y)*smoothstep(width,width*.3,abs(q.x));
      s+=smoothstep(.09,.0,d)*life*(.6+.4*sin(t*9.+r.y*40.));
    }
  }
  return s;
}
`;
const GRADE = `
vec3 grade(vec3 c,vec2 uv){
  c*=G.y;
  c*=mix(vec3(1.),G.x>0.?vec3(1.16,1.,.8):vec3(.82,.95,1.2),abs(G.x));
  c=1.-exp(-c*1.15);
  c=pow(c,vec3(.95));
  float v=smoothstep(1.25,.25,length((uv-.5)*vec2(1.25,1.)));
  c*=mix(.55,1.,v);
  c+=(h21(uv*R+fract(T*7.)*91.)-.5)*.012;
  return c;
}
`;

/* 🔥 المدفأة */
const FIRE = `
vec3 scene(vec2 p,float t){
  float F=flick(t);
  vec2 fc=vec2(0.,-.12);
  float dl=length((p-fc)*vec2(.8,1.1));
  vec3 light=vec3(1.,.46,.14)*F*(.07/(.04+dl*dl*1.6));
  /* الطوب الخلفي */
  vec2 b=p*vec2(7.,15.);b.x+=step(1.,mod(floor(b.y),2.))*.5;
  vec2 bf=fract(b),bi=floor(b);
  float mortar=smoothstep(.0,.06,min(min(bf.x,1.-bf.x)*.5,min(bf.y,1.-bf.y)));
  float bv=.55+.45*h21(bi)+.25*(fbm3(p*30.)-.5);
  float soot=smoothstep(.55,-.1,abs(p.x)*1.2)*smoothstep(-.35,.35,p.y);
  vec3 brick=vec3(.32,.13,.07)*bv*mix(1.,.28,soot)*mix(.35,1.,mortar);
  vec3 col=brick*(.12+light*1.6);
  /* أرضية الموقد */
  float fl=smoothstep(-.33,-.36,p.y);
  vec3 hearth=vec3(.22,.2,.19)*(.6+.4*fbm3(p*vec2(6.,30.)))*(.1+light*1.3);
  col=mix(col,hearth,fl);
  /* جمر تحت الحطب */
  float bed=smoothstep(.5,.1,abs(p.x))*smoothstep(-.42,-.33,p.y)*smoothstep(-.24,-.31,p.y);
  float e=fbm(p*vec2(22.,30.)+vec2(0.,t*.05));
  float glow=pow(smoothstep(.45,.85,e),2.)*(.7+.3*sin(t*1.3+e*20.));
  col=mix(col,vec3(.05,.04,.035)+vec3(.04),bed*.85);
  col+=heat(glow*1.1)*bed*1.3;
  /* لهب ورا الحطب */
  vec2 q=p-vec2(0.,-.27);
  float f=flame(q,t,0.);
  col+=heat(f)*1.25;
  /* الحطب */
  float d1=sdSeg(p,vec2(-.44,-.33),vec2(.27,-.25))-.052;
  float d2=sdSeg(p,vec2(.45,-.34),vec2(-.22,-.24))-.05;
  float d3=sdSeg(p,vec2(-.3,-.215),vec2(.3,-.2))-.04;
  float d=min(min(d1,d2),d3);
  if(d<.004){
    vec2 ax=d==d1?normalize(vec2(.71,.08)):d==d2?normalize(vec2(-.67,.1)):vec2(1.,.02);
    float along=dot(p,ax),across=dot(p,vec2(-ax.y,ax.x));
    float bark=fbm(vec2(along*14.,across*70.));
    vec3 wood=mix(vec3(.05,.03,.02),vec3(.22,.12,.06),bark);
    float topL=smoothstep(.0,-.05,d)*clamp(1.-dl*1.6,0.,1.);
    wood*=.25+light*1.4+topL*.4;
    float cr=fbm(vec2(along*34.,across*90.)+3.);
    float under=smoothstep(.02,-.04,across*sign(ax.x+.001)+.0)*.6+.4;
    float crack=smoothstep(.68,.78,cr)*.8*smoothstep(-.05,-.005,d)*under*(.65+.35*sin(t*1.7+along*9.));
    float edgeG=smoothstep(-.012,.0,d)*smoothstep(.45,.0,abs(p.x))*.5;
    wood+=heat((crack*.95+edgeG*.6)*F)*1.1;
    float aa=smoothstep(.004,-.004,d);
    col=mix(col,wood,aa);
  }
  /* ألسنة لهب قدّام الحطب (أقصر) */
  float f2=flame((p-vec2(.04,-.25))*vec2(1.3,1.25),t*1.08,5.3)*.45;
  col+=heat(f2)*smoothstep(-.22,-.16,p.y)*.9;
  col+=vec3(1.,.42,.13)*F*.32*exp(-dl*dl*7.)*fl;
  col+=vec3(1.,.55,.2)*sparks(p-vec2(0.,-.2),t,.35)*1.6;
  col+=vec3(1.,.42,.12)*F*.05*exp(-dl*dl*5.);
  return col;
}`;

/* 🌧️ مطر على شبّاك الكوخ */
const RAIN = `
vec3 bokeh(vec2 p,float blur){
  vec3 c=mix(vec3(.01,.015,.04),vec3(.025,.04,.08),smoothstep(.5,-.5,p.y));
  c+=vec3(.06,.05,.09)*smoothstep(.0,-.25,p.y)*smoothstep(-.6,-.2,p.y);
  for(int L=0;L<2;L++){
    float fl=float(L),cs=.16-fl*.06;
    vec2 g=p/cs; vec2 id0=floor(g);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 id=id0+vec2(float(i),float(j));
      vec2 r=h22(id+fl*31.);
      float band=smoothstep(.2,-.05,id.y*cs)*smoothstep(-.55,-.25,id.y*cs);
      if(r.x>.55-band*.3){
        vec2 c0=(id+.2+.6*r)*cs;
        float rad=cs*(.12+blur*.45)*(.6+.6*h21(id+3.));
        float dd=length(p-c0);
        float disc=smoothstep(rad,rad*(1.-.35*blur-.08),dd)*(.55+.45*smoothstep(rad*.6,rad,dd)*blur);
        vec3 lc=r.y>.3?vec3(1.,.62,.28):vec3(.45,.62,1.);
        float tw=.8+.2*sin(T*.7+r.x*40.);
        c+=lc*disc*(.35+.4*h21(id+7.))*tw*(1.1-fl*.4)/(1.+blur*3.);
      }
    }
  }
  return c;
}
vec3 drops(vec2 uv,float t){
  vec2 cell=vec2(.085,.3);
  vec2 g=uv/cell; g.y+=t*.02;
  vec2 id=floor(g),lp=fract(g);
  vec2 r=h22(id);
  float P=4.+5.*r.x,ph=fract(t/P+r.y);
  float sl=ph+.18*sin(ph*18.85)*ph;
  float yy=.92-.84*clamp(sl,0.,1.);
  float xx=.5+(r.x-.5)*.55+.06*sin(ph*9.+r.y*6.);
  vec2 d=(lp-vec2(xx,yy))*cell;
  float rr=.009+.007*r.y;
  float L=length(d*vec2(1.,.8));
  float m=smoothstep(rr,rr*.55,L);
  vec2 o=-d/rr*m;
  float tr=smoothstep(.014,.0,abs(d.x))*step(yy,lp.y)*smoothstep(1.,yy,lp.y)*smoothstep(.0,.15,ph);
  float ty=fract(lp.y*cell.y*55.),tid=floor(lp.y*cell.y*55.);
  vec2 td=vec2(d.x+(h11(tid+id.x*7.)-.5)*.004,(ty-.5)/55.);
  float tm=smoothstep(.0028,.001,length(td))*tr*step(.6,h11(tid*3.1+id.x));
  o+=-td/.003*tm*.6;
  vec2 sg=uv/.032,sid=floor(sg),sf=fract(sg)-.5;
  vec2 sr=h22(sid+71.);
  float life=.5+.5*sin(t*.35+sr.x*30.);
  float srr=(.1+.18*sr.y);
  float sm=smoothstep(srr,srr*.55,length(sf-(sr-.5)*.5))*smoothstep(.25,.7,life)*step(.35,sr.x);
  o+=-(sf-(sr-.5)*.5)/srr*sm*.4;
  return vec3(o,max(max(m,tm),sm*.9)+tr*.25);
}
vec3 scene(vec2 p,float t){
  vec3 D=drops(p,t);
  float lens=clamp(D.z,0.,1.);
  vec3 bgB=bokeh(p,1.);
  vec3 bgS=bokeh(p+D.xy*.06-vec2(0.,.0),.18);
  vec3 col=mix(bgB*1.05+vec3(.012,.014,.02),bgS*1.3,lens);
  float hl=smoothstep(.6,1.,dot(normalize(D.xy+1e-4),vec2(.6,-.8)))*lens;
  col+=vec3(.7,.75,.9)*hl*.08;
  float F=flick(t);
  col+=vec3(1.,.45,.15)*F*.05*smoothstep(.3,-.6,p.y)*smoothstep(.2,-.9,p.x);
  /* إطار الشبّاك الخشبي، منوّر بنار المدفأة من جوّا */
  float bar=min(abs(p.x-.02)-.018,abs(p.y-.1)-.016);
  float ed=min(min(.5-abs(p.y),abs(p.x)-.0),1.)-.0;
  float fr=smoothstep(.003,-.002,bar);
  vec3 wood=vec3(.16,.08,.04)*(.6+.4*fbm(p*vec2(3.,40.)))*(.25+F*.55*smoothstep(.6,-.6,p.y));
  col=mix(col,wood,fr);
  float edge=smoothstep(.06,.0,.5-abs(p.y))+smoothstep(.06,.0,R.x/R.y*.5-abs(p.x));
  col=mix(col,wood*.8,clamp(edge,0.,1.)*.9);
  return col;
}`;

/* 🌌 الشفق القطبي فوق البحيرة */
const AURORA = `
float ridge(float x,float a,float f,float s){return a*fbm(vec2(x*f+s,s))-a*.5;}
vec3 skyA(vec2 p,float t){
  vec3 c=mix(vec3(.02,.06,.1),vec3(.005,.01,.035),smoothstep(-.2,.5,p.y));
  vec2 sg=p*vec2(90.),si=floor(sg);float sr=h21(si);
  if(sr>.982){float tw=.6+.4*sin(t*(1.+sr*3.)+sr*90.);c+=vec3(.9,.95,1.)*smoothstep(.35,.0,length(fract(sg)-.5))*tw*(sr-.982)*40.;}
  float a=0.;vec3 ac=vec3(0.);
  for(int i=0;i<3;i++){
    float fi=float(i);
    float x=p.x*(1.-fi*.15)+fi*.7;
    float yc=.05+fi*.06+.16*fbm(vec2(x*.8+t*.012,fi*3.))+.05*sin(x*2.+t*.05+fi);
    float dy=p.y-yc;
    float band=smoothstep(-.015,.01,dy)*exp(-max(dy,0.)/(.16+fi*.05));
    float rays=.35+.65*pow(vn(vec2(x*38.+fbm(vec2(x*2.,t*.04))*6.,t*.15+fi)),2.);
    float sh=.6+.4*vn(vec2(x*5.-t*.25,fi));
    float v=band*rays*sh*(1.-fi*.25);
    vec3 cc=mix(vec3(.15,1.,.55),vec3(.65,.25,.85),smoothstep(.0,.22,dy));
    ac+=cc*v;
  }
  c+=ac*.75;
  return c;
}
vec3 land(vec2 p,float t,out float m){
  m=0.;vec3 c=vec3(0.);
  float y2=-.06+ridge(p.x,.16,1.6,3.)+.03*abs(sin(p.x*3.1+1.))-.02*fbm3(vec2(p.x*12.,2.));
  float y1=-.13+ridge(p.x,.1,2.6,9.)-.015*fbm3(vec2(p.x*18.,6.));
  if(p.y<y2){m=1.;float sn=smoothstep(y2-.06,y2,p.y)*smoothstep(.0,.5,fbm(p*vec2(9.,22.)));c=vec3(.025,.04,.07)+vec3(.12,.2,.25)*sn*.5;}
  if(p.y<y1){m=1.;float sn=smoothstep(y1-.05,y1,p.y)*smoothstep(.1,.6,fbm(p*vec2(12.,30.)+4.));c=vec3(.012,.02,.035)+vec3(.12,.22,.22)*sn*.45;}
  float tx=p.x/.022,tid=floor(tx),tf=fract(tx)-.5;
  float th=.025+.05*h11(tid*1.7)*step(.25,h11(tid));
  float ty=p.y+.2;
  if(ty>0.&&ty<th&&abs(tf)<(1.-ty/th)*.45+.04){m=1.;c=vec3(.004,.008,.012);}
  return c;
}
vec3 scene(vec2 p,float t){
  float wl=-.2;
  if(p.y>wl){float m;vec3 l=land(p,t,m);return mix(skyA(p,t),l,m);}
  vec2 q=vec2(p.x+.004*sin(p.y*140.+t*1.2)+.002*sin(p.y*260.-t*2.),2.*wl-p.y);
  float m;vec3 l=land(q,t,m);
  vec3 c=mix(skyA(q,t),l,m)*.5;
  c*=.85+.15*sin(p.y*300.+t*1.5+vn(vec2(p.x*20.,t*.3))*6.);
  return c+vec3(.005,.01,.015);
}`;

/* 🌊 بحر القمر */
const MOON = `
const vec3 MD=vec3(.36,.22,1.);
vec3 skyM(vec3 d,float t){
  vec3 md=normalize(MD);
  float y=d.y;
  vec3 c=mix(vec3(.06,.09,.16),vec3(.01,.015,.05),smoothstep(.0,.45,y));
  float mu=dot(d,md);
  c+=vec3(.5,.55,.7)*pow(max(mu,0.),60.)*.25+vec3(.3,.35,.5)*pow(max(mu,0.),8.)*.08;
  float disc=smoothstep(.99955,.9997,mu);
  float maria=.85+.15*fbm(d.xy*300.);
  c=mix(c,vec3(1.,.97,.88)*maria*1.4,disc);
  vec2 sp=d.xy/max(d.z,.1);
  vec2 sg=sp*95.,si=floor(sg);float sr=h21(si);
  if(sr>.985&&y>.03){c+=vec3(.9)*smoothstep(.35,.0,length(fract(sg)-.5))*(sr-.985)*60.*(.6+.4*sin(t+sr*70.))*(1.-disc);}
  float cl=fbm(sp*vec2(2.2,6.)+vec2(t*.008,0.));
  float cm=smoothstep(.55,.8,cl)*smoothstep(.02,.15,y)*smoothstep(.5,.2,y);
  vec3 cc=vec3(.08,.09,.13)+vec3(.5,.5,.55)*pow(max(mu,0.),12.)*.6;
  return mix(c,cc,cm*.8);
}
float wav(vec2 x,float t){
  float h=0.;
  h+=.30*sin(dot(x,vec2(.8,.6))*.55+t*.9);
  h+=.20*sin(dot(x,vec2(-.7,.7))*.8+t*1.15);
  h+=.12*sin(dot(x,vec2(.2,1.))*1.5+t*1.6);
  h+=.25*fbm3(x*.35+vec2(t*.12,t*.08));
  h+=.08*vn(x*1.8+vec2(-t*.5,t*.3));
  return h;
}
vec3 scene(vec2 p,float t){
  vec3 d=normalize(vec3(p.x,p.y-.02,1.2));
  if(d.y>0.)return skyM(d,t);
  float H=3.;
  float dist=H/(-d.y);
  vec3 P=d*dist;
  vec2 x=P.xz;
  float e=.06+dist*.004;
  float h0=wav(x,t),hx=wav(x+vec2(e,0.),t),hz=wav(x+vec2(0.,e),t);
  vec3 n=normalize(vec3(-(hx-h0)/e,1.,-(hz-h0)/e)*vec3(1.,1.6,1.));
  n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(30.,160.,dist)));
  vec3 r=reflect(d,n);r.y=abs(r.y);
  float fr=.02+.98*pow(1.-max(dot(n,-d),0.),5.);
  vec3 c=vec3(.004,.012,.022)+skyM(r,t)*fr*1.2;
  vec3 md=normalize(MD);
  float sp=pow(max(dot(r,md),0.),900.)*35.+pow(max(dot(r,md),0.),90.)*.6;
  c+=vec3(1.,.95,.85)*sp*smoothstep(260.,20.,dist);
  c=mix(c,vec3(.05,.07,.12),smoothstep(60.,260.,dist)*.9);
  return c;
}`;

/* 🏜️ نار المخيم بالصحراء */
const CAMP = `
vec3 scene(vec2 p,float t){
  float F=flick(t);
  vec3 c=mix(vec3(.03,.04,.09),vec3(.004,.006,.02),smoothstep(-.1,.5,p.y));
  vec2 mw=vec2(p.x*.85+p.y*.55,p.y*.85-p.x*.55);
  float band=exp(-pow(mw.y/.13,2.));
  float dust=fbm(mw*vec2(3.,9.)+2.);
  c+=vec3(.2,.18,.25)*band*smoothstep(.35,.8,dust)*.5+vec3(.05,.04,.06)*band;
  c-=vec3(.03)*band*smoothstep(.55,.75,fbm(mw*vec2(6.,18.)));
  for(int L=0;L<2;L++){float fl=float(L);vec2 sg=p*(110.+fl*80.),si=floor(sg);float sr=h21(si+fl*9.);float thr=.975-band*.04;
    if(sr>thr){c+=vec3(.9,.92,1.)*smoothstep(.4,.0,length(fract(sg)-.5))*(sr-thr)*28.*(.7+.3*sin(t*(1.+sr*2.)+sr*80.));}}
  float d1=-.12+.07*sin(p.x*1.6+.5)+.03*fbm(vec2(p.x*2.,1.));
  float d2=-.24+.05*sin(p.x*2.3+2.)+.02*fbm(vec2(p.x*3.,5.));
  vec2 fc=vec2(.05,-.36);
  float dl=length((p-fc)*vec2(.7,1.));
  vec3 fire=vec3(1.,.45,.15)*F*(.02/(.015+dl*dl*2.2));
  if(p.y<d1){float rp=.5+.5*sin((p.x*40.+p.y*90.)+fbm(p*8.)*3.);c=vec3(.03,.032,.05)*(.92+.08*rp)+fire*.45*vec3(.9,.7,.5);}
  if(p.y<d2){float rp=.5+.5*sin((p.x*60.-p.y*120.)+fbm(p*10.)*3.);c=vec3(.045,.04,.05)*(.9+.1*rp)+fire*vec3(.95,.72,.5)*(.85+.15*rp);}
  vec2 q=(p-fc)*vec2(2.6,2.4);
  float dlg=min(sdSeg(q,vec2(-.32,-.05),vec2(.3,.03)),sdSeg(q,vec2(.3,-.06),vec2(-.28,.04)))-.05;
  if(dlg<0.){float g=fbm(q*vec2(20.,40.));c=mix(vec3(.04,.025,.015),vec3(.18,.1,.05),g)*(.4+fire.r*1.5)+heat(smoothstep(.62,.75,fbm(q*vec2(28.,60.)+2.))*F)*.9;}
  float f=flame(q-vec2(0.,.02),t,2.);
  c+=heat(f)*1.2;
  c+=vec3(1.,.55,.2)*sparks((p-fc-vec2(0.,.03))*vec2(1.6,1.),t,.25)*1.4;
  return c;
}`;

/* ❄️ كوخ في الثلج */
const SNOW = `
float flakes(vec2 p,float t,float sc,float sp,float sz){
  vec2 g=p*sc; g.y+=t*sp; g.x+=sin(g.y*.35+t*.4)*.6;
  vec2 id=floor(g),f=fract(g)-.5; vec2 r=h22(id);
  if(r.x<.45)return 0.;
  vec2 c=(r-.5)*.6+vec2(.18*sin(t*1.1+r.y*20.),0.);
  return smoothstep(sz*(.55+.45*r.y),0.,length(f-c));
}
float pine(vec2 q,float H,float W,out float sn){
  sn=0.; if(q.y<0.||q.y>H)return 0.;
  float t=q.y/H,u=fract(t*4.5);
  float w=W*(1.-t)*(.58+.42*(1.-u))+W*.03;
  float m=smoothstep(.002,-.002,abs(q.x)-w);
  float e=w-abs(q.x);
  sn=m*(smoothstep(.016*H,.0,e)*.7+smoothstep(.6,.95,1.-u)*.0+step(u,.18)*.55)*(.6+.4*h21(floor(q*300.)));
  return m;
}
vec3 forestRow(vec2 p,float base,float cw,float H,float W,float seed,vec3 tc,vec3 sc,vec3 col){
  float id0=floor(p.x/cw);
  for(int i=-1;i<=1;i++){
    float id=id0+float(i); float r=h11(id*1.31+seed);
    if(r<.25)continue;
    float x=(id+.5+(r-.5)*.6)*cw; float hh=H*(.65+.6*h11(id*7.1+seed));
    float sn; float m=pine(p-vec2(x,base+.01*sin(id)),hh,W*(.8+.4*r),sn);
    col=mix(col,mix(tc,sc,clamp(sn,0.,1.)),m);
  }
  return col;
}
vec3 scene(vec2 p,float t){
  float F=flick(t);
  vec3 c=mix(vec3(.05,.08,.17),vec3(.01,.015,.05),smoothstep(-.2,.5,p.y));
  vec2 md=p-vec2(-.55,.33); float ml=length(md);
  c+=vec3(.35,.4,.55)*.12/(1.+ml*ml*40.)+vec3(.9,.92,1.)*smoothstep(.034,.03,ml);
  vec2 sg=p*95.,si=floor(sg);float sr=h21(si);
  if(sr>.986&&ml>.06)c+=vec3(.8)*smoothstep(.35,0.,length(fract(sg)-.5))*(sr-.986)*60.*(.7+.3*sin(t+sr*50.));
  /* تلال بعيدة */
  float hy=-.02+.06*fbm3(vec2(p.x*1.4,2.))+.03*sin(p.x*2.+1.);
  if(p.y<hy)c=mix(vec3(.18,.22,.34),vec3(.1,.13,.22),smoothstep(hy,hy-.15,p.y));
  c=forestRow(p,hy-.05,.07,.16,.035,3.,vec3(.06,.09,.15),vec3(.3,.36,.5),c);
  c=mix(c,vec3(.12,.15,.25),.35*smoothstep(hy+.05,hy-.1,p.y));
  float gy=-.2+.025*sin(p.x*3.1)+.015*fbm3(vec2(p.x*4.,7.));
  c=forestRow(p,gy-.02,.12,.3,.06,9.,vec3(.02,.04,.07),vec3(.45,.52,.68),c);
  /* الأرض والثلج */
  vec2 cab=vec2(.2,gy-.015);
  vec2 wl1=vec2(cab.x-.075,cab.y+.075),wl2=vec2(cab.x+.075,cab.y+.075);
  if(p.y<gy){
    float sh=.75+.25*fbm(p*vec2(6.,18.));
    c=vec3(.42,.48,.64)*sh*mix(1.,.7,smoothstep(gy,gy-.3,p.y));
    float l=exp(-pow((p.x-wl1.x)*5.,2.)-pow((p.y-gy+.06)*12.,2.))+exp(-pow((p.x-wl2.x)*5.,2.)-pow((p.y-gy+.06)*12.,2.));
    c+=vec3(1.,.55,.22)*l*.45*F;
    c+=vec3(.9,.95,1.)*step(.996,h21(floor(p*vec2(260.,500.))))*.4;
  }
  /* الكوخ */
  vec2 q=p-cab;
  float body=step(abs(q.x),.15)*step(0.,q.y)*step(q.y,.14);
  float roofY=.14+(.19-abs(q.x))*.62;
  float roof=step(abs(q.x),.19)*step(.13,q.y)*step(q.y,roofY);
  float snowR=step(abs(q.x),.195)*step(roofY-.02,q.y)*step(q.y,roofY+.012-.01*fbm3(vec2(q.x*40.,1.)));
  float chim=step(abs(q.x-.1),.018)*step(.14,q.y)*step(q.y,.27);
  if(body>0.){
    float logs=.6+.4*smoothstep(.3,.5,abs(fract(q.y*55.)-.5)*2.);
    c=vec3(.13,.07,.04)*logs*(.6+.4*fbm(q*vec2(8.,60.)));
    c+=vec3(1.,.5,.2)*.06*F;
  }
  if(roof>0.)c=vec3(.06,.04,.03);
  if(chim>0.)c=vec3(.1,.06,.05)*(.7+.3*step(.5,fract(q.y*60.)));
  c=mix(c,vec3(.75,.8,.95),snowR+step(abs(q.x-.1),.022)*step(.27,q.y)*step(q.y,.282));
  /* الشبابيك المنوّرة */
  for(int k=0;k<2;k++){
    vec2 wc=k==0?wl1:wl2; vec2 wq=p-wc;
    float wm=step(abs(wq.x),.032)*step(abs(wq.y),.03);
    float mull=step(abs(wq.x),.003)+step(abs(wq.y),.003);
    vec3 inside=vec3(1.,.62,.28)*(1.1+.25*sin(t*3.+float(k)))*F*(.85+.15*vn(wq*80.+t));
    c=mix(c,mix(inside,vec3(.08,.05,.03),clamp(mull,0.,1.)),wm);
    c+=vec3(1.,.55,.2)*.05*F/(1.+dot(wq,wq)*900.);
    c=mix(c,vec3(.8,.85,.98),step(abs(wq.x),.036)*step(abs(wq.y+.033),.005));
  }
  float door=step(abs(q.x),.022)*step(0.,q.y)*step(q.y,.075);
  c=mix(c,vec3(.07,.04,.02),door);
  /* دخان المدخنة */
  vec2 sq=p-vec2(cab.x+.1,cab.y+.285);
  if(sq.y>0.){
    float drift=sq.x-sq.y*.5-.04*sin(sq.y*6.-t*.5);
    float wdt=.02+sq.y*.25;
    float n=fbm(vec2(sq.x*9.,sq.y*6.-t*.35));
    float sm=smoothstep(wdt,0.,abs(drift))*smoothstep(.0,.03,sq.y)*smoothstep(.45,.05,sq.y)*smoothstep(.3,.7,n);
    c=mix(c,vec3(.35,.38,.48),sm*.55);
  }
  /* ثلج يتساقط */
  c+=vec3(.85,.9,1.)*(flakes(p,t,9.,.7,.1)*.9+flakes(p+3.,t,16.,.45,.12)*.55+flakes(p+7.,t,30.,.28,.13)*.3);
  return c;
}`;

/* 🌲 غابة المطر */
const FOREST = `
vec3 scene(vec2 p,float t){
  vec3 fog=mix(vec3(.08,.16,.13),vec3(.26,.38,.32),smoothstep(-.45,.5,p.y));
  fog+=vec3(.12,.15,.12)*exp(-pow(p.x*1.6,2.)-pow((p.y-.25)*2.2,2.));
  vec3 c=fog;
  float ray=pow(vn(vec2((p.x+p.y*.6)*6.,t*.03)),3.)*smoothstep(-.4,.5,p.y);
  for(int i=0;i<5;i++){
    float fi=float(i),k=(fi+1.)/5.;
    vec3 lc=mix(fog,vec3(.012,.028,.024),pow(k,1.3));
    float gl=-.2-fi*.05+.025*fbm3(vec2(p.x*2.+fi*3.,fi));
    float cw=.1+fi*.06;
    float id0=floor(p.x/cw);
    for(int j=-1;j<=1;j++){
      float id=id0+float(j),r=h11(id*1.7+fi*13.);
      if(r<.3)continue;
      float x=(id+.5+(r-.5)*.5)*cw;
      float tw=(.005+fi*.008)*(.7+.6*h11(id*3.3+fi));
      float up=max(p.y-gl,0.);
      tw*=1.+.9*exp(-up*30.)-.12*up;
      float d=abs(p.x-x);
      float m=smoothstep(tw,tw-.0015-fi*.0012,d)*step(gl-.02,p.y);
      float shade=.8+.35*smoothstep(-tw,tw,p.x-x)*k+.15*(fbm3(vec2((p.x-x)/tw*1.5,p.y*25.))-.5)*k;
      c=mix(c,lc*shade,m);
    }
    float bush=gl+.03+.035*fbm3(vec2(p.x*(5.+fi*2.)+fi*7.,fi*2.))+.012*sin(p.x*(17.+fi*5.)+fi);
    c=mix(c,lc*(.85+.15*fbm3(p*vec2(30.,30.)+fi)),smoothstep(.003,-.003,p.y-bush));
    if(i==1)c+=vec3(.55,.7,.5)*ray*.24;
    if(i==3)c+=vec3(.5,.62,.5)*ray*.08;
  }
  float lf=fbm(p*vec2(9.,11.)+vec2(.0,.01*sin(t*.3)));
  float lf2=fbm(p*vec2(7.,9.)+vec2(3.,.008*sin(t*.35)))+fbm3(p*vec2(22.,26.)+5.)*.35;
  float cm=smoothstep(.6,.64,lf2*.85+(p.y-.33+.04*sin(p.x*3.))*3.2);
  c=mix(c,vec3(.015,.04,.03)*(.8+.5*lf),cm);
  /* بركة ودوائر المطر */
  float py=-.42+.008*sin(p.x*3.);
  if(p.y<py){
    vec2 rq=vec2(p.x,(p.y-py)*4.);
    vec2 g=rq*7.,id=floor(g),f=fract(g)-.5;
    float rip=0.;
    for(int j=0;j<2;j++){
      vec2 r=h22(id+float(j)*5.3);
      float ph=fract(t*(.45+.3*r.x)+r.y);
      float d=length((f-(r-.5)*.5)*vec2(1.,1.6));
      rip+=smoothstep(.035,.0,abs(d-ph*.45))*(1.-ph)*step(.35,r.x);
    }
    vec2 rp=vec2(p.x+.003*sin(p.y*200.+t*2.),2.*py-p.y);
    vec3 refl=mix(vec3(.09,.15,.14),vec3(.27,.36,.33),smoothstep(-.45,.5,rp.y))*.45;
    c=mix(c*.4,refl,.75)+vec3(.35,.45,.4)*rip*.3;
  }
  /* خيوط المطر */
  float rn=0.;
  for(int L=0;L<3;L++){
    float fl=float(L),sc=55.+fl*45.;
    vec2 q=vec2(p.x+p.y*.08,p.y);
    float col=floor(q.x*sc),r=h11(col+fl*31.);
    float lx=fract(q.x*sc)-.5;
    float y=q.y*(1.3+fl*.6)+t*(1.6+r*.8+fl*.4)+r*10.;
    float seg=fract(y),sid=floor(y);
    float on=step(.55,h11(sid*1.7+col*.37+fl));
    rn+=smoothstep(.08,.0,abs(lx-(r-.5)*.6))*smoothstep(.0,.08,seg)*smoothstep(.32,.1,seg)*on*(.5-fl*.13);
  }
  c+=vec3(.6,.7,.66)*rn*.3;
  return c;
}`;

/* 🕯️ شموع */
const CANDLE = `
vec3 candle(vec2 p,vec2 b,float h,float w,float t,float s,inout vec3 c,float F){
  vec2 q=p-b;
  float top=h+.006*sin(q.x/w*3.+s);
  float body=smoothstep(w,w-.003,abs(q.x))*step(0.,q.y)*smoothstep(top+.002,top-.002,q.y);
  float sss=exp(-(top-q.y)*14.);
  vec3 wax=vec3(.93,.83,.68)*(.25+.15*smoothstep(-w,w,-q.x))+vec3(1.,.55,.2)*sss*.9*F;
  c=mix(c,wax,body);
  float drip=smoothstep(.004,.0,abs(q.x-w*.6))*step(top-.05-.02*h11(s),q.y)*step(q.y,top)*body;
  c+=vec3(.08,.06,.04)*drip;
  vec2 fq=q-vec2(0.,top+.012);
  c=mix(c,vec3(.03,.02,.01),smoothstep(.0025,.0,abs(fq.x))*step(-.012,fq.y)*step(fq.y,.004));
  float sway=.006*sin(t*1.7+s)+.004*sin(t*4.3+s*2.)+.003*(vn(vec2(t*3.,s))-.5);
  vec2 f=fq-vec2(sway*clamp(fq.y/.05,0.,1.),.0);
  float fy=f.y/.055;
  float fw=.014*sqrt(max(0.,fy+.15))*(1.-smoothstep(.3,1.,fy))*(1.+.06*sin(t*9.+s));
  float d=abs(f.x)/max(fw,.0005);
  float fm=smoothstep(1.,.6,d)*step(-.12,fy)*step(fy,1.);
  vec3 fc=mix(vec3(1.,.5,.12),vec3(1.,.9,.65),smoothstep(.9,.2,d)*smoothstep(.95,.3,fy));
  fc=mix(fc,vec3(.25,.35,.9),smoothstep(.15,-.08,fy)*smoothstep(.2,.6,d)*.6);
  c=mix(c,fc*1.6,fm);
  float gl=length((p-b-vec2(0.,top+.035))*vec2(1.,.8));
  return vec3(1.,.55,.2)*F*.012/(.004+gl*gl);
}
vec3 scene(vec2 p,float t){
  float F=flick(t*1.3);
  vec3 c=vec3(.025,.015,.012);
  for(int L=0;L<2;L++){
    vec2 g=p*(5.+float(L)*4.)+vec2(float(L)*7.,0.); vec2 id=floor(g),f=fract(g)-.5; vec2 r=h22(id);
    if(r.x>.6&&p.y>-.15){float d=length(f-(r-.5)*.4);c+=vec3(1.,.6,.3)*smoothstep(.3,.24,d)*.05*(.6+.4*sin(t*.5+r.y*30.))/(1.+float(L));}
  }
  float ty=-.22;
  vec3 glow=vec3(0.);
  vec3 cc=c;
  glow+=candle(p,vec2(-.24,ty),.2,.045,t,1.,cc,F);
  glow+=candle(p,vec2(.02,ty),.3,.05,t,4.,cc,F);
  glow+=candle(p,vec2(.25,ty),.13,.04,t,7.,cc,F);
  c=cc+glow*.6;
  if(p.y<ty){
    float wood=fbm(vec2(p.x*3.,p.y*40.));
    vec3 tb=vec3(.12,.06,.03)*(.6+.5*wood);
    tb*=.2+glow.r*1.2;
    vec2 rp=vec2(p.x,2.*ty-p.y);
    vec3 rc=vec3(0.);vec3 dummy=vec3(0.);
    float refl=smoothstep(ty-.15,ty,p.y);
    c=tb+glow*.25*refl+vec3(1.,.6,.25)*.25*refl*F*exp(-pow((p.x-.02)*4.,2.))*smoothstep(ty-.08,ty,p.y);
  }
  return c;
}`;

/* 🫧 تحت البحر */
const DEEP = `
vec3 scene(vec2 p,float t){
  vec3 c=mix(vec3(.0,.05,.1),vec3(.02,.28,.42),smoothstep(-.5,.55,p.y));
  float rays=0.;
  for(int i=0;i<2;i++){float fi=float(i);rays+=pow(vn(vec2((p.x-p.y*.25)*(6.+fi*5.)+fi*3.,t*.08+fi)),3.);}
  c+=vec3(.25,.55,.6)*rays*smoothstep(-.4,.5,p.y)*.35;
  float sy=-.3+.04*sin(p.x*2.3)+.03*fbm3(vec2(p.x*3.,1.));
  /* عشب البحر: أشرطة تتمايل */
  for(int L=0;L<2;L++){
    float fl=float(L),cw=.11-fl*.03;
    float id0=floor(p.x/cw);
    for(int j=-1;j<=1;j++){
      float id=id0+float(j),r=h11(id*2.1+fl*9.);
      if(r<.35)continue;
      float x0=(id+.5+(r-.5)*.5)*cw;
      float hh=.22+.35*h11(id*5.7+fl)*(1.-fl*.3);
      float y=p.y-sy+.01; if(y<0.||y>hh)continue;
      float u=y/hh;
      float xc=x0+.035*u*u*sin(t*.55+id*1.3+u*3.)+.012*u*sin(t*1.1+id+u*7.);
      float w=(.016-fl*.004)*(1.-u*.55)*(1.+.25*sin(u*40.+id));
      float m=smoothstep(w,w-.002,abs(p.x-xc));
      vec3 kc=mix(vec3(.03,.16,.12),vec3(.08,.3,.2),u)*(1.-fl*.45)*(.75+.25*smoothstep(-w,w,p.x-xc));
      c=mix(c,kc,m*(.75+fl*.2));
    }
  }
  /* صخور */
  float rk=-.33+.05*exp(-pow((p.x+.45)*7.,2.))+.08*exp(-pow((p.x-.52)*5.,2.))+.02*fbm3(vec2(p.x*9.,3.));
  if(p.y<rk&&p.y>sy-.08)c=mix(c,vec3(.02,.07,.09)*(.7+.4*fbm(p*14.)),.9);
  if(p.y<sy){
    vec2 q=p*vec2(5.,9.);
    float v=vn(q+vec2(t*.25,t*.1))+vn(q*1.6-vec2(t*.18,-t*.12));
    float ca=pow(1.-abs(v-1.),7.);
    c=vec3(.08,.2,.24)*(.7+.3*fbm(p*20.))+vec3(.3,.6,.6)*ca*.5*smoothstep(sy-.3,sy,p.y);
    c*=mix(.5,1.,smoothstep(-.6,sy,p.y));
  }
  /* ذرات تسبح */
  vec2 g=p*22.+vec2(t*.05,t*.03); vec2 id=floor(g),f=fract(g)-.5; vec2 r=h22(id);
  if(r.x>.82)c+=vec3(.5,.75,.8)*smoothstep(.12,0.,length(f-(r-.5)*.6))*.3;
  /* فقاعات تطلع */
  for(int L=0;L<2;L++){
    float fl=float(L),sc=7.+fl*6.;
    vec2 bq=vec2(p.x*sc,p.y*sc-t*(.8+fl*.4)*sc*.12);
    vec2 bid=floor(bq),bf=fract(bq)-.5; vec2 br=h22(bid+fl*11.);
    if(br.x>.86){
      vec2 cc=vec2((br.y-.5)*.5+.12*sin(t*2.+br.x*40.+bq.y),0.);
      float rad=.08+.1*br.y;
      float d=length(bf-cc);
      float ring=smoothstep(rad,rad*.75,d)*(1.-smoothstep(rad*.8,rad*.2,d)*.7);
      float hl=smoothstep(rad*.4,0.,length(bf-cc-vec2(-.3,.3)*rad));
      c+=vec3(.6,.85,.95)*(ring*.35+hl*.5)*(1.-fl*.3);
    }
  }
  return c;
}`;

/* ☕ قهوة والمطر */
const COFFEE = `
float sdRB(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec3 win(vec2 p,float t){
  vec3 c=mix(vec3(.025,.03,.07),vec3(.05,.055,.11),smoothstep(.5,-.2,p.y));
  for(int L=0;L<2;L++){
    float fl=float(L),cs=.2-fl*.08;
    vec2 g=p/cs,i0=floor(g);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 id=i0+vec2(float(i),float(j)); vec2 r=h22(id+fl*17.);
      if(r.x<.58)continue;
      vec2 c0=(id+.2+.6*r)*cs; float rad=cs*(.22+.26*h21(id+2.));
      float d=length(p-c0);
      float disc=smoothstep(rad,rad*.7,d);
      vec3 lc=r.y>.45?vec3(1.,.6,.28):vec3(.4,.55,1.);
      c+=lc*disc*(.07+.06*h21(id+5.))*(.85+.15*sin(t*.5+r.x*30.));
    }
  }
  vec2 g=p*vec2(26.,1.); float col=floor(g.x); float r=h11(col);
  float y=fract(p.y*.5+t*(.04+.06*r)+r*9.);
  float lx=fract(g.x)-.5;
  c+=vec3(.5,.55,.7)*.06*smoothstep(.1,0.,abs(lx-(r-.5)*.5))*smoothstep(.0,.1,y)*smoothstep(.5,.1,y)*step(.6,r);
  vec2 dg=p*vec2(11.,7.)+vec2(0.,t*.03); vec2 di=floor(dg),df=fract(dg)-.5; vec2 dr=h22(di);
  float dd=length((df-(dr-.5)*.6)*vec2(1.,.8));
  c+=vec3(.7,.75,.9)*.08*smoothstep(.09,.06,dd)*step(.55,dr.x)*(.6+.4*smoothstep(.0,-.05,df.y-(dr.y-.5)*.6));
  return c;
}
vec3 scene(vec2 p,float t){
  float F=flick(t*.6);
  vec2 lamp=vec2(-.5,.08);
  float ll=exp(-dot(p-lamp,p-lamp)*1.6)*1.25;
  float ty=-.24;
  vec3 c=win(p,t);
  float frm=smoothstep(.006,.0,abs(p.x+.36)-.012);
  c=mix(c,vec3(.06,.035,.02)*(.4+ll),frm);
  c+=vec3(1.,.55,.22)*ll*.1*F;
  vec2 q=p-vec2(.03,ty);
  if(p.y<ty){
    float wd=fbm(vec2(p.x*2.5,p.y*38.)+vec2(0.,fbm3(p*vec2(3.,8.))*2.));
    vec3 tb=mix(vec3(.12,.06,.03),vec3(.3,.16,.08),wd);
    float lp=exp(-dot((p-vec2(-.2,ty-.05))*vec2(1.,3.),(p-vec2(-.2,ty-.05))*vec2(1.,3.))*2.);
    tb*=.3+lp*1.2*F;
    float sh=smoothstep(.0,.05,length((q-vec2(.09,-.012))*vec2(1.,5.))-.12);
    tb*=mix(.35,1.,sh);
    c=tb;
    float refl=exp(-pow((p.x-.05)*6.,2.))*smoothstep(ty-.12,ty,p.y);
    c+=vec3(.9,.7,.5)*refl*.06;
  }
  float body=sdRB(q-vec2(0.,.11),vec2(.105,.11),.025);
  float hd=abs(length((q-vec2(.118,.115))*vec2(1.,.85))-.052)-.013;
  hd=max(hd,-(q.x-.095));
  float rim=length((q-vec2(0.,.22))*vec2(1.,4.4))-.105;
  float u=clamp(q.x/.105,-1.,1.);
  float lam=clamp(.55-.6*u+.35*sqrt(1.-u*u),0.,1.3);
  vec3 cer=vec3(.86,.82,.75);
  if(hd<0.){float hu=clamp((q.x-.118)/.06,-1.,1.);c=cer*(.18+.5*clamp(.4-hu*.5,0.,1.)*(.4+ll))*vec3(1.,.9,.8);}
  if(body<0.){
    vec3 m=cer*(.1+.7*lam*(.3+ll*1.1))*vec3(1.,.88,.74);
    m+=vec3(1.,.9,.8)*smoothstep(.14,.0,abs(u+.55))*.18*(.5+ll);
    m*=1.-.25*smoothstep(.06,.0,q.y);
    c=m;
  }
  if(rim<0.){
    float inner=length((q-vec2(0.,.22))*vec2(1.,4.4))-.092;
    vec3 rc=cer*(.25+.4*ll);
    float cof=smoothstep(.002,-.002,inner);
    vec3 cc=vec3(.12,.06,.03)+vec3(.35,.2,.1)*smoothstep(.02,-.04,inner)*.4;
    cc+=vec3(1.,.85,.6)*.25*smoothstep(.02,.0,length((q-vec2(-.04,.225))*vec2(1.,4.))-.012);
    c=mix(rc,cc,cof);
  }
  /* بخار */
  vec2 sq=q-vec2(0.,.23);
  if(sq.y>0.){
    float st=0.;
    for(int i=0;i<3;i++){
      float fi=float(i);
      float x=(fi-1.)*.032+.03*sin(sq.y*9.-t*.7+fi*2.1)+.05*(fbm3(vec2(sq.y*3.-t*.25,fi*4.))-.5)*smoothstep(.0,.3,sq.y);
      float w=.008+sq.y*.09;
      float n=fbm(vec2(sq.x*14.+fi*3.,sq.y*7.-t*.6+fi));
      st+=smoothstep(w,0.,abs(sq.x-x))*smoothstep(.0,.04,sq.y)*smoothstep(.45,.05,sq.y)*smoothstep(.35,.65,n);
    }
    c+=vec3(.9,.88,.92)*st*(.18+.2*ll);
  }
  return c;
}`;

const TAIL = `
void main(){
  vec2 uv=gl_FragCoord.xy/R;
  /* الجوال بالطول: نبعّد الكاميرا شوي عشان المشهد ما ينقص من الجنبين */
  vec2 p=(gl_FragCoord.xy-.5*R)/min(R.y,R.x*1.85);
  vec3 c=scene(p,T);
  gl_FragColor=vec4(grade(c,uv),1.);
}`;

export const LIVE = [
  { id: 'fire', n: 'المدفأة', e: '🔥', d: 'حطب يحترق وجمر يتوهّج، ومطر برّا', src: FIRE, mix: { fire: 62, rain: 22 } },
  { id: 'rain', n: 'مطر على شبّاك الكوخ', e: '🌧️', d: 'قطرات على الزجاج وأضواء بعيدة، ودفا النار جوّا', src: RAIN, mix: { window: 65, fire: 22 } },
  { id: 'aurora', n: 'الشفق فوق البحيرة', e: '🌌', d: 'أنوار الشمال تتمايل فوق الجبال والماء', src: AURORA, mix: { r_strings: 50, wind: 18 } },
  { id: 'moon', n: 'بحر القمر', e: '🌊', d: 'أمواج هادية وطريق القمر على الماء', src: MOON, mix: { waves: 65, r_harp: 28 } },
  { id: 'camp', n: 'نار المخيم بالصحراء', e: '🏜️', d: 'نار صغيرة تحت درب التبّانة بين الطعوس', src: CAMP, mix: { fire: 45, desert: 40, r_maqam: 25 } },
  { id: 'snow', n: 'كوخ في الثلج', e: '❄️', d: 'ثلج يتساقط وشبابيك دافئة ودخان المدخنة', src: SNOW, mix: { blizzard: 30, fire: 35 } },
  { id: 'forest', n: 'غابة المطر', e: '🌲', d: 'مطر بين الأشجار والضباب، ودوائر على البركة', src: FOREST, mix: { rain: 60, leaves: 22 } },
  { id: 'candle', n: 'شموع هادية', e: '🕯️', d: 'ثلاث شموع تتراقص بالظلام', src: CANDLE, mix: { r_piano: 50, brown: 18 } },
  { id: 'deep', n: 'تحت البحر', e: '🫧', d: 'أشعة وفقاعات وأعشاب تتمايل', src: DEEP, mix: { under: 60, r_bells: 22 } },
  { id: 'coffee', n: 'قهوة والمطر', e: '☕', d: 'كوب دافي وبخار، ومطر على الشبّاك', src: COFFEE, mix: { r_piano: 45, window: 40 } },
];


const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

/* ---------- الدقة ---------- */
/* بكسلات الشاشة (العرض × الطول). «تلقائي» يوقف عند 4K، و8K (بلس) يرسم أكثر من دقة الشاشة ويصغّرها: حدّة أعلى */
export const QUALITY = [
  { id: 'auto', n: 'تلقائي', px: 8.3e6, start: 0 },
  { id: 'hd', n: 'HD', px: 2.1e6, start: 1 },
  { id: '4k', n: '4K', px: 8.3e6, start: 1 },
  { id: '8k', n: '8K', px: 33.2e6, start: 1, plus: true },
];
const CFG_KEY = 'rawqan_live_cfg';
const cfg = (() => { const d = { q: 'auto', warm: 0, bright: 1, speed: 1, clock: true }; try { Object.assign(d, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); } catch (e) { /* */ } return d; })();
const saveCfg = () => { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) { /* */ } };
export const liveCfg = cfg;

/* ---------- الرسّام ---------- */
class Painter {
  /* o.fixed: دقة ثابتة نسبةً لحجم العنصر (للخلفية الحيّة)، o.px: أقصى بكسلات */
  constructor(canvas, o = {}) {
    this.c = canvas; this.o = { px: 8.3e6, start: 0, fixed: 0, ...o };
    const opt = { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: o.fixed ? 'low-power' : 'high-performance' };
    this.gl = canvas.getContext('webgl', opt) || canvas.getContext('experimental-webgl', opt);
    if (!this.gl) throw new Error('webgl');
    const gl = this.gl; const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const vp = gl.getParameter(gl.MAX_VIEWPORT_DIMS) || [4096, 4096]; this.maxDim = Math.min(vp[0], vp[1], gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096);
    this.progs = {}; this.scale = 0; this.maxScale = 1; this.ft = []; this.t = Math.random() * 400; this.G = [0, 1, 1];
  }
  prog(sc) {
    if (this.progs[sc.id]) return this.progs[sc.id];
    const gl = this.gl;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(sc.id + ': ' + gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + GL_FN + GRADE + sc.src + TAIL)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(sc.id + ': ' + gl.getProgramInfoLog(p));
    const o = { p, R: gl.getUniformLocation(p, 'R'), T: gl.getUniformLocation(p, 'T'), G: gl.getUniformLocation(p, 'G') }; this.progs[sc.id] = o; return o;
  }
  quality(q) { this.o.px = q.px; this.o.start = q.start; this.size(true); }
  /* الدقة: «تلقائي» يبدأ ١٠٨٠p ويرتفع لو الجهاز يلحق ٣٠ صورة بالثانية. لو اخترت دقة، يبدأ فيها، وينزل بس لو الجهاز ما يلحق */
  size(force) {
    const cw = this.c.clientWidth || 1, ch = this.c.clientHeight || 1;
    let w, h;
    if (this.o.fixed) { w = Math.max(48, Math.round(cw * this.o.fixed)); h = Math.max(48, Math.round(ch * this.o.fixed)); }
    else {
      const dpr = Math.min(window.devicePixelRatio || 1, 3), W = cw * dpr, H = ch * dpr, full = W * H;
      const cap = Math.min(2, Math.sqrt(this.o.px / full), this.maxDim / Math.max(W, H));
      if (!this.scale || force) { this.maxScale = cap; this.scale = this.o.start ? cap : Math.min(cap, Math.sqrt(2.1e6 / full)); }
      this.scale = Math.min(this.scale, this.maxScale);
      w = Math.max(160, Math.round(W * this.scale)); h = Math.max(90, Math.round(H * this.scale));
    }
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
  }
  /* نقيس الوقت بين الصور: لو ما يلحق ٣٠ صورة بالثانية نخفّف الدقة، ولو مرتاح نرفعها. وما نرجع نرفع فوق مستوى سبق وتعب فيه */
  adapt(dt) {
    if (this.o.fixed) return;
    this.ft.push(dt); if (this.ft.length < 24) return; const a = this.ft.slice().sort((x, y) => x - y)[12]; this.ft = [];
    const old = this.scale;
    if (a > 44 && this.scale > .3) { this.maxScale = Math.max(.3, this.scale * .97); this.scale = Math.max(.3, this.scale * .8); }
    else if (a < 37 && this.scale < this.maxScale) this.scale = Math.min(this.maxScale, this.scale * 1.15);
    if (old !== this.scale) this.size();
  }
  /* الوقت يمشي بسرعة الحركة اللي تختارها، وما يقفز لو غيّرتها */
  step(dt, speed) { this.t += Math.min(dt, 200) / 1000 * speed; }
  draw(sc, t = this.t) {
    const gl = this.gl, P = this.prog(sc); this.size();
    gl.viewport(0, 0, this.c.width, this.c.height); gl.useProgram(P.p);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(P.R, this.c.width, this.c.height); gl.uniform3f(P.G, this.G[0], this.G[1], this.G[2]);
    /* الوقت يرجع كل ٥٠ دقيقة تقريباً عشان دقة الأرقام بكرت الشاشة ما تخرب الرسم بعد ساعات */
    gl.uniform1f(P.T, t % 3000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* ---------- 🌌 الخلفية الحيّة للتطبيق: نفس المشهد بدقة صغيرة جداً (ناعمة وحالمة) وبطيء، فما يتعب الجوال ---------- */
/* صورة ثابتة من الفيديو نفسه (1920×1080): غلاف للفيديو، وخلفية الرئيسية على التلفزيون */
const POSTER = (id) => '/rawqan/live/vid/' + id + '.webp?v=' + VID_V;
/* كرت شاشة ضعيف؟ (تلفزيون، أو بدون دقة حساب عالية، أو بدون WebGL أصلاً) */
function weakGPU() {
  if (isTV()) return true;
  try { const c = document.createElement('canvas'), g = c.getContext('webgl'); if (!g) return true; const f = g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT), w = !f || f.precision < 20; const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return w; } catch (e) { return false; }
}
export function ambient(canvas) {
  /* على الكرت الضعيف: الخلفية صورة ثابتة من المشهد (بدون رسم حي يطلع مربّعات ويثقّل الشاشة) */
  if (weakGPU()) {
    let id = LIVE[0].id; const put = () => { canvas.style.background = '#05060f url("' + POSTER(id) + '") center/cover no-repeat'; };
    put(); return { ok: true, still: true, set(x) { if (LIVE.some((s) => s.id === x)) { id = x; put(); } }, start() {}, stop() {} };
  }
  let P = null; try { P = new Painter(canvas, { fixed: .2 }); } catch (e) { return { set() {}, start() {}, stop() {}, ok: false }; }
  let id = LIVE[0].id, run = false, raf = 0, last = 0;
  const frame = (now) => {
    if (!run) return; raf = requestAnimationFrame(frame);
    if (now - last < 66) return; const dt = last ? now - last : 66; last = now;
    P.step(dt, .55); try { P.draw(LIVE.find((s) => s.id === id) || LIVE[0]); } catch (e) { run = false; }
  };
  return {
    ok: true,
    set(x) { if (LIVE.some((s) => s.id === x)) id = x; if (!run) try { P.draw(LIVE.find((s) => s.id === id)); } catch (e) { /* */ } },
    start() { if (run) return; run = true; last = 0; raf = requestAnimationFrame(frame); },
    stop() { run = false; cancelAnimationFrame(raf); },
  };
}

/* ---------- شاشة المشهد ---------- */
let el = null, painter = null, cur = 0, raf = 0, last = 0, hideT = 0, hooks = null, on = false, held = false, lock = null;
export const isLiveOn = () => on;
/* ---------- 🎬 وضع الفيديو (للتلفزيون والأجهزة الضعيفة) ----------
   كرت الشاشة بالتلفزيون ضعيف، بس قطعة فك الفيديو فيه قوية وتشغّل 4K بسهولة.
   فكل مشهد مرسوم عندنا مسبقاً بدقة 4K كحلقة ١٦ ثانية بدون قطع (نفس الرسم بالضبط)، والتلفزيون بس يشغّله.
   HEVC 4K لو الجهاز يشغّله بسلاسة، وإلا H.264 1080p. لو الفيديو خرب نرجع للرسم المباشر. */
/* وين أهم شي بالصورة (لو الشاشة طولية ينقص الفيديو من الجنبين، فنخلي هالنقطة بالنص) */
const FOC = { moon: '74% 50%', coffee: '54% 50%' };
const VID_V = 1;
const VID = (id, k) => '/rawqan/live/vid/' + id + (k === '4k' ? '.4k.mp4' : '.hd.mp4') + '?v=' + VID_V;
let vidOn = false, vidK = 'hd', vidBad = new Set(), vidAuto = false, vidNo4k = false, liveBad = false;
/* 📺 جاي من قائمة التلفزيون (/tv/ يحط ?tv=1 وعلامة بالتبويب): نعامله تلفزيون حتى لو المتصفح ما يقول إنه تلفزيون */
const TV_LINK = (() => { try { return window.parent === window && (/[?&]tv=1\b/.test(location.search) || sessionStorage.getItem('midar_tv') === '1'); } catch (e) { return false; } })();
export const tvLink = () => TV_LINK;
if (TV_LINK) document.documentElement.classList.add('tvlink');
export const isTV = () => { const u = navigator.userAgent || ''; return TV_LINK || /Android TV|GoogleTV|Google TV|\bAFT[A-Z]|BRAVIA|SmartTV|SMART-TV|Smart TV|\bTV Build|Tizen|Web0S|webOS|HbbTV|NetCast|\bTV Bro|MiTV|Chromecast|AndroidTV/i.test(u) || (/Android/.test(u) && !/Mobile/.test(u) && (navigator.maxTouchPoints || 0) === 0 && Math.max(screen.width, screen.height) >= 960); };
const noHighp = () => { try { const g = painter && painter.gl, f = g && g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT); return !f || f.precision < 20; } catch (e) { return false; } };
/* نوع الملف: نسأل الجهاز مرة وحدة هل يشغّل HEVC 4K بسلاسة */
const vidPick = (() => { let p = null; return () => p || (p = (async () => {
  const v = document.createElement('video'), ty = 'video/mp4; codecs="hvc1.1.6.L150.B0"';
  if (!v.canPlayType(ty)) return 'hd';
  try { if (navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) { const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: ty, width: 3840, height: 2160, framerate: 30, bitrate: 6e6 } }); return r.supported && r.smooth ? '4k' : 'hd'; } } catch (e) { /* */ }
  return '4k';
})()); })();
/* هل نشغّل الفيديو؟ «فيديو» = دايماً. «تلقائي» = التلفزيون، أو كرت بدون دقة حساب عالية، أو بدون رسم، أو الرسم تعبان */
const wantVid = () => !vidBad.has(LIVE[cur].id) && (!painter || liveBad || cfg.q === 'vid' || (cfg.q === 'auto' && (isTV() || noHighp() || vidAuto)));
function vidEl() { return el.querySelector('video.lv'); }
async function vidLoad() {
  const v = vidEl(), sc = LIVE[cur]; if (!v) return;
  vidK = vidNo4k ? 'hd' : await vidPick(); if (!vidOn || LIVE[cur] !== sc) return;
  const src = VID(sc.id, vidK); if (v.dataset.src === src) { v.play().catch(() => {}); return; }
  vidQ0 = null; v.dataset.src = src; v.classList.remove('in'); v.style.objectPosition = FOC[sc.id] || '50% 50%'; v.poster = POSTER(sc.id); v.src = src; v.playbackRate = cfg.speed || 1;
  v.play().catch(() => {}); label();
}
/* لصفحة فحص التلفزيون: وش بيختار روقان على هالجهاز؟ */
export async function videoInfo(slow) { const tv = isTV(), weak = weakGPU(); return { tv, weak, pick: tv || weak || slow ? await vidPick() : 'live' }; }
/* بعض التلفزيونات تقول «أقدر 4K» وبعدين تطيّح صور: لو طاح أكثر من ٨٪ ننزل لـ1080p (ونتذكّر للجلسة) */
let vidQ0 = null;
function vidWatch() {
  const v = vidEl(); if (!v || vidK !== '4k' || v.paused || !v.getVideoPlaybackQuality) return;
  const q = v.getVideoPlaybackQuality(); if (!vidQ0 || q.totalVideoFrames < vidQ0.t) { vidQ0 = { t: q.totalVideoFrames, d: q.droppedVideoFrames }; return; }
  const t = q.totalVideoFrames - vidQ0.t, d = q.droppedVideoFrames - vidQ0.d;
  if (t >= 120) { if (d / t > 0.08) { vidNo4k = true; vidK = 'hd'; delete v.dataset.src; vidQ0 = null; vidLoad(); } else vidQ0 = { t: q.totalVideoFrames, d: q.droppedVideoFrames }; }
}
function vidStop() { const v = el && vidEl(); if (!v) return; try { v.pause(); } catch (e) { /* */ } v.removeAttribute('src'); delete v.dataset.src; v.classList.remove('in'); try { v.load(); } catch (e) { /* */ } }
function setMode() {
  const w = on && wantVid(); vidOn = w; el.classList.toggle('vid', w); applyCfg();
  if (w) vidLoad(); else vidStop();
  if (on && !w && !painter && !el.querySelector('.err')) { const d = document.createElement('div'); d.className = 'err'; d.textContent = 'هذا الجهاز ما يدعم الرسم الحي (WebGL) 😕 جرّب متصفح ثاني أو جهاز ثاني'; el.appendChild(d); }
  label();
}
function css() {
  const s = document.createElement('style');
  s.textContent = `
#live{position:fixed;inset:0;z-index:70;background:#000;display:none;cursor:none;touch-action:manipulation;color:#fff}
#live.on{display:block;animation:lvIn .7s cubic-bezier(.2,.8,.2,1)}
@keyframes lvIn{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}
#live canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#live video.lv{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none;background:#000;opacity:0;transition:opacity .6s}
#live video.lv.in{opacity:1}
#live.vid canvas{display:none}#live.vid video.lv{display:block}
#live .tint,#live .dim{position:absolute;inset:0;pointer-events:none;display:none}#live.vid .tint,#live.vid .dim{display:block}
#live.vid .lb,#live.vid .atmo{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(8,10,28,.88)}
#live .ic{width:1.25em;height:1.25em;display:block}
#live .lt{position:absolute;top:calc(env(safe-area-inset-top) + 18px);right:20px;left:20px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;opacity:0;transform:translateY(-8px);transition:opacity .5s,transform .5s;pointer-events:none}
#live .lt b{font-family:var(--display);font-size:clamp(20px,2.6vw,38px);text-shadow:0 2px 14px rgba(0,0,0,.7)}
#live .lt small{display:block;font-size:clamp(12px,1.3vw,18px);color:rgba(255,255,255,.78);text-shadow:0 2px 8px rgba(0,0,0,.7);margin-top:2px}
#live .lq{font-size:clamp(11px,1.1vw,15px);padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14);white-space:nowrap;direction:ltr}
#live .lb{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 18px);transform:translate(-50%,10px);display:flex;gap:6px;padding:7px;border-radius:26px;background:rgba(8,10,28,.5);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);opacity:0;transition:opacity .5s,transform .5s;pointer-events:none;max-width:calc(100vw - 20px);flex-wrap:wrap;justify-content:center}
#live.ui{cursor:default}
#live.ui .lt,#live.ui .lb{opacity:1;transform:translate(0,0)}
#live.ui .lb{transform:translate(-50%,0);pointer-events:auto}
#live .lb button{width:clamp(48px,4.6vw,64px);height:clamp(48px,4.6vw,64px);display:grid;place-items:center;border-radius:20px;border:0;background:transparent;color:#fff;font-size:clamp(18px,1.7vw,24px);transition:background .2s,transform .2s}
#live .lb button:hover,#live .lb button:focus-visible{background:rgba(255,255,255,.14);outline:none}
#live .lb button:active{transform:scale(.92)}
#live .lb button.x{width:auto;padding:0 16px;font-size:clamp(14px,1.3vw,19px);font-weight:700;gap:6px;display:flex;align-items:center}
#live .lb button.on{background:rgba(196,181,253,.25)}
#live .clk{position:absolute;left:26px;bottom:calc(env(safe-area-inset-bottom) + 22px);font-size:clamp(16px,2.1vw,32px);font-weight:300;color:rgba(255,255,255,.42);letter-spacing:1px;text-shadow:0 1px 8px rgba(0,0,0,.6);pointer-events:none;transition:opacity .4s}
#live.ui .clk{opacity:0}
#live .atmo{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 96px);left:50%;transform:translateX(-50%);width:min(440px,calc(100vw - 24px));padding:16px 18px;border-radius:24px;background:rgba(8,10,28,.72);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);display:none;cursor:default}
#live .atmo.on{display:block;animation:lvIn .35s ease}
#live .atmo h4{margin:0 0 10px;font-family:var(--display);font-size:17px;display:flex;align-items:center;gap:8px}
#live .pl{font-size:11px;padding:2px 8px;border-radius:999px;background:linear-gradient(90deg,#f0abfc,#a78bfa);color:#1e1b4b;font-weight:800}
#live .row{display:grid;grid-template-columns:92px 1fr;align-items:center;gap:10px;margin:8px 0;font-size:13.5px;color:rgba(255,255,255,.85)}
#live input[type=range]{width:100%;accent-color:#c4b5fd}
#live .qs{display:flex;gap:6px;flex-wrap:wrap}
#live .qs button{min-height:38px;padding:0 13px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:13px;font-weight:700}
#live .qs button.on{background:#c4b5fd;color:#1e1b4b;border-color:#c4b5fd}
#live .gate{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(closest-side,rgba(0,0,0,.15),rgba(0,0,0,.55))}
#live .gate button{min-height:72px;padding:16px 36px;border-radius:26px;border:0;background:linear-gradient(90deg,#8b5cf6,#06b6d4);color:#fff;font-size:clamp(20px,2.4vw,34px);font-weight:800;font-family:inherit;box-shadow:0 24px 70px rgba(0,0,0,.5);display:flex;align-items:center;gap:10px}
@media (max-width:480px){#live .lb{gap:2px;padding:6px;flex-wrap:nowrap}#live .lb button{width:44px;height:44px;border-radius:16px}#live .lb button[hidden]{display:none}#live .lb button.x{padding:0 12px}#live .lb button.x span{display:none}#live .atmo{bottom:calc(env(safe-area-inset-bottom) + 84px)}#live .row{grid-template-columns:80px 1fr}}
#live .err{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:30px;font-size:18px;line-height:1.9}`;
  document.head.appendChild(s);
}
function build() {
  css();
  el = document.createElement('div'); el.id = 'live';
  el.innerHTML = '<canvas></canvas><video class="lv" muted playsinline loop preload="auto" disablepictureinpicture disableremoteplayback aria-hidden="true"></video><i class="tint"></i><i class="dim"></i><div class="lt"><div><b class="ln"></b><small class="ld"></small></div><span class="lq"></span></div><div class="clk"></div>'
    + '<div class="atmo" role="dialog" aria-label="جوّك الخاص"><h4>' + ic('palette') + ' جوّك الخاص <span class="pl">بلس</span></h4>'
    + '<div class="row"><span>الدفء</span><input type="range" min="-1" max="1" step=".05" data-a="warm" aria-label="الدفء"></div>'
    + '<div class="row"><span>الإضاءة</span><input type="range" min=".5" max="1.5" step=".05" data-a="bright" aria-label="الإضاءة"></div>'
    + '<div class="row"><span>سرعة الحركة</span><input type="range" min=".25" max="1.75" step=".05" data-a="speed" aria-label="سرعة الحركة"></div>'
    + '<div class="row"><span>الدقة</span><div class="qs"></div></div>'
    + '<div class="row"><span>الساعة</span><div class="qs ck"><button type="button" data-c="1">تظهر</button><button type="button" data-c="0">تختفي</button></div></div>'
    + '<div class="qs" style="margin-top:10px"><button type="button" data-k="reset">رجّع الافتراضي</button></div></div>'
    + '<div class="lb"><button data-k="prev" aria-label="المشهد اللي قبل">' + ic('back') + '</button><button data-k="snd" aria-label="الصوت"></button><button data-k="next" aria-label="المشهد اللي بعد">' + ic('next') + '</button><button data-k="atmo" aria-label="جوّك الخاص">' + ic('palette') + '</button><button data-k="vr" aria-label="ادخل المشهد بنظارة الجوال" hidden>' + ic('vr') + '</button><button data-k="full" aria-label="ملء الشاشة">' + ic('expand') + '</button><button data-k="x" class="x" aria-label="خروج">' + ic('close') + '<span>خروج</span></button></div>';
  document.body.appendChild(el);
  try { painter = new Painter(el.querySelector('canvas')); } catch (e) { painter = null; }
  const qs = el.querySelector('.atmo .qs');
  for (const q of QUALITY) { const b = document.createElement('button'); b.type = 'button'; b.dataset.q = q.id; b.textContent = q.n + (q.plus ? ' ✦' : ''); qs.appendChild(b); }
  { const b = document.createElement('button'); b.type = 'button'; b.dataset.q = 'vid'; b.textContent = '🎬 فيديو 4K'; b.title = 'أخف وأنعم على التلفزيون'; qs.appendChild(b); }
  const v = el.querySelector('video.lv');
  v.addEventListener('playing', () => v.classList.add('in'));
  v.addEventListener('error', () => { if (!v.getAttribute('src')) return; if (vidK === '4k') { vidK = 'hd'; vidNo4k = true; delete v.dataset.src; v.src = VID(LIVE[cur].id, 'hd'); v.play().catch(() => {}); return; } vidBad.add(LIVE[cur].id); setMode(); });
  el.querySelectorAll('.atmo input').forEach((r) => { r.oninput = () => { if (!plusOk('atmo')) { syncAtmo(); return; } cfg[r.dataset.a] = +r.value; applyCfg(); saveCfg(); }; });
  el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') showUI(); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.q) { if (b.dataset.q === 'vid') { cfg.q = 'vid'; vidBad.clear(); saveCfg(); setMode(); syncAtmo(); showUI(); return; } const q = QUALITY.find((x) => x.id === b.dataset.q); if (q.plus && !plusOk('8k')) return; cfg.q = q.id; vidAuto = false; saveCfg(); if (painter) painter.quality(q); setMode(); syncAtmo(); showUI(); return; }
    if (b && b.dataset.c) { cfg.clock = b.dataset.c === '1'; saveCfg(); label(); syncAtmo(); showUI(); return; }
    if (b && b.dataset.k) { act(b.dataset.k); showUI(); return; }
    if (e.target.closest('.gate,.atmo')) { showUI(); return; }
    el.classList.contains('ui') ? hideUI() : showUI();
  });
  addEventListener('keydown', (e) => {
    if (!on || held) return; const k = e.key; const inAtmo = e.target && e.target.closest && e.target.closest('.atmo');
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && !inAtmo && !el.contains(document.activeElement)) { act((k === 'ArrowLeft') === (document.dir === 'rtl') ? 'next' : 'prev'); showUI(); e.preventDefault(); }
    else if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack') { if (el.querySelector('.atmo.on')) { act('atmo'); e.preventDefault(); } else if (!document.fullscreenElement) { act('x'); e.preventDefault(); } }
    else if (k === 'Enter' || k === ' ' || k === 'MediaPlayPause') { if (!el.classList.contains('ui') && !el.querySelector('.gate')) { showUI(); e.preventDefault(); } }
    else showUI();
  });
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden) wake(true); });
}
const plusOk = (f) => !hooks || !hooks.plus || hooks.plus(f);
function applyCfg() {
  if (painter) painter.G = [cfg.warm, cfg.bright, 1];
  if (!el) return; const t = el.querySelector('.tint'), d = el.querySelector('.dim'), v = vidEl(), w = +cfg.warm || 0, br = +cfg.bright || 1;
  /* على الفيديو: طبقة لون خفيفة للدفء، وطبقة سودا/بيضا خفيفة للإضاءة (أرخص شي على كرت التلفزيون) */
  if (t) t.style.background = w > 0 ? 'rgba(255,150,60,' + (w * 0.16).toFixed(3) + ')' : w < 0 ? 'rgba(80,140,255,' + (-w * 0.16).toFixed(3) + ')' : 'transparent';
  if (d) d.style.background = br < 1 ? 'rgba(0,0,0,' + (1 - br).toFixed(3) + ')' : br > 1 ? 'rgba(255,255,255,' + ((br - 1) * 0.16).toFixed(3) + ')' : 'transparent';
  if (v) try { v.playbackRate = Math.max(0.25, Math.min(2, +cfg.speed || 1)); } catch (e) { /* */ }
}
function syncAtmo() {
  el.querySelectorAll('.atmo input').forEach((r) => { r.value = cfg[r.dataset.a]; });
  el.querySelectorAll('.atmo [data-q]').forEach((b) => b.classList.toggle('on', b.dataset.q === cfg.q));
  el.querySelectorAll('.atmo [data-c]').forEach((b) => b.classList.toggle('on', (b.dataset.c === '1') === !!cfg.clock));
  el.querySelector('[data-k="atmo"]').classList.toggle('on', el.querySelector('.atmo').classList.contains('on'));
}
function showUI() { label(); el.classList.add('ui'); clearTimeout(hideT); hideT = setTimeout(() => { if (!el.querySelector('.atmo.on')) hideUI(); }, 4500); const f = el.querySelector('.lb button[data-k="snd"]'); if (f && !el.contains(document.activeElement)) try { f.focus({ preventScroll: true }); } catch (e) { /* */ } }
function hideUI() { el.classList.remove('ui'); clearTimeout(hideT); }
async function wake(v) { try { if (v && 'wakeLock' in navigator && !document.hidden) { if (!lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } else if (!v && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; } }
function label() {
  const sc = LIVE[cur]; el.querySelector('.ln').textContent = sc.e + ' ' + sc.n; el.querySelector('.ld').textContent = sc.d;
  el.querySelector('[data-k="snd"]').innerHTML = ic(hooks && hooks.playing() ? 'volume' : 'mute');
  el.querySelector('.clk').style.display = cfg.clock ? '' : 'none';
  if (vidOn) el.querySelector('.lq').textContent = vidK === '4k' ? '🎬 3840×2160 · 4K' : '🎬 1920×1080 · Full HD';
  else if (painter) { const c = painter.c; el.querySelector('.lq').textContent = c.width + '×' + c.height + (c.width >= 7000 ? ' · 8K' : c.width >= 3600 ? ' · 4K' : c.width >= 1900 ? ' · Full HD' : ''); }
}
function act(k) {
  if (k === 'next' || k === 'prev') { cur = (cur + (k === 'next' ? 1 : LIVE.length - 1)) % LIVE.length; try { localStorage.setItem('rawqan_live', LIVE[cur].id); } catch (e) { /* */ } if (hooks && hooks.playing()) hooks.playMix(LIVE[cur].mix, LIVE[cur]); if (hooks && hooks.scene) hooks.scene(LIVE[cur].id); setMode(); }
  else if (k === 'snd') { if (!hooks) return; if (hooks.playing()) hooks.pause(); else hooks.playMix(LIVE[cur].mix, LIVE[cur]); setTimeout(label, 300); }
  else if (k === 'atmo') { const a = el.querySelector('.atmo'); a.classList.toggle('on'); syncAtmo(); }
  else if (k === 'reset') { Object.assign(cfg, { warm: 0, bright: 1, speed: 1, q: 'auto', clock: true }); vidAuto = false; saveCfg(); applyCfg(); if (painter) painter.quality(QUALITY[0]); setMode(); syncAtmo(); label(); }
  else if (k === 'vr') { if (hooks && hooks.vr) hooks.vr(LIVE[cur].id); }
  else if (k === 'full') { const d = document; if (d.fullscreenElement) d.exitFullscreen().catch(() => {}); else (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(() => {}); }
  else if (k === 'x') { if (TV_LINK) { close(); location.href = '/tv/'; return; } close(); }
}
function loop(now) {
  if (!on || held) return; raf = requestAnimationFrame(loop);
  /* ٣٠ صورة بالثانية تكفي للمشاهد الهادية، وتنص شغل كرت الشاشة */
  if (now - last < 31) return;
  const dt = last ? now - last : 33; last = now;
  if (vidOn || !painter) { if (Math.floor(now / 15000) !== Math.floor((now - dt) / 15000)) { clock(); if (el.classList.contains('ui')) label(); } if (vidOn && Math.floor(now / 3000) !== Math.floor((now - dt) / 3000)) vidWatch(); return; }
  painter.step(dt, cfg.speed); painter.draw(LIVE[cur]); if (dt < 400) painter.adapt(dt);
  /* «تلقائي»: لو الرسم المباشر نزل دقته كثير عشان يلحق (يطلع مربّعات)، نحوّل للفيديو */
  if (cfg.q === 'auto' && !vidAuto && innerWidth > innerHeight && painter.c.width * painter.c.height < 1.3e6 && innerWidth * innerHeight * (window.devicePixelRatio || 1) ** 2 > 1.7e6) { vidAuto = true; setMode(); return; }
  if (Math.floor(now / 15000) !== Math.floor((now - dt) / 15000)) { clock(); if (el.classList.contains('ui')) label(); }
}
function clock() { const n = new Date(); el.querySelector('.clk').textContent = (n.getHours() % 12 || 12) + ':' + String(n.getMinutes()).padStart(2, '0'); }
/* h = { playMix(mix, scene), pause(), playing(), plus(feature), scene(id), closed() } */
/* mix: لو جاي من خطة (الذكاء/لحظة)، يشتغل صوتها بدل صوت المشهد الافتراضي */
export function openLive(id, h, gate, mix) {
  if (!el) build(); hooks = h; held = false; el.querySelector('[data-k="vr"]').hidden = !h.vr;
  let i = LIVE.findIndex((s) => s.id === id); if (i < 0) { try { i = LIVE.findIndex((s) => s.id === localStorage.getItem('rawqan_live')); } catch (e) { /* */ } } cur = Math.max(0, i);
  on = true; el.classList.add('on'); el.querySelector('.atmo').classList.remove('on'); document.body.classList.add('calm'); clock(); wake(true);
  el.querySelectorAll('.gate,.err').forEach((x) => x.remove());
  if (painter) {
    let q = QUALITY.find((x) => x.id === cfg.q) || QUALITY[0]; if (q.plus && !plusOk('8k-silent')) q = QUALITY[2];
    applyCfg(); try { painter.prog(LIVE[cur]); painter.quality(q); liveBad = false; } catch (e) { console.error(e); liveBad = true; }
  }
  setMode(); syncAtmo();
  if (gate) {
    const g = document.createElement('div'); g.className = 'gate'; g.innerHTML = '<button type="button">' + ic('play') + ' ابدأ بالصوت</button>'; el.appendChild(g);
    const b = g.querySelector('button'); b.onclick = (e) => { e.stopPropagation(); g.remove(); h.playMix(mix || LIVE[cur].mix, LIVE[cur]); setTimeout(label, 400); (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(() => {}); };
    setTimeout(() => { try { b.focus(); } catch (e) { /* */ } }, 50);
  } else { h.playMix(mix || LIVE[cur].mix, LIVE[cur]); showUI(); }
  last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
export function close() {
  if (!on) return; on = false;
  if (/[?&]live=/.test(location.search)) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* */ }
  cancelAnimationFrame(raf); vidStop(); vidOn = false; if (el) { el.classList.remove('on', 'ui', 'vid'); } document.body.classList.remove('calm'); wake(false);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (hooks && hooks.closed) hooks.closed();
}
/* وأنت داخل النظارة: المشهد المسطّح يوقف (ما يستهلك كرت الشاشة)، ويرجع على نفس المكان اللي كنت فيه */

export function hold(v, id) {
  if (!on) return; held = !!v; cancelAnimationFrame(raf); if (held) { vidStop(); return; }
  const i = LIVE.findIndex((s) => s.id === id); if (i >= 0) cur = i; setMode(); label(); last = 0; raf = requestAnimationFrame(loop);
}
/* للفحوصات: ارسم لحظة معيّنة */
export function __frame(id, t, q) { if (!el) build(); el.style.animation = 'none'; el.classList.add('on'); const sc = LIVE.find((s) => s.id === id); painter.quality(QUALITY.find((x) => x.id === q) || QUALITY[0]); painter.draw(sc, t); painter.gl.finish(); return painter.c; }
