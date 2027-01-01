# الفيلا: الإحداثيات بنظام اللعبة (x يمين، y فوق، z ورا؛ البحر عند -z)
import bpy,bmesh,sys,os,math,json,random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,mathutils,numpy as np
from mathutils import Vector,Matrix,Euler
R=ph.R; SIZE=json.load(open(R+'/out/size.json')); S=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
T=lambda x,y,z:(x,-z,y)
SOLID=[]; GROUP={'arch':[],'furn':[],'ext':[],'plant':[],'special':[]}
def mat(n):
    m=bpy.data.materials.get(n)
    if m: return m
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.6; b.inputs['Specular IOR Level'].default_value=.2
    f=f'{R}/out/tex/{n}_d.png'
    if os.path.exists(f):
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f,check_existing=True); t.name='ALB'; nt.links.new(t.outputs[0],b.inputs['Base Color'])
    else:
        c=FLAT.get(n,(.5,.5,.5)); b.inputs['Base Color'].default_value=(*c,1)
    return m
FLAT={'black':(.02,.02,.022),'white':(.8,.79,.77),'brass':(.55,.38,.16),'steel':(.45,.45,.46),'soil':(.05,.035,.025),'led':(1,.85,.65),'glow':(1,.8,.55),'glass':(.8,.9,.9),'sheer':(.9,.89,.86),'fire':(1,.4,.1),'dark':(.05,.05,.055),'hedge':(.07,.13,.04),'frond':(.10,.17,.05)}
def link(o,g):
    S.collection.objects.link(o) if o.name not in S.collection.objects else None; GROUP[g].append(o); return o
def uvbox(me,size,rot=False):
    uv=me.uv_layers.get('UV') or me.uv_layers.new(name='UV')
    for p in me.polygons:
        n=p.normal; a=max(range(3),key=lambda i:abs(n[i]))
        for li in p.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co
            u,w=(v.y,v.z) if a==0 else (v.x,v.z) if a==1 else (v.x,v.y)
            if rot: u,w=w,u
            uv.data[li].uv=(u/size,w/size)
def mesh(name,verts,faces,m,g,smooth=False,rot=False,uv=True):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update(); o=bpy.data.objects.new(name,me); me.materials.append(mat(m))
    if uv: uvbox(me,SIZE.get(m,1.),rot)
    if smooth: me.shade_smooth()
    return link(o,g)
def box(x0,x1,y0,y1,z0,z1,m,g='arch',bev=0,rot=False,skip='',solid=False):
    V=[T(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)]  # idx: x*4+y*2+z
    F={'l':(0,1,3,2),'r':(4,6,7,5),'b':(0,4,5,1),'t':(2,3,7,6),'n':(0,2,6,4),'f':(1,5,7,3)}  # n: z0 (بحر) f: z1
    o=mesh('b',V,[f for k,f in F.items() if k not in skip],m,g,rot=rot)
    if bev:
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.5); bm.to_mesh(o.data); bm.free(); uvbox(o.data,SIZE.get(m,1.),rot); o.data.shade_smooth()
        try: o.data.set_sharp_from_angle(angle=math.radians(40))
        except Exception: pass
    if solid: SOLID.append([round(v,2) for v in (x0,x1,z0,z1)])
    return o
def soft(cx,cy,cz,w,h,d,m,puff=.03,r=.05,tilt=0,ry=0,g='furn',sub=2,seed=0,crown=.35):
    """مخدة/مرتبة ناعمة: صندوق مدوّر منفوخ بالنص وفيه تجاعيد خفيفة"""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=7,use_grid_fill=True); rnd=random.Random(seed); ph1=rnd.random()*9
    for v in bm.verts:
        x,y,z=v.co*2; ax,ay,az=abs(x),abs(y),abs(z)
        X=x*w/2; Y=y*d/2; Z=z*h/2; k=r
        px,py,pz=max(ax*w/2-(w/2-k),0),max(ay*d/2-(d/2-k),0),max(az*h/2-(h/2-k),0); l=math.sqrt(px*px+py*py+pz*pz)
        if l>1e-6:
            s=min(1,k/l); X=math.copysign(min(ax*w/2,w/2-k)+px*s,x) if px>0 else X; Y=math.copysign(min(ay*d/2,d/2-k)+py*s,y) if py>0 else Y; Z=math.copysign(min(az*h/2,h/2-k)+pz*s,z) if pz>0 else Z
        b=(1-ax**2.2)*(1-ay**2.2); Z+=math.copysign(puff*b*(1 if z>0 else .2),z); wr=.0035*math.sin(x*7+ph1+y*3)*math.sin(y*9+ph1*2)*b; Z+=wr
        e=1-crown*.12*(ax**4+ay**4)/2; X*=e if ay>.6 else 1; Y*=e if ax>.6 else 1
        v.co=(X,Y,Z)
    me=bpy.data.meshes.new('soft'); bm.to_mesh(me); bm.free(); uvbox(me,SIZE.get(m,1.)); o=bpy.data.objects.new('soft',me); me.materials.append(mat(m)); me.shade_smooth()
    o.matrix_world=Matrix.Translation(T(cx,cy,cz))@Euler((0,0,ry)).to_matrix().to_4x4()@Euler((tilt,0,0)).to_matrix().to_4x4(); return link(o,g)
def cyl(x,y0,y1,z,r0,r1,m,g='furn',n=24,cap=True):
    V=[];F=[]
    for i in range(n):
        a=i/n*2*math.pi; V+=[T(x+math.cos(a)*r0,y0,z+math.sin(a)*r0),T(x+math.cos(a)*r1,y1,z+math.sin(a)*r1)]
    for i in range(n): j=(i+1)%n; F.append((i*2,i*2+1,j*2+1,j*2))
    if cap: F.append([i*2+1 for i in range(n)][::-1]); F.append([i*2 for i in range(n)])
    o=mesh('c',V,F,m,g,smooth=True)
    try: o.data.set_sharp_from_angle(angle=math.radians(40))
    except Exception: pass
    return o
