# bake.py prep | bake <state> <mul> <spp> | vert <state> <spp> | probe <state> | export
import bpy,bmesh,sys,os,math,json,time,ctypes; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,light,numpy as np
from mathutils import Vector,Matrix
from PIL import Image
SITE=os.environ.get('SITE',''); R=ph.R; O=R+('/out_'+SITE+'/' if SITE else '/out/'); TX=R+'/out/tex/'; BL=R+('/baked_'+SITE+'.blend' if SITE else '/baked.blend'); os.makedirs(O,exist_ok=True); cmd=sys.argv[1]; S=None; TH=int(os.environ.get('TH','4'))
ZN={'G':2048,'B':1536,'T':1536 if os.environ.get('SITE')=='hub' else 2048,'R':1536}; ZN['G']=1536 if os.environ.get('SITE')=='ship' else ZN['G']; VERTM=('dune','reed','frond','bark','grass','cliff','rocks','leaf','sheer')
# ---- أطلس القطع الجاهزة ----
BIG={'mid_century_lo''unge_chair':1024}; MID=('dining_chair_02','modern_arm_chair_01_pillow','modern_coffee_table_02_base','modern_wooden_cabinet','potted_plant_01_leaves','potted_plant_02_leaves','book_encyclopedia_set_01_cover','art1','art2')
METAL=('brass_candleholders_0','brass_vase'); ROCK=('coast_rocks_05','rock_09','stone_fire_pit')
def atlas(mats):
    it=[]
    for m in mats:
        n=m.name.replace('ph_',''); s=BIG.get(n,512 if n in MID else 128 if any(k in n for k in ('candleholders','ceiling','paper','legs','_wood')) else 256); it.append((s,n,m))
    it.sort(key=lambda x:(-x[0],x[1])); N=2048; D=np.zeros((N,N,3),np.uint8); Q=np.full((N,N,3),128,np.uint8); Q[...,2]=160; slots=[]; rect={}
    free=[(0,0,N)]
    for s,n,m in it:
        free.sort(key=lambda f:(f[2],f[1],f[0])); k=next(i for i,f in enumerate(free) if f[2]>=s); x,y,z=free.pop(k)
        while z>s: z//=2; free+=[(x+z,y,z),(x,y+z,z),(x+z,y+z,z)]
        im={}
        for nd in m.node_tree.nodes:
            if nd.type!='TEX_IMAGE': continue
            l=nd.image.name.lower(); k='d' if ('diff' in l or 'basecolor' in l or '_d.png' in l) else 'n' if ('nor_gl' in l or 'normal' in l) else 'r'; im.setdefault(k,nd.image)
        def px(i,c=3):
            a=np.empty(len(i.pixels),np.float32); i.pixels.foreach_get(a); a=a.reshape(i.size[1],i.size[0],-1)[::-1,:,:3]; return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).resize((s-8,s-8),Image.LANCZOS))
        def put(A,a): A[y:y+s,x:x+s]=np.pad(a,((4,4),(4,4),(0,0)),'edge')
        d=px(im['d']).astype(np.float32); 
        if 'globe' in n or 'glass' in n: d[:]=235
        put(D,d.astype('uint8')); q=np.full((s-8,s-8,3),128,np.uint8); q[...,2]=150
        if 'n' in im: q[...,:2]=px(im['n'])[...,:2]
        if 'r' in im: q[...,2]=px(im['r'])[...,1]
        put(Q,q); rect[m.name]=((x+4)/N,1-(y+s-4)/N,(s-8)/N); met=None
        if 'r' in im and ('metal' in im['r'].name.lower() or im['r'].name.lower().endswith('arm')):
            a=np.empty(len(im['r'].pixels),np.float32); im['r'].pixels.foreach_get(a); met=a.reshape(im['r'].size[1],im['r'].size[0],-1)[...,2]
        rect[m.name]+=(met,)
    P='props_'+(SITE+'_' if SITE else ''); Image.fromarray(D).save(TX+P+'d.png'); Image.fromarray(Q).save(TX+P+'n.png'); return rect
