# السماء للعبة: صورة جاهزة للعين (٤٠٩٦ عرض، من تحت الأفق شوي للسمت) + نسخ
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,numpy as np,math,json
from PIL import Image
LOW=-0.06; W=4096; OUT=os.path.join(ph.R if 'ph' in globals() else os.path.dirname(os.path.abspath(__file__)),'../../apps/shared/villa/'); os.makedirs(OUT,exist_ok=True)
def aces(x):
    a=x@np.array([[.59719,.07600,.02840],[.35458,.90834,.13383],[.04823,.01566,.83777]])/.6; b=(a*(a+.0245786)-.000090537)/(a*(.983729*a+.4329510)+.238081); return np.clip(b@np.array([[1.60475,-.10208,-.00327],[-.53108,1.10813,-.07276],[-.07367,-.00605,1.07602]]),0,1)
S={'day':('kloofendal_48d_partly_cloudy_puresky',.62,1.0),'sunset':('qwantani_sunset_puresky',.30,1.38),'night':('qwantani_moonrise_puresky',.105,.9)}
for st in sys.argv[1:] or S:
    n,ex,sat=S[st]; a=ph.readhdr(ph.hdri(n,'4k')); H=a.shape[0]; lo=int(round(H/2*(1-LOW))); a=a[:lo]*ex
    y=(a@np.array([.2126,.7152,.0722]))[...,None]; a=np.maximum(y+(a-y)*sat,0); c=aces(a); c=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055); rng=np.random.default_rng(1); c=c*255+rng.random(c.shape)-.5
    im=Image.fromarray(np.clip(c,0,255).astype('uint8')); h=int(W/4*(1-LOW)); im=im.resize((W,h),Image.LANCZOS); im.save(OUT+f'sky-{st}.webp',quality=86,method=5); print(st,im.size,os.path.getsize(OUT+f'sky-{st}.webp')//1024,'KB')