_mc={}
def model(n,x,y,z,ry=0,s=1,g='furn',dec=None,pick=None,solid=0,rx=0,sc=None,remat=None):
    """قطعة جاهزة CC0 من Poly Haven. pick: دالة تختار الأجزاء"""
    key=(n,str(pick))
    if key not in _mc:
        bpy.ops.import_scene.gltf(filepath=ph.model(n,'1k')); obs=list(bpy.context.selected_objects); bpy.context.view_layer.update(); keep=[]
        for o in obs:
            if o.type!='MESH' or (pick and not any(p in o.name for p in pick)): continue
            me=o.data.copy(); me.transform(o.matrix_world); keep.append(me)
        for o in obs: bpy.data.objects.remove(o)
        lo=Vector((1e9,)*3); hi=-lo
        for me in keep:
            for v in me.vertices: lo=Vector(map(min,lo,v.co)); hi=Vector(map(max,hi,v.co))
        c=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)); tot=0
        for me in keep: me.transform(Matrix.Translation(-c)); me.calc_loop_triangles(); tot+=len(me.loop_triangles)
        for me in keep:
            for m in me.materials:
                if m and not m.name.startswith('ph_'): m.name='ph_'+m.name.split('.')[0]
            while len(me.uv_layers)>1: me.uv_layers.remove(me.uv_layers[-1])
            if me.uv_layers: me.uv_layers[0].name='UV'
        if dec and tot>dec:
            out=[]
            for me in keep:
                o=bpy.data.objects.new('t',me); S.collection.objects.link(o); md=o.modifiers.new('d','DECIMATE'); md.ratio=dec/tot; md.use_collapse_triangulate=True; dg=bpy.context.evaluated_depsgraph_get(); m2=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); out.append(m2)
            keep=out
        _mc[key]=(keep,hi-lo)
    keep,dim=_mc[key]; M=Matrix.Translation(T(x,y,z))@Euler((rx,0,ry)).to_matrix().to_4x4()@Matrix.Diagonal((*( (s,s,s) if sc is None else sc),1))
    for me in keep:
        m2=me.copy(); m2.transform(M); o=bpy.data.objects.new(n,m2); link(o,g)
        if remat: m2.materials.clear(); m2.materials.append(mat(remat)); uvbox(m2,SIZE.get(remat,1))
    if solid:
        w,d=dim.x*s/2,dim.y*s/2; c,q=abs(math.cos(ry)),abs(math.sin(ry)); W,D=w*c+d*q,w*q+d*c; SOLID.append([round(v,2) for v in (x-W,x+W,z-D,z+D)])
    return dim
# ============ الأثاث المصمّم على قياس وضعيات الجلوس ============
def sofa(x,z,r,m='linen',g='furn',pillows=True,base='linen',legs='walnut'):
    c,s=math.cos(r),math.sin(r); P=lambda a,b:(x+a*c+b*s, z-a*s+b*c)  # محلي (يمين، قدّام)
    def B(x0,x1,y0,y1,z0,z1,mm,rr=.045,puff=.0,seed=0):
        cx,cz=P((x0+x1)/2,(z0+z1)/2); soft(cx,(y0+y1)/2,cz,x1-x0,y1-y0,z1-z0,mm,puff=puff,r=rr,ry=r,g=g,seed=seed,crown=0)
    B(-1.14,1.14,.10,.34,-.47,.45,base); B(-1.16,-.93,.10,.64,-.47,.46,base,.07); B(.93,1.16,.10,.64,-.47,.46,base,.07); B(-1.0,1.0,.3,.80,-.50,-.27,base,.08)
    for i,q in enumerate((-.465,.465)):
        cx,cz=P(q,.1); soft(cx,.425,cz,.925,.19,.74,m,puff=.022,r=.06,ry=r,g=g,seed=i+1)
        cx,cz=P(q,-.235); soft(cx,.735,cz,.90,.19,.46,m,puff=.05,r=.07,ry=r,tilt=math.radians(90-9),g=g,seed=i+5)
    for a,b in ((-1.05,-.38),(1.05,-.38),(-1.05,.36),(1.05,.36)): cx,cz=P(a,b); cyl(cx,0,.11,cz,.022,.03,legs,g,10)
