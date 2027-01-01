"""ليل: نشيل وهج القمر المحروق من صورة السماء (القمر نفسه يرسمه skyDome بشكل حقيقي)"""
import numpy as np, sys
from PIL import Image
src,out=sys.argv[1:3]; a=np.asarray(Image.open(src).convert('RGB')).astype('f4')/255; H,W,_=a.shape; low=-.06; L=a**2.2
el=((1-(np.arange(H)+.5)/H)*(1-low)+low)*np.pi/2; az=((np.arange(W)+.5)/W-.6)*2*np.pi; E,A=np.meshgrid(el,az,indexing='ij'); e0=np.radians(13.9)
def px(E,A): return ((1-(E/(np.pi/2)-low)/(1-low))*H-.5, ((A/(2*np.pi)+.6)%1)*W-.5)
def samp(y,x):
    y=np.clip(y,0,H-1.001); x0=np.floor(x).astype(int); y0=y.astype(int); fx=(x-x0)[...,None]; fy=(y-y0)[...,None]; x1=(x0+1)%W; x0=x0%W; y1=np.minimum(y0+1,H-1); return (L[y0,x0]*(1-fx)+L[y0,x1]*fx)*(1-fy)+(L[y1,x0]*(1-fx)+L[y1,x1]*fx)*fy
# إحداثيات محلية حول القمر (زاوية ومن أي جهة)
dx=np.cos(E)*np.sin(A); dy=np.cos(e0)*np.sin(E)-np.sin(e0)*np.cos(E)*np.cos(A); dz=np.sin(e0)*np.sin(E)+np.cos(e0)*np.cos(E)*np.cos(A); ang=np.arctan2(np.hypot(dx,dy),dz); ph=np.arctan2(dy,dx); D=np.degrees(ang)
def at(d,p):
    d=np.radians(d); x=np.sin(d)*np.cos(p); y=np.sin(d)*np.sin(p); z=np.cos(d); s=np.sin(e0)*z+np.cos(e0)*y; c=np.cos(e0)*z-np.sin(e0)*y; return samp(*px(np.arcsin(np.clip(s,-1,1)),np.arctan2(x,c)))
R0,R1=9.,11.; m=D<R1; d=D[m]; p=ph[m]; dd=R0*.72+d*(R1-R0*.72)/R1; new=at(dd,p)
# بالوسط الجهات تختلف: نخلط مع متوسط الحلقة حسب الارتفاع
rp=np.linspace(-np.pi,np.pi,181)[:-1]; ring=at(np.full(180,R0*.72),rp); up=np.sin(rp); q=np.polyfit(up,ring,2); yy=np.sin(p)*d/(R0*.72); base=np.stack([np.polyval(q[:,k],np.clip(yy,-1,1)) for k in range(3)],1); w=np.clip(1-d/6.5,0,1)[:,None]; w=w*w*(3-2*w); new=new*(1-w)+base*w; O=L.copy(); O[m]=new
g=1-.42*np.exp(-(D/24.)**2); O*=g[...,None]; O=np.clip(O,0,1)**(1/2.2); rng=np.random.default_rng(1); Image.fromarray((O*255+rng.uniform(0,1,O.shape)).clip(0,255).astype('u1')).save(out,quality=92,method=6); print('ok',O.max())
