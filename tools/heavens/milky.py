# درب التبانة: خطوط السطوع الخمسة (d3-celestial، BSD-3) ننعّمها ونضيف لها غبار ونجوم دقيقة. إحداثيات مجرّية: العرض ٣٦٠°، الطول من -٤٥ لـ ٤٥
import json,sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
D=sys.argv[1]; W,H,B=2048,512,45.
def gal(ra,de):
    r,d=np.radians(ra),np.radians(de); rp,dp,lp=np.radians(192.85948),np.radians(27.12825),122.93192; b=np.arcsin(np.sin(d)*np.sin(dp)+np.cos(d)*np.cos(dp)*np.cos(r-rp)); l=lp-np.degrees(np.arctan2(np.cos(d)*np.sin(r-rp),np.sin(d)*np.cos(dp)-np.cos(d)*np.sin(dp)*np.cos(r-rp))); return l%360,np.degrees(b)
K=2; lev=[]
for f in json.load(open(D+'/mw.json'))['features']:
    acc=np.zeros((H*K,W*K),bool)
    for poly in f['geometry']['coordinates']:
        for ring in poly:
            a=np.array(ring); l,b=gal(a[:,0],a[:,1]); l=np.degrees(np.unwrap(np.radians(l))); w=l[-1]-l[0]; x=l/360*W*K; y=(.5-b/(2*B))*H*K; pts=list(zip(x,y))
            if abs(w)>180: pts+=[(x[-1],-9e3),(x[0],-9e3)]
            for k in range(-3,4):
                im=Image.new('1',(W*K,H*K)); ImageDraw.Draw(im).polygon([(p+k*W*K,q) for p,q in pts],fill=1); acc^=np.asarray(im)
    lev.append(acc); print(f['id'],acc.mean().round(3))
def blur(a,s):   # يلف من الجنب
    fx=np.fft.rfftfreq(a.shape[1])[None]; fy=np.fft.fftfreq(a.shape[0]*2)[:,None]; p=np.concatenate([a,a[::-1]],0); return np.fft.irfft2(np.fft.rfft2(p)*np.exp(-2*(np.pi*s)**2*(fx**2+fy**2)),p.shape)[:a.shape[0]]
rng=np.random.default_rng(7)
def noise(s,p=1.):   # تشويش كسوري يلف
    fx=np.fft.rfftfreq(W)[None]*W; fy=np.fft.fftfreq(H)[:,None]*H*2; k=np.sqrt(fx**2+fy**2); k[0,0]=1; z=np.fft.rfft2(rng.standard_normal((H,W)))*k**(-p)*np.exp(-(s/k)**2); z=np.fft.irfft2(z,(H,W)); return z/z.std()
for l in lev:   # خيط رفيع يطلع عند خط التقاء الصورة: نشيله
    m=np.abs(np.linspace(-B,B,H*K))[:,None]>24; q=np.abs(np.arange(W*K)-W*K/2)[None]<24; l[m&q]=False
base=sum(blur(l.astype(np.float32),s)*w for l,s,w in zip(lev,(44,24,15,10,8),(.15,.2,.24,.3,.34)))[::K,::K]
x=(np.arange(W)+.5)/W*360; x=np.where(x>180,x-360,x)[None]; y=((.5-(np.arange(H)+.5)/H)*2*B)[:,None]
base=base*.8+.10*np.exp(-np.abs(y)/9.)*(1+.5*np.cos(np.radians(x)))
bul=np.exp(-(x/10)**2-(y/6.5)**2)*.6+np.exp(-(x/26)**2-(y/10)**2)*.28; g=base*(.92+.13*noise(8,1.5))+bul*np.clip(base*1.6,0,1)
# الغبار: نفس فكرة الدخان، خيوط ملفوفة على المستوى، وأقواها بين الدجاجة والرامي (الشق الكبير)
def warp(a,u,v,k): j,i=np.mgrid[0:H,0:W]; return a[np.clip((j+v*k).astype(int),0,H-1),(i+u*k).astype(int)%W]
n1,n2,wx,wy=noise(4,1.75),noise(9,1.45),noise(4,1.9),noise(4,1.9); fil=1-np.abs(warp(n2,wx,wy,26))*1.15; cl=warp(n1,wy,wx,18)
env=np.exp(-((y-.6-1.6*np.sin(np.radians(x*1.7+20)))/(3.4+1.4*np.cos(np.radians(x))))**2); rift=np.exp(-((x-30)/36)**2)*np.exp(-((y-3.-x*.03)/4.2)**2); e=env*np.clip(1.15-np.abs(x)/190,.3,1)+rift*.8
dust=e*np.clip(.62+.55*cl+.42*fil,0,2.2); dust=dust*dust/(dust+.35); far=.5*np.clip(fil-.35,0,1)*np.exp(-(y/13)**2); g=np.maximum(g*np.exp(-1.25*dust-far),0)
g*=np.clip(1+.07*noise(90,.25),.6,1.5)
fade=np.clip((B-np.abs(y))/14,0,1); g*=fade*fade*(3-2*fade); w=np.clip(np.exp(-(x/48)**2)*1.0+dust*.3,0,1)[...,None]; col=np.array([.80,.88,1.])*(1-w)+np.array([1.,.83,.60])*w
# سحابتي ماجلان خارج الشريط (يضيفها الشيدر)
o=np.clip(g/np.quantile(g,.999),0,1)[...,None]*col; o=o**(1/2.2); Image.fromarray((o*255+rng.random(o.shape)-.5).clip(0,255).astype('uint8')).save(sys.argv[2],quality=80,method=6)
import os; print(os.path.getsize(sys.argv[2])//1024,'KB')