def cushion(x,y,z,ry,tilt,m,s=.45,seed=0,g='furn'): soft(x,y,z,s,.13,s,m,puff=.055,r=.05,ry=ry,tilt=tilt,g=g,seed=seed,crown=1.0)
# ============ البيت ============
H=4.3; X0,X1,Z0,Z1=-9.,9.,-6.,8.
def house():
    box(X0-.3,X1+.0,-.3,0,Z0-.0,Z1+.3,'floor',skip='lrbnf'); sx0,sx1,sz0,sz1=-6.9,-1.5,-1.3,3.1
    for q in ((X0-.3,X1+.3,Z0-1.5,sz0),(X0-.3,X1+.3,sz1,Z1+.3),(X0-.3,sx0,sz0,sz1),(sx1,X1+.3,sz0,sz1)): box(q[0],q[1],H,H+.02,q[2],q[3],'ceil',skip='lrnft',rot=True)
    for q in ((sx0-.02,sx0,sz0,sz1,'l'),(sx1,sx1+.02,sz0,sz1,'r'),(sx0,sx1,sz0-.02,sz0,'n'),(sx0,sx1,sz1,sz1+.02,'f')): box(q[0],q[1],H,H+.42,q[2],q[3],'white',skip=q[4]+'tb')
    for i in range(13): x=sx0+.22+i*(sx1-sx0-.44)/12; box(x-.03,x+.03,H+.04,H+.26,sz0,sz1,'walnut',skip='nf',rot=False)
    mesh('g',[T(sx0,H+.4,sz0),T(sx1,H+.4,sz0),T(sx1,H+.4,sz1),T(sx0,H+.4,sz1)],[(0,1,2,3)],'glass','special')
    # تجويف إنارة مخفية حول السقف: كمرة بيضاء منزّلة على الأطراف
    for a in ((X0,X1,Z1-.7,Z1),(X0,X0+.7,Z0,Z1-.7),(X1-.7,X1,Z0,Z1-.7)): box(a[0],a[1],H-.28,H-.16,a[2],a[3],'white')
    for a in ((X0+.05,X1-.05,Z1-.62,Z1-.56),(X0+.56,X0+.62,Z0+.1,Z1-.7),(X1-.62,X1-.56,Z0+.1,Z1-.7)): box(a[0],a[1],H-.158,H-.15,a[2],a[3],'led','special')
    # جدار ورا: باب كبير وشباك طويل على الحديقة
    W='wall'; z=Z1
    wx=[(-8.3,-2.9,.95,2.75),(2.0-.9,2.0,0.05,3.0)]
    box(X0,-8.3,0,H,z,z+.3,W,skip='lrbtf'); box(-8.3,-2.9,0,.95,z,z+.3,W,skip='lrbf'); box(-8.3,-2.9,2.75,H,z,z+.3,W,skip='lrtf'); box(-2.9,-1.1,0,H,z,z+.3,W,skip='lrbtf'); box(-1.1,1.1,3.0,H,z,z+.3,W,skip='lrtf'); box(1.1,X1,0,H,z,z+.3,W,skip='lrbtf')
    for s,y0,y1,x in ((1,.95,2.75,-8.3),(-1,.95,2.75,-2.9)): box(min(x,x+.001*s),max(x,x+.001*s),y0,y1,z,z+.3,'white',skip='btnf'+('l' if s>0 else 'r'))
    box(-.9+.0,.9,0,2.95,z-.02,z+.06,'walnut',bev=.004,rot=True); box(.62,.68,.6,2.2,z-.09,z-.03,'brass',bev=.004)
    for x in (-1.1,.9): box(x,x+.2,0,3.0,z-.03,z+.1,'black')
    box(-1.1,1.1,2.95,3.0,z-.03,z+.1,'black')
    # يسار: جدار + مكتبة
    box(X0-.3,X0,0,H,Z0,Z1,W,skip='lbtnf')
    # يمين: مدفأة حجر وفتحة غرفة النوم
    dz0,dz1,dy=-4.9,-3.4,2.5; box(X1,X1+.3,0,H,Z0,dz0,W,skip='rbtnf'); box(X1,X1+.3,0,H,dz1,Z1,W,skip='rbtnf'); box(X1,X1+.3,dy,H,dz0,dz1,W,skip='rtnf')
    for zz in (dz0,dz1): box(X1-.02,X1+.32,0,dy,zz-.03,zz+.03,'walnut',rot=True)
    box(X1-.02,X1+.32,dy-.03,dy+.03,dz0-.03,dz1+.03,'walnut')
    SOLID.extend([[X1-.02,X1+.32,Z0-.3,dz0+.03],[X1-.02,X1+.32,dz1-.03,Z1+.3],[X0-.5,X0,Z0-.3,Z1+.3],[X0,X1,Z1,Z1+.5]])
    fz0,fz1=-.9,3.1; fx=X1-.55
    box(fx,X1,0,.42,fz0,fz1,'stone',skip='rb'); box(fx,X1,.95,H,fz0,fz1,'stone',skip='rt'); box(fx,X1,.42,.95,fz0,fz0+.6,'stone',skip='rtb'); box(fx,X1,.42,.95,fz1-.6,fz1,'stone',skip='rtb')
    box(fx+.02,X1,.42,.95,fz0+.6,fz1-.6,'dark',skip='l'); box(fx+.1,X1-.1,.43,.47,fz0+.7,fz1-.7,'black'); box(fx-.1,X1,.34,.42,fz0-.05,fz1+.05,'dark',bev=.006); box(fx-.08,X1,1.22,1.30,fz0+.15,fz1-.15,'walnut',bev=.006)
    SOLID.append([fx-.1,X1,fz0-.05,fz1+.05])
    rnd=random.Random(4)
    for i in range(9): zz=fz0+.95+i*(fz1-fz0-1.9)/8; model('rock_09',fx+.27+rnd.uniform(-.05,.05),.47,zz,ry=rnd.random()*6,s=1.3,dec=500)
    # الجدار الزجاجي: إطار أسود نحيف، والنص مفتوح على التراس
    zf=Z0; xs=[-9+i*2.25 for i in range(9)]
    for x in xs:
        if abs(x)<2.2: continue
        box(x-.03,x+.03,0,H,zf-.05,zf+.05,'black')
    box(X0,X1,H-.08,H,zf-.06,zf+.06,'black'); box(X0,-2.25,0,.05,zf-.06,zf+.06,'black'); box(2.25,X1,0,.05,zf-.06,zf+.06,'black')
    for a,b in ((-9,-2.25),(2.25,9)): box(a,b,2.62,2.66,zf-.03,zf+.03,'black'); mesh('g',[T(a,0.05,zf),T(b,0.05,zf),T(b,H,zf),T(a,H,zf)],[(0,1,2,3)],'glass','special'); SOLID.append([a,b,zf-.1,zf+.1])
    for a,b,dz in ((-4.5,-2.25,-.09),(2.25,4.5,-.09)): mesh('g',[T(a,0.05,zf+dz),T(b,0.05,zf+dz),T(b,2.62,zf+dz),T(a,2.62,zf+dz)],[(0,1,2,3)],'glass','special')
    # سقف بارز
    box(X0-.6,X1+8.0,H+.02,H+.35,Z0-1.5,Z0-1.44,'white'); 
    for q in ((X0-.3,X1+.3,Z0-1.44,sz0),(X0-.3,X1+.3,sz1,Z1+.3),(X0-.3,sx0,sz0,sz1),(sx1,X1+.3,sz0,sz1)): box(q[0],q[1],H+.02,H+.35,q[2],q[3],'white',skip='bnr')
    for x in (X0+.1,X1-.1): box(x-.09,x+.09,0,H,Z0-1.4,Z0-1.22,'black')
    for x in np.linspace(-7.5,7.5,6): cyl(x,H-.012,H-.002,Z0-.8,.06,.06,'led','special',12)
    for x in (-6.2,-2.2,2.2,6.0):
        for zz in (-4.2,-1.75,3.6): cyl(x,H-.014,H-.002,zz,.055,.055,'led','special',12)
