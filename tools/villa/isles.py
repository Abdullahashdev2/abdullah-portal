# جزر «سماء مدار»: isles.py gen | light | look (صورة فحص من فوق)
import ctypes,numpy as np,sys,os,json,math,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph; from PIL import Image
R=ph.R; O=R+'/isles/'; L=ctypes.CDLL(R+'/isles.so'); N=2048; C=4.; f4=np.float32; P=lambda a:a.ctypes.data_as(ctypes.c_void_p); cf=ctypes.c_float
os.environ.setdefault('OMP_NUM_THREADS','2')
def noise(sc,oc,seed,n=N,c=C): o=np.empty((n,n),f4); L.noise(P(o),n,cf(c),cf(sc),oc,seed); return o
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
ax=(np.arange(N)-N//2)*C; X,Zz=np.meshgrid(ax.astype(f4),ax.astype(f4))
# الأماكن: x, z (الشمال سالب والبحر قدامها)، وارتفاع أرضها فوق البحر
PL={'hub':(0,0,2.2),'villa':(1180,-1560,10.5),'beach':(-420,1380,.25),'drive':(-1810,-240,9.5)}
#   cx    cz    rx   rz  rot  peak cliff pow ridge seed
K=np.array([
 [1500, -700, 900, 700, .25, 470, 34, 1.45, .95, 11],   # جزيرة الفيلا: جبال وجروف
 [-2050, 250, 620,1050, .12, 330, 30, 1.25, .9, 23],    # جزيرة الطريق
 [-420, 1750, 560, 330, -.1,  44,  0, 1.1, .35, 37],    # جزيرة الرمل والنخل
 [2450, 1650, 760, 640, .5,  640, 60, 1.7, 1., 51],     # جزيرة القمة البعيدة
 [-900,-2500, 700, 480,-.35, 300, 70, 1.15, 1., 67],    # جزيرة الجروف
 [ 700, 1100, 170, 120, .8,   34, 16, .8, .6, 83],
 [-820, -900, 120, 170, .2,   52, 26, .7, .8, 97],
 [ 380,  520,  60,  46, .4,   18, 9, .7, .7, 101],
 [-260, -430,  44,  60, .9,   26, 12, .6, .8, 113],
 [ 560,-2500, 210, 150, .1,   70, 30, .9, .9, 131],
 [-1900,2500, 300, 220, .6,   90, 18, 1., .9, 149],
],f4)
def gen():
    t=time.time(); h=np.empty((N,N),f4); L.height(P(h),N,cf(C),P(K),len(K)); print('height',round(time.time()-t,1),h.max())
    fl=np.zeros((N,N),f4); L.erode(P(h),P(fl),N,1500000,cf(C),77); L.thermal(P(h),N,cf(C),cf(1.9),6)
    L.thermal(P(h),N,cf(C),cf(4.5),2); print('erode',round(time.time()-t,1),h.max())
    # منصات الأماكن
    x,z,y=PL['villa']; dx,dz=X-x,Zz-z; d=np.maximum(np.abs(dx)-34,np.maximum(-dz-20,dz-26)); k=ss(70,0,d); k=np.where(dz<-20,ss(10,0,-20-dz)*ss(80,10,np.abs(dx)-20),k); h[:]=h*(1-k)+(y-.35)*k; sea=-18+noise(60,3,5)*3; cut=ss(-27,-52,dz+noise(30,3,6)*9)*ss(260,90,np.abs(dx)); h[:]=np.where(dz<0,h*(1-cut)+np.minimum(h,sea)*cut,h)
    x,z,y=PL['beach']; dx,dz=X-x,Zz-z; slope=np.clip((dz+7)*.09,-22,1.1)+ss(14,70,dz)*noise(40,4,8)*3.5+ss(14,60,dz)*2.2; k=ss(330,130,np.hypot(dx,(dz+10)*1.25)); k=np.where(dz<-8,ss(420,120,np.hypot(dx,dz*.8)),k); h[:]=h*(1-k)+slope*k
    ROAD_Z=np.arange(-620,700,C); jz=((ROAD_Z/C)+N//2).round().astype(int); i0,i1=int((-2500)/C+N//2),int((-1100)/C+N//2); xs=[]
    for j in jz:
        r=np.nonzero(h[j,i0:i1]>2.5)[0]; xs.append((i0+r.max()-N//2)*C if len(r) else -1700.)
    xs=np.array(xs)-34.; kz=np.exp(-.5*(np.arange(-40,41)/15.)**2); kz/=kz.sum()
    for _ in range(3): lo_=np.minimum(xs,np.convolve(np.pad(xs,40,'edge'),kz,'valid')); xs=np.convolve(np.pad(lo_,40,'edge'),kz,'valid')
    hr=np.array([h[j,int(x/C)+N//2] for j,x in zip(jz,xs)]); hr=np.clip(hr,6,22); hr=np.convolve(np.pad(hr,40,'edge'),kz,'valid'); hr=np.convolve(np.pad(hr,40,'edge'),kz,'valid'); np.save(O+'road.npy',np.stack([xs,ROAD_Z,hr],1)); dr=np.gradient(xs,C)
    for j,x,y,g_ in zip(jz,xs,hr,dr): d=np.abs(ax-x)/math.sqrt(1+g_*g_); k=ss(34,9,d); h[j]=h[j]*(1-k)+(y+np.where(d<7,0,(d-7)*.10*np.sign(x-ax)))*k
    j=int(np.argmin(np.abs(ROAD_Z+240))); print('road',np.round([xs[j],ROAD_Z[j],hr[j]],1)); json.dump([float(xs[j]),float(ROAD_Z[j]),float(hr[j])],open(O+'drive.json','w'))
    x,z,_=PL['hub']; d=np.hypot(X-x,Zz-z); h[:]=np.minimum(h,np.where(d<60,-9,9999)); 
    np.save(O+'h.npy',h); np.save(O+'fl.npy',fl); print('land %',round(float((h>0).mean()*100),1),'max',h.max())
def normals(h,c=C):
    gx=np.gradient(h,c,axis=1); gz=np.gradient(h,c,axis=0); n=np.stack([-gx,np.ones_like(h),-gz],-1); return (n/np.linalg.norm(n,axis=-1,keepdims=True)).astype(f4)
def look(rgb,f,n=1400): Image.fromarray((np.clip(rgb,0,1)**(1/2.2)*255).astype('uint8')).resize((n,n),Image.LANCZOS).save(O+f)
ST={'day':('kloofendal_48d_partly_cloudy_puresky',122,1.0,2**1.35*.42),'sunset':('qwantani_sunset_puresky',108,1.0,2**.95),'night':('qwantani_moonrise_puresky',80,.05,2**1.55)}
def up(a,n=4096): return np.asarray(Image.fromarray(a.astype(f4)).resize((n,n),Image.BICUBIC))
def box(a,r):
    for ax_ in (0,1):
        c=np.cumsum(np.pad(a,[(r+1,r) if k==ax_ else (0,0) for k in range(a.ndim)],'edge'),axis=ax_,dtype=np.float64); n=a.shape[ax_]; a=((np.take(c,np.arange(2*r+1,2*r+1+n),ax_)-np.take(c,np.arange(0,n),ax_))/(2*r+1)).astype(f4)
    return a
lin=lambda f: (np.asarray(Image.open(R+'/tex/'+f).convert('RGB'))/255.).astype(f4)**2.2
def albedo():
    t=time.time(); M=4096; c2=C/2; h=up(np.load(O+'h.npy')); fl=up(np.log1p(np.load(O+'fl.npy'))); n=normals(h,c2); sl=np.sqrt(np.maximum(1/np.maximum(n[...,1],.05)**2-1,0)); a2=(np.arange(M)-M//2)*c2
    nz=lambda sc,oc,sd: noise(sc,oc,sd,M,c2)
    def tile(f,m):  # نص المتر يتكرر كل m متر، مع لفّة ثانية عشان ما يبان
        T=lin(f); k=T.shape[0]; i=(a2/m*k).astype(int)%k; A=T[np.ix_(i,i)]; u,w=np.meshgrid(a2*.77,a2*.64); u2=((u-w)/m*.61*k).astype(int)%k; w2=((u+w)/m*.61*k).astype(int)%k; B=T[w2,u2]; q=ss(-.12,.12,nz(140,3,901))[...,None]; return A*(1-q)+B*q
    big,mid,sm=nz(620,4,401),nz(120,5,402),nz(26,4,403)
    rk=tile('cliff_side/Diffuse_1k.jpg',46); rk2=tile('aerial_rocks_02/Diffuse_1k.jpg',38); rl=(rk*.55+rk2*.45); g=rl.mean(-1,keepdims=True); st=ss(-.5,.5,np.sin(h*.16+mid*5+big*3)+.6*np.sin(h*.47+sm*4))[...,None]
    rock=(g/g.mean())**.9*(np.array([.245,.205,.160],f4)*(1-st)+np.array([.150,.128,.108],f4)*st)*(1+.5*big[...,None])
    gr=tile('aerial_grass_rock/Diffuse_1k.jpg',34); gl=gr.mean(-1,keepdims=True); gl=gl/gl.mean(); wet=np.clip(.45+1.1*big+.55*mid+.10*(fl-1.2)-.16*(sl-.35)+.25*ss(260,20,h)-.1,0,1)[...,None]
    dry=np.array([.205,.168,.082],f4); gn_=np.array([.066,.088,.026],f4); dk=np.array([.030,.046,.016],f4); gs=dry*(1-wet)+gn_*wet; gs=gs*(1-ss(.62,1.,wet))+dk*ss(.62,1.,wet); grass=gs*(.45+.55*gl)*(1+.35*sm[...,None])
    sd=tile('coast_sand_01/Diffuse_1k.jpg',18); sd=sd/sd.mean((0,1)); sand=np.array([.48,.395,.275],f4)*sd**.6*(1+.12*mid[...,None])
    kr=ss(.52,.95,sl+.30*mid+.16*sm-.05*wet[...,0])[...,None]; al=grass*(1-kr)+rock*kr; hi=ss(430,640,h+mid*120)[...,None]*(1-kr); al=al*(1-.6*hi)+np.array([.20,.17,.125],f4)*.6*hi
    gul=ss(3.4,6.5,fl)[...,None]*(1-.6*kr); al=al*(1-.35*gul)+np.array([.22,.185,.13],f4)*.35*gul
    lo=np.where(np.hypot(a2[None,:]-PL['beach'][0],a2[:,None]-PL['beach'][1]-120)<620,9.,2.4); ks=(ss(lo*1.5,lo*.55,h+mid*3+sm*1.5)*ss(.62,.34,sl))[...,None]; al=al*(1-ks)+sand*ks
    wl=ss(1.0,.1,h+sm*.5)[...,None]; al=al*(1-wl*.52); np.save(O+'sandy.npy',ks[::2,::2,0].astype(f4))
    # شجر: أماكن حقيقية (ينرسم قريب مجسّم، ومن بعيد نقطة بالصورة)
    rng=np.random.default_rng(9); T=[]; X2=lambda q:np.clip(((q/c2)+M//2).astype(int),0,M-1); cand=rng.uniform(-3300,3300,(900000,2)); i,j=X2(cand[:,0]),X2(cand[:,1]); hh,ssl,w,k_=h[j,i],sl[j,i],wet[j,i,0],ks[j,i,0]; cl=ss(-.05,.30,mid[j,i]+.45*big[j,i])
    bx,bz=PL['beach'][0],PL['beach'][1]; isB=np.hypot(cand[:,0]-bx,cand[:,1]-bz-150)<640; p=np.where(isB,.20*(k_>.2)*(hh>2.2)*ss(-.2,.3,mid[j,i])+.13*(k_<=.2)*(hh>3),.17*cl*(w>.3)*(ssl<.75)*(hh>4)*(1-k_)*ss(520,330,hh)+.02*(k_>.3)*(hh>2.4))
    for nm,r0 in (('villa',52),('hub',60)): p=p*(np.hypot(cand[:,0]-PL[nm][0],cand[:,1]-PL[nm][1])>r0)
    rd=np.load(O+'road.npy'); p=p*~((cand[:,1]>rd[0,1])&(cand[:,1]<rd[-1,1])&(np.abs(cand[:,0]-np.interp(cand[:,1],rd[:,1],rd[:,0]))<13))
    dz=cand[:,1]-bz; p=p*~((np.abs(cand[:,0]-bx)<16)&(dz<14)); q=rng.random(len(p))<p; c=cand[q]; i,j=i[q],j[q]; isB=isB[q]; kk=k_[q]
    cell={}; keep=[]
    for a in range(len(c)):
        g_=(int(c[a,0]//5),int(c[a,1]//5))
        if g_ in cell: continue
        cell[g_]=1; keep.append(a)
    keep=np.array(keep); c=c[keep]; i,j=i[keep],j[keep]; isB=isB[keep]; kk=kk[keep]; palm=(isB&(rng.random(len(c))<.75))|((kk>.3)); ty=np.where(palm,0,1+(rng.random(len(c))*3).astype(int)); sz=np.where(ty==0,rng.uniform(7,11,len(c)),np.where(ty==1,rng.uniform(6,11,len(c)),np.where(ty==2,rng.uniform(8,13,len(c)),rng.uniform(2.5,5,len(c)))))
    print('trees',len(c),np.bincount(ty)); tr=np.zeros((len(c),6),f4); tr[:,0]=c[:,0]; tr[:,1]=h[j,i]; tr[:,2]=c[:,1]; tr[:,3]=sz; tr[:,4]=ty; tr[:,5]=rng.random(len(c)); np.save(O+'trees.npy',tr)
    dot=np.zeros((M,M),f4); sh=np.zeros((M,M),f4); yy,xx=np.mgrid[-7:8,-7:8]
    def stamp(A,cx,cz,rx,rz,v):
        i,j=int(cx/c2+M//2),int(cz/c2+M//2)
        if 8<i<M-9 and 8<j<M-9: fx,fz=cx/c2+M//2-i,cz/c2+M//2-j; A[j-7:j+8,i-7:i+8]=np.maximum(A[j-7:j+8,i-7:i+8],v*np.clip(1.5-np.hypot((xx-fx)/(rx/c2),(yy-fz)/(rz/c2))*1.1,0,1))
    for x,y,z,s_,t_,r_ in tr: stamp(dot,x,z,s_*.33,s_*.33,1); stamp(sh,x,z+s_*.55,s_*.34,s_*.75,1)
    sc=rng.uniform(-3300,3300,(400000,2)); i,j=X2(sc[:,0]),X2(sc[:,1]); q=(rng.random(len(sc))<.5*ss(-.25,.25,sm[j,i]+mid[j,i])*(wet[j,i,0]>.12))&(h[j,i]>2.6)&(sl[j,i]<1.05)&(ks[j,i,0]<.6); i,j=i[q],j[q]; a_=rng.uniform(.35,.95,len(i)); bush=np.zeros((M,M),f4); np.maximum.at(bush,(j,i),a_); np.maximum.at(bush,(j,np.minimum(i+1,M-1)),a_*.6); print('shrubs',len(i))
    al*=(1-.42*sh*(1-dot))[...,None]; b=np.maximum(dot*.92,bush*.72)[...,None]; al=al*(1-b)+np.array([.030,.046,.015],f4)*(1+.5*sm[...,None])*b
    rd=np.load(O+'road.npy'); zz=a2; q=(zz>rd[0,1])&(zz<rd[-1,1]); rx=np.interp(zz,rd[:,1],rd[:,0]); gx=np.gradient(rx,c2)
    for j in np.nonzero(q)[0]:
        d=(a2-rx[j])/math.sqrt(1+gx[j]**2); w=ss(5.6,4.4,np.abs(d)); g=ss(9,5,np.abs(d)); al[j]=al[j]*(1-.45*g[:,None])+np.array([.24,.20,.14])*.45*g[:,None]; al[j]=al[j]*(1-w[:,None])+np.array([.060,.060,.062])*w[:,None]; ln=np.clip(1.2-np.abs(d)/1.1,0,1)*((zz[j]//8)%2<1); al[j]=al[j]*(1-.5*ln[:,None])+.55*.5*ln[:,None]
    np.save(O+'alb.npy',np.clip(al,0,1)[::2,::2].astype(f4)); rngd=rng.random((M,M,1)); Image.fromarray(np.clip(np.clip(al,0,1)**(1/2.2)*255+rngd-.5,0,255).astype('uint8')).save(O+'alb.png'); print('albedo',round(time.time()-t,1))
def light():
    h=np.load(O+'h.npy'); n=normals(h); al=np.load(O+'alb.npy'); hr=np.maximum(h,np.load(O+'rockh.npy')); A,E=24,10; f=O+'hz.npy'; t=time.time()
    if os.path.exists(f) and os.path.getmtime(f)>os.path.getmtime(O+'h.npy'): hz=np.load(f)
    else: hz=np.empty((N,N,A),np.uint8); L.horizon(P(hr),P(hz),N,cf(C),A,cf(2600)); np.save(f,hz); print('horizon',round(time.time()-t,1))
    for s,(nm,az,k,g) in ST.items():
        a=ph.readhdr(ph.hdri(nm,'2k')).astype(np.float64); H,W=a.shape[:2]; y=a@np.array([.2126,.7152,.0722]); jm,im=np.unravel_index(np.argmax(y),y.shape); us=(im+.5)/W; el=math.radians(90-(jm+.5)/H*180); el_=math.pi/2-(np.arange(H)+.5)/H*math.pi; u_=(np.arange(W)+.5)/W
        dw=(2*math.pi/W)*(math.pi/H)*np.cos(el_)[:,None]; da=(u_-us+.5)%1-.5; ang=np.hypot(da[None,:]*2*math.pi*np.cos(el),el_[:,None]-el); disc=(ang<math.radians(4))&(y>y.max()*.02); amb=np.median(a[(ang<math.radians(7))&~disc],axis=0); Es=((a-amb)*(disc*dw)[...,None]).sum((0,1)); a[disc]=amb
        azd=math.radians(az)-da*2*math.pi; tt=(-azd)%(2*math.pi); ai=(np.round(tt/(2*math.pi/A)).astype(int))%A; ei=np.clip((el_/(math.pi/2)*E).astype(int),0,E-1); rad=np.zeros((A,E,3)); wt=np.zeros((A,E,1))
        up_=el_>0
        for r in np.nonzero(up_)[0]:
            np.add.at(rad,(ai,ei[r]),a[r]*dw[r,0]); np.add.at(wt,(ai,ei[r]),dw[r,0])
        rad=(rad/wt).astype(f4); so=np.empty((N,N,3),f4); vis=np.empty((N,N),f4); L.sky(P(n),P(hz),P(np.ascontiguousarray(rad)),A,E,P(so),P(vis),N)
        sx,sy,sz=math.cos(math.radians(az))*math.cos(el),math.sin(el),-math.sin(math.radians(az))*math.cos(el); sh=np.empty((N,N),f4); L.shadow(P(hr),P(sh),N,cf(C),cf(sx),cf(sy),cf(sz),cf(.035),cf(5200)); nl=np.clip(n@np.array([sx,sy,sz],f4),0,1)
        e=so+(nl*sh)[...,None]*Es.astype(f4); b=box(al*e,14); e=e+b*(1-np.clip(vis,0,1))[...,None]*1.1; x=e/math.pi*k*g; np.save(O+f'E_{s}.npy',x.astype(np.float16)); np.save(O+f'sh_{s}.npy',sh); np.save(O+'vis.npy',vis); flat=x[(h>0)&(n[...,1]>.98)]; meta_=dict(sun=[sx,sy,sz],sunE=[float(q) for q in Es/math.pi*k*g],rad=rad.tolist(),k=float(k*g),flat=np.median(flat,0).tolist()); json.dump(meta_,open(O+f'sun_{s}.json','w')); print(s,'sunE',np.round(Es/math.pi*k*g,3),'el',round(math.degrees(el),1),'flat',np.round(np.median(flat,0),3),round(time.time()-t,1))
        look(al*x*(h>-1)[...,None]*1.6+(h<=-1)[...,None]*np.array([.01,.03,.05]),f'lit_{s}.png')
def export():
    t=time.time(); M=4096; c2=C/2; h=np.load(O+'h.npy'); lb=np.empty((N,N),np.int32); hx=h.copy()
    for a_ in (0,1): hx=np.maximum(hx,np.maximum(np.roll(hx,1,a_),np.roll(hx,-1,a_)))
    k=L.label(P(hx),P(lb),N,cf(-7.)); h0=h.copy(); h=np.maximum(h,-14); cnt=np.bincount(lb.ravel(),minlength=k+1); ids=[i for i in range(1,k+1) if cnt[i]>40 and h[lb==i].max()>1.5]; print('islands',len(ids))
    bb={}
    for i in ids:
        j_,i_=np.nonzero(lb==i); bb[i]=(max(i_.min()-1,0),max(j_.min()-1,0),min(i_.max()+1,N-1),min(j_.max()+1,N-1))
    # رصّ الجزر بصورة وحدة (كل بكسل = ٢ متر)
    W=2048; PAD=6; order=sorted(ids,key=lambda i:-(bb[i][3]-bb[i][1])); pos={}; sky=np.zeros(W,int)
    for i in order:
        w=(bb[i][2]-bb[i][0]+1)*2+PAD*2; hh=(bb[i][3]-bb[i][1]+1)*2+PAD*2; best=None
        for x in range(0,W-w+1,4):
            y=sky[x:x+w].max()
            if best is None or y<best[0]: best=(y,x)
        y,x=best; pos[i]=(x,y); sky[x:x+w]=y+hh
    H_=int(sky.max()); print('atlas',W,H_); 
    al=(np.asarray(Image.open(O+'alb.png').convert('RGB'))/255.).astype(f4)**2.2
    H_=-(-H_//4)*4; PL['drive']=json.load(open(O+'drive.json')); meta={'w':W,'h':H_,'places':PL}
    for s in ST:
        E=np.load(O+f'E_{s}.npy').astype(f4); E=np.stack([up(E[...,q],M) for q in range(3)],-1); lit=al*np.maximum(E,0); A=np.zeros((H_,W,3),f4); msk=np.zeros((H_,W),f4)
        for i in ids:
            x,y=pos[i]; a,b,c_,d=bb[i]; X0,Y0,X1,Y1=a*2-PAD,b*2-PAD,(c_+1)*2+PAD,(d+1)*2+PAD; sx0,sy0=max(X0,0),max(Y0,0); S=lit[sy0:min(Y1,M),sx0:min(X1,M)]; ya,xa=y+sy0-Y0,x+sx0-X0; S=S[:H_-ya,:W-xa]; A[ya:ya+S.shape[0],xa:xa+S.shape[1]]=S; msk[ya:ya+S.shape[0],xa:xa+S.shape[1]]=1
        e=np.clip((A/4)**(1/3),0,1); r=np.random.default_rng(1).random(e.shape[:2]+(1,)); im=Image.fromarray(np.clip(e*255+r-.5,0,255).astype('uint8')); im.save(O+f'w/lit-{s}.webp',quality=84,method=5); print(s,'lit max',round(float(A.max()),2),os.path.getsize(O+f'w/lit-{s}.webp')//1024,'KB')
    # البحر: العمق + ظل الشمس + كم يشوف من السماء (٨ متر لكل بكسل)
        sh=np.load(O+f'sh_{s}.npy'); vis=np.load(O+'vis.npy'); q=lambda a:np.asarray(Image.fromarray(a).resize((1024,1024),Image.BOX)); D=np.sqrt(np.clip((np.clip(-q(np.maximum(h0,np.load(O+'shelf.npy'))),-2,30)+2)/32,0,1)); im=np.stack([D,q(sh),q(vis)],-1); Image.fromarray((np.clip(im,0,1)*255+.5).astype('uint8')).save(O+f'w/sea-{s}.webp',quality=90,method=5); print('  sea',os.path.getsize(O+f'w/sea-{s}.webp')//1024,'KB')
    # الشبكة: كل جزيرة كبيرة لحالها، والصغار مع بعض
    n=normals(h); sl=1-n[...,1]; sd=np.load(O+'sandy.npy'); rk=ss(.16,.36,sl); big=[i for i in ids if cnt[i]>9000]; grp=[[i] for i in big]+[[i for i in ids if i not in big]]; os.makedirs(O+'raw',exist_ok=True); J=[]
    for g,G in enumerate(grp):
        V=[];F_=[];o=0
        for i in G:
            a,b,c_,d=bb[i]; sub=lb[b:d+1,a:c_+1]==i; hh=h[b:d+1,a:c_+1]; jj,ii=np.nonzero(sub); mp=-np.ones(sub.shape,int); mp[jj,ii]=np.arange(len(jj)); x,y=pos[i]
            u=(x+PAD+(ii*2)+.0)/W; v=(y+PAD+(jj*2)+.0)/H_; V.append(np.stack([(ii+a-N//2)*C,hh[jj,ii],(jj+b-N//2)*C,n[b:d+1,a:c_+1][jj,ii,0],n[b:d+1,a:c_+1][jj,ii,1],n[b:d+1,a:c_+1][jj,ii,2],u,v,rk[b:d+1,a:c_+1][jj,ii],sd[b:d+1,a:c_+1][jj,ii]],-1).astype(f4))
            q=sub[:-1,:-1]&sub[1:,:-1]&sub[:-1,1:]&sub[1:,1:]; qj,qi=np.nonzero(q); A,B,C_,D_=mp[qj,qi],mp[qj,qi+1],mp[qj+1,qi],mp[qj+1,qi+1]
            f1=np.abs(hh[qj,qi]-hh[qj+1,qi+1])<np.abs(hh[qj,qi+1]-hh[qj+1,qi]); T=np.where(f1[:,None],np.stack([A,C_,D_,A,D_,B],-1),np.stack([A,C_,B,B,C_,D_],-1)); F_.append(T.reshape(-1)+o); o+=len(jj)
        V=np.concatenate(V); F_=np.concatenate(F_).astype(np.uint32); V.tofile(O+f'raw/v{g}.bin'); F_.tofile(O+f'raw/i{g}.bin'); J.append([len(V),len(F_)]); print('mesh',g,len(V),len(F_)//3)
    # الشجر: المكان والحجم والنوع وضوء كل وقت. والارتفاعات للطيران (١٦ متر، أعلى نقطة بكل خانة)
    tr=np.load(O+'trees.npy'); ti=np.clip((tr[:,0]/C+N//2).round().astype(int),0,N-1); tj=np.clip((tr[:,2]/C+N//2).round().astype(int),0,N-1); B_=np.zeros((len(tr),24),np.uint8); B_[:,0:2]=np.round((tr[:,0]+4096)*8).astype('<u2').view(np.uint8).reshape(-1,2); B_[:,2:4]=np.round(np.clip(h[tj,ti],0,None)*64).astype('<u2').view(np.uint8).reshape(-1,2); B_[:,4:6]=np.round((tr[:,2]+4096)*8).astype('<u2').view(np.uint8).reshape(-1,2); B_[:,6]=np.round(tr[:,3]*16); B_[:,7]=tr[:,4]; B_[:,8]=np.round(tr[:,5]*255)
    for k_,s in enumerate(ST): E=np.load(O+f'E_{s}.npy').astype(f4); B_[:,12+k_*4:15+k_*4]=np.round(np.clip(E[tj,ti]/4,0,1)**(1/3)*255)
    Z=np.load(O+'rocks.npz'); Q=np.load(O+'rtrees.npz'); RL=np.load(O+'rocks_l.npy')[Q['i']]; p_=Z['V'][Q['i']]; B2=np.zeros((len(p_),24),np.uint8)
    for k_,a_,m_ in ((0,p_[:,0]+4096,8),(2,np.clip(p_[:,1]-.5,0,None),64),(4,p_[:,2]+4096,8)): B2[:,k_:k_+2]=np.round(a_*m_).astype('<u2').view(np.uint8).reshape(-1,2)
    B2[:,6]=np.round(Q['sz']*16).clip(0,255); B2[:,7]=Q['ty']; B2[:,8]=np.round(Q['rn']*255)
    for k_ in range(3): B2[:,12+k_*4:15+k_*4]=np.round(np.clip(RL[:,k_*3:k_*3+3]/4,0,1)**(1/3)*255)
    B_=np.concatenate([B_,B2]); tr=np.concatenate([tr,np.stack([p_[:,0],p_[:,1],p_[:,2],Q['sz'],Q['ty'],Q['rn']],1).astype(f4)])
    B_=B_[np.lexsort((tr[:,2]//300,tr[:,0]//300))]; B_.tofile(O+'raw/trees.bin'); hm=np.maximum(h,np.load(O+'rockt.npy')).reshape(512,4,512,4).max((1,3)); meta['arch']=json.load(open(O+'arch.json')); q=np.round(np.clip(hm+20,0,None)*64).astype('<u2'); d_=np.zeros((512*512,2),'<u2'); d_[:,0]=q.ravel(); d_.tofile(O+'raw/hgt.bin')
    meta['mesh']=J; json.dump(meta,open(O+'raw/m.json','w')); print('export',round(time.time()-t,1))
if __name__=='__main__':
    if sys.argv[1]=='export': export()
    if sys.argv[1]=='albedo': albedo()
    if sys.argv[1]=='light': light()
    if sys.argv[1]=='gen': gen()
    if sys.argv[1]=='look':
        h=np.load(O+'h.npy'); n=normals(h); s=np.array([-.5,.45,.55]); s/=np.linalg.norm(s); v=np.empty((N,N),f4); L.shadow(P(h),P(v),N,cf(C),*[cf(float(q)) for q in s],cf(.05),cf(2500)); l=np.clip(n@s,0,1)*v*.9+.18*n[...,1]; c=np.where((h>0)[...,None],np.array([.45,.42,.30]),np.where((h>-6)[...,None],np.array([.2,.5,.5]),np.array([.03,.12,.2]))); look(c*np.where(h>0,l,.6)[...,None]*1.3,'look.png')
