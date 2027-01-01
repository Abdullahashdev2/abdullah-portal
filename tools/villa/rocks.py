# أعمدة الصخر وقوس الصخر: مجسّمات منحوتة (مو من خريطة الارتفاع). rocks.py gen | light
import numpy as np,sys,os,json,math,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); R=os.path.dirname(os.path.abspath(__file__)); O=R+'/isles/'; f4=np.float32; N=2048; C=4.; ST=('day','sunset','night')
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def hsh(i,j,k,s): h=(i*374761393+j*668265263+k*2147483647+s*1274126177)&0xffffffff; h=((h^(h>>13))*1274126177)&0xffffffff; return ((h^(h>>16))&0xffff)/32767.5-1
def vn(p,s):
    i=np.floor(p).astype(np.int64); f=p-i; f=f*f*f*(f*(f*6-15)+10); o=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): o=o+hsh(i[...,0]+a,i[...,1]+b,i[...,2]+c,s)*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return o
def fbm(p,s,o=4,g=.5):
    v=0;a=1;t=0
    for i in range(o): v=v+vn(p*2.03**i+i*17.3,s+i*7)*a; t+=a; a*=g
    return v/t
def ridge(p,s,o=3): return 1-2*np.abs(fbm(p,s,o))
def carve(p,nr,cap,S,s):
    """p نقطة، nr اتجاه برّا، cap كم هي بالقمة، S الحجم"""
    y=p[...,1]; q=p/np.array([1,1.6,1]); d=S*(.42*fbm(q/(S*1.25),s,3)+.20*ridge(p/(S*.62),s+50,3)); fl=fbm(p*np.array([1/10.,1/60.,1/10.]),s+90,3); d+=(3.4*fl-1.6*np.abs(fbm(p*np.array([1/5.,1/34.,1/5.]),s+110,2)))*(1-cap*.75)
    l=y/15.+1.1*fbm(p/55.,s+130,2); l=l-np.floor(l); d+=(1.9*(ss(0,.75,l)-ss(.82,1,l))-.9)*(1-cap*.6); d+=1.25*fbm(p/5.,s+150,3); d-=3.1*np.exp(-((y-1.2)/2.3)**2)*(1-cap)
    return p+nr*d[...,None]
def grid(P,closeT=True):
    """شبكة (صفوف، لفّات) → نقاط ومثلثات ونواظم"""
    nt,na=P.shape[:2]; I=np.arange(nt*na).reshape(nt,na); a=I[:-1]; b=np.roll(I,-1,1)[:-1]; c=I[1:]; d=np.roll(I,-1,1)[1:]; T=np.concatenate([np.stack([a,c,b],-1).reshape(-1,3),np.stack([b,c,d],-1).reshape(-1,3)]); V=P.reshape(-1,3); return V,T
def tower(cx,cz,r,H,s,el=1.,ang=0.,lean=(0,0),na=120,nt=92):
    t=np.linspace(0,1,nt)[:,None]; th=np.linspace(0,2*np.pi,na,endpoint=False)[None,:]; k=.70; side=np.clip(t/k,0,1); u=np.clip((t-k)/(1-k),0,1); y0=H*.83; y=np.where(t<k,-9+(y0+9)*side,y0+(H-y0)*np.sin(u*np.pi/2)); w=np.where(t<k,1.06-.22*side**1.4,.84*np.cos(u*np.pi/2)**.75); cap=ss(0,.5,u)
    X=np.cos(th)*w*r*el; Z=np.sin(th)*w*r/el; ca,sa=math.cos(ang),math.sin(ang); x=X*ca-Z*sa; z=X*sa+Z*ca; f=np.clip(y/H,0,1)**1.5; P=np.stack(np.broadcast_arrays(cx+x+lean[0]*f,y+0*x,cz+z+lean[1]*f),-1); nr=np.stack(np.broadcast_arrays(np.cos(th+ang)*np.cos(cap*np.pi/2*.9),np.sin(cap*np.pi/2*.9)+0*th,np.sin(th+ang)*np.cos(cap*np.pi/2*.9)),-1)
    return grid(carve(P,nr,np.broadcast_to(cap,P.shape[:2]),r,s))
