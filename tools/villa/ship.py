# السفينة الشراعية: الموديل الكامل CC0 (ship_pinnace من Poly Haven)، وأرضيتها ألواح خشب جديدة، وجلسة وفوانيس من عندنا.
# الإحداثيات نفس اللعبة: المقدمة عند -z (جهة الغروب)، والصفر = أرضية وسط السفينة (سطح الماء -2.5)
import math,random,bpy,bmesh,json,numpy as np
import build as B
from build import *
import hub as HB
from mathutils.bvhtree import BVHTree
B.SOLID.clear(); SOLID=B.SOLID; Y0=2.98; LVL=-2.5
NM={'deck':'sdeck','hull':'shull','aft':'saft','details':'sdet','interior':'sint','rigging':'srig','sails':'ssail'}
TREE=[None]
def hgt(x,z,top=9.):
    """ارتفاع السطح تحت نقطة (أعلى شي يوقف عليه)"""
    h=TREE[0].ray_cast(Vector((x,-z,top)),Vector((0,0,-1))); return h[0].z if h[0] else 0.
def lamp(x,z,h=.0,s=1.):
    y=hgt(x,z)+h; b=.10*s
    for a in (-1,1):
        for c in (-1,1): box(x+a*b-.009,x+a*b+.009,y,y+.34*s,z+c*b-.009,z+c*b+.009,'black','ext')
    box(x-b-.014,x+b+.014,y+.34*s,y+.36*s,z-b-.014,z+b+.014,'black','ext'); cyl(x,y+.36*s,y+.42*s,z,b*.9,.02,'black','ext',8); box(x-b-.004,x+b+.004,y,y+.02,z-b-.004,z+b+.004,'black','ext')
    cyl(x,y+.02,y+.02+.13*s,z,.04*s,.04*s,'white','ext',12); cyl(x,y+.02+.13*s,y+.02+.21*s,z,.022,.004,'glow','special',8)
def build():
    bpy.ops.object.select_all(action='DESELECT'); bpy.ops.import_scene.gltf(filepath=ph.model('ship_pinnace','2k')); obs=[o for o in bpy.context.selected_objects if o.type=='MESH']; bpy.context.view_layer.update()
    M=Matrix.Translation((0,0,-Y0))@Matrix.Rotation(math.pi,4,'Z'); V=[];F=[]
    for o in obs:
        k=NM[o.name.split('_')[-1].split('.')[0]]; me=o.data; me.transform(M@o.matrix_world); o.parent=None; o.matrix_world=Matrix.Identity(4)
        for l in [l for l in me.uv_layers][1:]: me.uv_layers.remove(l)
        me.uv_layers[0].name='UV'; me.materials.clear(); me.materials.append(mat(k)); o.name=k
        a=np.asarray(ph_img(k),np.float32)/255; n=a.shape[0]; uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers['UV'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)%1.; o['aux']=0
        ax=a[np.clip(((1-uv[:,1])*n).astype(int),0,n-1),np.clip((uv[:,0]*n).astype(int),0,n-1)]; c=me.color_attributes.new('AUX0','BYTE_COLOR','CORNER'); v=np.zeros((len(ax),4),np.float32); v[:,0]=(ax>.5)*ax; v[:,3]=1; c.data.foreach_set('color_srgb',v.ravel()); del o['aux']
        if k not in ('srig','ssail'): me.calc_loop_triangles(); b=len(V); V+=[tuple(q.co) for q in me.vertices]; F+=[tuple(b+i for i in t.vertices) for t in me.loop_triangles]
        link(o,'ext')
    TREE[0]=BVHTree.FromPolygons(V,F); by={o.data.materials[0].name:o for o in obs}
    # الأرضيات: جزر الأوجه اللي تطالع فوق ومساحتها كبيرة → ألواح خشب واضحة بدل الصورة المشتركة
    for nm in ('sdeck','sint'):
        o=by[nm]; me=o.data; bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); seen=set(); pick=[]; AT={}; pk=lambda v:(round(v.co.x,3),round(v.co.y,3),round(v.co.z,3))
        for f in bm.faces:
            if f.normal.z>.93:
                for v in f.verts: AT.setdefault(pk(v),[]).append(f)
        for f in bm.faces:
            if f.index in seen or f.normal.z<.93: continue
            st=[f]; seen.add(f.index); isl=[]
            while st:
                q=st.pop(); isl.append(q)
                for v in q.verts:
                    for g in AT[pk(v)]:
                        if g.index not in seen: seen.add(g.index); st.append(g)
            A=sum(q.calc_area() for q in isl)
            if A>5 and min(v.co.z for f in isl for v in f.verts)>-.1: pick+=isl; C=[f.calc_center_median() for f in isl]; print('أرضية',nm,round(A,1),'ارتفاع',round(min(c.z for c in C),2),round(max(c.z for c in C),2),'طول',round(min(-c.y for c in C),1),round(max(-c.y for c in C),1),len(isl))
        me.materials.append(mat('plank')); ul=bm.loops.layers.uv['UV']; S=SIZE['plank']
        for f in pick:
            f.material_index=1
            for l in f.loops: l[ul].uv=(l.vert.co.x/S,l.vert.co.y/S)
        bm.to_mesh(me); bm.free()
    cull(obs)
    for o in obs:   # الأرضيات قطعة لحالها (خريطة ضوء أوضح)
        if len(o.data.materials)<2: continue
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
        for q in bpy.context.selected_objects:
            idx=q.data.polygons[0].material_index if len(q.data.polygons) else 0
            if q not in GROUP['ext']: GROUP['ext'].append(q)
            m=q.data.materials[min(idx,len(q.data.materials)-1)]; q.data.materials.clear(); q.data.materials.append(m); q.name=m.name
            for p in q.data.polygons: p.material_index=0
    # جلسة بالمقدمة: بساط ومخدات جنب الحاجز، تطالع البحر
    y=hgt(-1.9,-11.); rug(-1.85,-11.05,1.9,1.5)
    for i,(x,z,r,m,t) in enumerate(((-2.35,-10.45,.25,'velvet',.34),(-1.75,-10.38,-.15,'linen',.34),(-1.2,-10.5,.4,'cotton',.10),(-2.5,-11.35,.9,'linen',.10))): cushion(x,hgt(x,z)+.085+(t-.10)*.35,z,r,t,m,s=.48,seed=i+50,g='ext')
    # فراش خفيف على السطح الخلفي للي ينسدح يطالع النجوم
    rug(1.92,7.85,1.1,2.05,m='linen',t=.07); cushion(1.92,hgt(1.92,8.5)+.15,8.55,.05,.14,'cotton',s=.48,seed=77,g='ext')
    for (x,z,s) in ((-3.0,-11.6,1.05),(2.6,-9.0,1.),(3.3,-2.4,1.1),(-3.25,-5.2,1.1),(-2.75,2.6,1.),(2.62,6.3,1.05),(-1.9,10.4,1.),(.95,12.55,.95)): lamp(x,z,0,s)
