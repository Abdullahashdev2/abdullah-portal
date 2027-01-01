# وجه القمر: البحار والفوهات الكبيرة بأماكنها وقياساتها الحقيقية (خط عرض، طول، نصف قطر بالدرجات)، والباقي مرسوم من عندنا. الصورة: الوجه المواجه للأرض، الشمال فوق
import numpy as np,sys
from PIL import Image
N=512; rng=np.random.default_rng(3); j,i=np.mgrid[0:N,0:N]; x=(i+.5)/N*2-1; y=1-(j+.5)/N*2; x/=.985; y/=.985; r2=x*x+y*y; z=np.sqrt(np.maximum(0,1-r2)); P=np.stack([x,y,z],-1)
def V(la,lo): a,b=np.radians(la),np.radians(lo); return np.array([np.cos(a)*np.sin(b),np.sin(a),np.cos(a)*np.cos(b)])
def noise(p,s=2,seed=0):
    g=np.random.default_rng(seed); f=np.fft.rfftfreq(N)[None]*N; h=np.fft.fftfreq(N)[:,None]*N; k=np.sqrt(f*f+h*h); k[0,0]=1; a=np.fft.irfft2(np.fft.rfft2(g.standard_normal((N,N)))*k**-p*np.exp(-(s/k)**2),(N,N)); return a/a.std()
sm=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1)); ang=lambda la,lo:np.degrees(np.arccos(np.clip(P@V(la,lo),-1,1)))
n1,n2,n3=noise(2.0,2,1),noise(1.45,7,2),noise(1.25,24,3)
MARE=[(33,-16,18,1),(28,18,11.3,1),(8.5,30,12,1),(2,24,8,.95),(17,59,8,1.1),(-4,50,9,.9),(-11,53,7,.85),(-15.2,35.5,5.6,1),(-21,-16,10.5,.85),(-15,-10,6,.6),(-24.4,-38.6,6.8,1.05),(-10.5,-23,6,.85),(18,-57,15,1),(33,-62,13,.95),(3,-50,13,.95),(-6,-42,10,.85),(44,-60,9,.9),(8,-32,9,.75),(13.3,3.6,3.8,.7),(44,-31.7,4,.9),(2,1.5,4,.5),(11,-9,4.5,.75),(56.8,81,4,.7),(-1.3,87,6,.7),(13,86,6,.7),(57,-30,6,.7),(58,-10,5.5,.7),(57,8,5.5,.75),(55,25,5,.7),(53,38,4.5,.6),(7,67,3.5,.5),(1,65,3,.5),(-8,-65,2.5,.5),(38,30,4,.5),(52,-45,6,.7)]
m=np.zeros((N,N))
for la,lo,r,w in MARE: d=ang(la,lo)+n1*1.5+n2*1.05; m=np.maximum(m,w*(1-sm(r*.72,r*1.16,d)))
m=np.clip(m,0,1.1); m=m*m*(3-2*np.minimum(m,1)); alb=.76+.05*n1+.045*n2+.02*n3; alb=alb*(1-m)+m*(.37+.045*noise(1.8,3,9)+.03*n2+.01*n3)
alb*=1-.10*np.exp(-((x-.30)**2+(y-.16)**2)/.03)*m   # بحر الهدوء أزرق غامق
h=(.22*n3+.55*n2)*(1-.75*np.clip(m,0,1))
def crater(la,lo,r,dark=0,ray=0,bright=0,seed=0):
    global alb,h
    c=V(la,lo); d=ang(la,lo)
    if ray:
        u=np.cross([0,1,0],c); u/=np.linalg.norm(u); v=np.cross(c,u); t=np.arctan2(P@v,P@u); g=np.random.default_rng(seed); s=sum(a*np.cos(k*t+p) for k,a,p in zip(g.integers(5,40,14),g.random(14)+.3,g.random(14)*6.28)); s=s/np.abs(s).max(); R=np.clip(s*1.6-.25,0,1)*np.exp(-d/(r*ray))*(.7+.3*n2)+np.exp(-(d/(r*2.6))**2)*.55; alb+=.30*np.clip(R,0,1)*(d>r*.9)
    q=d/r; h+=(np.exp(-((q-1)/.16)**2)*1.-(q<1)*(1-q**4)*.9+np.exp(-(q/.2)**2)*.35*(r>1.1))*min(1.6,r)*.9; alb+=bright*np.exp(-q**4); alb-=dark*np.exp(-q**6)
