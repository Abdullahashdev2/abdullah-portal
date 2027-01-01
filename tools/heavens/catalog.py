# النجوم وخطوط الأبراج من d3-celestial (رخصة BSD-3، بيانات هيباركوس) ← ملف صغير للعبة
# python3 -I catalog.py <مجلد data> <ملف الإخراج>
import json,sys,struct,numpy as np
D=sys.argv[1]+'/'; st=json.load(open(D+'stars.8.json'))['features']; s6={f['id'] for f in json.load(open(D+'stars.6.json'))['features']}
def vec(ra,de): r,d=np.radians(ra),np.radians(de); return np.array([np.cos(d)*np.cos(r),np.cos(d)*np.sin(r),np.sin(d)])
L=sorted(((f['properties']['mag'],float(f['properties']['bv'] or .6),f['id'],*f['geometry']['coordinates']) for f in st if f['properties']['mag']<=6.7),key=lambda x:x[0]); n=len(L)
a=np.zeros((n,8),np.uint8); v=np.stack([vec(x[3],x[4]) for x in L]); a[:,:6]=np.round(v*32767).astype('<i2').view(np.uint8).reshape(n,6); a[:,6]=np.clip(np.round((np.array([x[0] for x in L])+2)*28),0,255); a[:,7]=np.clip(np.round((np.array([x[1] for x in L])+.5)*90),0,255)
ln=json.load(open(D+'constellations.lines.json'))['features']; nm={f['id']:f for f in json.load(open(D+'constellations.json'))['features']}
FIX={'Vel':'الشراع','Hya':'الشجاع','Cas':'ذات الكرسي','Ori':'الجبار','Cep':'الملتهب','Sct':'الترس','Lac':'العظاءة','Crt':'الباطية'}; C={}; seg=[]
for f in ln:
    i=f['id']; p0=len(seg)
    for l in f['geometry']['coordinates']:
        for k in range(len(l)-1): seg+= [vec(*l[k]),vec(*l[k+1])]
    c=C.setdefault(i,{'id':i,'s':[]}); c['s'].append([p0,len(seg)-p0])
for i,c in C.items():
    V=np.concatenate([np.stack(seg[a:a+b]) for a,b in c['s']]); m=V.mean(0); m/=np.linalg.norm(m); c['c']=[round(float(x),4) for x in m]; c['nm']=FIX.get(i,nm[i]['properties']['ar'].replace('\u2005',' ').replace('\u200e','').strip()); c['en']=nm[i]['properties']['name']; c['r']=int(nm[i]['properties']['rank'])
q=np.round(np.stack(seg)*32767).astype('<i2'); hip=np.array([x[2] for x in L],'<u4')
J=json.dumps({'n':n,'seg':len(seg),'con':list(C.values())},ensure_ascii=False,separators=(',',':')).encode(); J+=b' '*((-len(J)-8)%8); pad=lambda b:b+b'\0'*((-len(b))%8)
out=b'HVS1'+struct.pack('<I',len(J))+J+pad(a.tobytes())+pad(hip.tobytes())+pad(q.tobytes()); open(sys.argv[2],'wb').write(out); print('stars',n,'lines',len(seg)//2,'KB',len(out)//1024)
