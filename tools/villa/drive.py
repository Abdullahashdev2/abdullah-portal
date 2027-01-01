# سيارة مكشوفة من تصميمنا على طريق ساحلي فوق البحر. مقدمة السيارة -z، مركزها z=Z0، والبحر يمين (+x). بلاطة الطريق تتكرر كل LT متر
import sys,os,math,random,bpy,bmesh,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build as B
from build import *
from mathutils.bvhtree import BVHTree
from mathutils import geometry as MG
B.SOLID.clear(); Z0=2.6; LT=144.; LVL=-9.5; SIZE['cliff']=7.2
B.GROUP.update({'car':[],'road':[],'tile':[],'far':[],'occ':[]})
B.FLAT.update({'paint':(.20,.012,.018),'chrome':(.72,.73,.75),'rubber':(.02,.02,.021),'carpet':(.035,.03,.027),'canvas':(.05,.043,.036),'dashl':(.05,.036,.028),'needle':(.035,.062,.02),'bush':(.055,.085,.03),'flower':(.42,.03,.15),'hlamp':(1,.96,.88),'tlamp':(.55,.01,.012),'rlamp':(1,.8,.55),'dial':(.1,.1,.1),'wheel':(.03,.03,.03)})
def add(o,g): return o
def sm(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
# ---------- منحنيات ناعمة ----------
def pch(X,Y,x):
    """استيفاء تكعيبي ما يتجاوز النقاط"""
    X=np.array(X,float);Y=np.array(Y,float);h=np.diff(X);d=np.diff(Y)/h;m=np.zeros(len(X));m[0],m[-1]=d[0],d[-1]
    for i in range(1,len(X)-1): m[i]=0 if d[i-1]*d[i]<=0 else 3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i])
    i=int(np.clip(np.searchsorted(X,x)-1,0,len(X)-2)); t=(x-X[i])/h[i]; t=min(1,max(0,t)); return float((1+2*t)*(1-t)**2*Y[i]+t*(1-t)**2*h[i]*m[i]+t*t*(3-2*t)*Y[i+1]+t*t*(t-1)*h[i]*m[i+1])
def crom(P,n):
    P=[np.array(p,float) for p in P]; Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; out=[]
    for k in range(1,len(Q)-2):
        p0,p1,p2,p3=Q[k-1:k+3]; t0=0;t1=t0+max(1e-4,np.linalg.norm(p1-p0))**.5;t2=t1+max(1e-4,np.linalg.norm(p2-p1))**.5;t3=t2+max(1e-4,np.linalg.norm(p3-p2))**.5
        for i in range(n):
            t=t1+(t2-t1)*i/n; A1=(t1-t)/(t1-t0)*p0+(t-t0)/(t1-t0)*p1;A2=(t2-t)/(t2-t1)*p1+(t-t1)/(t2-t1)*p2;A3=(t3-t)/(t3-t2)*p2+(t-t2)/(t3-t2)*p3;b1=(t2-t)/(t2-t0)*A1+(t-t0)/(t2-t0)*A2;b2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3; out.append((t2-t)/(t2-t1)*b1+(t-t1)/(t2-t1)*b2)
    return out+[P[-1]]
def tube(P,r,m,g='car',n=8,closed=False,flat=1.,up=(0,1,0),cap=True):
    """أنبوب يمشي على نقاط (إحداثيات اللعبة). flat: يفلطح المقطع باتجاه up"""
    P=[Vector(p) for p in P]; N=len(P); V=[];F=[]; U=Vector(up)
    for i,p in enumerate(P):
        a=P[(i-1)%N] if closed or i else p; b=P[(i+1)%N] if closed or i<N-1 else p; d=(b-a).normalized(); s=d.cross(U); s=s.normalized() if s.length>1e-4 else d.cross(Vector((1,0,0))).normalized(); u=s.cross(d).normalized(); rr=r(i/(N-1)) if callable(r) else r
        for k in range(n): q=k/n*2*math.pi; V.append(T(*(p+s*math.cos(q)*rr+u*math.sin(q)*rr*flat)))
    for i in range(N if closed else N-1):
        for k in range(n): a=i*n+k;b=i*n+(k+1)%n;c=((i+1)%N)*n+(k+1)%n;d=((i+1)%N)*n+k; F.append((a,b,c,d))
    if cap and not closed: F+= [tuple(range(n))[::-1],tuple((N-1)*n+k for k in range(n))]
    o=mesh('tube',V,F,m,g,smooth=True); fixn(o); return o
def fixn(o):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    o.data.shade_smooth()
    try: o.data.set_sharp_from_angle(angle=math.radians(38))
    except Exception: pass
def lathe(prof,cx,cy,cz,axis,m,g,n=32,aux=None):
    """دوران مقطع (r,h) حول محور"""
    A=Vector(axis).normalized(); s=A.cross(Vector((0,1,0))); s=s.normalized() if s.length>1e-3 else Vector((1,0,0)); u=s.cross(A).normalized(); C=Vector((cx,cy,cz)); V=[];F=[]; k=len(prof)
    for i in range(n):
        q=i/n*2*math.pi; d=s*math.cos(q)+u*math.sin(q)
        for r,h in prof: V.append(T(*(C+d*r+A*h)))
    for i in range(n):
        for j in range(k-1): a=i*k+j;b=i*k+j+1;c=((i+1)%n)*k+j+1;e=((i+1)%n)*k+j; F.append((a,b,c,e))
    o=mesh('lathe',V,F,m,g,smooth=True); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.dissolve_degenerate(bm,dist=1e-6,edges=bm.edges); bm.to_mesh(o.data); bm.free(); fixn(o); return o
# ---------- جسم السيارة ----------
ZS=[-2.20,-2.05,-1.70,-1.35,-.95,-.62,0.,.5,.85,1.30,1.70,2.00,2.15]
TB={'W':[.665,.745,.805,.832,.826,.82,.824,.834,.85,.868,.838,.765,.68],'ys':[.60,.695,.785,.825,.815,.812,.818,.832,.862,.888,.855,.77,.66],'yc':[.61,.685,.77,.822,.872,.905,.91,.905,.90,.885,.84,.755,.655],'ym':[.50,.53,.555,.57,.57,.57,.575,.585,.60,.61,.60,.575,.54],'yb':[.36,.28,.225,.20,.195,.19,.19,.19,.20,.225,.28,.345,.41]}
TAB=lambda k,z:pch(ZS,TB[k],z)
def sect(z):
    W,ys,yc,ym,yb=(TAB(k,z) for k in ('W','ys','yc','ym','yb')); hood=sm(-.62,-1.1,z) if z<0 else sm(.9,1.3,z); yv=(ys+yc)/2-.030*hood
    return [(0,yb-.02),(W*.72,yb-.01),(W-.085,yb+.012),(W-.03,yb+.085),(W-.006,yb+.2),(W,ym),(W-.018,ys-.125),(W-.07,ys-.03),(W-.15,ys),(W*.62,yv),(W*.32,yc-.010),(0,yc)]
