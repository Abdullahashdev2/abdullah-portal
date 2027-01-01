import subprocess,json,os,io,concurrent.futures as cf
import numpy as np
R=os.path.dirname(os.path.abspath(__file__))
def get(u,p):
    if os.path.exists(p) and os.path.getsize(p)>0: return p
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for i in range(3):
        r=subprocess.run(['curl','-sf','-m','180','-o',p+'.part',u])
        if r.returncode==0: os.replace(p+'.part',p); return p
    raise RuntimeError('fail '+u)
def files(n):
    p=f'{R}/meta/{n}.json'; get(f'https://api.polyhaven.com/files/{n}',p); d=json.load(open(p)); assert len(d)>1 or 'hdri' in d or 'gltf' in d,n; return d
def hdri(n,res='1k'): d=files(n); return get(d['hdri'][res]['hdr']['url'],f'{R}/hdr/{n}_{res}.hdr')
def tonemapped(n): d=files(n); return get(d['tonemapped']['url'],f'{R}/hdr/{n}.jpg')
def tex(n,res='1k',maps=('Diffuse','nor_gl','Rough')):
    d=files(n); o={}
    for m in maps:
        if m in d:
            r=res if res in d[m] else sorted(d[m])[0]; f=d[m][r].get('jpg') or d[m][r].get('png'); o[m]=get(f['url'],f'{R}/tex/{n}/{m}_{r}.'+f['url'].split('.')[-1])
    return o
def model(n,res='1k'):
    d=files(n)['gltf'][res]['gltf']; base=f'{R}/mdl/{n}/'; get(d['url'],base+n+'.gltf')
    for k,v in d.get('include',{}).items():
        if '..' in k or k.startswith('/'): continue
        get(v['url'],base+k)
    return base+n+'.gltf'
def readhdr(p):
    b=open(p,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); _,h,_,w=b[i:j].split(); h,w=int(h),int(w); q=j+1; a=np.frombuffer(b,np.uint8); out=np.zeros((h,w,4),np.uint8)
    for y in range(h):
        q+=4
        for c in range(4):
            x=0; row=out[y,:,c]
            while x<w:
                n=int(a[q]); q+=1
                if n>128: n-=128; row[x:x+n]=a[q]; q+=1
                else: row[x:x+n]=a[q:q+n]; q+=n
                x+=n
    e=out[...,3].astype(np.int32); f=np.where(e>0,np.ldexp(1.0,e-136),0.0); return (out[...,:3]*f[...,None]).astype(np.float32)
def aces(x):
    x=x*0.9; return np.clip((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0,1)