def join(obs,name):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=name; o.data.name=name; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return o
def setattr_col(o,val):
    a=o.data.color_attributes.get('AUX') or o.data.color_attributes.new('AUX','BYTE_COLOR','CORNER'); v=np.zeros((len(o.data.loops),4),np.float32); v[:,0]=val; v[:,3]=1; a.data.foreach_set('color_srgb',v.ravel())
if cmd=='prep':
    B=__import__(SITE or 'build'); B.build(); S=bpy.context.scene; bpy.context.view_layer.update(); 
    phm=[m for m in bpy.data.materials if m.name.startswith('ph_') and m.users and not any(r in m.name for r in ROCK) and 'flame' not in m.name]
    used=set(); 
    for l in B.GROUP.values():
        for o in l:
            idx=set(p.material_index for p in o.data.polygons)
            for i in idx: used.add(o.data.materials[i].name)
    phm=[m for m in phm if m.name in used]; print('ATLAS',len(phm)); arts=[bpy.data.materials[k] for k in ('art1','art2') if k in bpy.data.materials]; rect=atlas(phm+arts)
    props=B.mat('props'); leaf=B.mat('leaf'); 
    nt=leaf.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(TX+'props_'+(SITE+'_' if SITE else '')+'d.png'); nt.links.new(t.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    rocks=None
    if 'ph_coast_rocks_05' in bpy.data.materials:
        im=bpy.data.materials['ph_coast_rocks_05']; d=[n.image for n in im.node_tree.nodes if n.type=='TEX_IMAGE']
        for i in d: Image.open(bpy.path.abspath(i.filepath)).convert('RGB').resize((1024,1024)).save(TX+('rocks_d.png' if 'diff' in i.name else '_rn.png' if 'nor' in i.name else '_rr.png'))
        a=np.asarray(Image.open(TX+'_rn.png')).copy(); a[...,2]=np.asarray(Image.open(TX+'_rr.png'))[...,1]; Image.fromarray(a).save(TX+'rocks_n.png'); rocks=B.mat('rocks')
    Z={'G':[],'B':[],'T':[],'V':[],'X':[],'R':[],'W':[]}
    for g,l in B.GROUP.items():
        if g=='occ': continue
        for o in l:
            me=o.data; nm=o.name.split('.')[0]; co=[o.matrix_world@Vector(b) for b in o.bound_box]; c=sum(co,Vector())/8; x,y,z=c.x,c.z,-c.y; hi=max(v.z for v in co)
            uvn=me.uv_layers[0]; 
            if not me.materials: continue
            aux=np.zeros(len(me.loops),np.float32); mi=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('material_index',mi); lt=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_total',lt); lm=np.repeat(mi,lt); uv=np.empty(len(me.loops)*2,np.float32); uvn.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); flame=[]; isleaf=g=='plant' and nm!='fr'
            for i,m in enumerate(me.materials):
                n=m.name
                if 'flame' in n: flame.append(i)
                if any(r in n for r in ROCK): me.materials[i]=rocks
                elif n in rect:
                    rx,ry,rs,met=rect[n]; q=lm==i; u=np.clip(uv[q],0,1)
                    if met is not None: aux[q]=met[np.clip((u[:,1]*met.shape[0]).astype(int),0,met.shape[0]-1),np.clip((u[:,0]*met.shape[1]).astype(int),0,met.shape[1]-1)]
                    if any(k in n for k in METAL): aux[q]=1
                    uv[q]=np.array([rx,ry])+u*rs; me.materials[i]=leaf if isleaf else props
                elif n in ('brass','steel'): aux[lm==i]=1
            if 'aux' in o: aux[:]=o['aux']
            if SITE=='drive':
                for i,m in enumerate(me.materials):
                    if m.name in ('chrome','mirror'): aux[lm==i]=1
            c0=me.color_attributes.get('AUX0')
            if c0: q0=np.empty(len(c0.data)*4,np.float32); c0.data.foreach_get('color_srgb',q0); aux=q0.reshape(-1,4)[:,0]; me.color_attributes.remove(c0)
            uvn.data.foreach_set('uv',uv.ravel()); uvn.name='UV'; setattr_col(o,aux)
            if flame:
                bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index in flame],context='FACES'); bm.to_mesh(me); bm.free()
            mm=me.materials[0].name
            if g=='special' and mm!='sheer': z0='X'
            elif SITE=='ship': z0='V' if mm in ('srig','ssail') else 'G' if mm in ('plank','wool') else 'T'
            elif SITE=='drive': z0={'car':'T','road':'R','tile':'W','far':'V'}[g]
            elif mm in VERTM or g=='plant': z0='V'
            elif g=='ext' or SITE in ('hub','beach'): z0='T'
            elif x>9.25 and z<1.9 and y<3.6: z0='B'
            elif hi>B.H+.3 and mm=='white': z0='T'
            elif z<-7.0: z0='T'
            else: z0='G'
            Z[z0].append(o)
    for o in Z['X']: o.name='X_'+o.data.materials[0].name
    for k in 'GBTVRW':
        if not Z[k]: continue
        t=time.time(); o=join(Z[k],'Z_'+k); me=o.data
        for l in [l for l in me.uv_layers if l.name!='UV']: me.uv_layers.remove(l)
        me.calc_loop_triangles(); print(k,'tris',len(me.loop_triangles),[m.name for m in me.materials])
        if k in 'VW': continue
        lm=me.uv_layers.new(name='LM'); me.uv_layers.active=lm; me.uv_layers['UV'].active_render=True
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(78 if SITE=='drive' and k=='T' else 60),island_margin=0,area_weight=.0,correct_aspect=True,scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True,rotate_method='AXIS_ALIGNED',shape_method='AABB',scale=True,margin_method='FRACTION',margin=3.2/ZN[k]); bpy.ops.object.mode_set(mode='OBJECT')
        if k=='R': B.lmuv_road(me)
        uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers['LM'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); ti=np.array([t.loops for t in me.loop_triangles]); a=uv[ti]; e1=a[:,1]-a[:,0]; e2=a[:,2]-a[:,0]; ar=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum()/2; wa=sum(t.area for t in me.loop_triangles); print('  LM fill',round(float(ar),2),'area m2',round(wa),'texel cm',round(100*math.sqrt(wa/ar)/ZN[k],2),'sec',round(time.time()-t,1),uv.min(),uv.max())
    if SITE=='drive':   # نسخ مجاورة للطريق: للظل والضوء بس
        for n in ('Z_R','Z_W','X_rlamp'):
            for o in [q for q in bpy.data.objects if q.name.split('.')[0]==n]:
                for k in (-1,1): c=bpy.data.objects.new('occ_n',o.data); c.matrix_world=Matrix.Translation((0,k*B.LT,0))@o.matrix_world; S.collection.objects.link(c)
    json.dump(B.SOLID,open(O+'solid.json','w')); bpy.ops.wm.save_as_mainfile(filepath=BL); sys.exit()
