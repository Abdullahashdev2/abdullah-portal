# ثلاث حالات إضاءة: نهار، غروب، ليل (السماء نفسها هي اللي تضوي)
import bpy,math,ph,numpy as np
ST={'day':('kloofendal_48d_partly_cloudy_puresky',122,1.0),'sunset':('qwantani_sunset_puresky',108,1.0),'night':('qwantani_moonrise_puresky',80,.05)}
EXP={'day':1.4,'sunset':.9,'night':1.6}
LAMP={'day':.35,'sunset':.5,'night':1.0}
import os
if os.environ.get('SITE')=='drive': ST={'day':(ST['day'][0],62,1.0),'sunset':(ST['sunset'][0],56,1.0),'night':(ST['night'][0],60,.05)}   # الشمس فوق البحر (يمين الطريق)
def setup(st,lamps=None):
    S=bpy.context.scene; n,az,k=ST[st]; p=ph.hdri(n,'2k'); a=ph.readhdr(p); y=a@np.array([.2126,.7152,.0722]); H,W=y.shape; j,i=np.unravel_index(np.argmax(y),y.shape); su=-((i+.5)/W-.5)*360; el=90-(j+.5)/H*180; print('SUN',st,round(su),round(el,1),'max',y.max().round(),'mean',y[:H//2].mean().round(3))
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(p); m=nt.nodes.new('ShaderNodeMapping'); c=nt.nodes.new('ShaderNodeTexCoord'); m.inputs['Rotation'].default_value=(0,0,math.radians(su-az)); nt.links.new(c.outputs['Generated'],m.inputs[0]); nt.links.new(m.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=k
    w.cycles.sampling_method='MANUAL'; w.cycles.sample_map_resolution=2048
    L=LAMP[st] if lamps is None else lamps
    def em(n,col,s):
        m=bpy.data.materials.get(n)
        if not m: return
        b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=s*max(L,.0)
    em('led',(1,.80,.58),12); em('glow',(1,.80,.58),9)
    em('fire',(1,.40,.11),{'day':0,'sunset':26,'night':34}[st]/max(L,.01))
    em('hlamp',(1,.94,.84),{'day':.5,'sunset':6,'night':10}[st]/max(L,.01)); em('tlamp',(1,.02,.02),{'day':.1,'sunset':2,'night':3}[st]/max(L,.01)); em('rlamp',(1,.74,.45),{'day':0,'sunset':220,'night':1500}[st]/max(L,.01))
    for n in ('glass','water','sheer'):
        m=bpy.data.materials.get(n)
        if not m: continue
        nt=m.node_tree; out=nt.nodes['Material Output']; t=nt.nodes.new('ShaderNodeBsdfTransparent'); b=nt.nodes['Principled BSDF']; mx=nt.nodes.new('ShaderNodeMixShader')
        if n=='glass': g=nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.0; mx.inputs[0].default_value=.07; nt.links.new(t.outputs[0],mx.inputs[1]); nt.links.new(g.outputs[0],mx.inputs[2])
        elif n=='sheer': tr=nt.nodes.new('ShaderNodeBsdfTranslucent'); mx.inputs[0].default_value=.72; nt.links.new(t.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2])
        else: t.inputs[0].default_value=(.62,.88,.92,1); g=nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.02; mx.inputs[0].default_value=.12; nt.links.new(t.outputs[0],mx.inputs[1]); nt.links.new(g.outputs[0],mx.inputs[2])
        nt.links.new(mx.outputs[0],out.inputs[0])
    m=bpy.data.materials.get('ssail')   # الشراع: قماش يمرّر نور الشمس من وراه
    if m:
        nt=m.node_tree; b=nt.nodes['Principled BSDF']; tr=nt.nodes.new('ShaderNodeBsdfTranslucent'); mx=nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.42; nt.links.new(b.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes['Material Output'].inputs[0])
        for l in b.inputs['Base Color'].links: nt.links.new(l.from_socket,tr.inputs[0]); break
    import os
    if os.environ.get('SITE')=='hub':
        import colorsys
        for i,c in enumerate(((0.,0.,0.),(1.,.66,.28),(.30,.66,1.),(.62,.46,1.),(1.,.58,.46))): em('door%d'%i,c,{'day':.9,'sunset':1.8,'night':2.6}[st]/max(L,.01)*(1 if L else 0))
        V=[(-4000,-4000,-2.2),(4000,-4000,-2.2),(4000,5000,-2.2),(-4000,5000,-2.2)]
    elif os.environ.get('SITE')=='drive': V=[(5.,-4000,-9.5),(4000,-4000,-9.5),(4000,5000,-9.5),(5.,5000,-9.5)]
    elif os.environ.get('SITE')=='ship': V=[(-4000,-4000,-2.5),(4000,-4000,-2.5),(4000,4000,-2.5),(-4000,4000,-2.5)]
    elif os.environ.get('SITE')=='beach': V=[(-4000,17.5,-.25),(4000,17.5,-.25),(4000,5000,-.25),(-4000,5000,-.25)]
    else: V=[(-4000,14,-10.5),(4000,14,-10.5),(4000,5000,-10.5),(-4000,5000,-10.5)]
    me=bpy.data.meshes.new('sea'); me.from_pydata(V,[],[(0,1,2,3)]); o=bpy.data.objects.new('SEA',me); S.collection.objects.link(o); m=bpy.data.materials.new('SEA'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.012,.045,.06,1); b.inputs['Roughness'].default_value=.22; me.materials.append(m)
    return su
