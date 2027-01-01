# لون السماء الحقيقي: نحسب مرور ضوء الشمس بالهواء والغبار والأوزون بـ١٦ طول موجة، لكل ارتفاع شمس من ٧٨ درجة فوق لين ٢٠ تحت الأفق
# python3 -I atmos.py <ملف الإخراج>   →  sky.bin
import numpy as np,sys,json,struct
R,RT=6360.,6460.; WL=np.linspace(400,700,16); F=np.float64
ray=5.802e-3*(550/WL)**4.08*2.22/1.0   # لكل كم عند سطح البحر (≈ .0135 عند ٥٥٠)
ray=.01341*(550/WL)**4.08; HR,HM=8.,1.25
mie=.012*(550/WL)**1.3; mia=mie*.10   # هواء بحري فيه غبار خفيف
OZ=np.interp(WL,[400,420,440,460,480,500,520,540,560,580,600,620,640,660,680,700],[.0,.00,.013,.035,.072,.125,.18,.29,.40,.49,.51,.40,.29,.21,.14,.09])*1e-3*3.35
SUN=np.interp(WL,[400,420,440,460,480,500,520,540,560,580,600,620,640,660,680,700],[1.66,1.76,1.83,2.04,2.03,1.93,1.83,1.86,1.80,1.79,1.77,1.70,1.62,1.56,1.50,1.43])
def g(x,m,a,b): return np.exp(-.5*((x-m)/np.where(x<m,a,b))**2)
X=1.056*g(WL,599.8,37.9,31.)+.362*g(WL,442,16,26.7)-.065*g(WL,501.1,20.4,26.2); Y=.821*g(WL,568.8,46.9,40.5)+.286*g(WL,530.9,16.3,31.1); Z=1.217*g(WL,437,11.8,36)+.681*g(WL,459,26,13.8)
M=np.array([[3.2406,-1.5372,-.4986],[-.9689,1.8758,.0415],[.0557,-.2040,1.0570]])@np.stack([X,Y,Z]); W=(M*SUN).sum(1); M=M*(1/W)[:,None]   # الشمس فوق الجو = أبيض ١
rgb=lambda s:(s*SUN)@M.T   # طيف (بدون وحدة) ← ألوان الشاشة الخطية
def dens(h): return np.exp(-h/HR),np.exp(-h/HM)+.09*np.exp(-((h-20)/4.)**2),np.maximum(0,1-np.abs(h-25)/15)
def ext(h): a,b,c=dens(h); return a[...,None]*ray+b[...,None]*(mie+mia)+c[...,None]*OZ
def top(r,mu): d=r*r*(mu*mu-1)+RT*RT; return np.maximum(0,-r*mu+np.sqrt(np.maximum(d,0)))
def hit(r,mu): d=r*r*(mu*mu-1)+R*R; return (mu<0)&(d>=0)
# نفاذية: [ارتفاع، زاوية]
NH,NM=64,256; hs=np.linspace(0,1,NH)**2*100.; 
def muh(h): return -np.sqrt(np.maximum(0,1-(R/(R+h))**2))
def table():
    r=(R+hs)[:,None]; u=np.linspace(0,1,NM)[None]; m0=muh(hs)[:,None]; mu=m0+(1-m0)*u**2; L=top(r,mu); n=160; od=np.zeros((NH,NM,len(WL)))
    for i in range(n): t=L*(i+.5)/n; h=np.sqrt(r*r+t*t+2*r*mu*t)-R; od+=ext(h)*(L/n)[...,None]
    return np.exp(-od)
TT=table()
def T(h,mu):
    h=np.clip(h,0,100); m0=muh(h); below=mu<m0; u=np.sqrt(np.clip((mu-m0)/(1-m0),0,1))*(NM-1); v=np.sqrt(h/100)*(NH-1); i=np.minimum(u.astype(int),NM-2); j=np.minimum(v.astype(int),NH-2); a=(u-i)[...,None]; b=(v-j)[...,None]; x=(TT[j,i]*(1-a)+TT[j,i+1]*a)*(1-b)+(TT[j+1,i]*(1-a)+TT[j+1,i+1]*a)*b
    # قرص الشمس له عرض: يختفي بالتدريج خلف الأفق
    w=.0047; s=np.clip((mu-m0)/w*.5+.5,0,1); s=s*s*(3-2*s); return x*s[...,None]
