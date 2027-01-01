# صور السفينة الشراعية (CC0 من Poly Haven: ship_pinnace): لون + ميل وخشونة بنفس ترتيب باقي الأماكن. الأشرعة أنظف، واسم السفينة «مدار»
import os,sys,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
O=ph.R+'/out/tex/'; ph.model('ship_pinnace','2k'); T=ph.R+'/mdl/ship_pinnace/textures/ship_pinnace_'; FONT=os.environ.get('FONT')
op=lambda p,n=2048:np.asarray(Image.open(p).convert('RGB').resize((n,n),Image.LANCZOS),np.float32)
def blur(a,r): return np.stack([np.asarray(Image.fromarray(a[...,i].astype(np.float32),'F').filter(ImageFilter.GaussianBlur(r)) if 0 else gb(a[...,i],r)) for i in range(a.shape[2])],-1) if a.ndim==3 else gb(a,r)
def gb(a,s):
    k=int(s*3)+1; x=np.arange(-k,k+1); g=np.exp(-x*x/(2*s*s)); g/=g.sum(); a=np.apply_along_axis(lambda v:np.convolve(np.pad(v,k,'edge'),g,'valid'),0,a); return np.apply_along_axis(lambda v:np.convolve(np.pad(v,k,'edge'),g,'valid'),1,a)
def fill(a,m,s):   # نملي الممسوح من اللي حوله
    w=(~m).astype(np.float32); d=gb(w,s)+1e-4; f=np.stack([gb(a[...,i]*w,s)/d for i in range(3)],-1); return np.where(m[...,None],f,a)
def grow(m,r): return gb(m.astype(np.float32),r)>.12
for n,k in (('deck','sdeck'),('hull','shull'),('aft','saft'),('details','sdet'),('interior','sint'),('rigging','srig'),('sails','ssail')):
    d=op(T+n+'_diff_2k.jpg'); q=op(T+n+'_nor_gl_2k.jpg'); a=op(T+n+'_arm_2k.jpg')
    if n=='aft':
        y0,y1,x0,x1=462,560,735,1415; R=d[y0:y1,x0:x1].copy(); m=np.zeros(R.shape[:2],bool); m[14:-12,24:-34]=(R[...,0]-R[...,1]*1.02>2)[14:-12,24:-34]; m=grow(m,1.6); rng=np.random.default_rng(3); cl=fill(R,m,7.); cl[m]+=(rng.normal(size=(m.sum(),1))*5)
        N=q[y0:y1,x0:x1].copy(); pl=np.zeros(N.shape[:2],np.float32); pl[14:-14,26:-36]=1; pl=gb(pl,2.)[...,None]; N=N*(1-pl)+np.array([128,128,235],np.float32)*pl; N[...,:2]+=rng.normal(size=N.shape[:2]+(2,))*3*pl
        h,w=m.shape; im=Image.new('L',(w*2,h*2),0); f=ImageFont.truetype(FONT,138); s='مدار'; D=ImageDraw.Draw(im); b=D.textbbox((0,0),s,font=f); D.text((w-(b[0]+b[2])/2,h-4-(b[1]+b[3])/2),s,fill=255,font=f); g=np.asarray(im.resize((w,h),Image.LANCZOS),np.float32)/255
        wear=.75+.25*np.clip(gb(rng.normal(size=g.shape),2.)*4+.5,0,1); al=(g*wear)[...,None]; cl=cl*(1-.55*np.clip(gb(g,2.2)[...,None]-al,0,1)); cl=cl*(1-al)+np.array([176,128,66],np.float32)*al
        H=gb(g,1.2)*2.2; gx=(np.roll(H,-1,1)-np.roll(H,1,1))*60; gy=(np.roll(H,-1,0)-np.roll(H,1,0))*60; N[...,0]-=gx; N[...,1]+=gy; d[y0:y1,x0:x1]=cl; a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*(1-pl)+np.array([255,150,0],np.float32)*pl; q[y0:y1,x0:x1]=np.clip(N,0,255); Image.fromarray(np.clip(d[y0-30:y1+30,x0-40:x1+40],0,255).astype('uint8')).save(ph.R+'/ship/plate.png')
    if n=='sails':
        l=d.mean(-1); m=grow(l<62,2.2); print('ثقوب',m.mean()); d=fill(d,m,9.); q=fill(q,m,9.); l=d.mean(-1,keepdims=True); base=gb(l[...,0],60)[...,None]; x=np.clip(l/np.maximum(base,1),.6,1.25)**.55; d=np.array([196,186,166],np.float32)*x*.86+d*.14
    if n in ('deck','details','aft','hull'): d=255*np.clip(d/255,0,1)**.86
    Image.fromarray(np.clip(d,0,255).astype('uint8')).save(O+k+'_d.png'); Image.fromarray(np.clip(np.dstack([q[...,0],q[...,1],a[...,1]]),0,255).astype('uint8')).save(O+k+'_n.png'); Image.fromarray(a[...,2].astype('uint8')).resize((512,512)).save(O+k+'_m.png')
# خشب السطح: ألواح بطول السفينة
t=ph.tex('wooden_planks','2k'); d=np.rot90(op(t['Diffuse'])).copy(); q=np.rot90(op(t['nor_gl'])).copy(); r=np.rot90(op(t['Rough'])).copy(); nx,ny=q[...,0].copy(),q[...,1].copy(); q[...,0]=255-ny; q[...,1]=nx
d=255*(np.clip(d/255,0,1)**1.12)*np.array([.96,.92,.86],np.float32); Image.fromarray(np.clip(d,0,255).astype('uint8')).save(O+'plank_d.png'); Image.fromarray(np.clip(np.dstack([q[...,0],q[...,1],r[...,0]]),0,255).astype('uint8')).save(O+'plank_n.png')
M=json.load(open(ph.R+'/out/size.json')); M['plank']=2.; json.dump(M,open(ph.R+'/out/size.json','w')); print('ok')
