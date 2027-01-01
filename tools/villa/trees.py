# صور الشجر (من الجنب ومن فوق) بضوء سماء محايد: اللون × الظل الذاتي. الضوء الحقيقي ينضرب باللعبة
import bpy,sys,os,math,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np
SITE=sys.argv; sys.argv=['x']; import ph; import build as B; from mathutils import Vector
R=ph.R; O=R+'/isles/tr/'; os.makedirs(O,exist_ok=True)
def objs(): return set(bpy.data.objects)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def grab(f): a=objs(); f(); return [o for o in objs()-a if o.type=='MESH']
def gl(n):
    def f(): bpy.ops.import_scene.gltf(filepath=ph.model(n))
    return grab(f)
ps=lambda: [B.palm(0,0,0,8.,3,nf=30,kl=3)]
_s=sorted(gl('searsia_lucida'),key=lambda o:-max((o.matrix_world@v.co).z for v in o.data.vertices)); print([o.name for o in _s])
SET={'palm':grab(ps),'isl':gl('island_tree_02'),'sea':_s[:1],'shr':_s[1:2]}
S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=40; S.cycles.use_denoising=True; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.resolution_x=S.render.resolution_y=256; S.render.threads_mode='FIXED'; S.render.threads=2; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.cycles.max_bounces=6; S.cycles.transparent_max_bounces=24
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
L=bpy.data.lights.new('s','SUN'); L.energy=2.2; L.angle=.6; lo=bpy.data.objects.new('s',L); lo.rotation_euler=(.35,.25,0); S.collection.objects.link(lo)
cm=bpy.data.cameras.new('c'); cm.type='ORTHO'; c=bpy.data.objects.new('c',cm); S.collection.objects.link(c); S.camera=c; info={}
for k,os_ in SET.items():
    bpy.context.view_layer.update(); P=np.concatenate([np.array([o.matrix_world@v.co for v in o.data.vertices]) for o in os_]); lo_,hi=P.min(0),P.max(0); print(k,len(os_),'size',np.round(hi-lo_,2),flush=True)
    for q,v in SET.items():
        for o in v: o.hide_render=(q!=k)
    ce=(lo_+hi)/2; ht=hi[2]-max(lo_[2],0); wd=max(hi[0]-lo_[0],hi[1]-lo_[1]); sc=max(ht,wd)*1.03; info[k]=[float(ht),float(wd),float(sc)]
    cm.ortho_scale=sc; c.location=(ce[0],ce[1]-200,max(lo_[2],0)+sc/2); c.rotation_euler=(math.pi/2,0,0); cm.clip_end=500; S.render.filepath=O+k+'-s.png'; bpy.ops.render.render(write_still=True)
    c.location=(ce[0],ce[1],300); c.rotation_euler=(0,0,0); cm.clip_end=600; S.render.filepath=O+k+'-t.png'; bpy.ops.render.render(write_still=True)
import json; json.dump(info,open(O+'i.json','w')); print(info)
