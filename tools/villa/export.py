# export.py geo | tex <state>…
import sys,os,json,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,numpy as np
from PIL import Image
SITE=os.environ.get('SITE',''); PRE=SITE+'-' if SITE else ''; TX=R=ph.R; TX=R+'/out/tex/'; O=R+('/out_'+SITE+'/' if SITE else '/out/'); BL=R+('/baked_'+SITE+'.blend' if SITE else '/baked.blend'); ZZ='T' if SITE in ('hub','beach') else 'TR' if SITE=='drive' else 'GT' if SITE=='ship' else 'GBT'; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../apps/shared/villa/'); os.makedirs(OUT,exist_ok=True); os.makedirs(O+'raw',exist_ok=True); STS=('day','sunset','night')
import light
EX={'day':1.35,'sunset':.95,'night':1.55}; GAIN={('day','B'):1.9,('day','G'):1.15,('day','T'):.42,('sunset','T'):.80,('night','T'):1.25}; RNG=4.
def enc(x,r=RNG): return np.clip(x/r,0,1)**(1/3.)
if sys.argv[1]=='geo':
    import bpy; bpy.ops.wm.open_mainfile(filepath=BL); M=[]; rows=[]
    VL={s:(np.load(O+f'vl_{s}.npy').astype(np.float32) if os.path.exists(O+f'vl_{s}.npy') else None) for s in STS}; off=0; ioff=0; fv=open(O+'raw/v.bin','wb'); fi=open(O+'raw/i.bin','wb')
    def emit(name,zone,pos,nor,uv,lm,aux,vl,box=None):
        global off,ioff
        lo,hi=box or (pos.min(0),pos.max(0)); ext=float((hi-lo).max()) or 1; ulo=uv.min(0); ue=np.maximum(uv.max(0)-ulo,1e-6); n=len(pos); st=32 if vl is not None else 20; a=np.zeros((n,st),np.uint8)
        a[:,0:6]=np.round((pos-lo)/ext*65535).astype('<u2').view(np.uint8).reshape(n,6); a[:,6:8]=np.round(np.clip(aux,0,1)*65535).astype('<u2').reshape(n,1).view(np.uint8); a[:,8:11]=np.round(np.clip(nor,-1,1)*127).astype(np.int8).view(np.uint8); a[:,12:16]=np.round((uv-ulo)/ue*65535).astype('<u2').view(np.uint8).reshape(n,4); a[:,16:20]=np.round(np.clip(lm,0,1)*65535).astype('<u2').view(np.uint8).reshape(n,4)
        if vl is not None:
            for k in range(3): a[:,20+k*4:23+k*4]=np.round(vl[k]*255).astype(np.uint8)
        v,inv=np.unique(a.view(np.dtype((np.void,st))).ravel(),return_inverse=True); v=v.view(np.uint8).reshape(-1,st); t=inv.reshape(-1,3); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
        c=(pos.min(0)+pos.max(0))/2; M.append({'n':name,'z':zone,'st':st,'vo':off,'vc':len(v),'io':ioff,'ic':int(t.size),'lo':[round(float(x),5) for x in lo],'ext':round(ext,5),'u':[round(float(x),5) for x in (*ulo,*ue)],'c':[round(float(x),2) for x in c],'r':round(float(np.linalg.norm(pos-c,axis=1).max()),2)}); fv.write(v.tobytes()); fi.write(t.astype('<u4').tobytes()); off+=v.size; ioff+=t.size*4
    def grab(o):
        me=o.data; me.calc_loop_triangles(); nt=len(me.loop_triangles); tl=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('loops',tl); mi=np.empty(nt,np.int32); me.loop_triangles.foreach_get('material_index',mi); lv=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',lv); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); mw=np.array(o.matrix_world); co=co@mw[:3,:3].T+mw[:3,3]; cn=np.empty(len(me.loops)*3,np.float32); me.corner_normals.foreach_get('vector',cn); cn=cn.reshape(-1,3); swz=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
        def U(n):
            l=me.uv_layers.get(n); 
            if not l: return np.zeros((len(me.loops),2),np.float32)
            a=np.empty(len(me.loops)*2,np.float32); l.data.foreach_get('uv',a); return a.reshape(-1,2)
        c=me.color_attributes.get('AUX'); ax=np.zeros(len(me.loops),np.float32)
        if c: a=np.empty(len(c.data)*4,np.float32); c.data.foreach_get('color_srgb',a); ax=a.reshape(-1,4)[:,0]
        return swz(co)[lv],swz(cn),U('UV'),U('LM'),ax,lv,tl,mi
    for z in ZZ+('VW' if SITE=='drive' else 'V'):
        if z=='W': VL={s:(np.load(O+f'vl_{s}W.npy').astype(np.float32) if os.path.exists(O+f'vl_{s}W.npy') else None) for s in STS}
        o=bpy.data.objects['Z_'+z]; p,n,u,l,ax,lv,tl,mi=grab(o); vl=None
        # الصخر والعشب يتقاسمون نفس النقاط: نفس شبكة التقريب للاثنين، وإلا تطلع شقوق تبيّن السماء
        hl=[i for i,m in enumerate(o.data.materials) if m.name in ('cliff','grass')]; hp=p[tl.reshape(-1,3)[np.isin(mi,hl)].ravel()] if z in 'VW' and len(hl)>1 else p[:0]; HB=(hp.min(0),hp.max(0)) if len(hp) else None
        for i,m in enumerate(o.data.materials):
            t=tl.reshape(-1,3)[mi==i].ravel()
            if not len(t): continue
            if z in 'VW': vl=[enc((VL[s][lv[t]] if VL[s] is not None else np.ones((len(t),3)))*2**EX[s]*{'day':.5,'sunset':.85,'night':1.2}[s]) for s in STS]
            emit(m.name,z,p[t],n[t],u[t],l[t],ax[t],vl,HB if m.name in ('cliff','grass') else None); print(z,m.name,len(t)//3)
    X={}
    for o in bpy.data.objects:
        if o.name.startswith('X_') and o.type=='MESH': X.setdefault(o.data.materials[0].name,[]).append(o)
    for k,obs in X.items():
        if k=='fire': continue
        G=[grab(o) for o in obs]; P=[np.concatenate([g[j][g[6]] for g in G]) for j in range(5)]; emit(k,'X',*P,None); print('X',k,len(P[0])//3)
    fv.close(); fi.close(); json.dump(M,open(O+'raw/m.json','w')); print('meshes',len(M),'vbytes',off//1024,'ibytes',ioff//1024)
if sys.argv[1]=='tex':
    rng=np.random.default_rng(5); tot=0
    def sv(a,f,q=86): 
        global tot
        a=np.clip(a*255+rng.random(a.shape)-.5,0,255).round().astype('uint8'); Image.fromarray(a).save(OUT+f,quality=q,method=5); tot+=os.path.getsize(OUT+f); print(f,a.shape,os.path.getsize(OUT+f)//1024,'KB')
    for s in sys.argv[2:]:
        for z in ZZ:
            f=O+f'lm_{s}_{z}.npy'
            if not os.path.exists(f): f=O+f'lm_{s}_{z}_t.npy'
            a=np.load(f).astype(np.float32); c=a[...,3]>0; x=a[...,:3]*2**EX[s]*(1. if SITE and s!='day' else GAIN.get((s,z),1.))
            # نمد الحواف عشان ما يطلع سواد بين القطع
            m=c.copy()
            for _ in range(10):
                if m.all(): break
                acc=np.zeros_like(x); w=np.zeros(m.shape,np.float32)
                for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): mm=np.roll(m,(dy,dx),(0,1)); acc+=np.roll(x,(dy,dx),(0,1))*mm[...,None]; w+=mm
                q=(~m)&(w>0); x[q]=acc[q]/w[q][:,None]; m|=q
            x[~m]=x[c].mean(0); sv(enc(x),f'{PRE}lm-{s}-{z}.webp',88)
        if os.path.exists(O+f'shd_{s}.npy'): a=np.load(O+f'shd_{s}.npy').astype(np.float32); sv(np.repeat(a[...,None],3,-1)**(1/2.2),f'{PRE}shd-{s}.webp',88)
        for z in ZZ:
            f=O+f'rf_{s}_{z}.npy'
            if os.path.exists(f): a=np.load(f).astype(np.float32)*2**EX[s]*{'day':.45,'sunset':.8,'night':1.2}[s]; sv(enc(a,12.),f'{PRE}rf-{s}-{z}.webp',88)
    print('total',tot//1024)
if sys.argv[1]=='mats':
    SZ={'floor':1024,'terr':1024,'wall':512,'ceil':1024,'stone':1024,'walnut':512,'oak':512,'blackoak':512,'bwood':1024,'linen':512,'cotton':256,'wool':512,'velvet':256,'grass':1024,'cliff':1024,'bark':512,'marble':1024,'pool':512,'slat':1024,'props':2048,'props_hub':1024,'props_beach':1024,'sand':1024,'rocks':1024,'tan':512,'asphalt':1024,'dial':1024,'props_ship':1024,'plank':1024,'sdeck':1024,'shull':1024,'saft':1024,'sdet':1024,'sint':512,'srig':1024,'ssail':1024}; t=0
    for k,n in SZ.items():
        if len(sys.argv)>2 and k not in sys.argv[2:]: continue
        for c in 'dn':
            if k=='dial' and c=='n': continue
            im=Image.open(TX+f'{k}_{c}.png').convert('RGB'); im=im if im.size[0]==n else im.resize((n,n),Image.LANCZOS); f=OUT+f'm-{k}-{c}.webp'; im.save(f,quality=82 if c=='d' else 80,method=5); t+=os.path.getsize(f)
    print('mats',t//1024,'KB')
if sys.argv[1]=='sh':
    D={}
    for s in STS:
        f=O+f'sh_{s}.json'
        if not os.path.exists(f): continue
        out=[]
        for p in json.load(open(f)):
            x,y,z=p[0]; zn='T' if SITE else 'B' if x>9.15 and z>-6 else 'T' if z<-6 else 'G'; k=2**EX[s]*(1. if SITE and s!='day' else GAIN.get((s,zn),1.)); out.append([[round(x,2),round(y,2),round(z,2)]]+[[round(c*k,3) for c in q] for q in p[1:]])
        D[s]=out
    json.dump(D,open(OUT+PRE+'sh.json','w'),separators=(',',':')); print('sh',os.path.getsize(OUT+PRE+'sh.json')//1024,'KB',list(D))
if sys.argv[1]=='solid':
    p=os.path.join(R,'../../apps/shared/villa/villa.js'); s=open(p).read(); tg={'':'/*SOLID*/','beach':'/*SOLB*/'}[SITE]; i=s.index(tg)+len(tg); j=s.index('/*END*/',i); L=[a for a in json.load(open(O+'solid.json'))]; s=s[:i]+json.dumps([[round(v,2) for v in q] for q in L],separators=(',',':'))+s[j:]; open(p,'w').write(s); print('solids',len(L))