# التشتت المتكرر (طريقة هيلير): [ارتفاع، زاوية الشمس]
def multi():
    nh,ns=24,64; H=np.linspace(0,1,nh)**2*90+.01; MS=np.sin(np.radians(np.linspace(-25,90,ns))); k=8; th=np.arccos(1-2*(np.arange(k)+.5)/k); ph=2*np.pi*(np.arange(k*2)+.5)/(k*2); D=np.stack([(np.sin(th)[:,None]*np.cos(ph)).ravel(),(np.cos(th)[:,None]+0*ph).ravel(),(np.sin(th)[:,None]*np.sin(ph)).ravel()],1)
    L2=np.zeros((nh,ns,len(WL))); f=np.zeros((nh,ns,len(WL)))
    for d in D:
        r=(R+H)[:,None]+0*MS; mu=d[1]; ht=hit(r,np.full_like(r,mu)); L=np.where(ht,-r*mu-np.sqrt(np.maximum(0,r*r*(mu*mu-1)+R*R)),top(r,np.full_like(r,mu))); n=24; tr=np.ones((nh,ns,len(WL))); sx=np.sqrt(1-MS**2)
        for i in range(n):
            dt=L/n; t=dt*(i+.5); px=d[0]*t; py=r+d[1]*t; pz=d[2]*t; rr=np.sqrt(px*px+py*py+pz*pz); h=rr-R; a,b,c=dens(h); sc=a[...,None]*ray+b[...,None]*mie; ex=ext(h); ms=(px*sx+py*MS)/rr; Ts=T(h,ms); at=np.exp(-ex*dt[...,None]); q=(1-at)/np.maximum(ex,1e-9); L2+=tr*sc*Ts*q/(4*np.pi)/len(D); f+=tr*sc*q/len(D); tr*=at
        # الأرض/البحر يرد شوي
        gx=(R*0+np.where(ht,1,0))[...,None]; px=d[0]*L; py=r+d[1]*L; rr=np.sqrt(px*px+py*py+(d[2]*L)**2); ms=(px*sx+py*MS)/rr; L2+=gx*tr*T(np.zeros_like(rr),ms)*np.maximum(ms,0)[...,None]*.08/np.pi/len(D)
    return H,MS,L2/(1-np.minimum(f,.97))
H0,MS0,PS=multi(); SA=np.linspace(-25,90,64)
def psi(h,ms):
    v=np.sqrt(np.clip((h-.01)/90,0,1))*(len(H0)-1); u=(np.degrees(np.arcsin(np.clip(ms,-1,1)))+25)/115*63; u=np.clip(u,0,63); j=np.minimum(v.astype(int),len(H0)-2); i=np.minimum(u.astype(int),62); a=(u-i)[...,None]; b=(v-j)[...,None]; return (PS[j,i]*(1-a)+PS[j,i+1]*a)*(1-b)+(PS[j+1,i]*(1-a)+PS[j+1,i+1]*a)*b
