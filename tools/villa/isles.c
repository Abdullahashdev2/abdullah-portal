/* جزر السماء: تضاريس (ضجيج + نحت ماء)، وضوء محسوب على الشبكة: شمس بظلها الناعم، وسماء من ٢٤ اتجاه بالأفق الحقيقي لكل نقطة، وارتداد واحد.
   gcc -O3 -march=native -fopenmp -shared -fPIC isles.c -o isles.so -lm */
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef float F; typedef unsigned int U;
static U hs(int x,int y,U s){ U h=(U)x*374761393u+(U)y*668265263u+s*2246822519u; h=(h^(h>>13))*1274126177u; return h^(h>>16); }
static F gr(int x,int y,U s,F dx,F dy){ U h=hs(x,y,s); F a=(h&4095)*0.00153398f; return cosf(a)*dx+sinf(a)*dy; }
static F gn(F x,F y,U s){ int i=(int)floorf(x),j=(int)floorf(y); F u=x-i,v=y-j,a=u*u*u*(u*(u*6-15)+10),b=v*v*v*(v*(v*6-15)+10);
  F p=gr(i,j,s,u,v),q=gr(i+1,j,s,u-1,v),r=gr(i,j+1,s,u,v-1),t=gr(i+1,j+1,s,u-1,v-1); return 1.5f*(p+(q-p)*a+(r-p)*b+(p-q-r+t)*a*b); }
static F fb(F x,F y,int o,U s,F g){ F a=.5f,v=0; for(int i=0;i<o;i++){ v+=a*gn(x,y,s+i*17); F t=x*1.6f-y*1.2f; y=x*1.2f+y*1.6f; x=t; a*=g; } return v; }
static F ridge(F x,F y,int o,U s){ F a=.5f,v=0,p=1; for(int i=0;i<o;i++){ F n=1-fabsf(gn(x,y,s+i*31))*1.35f; n*=n; v+=a*n*p; p=n<0?0:n>1?1:n; F t=x*1.6f-y*1.2f; y=x*1.2f+y*1.6f; x=t; a*=.5f; } return v; }
static F ss(F a,F b,F x){ x=(x-a)/(b-a); x=x<0?0:x>1?1:x; return x*x*(3-2*x); }
static F mix(F a,F b,F t){ return a+(b-a)*t; }
void noise(F*o,int n,F cell,F sc,int oc,int seed){
#pragma omp parallel for
  for(int j=0;j<n;j++) for(int i=0;i<n;i++) o[j*n+i]=fb((i-n/2)*cell/sc+13.7f,(j-n/2)*cell/sc-4.1f,oc,seed,.5f); }
/* K جزر: cx cz rx rz rot peak cliff pow ridge seed */
void height(F*h,int n,F cell,const F*K,int k){
#pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<n;j++) for(int i=0;i<n;i++){ F x=(i-n/2)*cell,z=(j-n/2)*cell,H=-60;
    for(int q=0;q<k;q++){ const F*I=K+q*10; F dx=x-I[0],dz=z-I[1],R=I[2]<I[3]?I[2]:I[3]; U s=(U)I[9]; if(fabsf(dx)>I[2]*1.9f+300||fabsf(dz)>I[3]*1.9f+300) continue;
      F wx=fb(x/(R*.85f),z/(R*.85f),5,s,.52f)*R*.62f,wz=fb(x/(R*.85f)+7.3f,z/(R*.85f)-3.1f,5,s+99,.52f)*R*.62f; dx+=wx; dz+=wz; F c=cosf(I[4]),sn=sinf(I[4]),a=(dx*c+dz*sn)/I[2],b=(-dx*sn+dz*c)/I[3],r=sqrtf(a*a+b*b),f=1-r,m=f*R; F hh;
      if(m>0){ F g=f>1?1:f,rd=ridge(x/(R*.62f)+I[9],z/(R*.62f),7,s+7),fm=fb(x/(R*.3f),z/(R*.3f),6,s+40,.5f); F cl=I[6]*ss(-.15f,.35f,gn(x/(R*.55f)+3,z/(R*.55f),s+5)+.12f)*ss(0,I[6]*.7f+8,m)*(.75f+.5f*fm);
        hh=mix(m*.055f,m*.16f,ss(20,160,m))*.55f+cl+I[5]*powf(g,I[7])*mix(1.f,rd*1.55f,I[8]*ss(.02f,.3f,g))+fm*(4+I[5]*.07f)*ss(10,160,m); }
      else hh=-.06f*-m-ss(0,260,-m)*16-ss(200,900,-m)*40+fb(x/90,z/90,4,s+77,.5f)*3*ss(4,60,-m);
      F w=hh-H,e=6; if(w>e) H=hh; else if(w>-e){ F t=(w+e)/(2*e); H=mix(H,hh,t)+e*t*(1-t)*.5f; } }
    h[j*n+i]=H; } }