def library():
    x0=X0; 
    for zz in (-5.5,-3.85,-2.2): box(x0,x0+.36,0,3.3,zz-.025,zz+.025,'walnut',rot=True)
    for y in (.0,.45,.95,1.5,2.05,2.65,3.27): box(x0,x0+.36,y,y+.04,-5.5,-2.2,'walnut')
    box(x0,x0+.015,0,3.3,-5.5,-2.2,'blackoak',skip='lbtnf'); box(x0+.34,x0+.36,.04,.45,-5.48,-2.22,'walnut',bev=.0)
    SOLID.append([x0,x0+.4,-5.55,-2.15]); rnd=random.Random(7)
    for y in (.99,1.54,2.09,2.69):
        for zz in (-5.45,-3.8):
            a=zz+rnd.random()*.12
            if rnd.random()<.8: model('book_encyclopedia_set_01',x0+.2,y,a+.35,ry=math.pi/2,s=1.0,dec=1600)
            b=zz+1.0+rnd.random()*.35; k=rnd.choice(['ceramic_vase_01','ceramic_vase_03','brass_vase_02','potted_plant_04','ceramic_vase_01']); model(k,x0+.2,y,b,ry=rnd.random()*6,s=.95 if k!='brass_vase_02' else .8,dec=1800)
    for y in (1.49,2.04,2.64,3.26): box(x0+.3,x0+.31,y-.008,y,-5.48,-2.22,'led','special')
def media():
    # جدار الشاشة: شرائح خشب وخلفها إنارة، وتحتها خزانة معلّقة
    x0=X0; box(x0,x0+.06,0,3.5,-2.0,3.4,'slat',skip='lbt'); box(x0,x0+.09,3.5,3.56,-2.0,3.4,'walnut'); box(x0+.03,x0+.045,3.5,3.512,-1.95,3.35,'led','special')
    for z in (-2.03,3.4): box(x0,x0+.09,0,3.56,z,z+.03,'walnut')
    box(x0+.06,x0+.42,.16,.40,-1.7,3.1,'blackoak',bev=.006); SOLID.append([x0,x0+.5,-2.05,3.45]); model('ceramic_vase_03',x0+.24,.40,-1.4,s=.8,dec=1500); model('potted_plant_04',x0+.24,.40,2.85,s=.9,dec=3000)
def living():
    sofa(-1.5,.7,-math.pi/2); sofa(-4.35,3.95,math.pi); SOLID.extend([[-2.02,-.98,-.5,1.9],[-5.55,-3.15,3.43,4.5]])
    cushion(-1.38,.70,-.30,-math.pi/2-.3,math.radians(72),'velvet',.44,3); cushion(-1.40,.70,1.72,-math.pi/2+.35,math.radians(72),'wool',.46,5)
    cushion(-5.33,.70,4.07,math.pi+.35,math.radians(72),'velvet',.44,7); cushion(-3.37,.70,4.07,math.pi-.3,math.radians(72),'wool',.46,9)
    soft(-4.3,.012,1.15,4.9,.022,3.9,'wool',puff=0,r=.008,crown=0)
    model('modern_coffee_table_02',-4.35,.02,.95,s=1.0,solid=1); model('brass_candleholders',-4.5,.39,.75,s=.42,pick=None,dec=5000); model('ceramic_vase_01',-4.02,.39,1.25,s=.62,dec=1800)
    for z,r in ((-.1,-math.pi/2-.3),(2.3,-math.pi/2+.3)): model('mid_century_lo''unge_chair',5.3,0,z,ry=r+math.pi,solid=1)
    model('side_table_01',5.35,0,1.1,s=.8,solid=1); model('ceramic_vase_01',5.35,.44,1.1,s=.7,dec=1800); soft(6.0,.012,1.1,3.4,.022,3.6,'wool',puff=0,r=.008,crown=0)
    model('mid_century_lo''unge_chair',5.9,0,-4.3,ry=2.7,solid=1); soft(5.5,.2,-5.2,.56,.34,.56,'linen',puff=.03,r=.07,ry=.3,seed=11); SOLID.append([5.2,5.8,-5.5,-4.9]); model('side_table_tall_01',6.9,0,-4.9,solid=1); model('potted_plant_04',6.9,.76,-4.9,s=.9,dec=3000)
    model('potted_plant_01',-8.1,0,4.2,s=1.35,g='plant',dec=14000); SOLID.append([-8.55,-7.7,3.8,4.7])
    model('potted_plant_02',7.95,0,3.75,s=1.25,g='plant',dec=9000); SOLID.append([7.5,8.4,3.3,4.2])
    model('potted_plant_01',3.2,0,-5.35,s=1.2,ry=2,g='plant',dec=14000); SOLID.append([2.85,3.55,-5.7,-5.0])
    # لمبة قوس أرضية جنب الكنبة
    cyl(-.7,0,.05,2.35,.19,.19,'marble',n=28); pts=[(-.7,2.35,.05),(-.7,2.35,1.55),(-.8,2.28,1.95),(-1.1,2.12,2.2),(-1.5,1.95,2.15)]
    for a,b in zip(pts,pts[1:]): tube((a[0],a[2],a[1]),(b[0],b[2],b[1]),.011,'brass')
    sphere(-1.5,2.0,1.95,.13,'glow','special'); SOLID.append([-.92,-.48,2.13,2.57])
def tube(a,b,r,m,g='furn',n=8):
    A,B=Vector(T(*a)),Vector(T(*b)); d=(B-A).normalized(); u=d.orthogonal().normalized(); v=d.cross(u); V=[];F=[]
    for i in range(n): t=i/n*2*math.pi; q=(u*math.cos(t)+v*math.sin(t))*r; V+=[tuple(A+q),tuple(B+q)]
    for i in range(n): j=(i+1)%n; F.append((i*2,j*2,j*2+1,i*2+1))
    return mesh('t',V,F,m,g,smooth=True)