def ph_img(k):
    from PIL import Image; return Image.open(R+f'/out/tex/{k}_m.png').convert('L')
def rug(x,z,w,d,m='wool',t=.016):
    """بساط يتبع ميلان السطح"""
    n=12; V=[];F=[]; P=[(x-w/2+w*i/n,z-d/2+d*j/n) for j in range(n+1) for i in range(n+1)]; r=random.Random(4); H=[hgt(a,b) for a,b in P]
    e=lambda i,j:0. if i in (0,n) or j in (0,n) else t
    for q,(a,b) in enumerate(P): j,i=divmod(q,n+1); V.append(T(a,H[q]+.004+e(i,j)+(r.random()*.006 if t>.03 else 0),b))
    for j in range(n):
        for i in range(n): k=j*(n+1)+i; F.append((k,k+n+1,k+n+2,k+1))
    o=mesh('rug',V,F,m,'ext',smooth=True)
    if o.data.polygons[40].normal.z<0: o.data.flip_normals()
def views():
    """من وين ممكن تنشاف السفينة: كل مكان تمشي عليه، وفوق الصاري، ومن برّا"""
    P=[]
    for z in np.arange(-13.,16.,1.15):
        for x in np.arange(-3.2,3.3,1.05):
            h=TREE[0].ray_cast(Vector((x,-z,9.)),Vector((0,0,-1)))
            if h[0] and h[1].z>.8:
                for e in (1.62,1.0): P.append(Vector((x,-z,h[0].z+e)))
    for z in np.arange(-6.4,-.8,1.3):
        for x in (-2.6,-1.4,1.4,2.6): P.append(Vector((x,-z,1.6)))
    for z in (-1.,.4,1.6): P.append(Vector((.9,-z,1.55)))   # تحت السقيفة، باب الكبينة
    for a in np.arange(0,6.28,.39):
        for r,h in ((26,1.5),(30,9),(30,26)): P.append(Vector((math.cos(a)*r*.8,math.sin(a)*r*1.3,h)))
    for z in (1.55,-9.1): 
        for a in range(6): P.append(Vector((math.cos(a)*1.0,-z+math.sin(a)*1.0,14.6)))
    return P
def cull(obs):
    """نشيل الأوجه اللي ما تنشاف أبداً (داخل البدن)"""
    V=[];F=[]
    for o in obs:
        if o.data.materials[0].name in ('srig','ssail'): continue
        me=o.data; me.calc_loop_triangles(); b=len(V); V+=[tuple(q.co) for q in me.vertices]; F+=[tuple(b+i for i in t.vertices) for t in me.loop_triangles]
    t=BVHTree.FromPolygons(V,F); P=views(); print('نقاط نظر',len(P)); last=0
    for o in obs:
        k=o.data.materials[0].name
        if k in ('srig','ssail'): continue
        bm=bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); vis=set(); n0=len(bm.faces)
        for f in bm.faces:
            c=f.calc_center_median()+f.normal*.012; ok=False; order=[last]+list(range(len(P)))
            for i in order:
                d=P[i]-c; l=d.length
                if d.dot(f.normal)<=0: continue
                if not t.ray_cast(c,d/l,l)[0]: ok=True; last=i; break
            if ok: vis.add(f.index)
        for _ in range(2): vis|={g.index for i in list(vis) for v in bm.faces[i].verts for g in v.link_faces}
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in vis],context='FACES'); print('إخفاء',k,n0,'→',len(bm.faces),flush=True); bm.to_mesh(o.data); bm.free()