NA,NE=24,40; SE=np.array([-20,-18,-16,-14,-12,-11,-10,-9,-8,-7,-6.3,-5.6,-5,-4.4,-3.8,-3.2,-2.7,-2.2,-1.8,-1.4,-1,-.6,-.2,.2,.6,1,1.5,2,2.7,3.5,4.5,6,8,10.5,14,18,24,32,42,54,66,78.]); AZ=np.linspace(0,1,NA)**1.5*np.pi; EL=np.linspace(0,1,NE)**2*np.pi/2
def view(se):
    az,el=np.meshgrid(AZ,EL); el=np.maximum(el,1e-4); s=np.radians(se); d=np.stack([np.cos(el)*np.cos(az),np.sin(el),np.cos(el)*np.sin(az)]); S=np.array([np.cos(s),np.sin(s)]); r0=R+.01; L=top(np.full(el.shape,r0),d[1]); n=72; tr=np.ones(el.shape+(len(WL),)); A=np.zeros_like(tr); B=np.zeros_like(tr); c=d[0]*S[0]+d[1]*S[1]; pr=3/(16*np.pi)*(1+c*c); t0=np.zeros(el.shape)
    for i in range(n):
        t1=L*((i+1)/n)**2.2; dt=t1-t0; t=(t0+t1)/2; t0=t1; px,py,pz=d[0]*t,r0+d[1]*t,d[2]*t; rr=np.sqrt(px*px+py*py+pz*pz); h=rr-R; a,b,o=dens(h); ex=ext(h); ms=(px*S[0]+py*S[1])/rr; Ts=T(h,ms); P=psi(h,ms); at=np.exp(-ex*dt[...,None]); q=tr*(1-at)/np.maximum(ex,1e-9); A+=q*((a[...,None]*ray)*Ts*pr[...,None]+(a[...,None]*ray+b[...,None]*mie)*P); B+=q*(b[...,None]*mie)*Ts; tr*=at
    return rgb(A),rgb(B)
def gam(x):   # ألوان خارج الشاشة (أحمر عميق): نقرّبها للرمادي شوي بدل ما تنقص
    y=np.maximum(x@np.array([.2126,.7152,.0722]),0)[...,None]; m=x.min(-1,keepdims=True); k=np.where(m<y*.004,np.clip((y-y*.004)/np.maximum(y-m,1e-12),0,1),1.); return np.maximum(y+(x-y)*k,0)
if __name__=='__main__':
    OUT=np.zeros((len(SE),NE,NA,6),np.float32)
    for i,s in enumerate(SE): a,b=view(s); OUT[i,...,:3]=gam(a); OUT[i,...,3:]=gam(b)
    # لون قرص الشمس حسب ارتفاعه، وضوءها على الغيوم (٦ و٩ كم) وهي تحت الأفق
    E=np.linspace(-6,90,193)   # كل نص درجة
    mu=np.sin(np.radians(E)); disc=gam(rgb(T(np.full_like(mu,.01),mu))); E2=np.linspace(-6,10,129); m2=np.sin(np.radians(E2)); c6=gam(rgb(T(np.full_like(m2,5.5),m2))); c9=gam(rgb(T(np.full_like(m2,9.),m2)))
    d2=gam(rgb(T(np.full_like(m2,.01),np.maximum(m2,0.0005))))   # القرص بالتفصيل قريب الأفق
    # مجموع ضوء السماء الأفقي (بدون الشمس)
    # لمسة عين المصوّر وقت الغروب: الأخضر أقل شوي، فيصير الأصفر برتقالي والأزرق بنفسجي
    for i,s in enumerate(SE): w=np.interp(s,[-16,-9,-2,3,9,16],[.45,.9,1,1,.35,0]); OUT[i].reshape(NE,NA,2,3)[:]*=np.array([1+.07*w,1-.13*w,1+.07*w],np.float32)
    SC=np.maximum(np.quantile(OUT[...,:3].max(-1).reshape(len(SE),-1),.97,axis=1),1e-9); OUT/=SC[:,None,None,None]   # كل شريحة لها مقياسها، عشان الليل يبقى دقيق
    hd={'k':[float('%.4g'%x) for x in SC],'az':NA,'el':NE,'sun':[float(x) for x in SE],'e':[-6,90,193],'e2':[-6,10,129]}; J=json.dumps(hd,separators=(',',':')).encode(); J+=b' '*((-len(J)-8)%8)
    body=b''.join([OUT.astype('<f2').tobytes(),disc.astype('<f2').tobytes(),d2.astype('<f2').tobytes(),c6.astype('<f2').tobytes(),c9.astype('<f2').tobytes()]); open(sys.argv[1],'wb').write(b'HVN1'+struct.pack('<I',len(J))+J+body); print('KB',(len(body)+len(J))//1024,'max',OUT.max(),'min>0',OUT[OUT>0].min())