def arch(c,u,A=64,B=88,s=900,na=72,nt=170):
    al=np.radians(np.linspace(-16,196,nt))[:,None]; be=np.linspace(0,2*np.pi,na,endpoint=False)[None,:]; U=np.array([u[0],0,u[1]]); W=np.array([-u[1],0,u[0]]); Y=np.array([0,1,0]); cen=np.array([c[0],0,c[1]])+np.cos(al)[...,None]*A*U+(4+B*np.sin(al))[...,None]*Y
    out=np.cos(al)[...,None]*U+np.sin(al)[...,None]*Y; top=np.clip(np.sin(al),0,1)**1.5; rr=25*(1-top)+13.5*top; nr=np.cos(be)[...,None]*out+np.sin(be)[...,None]*W; P=cen+(rr[...,None]*np.cos(be)[...,None])*out+(rr*(1+.35*top))[...,None]*np.sin(be)[...,None]*W; P=np.broadcast_to(P,(nt,na,3)); nr=np.broadcast_to(nr,P.shape); cap=ss(.45,.95,nr[...,1]*1.)
    return grid(carve(P,nr,cap,19,s))
ARCH=dict(c=(165.,-1335.),u=(math.cos(.50),math.sin(.50)))
def gen():
    t=time.time(); rng=np.random.default_rng(21); L=[]
    for i,(cx,cz,r,H) in enumerate([(-330,-1180,34,92),(-262,-1338,46,168),(-120,-1500,40,206),(-20,-1262,22,64),(10,-1610,30,120),(330,-1560,44,232),(420,-1330,36,150),(470,-1165,24,74),(560,-1500,40,128),(300,-1120,17,44)]):
        L.append((cx,cz,r,H)); m=rng.integers(1,4)
        for j in range(m): a=rng.uniform(0,6.28); d=r*rng.uniform(1.05,1.7); q=rng.uniform(.32,.62); L.append((cx+math.cos(a)*d,cz+math.sin(a)*d,r*q,H*rng.uniform(.22,.62)))
    V=[];T=[];o=0
    for i,(cx,cz,r,H) in enumerate(L):
        big=r>20; v,f=tower(cx,cz,r,H,400+i*23,rng.uniform(.85,1.2),rng.uniform(0,3),rng.normal(0,r*.14,2),128 if big else 72,100 if big else 60); V.append(v);T.append(f+o);o+=len(v)
    nT=sum(map(len,V)); v,f=arch(ARCH['c'],ARCH['u']); V.append(v);T.append(f+o); V=np.concatenate(V).astype(f4);T=np.concatenate(T); fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); n=np.zeros_like(V)
    for k in range(3): np.add.at(n,T[:,k],fn)
    n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6); ok=(n[:,0]*(0)+1)>0
    veg=ss(.34,.74,n[:,1]+.34*fbm(V/16.,777,3)+.10*fbm(V/4.,778,2))*ss(5,16,V[:,1]+6*fbm(V/20.,779,2)); np.savez(O+'rocks.npz',V=V,n=n,T=T,veg=veg,nT=nT,L=np.array(L))
    rh=np.full((N,N),-60,f4); i=np.clip((V[:,0]/C+N//2).round().astype(int),1,N-2); j=np.clip((V[:,2]/C+N//2).round().astype(int),1,N-2); np.maximum.at(rh,(j,i),V[:,1]); a=rh.copy(); np.save(O+'rockh.npy',rh)
    # بدون القوس: للطيران وعمق البحر حول الصخر
    rt=np.full((N,N),-60,f4); q=np.arange(len(V))<nT; np.maximum.at(rt,(j[q],i[q]),V[q,1]); np.save(O+'rockt.npy',rt); ax=(np.arange(N)-N//2)*C; sh=np.full((N,N),-60,f4); z0,z1=int(-1900/C)+N//2,int(-850/C)+N//2; x0,x1=int(-620/C)+N//2,int(820/C)+N//2; XX,ZZ=np.meshgrid(ax[x0:x1],ax[z0:z1]); D=np.full(XX.shape,1e9)
    AR=[(ARCH['c'][0]+k*ARCH['u'][0]*64,ARCH['c'][1]+k*ARCH['u'][1]*64,25,0) for k in (-1,1)]
    for cx,cz,r,H in L+AR: D=np.minimum(D,np.hypot(XX-cx,ZZ-cz)-r)
    sh[z0:z1,x0:x1]=np.where(D<0,1.5,-.6-D*.30-.004*D*D); np.save(O+'shelf.npy',sh)
    # شجر فوق الصخر
    c=np.nonzero((veg>.75)&(n[:,1]>.55)&(V[:,1]>14))[0]; rng.shuffle(c); cell={}; keep=[]
    for a in c:
        g=tuple((V[a]//[6.5,9,6.5]).astype(int))
        if g in cell: continue
        cell[g]=1; keep.append(a)
    keep=np.array(keep)[:520]; ty=1+(rng.random(len(keep))*3).astype(int); sz=np.where(ty==3,rng.uniform(2.5,5,len(keep)),rng.uniform(4,8.5,len(keep))); np.savez(O+'rtrees.npz',i=keep,ty=ty,sz=sz,rn=rng.random(len(keep))); json.dump(dict(c=ARCH['c'],u=ARCH['u']),open(O+'arch.json','w')); print('rocks',len(V),len(T),'trees',len(keep),round(time.time()-t,1))
def light():
    t=time.time(); Z=np.load(O+'rocks.npz'); V,n=Z['V'],Z['n']; h=np.maximum(np.load(O+'h.npy'),np.load(O+'rockh.npy')).astype(f4); h=np.maximum(h,0); A,E=24,10; M=len(V); p=V+n*2.5; p[:,1]=V[:,1]+np.maximum(n[:,1],0)*1.5
    def smp(x,z): a=x/C+N//2; b=z/C+N//2; i=np.clip(a.astype(int),0,N-2); j=np.clip(b.astype(int),0,N-2); return np.minimum(np.minimum(h[j,i],h[j,i+1]),np.minimum(h[j+1,i],h[j+1,i+1]))*.35+.65*h[np.clip(np.round(b).astype(int),0,N-1),np.clip(np.round(a).astype(int),0,N-1)]
    dst=6*1.27**np.arange(22); hz=np.zeros((M,A),f4)
    for a in range(A):
        c,s=math.cos(2*math.pi*a/A),math.sin(2*math.pi*a/A)
        for d in dst: hz[:,a]=np.maximum(hz[:,a],(smp(p[:,0]+c*d,p[:,2]+s*d)-p[:,1])/d)
    hz=np.arctan(hz); out=[]
    for s in ST:
        m=json.load(open(O+f'sun_{s}.json')); rad=np.array(m['rad']); S=np.array(m['sun']); so=np.zeros((M,3)); V_=np.zeros(M)
        for a in range(A):
            cx,cz=math.cos(2*math.pi*a/A),math.sin(2*math.pi*a/A)
            for e in range(E):
                e0,e1=math.pi/2*e/E,math.pi/2*(e+1)/E; w=np.clip((e1-hz[:,a])/(e1-e0),0,1); q=(e0+e1)/2; d=n[:,0]*cx*math.cos(q)+n[:,1]*math.sin(q)+n[:,2]*cz*math.cos(q); dw=(math.sin(e1)-math.sin(e0))*2*math.pi/A*w; V_+=math.sin(q)*dw/math.pi; so+=(np.maximum(d,0)*dw)[:,None]*rad[a,e]
        vis=np.ones(M)
        for d in 7*1.2**np.arange(28): vis=np.minimum(vis,ss(-.02,.05,(p[:,1]+S[1]/math.hypot(S[0],S[2])*d-smp(p[:,0]+S[0]/math.hypot(S[0],S[2])*d,p[:,2]+S[2]/math.hypot(S[0],S[2])*d))/d+.02))
        flat=np.array(m['flat']); dn=(.5-.5*n[:,1])[:,None]; e=so*m['k']/math.pi+(np.clip(n@S,0,1)*vis)[:,None]*np.array(m['sunE'])+dn*flat*(.16 if s!='sunset' else .26)*(.4+.6*np.clip(V_,0,1))[:,None]+flat*.035; out.append(e); print(s,np.round(np.median(e,0),3),np.round(np.percentile(e,97,axis=0),3),round(time.time()-t,1))
    np.save(O+'rocks_l.npy',np.concatenate(out,1).astype(f4)); cav=np.ones(M,f4); B=np.concatenate([V,n,Z['veg'][:,None],np.concatenate(out,1)],1).astype(f4); os.makedirs(O+'raw',exist_ok=True); B.tofile(O+'raw/rk-v.bin'); Z['T'].astype('<u4').tofile(O+'raw/rk-i.bin'); json.dump([M,int(Z['T'].size)],open(O+'raw/rk.json','w'))
if __name__=='__main__': globals()[sys.argv[1]]()
