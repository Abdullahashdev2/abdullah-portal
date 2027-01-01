# خريطة سطح السفينة: وين توقف وكم الارتفاع. shipmap.py <out.bin> [صورة]
import bpy,sys,math,struct,collections,numpy as np; from mathutils import Vector; from mathutils.bvhtree import BVHTree
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import ph
bpy.ops.wm.open_mainfile(filepath=ph.R+'/baked_ship.blend'); V=[];F=[]
for n in ('Z_G','Z_T'):
    o=bpy.data.objects[n]; me=o.data; me.calc_loop_triangles(); b=len(V); V+=[tuple(o.matrix_world@v.co) for v in me.vertices]; F+=[tuple(b+i for i in t.vertices) for t in me.loop_triangles]
T=BVHTree.FromPolygons(V,F); S=.1; X0,Z0,nx,nz=-4.4,-14.6,88,320; K=.025; dn,up=Vector((0,0,-1)),Vector((0,0,1)); MAST=((0,1.55,.62),(0,-9.15,.62),(0,11.42,.5)); 
L=[[[] for _ in range(nx)] for _ in range(nz)]
for j in range(nz):
    for i in range(nx):
        x,z=X0+(i+.5)*S,Z0+(j+.5)*S
        if any(math.hypot(x-a,z-b)<r for a,b,r in MAST): continue
        y=9.
        for _ in range(16):
            h=T.ray_cast(Vector((x,-z,y)),dn)
            if not h[0] or h[0].z<-.3: break
            if h[1].z>.7:
                f=h[0].z; c=T.ray_cast(Vector((x,-z,f+.45)),up); g=T.ray_cast(Vector((x,-z,f+.1)),up)
                if not c[0] or c[0].z-f>1.72: L[j][i].append(f)
            y=h[0].z-.02
import pickle
LIM=lambda z: 3.72 if z<.9 else 3.42 if z<13.1 else 1.8 if z<16.2 else 0.   # برّا الحاجز: ما نمشي
for j in range(nz):
    for i in range(nx):
        if abs(X0+(i+.5)*S)>LIM(Z0+(j+.5)*S): L[j][i]=[]
ij=lambda x,z:(int((z-Z0)/S),int((x-X0)/S)); STEP=.39; D4=((0,1),(0,-1),(1,0),(-1,0))
def flood(seeds,ok=None):
    H=np.full((nz,nx),np.nan); Q=collections.deque()
    for x,z in seeds:
        j,i=ij(x,z); H[j,i]=L[j][i][0]; Q.append((j,i))
    while Q:
        j,i=Q.popleft()
        for dj,di in D4:
            a,b=j+dj,i+di
            if 0<=a<nz and 0<=b<nx and np.isnan(H[a,b]) and (ok is None or ok[a,b]):
                x,z=X0+(b+.5)*S,Z0+(a+.5)*S; st=.5 if abs(x)>2.25 and (-.25<z<1.1 or -6.7<z<-5.7) else STEP   # الدرج واقف
                c=[f for f in L[a][b] if abs(f-H[j,i])<=st]
                if c: H[a,b]=max(c); Q.append((a,b))
    return H
SEED=[(-1.8,3.9),(0,14.6)]; H=flood(SEED); m=~np.isnan(H)
R=.2; r=int(R/S)+1; e=m.copy()                                # كتف الإنسان: نبعد عن الحواجز
for dj in range(-r,r+1):
    for di in range(-r,r+1):
        if math.hypot(dj,di)*S<=R+.001: e&=np.roll(np.pad(m,r),(dj,di),(0,1))[r:-r,r:-r]
H=flood(SEED,e); m=~np.isnan(H); print('مساحة',round(m.sum()*S*S,1),'أعلى',np.nanmax(H))
for n,x,z in (('سطح عالي',-1.8,3.9),('وسط',-2.5,-3),('وسط يمين',2.5,-3),('مقدمة',-1.5,-9),('مؤخرة',0,14.6)): print(n,None if np.isnan(H[ij(x,z)]) else round(float(H[ij(x,z)]),2))
a=np.where(m,np.clip(np.round(np.nan_to_num(H)/K)+1,1,255),0).astype(np.uint8); open(sys.argv[1],'wb').write(struct.pack('<HHffff',nx,nz,S,X0,Z0,K)+a.tobytes()); np.save(ph.R+'/ship/H0.npy',H)
if len(sys.argv)>2:
    import colorsys; from PIL import Image; im=np.zeros((nz,nx,3),np.uint8)
    for j in range(nz):
        for i in range(nx):
            if m[j,i]: im[j,i]=[int(c*255) for c in colorsys.hsv_to_rgb(min(.85,H[j,i]/5.5*.85),.8,.95)]
    Image.fromarray(im).rotate(90,expand=True).resize((nz*5,nx*5),0).save(sys.argv[2])
