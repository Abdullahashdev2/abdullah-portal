# طيات لحاف: خريطة ارتفاع متكررة (تجاعيد منحنية متقطعة + نسيج الكتان) → normal map. الاستخدام: duvet_n.py <linen-n.webp> <out.webp>
import sys,numpy as np
from PIL import Image
N=1024; rs=np.random.RandomState(7); y,x=np.mgrid[0:N,0:N]/N
def fbm(f0,oct=4,seed=0):
    r=np.random.RandomState(seed); h=np.zeros((N,N)); a=1.
    F=np.fft.fft2(r.randn(N,N)); k=np.hypot(np.fft.fftfreq(N,1/N)[:,None],np.fft.fftfreq(N,1/N)[None]); H=np.where((k>=f0*.6)&(k<f0*2**oct),1/np.maximum(k,1)**1.9,0); h=np.real(np.fft.ifft2(F*H)); return h/h.std()
wx=x+.045*fbm(1,3,1)+.006*fbm(5,3,11); wy=y+.045*fbm(1,3,2)+.006*fbm(5,3,12); H=np.zeros((N,N))
for kx,ky,amp,pw,sd in ((2,5,1.,5,3),(-4,3,.9,6,4),(5,1,.6,6,5),(7,-6,.45,7,6),(-3,9,.45,7,7),(11,5,.25,7,8)):
    ph=(wx*kx+wy*ky)*np.pi+rs.rand()*6; ridge=(1-np.abs(np.sin(ph)))**pw*np.clip(.5+.9*fbm(3,3,sd+40),0,1.6); H+=amp*ridge
H+=.16*fbm(3,4,30)
H*=.0085 # متر
px=1.5/N; gx=(np.roll(H,-1,1)-np.roll(H,1,1))/(2*px); gy=(np.roll(H,-1,0)-np.roll(H,1,0))/(2*px)
L=np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((N//2,N//2)),float)/127.5-1; L=np.tile(L,(2,2,1))
n=np.stack([-gx*.8+L[...,0]*.45,gy*.8+L[...,1]*.45,np.ones((N,N))],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
Image.fromarray(np.uint8(np.clip(n*127.5+127.5,0,255))).save(sys.argv[2],quality=82,method=6)
