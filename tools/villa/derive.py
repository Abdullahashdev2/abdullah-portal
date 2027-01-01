# الأوقات الجاهزة (نهار/غروب/ليل) من الضوء المفكوك، بدل ما نحسبها من جديد. الألوان متعلّمة من مكان محسوب بالطريقتين (الشاطئ)
# derive.py fit  |  SITE=ship derive.py make  |  SITE=ship derive.py gain lp 40  (نقوّي قطعة ضوء كاملة، مثل الفوانيس، بدون حساب جديد)
import sys,os,json,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import ph
PT=('gl','sk','u1','u4','u14','u40'); LUM=np.array([.3,.59,.11],np.float32); STS=('day','sunset','night'); CF=ph.R+'/derive.json'
if sys.argv[1]=='fit':
    O=ph.R+'/out_beach/'; A=[(np.load(O+f'lm_{s}_T.npy').astype(np.float32)) for s in PT+('lp',)]; m=A[0][...,3]>0; idx=np.flatnonzero(m.ravel()); idx=np.random.default_rng(1).choice(idx,120000); B=np.stack([(a[...,:3]@LUM).ravel()[idx] for a in A[:6]],1); LP=A[6][...,:3].reshape(-1,3)[idx]; R={}
    for st in STS:
        y=np.load(O+f'lm_{st}_T.npy').astype(np.float32)[...,:3].reshape(-1,3)[idx]; C=[]
        for c in range(3):
            X=np.concatenate([B,LP[:,c:c+1]],1); act=list(range(7)); w=1/(y[:,c]+.05)
            while True:   # أقل مربعات، بدون ألوان سالبة
                k,*_=np.linalg.lstsq(X[:,act]*w[:,None],y[:,c]*w,rcond=None)
                if (k>=0).all(): break
                act=[a for a,v in zip(act,k) if v>0]
            f=np.zeros(7); f[act]=k; C.append([round(float(v),5) for v in f]); e=X@f
        R[st]=C; print(st,C,'خطأ وسطي',round(float(np.median(np.abs(e-y[:,2])/(y[:,2]+.02))),3))
    json.dump(R,open(CF,'w'))
elif sys.argv[1]=='gain':
    import glob; O=ph.R+f"/out_{os.environ['SITE']}/"; n,k=sys.argv[2],float(sys.argv[3]); D=O+f'.gain_{n}'
    if os.path.exists(D): sys.exit('already applied')
    for f in glob.glob(O+f'lm_{n}_*.npy')+glob.glob(O+f'rf_{n}_*.npy')+[O+f'vl_{n}.npy']: a=np.load(f); d=a.dtype; a=a.astype(np.float32); a[...,:3]*=k; np.save(f,a.astype(d))
    q=json.load(open(O+f'sh_{n}.json')); q=[[p[0]]+[[v*k for v in c] for c in p[1:]] for p in q]; json.dump(q,open(O+f'sh_{n}.json','w')); open(D,'w').write(str(k)); print('gain',n,k)
else:
    SITE=os.environ['SITE']; O=ph.R+f'/out_{SITE}/'; R=json.load(open(CF)); ZZ=sys.argv[2] if len(sys.argv)>2 else 'GT'
    def mix(ld,st):
        C=np.array(R[st],np.float32); y=0
        for i,s in enumerate(PT): y=y+(ld(s)@LUM)[...,None]*C[:,i]
        return y+ld('lp')*C[:,6]
    for st in STS:
        for z in ZZ:
            a0=np.load(O+f'lm_u4_{z}.npy'); q=mix(lambda s:np.load(O+f'lm_{s}_{z}.npy').astype(np.float32)[...,:3],st); np.save(O+f'lm_{st}_{z}.npy',np.concatenate([q,a0[...,3:].astype(np.float32)],-1).astype(np.float16))
        np.save(O+f'rf_{st}_T.npy',mix(lambda s:np.load(O+f'rf_{s}_T.npy').astype(np.float32)[...,:3],st).astype(np.float16)); np.save(O+f'vl_{st}.npy',mix(lambda s:np.load(O+f'vl_{s}.npy').astype(np.float32)[...,:3],st))
        D={s:json.load(open(O+f'sh_{s}.json')) for s in PT+('lp',)}; out=[]
        for p in range(len(D['gl'])): out.append([D['gl'][p][0]]+[[float(v) for v in mix(lambda s:np.array(D[s][p][k],np.float32),st)] for k in range(1,10)])
        json.dump(out,open(O+f'sh_{st}.json','w')); print(st,'ok')
