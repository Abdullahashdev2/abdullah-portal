# نسخ خفيفة من الأماكن (تنشاف من فوق): لون كل نقطة = لون الخامة × الضوء المحسوب، لثلاث أوقات
import numpy as np,json,os,re,sys; from PIL import Image
R=os.path.dirname(os.path.abspath(__file__)); G=R+'/../../apps/shared/villa/'; O=R+'/isles/raw/'; f4=np.float32; js=open(G+'villa.js').read()
FL={m[0]:[float(x) for x in m[1].split(',')[:3]] for m in re.findall(r"(\w+): \[([\d., ]+)\]",js[js.index('const FLAT'):js.index('ألوان صبغ')])}; ST=('day','sunset','night'); tex={}
def avg(n,pr):
    n={'leaf':'props','dune':'sand'}.get(n,n)
    if n in FL: return np.array(FL[n],f4)
    f=G+f'm-{pr if n=="props" else n}-d.webp'
    if not os.path.exists(f): return None
    return ((np.asarray(Image.open(f).convert('RGB').resize((32,32),Image.BOX))/255.)**2.2).mean((0,1)).astype(f4)
GLOW={'day':1.1,'sunset':2.4,'night':3.6}; res=[]
for site,d,pre,pr in (('villa','out','','props'),('hub','out_hub','hub-','props_hub'),('beach','out_beach','beach-','props_beach')):
    D=R+f'/{d}/raw/'; M=json.load(open(D+'m.json')); V=open(D+'v.bin','rb').read(); I=open(D+'i.bin','rb').read(); P=[];C=[];T=[];off=0; lm={}
    for m in M:
        n=m['n']; z=m['z']
        if n in ('sheer','cotton','velvet','linen','wool','tan','carpet','fire','led','leaf','props','brass') : continue
        if site=='beach' and n in ('dune','cliff','grass','sand','rocks','reed','rope','black','white'): continue
        if site=='villa' and n in ('cliff','grass','rocks','soil'): continue
        if m['r']<.5: continue
        a=np.frombuffer(V,np.uint8,m['vc']*m['st'],m['vo']).reshape(m['vc'],m['st']); p=a[:,:6].copy().view('<u2').astype(f4)/65535*m['ext']+np.array(m['lo'],f4); ix=np.frombuffer(I,'<u4',m['ic'],m['io']).reshape(-1,3).astype(np.int64); cols=[]
        for k,s in enumerate(ST):
            if z=='X':
                c={'glow':np.array([1,.84,.62])*GLOW[s]*1.2,'water':np.array({'day':[.10,.48,.56],'sunset':[.16,.30,.36],'night':[.05,.28,.33]}[s]),'pool':np.array([.1,.4,.45])}.get(n)
                if c is None: cols=None; break
                cols.append(np.tile(c.astype(f4),(len(p),1))); continue
            b=avg(n,pr)
            if b is None: cols=None; break
            if z=='V' and m['st']==32: l=(a[:,20+k*4:23+k*4].astype(f4)/255)**3*4
            else:
                if (s,z) not in lm: lm[s,z]=(np.asarray(Image.open(G+f'{pre}lm-{s}-{z}.webp').convert('RGB'))/255.).astype(f4)**3*4
                L=lm[s,z]; uv=a[:,16:20].copy().view('<u2').astype(f4)/65535; h,w=L.shape[:2]; l=L[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]
            cols.append(b*l)
        if cols is None: print('skip',site,n,z); continue
        P.append(p); C.append(np.concatenate(cols,1)); T.append(ix+off); off+=len(p)
    P=np.concatenate(P);C=np.concatenate(C);T=np.concatenate(T); far=np.abs(P).max(1)<(40 if site!='beach' else 24); keep=far[T].all(1); T=T[keep]
    q=np.concatenate([np.round(P*50),np.round(np.clip(C/4,0,1)**(1/3)*20)],1).astype(np.int32); _,fi,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P=P[fi]; C=C[fi]; T=inv[T]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; print('weld',len(P))
    np.concatenate([P,np.clip(C,0,4)],1).astype(f4).tofile(O+f'mk-{site}-v.bin'); T.astype('<u4').tofile(O+f'mk-{site}-i.bin'); res.append([site,len(P),int(T.size)]); print(site,len(P),len(T),P.min(0),P.max(0))
json.dump(res,open(O+'mk.json','w'))
