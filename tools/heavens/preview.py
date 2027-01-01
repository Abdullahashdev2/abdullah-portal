# معاينة ألوان السماء: صف لكل ارتفاع شمس
import numpy as np,json,struct,sys
from PIL import Image,ImageDraw
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[4:8])[0]; J=json.loads(b[8:8+n]); a=np.frombuffer(b,'<f2',offset=8+n).astype(np.float32); m=len(J['sun'])*J['el']*J['az']*6; return J,a[:m].reshape(len(J['sun']),J['el'],J['az'],6),a[m:]
def aces(x):
    a=x@np.array([[.59719,.07600,.02840],[.35458,.90834,.13383],[.04823,.01566,.83777]])/.6; b=(a*(a+.0245786)-.000090537)/(a*(.983729*a+.4329510)+.238081); return np.clip(b@np.array([[1.60475,-.10208,-.00327],[-.53108,1.10813,-.07276],[-.07367,-.00605,1.07602]]),0,1)
if __name__=='__main__':
    J,A,_=load(sys.argv[1]); SAT=float(sys.argv[3]) if len(sys.argv)>3 else 1.3; EXQ=float(sys.argv[4]) if len(sys.argv)>4 else .6; SE=np.array(J['sun']); K=np.array(J['k']); W,H=420,150; rows=[]
    for se,ev in [(40,None),(14,None),(6,None),(3,None),(1.5,None),(.2,None),(-1,None),(-3,None),(-5,None),(-8,None),(-12,None),(-17,None)]:
        u=np.interp(se,SE,np.arange(len(SE))); i=min(int(u),len(SE)-2); f=u-i; P=A[i]*(1-f)+A[i+1]*f; k=np.exp(np.log(K[i])*(1-f)+np.log(K[i+1])*f)
        az=np.radians(np.linspace(-170,170,W))[None]; el=np.radians(np.linspace(75,0,H))[:,None]; ua=(np.abs(az)/np.pi)**(1/1.5)*(J['az']-1); ue=np.sqrt(el/(np.pi/2))*(J['el']-1); ua,ue=np.broadcast_arrays(ua,ue); ia=np.minimum(ua.astype(int),J['az']-2); ie=np.minimum(ue.astype(int),J['el']-2); fa=(ua-ia)[...,None]; fe=(ue-ie)[...,None]; q=(P[ie,ia]*(1-fa)+P[ie,ia+1]*fa)*(1-fe)+(P[ie+1,ia]*(1-fa)+P[ie+1,ia+1]*fa)*fe
        s=np.radians(se); c=np.cos(el)*np.cos(az)*np.cos(s)+np.sin(el)*np.sin(s); g=.78; pm=3/(8*np.pi)*(1-g*g)*(1+c*c)/((2+g*g)*(1+g*g-2*g*c)**1.5); x=q[...,:3]+q[...,3:]*pm[...,None]; lum=(x@np.array([.2126,.7152,.0722])).mean(); e=min(.30/lum,1.1/np.quantile(x.max(-1),.985)); x=np.maximum(0,(lambda y:y+(x-y)*SAT)((x@np.array([.2126,.7152,.0722]))[...,None])); e=min(.16/lum,EXQ/np.quantile(x.max(-1),.985)); x=aces(x*e); x=np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055); im=Image.fromarray((x*255).astype('uint8')); ImageDraw.Draw(im).text((4,4),f'{se}  L={lum*k:.2e}',fill=(255,255,255)); rows.append(np.asarray(im))
    n=3; G=[np.concatenate(rows[i:i+n],1) for i in range(0,len(rows),n)]; Image.fromarray(np.concatenate(G,0)).save(sys.argv[2],quality=90)