def sphere(x,y,z,r,m,g='furn',n=20):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=r); me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); me.materials.append(mat(m)); uvbox(me,1); me.shade_smooth(); o=bpy.data.objects.new('s',me); o.location=T(x,y,z); return link(o,g)
def dining():
    x,z=-5.6,6.4; box(x-1.25,x+1.25,.71,.76,z-.52,z+.52,'oak','furn',bev=.012); 
    for a in (-.85,.85): box(x+a-.05,x+a+.05,0,.71,z-.32,z+.32,'black','furn',bev=.004)
    box(x-.85,x+.85,.10,.14,z-.03,z+.03,'black','furn'); SOLID.append([x-1.3,x+1.3,z-.95,z+.95])
    for a in (-.8,0,.8): model('dining_chair_02',x+a,0,z-.68,ry=math.pi,dec=2600); model('dining_chair_02',x+a,0,z+.68,ry=0,dec=2600)
    model('ceramic_vase_01',x-.1,.76,z,s=.8,dec=2500); model('brass_candleholders',x+.55,.76,z,s=.4,dec=4500)
    for a in (-.75,0,.75): cyl(x+a,1.95,1.98,z,.16,.03,'brass','furn',24); tube((x+a,1.98,z),(x+a,H,z),.004,'black'); sphere(x+a,1.9,z,.085,'glow','special')
def kitchen():
    box(2.5,9,0,.1,7.42,8,'black','furn',skip='bfr'); box(2.5,8.4,.1,.88,7.38,8,'blackoak','furn',skip='bf'); box(2.47,8.42,.88,.92,7.34,8,'marble','furn',bev=.003)
    box(2.5,8.4,.92,1.55,7.985,7.995,'marble','furn',skip='lrbtf'); box(2.5,8.4,1.55,2.35,7.66,8,'blackoak','furn',skip='f'); box(2.52,8.38,1.535,1.549,7.7,7.72,'led','special')
    for i in range(1,9): x=2.5+i*.655; box(x-.002,x+.002,.12,.86,7.376,7.381,'black','furn'); box(x-.002,x+.002,1.56,2.34,7.656,7.661,'black','furn')
    box(8.4,9,0,2.35,4.9,8,'blackoak','furn',skip='brf'); 
    for i,zz in enumerate((5.55,6.25,6.95)): box(8.396,8.401,.1,2.33,zz-.002,zz+.002,'black','furn')
    box(8.385,8.4,1.0,1.55,5.6,6.2,'dark','furn',bev=.002); box(8.36,8.375,1.62,1.64,5.62,6.18,'steel','furn')
    box(5.0,5.75,.921,.926,7.45,7.92,'dark','furn'); tube((3.4,.92,7.75),(3.4,1.25,7.75),.014,'brass'); tube((3.4,1.25,7.75),(3.4,1.25,7.5),.014,'brass')
    # جزيرة بشلال رخام
    box(3.5,7.3,.86,.92,4.75,5.75,'marble','furn',bev=.003); box(3.5,3.56,0,.86,4.75,5.75,'marble','furn',bev=.002); box(7.24,7.3,0,.86,4.75,5.75,'marble','furn',bev=.002); box(3.56,7.24,.08,.86,5.05,5.72,'walnut','furn'); box(3.56,7.24,0,.08,5.1,5.68,'black','furn')
    SOLID.extend([[2.45,9,7.3,8],[8.35,9,4.85,8],[3.4,7.4,4.1,5.85]])
    for x in (4.3,5.4,6.5): stool(x,4.42); model('modern_ceiling_lamp_01',x,2.05,5.25,s=1.05)
    for x in (4.3,5.4,6.5): tube((x,3.0,5.25),(x,H,5.25),.004,'black'); sphere(x,2.27,5.25,.2,'glow','special')
    model('ceramic_vase_03',6.9,.92,5.3,s=1.0,dec=2000); model('potted_plant_04',3.9,.92,5.45,s=.9); model('brass_vase_02',7.3,.92,7.75,s=.7,dec=2500)
def stool(x,z):
    cyl(x,.62,.68,z,.19,.2,'linen','furn',28); cyl(x,.60,.62,z,.19,.19,'walnut','furn',28)
    for a in range(4): t=a*math.pi/2+.78; tube((x+math.cos(t)*.15,.6,z+math.sin(t)*.15),(x+math.cos(t)*.21,0,z+math.sin(t)*.21),.011,'black')
    for a in range(20): t=a*math.pi/10; u=(a+1)*math.pi/10; tube((x+math.cos(t)*.192,.22,z+math.sin(t)*.192),(x+math.cos(u)*.192,.22,z+math.sin(u)*.192),.007,'brass',n=5)
def bedroom():
    a,b,c,d,h=9.3,16.3,-6.,1.6,3.1; W='wall'
    box(a,b,-.1,0,c,d,'bwood',skip='lrbnf'); box(a,b,h,h+.1,c-1.5,d,'white',skip='lrtnf'); box(a-.001,a,0,h,c,-4.9,W,skip='lbtnf'); box(a-.001,a,0,h,-3.4,d,W,skip='lbtnf'); box(a-.001,a,2.5,h,-4.9,-3.4,W,skip='lbtnf')
    box(a,b,0,h,d,d+.2,W,skip='lrbtf'); box(b,b+.3,0,h,c,d,W,skip='rbtnf'); box(10.7,15.3,0,h,d-.05,d,'slat',skip='fbt'); box(10.75,15.25,h-.05,h-.04,d-.12,d-.1,'led','special')
    SOLID.extend([[a,b,d-.05,d+.4],[b-.02,b+.4,c-.3,d]])
    for x in (9.3,11.6,13.9,16.3): box(x-.03,x+.03,0,h,c-.05,c+.05,'black')
    box(a,b,h-.06,h,c-.06,c+.06,'black')
    for p,q in ((9.3,11.6),(13.9,16.3)): mesh('g',[T(p,0.02,c),T(q,0.02,c),T(q,h,c),T(p,h,c)],[(0,1,2,3)],'glass','special'); SOLID.append([p,q,c-.1,c+.1])
    bed(13.0,.36,math.pi); SOLID.append([12.05,13.95,-.8,1.6])
    for x in (11.55,14.45): box(x-.27,x+.27,.18,.5,1.1,1.54,'walnut','furn',bev=.006); SOLID.append([x-.3,x+.3,1.05,1.6]); cyl(x,.5,.52,1.35,.07,.07,'brass'); cyl(x,.52,.72,1.35,.012,.012,'brass',n=8); cyl(x,.70,.92,1.35,.13,.10,'glow','special',24,cap=False)
    soft(13.0,.012,-1.1,4.0,.022,2.6,'wool',puff=0,r=.008,crown=0)
    model('modern_arm_chair_01',15.3,0,-4.5,ry=2.5,solid=1); model('side_table_tall_01',14.6,0,-5.1,s=.8); model('potted_plant_02',9.95,0,-.1+1.1,s=1.1,g='plant',dec=9000); SOLID.append([9.5,10.4,.5,1.5])
    model('modern_wooden_cabinet',16.02,0,-1.6,ry=math.pi/2,solid=1); model('ceramic_vase_01',16.0,.68,-1.1,s=.8,dec=2500); model('book_encyclopedia_set_01',16.0,.68,-2.2,ry=math.pi/2,dec=1400,s=.8)
    art(b-.03,1.75,-1.6,1.5,1.0,'r'); box(a+.02,a+.05,0,0,0,0,'black') if 0 else None
    for x0,x1 in ((9.45,10.25),(15.35,16.2)): curtain(x0,x1,c+.22,h-.05)
    for x in (10.4,13,15.6):
        for zz in (-4.4,-2.4): cyl(x,h-.012,h-.002,zz,.05,.05,'led','special',12)