/* نحت الماء: قطرات تنزل وتاخذ وتترك */
void erode(F*h,F*fl,int n,int drops,F cell,int seed){ U r=seed|1;
  #define RN (r^=r<<13,r^=r>>17,r^=r<<5,(r>>8)*5.9604645e-8f)
  for(int d=0;d<drops;d++){ F x=RN*(n-4)+1,y=RN*(n-4)+1; if(h[(int)y*n+(int)x]<2) continue; F dx=0,dy=0,v=1,w=1,s=0;
    for(int l=0;l<90;l++){ int i=(int)x,j=(int)y; if(i<1||j<1||i>n-3||j>n-3) break; F u=x-i,t=y-j; F*p=h+j*n+i; F a=p[0],b=p[1],c=p[n],e=p[n+1]; F gx=(b-a)*(1-t)+(e-c)*t,gy=(c-a)*(1-u)+(e-b)*u,H=a*(1-u)*(1-t)+b*u*(1-t)+c*(1-u)*t+e*u*t;
      dx=dx*.12f-gx*.88f; dy=dy*.12f-gy*.88f; F L=sqrtf(dx*dx+dy*dy); if(L<1e-6f) break; dx/=L; dy/=L; F nx=x+dx,ny=y+dy; int i2=(int)nx,j2=(int)ny; if(i2<1||j2<1||i2>n-3||j2>n-3) break; F u2=nx-i2,t2=ny-j2; F*q=h+j2*n+i2; F H2=q[0]*(1-u2)*(1-t2)+q[1]*u2*(1-t2)+q[n]*(1-u2)*t2+q[n+1]*u2*t2,dh=H2-H;
      F cap=fmaxf(-dh/cell,.012f)*v*w*3.2f; fl[j*n+i]+=w;
      if(H<.4f){ p[0]+=s*.1f; break; }
      if(s>cap||dh>0){ F k=dh>0?fminf(dh,s):(s-cap)*.28f; s-=k; p[0]+=k*(1-u)*(1-t); p[1]+=k*u*(1-t); p[n]+=k*(1-u)*t; p[n+1]+=k*u*t; }
      else { F k=fminf((cap-s)*.24f,-dh); s+=k; for(int q1=-1;q1<=2;q1++) for(int q2=-1;q2<=2;q2++){ F ex=q2-u,ey=q1-t,g=fmaxf(0,1.7f-sqrtf(ex*ex+ey*ey)); h[(j+q1)*n+i+q2]-=k*g*.157f; } }
      v=sqrtf(fmaxf(.01f,v*v-dh*.35f)); if(v>4) v=4; w*=.985f; x=nx; y=ny; } } }
/* انهيار المنحدرات الحادة */
void thermal(F*h,int n,F cell,F tl,int it){ F*o=malloc(sizeof(F)*n*n); for(int k=0;k<it;k++){ memcpy(o,h,sizeof(F)*n*n);
#pragma omp parallel for
  for(int j=1;j<n-1;j++) for(int i=1;i<n-1;i++){ F c=o[j*n+i],s=0; static const int D[4][2]={{1,0},{-1,0},{0,1},{0,-1}}; for(int d=0;d<4;d++){ F e=o[(j+D[d][1])*n+i+D[d][0]]-c; F t=tl*cell; if(e>t) s+=(e-t)*.2f; else if(e<-t) s+=(e+t)*.2f; } h[j*n+i]=c+s; } } free(o); }
