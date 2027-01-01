# الشاطئ: رمل ونخل وصخور وكبانا وجلسة نار ورصيف خشب. الإحداثيات نفس اللعبة: البحر عند -z، ومكان الوقوف حول الصفر والأرض y=0
import math,random,bpy,bmesh
import build as B
from build import *
import hub as HB
B.SOLID.clear(); SOLID=B.SOLID
LVL=-.25; SHZ=-7.; SL=.09; B.FLAT['rope']=(.42,.34,.22); B.FLAT['reed']=(.17,.155,.07)
wob=lambda x:math.sin(x*.11)*.9+math.sin(x*.043+1.7)*1.6
def smax(a,b,k): h=max(0,1-abs(a-b)/k); return max(a,b)+h*h*k*.25
def smin(a,b,k): h=max(0,1-abs(a-b)/k); return min(a,b)-h*h*k*.25
def nz(x,z,s): return math.sin(x*s*1.3+1.1)*math.cos(z*s+.4)+.5*math.sin(x*s*2.9+z*s*1.7+2.)+.3*math.sin(z*s*4.1-x*s*3.3)
def hgt(x,z):
    dep=(SHZ+wob(x)-z)*SL; y=smin(.0,LVL-dep,.10)+.00                      # مستوي بمكان المشي وينزل للبحر
    far=max(0,(math.hypot(x*.62,max(0,z-2))-17))                            # كثبان ورا وبالجوانب
    k=min(1,far/16)**1.5; land=1/(1+math.exp(-(z-5-abs(x)*.02)*.35)); y+=land*k*(3.1+1.5*nz(x,z,.07)+.5*nz(x+9,z,.19))
    flat=min(1,max(0,(math.hypot(x,z-1)-9)/8)); y+=.035*flat*nz(x,z,.8)*(1 if dep<0 else .3)
    return max(y,-9.)
def grid(xs,zs,m,g,name):
    V=[T(x,hgt(x,z),z) for z in zs for x in xs]; n=len(xs); F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i)[::-1] for j in range(len(zs)-1) for i in range(n-1)]
    o=mesh(name,V,F,m,g,smooth=True)
    if o.data.polygons[0].normal.z<0: o.data.flip_normals()
    return o
def lin(a,b,n): return [a+(b-a)*i/n for i in range(n+1)]
def geo(a,b,n,p=1.7): return [a+(b-a)*(i/n)**p for i in range(n+1)]
def plank(x0,x1,y,z0,z1,m='bwood',t=.045,seed=0,g='plant'):
    r=random.Random(seed); e=.006; o=box(x0+r.random()*.02,x1-r.random()*.02,y-t,y+r.random()*.004,z0+e,z1-e,m,g,skip='b',rot=False); return o
def post(x,z,y0,y1,r=.07,m='bark',g='plant'): cyl(x,y0,y1,z,r,r*.94,m,g,10)
def rope(p,q,sag,m='rope',r=.008,n=14,g='plant',bulbs=0):
    P=[Vector((p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n-sag*4*(i/n)*(1-i/n),p[2]+(q[2]-p[2])*i/n)) for i in range(n+1)]; V=[];F=[]
    d=Vector((q[0]-p[0],0,q[2]-p[2])).normalized(); s=Vector((-d.z,0,d.x))
    for c in P:
        for a in range(4): V.append(T(*(c+(s*math.cos(a*math.pi/2)+Vector((0,1,0))*math.sin(a*math.pi/2))*r)))
    for i in range(n):
        for a in range(4): F.append((i*4+a,i*4+(a+1)%4,i*4+4+(a+1)%4,i*4+4+a))
    mesh('rope',V,F,m,g,smooth=True)
    for k in range(bulbs):
        t=(k+.5)/bulbs*n; i=int(t); c=P[i].lerp(P[i+1],t-i); cyl(c.x,c.y-.075,c.y-.02,c.z,.026,.012,'glow','special',8); cyl(c.x,c.y-.02,c.y+.005,c.z,.013,.012,'black',g,6)
def tuft(x,z,s,seed,V,F):
    r=random.Random(seed); y=hgt(x,z)-.03
    for k in range(13):
        a=r.random()*6.283; l=(.45+r.random()*.55)*s; b=.18+r.random()*.5; w=.011*s*(1+r.random()); c=Vector((x+math.cos(a)*.05*s*r.random()*2,y,z+math.sin(a)*.05*s*r.random()*2)); d=Vector((math.cos(a),0,math.sin(a))); sd=Vector((-d.z,0,d.x))*w; i=len(V)
        m=c+d*l*b*.35+Vector((0,l*.62,0)); e=c+d*l*b+Vector((0,l*(1-b*.35),0)); V+=[T(*(c-sd)),T(*(c+sd)),T(*(m+sd*.7)),T(*(m-sd*.7)),T(*e)]; F+=[(i,i+1,i+2,i+3),(i+3,i+2,i+4)]
