# معاينة بعين واقف: view.py <state> <out.jpg> <samples> cam...
import bpy,sys,os,math,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ph,numpy as np
from mathutils import Vector
import light
st,out,spp=sys.argv[1],sys.argv[2],int(sys.argv[3]); CAMS=sys.argv[4:]
bpy.ops.wm.open_mainfile(filepath=ph.R+'/'+os.environ.get('BL','baked')+'.blend'); S=bpy.context.scene; light.setup(st)
T=lambda x,y,z:(x,-z,y)
C={'b4':((6.6,1.7,-2.6),(2.2,.8,3.6)),'b5':((-4.0,1.62,-.6),(-6.9,.7,3.6)),'h0':((0,1.62,2.2),(0,1.5,-6)),'h1':((0,1.62,0),(-5,1.3,-3.6)),'h2':((0,1.62,0),(3,1.0,6)),'h3':((-16,7,-17),(0,.5,0)),'h4':((1.2,1.6,-3.6),(3.4,1.4,-5.4)),'great':((-1,1.62,6.6),(0,1.5,-6)),'sofa':((-.4,1.6,-4.4),(-5.2,.9,2.2)),'tv':((-1.5,1.15,.7),(-9,1.6,.7)),'fire':((-.3,1.6,-1.6),(9,1.5,1.0)),'kit':((.5,1.62,1.5),(6,1.3,8)),'lib':((3,1.6,-1),(-9,1.6,-1.5)),'terr':((1.5,1.65,-7.2),(-8,.6,-20)),'terr2':((13,1.65,-15),(-2,1.8,-5)),'bed':((15.6,1.6,-5.2),(12,1.0,1.2)),'bedsea':((13,1.25,1.0),(13,1.15,-8)),'out':((-26,7,-30),(2,1,-4)),'din':((-1.5,1.6,3),(-7,1.1,7.5)),'door':((4,1.6,-3.5),(-3,1.3,8)),'bedw':((10.2,1.6,-5.3),(14.5,.9,1.0)),'tvn':((-1.2,1.3,4.4),(-9,1.5,-1.2)),'up':((0,1.6,3),(2,3.6,-4))}
C.update({'b0':((-.8,1.62,5.2),(.6,1.2,-4)),'b1':((3.2,1.62,-3.6),(-7,1.3,3.6)),'b2':((-2,1.62,-1.5),(9,1.6,2.)),'b3':((-24,11,-22),(2,0,2))})
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co; cam.lens_unit='FOV'; cam.angle=math.radians(78); cam.clip_end=3000
S.render.engine='CYCLES'; c=S.cycles; c.samples=spp; c.use_denoising=True; c.max_bounces=7; c.diffuse_bounces=5; c.glossy_bounces=3; c.transparent_max_bounces=12; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.sample_clamp_indirect=6; S.render.threads_mode='FIXED'; S.render.threads=int(os.environ.get('TH','4')); S.render.resolution_x=int(os.environ.get('W','720')); S.render.resolution_y=int(S.render.resolution_x*.56); S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.image_settings.file_format='PNG'; S.render.use_persistent_data=True
from PIL import Image
L=[]
for n in CAMS:
    a,b=C[n]; a,b=Vector(T(*a)),Vector(T(*b)); co.location=a; co.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler(); S.view_settings.exposure=light.EXP[st]
    S.render.filepath=f'{ph.R}/th/v_{st}_{n}.png'; t=time.time(); bpy.ops.render.render(write_still=True); print('VIEW',n,round(time.time()-t,1)); L.append(Image.open(S.render.filepath).convert('RGB'))
w,h=L[0].size; cols=2 if len(L)>1 else 1; im=Image.new('RGB',(w*cols,h*((len(L)+cols-1)//cols)))
for i,x in enumerate(L): im.paste(x,((i%cols)*w,(i//cols)*h))
im.save(out,quality=88)
