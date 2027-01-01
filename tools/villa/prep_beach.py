# رمل الشاطئ: حبيبات حقيقية (صورة CC0) + حفر ناعمة زي رمل انمشى عليه
import os,sys,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,numpy as np
from PIL import Image
O=ph.R+'/out/tex/'; N=1024; S=2.4
def L(p,n,m='RGB'): return np.asarray(Image.open(p).convert(m).resize((n,n),Image.LANCZOS),np.float32)/255
lin=lambda x: np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
srgb=lambda x:(lambda x:np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055))(np.clip(x,0,1))
def noise(n,base,bw,seed):
    g=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; kx,ky=np.meshgrid(f,f); k=np.hypot(kx,ky); w=np.exp(-((k-base)/bw)**2); s=np.fft.ifft2(np.fft.fft2(g.standard_normal((n,n)))*w).real; return s/s.std()
t=ph.tex('dense_sand','1k'); a=lin(L(t['Diffuse'],N)); y=a@np.array([.2126,.7152,.0722],np.float32)
h=noise(N,11,5,1)*.55+noise(N,20,8,2)*.3+noise(N,5,2,3)*.5; h=-np.abs(h)**.8*np.sign(-h)   # حواف أنعم من فوق
gr=noise(N,260,90,5)
c=(y/y.mean())**.75*(1+gr*.045)*(1+h*.035); c/=c.mean(); T=lin(np.array([.80,.70,.555],np.float32)); hue=a/np.maximum(y[...,None],1e-4); hue/=hue.mean((0,1)); hue=1+(hue-1)*.5
Image.fromarray((srgb(hue*c[...,None]*T)*255+.5).astype('uint8')).save(O+'sand_d.png')
n=L(t['nor_gl'],N)*2-1; H=h*.0085; px=S/N; gx=(np.roll(H,-1,1)-np.roll(H,1,1))/(2*px); gy=(np.roll(H,-1,0)-np.roll(H,1,0))/(2*px)
nx=n[...,0]*.55-gx; ny=n[...,1]*.55+gy; l=np.sqrt(nx*nx+ny*ny+1); R=np.clip(.90+gr*.02,0,1)
Image.fromarray((np.clip(np.dstack([nx/l*.5+.5,ny/l*.5+.5,R]),0,1)*255+.5).astype('uint8')).save(O+'sand_n.png')
M=json.load(open(ph.R+'/out/size.json')); M['sand']=S; M['dune']=S*1.7; json.dump(M,open(ph.R+'/out/size.json','w'))
for s in ('d','n'): Image.open(O+f'sand_{s}.png').save(O+f'dune_{s}.png')
im=Image.new('RGB',(1600,800)); im.paste(Image.open(O+'sand_d.png').resize((800,800)),(0,0)); im.paste(Image.open(O+'sand_n.png').resize((800,800)),(800,0)); im.save('sandp.jpg')
