/* غيوم حقيقية: حجم ثلاثي الأبعاد (كُوَر + ضجيج)، وضوء الشمس يمشي جوّاها ويتشتت. نطلع ٤ صور حسب مكان الشمس.
   gcc -O3 -march=native -fopenmp -shared -fPIC clouds.c -o clouds.so -lm */
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef float F; typedef unsigned int U;
static U hs(int x,int y,int z,U s){ U h=(U)x*374761393u+(U)y*668265263u+(U)z*2147483647u+s*2246822519u; h=(h^(h>>13))*1274126177u; h^=h>>15; h*=2246822519u; return h^(h>>16); }
static F vr(int x,int y,int z,U s){ return (hs(x,y,z,s)&0xffffff)*5.96e-8f; }
static F vn(F x,F y,F z,U s){ int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z); F u=x-i,v=y-j,w=z-k; u=u*u*(3-2*u); v=v*v*(3-2*v); w=w*w*(3-2*w); F a=0; for(int c=0;c<8;c++) a+=vr(i+(c&1),j+((c>>1)&1),k+(c>>2),s)*((c&1)?u:1-u)*((c&2)?v:1-v)*((c&4)?w:1-w); return a; }
static F wl(F x,F y,F z,U s){ int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z); F m=9; for(int c=-1;c<2;c++) for(int b=-1;b<2;b++) for(int a=-1;a<2;a++){ F dx=i+a+vr(i+a,j+b,k+c,s)-x,dy=j+b+vr(i+a,j+b,k+c,s+1)-y,dz=k+c+vr(i+a,j+b,k+c,s+2)-z,d=dx*dx+dy*dy+dz*dz; if(d<m) m=d; } return sqrtf(m); }
#define ID(x,y,z) (((z)*ny+(y))*nx+(x))
static F tr(const F*v,int nx,int ny,int nz,F x,F y,F z){ x-=.5f; y-=.5f; z-=.5f; if(x<0||y<0||z<0||x>=nx-1||y>=ny-1||z>=nz-1) return 0; int i=(int)x,j=(int)y,k=(int)z; F a=x-i,b=y-j,c=z-k; const F*p=v+ID(i,j,k),*q=p+nx*ny; return ((p[0]*(1-a)+p[1]*a)*(1-b)+(p[nx]*(1-a)+p[nx+1]*a)*b)*(1-c)+((q[0]*(1-a)+q[1]*a)*(1-b)+(q[nx]*(1-a)+q[nx+1]*a)*b)*c; }
/* puffs: x y z r (بوحدات الشبكة) */
void density(F*v,int nx,int ny,int nz,const F*P,int np,int seed,F base,F np0){
#pragma omp parallel for schedule(dynamic,2)
  for(int z=0;z<nz;z++) for(int y=0;y<ny;y++) for(int x=0;x<nx;x++){ F s=-1; F c0=.05f/np0,wx=(vn(x*c0,y*c0,z*c0,seed+50)-.5f)*16*np0,wy=(vn(x*c0+9,y*c0,z*c0,seed+51)-.5f)*14*np0,wz=(vn(x*c0,y*c0+9,z*c0,seed+52)-.5f)*16*np0; F S=0; for(int i=0;i<np;i++){ const F*p=P+i*4; F dx=x+wx-p[0],dy=(y+wy-p[1])*(y<p[1]?1.5f:1.f),dz=z+wz-p[2],d=1-sqrtf(dx*dx+dy*dy+dz*dz)/p[3]; if(d>s) s=d; if(d>0) S+=d; }
    F q=0; if(s>-.6f){ F k=1.f/np0; F X=x*k,Y=y*k,Z=z*k; F fx=vn(X*.16f,Y*.16f,Z*.16f,seed+70)-.5f,fy=vn(X*.16f+5,Y*.16f,Z*.16f,seed+71)-.5f; X+=fx*5; Y+=fy*5; Z+=(fx-fy)*3; F w=(1-wl(X*.06f,Y*.06f,Z*.06f,seed))*.42f+(1-wl(X*.13f,Y*.13f,Z*.13f,seed+9))*.27f+(1-wl(X*.28f,Y*.28f,Z*.28f,seed+19))*.18f+(1-wl(X*.6f,Y*.6f,Z*.6f,seed+29))*.13f; F p=vn(X*.09f,Y*.09f,Z*.09f,seed+80)*.5f+vn(X*.2f,Y*.2f,Z*.2f,seed+81)*.28f+vn(X*.45f,Y*.45f,Z*.45f,seed+82)*.22f; F e=(w-.44f)*1.9f+(p-.5f)*.9f; q=(s+.10f*fminf(S,1.2f)+e*.62f-.10f)*2.3f; F b=(y-base+(vn(x*.05f*k,0,z*.05f*k,seed+3)-.5f)*7*np0)/(7*np0); if(b<0) b=0; if(b>1) b=1; q*=b*b*(3-2*b); if(q<0) q=0; if(q>1) q=1; q=q*(.35f+.65f*q); } v[ID(x,y,z)]=q; } }
