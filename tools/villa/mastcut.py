# الصواري طويلة ورؤوسها مخفية جوّا الخشب، فضوء النقاط يطلع أسود. نقطّعها كل نص متر عشان ياخذ كل جزء ضوءه. mastcut.py <blend>
import bpy,bmesh,sys,math; from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); o=bpy.data.objects['Z_V']; me=o.data; mi={i for i,m in enumerate(me.materials) if m.name=='srig'}; n0=len(me.polygons); S=.5
bm=bmesh.new(); bm.from_mesh(me)
def long(f,ax):
    if f.material_index not in mi: return False
    e=max(f.edges,key=lambda e:e.calc_length()); a=e.calc_length()
    if a<.7 or 2*f.calc_area()/a<.03: return False
    d=e.verts[0].co-e.verts[1].co; return abs(d[ax])>.7*a
for ax in (2,0,1):   # واقف، بالعرض، بالطول
    F=[f for f in bm.faces if long(f,ax)]
    if not F: continue
    c=[v.co[ax] for f in F for v in f.verts]; n=Vector((0,0,0)); n[ax]=1; k=math.ceil(min(c)/S); print('ax',ax,len(F))
    while k*S<max(c):
        p=Vector((0,0,0)); p[ax]=k*S; F=[f for f in bm.faces if long(f,ax)]; g={q for f in F for q in (f,*f.edges,*f.verts)}
        bmesh.ops.bisect_plane(bm,geom=list(g),dist=1e-4,plane_co=p,plane_no=n); k+=1
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3]); bm.to_mesh(me); bm.free()
print(n0,'->',len(me.polygons),'verts',len(me.vertices)); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1])
