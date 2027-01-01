# غيوم عالية رقيقة تتكرر بدون خط: cirrus (خيوط ٩ كم) و alto (قطع صغيرة ٥.٥ كم). رمادي، اللون يجي من الشمس وقت العرض
import numpy as np,sys,os
from PIL import Image
N=1024; f1=np.fft.rfftfreq(N)[None]*N; f0=np.fft.fftfreq(N)[:,None]*N; rng=np.random.default_rng(21)
def nz(p,lo=1.5,hi=400,ax=1.,rot=0.,seed=None):
    a,b=np.cos(rot),np.sin(rot); u=f1*a+f0*b; v=(-f1*b+f0*a)*ax; k=np.sqrt(u*u+v*v); k[0,0]=1e9; z=np.fft.irfft2(np.fft.rfft2(rng.standard_normal((N,N)))*k**-p*np.exp(-(lo/k)**4-(k/hi)**2),(N,N)); return (z-z.mean())/z.std()
def warp(a,u,v):
    j,i=np.mgrid[0:N,0:N].astype(float); x,y=(i+u)%N,(j+v)%N; x0,y0=x.astype(int),y.astype(int); fx,fy=x-x0,y-y0; x1,y1=(x0+1)%N,(y0+1)%N; x0%=N; y0%=N; return (a[y0,x0]*(1-fx)+a[y0,x1]*fx)*(1-fy)+(a[y1,x0]*(1-fx)+a[y1,x1]*fx)*fy
sm=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
wx,wy=nz(2.3,1,40),nz(2.3,1,40); sx,sy=nz(1.7,3,120),nz(1.7,3,120)
# الخيوط: طبقات كل وحدة باتجاه مختلف شوي، وطرفها يتفكك (ذيول الخيل)
def layer(ax,rot,p,sd):
    f=nz(p,3,400,ax=ax,rot=rot); big=nz(2.6,1,7); m=sm(.1,2.1,big+.45*nz(1.7,3,80,ax=ax*.5,rot=rot)); return m,warp(f,wx*26+sx*9,wy*26+sy*9)
ci=0
for ax,rot,w in ((3.2,.15,1.),(5.,.42,.8),(2.2,-.25,.7)): m,f=layer(ax,rot,1.55,0); ci=ci+w*m*np.exp(.62*f-.2)
tur=nz(1.5,10,420); ci=ci*np.exp(.16*tur); ci=ci/(1+.35*ci); ci=ci-np.quantile(ci,.30); ci=np.clip(ci,0,None)
# القطع: خلايا صغيرة بصفوف ناعمة
cell=nz(.9,14,34,ax=1.5,rot=.6); cell=warp(cell,sx*6,sy*6); det=nz(1.5,18,420); edge=sm(.0,1.9,nz(2.4,1.2,9)+.25*nz(1.6,5,50)); al=np.clip(cell*.55+.30*det+1.5*edge-.95,0,None)*edge; al=al/(1+.5*al)
for n,a in (('cirrus',ci),('alto',al)):
    a=np.clip(a/np.quantile(a,.997),0,1); p=sys.argv[1]+f'/{n}.webp'; Image.fromarray(np.clip(a**.7*255+rng.random(a.shape)-.5,0,255).astype('uint8')).save(p,quality=82,method=6); print(n,a.mean().round(3),os.path.getsize(p)//1024,'KB')
