# ينطق النصوص بأصوات ملكية عامة ويحفظ توقيت كل حرف (شوف README)
import json, os, sys, wave, numpy as np
from multiprocessing import Process
from piper_tts import PiperVoice, SynthesisConfig
B=os.path.join(os.environ.get('LIPS_DIR','lips-work'),'')
EN="""The birch canoe slid on the smooth planks. Glue the sheet to the dark blue background. These days a chicken leg is a rare dish. Rice is often served in round bowls. The juice of lemons makes fine punch.
My mother and father bought a small farm by the river. We saw the moon move slowly above the warm sea. Open the window and let some air come in. A big brown bear found honey in the old tree.
She sells shiny shoes and soft shirts at the shop. Please pass me the map before we lose the way. Who knew the blue pool was so cool at noon? Five very fine foxes live over there. Mama made a mug of mint tea for me.
Look at the stars and name them one by one. He hopes to go home before the storm moves over the road. Bob and Emma will be back by summer. The zebra's nose is as soft as silk. We need to keep the green leaves clean.
Father parked the car in the far yard. You should choose two new books too. Boats float over the open ocean. The children jump and shout with joy. I am happy to be here beside you.
Put the pepper on the potato soup. Seven silver spoons shine in the sun. A calm father can walk in the park at dark. Each evening we eat sweet peaches and cheese. Do you hear the birds? They sing so beautifully this morning.""".replace('\n',' ')
AR="""هلا والله، كيف حالك اليوم؟ البحر هادي والجو جميل. تعال نجلس على الشاطئ ونشوف الغروب. الشمس تغيب ببطء والسماء لونها برتقالي. أنا أحب صوت الموج في الليل. شوف القمر كيف ينور الماء.
ماما طبخت رز ولحم وسلطة. بابا راح السوق وجاب فواكه. السيارة الحمراء تمشي على طريق البحر. نامت القطة فوق السرير الأبيض. كل يوم نتعلم شي جديد عن النجوم. صباح الخير يا حبيبي.
وش رايك نروح نتمشى شوي؟ الحديقة مليانة ورد وأشجار. اشرب قهوة وافتح الشباك. عندي فكرة حلوة نسويها سوا. مشينا مع بعض حتى وصلنا البيت. الله يسعدك ويحفظك دايم.""".replace('\n',' ')
SUB={'ħ':'h','ʕ':'','q':'k','ɣ':'ɡ','χ':'h','x':'h','ˤ':'','r':'ɹ','ʔ':'','ð':'ð','̪':'','.':'.','ḥ':'h'}
def job(m):
    V=PiperVoice.load(B+f'tts/vits-piper-en_US-{m}-medium/en_US-{m}-medium.onnx',include_alignments=True); AV=PiperVoice.load(B+'tts/vits-piper-ar_JO-kareem-medium/ar_JO-kareem-medium.onnx') if True else None
    sents=V.phonemize(EN)+[[c for p in s for c in SUB.get(p,p)] for s in AV.phonemize(AR)]
    A=[];al=[];n=0
    for i,ph in enumerate(sents):
        ph=[p for p in ph if p in V.config.phoneme_id_map]; r=V.phoneme_ids_to_audio(V.phonemes_to_ids(ph),SynthesisConfig(length_scale=[0.9,1.0,1.15][i%3]),include_alignments=True)
        a,ps=r if isinstance(r,tuple) else (r,None); ps=[int(x) for x in ps]; a=np.asarray(a,dtype=np.float32).reshape(-1)
        ids=V.phonemes_to_ids(ph); inv={v[0]:k for k,v in V.config.phoneme_id_map.items()}; q=n
        for d,k in zip(ids,ps): al.append([inv.get(d,'_'),q,q+k]); q+=k
        g=np.zeros(int(22050*.35),dtype=np.float32); A+=[a,g]; n+=len(a)+len(g)
    a=np.concatenate(A); a=a/np.abs(a).max()*.9
    with wave.open(B+f'corp/{m}.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050); w.writeframes((a*32767).astype('<i2').tobytes())
    json.dump(al,open(B+f'corp/{m}.json','w'),ensure_ascii=False); print(m,len(sents),round(n/22050,1),al[:12])
os.makedirs(B+'corp',exist_ok=True)
for m in sys.argv[1:]: job(m)
