# ملفات الضوء المفكوك للعبة (بعد basis.py). basis_out.py tex | vb  (الأول صور ومجسّات، والثاني ضوء النقاط: يحتاج basis-vb.mjs قبله وبعده)
import sys,os,json; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
import ph,numpy as np
SITE=os.environ.get('SITE',''); PRE=SITE+'-' if SITE else ''; O=ph.R+('/out_'+SITE+'/' if SITE else '/out/'); OUT=os.environ.get('OUT') or H+'/../../apps/shared/villa/'; ZZ='T' if SITE=='beach' else 'TR' if SITE=='drive' else 'GT' if SITE=='ship' else 'GBT'
PT=('gl','sk','u1','u4','u14','u40'); RNG={'gl':.6,'sk':1.3,'u1':1.4,'u4':1.4,'u14':1.4,'u40':1.4,'lp':4.}; LUM=np.array([.3,.59,.11],np.float32)
enc=lambda x,r:np.clip(x/r,0,1)**(1/3.)
if sys.argv[1]=='tex':
    from PIL import Image; rng=np.random.default_rng(5); tot=0; ONE=tuple(sys.argv[2:])   # tex lp = قطعة وحدة بس
    def sv(a,f,q):
        global tot
        a=np.clip(a*255+rng.random(a.shape)-.5,0,255).round().astype('uint8'); Image.fromarray(a).save(OUT+f,quality=q,method=6); tot+=os.path.getsize(OUT+f); print(f,a.shape,os.path.getsize(OUT+f)//1024,'KB')
    def half(x): return (x[0::2,0::2]+x[1::2,0::2]+x[0::2,1::2]+x[1::2,1::2])/4
    for z in ZZ:
        for s in ONE or PT+('lp',):
            a=np.load(O+f'lm_{s}_{z}.npy').astype(np.float32); m=a[...,3]>0; x=a[...,:3] if s=='lp' else (a[...,:3]@LUM)[...,None]; x=x.copy(); x[~m]=0; c=m.copy()
            for _ in range(10):
                if m.all(): break
                acc=np.zeros_like(x); w=np.zeros(m.shape,np.float32)
                for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): mm=np.roll(m,(dy,dx),(0,1)); acc+=np.roll(x,(dy,dx),(0,1))*mm[...,None]; w+=mm
                q=(~m)&(w>0); x[q]=acc[q]/w[q][:,None]; m|=q
            x[~m]=x[c].mean(0); big=s[0]=='u'
            if not big and x.shape[0]>=1536: x=half(x)
            if s=='lp':   # اللمبات: السطوع بصورة، ولونها لحاله بصورة صغيرة بدون ضغط. لو كانوا مع بعض يخلّي الضغط بقع وردية وخضرا على الجدران بالليل
                l=np.maximum((x@LUM)[...,None],1e-6); n=x.shape[0]//256; w=np.minimum(l,.5)+1e-4; k=x/l*w; d=lambda a:a.reshape(256,n,256,n,-1).mean((1,3)); k,w=d(k),d(w)
                for _ in range(6): k,w=[(a+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/5 for a in (k,w)]
                k=np.clip(k/w/2.5*255,0,255).round().astype('uint8'); f=f'{PRE}b-lk-{z}.webp'; Image.fromarray(k).save(OUT+f,lossless=True,quality=100,method=6); tot+=os.path.getsize(OUT+f); print(f,k.shape,os.path.getsize(OUT+f)//1024,'KB'); x=l
            sv(enc(x[...,0],RNG[s]),f'{PRE}b-{s}-{z}.webp',80 if big else 90 if s=='lp' else 86)
    if ONE: sys.exit()
    # صور الانعكاس: ٧ أجزاء بورقة وحدة لكل منطقة (٢×٤ كل وحدة ٢٥٦×١٢٨)
    for z in ('T' if SITE else 'GBT'):
        A=np.zeros((512,512,3),np.float32)
        for i,s in enumerate(PT+('lp',)): a=np.load(O+f'rf_{s}_{z}.npy').astype(np.float32); a=half(np.minimum(a,30)); a=a if s=='lp' else np.repeat((a@LUM)[...,None],3,-1); y,x=divmod(i,2); A[y*128:y*128+128,x*256:x*256+256]=enc(a,12. if s=='lp' else 2.)
        sv(A,f'{PRE}b-rf-{z}.webp',88)
    D={}
    for s in PT+('lp',): D[s]=[[[round(v,2) for v in p[0]]]+[([round(c,3) for c in q] if s=='lp' else round(float(np.dot(q,LUM)),3)) for q in p[1:]] for p in json.load(open(O+f'sh_{s}.json'))]
    json.dump(D,open(OUT+PRE+'b-sh.json','w'),separators=(',',':')); print('total KB',(tot+os.path.getsize(OUT+PRE+'b-sh.json'))//1024)
if sys.argv[1]=='vb':
    import bpy; from mathutils.kdtree import KDTree
    bpy.ops.wm.open_mainfile(filepath=ph.R+('/baked_'+SITE+'.blend' if SITE else '/baked.blend')); M=json.load(open(O+'raw/vb.json')); raw=np.fromfile(O+'raw/vb.in',np.float32).reshape(-1,12); out=np.zeros((len(raw),12),np.uint8); E=enc; EX={'day':1.35,'sunset':.95,'night':1.55}; G={'day':.5,'sunset':.85,'night':1.2}
    for z in ('VW' if SITE=='drive' else 'V'):
        sf='W' if z=='W' else ''; o=bpy.data.objects['Z_'+z]; n=len(o.data.vertices); co=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',co); co=co.reshape(-1,3); mw=np.array(o.matrix_world); co=co@mw[:3,:3].T+mw[:3,3]; co=np.stack([co[:,0],co[:,2],-co[:,1]],1); kd=KDTree(n)
        for i,c in enumerate(co): kd.insert(c,i)
        kd.balance(); old=np.concatenate([enc(np.load(O+f'vl_{s}{sf}.npy').astype(np.float32)*2**EX[s]*G[s],4.) for s in ('day','sunset','night')],1)
        B=np.stack([enc(np.load(O+f'vl_{s}{sf}.npy').astype(np.float32)@LUM,RNG[s]) for s in PT],1); L=enc(np.load(O+f'vl_lp{sf}.npy').astype(np.float32),4.); bad=0
        for m in M:
            if m['z']!=z: continue
            for i in range(m['o'],m['o']+m['n']):
                q=raw[i]; c=kd.find_n(q[:3],6); d0=c[0][2]; best=min((np.abs(old[k]-q[3:12]).sum()+max(0,d-d0)*8,k,d) for _,k,d in c); k=best[1]; bad+=best[2]>.05; out[i,:6]=np.round(B[k]*255); out[i,8:11]=np.round(L[k]*255)
        print(z,n,'بعيد',bad)
    out.tofile(O+'raw/vb.out'); print('verts',len(out))
