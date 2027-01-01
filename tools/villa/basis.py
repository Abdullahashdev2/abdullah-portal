# الضوء مفكوك لأجزاء عشان يتغيّر لحظة بلحظة: gl وهج الأفق جهة الشمس، sk باقي القبة، u1 u4 u14 u40 شمس بأربع ارتفاعات، lp اللمبات والنار
# basis.py bake <جزء> <mul> <spp> [مناطق] | vert <جزء> <spp> | probe <جزء>
import sys,os,math; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
import bpy,light,numpy as np
SUN={'u1':1.2,'u4':4.5,'u14':14.,'u40':42.}; SITE=os.environ.get('SITE',''); AZ=56. if SITE=='drive' else 108.
def glow(x,y,z):   # وزن وهج الأفق: حوالي ٧٥ درجة يمين ويسار الشمس، وأقل من ٢٢ درجة فوق
    az=np.degrees(np.arctan2(y,x))-AZ; az=np.abs((az+180)%360-180); el=np.degrees(np.arcsin(np.clip(z,-1,1))); s=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1)); return (1-s(50,100,az))*(1-s(12,32,el))
old=light.setup
def setup(st,lamps=None):
    S=bpy.context.scene; old('night',None if st=='lp' else 0.); w=bpy.data.worlds.new('w2'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; bg.inputs[0].default_value=(0,0,0,1); bg.inputs[1].default_value=1
    if st in ('gl','sk'):
        W,Hh=512,256; j,i=np.mgrid[0:Hh,0:W]; ph=-((i+.5)/W-.5)*2*math.pi; e=((j+.5)/Hh-.5)*math.pi; x,y,z=np.cos(ph)*np.cos(e),np.sin(ph)*np.cos(e),np.sin(e); g=glow(x,y,z); v=(g if st=='gl' else 1-g)*(z>-.02)
        a=np.ones((Hh,W,4),np.float32); a[...,:3]=v[...,None]; im=bpy.data.images.new('basis',W,Hh,float_buffer=True); im.colorspace_settings.name='Non-Color'; im.pixels.foreach_set(a.ravel()); im.pack(); n=nt.nodes.new('ShaderNodeTexEnvironment'); n.image=im; nt.links.new(n.outputs[0],bg.inputs[0]); w.cycles.sampling_method='MANUAL'; w.cycles.sample_map_resolution=512
    if st in SUN:
        L=bpy.data.lights.new('sun','SUN'); L.energy=math.pi; L.angle=math.radians(.53); o=bpy.data.objects.new('sun',L); S.collection.objects.link(o); a,e=math.radians(AZ),math.radians(SUN[st]); from mathutils import Vector; d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return 0
light.setup=setup; sys.argv[0]=H+'/bake.py'; exec(compile(open(H+'/bake.py').read(),H+'/bake.py','exec'),{'__name__':'__main__','__file__':H+'/bake.py'})