bpy.ops.wm.open_mainfile(filepath=BL); S=bpy.context.scene
def oidn(a,hdr=True,kind=b'RT'):
    L=ctypes.CDLL(R+'/v/lib/python3.13/site-packages/bpy/lib/libOpenImageDenoise.so.2'); P=ctypes.c_void_p; Z=ctypes.c_size_t
    L.oidnNewDevice.restype=P; L.oidnNewFilter.restype=P; L.oidnNewFilter.argtypes=[P,ctypes.c_char_p]; L.oidnCommitDevice.argtypes=[P]; L.oidnCommitFilter.argtypes=[P]; L.oidnExecuteFilter.argtypes=[P]; L.oidnSetSharedFilterImage.argtypes=[P,ctypes.c_char_p,P,ctypes.c_int,Z,Z,Z,Z,Z]; L.oidnSetFilterBool.argtypes=[P,ctypes.c_char_p,ctypes.c_bool]; L.oidnGetDeviceError.argtypes=[P,ctypes.POINTER(ctypes.c_char_p)]
    d=L.oidnNewDevice(0); L.oidnCommitDevice(d); f=L.oidnNewFilter(d,kind); a=np.ascontiguousarray(a,np.float32); o=np.empty_like(a); h,w,_=a.shape
    for n,b in ((b'color',a),(b'output',o)): L.oidnSetSharedFilterImage(f,n,b.ctypes.data_as(P),3,w,h,0,0,0)
    if kind==b'RT': L.oidnSetFilterBool(f,b'hdr',hdr)
    L.oidnCommitFilter(f); L.oidnExecuteFilter(f); e=ctypes.c_char_p(); 
    if L.oidnGetDeviceError(d,ctypes.byref(e)): print('OIDN',e.value)
    return o