def curtain(x0,x1,z,h):
    n=46; V=[];F=[]
    for i in range(n+1):
        t=i/n; x=x0+(x1-x0)*t; d=.045*math.sin(t*(x1-x0)*52)+.012*math.sin(t*17)
        for y in (0.01,h*.33,h*.66,h): V.append(T(x,y,z+d*(.7+.3*(1-y/h))))
    for i in range(n):
        for j in range(3): a=i*4+j; F.append((a,a+4,a+5,a+1))
    mesh('cur',V,F,'sheer','special',smooth=True)
def art(x,y,z,w,h,side):
    s=1 if side=='r' else -1
    box(x-.02,x+.02,y-h/2-.03,y+h/2+.03,z-w/2-.03,z+w/2+.03,'black','furn'); q=x-.022*s
    V=[T(q,y-h/2,z-w/2),T(q,y-h/2,z+w/2),T(q,y+h/2,z+w/2),T(q,y+h/2,z-w/2)]; o=mesh('art',V,[(0,3,2,1) if s>0 else (0,1,2,3)],'art1' if h<w else 'art2','furn',uv=False); uv=o.data.uv_layers.new(name='UV')
    for li,c in zip(o.data.polygons[0].loop_indices,[(0,0),(0,1),(1,1),(1,0)] if s>0 else [(0,0),(1,0),(1,1),(0,1)]): uv.data[li].uv=c
def bed(x,z,r):
    c,s=math.cos(r),math.sin(r); P=lambda a,b:(x+a*c+b*s,z-a*s+b*c)
    def B(x0,x1,y0,y1,z0,z1,m,rr=.03,puff=0,seed=0,tilt=0): cx,cz=P((x0+x1)/2,(z0+z1)/2); return soft(cx,(y0+y1)/2,cz,x1-x0,y1-y0,z1-z0,m,puff=puff,r=rr,ry=r,seed=seed,crown=0,tilt=tilt)
    B(-.94,.94,.08,.33,-1.1,1.1,'linen',.04); B(-.97,.97,.1,1.12,-1.2,-1.08,'linen',.05); B(-.84,.84,.30,.52,-1.04,1.05,'cotton',.06,.0)
    for a in (-.42,.42):
        cx,cz=P(a,-.80); soft(cx,.595,cz,.68,.15,.42,'cotton',puff=.05,r=.06,ry=r,tilt=-.16 if 1 else 0,seed=int(a*10)+3,crown=1.); cx,cz=P(a*1.02,-.98); soft(cx,.76,cz,.66,.14,.44,'linen',puff=.05,r=.06,ry=r,tilt=math.radians(-64),seed=int(a*10)+8,crown=1.)
    duvet(x,z,r)
def duvet(x,z,r):
    """لحاف مطوي على طرف السرير، طياته محسوبة بمحاكاة قماش"""
    nx,ny=64,34; W,D=2.36,1.02; V=[];F=[]
    for j in range(ny+1):
        for i in range(nx+1): a=(i/nx-.5)*W; b=.72+(j/ny-.5)*D; V.append((a,-b,.66+.012*math.sin(i*.9)*math.sin(j*.7)))
    for j in range(ny):
        for i in range(nx): q=j*(nx+1)+i; F.append((q,q+nx+1,q+nx+2,q+1))
    me=bpy.data.meshes.new('duv'); me.from_pydata(V,[],F); me.update(); o=bpy.data.objects.new('duv',me); S.collection.objects.link(o)
    col=bpy.data.meshes.new('col'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(1.72,2.14,.26),verts=bm.verts); bmesh.ops.translate(bm,vec=(0,-.0,.39),verts=bm.verts); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.05,segments=3,affect='EDGES'); bm.to_mesh(col); bm.free(); co=bpy.data.objects.new('col',col); S.collection.objects.link(co); cm=co.modifiers.new('c','COLLISION'); co.collision.thickness_outer=.012
    m=o.modifiers.new('cl','CLOTH'); st=m.settings; st.quality=6; st.mass=.35; st.tension_stiffness=12; st.bending_stiffness=.6; st.air_damping=2; m.collision_settings.distance_min=.006; m.point_cache.frame_end=46
    for f in range(1,46): S.frame_set(f)
    md=o.modifiers.new('so','SOLIDIFY'); md.thickness=.03; md.offset=1; dg=bpy.context.evaluated_depsgraph_get(); m2=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); bpy.data.objects.remove(co); S.frame_set(1)
    m2.transform(Matrix.Translation(T(x,0,z))@Euler((0,0,r)).to_matrix().to_4x4()); m2.materials.clear(); m2.materials.append(mat('velvet')); uvbox(m2,SIZE['velvet']); m2.shade_smooth(); q=bpy.data.objects.new('duvet',m2); link(q,'furn')
