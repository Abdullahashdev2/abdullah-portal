import ctypes,numpy as np,sys,os,json,math,time; from PIL import Image
R=os.path.dirname(os.path.abspath(__file__)); O=R+'/isles/'; L=ctypes.CDLL(R+'/clouds.so'); f4=np.float32; P=lambda a:a.ctypes.data_as(ctypes.c_void_p); cf=ctypes.c_float; t=time.time()
G=1.6; NX,NY,NZ=int(168*G),int(84*G),int(120*G); rng=np.random.default_rng(12); W,H=384,208; quick=len(sys.argv)>1
def shape(k):
    p=[]; n=[9,8,11,6][k]; sx=[56,44,50,36][k]*G; sz=[30,30,30,26][k]*G; top=[30,46,20,20][k]*G
    for i in range(n):
        x=rng.normal(0,1)*.5; z=rng.normal(0,1)*.5; u=max(0,1-(x*x+z*z)**.5*.9); r=(rng.uniform(11,17)+u*[9,12,7,7][k])*G; p.append((NX/2+x*sx,16*G+r*.45+u*top*rng.uniform(.3,1),NZ/2+z*sz,r))
        for _ in range(3): a=rng.uniform(0,6.28); q=r*.8; p.append((p[-1][0]*0+NX/2+x*sx+math.cos(a)*q,16*G+r*.4+u*top*.5+rng.uniform(-.2,.9)*q,NZ/2+z*sz+math.sin(a)*q,r*rng.uniform(.35,.6)))
    return np.array(p,f4)
V=[]
for k in range(4):
    v=np.empty((NZ,NY,NX),f4); q=shape(k); L.density(P(v),NX,NY,NZ,P(q),len(q),100+k*40,cf(21*G),cf(G)); du=np.empty_like(v); L.depth(P(v),P(du),NX,NY,NZ,cf(0),cf(1),cf(0),cf(2.2*G),16); V.append((v,du))
print('density',round(time.time()-t,1),[round(float(v.mean()),3) for v,_ in V])
SK={'day':([.62,.74,.95],[.30,.36,.42],1.15),'sunset':([.36,.42,.60],[.34,.22,.22],1.),'night':([.055,.065,.085],[.03,.035,.045],1.)}
for s,(top,bot,g) in SK.items():
    m=json.load(open(O+f'sun_{s}.json')); E=np.array(m['sunE'],f4)*g; sh=np.zeros((H*4,W*4,4),f4); el=math.asin(m['sun'][1]); c=math.cos(el); S=(0.,math.sin(el),c)  # الشمس بجهة +z بالغيمة، والكاميرا تدور
    if s=='sunset': E=np.array([3.7,1.5,.5],f4)
    for k,(v,du) in enumerate(V):
        ds=np.empty_like(v); L.depth(P(v),P(ds),NX,NY,NZ,*[cf(x) for x in S],cf(1.6*G),22)
        for a in range(4):
            im=np.empty((H,W,4),f4); L.render(P(v),P(ds),P(du),NX,NY,NZ,cf(a*math.pi/2+math.pi),cf(.06),*[cf(x) for x in S],P(E),P(np.array(top,f4)),P(np.array(bot,f4)),cf(.20),cf(NX*.98),cf(NX*.98*H/W),P(im),W,H); sh[k*H:k*H+H,a*W:a*W+W]=im
    al=np.clip(sh[...,3:],0,1); rgb=sh[...,:3]/np.maximum(al,1e-3)
    # نمد اللون برّا الحواف عشان ما يطلع خط
    for _ in range(3):
        q=Image.fromarray((np.clip(al[...,0],0,1)*255).astype('uint8'))
    w=al.copy(); col=rgb*w
    for r in (2,6,16):
        for ax in (0,1):
            z=0; 
            for d in range(-r,r+1,max(1,r//3)): z=z+np.roll(np.concatenate([col,w],-1),d,ax)
            col,w=z[...,:3],z[...,3:]
        fill=col/np.maximum(w,1e-6); rgb=np.where(al>.02,rgb,np.where(w>1e-6,fill,rgb))
    e=np.clip((rgb/4),0,1)**(1/3); im=np.concatenate([e,al],-1); I=Image.fromarray((im*255+.5).astype('uint8')); I.save(O+f'w/cloud-{s}.webp',quality=80,alpha_quality=88,method=5); print(s,'max',round(float(rgb.max()),2),os.path.getsize(O+f'w/cloud-{s}.webp')//1024,'KB',round(time.time()-t,1))
    x=rgb*.62; x=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)**(1/2.2); bg=np.array({'day':[.35,.55,.8],'sunset':[.6,.5,.55],'night':[.06,.08,.14]}[s]); Image.fromarray(((x*al+bg*(1-al))*255).astype('uint8')).save(O+f'cl-{s}.png')
