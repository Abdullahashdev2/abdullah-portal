# خامات السيارة والطريق: جلد بيج وأسفلت (صور CC0)، وعدادات من رسمنا
import os,sys,json,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,numpy as np
from PIL import Image,ImageDraw,ImageFont
O=ph.R+'/out/tex/'
def L(p,n,m='RGB'): return np.asarray(Image.open(p).convert(m).resize((n,n),Image.LANCZOS),np.float32)/255
def lin(x): return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def srgb(x): x=np.clip(x,0,1); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def save(a,f): Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(O+f)
M={'tan':('brown_leather',.55,(.60,.405,.255),.35,.75,.42,.62,.8,512),'asphalt':('asphalt_04',3.6,(.315,.31,.305),.3,.95,.62,.92,1.,1024)}
META=json.load(open(ph.R+'/out/size.json'))
for k,(src,size,tgt,keep,con,r0,r1,ns,res) in M.items():
    t=ph.tex(src,'1k'); a=lin(L(t['Diffuse'],res)); y=a@np.array([.2126,.7152,.0722],np.float32); mean=y.mean()
    hue=a/np.maximum(y[...,None],1e-4); hue=hue/(a.mean((0,1))/mean); hue=1+(hue-1)*keep; T=lin(np.array(tgt,np.float32)); rel=(y/mean)**con; rel/=rel.mean(); save(srgb(hue*rel[...,None]*T),f'{k}_d.png')
    n=L(t['nor_gl'],res)*2-1; n[...,:2]*=ns; n/=np.linalg.norm(n,axis=-1,keepdims=True); r=L(t['Rough'],res,'L'); lo,hi=np.percentile(r,2),np.percentile(r,98); r=r0+(r1-r0)*np.clip((r-lo)/max(hi-lo,1e-3),0,1); save(np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,r]),f'{k}_n.png'); META[k]=size
json.dump(META,open(ph.R+'/out/size.json','w'))
# العدادات: لوحة ١٠٢٤×٥١٢ مقسومة ٨ مربعات 256: سرعة، دورات، وقود، حرارة، ساعة، راديو(مربعين)، شعار
S=4; W,H=1024*S,512*S; im=Image.new('RGB',(W,H),(6,6,8)); d=ImageDraw.Draw(im); F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(s*S))
CR=(238,226,200); AM=(255,176,84); RD=(226,56,40)
def dial(cx,cy,r,a0,a1,n,lab,sub,red=None,val=.3,mn=5,txt=None):
    cx,cy,r=cx*S,cy*S,r*S; d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(14,14,17),outline=(120,118,112),width=int(2.4*S)); P=lambda a,q:(cx+math.cos(a)*q*r,cy+math.sin(a)*q*r); A=lambda t:math.radians(a0+(a1-a0)*t)
    for i in range(n*mn+1): t=i/(n*mn); big=i%mn==0; c=RD if red is not None and t>=red else CR; d.line([P(A(t),.90),P(A(t),.76 if big else .83)],fill=c,width=int((2.6 if big else 1.2)*S))
    for i in range(n+1):
        s=lab(i); 
        if s: d.text(P(A(i/n),.60),s,font=F(r/S*.135),fill=CR,anchor='mm')
    if txt: d.text((cx,cy+r*.36),txt,font=F(r/S*.15),fill=AM,anchor='mm')
    d.text((cx,cy+r*.62),sub,font=F(r/S*.10),fill=(170,160,140),anchor='mm')
    a=A(val); d.line([P(a+math.pi,.14),P(a,.80)],fill=RD,width=int(3.4*S)); q=r*.085; d.ellipse((cx-q,cy-q,cx+q,cy+q),fill=(40,40,42),outline=(150,148,140),width=S)
dial(128,128,122,135,405,10,lambda i:str(i*20) if i%2==0 else '','km/h',val=60/200,txt='MADAR')
dial(384,128,122,135,405,8,lambda i:str(i),'x1000',red=.8,val=.27)
dial(640,128,122,180,360,4,lambda i:('E','','','','F')[i],'FUEL',val=.78)
dial(896,128,122,180,360,4,lambda i:('C','','','','H')[i],'TEMP',val=.5)
dial(128,384,122,-90,270,12,lambda i:str(i) if i%3==0 and i else '','MADAR',val=.0,mn=5)
d.rounded_rectangle((268*S,300*S,756*S,468*S),14*S,fill=(10,10,13),outline=(120,118,112),width=3*S); d.text((512*S,360*S),'98.7',font=F(62),fill=AM,anchor='mm'); d.text((512*S,428*S),'FM  ·  MADAR RADIO',font=F(20),fill=(190,140,80),anchor='mm')
d.ellipse((780*S,268*S,1012*S,500*S),fill=(150,20,24),outline=(210,205,195),width=6*S); d.ellipse((846*S,334*S,946*S,434*S),outline=(240,236,226),width=7*S); d.arc((800*S,344*S,992*S,424*S),200,520,fill=(240,236,226),width=6*S); d.ellipse((972*S,352*S,994*S,374*S),fill=(240,236,226))
im.resize((1024,512),Image.LANCZOS).save(O+'dial_d.png')