NS=7; SEAM=9*NS
def ring(z,k=1.,zz=None):
    P=crom(sect(z),NS); c=np.array([0,.52]); return [(c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k) for p in P]
def body():
    zs=sorted(set([round(-2.20+i*.058,4) for i in range(76)])); zs=[z for z in zs if z<=2.15]; gz={}
    for s0 in (-.50,.60): zs=[z for z in zs if abs(z-s0)>.014]+[s0-.0075,s0-.0035,s0+.0035,s0+.0075]; gz[s0]=1
    for s0 in (-.74,1.22): zs=[z for z in zs if abs(z-s0)>.014]+[s0-.0075,s0-.0035,s0+.0035,s0+.0075]
    zs=sorted(zs); R_=[]; Zl=[]
    for u in (1.,.97,.86,.68,.46,.24): a=u*math.pi/2; R_.append(ring(-2.20,max(.02,math.cos(a)**.62))); Zl.append(-2.20-.115*math.sin(a))
    for z in zs: R_.append(ring(z)); Zl.append(z)
    for u in (.24,.46,.68,.86,.97,1.): a=u*math.pi/2; R_.append(ring(2.15,max(.02,math.cos(a)**.62))); Zl.append(2.15+.10*math.sin(a))
    n=len(R_[0]); m=2*n-2; V=[]
    for r,z in zip(R_,Zl):
        for j in range(n): V.append((r[j][0],r[j][1],z+Z0))
        for j in range(n-2,0,-1): V.append((-r[j][0],r[j][1],z+Z0))
    F=[]
    for i in range(len(Zl)-1):
        for j in range(m): F.append((i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j))
    F+=[tuple(range(m))[::-1],tuple((len(Zl)-1)*m+j for j in range(m))]; G=[T(*v) for v in V]
    me=bpy.data.meshes.new('ref'); me.from_pydata(G,[],F); me.update(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bm.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.normal_update(); bm.to_mesh(me)
    bm.verts.ensure_lookup_table(); N=[v.normal.copy() for v in bm.verts]; bm.free(); me.update(); ref=(BVHTree.FromPolygons(G,[tuple(p.vertices) for p in me.polygons],epsilon=0),[tuple(p.vertices) for p in me.polygons],G,N)
    # خطوط الأبواب والكبوت والشنطة
    inn=set(); side=lambda j:4*NS-3<=(j if j<n else m-j)<=8*NS; idx=lambda j:(j if j<n else m-j)
    for i,z in enumerate(Zl):
        for j in range(m):
            q=idx(j)
            if any(abs(abs(z-s)-.0035)<1e-4 for s in (-.50,.60)) and side(j): inn.add((i,j))
            if any(abs(abs(z-s)-.0035)<1e-4 for s in (-.74,1.22)) and q>=SEAM: inn.add((i,j))
            if q==SEAM and (-2.03<z<-.735 or 1.215<z<2.0): inn.add((i,j))
    P=[Vector(g) for g in G]; 
    for i,j in inn: P[i*m+j]=P[i*m+j]-N[i*m+j]*.009
    me2=bpy.data.meshes.new('body'); me2.from_pydata(P,[],[tuple(p.vertices) for p in me.polygons]); me2.update(); o=bpy.data.objects.new('body',me2); S.collection.objects.link(o)
    me2.materials.append(mat('paint')); me2.materials.append(mat('black')); k=0
    for i in range(len(Zl)-1):
        for j in range(m):
            f=me2.polygons[i*m+j]; a=[(i,j),(i,(j+1)%m),(i+1,(j+1)%m),(i+1,j)]; f.material_index=1 if all(q in inn for q in a) else 0
    return o,ref
def cut(o,c):
    n0=len(o.data.polygons)
    for sv in ('EXACT','MANIFOLD','FLOAT'):
        o.modifiers.clear(); md=o.modifiers.new('b','BOOLEAN'); md.operation='DIFFERENCE'; md.object=c; md.solver=sv
        try: md.material_mode='TRANSFER'
        except Exception: pass
        bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); dg.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); print('CUT',sv,n0,len(me.polygons))
        if len(me.polygons)>n0*.6: break
    o.modifiers.clear(); o.data=me; bpy.data.objects.remove(c)