def build():
    # الأرض: قريبة (خريطة ضوء)، وبعيدة (ضوء بالرؤوس)
    grid(lin(-30,30,120),lin(-15,21,72),'sand','ext','sand')
    for xs,zs in ((lin(30,200,68),lin(-15,21,36)),([-x for x in lin(30,200,68)][::-1],lin(-15,21,36)),(lin(-200,200,130),geo(21,120,34)),(lin(-200,200,60),geo(-15,-90,12)[::-1])): grid(xs,zs,'dune','ext','dune')
    # راس جبلي عاليسار وجزيرة بعيدة عاليمين
    from mathutils import noise as MN
    def hill(cx,cz,rx,rz,h,seed,na=120,nr=30,uv=4.):
        """راس جبلي: شكل مسحوب مع الساحل، وتضاريس من ضوضاء طبيعية (أودية وحواف)"""
        V=[];F=[]; off=Vector((seed*17.3,seed*5.1,seed*9.7)); R=max(rx,rz)
        for j in range(nr+1):
            t=j/nr; rr=1-t
            for i in range(na):
                a=i/na*6.283; x=math.cos(a)*rr; z=math.sin(a)*rr; e=1+.34*MN.fractal(Vector((math.cos(a)*1.6,math.sin(a)*1.6,0))+off,.9,2.,5); wx,wz=x*rx*e,z*rz*e
                p=Vector((wx/R*3.2,wz/R*3.2,0))+off; rg=1-abs(MN.fractal(p,1.,2.1,6))*1.5; lo=MN.fractal(p*.6+Vector((3,1,2)),1.,2.,3); d=max(0.,1-rr**2.2); y=h*d**.72*(.52+.42*rg+.28*lo)-2.6
                V.append(T(cx+wx,y,cz+wz))
        for j in range(nr):
            for i in range(na): F.append((j*na+i,j*na+(i+1)%na,(j+1)*na+(i+1)%na,(j+1)*na+i))
        o=mesh('hill',V,F,'cliff','ext',smooth=True); uvbox(o.data,SIZE['cliff']*uv); o.data.materials.append(mat('grass'))
        if sum(1 for p in o.data.polygons if p.normal.z<0)>len(o.data.polygons)/2: o.data.flip_normals()
        for p in o.data.polygons: p.material_index=1 if p.normal.z>.70+.12*MN.noise(p.center*.06) and p.center.z>1.5 else 0
    hill(-150,-52,78,34,26,3,uv=2.5); hill(-235,-30,110,60,52,5,uv=4.); hill(420,-560,230,70,74,8,uv=8.); hill(-560,-760,260,90,96,9,uv=9.)
    for (x,z,s) in ((-15,-6.6,1.0),(-17.2,-7.9,1.35),(-19.6,-6.2,1.15),(-13.2,-8.3,.7),(-22.5,-8.6,1.5),(-16.3,-5.2,.55),(23.5,-7.2,.9),(25.6,-8.6,1.25),(21.9,-8.5,.6),(-11.4,-6.9,.4)): model('coast_rocks_05',x,hgt(x,z)-.45*s,z,ry=x*1.7,s=s*.8,g='ext',dec=1500)
    # نخل: يمين ويسار يأطّر البحر، وورا
    for (x,z,hh,sd) in ((-11.8,1.2,6.6,1),(-13.6,4.8,7.6,2),(-9.9,8.6,6.1,3),(11.6,2.6,7.1,4),(13.9,6.4,6.2,5),(9.4,10.4,7.4,6),(-19.5,7.5,7.0,7),(20.5,9.5,7.3,8),(-2.5,15.5,7.6,9)): palm(x,hgt(x,z),z,hh,sd)
    # كبانا: أربع أعمدة وسقف شرائح وستاير بيضا ومرتبة ومخدات
    cx,cz=-6.9,3.3; w,d,hh=1.45,1.25,2.45
    box(cx-w-.25,cx+w+.25,0,.06,cz-d-.25,cz+d+.25,'bwood','ext',bev=.01,skip='b')
    for a in (-1,1):
        for c in (-1,1): box(cx+a*w-.055,cx+a*w+.055,.06,hh,cz+c*d-.055,cz+c*d+.055,'walnut','ext',bev=.006,skip='b')
    for c in (-1,1): box(cx-w-.22,cx+w+.22,hh,hh+.13,cz+c*d-.05,cz+c*d+.05,'walnut','ext',bev=.006); box(cx+c*w-.05,cx+c*w+.05,hh+.005,hh+.125,cz-d,cz+d,'walnut','ext')
    for i in range(13): x=cx-w-.1+(2*w+.2)*i/12; box(x-.03,x+.03,hh+.13,hh+.19,cz-d-.3,cz+d+.3,'walnut','ext')
    def drape(x,z,ax,wd,seed):
        V=[];F=[]; n=34; r=random.Random(seed)
        for j in range(9):
            t=j/8; y=hh-.02-(hh-.09)*t; pin=1-.55*math.exp(-((t-.52)/.16)**2)
            for i in range(n+1): u=(i/n-.5)*wd*pin; f=.035*math.sin(i*1.25+r.random()*.1)*(.5+t*.6); V.append(T(x+(u if ax else f),y,z+(f if ax else u)))
        for j in range(8):
            for i in range(n): q=j*(n+1)+i; F.append((q,q+1,q+n+2,q+n+1))
        mesh('drape',V,F,'sheer','special',smooth=True)
    for a in (-1,1): drape(cx+a*w,cz+d-.28,False,.62,a+3); drape(cx+a*w,cz-d+.22,False,.5,a+7); drape(cx+a*(w-.3),cz+d,True,.66,a+11)
    bed(cx,cz+.02,math.pi); SOLID.append([cx-.99,cx+.99,cz-1.1,cz+1.3])
    # كنبتين خشب برّا: وحدة للنار والبحر، ووحدة للسينما، والشاشة بإطار خشب
    def osofa(x,z,r):
        c,s=math.cos(r),math.sin(r); P=lambda a,b:(x+a*c+b*s,z-a*s+b*c)
        def W(x0,x1,y0,y1,z0,z1):
            a,b=P((x0+x1)/2,(z0+z1)/2); o=box(-(x1-x0)/2,(x1-x0)/2,y0,y1,-(z1-z0)/2,(z1-z0)/2,'walnut','ext',bev=.008); o.matrix_world=Matrix.Translation(T(a,0,b))@Euler((0,0,r)).to_matrix().to_4x4()
        for a in (-1.08,1.08):
            for b in (-.44,.40): W(a-.035,a+.035,0,.60 if b>0 else .78,b-.035,b+.035)
            W(a-.05,a+.05,.60,.635,-.48,.47); W(a-.02,a+.02,.40,.45,-.44,.40)
        W(-1.08,1.08,.20,.30,.37,.42); W(-1.08,1.08,.20,.30,-.46,-.42); W(-1.08,1.08,.74,.79,-.47,-.42); W(-1.08,1.08,.58,.62,-.455,-.43); W(-1.08,1.08,.44,.48,-.455,-.43)
        for q in range(7): W(-1.06,1.06,.29,.315,-.42+q*.118,-.33+q*.118)
        for i,q in enumerate((-.465,.465)):
            a,b=P(q,.1); soft(a,.425,b,.925,.19,.74,'linen',puff=.022,r=.06,ry=r,g='ext',seed=i+71); a,b=P(q,-.235); soft(a,.735,b,.90,.19,.46,'linen',puff=.05,r=.07,ry=r,tilt=math.radians(90-9),g='ext',seed=i+75)
        a,b=P(-.80,.0); cushion(a,.70,b,r+.35,1.15,'velvet',s=.42,seed=int(x*7)+2,g='ext')
        h=1.16 if abs(s)<.5 else .5; SOLID.append([x-h,x+h,z-.52,z+.50])
    osofa(2.7,1.55,math.pi); osofa(3.2,3.45,0.)
    for a in (-1,1): box(3.2+a*2.56-.06,3.2+a*2.56+.06,-.3,3.34,9.2,9.32,'walnut','ext',bev=.006); box(3.2+a*2.56-.04,3.2+a*2.56+.04,-.05,.05,8.9,10.0,'walnut','ext')
    for y in (.20,3.20): box(3.2-2.5,3.2+2.5,y-.05,y+.05,9.215,9.305,'walnut','ext',bev=.006)
    SOLID.append([.5,5.9,8.35,9.5])
    # جلسة النار: حوض حجر، جذوع، وسجادة بمخدات
    fx,fz=2.7,-.6; model('stone_fire_pit',fx,-.07,fz,g='ext',dec=5200); box(fx-.2,fx+.2,.10,.26,fz-.2,fz+.2,'fire','special'); SOLID.append([fx-.62,fx+.62,fz-.62,fz+.62])
    model('dead_tree_trunk_02',4.9,-.27,.9,ry=1.15,s=.8,g='plant',dec=3000); model('dead_quiver_branch_01',-4.1,.05,-3.0,ry=.5,s=1.1,g='plant',dec=1400,rx=1.45)
    box(-1.35,1.15,.0,.014,.1,2.1,'wool','ext',bev=.004,skip='b')
    for i,(x,z,r,m) in enumerate(((-1.02,1.72,.35,'velvet'),(-.62,1.80,-.2,'linen'),(.72,1.72,.5,'cotton'))): cushion(x,.085+(.05 if i==1 else 0),z,r,.10 if i!=1 else .34,m,s=.46,seed=i+50,g='ext')
    model('wooden_bowl_01',.35,.014,1.25,g='furn' if 0 else 'plant',dec=500); model('Lantern_01',-1.62,0,.25,ry=.6,g='plant',dec=1800)
    for (x,z,hh_,s) in ((4.25,2.45,.42,1.),(-5.0,1.35,.5,1.15),(-8.9,1.55,.42,1.),(4.3,-2.6,.38,.9),(8.2,1.6,.46,1.1),(-3.0,6.2,.46,1.1),(6.6,8.1,.46,1.1)): HB.lantern(x,z,hh_,s)
    # حبل أنوار من الكبانا للنخلة وللعمود
    post(5.9,4.6,-.3,3.1,.05,'walnut'); rope((cx+w,hh+.16,cz+d),(5.9,3.05,4.6),.55,bulbs=17); rope((5.9,3.05,4.6),(11.75,3.5,2.7),.45,bulbs=9); rope((cx+w,hh+.16,cz-d),(cx-w-3.3,3.3,1.3),.25,bulbs=6)
    # كرسيين بحر وطاولة صغيرة
    def sunbed(x,z,ry,seed):
        c,s=math.cos(ry),math.sin(ry); P=lambda u,v:(x+u*c+v*s,z-u*s+v*c)
        for v in (-.85,.75):
            for u in (-.28,.28): a,b=P(u,v); box(a-.03,a+.03,0,.30,b-.03,b+.03,'walnut','ext',skip='b')
        o=box(-.35,.35,.28,.34,-.98,.98,'walnut','ext',bev=.008); o.matrix_world=Matrix.Translation(T(x,0,z))@Euler((0,0,ry)).to_matrix().to_4x4()
        a,b=P(0,-.30); soft(a,.39,b,.64,.10,1.28,'linen',puff=.012,r=.035,ry=ry,g='ext',seed=seed); a,b=P(0,.62); soft(a,.60,b,.64,.10,.78,'linen',puff=.012,r=.035,ry=ry,tilt=-.62,g='ext',seed=seed+1)
    sunbed(7.6,-1.7,-.12,61); sunbed(9.1,-1.5,-.2,63); model('side_table_01',8.45,0,-1.25,g='ext',dec=900)
    for q in ((7.25,7.95,-2.7,-.75),(8.75,9.5,-2.5,-.5)): SOLID.append(list(q))
    # رصيف خشب طويل
    px=16.6; zz=-3.6; i=0
    while zz>-38: plank(px-1.05,px+1.05,.62,zz-.30,zz,'bwood',seed=i); zz-=.305; i+=1
    for a in (-1,1): box(px+a*.95-.06,px+a*.95+.06,.44,.575,-38.2,-3.5,'walnut','plant')
    zz=-3.9; k=0
    while zz>-38.5:
        for a in (-1,1):
            y0=hgt(px,zz)-1.; top=1.55 if k%2==0 else .62; post(px+a*1.0,zz,y0,top,.085,'bark')
        if k%2==0 and zz>-34:
            for a in (-1,1): rope((px+a*1.0,1.42,zz),(px+a*1.0,1.42,zz-6.2),.20,r=.014)
        zz-=3.1; k+=1
    for j in range(4): plank(px-.9,px+.9,.47-j*.155,-3.6+j*.30,-3.3+j*.30,'bwood',seed=90+j)
    for z in (-10.1,-22.5,-34.9): HB.lantern(px-1.0,z,.01,.01) if 0 else None
    # عشب الكثبان
    V=[];F=[]; r=random.Random(12); n=0
    while n<330:
        x=(r.random()-.5)*95; z=7+r.random()*34; y=hgt(x,z)
        if y<.35 or r.random()>min(1,.25+y*.3): continue
        for _ in range(1+int(r.random()*3)): tuft(x+(r.random()-.5)*1.1,z+(r.random()-.5)*1.1,.75+r.random()*.7,n*7+_,V,F)
        n+=1
    mesh('tufts',V,F,'reed','ext')
    for (x,z,s,ry) in ((-2.6,-3.5,.9,1.),(1.9,-4.0,.7,2.4),(-.3,-3.2,.45,4.)): model('lambis_shell',x,hgt(x,z)-.01,z,ry=ry,s=s,g='plant',dec=500)