for a in [(-43.3,-11.4,1.4,0,15,.10,1),(9.6,-20.1,1.55,0,5.5,.13,2),(8.1,-38,.6,0,9,.16,3),(23.7,-47.5,.66,0,6,.34,4),(-8.9,61,2.2,0,3,.1,5),(16.1,46.8,.5,0,9,.25,6),(51.6,-9.4,1.7,.20,0,0,7),(-5.2,-68.6,3.6,.18,0,0,8),(-58.4,-14.4,3.7),(-50.,-6,2.7),(-43.,5.,2.2),(-9.2,-1.8,2.5,.05),(-13.4,-3.2,1.9),(-11.4,26.4,1.7),(-13.2,24.1,1.6),(-18,23.6,1.6),(-29.7,32.2,1.45),(50.2,17.4,1.45),(44.3,16.3,1.1),(29.7,-4,1.35),(14.5,-11.3,.95),(-35.5,-6,1.2),(-17.7,-39.9,1.8),(-44.3,-55.3,3.7,.08),(-72,-24,2.6),(-70,5,1.8),(-60.5,-8,1.4),(46.7,44.4,1.45),(46.7,39.1,1.15),(-25.1,60.4,2.9),(-40.5,33,2.1),(-41,14.,2.),(-33,0.9,2.),(-28.3,-1.,1.8),(-55,-25,1.5),(-20.9,-4,1.6),(61,-38,1.3),(-35,-40,1.1),(0,-0,.01)]: crater(*a)
g=np.random.default_rng(11)
for k in range(1500):   # فوهات صغيرة أغلبها بالأرض الفاتحة
    p=g.standard_normal(3); p[2]=abs(p[2]); p/=np.linalg.norm(p); px,py=int((p[0]*.985+1)/2*N),int((1-p[1]*.985)/2*N)
    if p[2]<.12 or (m[min(N-1,py),min(N-1,px)]>.4 and g.random()<.85): continue
    crater(np.degrees(np.arcsin(p[1])),np.degrees(np.arctan2(p[0],p[2])),.25+1.15*g.random()**4)
alb=np.clip(alb,.12,1); gy,gx=np.gradient(h); sc=.34; o=np.zeros((N,N,3)); o[...,0]=alb; o[...,1]=np.clip(.5+gx*sc*.5,0,1); o[...,2]=np.clip(.5+gy*sc*.5,0,1); o[r2>1.02]=[.7,.5,.5]
im=Image.fromarray((o*255).astype('uint8')); im.save(sys.argv[1],quality=88,method=6); import os; print(os.path.getsize(sys.argv[1])//1024,'KB')
# معاينة: بدر، ونصف
def show(ph):
    L=np.array([np.sin(ph),0,np.cos(ph)]); k=2.2; n=P-np.stack([(o[...,1]-.5)*k,-(o[...,2]-.5)*k*-1*-1,0*x],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); l=np.clip(n@L,0,1); g0=np.clip(P@L,0,1); s=np.where(g0>0,l/(l+np.maximum(z,.05)+1e-3)*2,0)*sm(0,.12,g0); return np.where(r2<1,np.clip(alb*s*1.0,0,1),0)**(1/2.0)
Image.fromarray((np.concatenate([show(0),show(1.5),show(2.3)],1)*255).astype('uint8')).save(sys.argv[2])
