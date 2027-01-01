# لوحة الشجر + خريطة صغيرة للفحص
from PIL import Image; import json,numpy as np,os
O='isles/'; W=Image.new('RGBA',(1024,512)); I=json.load(open(O+'tr/i.json'))
for i,k in enumerate(['palm','isl','sea','shr']):
    for j,s in enumerate('st'): W.paste(Image.open(O+f'tr/{k}-{s}.png').convert('RGBA'),(i*256,j*256))
a=np.asarray(W).astype(np.float32)/255; al=a[...,3:]; c=a[...,:3]; w=(al>.9)*al; col=c*w
for r in (1,3,8,20):
    for ax in (0,1):
        z=0
        for d in range(-r,r+1,max(1,r//4)): z=z+np.roll(np.concatenate([col,w],-1),d,ax)
        col,w=z[...,:3],z[...,3:]
    f=col/np.maximum(w,1e-6); c=np.where(al>.6,c,np.where(w>1e-6,f,c)) if r==1 else np.where((al>.05)|(done>0),c,np.where(w>1e-6,f,c)); done=(w>1e-6)
Image.fromarray((np.concatenate([np.clip(c,0,1),al],-1)*255+.5).astype('uint8')).save(O+'w/trees.webp',quality=84,method=5,exact=True); print(os.path.getsize(O+'w/trees.webp')//1024,'KB',I)