def prism(pts,y0,y1,m,ax='y'):
    """منشور من مسقط (x,z) أو (x,y)"""
    n=len(pts); V=[]
    for h in (y0,y1):
        for a,b in pts: V.append(T(a,h,b) if ax=='y' else T(a,b,h) if ax=='z' else T(h,a,b))
    F=[tuple(range(n)),tuple(n+i for i in range(n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]; me=bpy.data.meshes.new('p'); me.from_pydata(V,[],F); me.materials.append(mat(m)); o=bpy.data.objects.new('p',me); S.collection.objects.link(o); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bm.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(me); bm.free(); me.shade_flat(); return o
def rrect(x0,x1,z0,z1,r,n=6):
    o=[]
    for cx,cz,a0 in ((x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180),(x1-r,z0+r,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); o.append((cx+r*math.cos(a),cz+r*math.sin(a)))
    return o
def smoothn(o,ref):
    """نعومة الصبغ من الشكل الأصلي قبل القص: الانعكاس يصير مثل سيارة حقيقية"""
    bv,FF,G,N=ref; me=o.data; L=[None]*len(me.loops); cn=[Vector(c.vector) for c in me.corner_normals]
    for p in me.polygons:
        pm=me.materials[p.material_index].name=='paint'
        for li in p.loop_indices:
            if not pm: L[li]=cn[li]; continue
            co=me.vertices[me.loops[li].vertex_index].co; q,nn,fi,d=bv.find_nearest(co); 
            if q is None or d>.02: L[li]=cn[li]; continue
            f=FF[fi]
            ws=[1/((G[i][0]-q.x)**2+(G[i][1]-q.y)**2+(G[i][2]-q.z)**2+1e-9) for i in f]; v=Vector((0,0,0))
            for a,i in zip(ws,f): v+=N[i]*a
            v.normalize(); L[li]=v if v.dot(nn if nn.dot(v)>0 else v)>0 else cn[li]
    me.normals_split_custom_set(L)
class Surf:
    def __init__(s,ref): s.b=ref[0]
    def hit(s,o,d):
        h,n,_,_=s.b.ray_cast(Vector(T(*o)),Vector(T(*d))); 
        if h is None: return None,None
        return Vector((h.x,h.z,-h.y)),Vector((n.x,n.z,-n.y))
    def front(s,x,y): return s.hit((x,y,Z0-4),(0,0,1))
    def rear(s,x,y): return s.hit((x,y,Z0+4),(0,0,-1))
    def side(s,sx,y,z): return s.hit((sx*3,y,Z0+z),(-sx,0,0))
    def top(s,x,z): return s.hit((x,3,Z0+z),(0,-1,0))
def disc(c,n,r,m,g,k=28,uv=None,up=(0,1,0),sq=1.,flat=False):
    """قرص (أو مربع) يواجه n، مع قص من صورة العدادات"""
    C=Vector(c);n=Vector(n).normalized(); s=Vector(up).cross(n).normalized(); u=n.cross(s); V=[T(*C)]; Q=[(.5,.5)]
    for i in range(k): a=i/k*2*math.pi; x,y=math.cos(a),math.sin(a)*sq; V.append(T(*(C+s*x*r+u*y*r))); Q.append((.5+x*.5,.5+y*.5))
    F=[(0,1+i,1+(i+1)%k) for i in range(k)]; o=mesh('disc',V,F,m,g,uv=False); l=o.data.uv_layers.new(name='UV'); U=uv or (0,0,1,1)
    for p in o.data.polygons:
        if p.normal.dot(Vector(T(*n)))<0: p.flip()
    for p in o.data.polygons:
        for li in p.loop_indices: a,b=Q[o.data.loops[li].vertex_index]; l.data[li].uv=(U[0]+a*U[2],U[1]+b*U[3])
    return o
def quad(c,n,w,h,m,g,uv,up=(0,1,0)):
    C=Vector(c);n=Vector(n).normalized(); s=Vector(up).cross(n).normalized(); u=n.cross(s); V=[T(*(C+s*a*w/2+u*b*h/2)) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]; o=mesh('quad',V,[(0,1,2,3)],m,g,uv=False); l=o.data.uv_layers.new(name='UV')
    for li,(a,b) in zip(o.data.polygons[0].loop_indices,((0,0),(1,0),(1,1),(0,1))): l.data[li].uv=(uv[0]+a*uv[2],uv[1]+b*uv[3])
    return o
DU=lambda i:((i%4)*.25+.004,(.5 if i<4 else 0)+.008,.242,.484)
def ringt(c,n,R_,r,m,g='car',k=32):
    C=Vector(c);n=Vector(n).normalized(); s=Vector((0,1,0)).cross(n); s=s.normalized() if s.length>1e-3 else Vector((1,0,0)); u=n.cross(s); return tube([C+(s*math.cos(i/k*6.28318)+u*math.sin(i/k*6.28318))*R_ for i in range(k)],r,m,g,8,closed=True,up=tuple(n))
def pad(c,w,h,d,m,rx=0,ry=0,rz=0,fl=0,fd=.011,bol=0,puff=.02,r=.045,cuts=15,g='car',axis='x',seed=0):
    """جلدة مقعد: حشوة مدوّرة فيها خطوط خياطة وجوانب مرفوعة تحضن الجالس"""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=cuts,use_grid_fill=True)
    for v in bm.verts:
        x,y,z=v.co*2; ax,ay,az=abs(x),abs(y),abs(z); X,Y,Z=x*w/2,y*d/2,z*h/2; px,py,pz=max(ax*w/2-(w/2-r),0),max(ay*d/2-(d/2-r),0),max(az*h/2-(h/2-r),0); l=math.sqrt(px*px+py*py+pz*pz)
        if l>1e-6:
            s=min(1,r/l); X=math.copysign(min(ax*w/2,w/2-r)+px*s,x) if px>0 else X; Y=math.copysign(min(ay*d/2,d/2-r)+py*s,y) if py>0 else Y; Z=math.copysign(min(az*h/2,h/2-r)+pz*s,z) if pz>0 else Z
        if z>0:
            b=(1-ax**4)*(1-ay**4); q=sm(.62,.95,ax); Z+=(puff*b+bol*q*(1-ay**6))*min(1,z*1.2)
            if fl and ax<.72 and z>.8: t=(x if axis=='x' else y); Z-=fd*abs(math.cos(t*fl*math.pi/2))**7*(1-sm(.6,.72,ax))*(1-sm(.82,.95,ay))
        v.co=(X,Y,Z)
    me=bpy.data.meshes.new('pad'); bm.to_mesh(me); bm.free(); uvbox(me,SIZE.get(m,1.)); o=bpy.data.objects.new('pad',me); me.materials.append(mat(m)); me.shade_smooth(); o.matrix_world=Matrix.Translation(T(*c))@Euler((0,0,ry)).to_matrix().to_4x4()@Euler((0,rz,0)).to_matrix().to_4x4()@Euler((rx,0,0)).to_matrix().to_4x4(); return link(o,g)
def car():
    o,ref=body(); sf=Surf(ref); z=Z0
    # المقصورة وفتحات الكفرات والشبك
    cp=prism(rrect(-.705,.705,z-.72,z+.80,.13),.33,1.5,'tan'); cut(o,cp)
    for sx in (-1,1):
        for zz in (-1.35,1.30):
            a=.50 if sx>0 else -1.1; b=1.1 if sx>0 else -.50; c=prism([(.33+math.cos(i/40*6.2832)*.385,z+zz+math.sin(i/40*6.2832)*.385) for i in range(40)],a,b,'black','x'); cut(o,c)
    gp=[(math.cos(i/36*6.2832),math.sin(i/36*6.2832)) for i in range(36)]; se=lambda a,p:math.copysign(abs(a)**p,a); GR=[(.34*se(a,.7),.455+.082*se(b,.8)) for a,b in gp]
    cut(o,prism(GR,z-2.6,z-2.16,'black','z')); smoothn(o,ref); link(o,'car'); uvbox(o.data,1.)
    # إطار الشبك والشرائح
    def onf(x,y,off=.0): h,_=sf.front(x,y); return Vector((x,y,(h.z if h else z-2.2)-off))
    tube([onf(a,b,.004) for a,b in GR],.011,'chrome','car',8,closed=True,up=(0,0,1))
    for k in range(-3,4):
        y=.455+k*.021; w=.34*(1-abs(k*.021/.082)**2.2)**.45
        if w>.03: tube([(-w+2*w*i/16,y,z-2.245+.05*abs(-1+2*i/16)**2.2) for i in range(17)],.0045,'chrome','car',6)
    tube([(0,.38,z-2.255),(0,.53,z-2.245)],.006,'chrome','car',6,up=(0,0,1))
    # صدام نحيف قدام وورا
    for fr in (1,0):
        P=[]; y=.335 if fr else .425
        for i in range(33):
            x=-.735+1.47*i/32; h,_=(sf.front if fr else sf.rear)(x*.97,max(y,.40) if fr else .47); zz=(h.z if h else z+(-2.1 if fr else 2.05)); P.append(Vector((x,y,zz-(.045 if fr else -.045))))
        for i in (0,32): P[i].z+=.05 if fr else -.05
        tube(P,.013,'chrome','car',10,flat=2.0)
        for sx in (-.30,.30): tube([(sx,y-.055,P[16].z-(.012 if fr else -.012)),(sx,y+.06,P[16].z-(.012 if fr else -.012))],.016,'chrome','car',8,up=(0,0,1))
    # الأنوار
    for sx in (-1,1):
        x=sx*.595; y=.645; zf=z-2.205; lathe([(.118,.34),(.122,.14),(.118,.03),(.108,.006)],x,y,zf,(0,0,1),'paint','car',32); lathe([(.108,.008),(.113,.0),(.108,-.010),(.099,-.008),(.097,.004)],x,y,zf,(0,0,1),'chrome','car',32); lathe([(.097,.003),(.085,.03),(.055,.055),(.02,.066),(0,.068)],x,y,zf,(0,0,1),'chrome','car',32)
        lathe([(0,.024),(.016,.028),(.02,.04),(.0,.05)],x,y,zf,(0,0,1),'hlamp','special',16); lathe([(.097,.002),(.085,-.012),(.055,-.024),(.02,-.030),(0,-.031)],x,y,zf,(0,0,1),'glass','special',28)
        h,nn=sf.front(sx*.60,.475); c=(h or Vector((x,.475,z-2.2))); lathe([(.030,.02),(.030,-.004),(.022,-.012),(0,-.015)],c.x,c.y,c.z,(0,0,1),'rlens','car',18); ringt((c.x,c.y,c.z-.004),(0,0,-1),.031,.004,'chrome',k=18)
        h,nn=sf.rear(sx*.575,.63); c=h or Vector((sx*.575,.63,z+2.2)); lathe([(.052,-.03),(.052,.004),(.040,.018),(0,.024)],c.x,c.y,c.z,(0,0,1),'tlamp','special',24); ringt((c.x,c.y,c.z+.004),(0,0,1),.055,.007,'chrome',k=24)
        h,nn=sf.rear(sx*.575,.515); c=h or Vector((sx*.575,.515,z+2.2)); lathe([(.026,-.02),(.026,.003),(.0,.010)],c.x,c.y,c.z,(0,0,1),'rlens','car',18); ringt((c.x,c.y,c.z+.002),(0,0,1),.027,.004,'chrome',k=18)
        # حواف الكفرات، خط كروم جانبي، مقبض، مراية
        for zz in (-1.35,1.30):
            P=[]
            for i in range(25):
                a=math.radians(-12+204*i/24); yy=.33+math.sin(a)*.387; zq=zz+math.cos(a)*.387; h,_=sf.side(sx,max(yy,.24),zq); P.append(Vector((h.x-sx*.004 if h else sx*.8,yy,z+zq)))
            tube(P,.008,'paint','car',8,up=(1,0,0))
        P=[]
        for i in range(30): zz=-.93+1.82*i/29; h,_=sf.side(sx,.50,zz); P.append(Vector((h.x+sx*.001,.50,z+zz)))
        tube(P,.0055,'chrome','car',8)
        h,_=sf.side(sx,.715,.48); tube([(h.x-sx*.004,.715,z+.40),(h.x+sx*.020,.718,z+.415),(h.x+sx*.022,.718,z+.515),(h.x-sx*.004,.715,z+.53)],.0075,'chrome','car',8)
        mx=sx*.875; tube([(sx*.79,.83,z-.56),(mx-sx*.02,.905,z-.53)],.0075,'chrome','car',8); lathe([(0,-.050),(.030,-.042),(.052,-.018),(.060,.006),(.057,.012)],mx,.945,z-.515,(-sx*.22,0,1),'chrome','car',26); disc(Vector((mx,.945,z-.515))+Vector((-sx*.22,0,1)).normalized()*.012,(-sx*.22,0,1),.057,'mirror','car',26)
        tube([(sx*.42,.335,z+1.80),(sx*.42,.335,z+2.17)],.026,'chrome','car',16,cap=False,up=(0,1,0)); disc((sx*.42,.335,z+2.15),(0,0,1),.025,'black','car',14)
    # غطاء البنزين، الهوائي، الشعار
    h,nn=sf.top(-.60,1.02); lathe([(.05,-.01),(.05,.008),(.042,.014),(0,.016)],h.x,h.y,h.z,tuple(nn),'chrome','car',24)
    h,nn=sf.top(0,-1.98); nn=Vector((0,.55,-.83)); h,_=sf.front(0,.64); disc(h+nn.normalized()*.004,nn,.032,'dial','special',24,DU(7)); ringt(h+nn.normalized()*.004,nn,.033,.004,'chrome')
    h,_=sf.rear(0,.60); disc(h+Vector((0,.1,1)).normalized()*.005,(0,.15,1),.03,'dial','special',24,DU(7)); ringt(h+Vector((0,.0,.005)),(0,.15,1),.031,.004,'chrome'); box(-.26,.26,.455,.565,z+2.225,z+2.235,'white','car',bev=.004)
    # الزجاج الأمامي وإطاره
    bs=lambda s:Vector((.700*s,.905-.075*s*s,z-.835+.215*s*s)); tp=lambda s:Vector((.615*s,1.305-.022*s*s,z-.545+.145*s*s)); n=20; V=[];F=[]
    for i in range(n+1):
        s=-1+2*i/n
        for j in range(5): V.append(T(*bs(s).lerp(tp(s),j/4)))
    for i in range(n):
        for j in range(4): a=i*5+j; F.append((a,a+5,a+6,a+1))
    mesh('ws',V,F,'glass','special',smooth=True); P=[bs(-1+2*i/n) for i in range(n+1)]+[tp(1-2*i/n) for i in range(n+1)]; tube(P,.0125,'chrome','car',8,closed=True,up=(0,0,1)); tube([bs(-1+2*i/n)+Vector((0,.004,.006)) for i in range(n+1)],.016,'rubber','car',8)
    for sx in (-1,1): tube([bs(sx*1.)+Vector((sx*.004,-.05,0)),bs(sx*1.),tp(sx*1.)],.015,'chrome','car',10,up=(0,0,1))
    for sx in (-.25,.28): tube([bs(sx)+Vector((0,.0,-.02)),bs(sx)+Vector((0,.018,-.022)),bs(sx+.05).lerp(tp(sx+.05),.42)+Vector((.16,0,-.008)),bs(sx+.05).lerp(tp(sx+.05),.5)+Vector((.27,-.02,-.008))],.0045,'black','car',6)
    # حافة جلد حول المقصورة
    P=[]
    for a,b in rrect(-.700,.700,z-.50,z+.795,.13,8):
        if b<z-.49: continue
        h,_=sf.top(a*1.03,b-z); P.append(Vector((a*1.005,(h.y if h else .83)+.004,b)))
    k=max(range(len(P)),key=lambda i:(P[i]-P[(i+1)%len(P)]).length); P=P[k+1:]+P[:k+1]
    P=[Vector(q) for q in crom([tuple(p) for p in P],3)]; tube(P,.021,'tan','car',10)
    # الطبلون: جلد غامق فوق ولوح خشب فيه العدادات
    def lof(sec,m,x0=-.70,x1=.70,n=24,bow=.05):
        V=[];F=[];k=len(sec)
        for i in range(n+1):
            x=x0+(x1-x0)*i/n
            for zz,y in sec: V.append(T(x,y-.018*(x/.7)**2,z+zz-bow+bow*(x/.7)**2))
        for i in range(n):
            for j in range(k-1): a=i*k+j; F.append((a,a+1,a+k+1,a+k))
        o=mesh('dash',V,F,m,'car',smooth=True); fixn(o); return o
    lof([tuple(p) for p in crom([(-.715,.868),(-.685,.893),(-.60,.902),(-.552,.892),(-.529,.872),(-.531,.852)],4)],'dashl'); pn=lof([(-.531,.853),(-.536,.80),(-.545,.742)],'walnut'); lof([tuple(p) for p in crom([(-.545,.745),(-.535,.728),(-.555,.70),(-.60,.655),(-.70,.64)],4)],'dashl')
    pz=lambda x,y:z-.531-.05+.05*(x/.7)**2-(.853-.018*(x/.7)**2-y)*.13+.002; nn=Vector((0,.13,1)).normalized()
    hx=-.40; tube([(hx-.155+.31*i/14,.868+.030*math.sin(i/14*math.pi)**.6,pz(hx,.85)+.045) for i in range(15)],.012,'dashl','car',8)
    V=[];F=[]
    for i in range(15):
        a=Vector((hx-.155+.31*i/14,.868+.030*math.sin(i/14*math.pi)**.6,0)); V+=[T(a.x,a.y,pz(hx,.85)+.045),T(a.x,a.y-.004,pz(hx,.85)-.03)]
    for i in range(14): F.append((i*2,i*2+1,i*2+3,i*2+2))
    fixn(mesh('hood',V,F,'dashl','car',smooth=True))
    for x,y,r,i in ((-.466,.794,.046,0),(-.334,.794,.046,1),(-.085,.794,.031,2),(.0,.794,.031,3),(.085,.794,.031,4)): c=Vector((x,y,pz(x,y)))+nn*.006; disc(c,nn,r,'dial','special',28,DU(i)); ringt(c,nn,r*1.03,.0045,'chrome',k=28); lathe([(r*1.06,-.012),(r*1.04,.004)],*c,tuple(nn),'black','car',24)
    c=Vector((.30,.792,pz(.30,.792)))+nn*.004; quad(c,nn,.19,.07,'dial','special',(.256+.006,.07,.488,.365)); tube([c+Vector((a*.099,b*.039,-b*.039*.235)) for a,b in rrect(-1,1,-1,1,.25,3)],.0045,'chrome','car',6,closed=True,up=tuple(nn))
    for x in (.165,.435): lathe([(.014,0),(.014,.016),(.011,.019),(0,.019)],x,.792,pz(x,.792),tuple(nn),'chrome','car',16)
    for x in (-.60,.60): c=Vector((x,.792,pz(x,.792)))+nn*.004; disc(c,nn,.034,'black','car',20); ringt(c,nn,.035,.006,'chrome',k=20); [tube([c+Vector((-.030,k*.011,.002)),c+Vector((.030,k*.011,.002))],.002,'chrome','car',5) for k in (-1,0,1)]
    tube([(-.66,.735,z-.545-.045),(-.3,.738,z-.55-.05),(.3,.738,z-.55-.05),(.66,.735,z-.545-.045)],.003,'led','special',6)
    # الدركسون: خشب وثلاث أذرع
    C=Vector((-.40,.835,z-.395)); A=Vector((0,.40,.917)); s=Vector((1,0,0)); u=A.cross(s).normalized(); tube([C+(s*math.cos(i/44*6.2832)+u*math.sin(i/44*6.2832))*.178 for i in range(44)],.0135,'walnut','car',10,closed=True,up=tuple(A))
    for a in (90,210,330): d=s*math.cos(math.radians(a))-u*math.sin(math.radians(a)); tube([C-A*.045+d*.02,C-A*.035+d*.06,C-A*.008+d*.14,C+d*.172],lambda t:.011-.004*t,'chrome','car',8,flat=.45,up=tuple(A))
    lathe([(.0,-.02),(.040,-.018),(.046,-.006),(.040,.006),(0,.008)],*(C-A*.040),tuple(A),'black','car',28); disc(C-A*.031,A,.030,'dial','special',24,DU(7)); tube([C-A*.05,C-A*.24],.022,'black','car',14,up=(1,0,0))
    for sx in (-1,1): tube([C-A*.09,C-A*.085+s*sx*.10+u*.03],.006,'black','car',8)
    # الأرضية والكونسول والدواسات
    box(-.69,.69,.332,.345,z-.72,z+.60,'carpet','car',skip='b'); box(-.69,.69,.345,.62,z-.725,z-.70,'carpet','car',skip='b')
    for sx in (-1,1): pad((sx*.40,.350,z-.37),.48,.022,.56,'carpet',puff=.0,r=.01,cuts=5); tube([(sx*.16,.363,z-.64),(sx*.64,.363,z-.64),(sx*.64,.363,z-.10),(sx*.16,.363,z-.10)],.006,'tan','car',6,closed=True)
    pad((0,.43,z-.16),.20,.20,1.02,'tan',r=.045,puff=.0,cuts=9); box(-.066,.066,.526,.536,z-.60,z-.05,'walnut','car',bev=.004); ringt((0,.537,z-.27),(0,1,0),.040,.006,'chrome'); lathe([(.040,0),(.030,.03),(.012,.065),(.008,.07)],0,.536,z-.27,(0,1,-.05),'dashl','car',20); tube([(0,.58,z-.272),(0,.70,z-.285)],.0065,'chrome','car',10,up=(0,0,1)); lathe([(0,-.024),(.018,-.018),(.025,0),(.018,.018),(0,.024)],0,.715,z-.287,(0,1,0),'walnut','car',20)
    for k in (-1,1): lathe([(.016,0),(.016,.014),(0,.016)],k*.033,.536,z-.44,(0,1,0),'chrome','car',16)
    lathe([(.040,-.07),(.040,.0),(.036,.002)],0,.537,z-.12,(0,1,0),'black','car',22); ringt((0,.538,z-.12),(0,1,0),.041,.004,'chrome'); pad((0,.575,z+.27),.17,.075,.36,'tan',r=.03,puff=.012,cuts=9)
    for k,x in enumerate((-.50,-.40,-.29)): box(x-.028,x+.028,.40,.48 if k<2 else .52,z-.665,z-.655,'chrome','car',bev=.003)
    # الأبواب من داخل
    for sx in (-1,1):
        pad((sx*.690,.60,z+.0),.34,.034,1.06,'tan',ry=0,rz=-sx*math.pi/2,fl=8,fd=.009,r=.015,puff=.006,cuts=17,axis='x')
        pad((sx*.655,.615,z+.13),.085,.055,.42,'tan',r=.024,puff=.006,cuts=7); tube([(sx*.668,.72,z-.22),(sx*.648,.725,z-.20),(sx*.648,.725,z-.08),(sx*.668,.72,z-.06)],.007,'chrome','car',8); tube([(sx*.672,.47,z-.44),(sx*.672,.47,z+.48)],.003,'led','special',6)
    # المقاعد
    for sx in (-1,1):
        x=sx*.40; sz=z+.12; pad((x,.395,sz),.535,.135,.56,'tan',fl=6,bol=.036,puff=.0,r=.05,axis='x',cuts=19); pad((x,.77,sz+.292),.535,.14,.70,'tan',rx=-(math.pi/2-.15),fl=6,bol=.036,puff=.0,r=.055,axis='x',cuts=19); pad((x,1.165,sz+.352),.30,.10,.19,'tan',rx=-(math.pi/2-.15),puff=.014,r=.045,cuts=9)
        for k in (-.07,.07): tube([(x+k,1.03,sz+.334),(x+k,1.12,sz+.347)],.006,'chrome','car',8,up=(0,0,1))
        tube([(x+sx*.0+.268*q,.475+.06*(1 if abs(q)==1 else 0),sz+.27) for q in (-1,1)],.001,'black','car',4) if 0 else None
    # غطاء السقف المطوي
    V=[];F=[];n=28;k=12
    for i in range(n+1):
        x=-.66+1.32*i/n; e=(1-abs(x/.66)**5)
        for j in range(k+1): a=math.pi*j/k; V.append(T(x,.86+(.085+.006*math.sin(x*23))*math.sin(a)*(.55+.45*e),z+.965+.05*(x/.66)**2*-1+math.cos(a)*.150*(.75+.25*e)))
    for i in range(n):
        for j in range(k): a=i*(k+1)+j; F.append((a,a+1,a+k+2,a+k+1))
    fixn(mesh('soft',V,F,'canvas','car',smooth=True))
    for x in (-.45,0,.45): tube([(x,.86+.091*math.sin(math.pi*j/10),z+.965-.05*(x/.66)**2+math.cos(math.pi*j/10)*.153) for j in range(11)],.007,'tan','car',6,flat=.35,up=(0,1,0))
    lathe([(0,0),(.006,.0),(.003,.55),(0,.56)],.66,.84,z+1.25,(0.05,1,.12),'chrome','car',8)
    # مراية داخلية
    c=Vector((0,1.255,z-.515)); pad(tuple(c),.20,.024,.052,'black',rx=-1.45,r=.011,puff=0,cuts=5); quad(c+Vector((0,-.002,.0135)),(0,-.12,1),.186,.042,'mirror','car',(0,0,1,1)); tube([c,tp(0)],.006,'chrome','car',6)
    # الكفرات: واحد ينرسم باللعبة ٤ مرات، والباقي يعطي ظلّه بس
    wheel(-.72,.33,z-1.35,-1,'special')
    for x,zz in ((.72,-1.35),(-.72,1.30),(.72,1.30)): wheel(x,.33,z+zz,1 if x>0 else -1,'occ')
def wheel(x,y,z,sx,g):
    R0=.33; ty=[(.232,-.088),(.262,-.098),(.300,-.097),(.320,-.086),(.329,-.070),(R0,-.052),(R0,-.046),(.322,-.044),(.322,-.040),(R0,-.038),(R0,-.006),(.322,-.004),(.322,.004),(R0,.006),(R0,.038),(.322,.040),(.322,.044),(R0,.046),(R0,.052),(.329,.070),(.320,.086),(.300,.097),(.262,.098),(.232,.088)]
    L=[]; ax=(sx,0,0); L.append((lathe(ty,x,y,z,ax,'wheel',g,44),0)); L.append((lathe([(.235,.085),(.243,.094),(.236,.097),(.226,.090),(.214,.066),(.210,.0),(.214,-.07),(.235,-.088)],x,y,z,ax,'wheel',g,44),1)); L.append((lathe([(0,.060),(.020,.062),(.028,.050),(.040,.044),(.046,.030),(.046,-.02)],x,y,z,ax,'wheel',g,24),1)); L.append((lathe([(.06,-.02),(.165,-.022),(.165,-.034),(.05,-.034)],x,y,z,ax,'wheel',g,36),.55)); C=Vector((x,y,z)); A=Vector(ax)
    for i in range(36):
        a=i/36*6.2832; b=a+(.26 if i%2 else -.26); h=.036 if i%4<2 else .004; d=Vector((0,math.sin(a),math.cos(a))); e=Vector((0,math.sin(b),math.cos(b))); L.append((tube([C+d*.042+A*h,C+e*.214+A*(.058 if i%4<2 else .030)],.0032,'wheel',g,5,up=ax,cap=False),1))
    for i in range(2): a=i*math.pi; L.append((tube([C+A*.052,C+A*.050+Vector((0,math.sin(a),math.cos(a)))*.055],lambda t:.011-.003*t,'wheel',g,8,up=ax,flat=.7),1))
    for o,k in L: o['aux']=k
# ---------- الطريق والجبل ----------
rn=np.random.default_rng(77); LAT=rn.random((8,64,64))
def vn(x,z,s,k):
    """ضجيج ناعم يتكرر كل LT على محور z"""
    nz_=max(1,round(LT/s)); u=x/s; w=((z/LT)%1.)*nz_; i,j=math.floor(u),math.floor(w); fu,fw=u-i,w-j; fu=fu*fu*(3-2*fu); fw=fw*fw*(3-2*fw); g=lambda a,b:LAT[k%8,a%64,(b%nz_)%64]; return (g(i,j)*(1-fu)+g(i+1,j)*fu)*(1-fw)+(g(i,j+1)*(1-fu)+g(i+1,j+1)*fu)*fw-.5
pn=lambda z,k,ph:math.sin(z/LT*2*math.pi*k+ph)
XL=lambda z:-7.5-.45*pn(z,2,.6)-.3*pn(z,5,2.)
XR=lambda z:3.75+.5*pn(z,3,1.)+.3*pn(z,7,.3)
def hgt(x,z):
    if x>0:
        e=x-XR(z)
        if e<=0: return -.10-.05*sm(-1,0,e)+.06*vn(x,z,1.1,1)
        w=5.2+1.6*pn(z,2,2.2); t=e/w; y=-.15-11.6*(t**.82 if t<1 else 1+.25*(t-1)); r=sm(0,1.2,e); return y+r*(2.6*vn(x,z,4.2,2)+1.3*vn(x+3,z,1.9,3)+.5*vn(x,z,.9,4))
    e=XL(z)-x
    if e<=0: return -.06+.05*vn(x,z,1.3,5)
    H=3.6+1.9*pn(z,1,.4)+1.1*pn(z,3,1.9); k=sm(0,1.,e/(.9+.5*H*.42)); up=max(0,e-1.2-.2*H); y=H*k+up*.44+min(30,up*up*.004); r=sm(0,.8,e); rough=1-.5*sm(6,22,e); return y+r*rough*(1.9*vn(x,z,3.4,6)+1.0*vn(x+5,z,1.6,7)+.4*vn(x,z,.8,0))+sm(8,30,e)*5.5*vn(x,z,18.,1)
def grid(xs,zs,name,g='tile',mats=('grass','cliff'),f=None,per=True):
    f=f or hgt; V=[T(x,f(x,z),z) for z in zs for x in xs]; n=len(xs); F=[(j*n+i,(j+1)*n+i,(j+1)*n+i+1,j*n+i+1) for j in range(len(zs)-1) for i in range(n-1)]; o=mesh(name,V,F,mats[0],g,smooth=True); o.data.materials.append(mat(mats[1]))
    if o.data.polygons[len(o.data.polygons)//2].normal.z<0: o.data.flip_normals()
    for p in o.data.polygons: p.material_index=1 if p.normal.z<(.72 if g=='tile' else .8) and (g!='tile' or p.center.x>-11.) else 0
    for p in o.data.polygons:
        k=SIZE[mats[p.material_index]]/SIZE[mats[0]]
        for li in p.loop_indices: o.data.uv_layers['UV'].data[li].uv/=k
    return o
def strip(x0,x1,y,m,g='road',dz=4.5,y1=None,rot=False):
    n=int(LT/dz); V=[];F=[]
    for i in range(n+1): zz=-LT/2+LT*i/n; V+=[T(x0,y,zz),T(x1,y if y1 is None else y1,zz)]
    for i in range(n): a=i*2; F.append((a,a+2,a+3,a+1))
    o=mesh('strip',V,F,m,g); 
    if o.data.polygons[0].normal.z<0: o.data.flip_normals()
    return o
def leaves(C,R_,n,s0,s1,V,F,rnd,flat=1.,out=.55):
    """أوراق موزعة على سطح كتلة شجيرة"""
    for _ in range(n):
        a=rnd.random()*6.2832; c=rnd.random()*1.7-.7; q=math.sqrt(max(0,1-min(1,c)**2)); d=Vector((math.cos(a)*q,c,math.sin(a)*q)).normalized(); r=R_*(.72+.36*rnd.random()); p=C+Vector((d.x*r,d.y*r*flat,d.z*r)); n_=(d+Vector((rnd.random()-.5,rnd.random()-.2,rnd.random()-.5))*1.3).normalized(); t=n_.cross(Vector((rnd.random()-.5,rnd.random()-.5,rnd.random()-.5))).normalized(); b=n_.cross(t); s=s0+(s1-s0)*rnd.random(); k=len(V); V+=[T(*(p-t*s*.5)),T(*(p+b*s*.34)),T(*(p+t*s*.62)),T(*(p-b*s*.34))]; F.append((k,k+1,k+2,k+3))
def pine(x,z,H,seed,V,F):
    rnd=random.Random(seed); y=hgt(x,z); ln=rnd.random()*6.28; lx,lz=math.cos(ln)*H*.10,math.sin(ln)*H*.10; P=[(x+lx*t*t,y-.3+H*t,z+lz*t*t) for t in (0,.2,.4,.6,.8,1)]; tube(P,lambda t:.20-.11*t,'bark','tile',8); top=Vector(P[-1]); 
    for k in range(6):
        a=k*2.4+rnd.random(); r=H*.30*math.sqrt((k+.3)/6); c=top+Vector((math.cos(a)*r,-.05*H*rnd.random()+.04*H*(1-r/(H*.3)),math.sin(a)*r)); tube([Vector(P[4]),Vector(P[4]).lerp(c,.6)-Vector((0,.12,0)),c-Vector((0,.1,0))],lambda t:.07-.04*t,'bark','tile',5); leaves(c,H*.155,150,.30,.52,V,F,rnd,flat=.50)
def tile():
    HZ=LT/2; zs=[-HZ+LT*i/192 for i in range(193)]
    xl=[-96,-80,-66,-54,-44,-36,-30,-25,-21,-18,-15.8,-14,-12.7,-11.6,-10.7,-10,-9.5,-9.05,-8.65,-8.3,-8.,-7.7,-7.4,-7.1,-6.8,-6.5,-6.2]; xr=[2.84,3.2,3.5,3.8,4.1,4.45,4.85,5.3,5.8,6.35,6.95,7.6,8.3,9.1,10.,11.2,12.8]
    grid(xl,zs,'hillL'); grid(xr,zs,'cliffR')
    strip(-5.95,2.1,0.,'asphalt'); strip(-6.9,-5.9,-.03,'sand',y1=-.004); strip(2.05,2.5,-.004,'sand',y1=-.01)
    n=32
    for i in range(n):   # سور حجر واطي يبان البحر من فوقه
        a=-HZ+LT*i/n; b=a+LT/n; box(2.48,2.80,-.3,.44,a,b,'stone','road',skip='bnf'); box(2.44,2.84,.44,.50,a+.004,b-.004,'terr','road',skip='b')
    for z in (-48,0,48):   # أعمدة النور من جهة الجبل
        cyl(-6.45,-.1,.5,z,.11,.09,'dark','tile',12); tube([(-6.45,.4,z),(-6.45,3.,z),(-6.45,5.6,z),(-6.30,6.25,z),(-5.85,6.62,z),(-5.2,6.72,z),(-4.7,6.68,z)],lambda t:.062-.03*t,'dark','tile',9,up=(0,0,1)); lathe([(0,.06),(.05,.05),(.17,.0),(.185,-.03),(.16,-.035)],-4.55,6.66,z,(0,1,0),'dark','tile',16); disc((-4.55,6.625,z),(0,-1,0),.155,'rlamp','special',16,up=(1,0,0))
    rnd=random.Random(9); V=[];F=[]; BV=[];BF=[]; FV=[];FF=[]
    for x,z,H,s in ((-12.5,-58,7.2,1),(-15.5,-31,8.6,2),(-11.6,18,6.6,3),(-17,39,9.,4),(-21,-8,8.,5)): pine(x,z,H,s,V,F)
    mesh('pine',V,F,'needle','tile',uv=True)
    for x,z,h,s in ((-7.35,-40,6.4,11),(-7.2,-20,7.4,12),(-7.3,26,6.9,13),(-7.15,60,7.7,14)): palmt(x,hgt(x,z),z,h,s)
    for i in range(70):
        z=-HZ+LT*rnd.random(); e=1.2+rnd.random()**1.8*22; x=XL(z)-e; r=.34+rnd.random()*.62; leaves(Vector((x,hgt(x,z)+r*.28,z)),r,int(42+r*55),.13,.24,BV,BF,rnd,flat=.72)
    for i in range(16): z=-HZ+LT*rnd.random(); x=XR(z)-.25+rnd.random()*1.1; r=.22+rnd.random()*.25; leaves(Vector((x,hgt(x,z)+r*.25,z)),r,34,.10,.18,BV,BF,rnd,flat=.7)
    for z0,w in ((-12,5),(44,6.5),(-64,4)):   # جهنمية متدلية على الصخر
        for i in range(int(w*7)): z=z0+(rnd.random()-.5)*w; x=XL(z)-.35-rnd.random()*2.; r=.26+rnd.random()*.3; C=Vector((x,hgt(x,z)+.1,z)); leaves(C,r,26,.10,.17,BV,BF,rnd,flat=.8); leaves(C+Vector((.05,.05,0)),r*1.12,40,.07,.12,FV,FF,rnd,flat=.8)
    mesh('bush',BV,BF,'bush','tile',uv=True); mesh('flower',FV,FF,'flower','tile',uv=True)
    for i in range(13): z=-HZ+4+(LT-8)*(i+.5*rnd.random())/13; x=10.5+rnd.random()*9; model('coast_rocks_05',x,LVL-.8-rnd.random()*.5,z,ry=rnd.random()*6,s=.8+rnd.random()*1.9,g='tile',dec=700)
def palmt(x,y,z,h,s):
    n0=len(GROUP['ext']),len(GROUP['plant']); B.palm(x,y,z,h,s,18,2)
    for g,k in (('ext',n0[0]),('plant',n0[1])): L=GROUP[g][k:]; del GROUP[g][k:]; GROUP['tile']+=L
def far():
    """رؤوس جبلية بعيدة داخلة بالبحر"""
    def H(x,z):
        u=x+70*math.sin(z*.0031+1.)+34*math.sin(z*.0083); w=z+80*math.sin(x*.0037)+30*math.sin(x*.0101+2.); o=0
        for cx,cz,rx,rz,h in ((-420,-1250,760,520,190),(-150,-2300,900,640,310),(330,-3300,760,520,200),(-1000,-700,760,620,300),(-760,1500,820,620,250),(-250,2600,900,620,290)):
            d=min(1,math.hypot((u-cx)/rx,(w-cz)/rz)); o=max(o,h*(.5+.5*math.cos(d*math.pi))**.85)
        rg=lambda a,b,f: 1-abs(math.sin(a*f+1.7*math.sin(b*f*.7)))
        q=o*(.60+.34*rg(u,w,.0052)+.20*rg(w,u+400,.0107)+.11*rg(u+w*.6,w,.0231)+.05*rg(u-w,u,.049)); return q-16
    for zz in ([-3900+i*62 for i in range(56)],[700+i*70 for i in range(40)]): o=grid([-1700+i*62 for i in range(45)],zz,'far','far',('grass','cliff'),H); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if all(v.co.z<-14 for v in f.verts)],context='FACES'); bm.to_mesh(o.data); bm.free()
    for p in []: pass
def lmuv_road(me):
    """خريطة ضوء الطريق: نقطّعه ١٦ قطعة (٩ م) ونصفّها ٤×٤ عشان ما تضيع الدقة"""
    uv=me.uv_layers['LM'].data; A=48.6; e=.03
    for p in me.polygons:
        x,y,z=p.center.x,p.center.z,-p.center.y; nx,ny=p.normal.x,p.normal.z; k=min(15,max(0,int((z+LT/2)/9.))); ox,oy=(k%4)*9.06,(k//4)*12.13; top=abs(ny)>.5
        for li in p.loop_indices:
            c=me.vertices[me.loops[li].vertex_index].co; X,Y,Zz=c.x,c.z,-c.y; u=Zz+LT/2-k*9.
            if top: v=X+5.95 if y>-.002 and -6<x<2.07 and Y<.1 else 8.13+X+6.9 if x<-5.8 else 9.2+X-2.05 if x<2.47 and Y<.1 else 10.56+X-2.44
            elif nx<0: v=9.72+Y+.3 if y<.43 else 11.86+Y-.44
            else: v=11.02+Y+.3 if y<.43 else 11.97+Y-.44
            uv[li].uv=((ox+u)/A,(oy+v)/A)
def build():
    B.FLAT['rlens']=(.75,.32,.05); B.FLAT['mirror']=(.8,.8,.82); car(); tile(); far()
    V=[T(x,.008,Z0+z) for z in (-3.2,5.2) for x in (-5.5,2.0)]; o=mesh('Z_S',V,[(0,2,3,1)],'asphalt','occ',uv=False); l=o.data.uv_layers.new(name='UV')
    for li in range(4): v=o.data.vertices[o.data.loops[li].vertex_index].co; l.data[li].uv=((v.x+5.5)/7.5,(v.y+Z0+5.2)/8.4)
    o.name='Z_S'
if __name__=='__main__':
    build(); bpy.ops.wm.save_as_mainfile(filepath=R+'/drive_raw.blend'); print('ok',{k:len(v) for k,v in GROUP.items()})
