# «مدار بالنظارة»: ساحة دائرية فوق البحر وخمس أقواس، كل قوس باب. نفس أدوات build.py
import math,random,bpy,bmesh
import build as B
from build import *
B.SOLID.clear()
DOORS=[-66,-33,0,33,66]; RD=6.3; SEA=-2.2; W2=.82; HS=1.85; FR=.20; DP=.42
DC=[(.55,.42,1.),(.25,.75,1.),(1.,.62,.28),(1.,.55,.62),(.5,.95,.8)]
for i,c in enumerate(DC): B.FLAT['door%d'%i]=c
H=B.H
def disc(r0,r1,y,m,g='ext',n=96,a0=0,a1=360):
    V=[];F=[]; k=int(n*(a1-a0)/360); full=a1-a0>=360
    for i in range(k+(0 if full else 1)):
        a=math.radians(a0+(a1-a0)*i/k); V+=[T(math.sin(a)*r0,y,-math.cos(a)*r0),T(math.sin(a)*r1,y,-math.cos(a)*r1)]
    N=len(V)//2
    for i in range(k): j=(i+1)%N; F.append((i*2,i*2+1,j*2+1,j*2)[::-1])
    o=mesh('d',V,F,m,g); o.data.update()
    if o.data.polygons[0].normal.z<0: o.data.flip_normals()
    return o
def wallring(r,y0,y1,m,out=True,g='ext',n=96,a0=0,a1=360):
    V=[];F=[]; k=int(n*(a1-a0)/360); full=a1-a0>=360
    for i in range(k+(0 if full else 1)):
        a=math.radians(a0+(a1-a0)*i/k); V+=[T(math.sin(a)*r,y0,-math.cos(a)*r),T(math.sin(a)*r,y1,-math.cos(a)*r)]
    N=len(V)//2
    for i in range(k): j=(i+1)%N; F.append((i*2,i*2+1,j*2+1,j*2))
    o=mesh('wr',V,F,m,g,smooth=True); p=o.data.polygons[0]; c=p.center; 
    if (p.normal.x*c.x+p.normal.y*c.y>0)!=out: o.data.flip_normals()
    sz=SIZE.get(m,1.); uv=o.data.uv_layers['UV']
    for pl in o.data.polygons:
        for li in pl.loop_indices: v=o.data.vertices[o.data.loops[li].vertex_index].co; a=math.atan2(v.x,v.y); uv.data[li].uv=((a if a>-3.1 else a)*r/sz,v.z/sz)
    return o
def arch(ang,i):
    a=math.radians(ang); cx,cz=math.sin(a)*RD,-math.cos(a)*RD; c,s=math.cos(a),math.sin(a)   # محلي: u يمين، d لبرّا (بعيد عن الوسط)
    P=lambda u,y,d:T(cx+u*c+d*s,y,cz+u*s-d*c)
    def prof(w,n=28): return [(-w,0.)]+[(-w*math.cos(t/n*math.pi),HS+w*math.sin(t/n*math.pi)) for t in range(n+1)]+[(w,0.)]
    A=prof(W2); Bp=prof(W2+FR); n=len(A); V=[];F=[]
    for (q,d) in ((A,-DP/2),(Bp,-DP/2),(Bp,DP/2),(A,DP/2)): V+=[P(x,y,d) for x,y in q]
    for k in range(4):
        k2=(k+1)%4
        for j in range(n-1): F.append((k*n+j,k*n+j+1,k2*n+j+1,k2*n+j))
    o=mesh('arch',V,F,'marble','ext'); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); uvbox(o.data,SIZE.get('marble',1.)); o.data.shade_smooth()
    try: o.data.set_sharp_from_angle(angle=math.radians(50))
    except Exception: pass
    # شريط ضوء بداخل الإطار، وحد نحاس قدّام
    L=prof(W2-.004); V=[];F=[]
    for d in (-.10,-.07): V+=[P(x,y,d) for x,y in L]
    for j in range(n-1): F.append((j,j+1,n+j+1,n+j))
    o=mesh('ls',V,F,'led','special')
    L=prof(W2+FR*.5); M2=prof(W2+FR*.5+.018); V=[P(x,y,-DP/2-.004) for x,y in L]+[P(x,y,-DP/2-.004) for x,y in M2]; F=[(j,n+j,n+j+1,j+1) for j in range(n-1)]; o=mesh('br',V,F,'brass','ext')
    if (o.data.polygons[3].normal.x*(-s)+o.data.polygons[3].normal.y*(-c if False else (c*1.)))<0 and False: o.data.flip_normals()
    bm=bmesh.new(); bm.from_mesh(o.data); N=Vector(T(-s,0,c)); 
    for f in bm.faces:
        f.normal_update()
        if f.normal.dot(N)<0: f.normal_flip()
    bm.to_mesh(o.data); bm.free(); uvbox(o.data,1.)
    # سطح الباب نفسه: يترسم باللعبة (صورة العالم اللي وراه)، وهنا يعطي ضوء بلونه
    L=prof(W2); V=[P(x,y,.02) for x,y in L]; me=mesh('door',V,[tuple(range(n))],'door%d'%i,'special'); N=Vector(T(-s,0,c)); p=me.data.polygons[0]
    if p.normal.dot(N)<0: me.data.flip_normals()
    # درجتين قدّام الباب، وعتبة
    for k,(hh,dd,ww) in enumerate(((.07,.95,1.35),(.14,.62,1.12))):
        V=[P(-ww,hh,-dd),P(ww,hh,-dd),P(ww,hh,DP/2+.25),P(-ww,hh,DP/2+.25),P(-ww,0,-dd),P(ww,0,-dd),P(ww,0,DP/2+.25),P(-ww,0,DP/2+.25)]; o=mesh('st',V,[(0,1,2,3),(0,4,5,1),(1,5,6,2),(3,2,6,7),(0,3,7,4)],'stone','ext'); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); uvbox(o.data,SIZE.get('stone',1.))
        if o.data.polygons[0].normal.z<0: o.data.flip_normals()