# ============ برّا ============
def terrace():
    y=-.02; a,b=-12.,17.; z0,z1=-16.,-6.; px0,px1,pz0,pz1=-11.,.6,-15.55,-10.4
    def f(x0,x1,zz0,zz1): box(x0,x1,y-.1,y,zz0,zz1,'terr','ext',skip='lrbnf')
    f(a,b,pz1,z1+.0); f(a,px0,z0,pz1); f(px1,b,z0,pz1); f(px0,px1,z0,pz0)
    box(px0,px1,-1.4,-1.35,pz0,pz1,'pool','ext',skip='lrbnf'); 
    for q in ((px0-.02,px0,pz0,pz1,'lbtnf'),(px1,px1+.02,pz0,pz1,'rbtnf'),(px0,px1,pz0-.02,pz0,'lrbtn'),(px0,px1,pz1,pz1+.02,'lrbtf')): box(q[0],q[1],-1.4,y,q[2],q[3],'pool','ext',skip=q[4])
    for x in np.linspace(px0+1.5,px1-1.5,4): cyl(x,-.8,-.79,pz1-.01,.09,.09,'led','special',14)
    mesh('w',[T(px0,-.07,pz0),T(px1,-.07,pz0),T(px1,-.07,pz1),T(px0,-.07,pz1)],[(0,1,2,3)],'water','special')
    for q in ((px1,b,z0+.1,z0+.1),(b-.1,b-.1,z0,-6),(a+.1,a+.1,z0,-6),(a,px0,z0+.1,z0+.1),(px0,px1,z0+.08,z0+.08)):
        h=1.05 if q[1]-q[0]!=px1-px0 else .0
        if h: mesh('bal',[T(q[0],0,q[2]),T(q[1],0,q[3]),T(q[1],h,q[3]),T(q[0],h,q[2])],[(0,1,2,3)],'glass','special'); tube((q[0],h,q[2]),(q[1],h,q[3]),.016,'steel','ext')
    SOLID.extend([[px0-.05,px1+.05,pz0,pz1+.1],[a-1,a+.15,z0,-6],[b-.15,b+1,z0,-6],[a,b,z0-1,z0+.15]])
    box(a-.0,b,-3,y,z0-.25,z0,'terr','ext',skip='btf'); box(a-.25,a,-3,y,z0-.25,z1+14,'terr','ext',skip='bt'); box(b,b+.25,-3,y,z0-.25,z1+8,'terr','ext',skip='bt')
    sofa(8.6,-10.6,math.pi,'linen','ext',base='oak',legs='oak'); sofa(6.0,-12.9,math.pi/2,'linen','ext',base='oak',legs='oak'); SOLID.extend([[7.4,9.8,-11.2,-10.1],[5.45,6.5,-14.1,-11.7]])
    model('stone_fire_pit',8.5,0,-13.0,s=.9,g='ext',solid=1)
    for x in (-5.6,-3.4): sunbed(x,-8.55)
    for x,z in ((-11.3,-6.9),(16.3,-6.9),(1.6,-15.2),(16.2,-15.2)): box(x-.35,x+.35,0,.62,z-.35,z+.35,'dark','ext',bev=.01); box(x-.3,x+.3,.56,.57,z-.3,z+.3,'soil','ext',skip='lrbnf'); model('potted_plant_02',x,.5,z,s=1.5,g='plant',dec=4500); SOLID.append([x-.4,x+.4,z-.4,z+.4])
    for x in (-9.5,-2.6,3.4,11,15): box(x-.09,x+.09,0,.36,-9.2,-9.02,'dark','ext'); box(x-.085,x+.085,.30,.33,-9.195,-9.025,'led','special') if 1 else None
    # واجهة الجناح من برّا
    box(9.3,16.6,3.12,H+.35,Z0-.04,Z0+.0,'wall','ext',skip='lrbtf'); box(9.0,17.0,H+.0,H+.02,Z0-1.5,1.9,'white','ext',skip='lrtnf'); box(16.3,16.6,0,H,-6,2,'stone','ext',skip='lbt'); box(-9.35,-9.3,0,H+.3,Z0-.2,Z1+.3,'stone','ext',skip='rbtf')
def sunbed(x,z):
    box(x-.36,x+.36,.20,.26,z-.95,z+.95,'oak','ext',bev=.01); soft(x,.31,z-.32,.66,.11,1.24,'linen',puff=.015,r=.04,g='ext',crown=0); soft(x,.50,z+.60,.66,.11,.72,'linen',puff=.015,r=.04,g='ext',crown=0,tilt=-.62)
    for a in (-.3,.3):
        for b in (-.8,.8): box(x+a-.03,x+a+.03,0,.2,z+b-.03,z+b+.03,'oak','ext')
    SOLID.append([x-.42,x+.42,z-1,z+1])