def flat(st):
    light.setup(st)
    for m in bpy.data.materials:
        if not m.node_tree or 'Principled BSDF' not in m.node_tree.nodes: continue
        b=m.node_tree.nodes['Principled BSDF']
        for k,v in (('Metallic',0),('Roughness',.8),('Specular IOR Level',.15)):
            for l in list(b.inputs[k].links): m.node_tree.links.remove(l)
            b.inputs[k].default_value=v
        for l in list(b.inputs['Normal'].links): m.node_tree.links.remove(l)
    f=bpy.data.materials.get('fire')
    S.render.engine='CYCLES'; c=S.cycles; c.max_bounces=8; c.diffuse_bounces=6; c.glossy_bounces=2; c.transparent_max_bounces=12; c.sample_clamp_indirect=5; c.caustics_reflective=False; c.caustics_refractive=False; c.use_adaptive_sampling=False; S.render.threads_mode='FIXED'; S.render.threads=TH
    S.render.bake.use_pass_direct=True; S.render.bake.use_pass_indirect=True; S.render.bake.use_pass_color=False
def sel(o):
    for q in bpy.context.selected_objects: q.select_set(False)
    o.hide_set(False); o.select_set(True); bpy.context.view_layer.objects.active=o
if cmd=='bake':
    st,mul,spp=sys.argv[2],float(sys.argv[3]),int(sys.argv[4]); flat(st); S.cycles.samples=spp
    def vis(car,near=True):   # السيارة ما ترمي ظل ثابت على الطريق (هي اللي تمشي)، والأعمدة ما تضوي السيارة
        for q in bpy.data.objects:
            n=q.name
            if n.startswith('Z_T') or (n.startswith('X_') and n.split('.')[0]!='X_rlamp') or (n.startswith(('lathe','tube')) and q.name!='SEA'): q.hide_render=not car
            if n.startswith('X_rlamp') or (n.startswith('occ_n') and q.data.materials and q.data.materials[0].name=='rlamp'): q.hide_render=car
            if n=='Z_S': q.hide_render=True
        bpy.context.view_layer.update()
    def shadow():
        o=bpy.data.objects['Z_S']; im=bpy.data.images.new('SHD',448,512,alpha=True,float_buffer=True); nt=o.data.materials[0].node_tree; n=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=im
        for q in nt.nodes: q.select=False
        n.select=True; nt.nodes.active=n; L=[]; S.cycles.samples=spp*2
        for c in (True,False):
            vis(c); bpy.data.objects['Z_S'].hide_render=False; bpy.data.objects['Z_R'].hide_render=True; bpy.context.view_layer.update(); sel(o); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=0,use_clear=True); a=np.empty(448*512*4,np.float32); im.pixels.foreach_get(a); L.append(oidn(a.reshape(512,448,4)[::-1,:,:3].copy()))
        bpy.data.objects['Z_R'].hide_render=False; bpy.data.objects['Z_S'].hide_render=True; S.cycles.samples=spp; w=np.array([.3,.59,.11],np.float32); r=np.clip((L[0]@w)/np.maximum(L[1]@w,1e-4),0,1); np.save(O+f'shd_{st}.npy',r.astype(np.float16)); print('BAKED',st,'S',r.shape,r.min().round(3),r.mean().round(3),flush=True)
    for z in (sys.argv[5] if len(sys.argv)>5 else ('T' if SITE in ('hub','beach') else 'TRS' if SITE=='drive' else 'GT' if SITE=='ship' else 'GBT')):
        if SITE=='drive':
            if z=='S': shadow(); continue
            vis(z=='T')
        N=int(ZN[z]*mul); im=bpy.data.images.new('LM_'+z,N,N,alpha=True,float_buffer=True); im.generated_color=(0,0,0,0); o=bpy.data.objects['Z_'+z]
        for m in o.data.materials:
            nt=m.node_tree; n=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=im
            for q in nt.nodes: q.select=False
            n.select=True; nt.nodes.active=n
        o.data.uv_layers.active=o.data.uv_layers['LM']; o.data.uv_layers['UV'].active_render=True; sel(o); t=time.time(); S.render.bake.margin=max(2,int(4*mul)); S.render.bake.margin_type='EXTEND'; bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=max(2,int(4*mul)),use_clear=True)
        a=np.empty(N*N*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(N,N,4)[::-1]; cov=a[...,3]>0; x=oidn(a[...,:3].copy()); np.save(O+f'lm_{st}_{z}{"" if mul==1 else "_t"}.npy',np.concatenate([x,cov[...,None]],-1).astype(np.float16)); print('BAKED',st,z,N,'sec',round(time.time()-t),'mean',x[cov].mean(0).round(3),'p99',np.percentile(x[cov],99).round(2),flush=True)
if cmd=='vert':
    st,spp=sys.argv[2],int(sys.argv[3]); flat(st); S.cycles.samples=spp
    for zz in ('V','W') if SITE=='drive' else ('V',):
        if SITE=='drive':
            for q in bpy.data.objects:
                if q.name.startswith(('Z_T','Z_S','lathe','tube')) or (q.name.startswith('X_') and not q.name.startswith('X_rlamp')): q.hide_render=True
        o=bpy.data.objects['Z_'+zz]; sel(o); me=o.data; a=me.color_attributes.new('L_'+st,'FLOAT_COLOR','POINT'); me.color_attributes.active_color=a; S.render.bake.target='VERTEX_COLORS'; t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS'); v=np.empty(len(a.data)*4,np.float32); a.data.foreach_get('color',v); v=v.reshape(-1,4)[:,:3]
        # تنعيم على الجيران: التشويش يروح
        e=np.empty(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2)
        for _ in range(2): w=np.ones(len(v)); s=v.copy(); np.add.at(s,e[:,0],v[e[:,1]]); np.add.at(s,e[:,1],v[e[:,0]]); np.add.at(w,e[:,0],1); np.add.at(w,e[:,1],1); v=s/w[:,None]
        np.save(O+f'vl_{st}{"W" if zz=="W" else ""}.npy',v.astype(np.float16)); print('VERT',st,len(v),round(time.time()-t),v.mean(0))
if cmd=='probe':
    st=sys.argv[2]; su=light.setup(st); S.render.engine='CYCLES'; c=S.cycles; c.max_bounces=7; c.transparent_max_bounces=12; c.sample_clamp_indirect=5; S.render.threads_mode='FIXED'; S.render.threads=TH; S.render.use_persistent_data=True; S.render.image_settings.file_format='OPEN_EXR'; S.view_settings.view_transform='Raw'
    cam=bpy.data.cameras.new('p'); cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; co=bpy.data.objects.new('p',cam); S.collection.objects.link(co); S.camera=co; cam.clip_start=.02; cam.clip_end=6000; co.rotation_euler=(math.pi/2,0,0)   # ينظر للبحر (+y) = مركز الصورة
    def shot(p,w,spp,name):
        if SITE=='drive':
            for q in bpy.data.objects:
                if q.name.startswith(('Z_T','lathe','tube')) or (q.name.startswith('X_') and not q.name.startswith('X_rlamp')): q.hide_render=w>100
                if q.name=='Z_S' or q.name.startswith('X_rlamp'): q.hide_render=True
        co.location=(p[0],-p[2],p[1]); S.render.resolution_x=w; S.render.resolution_y=w//2; c.samples=spp; c.use_denoising=w>100; S.render.filepath=O+'_p.exr'; bpy.ops.render.render(write_still=True); i=bpy.data.images.load(O+'_p.exr'); a=np.empty(w*(w//2)*4,np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(w//2,w,4)[::-1,:,:3].copy()
    t=time.time(); 
    for k,p in ((('T',(0.,1.6 if SITE!='drive' else .95,0. if SITE!='drive' else 2.6) if SITE!='ship' else (1.6,3.6,4.)),) if SITE in ('hub','beach','drive','ship') else (('G',(-1.,1.6,0.)),('B',(12.6,1.5,-2.4)),('T',(3.,1.9,-10.)))): np.save(O+f'rf_{st}_{k}.npy',shot(p,512,64,k).astype(np.float16))
    print('REFL',round(time.time()-t)); G=[]
    xs=[-7.6,-4.6,-1.4,2.2,5.2,7.8]; zs=[-5,-2,1.5,4.5,6.8]
    P=[(x,1.15,z) for z in zs for x in xs]+[(x,1.15,z) for z in (-4.8,-1.9) for x in (10.2,13,15.5)]+[(x,1.15,z) for z in (-15.,-9.,-7.) for x in (-10.8,-4,2,8,14)]+[(13,.9,.6)]
    if SITE=='hub': P=[(0.,1.2,0.)]
    elif SITE=='drive': P=[(x,1.05,2.72) for x in (-.4,.4)]+[(0.,1.5,2.6)]
    elif SITE=='beach': P=[(x,1.2,z) for x,z in ((0,1.),(2.7,1.),(1.3,-.6),(4.2,-.6),(2.7,-2.2),(-3.,1.),(-6.9,3.1),(-6.9,.9),(-3.,5.),(3.,5.5),(8.,0.),(8.,-3.4),(-1.,-4.),(12.,-2.),(-11.,-2.5),(16.6,-3.),(0.,12.),(-10.,11.),(10.,12.),(20.,3.))]
    if SITE=='ship': P=[(x,y+1.2,z) for x,y,z in ((0,3.,14.6),(0,2.5,9.5),(1.8,2.3,6.5),(-1.8,2.3,6.5),(1.8,2.,2.8),(-1.8,2.,2.8),(2.4,0,-2.),(-2.4,0,-2.),(2.4,0,-5.6),(-2.4,0,-5.6),(0,1.7,-8.4),(1.9,1.7,-10.8),(-1.9,1.7,-10.8),(0,1.7,-12.6),(0,14.,1.55),(0,0,.6))]
    jj,ii=np.mgrid[0:16,0:32]; th=(jj+.5)/16*math.pi; f=((ii+.5)/32-.5)*2*math.pi; dx,dy,dz=np.sin(th)*np.sin(f),np.cos(th),-np.sin(th)*np.cos(f); w=np.sin(th)*(math.pi/16)*(2*math.pi/32)
    Y=np.stack([np.full_like(dx,.282095),.488603*dy,.488603*dz,.488603*dx,1.092548*dx*dy,1.092548*dy*dz,.315392*(3*dz*dz-1),1.092548*dx*dz,.546274*(dx*dx-dy*dy)],0)
    for p in P: a=np.minimum(shot(p,32,160,'s'),60); G.append([list(p)]+[[round(float(v),4) for v in np.tensordot(a*w[...,None],Y[k],((0,1),(0,1)))] for k in range(9)])
    json.dump(G,open(O+f'sh_{st}.json','w')); print('PROBES',st,len(P),round(time.time()-t))