def lantern(x,z,h=.42,s=1.):
    b=.11*s
    for a in (-1,1):
        for c in (-1,1): box(x+a*b-.008,x+a*b+.008,0,h,z+c*b-.008,z+c*b+.008,'black','ext',skip='b')
    box(x-b-.012,x+b+.012,h,h+.02,z-b-.012,z+b+.012,'black','ext'); box(x-b,x+b,0,.02,z-b,z+b,'black','ext',skip='b'); cyl(x,.02,.02+h*.45,z,.045*s,.045*s,'white','ext',14); cyl(x,.02+h*.45,.02+h*.45+.05,z,.018,.003,'glow','special',8)
def build():
    y=0.
    disc(0.0001,1.55,y,'marble'); disc(1.55,1.60,y+.001,'brass'); disc(1.60,4.35,y,'terr'); disc(4.35,4.40,y+.001,'brass'); disc(4.40,7.6,y,'terr')
    wallring(7.6,-.35,0,'stone'); disc(7.6,8.9,-.35,'terr'); wallring(8.9,-3.2,-.35,'stone'); wallring(7.595,-.12,-.09,'led',g='special')
    # خطوط نحاس توديك من الوسط لكل باب
    for a in DOORS:
        q=math.radians(a); c,s=math.cos(q),math.sin(q); o=[]; 
        for w in (-.5,.5):
            V=[]
            for u,d in ((w-.014,1.6),(w+.014,1.6),(w+.014,RD-1.0),(w-.014,RD-1.0)): V.append(T(s*d+c*u,.0035,-c*d+s*u))
            m=mesh('ln',V,[(0,1,2,3)],'brass','ext'); 
            if m.data.polygons[0].normal.z<0: m.data.flip_normals()
    for i,a in enumerate(DOORS): arch(a,i)
    # مقاعد منحنية ورا، ووراها زرع ونخل
    for a0,a1 in ((108,158),(202,252)):
        for r0,r1,y0,y1,m in ((5.0,5.62,0,.40,'walnut'),(4.98,5.64,.40,.44,'walnut')):
            wallring(r0,y0,y1,m,False,a0=a0,a1=a1); wallring(r1,y0,y1,m,True,a0=a0,a1=a1); disc(r0,r1,y1,m,a0=a0,a1=a1)
        for k in range(4):
            a=math.radians(a0+(a1-a0)*(k+.5)/4); soft(math.sin(a)*5.3,.50,-math.cos(a)*5.3,1.08,.13,.56,'linen',puff=.02,r=.05,ry=-a,g='ext',seed=k,crown=.2)
        for k in (0,3): a=math.radians(a0+(a1-a0)*(k+.5)/4); cushion(math.sin(a)*5.46,.72,-math.cos(a)*5.46,-a+math.pi,1.25,'wool' if k else 'velvet',s=.42,seed=k+9,g='ext')
        wallring(6.1,0,.62,'stone',False,a0=a0-4,a1=a1+4); wallring(6.16,0,.62,'stone',True,a0=a0-4,a1=a1+4) if 0 else None; disc(6.1,6.18,.62,'stone',a0=a0-4,a1=a1+4); disc(6.18,7.25,.52,'soil',a0=a0-4,a1=a1+4); disc(7.25,7.33,.62,'stone',a0=a0-4,a1=a1+4); wallring(7.33,0,.62,'stone',True,a0=a0-4,a1=a1+4); wallring(6.18,.5,.62,'stone',True,a0=a0-4,a1=a1+4); wallring(7.25,.5,.62,'stone',False,a0=a0-4,a1=a1+4)
        for e in (a0-4,a1+4):
            q=math.radians(e); V=[T(math.sin(q)*r,yy,-math.cos(q)*r) for r,yy in ((6.1,0),(7.33,0),(7.33,.62),(6.1,.62))]; o=mesh('ec',V,[(0,1,2,3)],'stone','ext'); N=Vector(T(math.cos(q)*(1 if e==a1+4 else -1),0,math.sin(q)*(1 if e==a1+4 else -1)))
            if o.data.polygons[0].normal.dot(N)<0: o.data.flip_normals()
    for a,hh,s in ((118,5.6,1),(141,6.9,2),(219,6.6,3),(243,5.3,4)): q=math.radians(a); palm(math.sin(q)*6.75,.55,-math.cos(q)*6.75,hh,s)
    rnd=random.Random(3)
    for a0,a1 in ((106,160),(200,254)):
        for k in range(6): q=math.radians(a0+(a1-a0)*(k+.5)/6); model('potted_plant_02',math.sin(q)*6.7,.18,-math.cos(q)*6.7,ry=rnd.random()*6,s=.95+rnd.random()*.35,g='plant',dec=3600,pick=None)
    for a in (-49.5,-16.5,16.5,49.5): q=math.radians(a); lantern(math.sin(q)*5.6,-math.cos(q)*5.6,.46,1.15)
    for a in (90,172,188,270): q=math.radians(a); lantern(math.sin(q)*4.9,-math.cos(q)*4.9,.34,.9)
    for i in range(13):
        a=rnd.random()*6.283; r=10.2+rnd.random()*3.2; 
        if abs((math.degrees(a)+180)%360-180)<36: r+=3.5
        model('coast_rocks_05',math.sin(a)*r,SEA-.95-rnd.random()*.3,-math.cos(a)*r,ry=rnd.random()*6,s=.7+rnd.random()*.8,g='ext',dec=1300)