def land():
    """الأرض والجرف: شبكة ترتفع ورا البيت وتنزل صخر للبحر"""
    import mathutils.noise as N
    def h(x,z):
        n=N.fractal(Vector((x*.05,z*.05,1.7)),1.,2.,4); n2=N.fractal(Vector((x*.25,z*.25,5.)),1.,2.,3)
        edge=-17.2+1.6*N.noise(Vector((x*.13,2.2,0)))-max(0,abs(x-2)-16)*(-.10)*1.6; base=-.35+max(0,abs(x-2.5)-16)*.03*max(0,n+.3)+max(0,z-10)*.06*(1+n); d=edge-z
        if -13<x<18 and z>-17: base=-.35 if z>-16.4 else -1.2
        if d>0: t=min(1,d/9.); base=base*(1-t)+(-10.5)*t; base+=n2*1.5*math.sin(min(1,d/9)*math.pi)
        return base
    xs=np.concatenate([np.linspace(-90,-18,26),np.linspace(-16,20,44),np.linspace(23,110,28)]); zs=np.concatenate([np.linspace(-32,-15,34),np.linspace(-14,12,16),np.linspace(15,70,16)]); V=[];F=[]
    for z in zs:
        for x in xs: V.append(T(x,h(x,z),z))
    w=len(xs)
    for j in range(len(zs)-1):
        for i in range(w-1):
            cx,cz=(xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2
            if -11.5<cx<16.5 and -15.5<cz<7: continue
            q=j*w+i; F.append((q,q+w,q+w+1,q+1))
    o=mesh('land',V,F,'grass','ext',smooth=True); o.data.materials.append(mat('cliff'))
    for p in o.data.polygons:
        if p.normal.z<.80 or p.center.z<-3: p.material_index=1
    uvbox(o.data,9.)
    for p in o.data.polygons:
        if p.material_index==1:
            for li in p.loop_indices: o.data.uv_layers['UV'].data[li].uv*=9./7.
    rnd=random.Random(5)
    for i in range(16): x=rnd.uniform(-40,46); z=-25.5-rnd.random()*6+abs(x)*.05; model('coast_rocks_05',x,-10.6-rnd.random()*.6,z,ry=rnd.random()*6,s=1.1+rnd.random()*1.8,g='ext',dec=1500)
    for i in range(7): model('coast_rocks_05',(-15.5 if i%2 else 20)+rnd.uniform(-3,3),-.5,-15+i*3.2,ry=rnd.random()*6,s=.5+rnd.random()*.6,g='ext',dec=1500)
    for x,z,hh,s in ((-14.6,-8.5,6.8,1),(-16.5,-3.5,8.2,2),(19.4,-10.5,7.2,3),(21.5,-5,8.6,4),(-7.4,12.5,6.6,5),(-3.9,14.5,7.8,6),(-12.,12.5,7.4,7),(25,-14,6.2,8)): palm(x,h(x,z) if abs(x)>14 else -.3,z,hh,s)
def palm(x,y,z,hh,seed,nf=24,kl=3):
    rnd=random.Random(seed); la=rnd.random()*6.28; ln=.5+rnd.random()*1.1; n=12; V=[];F=[]; seg=14; cx=lambda t:x+math.cos(la)*ln*t*t; cz=lambda t:z+math.sin(la)*ln*t*t
    for j in range(seg+1):
        t=j/seg; r=(.20-.08*t+.10*max(0,1-t*9))*(1+.05*(j%2))
        for i in range(n): a=i/n*6.283; V.append(T(cx(t)+math.cos(a)*r,y-.2+hh*t,cz(t)+math.sin(a)*r))
    for j in range(seg):
        for i in range(n): q=j*n; F.append((q+i,q+n+i,q+n+(i+1)%n,q+(i+1)%n))
    mesh('trunk',V,F,'bark','ext',smooth=True); top=Vector((cx(1),y-.2+hh,cz(1))); V=[];F=[]
    for k in range(nf):
        az=k*2.399+rnd.random()*.3; el=1.15-1.75*(k/nf)+rnd.random()*.15; L=2.5+rnd.random()*.7; p=top.copy(); pts=[]; e=el; D=12
        for i in range(D+1): pts.append(p.copy()); p=p+Vector((math.cos(az)*math.cos(e),math.sin(e),math.sin(az)*math.cos(e)))*(L/D); e-=.115+.05*(i/D)
        side=Vector((-math.sin(az),0,math.cos(az)))
        for i in range(1,D*kl):
            t=i/(D*kl); q=t*D; a=int(q); c=pts[a].lerp(pts[min(a+1,D)],q-a); dr=(pts[min(a+1,D)]-pts[a]).normalized(); ll=(.62*math.sin(min(1,t*1.25+.12)*math.pi*.92)+.1)
            for sd in (-1,1):
                tip=c+(side*sd*.80+dr*.62+Vector((0,-.34-rnd.random()*.22,0)))*ll; w=dr*.032; b=len(V); mid=c.lerp(tip,.45)+Vector((0,.03,0))
                V+= [T(*(c-w)),T(*(c+w)),T(*(mid+w*.9)),T(*(mid-w*.9)),T(*tip)]; F+=[(b,b+1,b+2,b+3),(b+3,b+2,b+4)]
    mesh('fr',V,F,'frond','plant')
def extras():
    for x0,x1 in ((-8.92,-8.15),(8.1,8.9)): curtain(x0,x1,-5.78,H-.05)
    art(8.965,1.75,-2.15,1.25,1.6,'r'); box(8.5,8.52,0,0.001,0,0.001,'black','furn') if 0 else None
    # نار المدفأة والموقد الخارجي (لهب حي باللعبة، وهذا ضوءها)
    box(8.62,8.80,.50,.66,-.05,2.25,'fire','special'); box(8.3,8.7,.12,.30,-13.2,-12.8,'fire','special')
def garden():
    box(-11,11,-.31,-.3,8.3,11,'grass','ext',skip='lrbnf'); rnd=random.Random(9)
def build():
    house(); library(); media(); living(); dining(); kitchen(); bedroom(); terrace(); land(); garden(); extras()
if __name__=='__main__':
    import time; t=time.time(); build()
    tris={}
    for g,l in GROUP.items():
        n=0
        for o in l: o.data.calc_loop_triangles(); n+=len(o.data.loop_triangles)
        tris[g]=(len(l),n)
    top={}
    for l in GROUP.values():
        for o in l: k=o.name.split('.')[0]; top.setdefault(k,[0,0]); top[k][0]+=1; top[k][1]+=len(o.data.loop_triangles)
    print(sorted(((v[1],v[0],k) for k,v in top.items()),reverse=True)[:16])
    for m in bpy.data.materials:
        if m.name.startswith('ph_') and m.users:
            lo=[9,9]; hi=[-9,-9]
            for l in GROUP.values():
                for o in l:
                    if m.name in [x.name for x in o.data.materials if x] and o.data.uv_layers:
                        q=np.empty(len(o.data.uv_layers[0].data)*2,np.float32); o.data.uv_layers[0].data.foreach_get('uv',q); q=q.reshape(-1,2); lo=np.minimum(lo,q.min(0)); hi=np.maximum(hi,q.max(0))
            print('MAT',m.name,np.round(lo,2),np.round(hi,2),m.blend_method,[ (n.image.name,n.image.size[0]) for n in m.node_tree.nodes if n.type=='TEX_IMAGE'][:4])
    print('TRIS',tris,'mats',len([m for m in bpy.data.materials if m.users]),'sec',round(time.time()-t)); json.dump(SOLID,open(R+'/out/solid.json','w')); bpy.ops.wm.save_as_mainfile(filepath=R+'/villa.blend')
