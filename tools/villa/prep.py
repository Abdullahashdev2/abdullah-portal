# تجهيز الخامات: لون مضبوط + (ميل السطح والخشونة بصورة وحدة)
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,numpy as np,json
from PIL import Image
O=ph.R+'/out/tex/'; os.makedirs(O,exist_ok=True); rng=np.random.default_rng(3)
def L(p,n,m='RGB'): return np.asarray(Image.open(p).convert(m).resize((n,n),Image.LANCZOS),np.float32)/255
def lin(x): return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def srgb(x): x=np.clip(x,0,1); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def save(a,f): Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(O+f)
# name: (source, size m, target mean srgb or None, keep colour 0..1, contrast, rough lo, rough hi, normal strength, res)
M={
 'floor':('marble_01',3.0,(.80,.755,.69),.35,.55,.10,.34,.35,1024),
 'terr':('marble_01',2.4,(.72,.68,.62),.3,.7,.45,.8,.9,1024),
 'wall':('painted_plaster_wall',2.4,(.90,.875,.84),.25,.5,.7,.95,.6,1024),
 'ceil':('laminate_floor_02',2.0,(.70,.54,.38),.9,.8,.45,.7,.7,1024),
 'stone':('stacked_stone_wall',2.0,(.60,.55,.49),.35,.95,.6,.95,1.1,1024),
 'walnut':('teak_veneer',1.1,(.40,.27,.18),.8,.9,.35,.6,.5,1024),
 'oak':('oak_veneer_01',1.6,(.72,.56,.40),.9,.9,.4,.65,.5,1024),
 'blackoak':('black_oak_veneer',1.2,(.25,.215,.19),.5,1.0,.35,.55,.6,1024),
 'bwood':('wood_floor',2.0,(.50,.37,.26),.9,.9,.28,.5,.7,1024),
 'linen':('rough_linen',.42,(.80,.765,.70),.0,1.0,.8,1.,1.0,1024),
 'cotton':('cotton_jersey',.5,(.93,.92,.90),.0,1.0,.8,1.,.8,512),
 'wool':('poly_wool_herringbone',.5,(.78,.72,.63),.0,.8,.9,1.,1.0,1024),
 'velvet':('velour_velvet',.4,(.20,.34,.36),.0,1.,.6,.9,1.,512),
 'grass':('coast_sand_rocks_02',9.,(.30,.36,.18),.9,.9,.8,1.,1.,1024),
 'cliff':('cliff_side',7.,(.47,.39,.31),.75,1.,.7,1.,1.2,1024),
 'bark':('palm_tree_bark',1.2,(.45,.38,.32),.6,1.,.8,1.,1.,512),
}
META={}
for k,(src,size,tgt,keep,con,r0,r1,ns,res) in M.items():
    t=ph.tex(src,'1k'); a=lin(L(t['Diffuse'],res)); y=a@np.array([.2126,.7152,.0722],np.float32); mean=y.mean()
    hue=a/np.maximum(y[...,None],1e-4); hue=hue/ (a.mean((0,1))/mean) ; hue=1+(hue-1)*keep
    T=lin(np.array(tgt,np.float32)); rel=(y/mean)**con; rel/=rel.mean(); save(srgb(hue*rel[...,None]*T),f'{k}_d.png')
    n=L(t['nor_gl'],res)*2-1; n[...,:2]*=ns; n/=np.linalg.norm(n,axis=-1,keepdims=True); r=L(t['Rough'],res,'L') if 'Rough' in t else np.full((res,res),.5,np.float32)
    lo,hi=np.percentile(r,2),np.percentile(r,98); r=r0+(r1-r0)*np.clip((r-lo)/max(hi-lo,1e-3),0,1); save(np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,r]),f'{k}_n.png'); META[k]=size
# رخام أبيض بعروق، فسيفساء مسبح، شرائح خشب: من عندنا بالحساب
def noise(n,oct,seed,p=.5,base=4):
    g=np.random.default_rng(seed); o=np.zeros((n,n),np.float32); amp=1
    f=np.fft.fftfreq(n)*n; kx,ky=np.meshgrid(f,f); k=np.hypot(kx,ky)
    for i in range(oct):
        b=base*2**i; w=np.exp(-((k-b)/(b*.5))**2); s=np.fft.ifft2(np.fft.fft2(g.standard_normal((n,n)))*w).real; o+=amp*s/s.std(); amp*=p
    return o/o.std()