static F hat(const F*h,int n,F x,F y){ if(x<0||y<0||x>=n-1||y>=n-1) return -60; int i=(int)x,j=(int)y; F u=x-i,t=y-j; const F*p=h+j*n+i; return (p[0]*(1-u)+p[1]*u)*(1-t)+(p[n]*(1-u)+p[n+1]*u)*t; }
/* الأفق: لكل اتجاه من A، أعلى ميل (tan). out: uint8 مرمّز atan */
void horizon(const F*h,unsigned char*o,int n,F cell,int A,F maxd){
#pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<n;j++) for(int i=0;i<n;i++) for(int a=0;a<A;a++){ F t=6.2831853f*a/A,dx=cosf(t),dz=sinf(t),H=h[j*n+i]<0?0:h[j*n+i],m=0; for(F d=1.2f;d*cell<maxd;d*=1.16f){ F q=(hat(h,n,i+dx*d,j+dz*d)-H-.4f)/(d*cell); if(q>m) m=q; } o[(j*n+i)*A+a]=(unsigned char)(atanf(m)*162.3f); } }
/* ظل الشمس ناعم: قرصها عرضه spread */
void shadow(const F*h,F*o,int n,F cell,F sx,F sy,F sz,F spread,F maxd){ F L=sqrtf(sx*sx+sz*sz),dx=sx/L,dz=sz/L,tn=sy/L;
#pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<n;j++) for(int i=0;i<n;i++){ F H=h[j*n+i]<0?0:h[j*n+i],v=1; for(F d=.8f;d*cell<maxd;d+=.6f+d*.03f){ F y=H+.3f+tn*d*cell,g=y-hat(h,n,i+dx*d,j+dz*d),k=.5f+g/(spread*d*cell+1.2f); if(k<v) v=k; if(v<=0){ v=0; break; } } o[j*n+i]=v*v*(3-2*v); } }
/* ضوء السماء: RAD[A][E][3] إشعاع متوسط لكل قطاع، E شرائح ارتفاع متساوية بالزاوية */
void sky(const F*nr,const unsigned char*hz,const F*rad,int A,int E,F*o,F*vis,int n){
#pragma omp parallel for
  for(int p=0;p<n*n;p++){ F nx=nr[p*3],ny=nr[p*3+1],nz=nr[p*3+2],r=0,g=0,b=0,V=0; for(int a=0;a<A;a++){ F t=6.2831853f*a/A,cx=cosf(t),cz=sinf(t),h0=hz[p*A+a]/162.3f; for(int e=0;e<E;e++){ F e0=1.5707963f*e/E,e1=1.5707963f*(e+1)/E,w=(e1-h0)/(e1-e0); if(w<=0) continue; if(w>1) w=1; F m=(e0+e1)*.5f,c=cosf(m),s=sinf(m),d=nx*cx*c+ny*s+nz*cz*c; F dw=(sinf(e1)-sinf(e0))*6.2831853f/A*w; V+=s*dw; if(d<=0) continue; d*=dw; const F*R=rad+(a*E+e)*3; r+=R[0]*d; g+=R[1]*d; b+=R[2]*d; } } o[p*3]=r; o[p*3+1]=g; o[p*3+2]=b; vis[p]=V*.3183099f; } }
/* ترقيم الجزر المنفصلة */
int label(const F*h,int*o,int n,F lv){ int*st=malloc(sizeof(int)*n*n),k=0; memset(o,0,sizeof(int)*n*n); for(int p=0;p<n*n;p++){ if(o[p]||h[p]<=lv) continue; k++; int t=0; st[t++]=p; o[p]=k; while(t){ int q=st[--t],i=q%n,j=q/n; static const int D[4][2]={{1,0},{-1,0},{0,1},{0,-1}}; for(int d=0;d<4;d++){ int a=i+D[d][0],b=j+D[d][1]; if(a<0||b<0||a>=n||b>=n) continue; int r=b*n+a; if(!o[r]&&h[r]>lv){ o[r]=k; st[t++]=r; } } } } free(st); return k; }