/* كم غيمة بين كل نقطة والشمس */
void depth(const F*v,F*o,int nx,int ny,int nz,F sx,F sy,F sz,F step,int n){
#pragma omp parallel for schedule(dynamic,2)
  for(int z=0;z<nz;z++) for(int y=0;y<ny;y++) for(int x=0;x<nx;x++){ F d=0,t=step*.5f,st=step; if(1) for(int i=0;i<n;i++){ d+=tr(v,nx,ny,nz,x+.5f+sx*t,y+.5f+sy*t,z+.5f+sz*t)*st; t+=st; st*=1.09f; } o[ID(x,y,z)]=d; } }
static F hg(F c,F g){ F d=1+g*g-2*g*c; return (1-g*g)/(4*3.14159f*d*sqrtf(d)); }
/* صورة: الكاميرا بعيدة، تدور حول الغيمة بزاوية az وارتفاع el. out: rgb مضروب بالشفافية + a */
void render(const F*v,const F*ds,const F*du,int nx,int ny,int nz,F az,F el,F sx,F sy,F sz,const F*sun,const F*top,const F*bot,F ext,F w,F h,F*o,int W,int H){ F fx=-sinf(az)*cosf(el),fy=-sinf(el),fz=-cosf(az)*cosf(el),rx=cosf(az),rz=-sinf(az); F ux=-fy*rz*-1,uy,uz; ux=0*fz-fy*rz; /* up = r×f */ ux=(0*fz-rz*fy); uy=(rz*fx-rx*fz); uz=(rx*fy-0*fx); if(uy<0){ ux=-ux; uy=-uy; uz=-uz; } F c=fx*sx+fy*sy+fz*sz,cx=nx*.5f,cy=ny*.5f,cz=nz*.5f,R=sqrtf(nx*nx+nz*nz)*.5f+4;
#pragma omp parallel for schedule(dynamic,2)
  for(int j=0;j<H;j++) for(int i=0;i<W;i++){ F a=((i+.5f)/W-.5f)*w,b=(.5f-(j+.5f)/H)*h,T=1,r=0,g=0,bl=0; F px=cx+rx*a+ux*b,py=cy+uy*b,pz=cz+rz*a+uz*b; for(F t=-R+((i*7+j*13)%8)*.15f;t<R&&T>.006f;t+=1.2f){ F x=px+fx*t,y=py+fy*t,z=pz+fz*t,q=tr(v,nx,ny,nz,x,y,z); if(q<.004f) continue; F od=tr(ds,nx,ny,nz,x,y,z)*ext,ou=tr(du,nx,ny,nz,x,y,z)*ext,L=0,A=1,B=1,G=1; for(int k=0;k<4;k++){ L+=A*expf(-od*B)*(.72f*hg(c,.62f*G)+.28f*hg(c,-.22f*G)); A*=.62f; B*=.34f; G*=.5f; }
      L*=3.14159f*1.9f*(1-.55f*expf(-q*ext*9)); F up=(.38f+.62f*expf(-ou*.42f)),hh=y/ny; F dt=expf(-q*ext*1.2f),m=T*(1-dt); r+=m*(sun[0]*L+(top[0]*up*(.45f+.55f*hh)+bot[0]*(1-hh)*.5f)); g+=m*(sun[1]*L+(top[1]*up*(.45f+.55f*hh)+bot[1]*(1-hh)*.5f)); bl+=m*(sun[2]*L+(top[2]*up*(.45f+.55f*hh)+bot[2]*(1-hh)*.5f)); T*=dt; }
    F*p=o+(j*W+i)*4; p[0]=r; p[1]=g; p[2]=bl; p[3]=1-T; } }