N=1024; yy,xx=np.mgrid[0:N,0:N]/N
def samp(a,u,v): return a[(v%1*N).astype(int)%N,(u%1*N).astype(int)%N]
w1,w2=noise(N,5,1),noise(N,5,2); f=noise(N,4,5,base=1.6); f=samp(f,xx+w1*.03,yy+w2*.03); vein=np.exp(-np.abs(f)*16)*.6*(.4+.6*(noise(N,3,9)>-.2)); f2=samp(noise(N,4,6,base=7),xx+w2*.02,yy+w1*.02); vein2=np.exp(-np.abs(f2)*14)*.2
c=np.array([.93,.925,.91]); d=np.array([.42,.40,.38]); v=np.clip(vein+vein2+np.clip(w1,0,3)*.03,0,1)[...,None]; save(c*(1-v)+d*v,'marble_d.png'); save(np.dstack([np.full((N,N),.5),np.full((N,N),.5),.08+.1*v[...,0]]),'marble_n.png'); META['marble']=2.8
n=512; cells=16; u=(np.mgrid[0:n,0:n]/n*cells); cy,cx=u[0].astype(int),u[1].astype(int); fy,fx=u[0]%1,u[1]%1; R=rng.random((cells,cells)); tcol=np.stack([.16+.16*R,.46+.2*R,.58+.18*R],-1)[cy,cx]; e=np.minimum(np.minimum(fx,1-fx),np.minimum(fy,1-fy)); g=np.clip((e-.03)/.04,0,1)[...,None]; save(tcol*g+np.array([.72,.78,.78])*(1-g),'pool_d.png'); save(np.dstack([np.full((n,n),.5),np.full((n,n),.5),.25+.5*(1-g[...,0])]),'pool_n.png'); META['pool']=.8
# شرائح
w=np.asarray(Image.open(O+'walnut_d.png'),np.float32)/255; n=1024; x=np.arange(n)/n*16; fr=x%1; id=x.astype(int); rr=rng.random(16)*.35+.8
prof=np.clip(np.minimum(fr-.0,.72-fr)/.05,0,1); w=np.rot90(w); w=w*(rr[id]*(.10+.9*prof))[None,:,None]; save(w,'slat_d.png'); nx=np.where((fr<.06)&(fr>0),-.7,np.where((fr>.66)&(fr<.74),.7,0)); save(np.dstack([np.broadcast_to(nx*.5+.5,(n,n)),np.full((n,n),.5),np.broadcast_to(np.where(prof>.1,.5,1.),(n,n))]),'slat_n.png'); META['slat']=1.1
# لوحتان من رسمنا: أفق بحر وكثبان
def paint(w,h,seed,cols,hz):
    yy,xx=np.mgrid[0:h,0:w]; yy=yy/h; xx=xx/w; n1=noise(1024,6,seed,p=.6,base=2)[:h,:w]; n2=noise(1024,6,seed+1,p=.65,base=3)[:h,:w]; br=noise(1024,3,seed+2,base=60)[:h,:w]
    C=np.array(cols,np.float32); t=np.clip(yy+n1*.035,0,1); im=np.zeros((h,w,3),np.float32); k=len(C)-1; f=t*k; i=np.clip(f.astype(int),0,k-1); u=(f-i)[...,None]; u=u*u*(3-2*u); im=C[i]*(1-u)+C[i+1]*u
    for d,(c,o) in enumerate((((.16,.24,.28),.0),((.62,.36,.20),.13),((.22,.15,.13),.27))): e=hz+o+.05*np.sin(xx*(5+d*2)+seed+d)+n2*.012; m=np.clip((yy-e)*60,0,1)[...,None]*.88; im=im*(1-m)+np.array(c)*(1+n2[...,None]*.10)*m
    r=np.hypot((xx-.66)*w/h,(yy-hz+.16)); m=np.clip((.072-r+n2*.002)*70,0,1)[...,None]; im=im*(1-m)+np.array([.93,.66,.36])*m
    return im*(1+br[...,None]*.035)
save(paint(768,512,21,[(.86,.82,.74),(.90,.78,.62),(.85,.60,.42),(.6,.42,.36)],.56),'art1_d.png'); save(paint(512,656,33,[(.80,.80,.76),(.88,.80,.68),(.90,.70,.50),(.7,.45,.34)],.55),'art2_d.png')
json.dump(META,open(ph.R+'/out/size.json','w')); print(len(META))
