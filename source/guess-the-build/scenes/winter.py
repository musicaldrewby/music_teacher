# Miniature environments. Run with Blender in background mode.
import bpy as b, math, sys, random, os
from mathutils import Vector
from math import sin, cos, pi
args=sys.argv[sys.argv.index('--')+1:]
name=args[0]
seed=int(args[1])
random.seed(seed)
rand=random.uniform
pick=random.choice
s=b.context.scene
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=6
s.cycles.max_bounces=3
s.cycles.diffuse_bounces=1
s.cycles.glossy_bounces=1
s.cycles.use_denoising=False
s.cycles.sample_clamp_indirect=3
s.render.resolution_percentage=100
s.render.resolution_x=1600
s.render.resolution_y=1000
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=91
s.render.filepath=os.path.join(os.getcwd(),'dist/sets/'+name+'.webp')
s.view_settings.view_transform='Khronos PBR Neutral'
s.view_settings.exposure=-0.32
s.world=b.data.worlds.new("Winter")
s.world.use_nodes=True
palettes={
 'village': ('091644','154b97','479bda','c0eaff','87a2fe','8cc4ff'),
 'aurora': ('071d38','065587','17c0b7','ffe0af','86cbe0','adc6ff'),
 'orchard': ('2d215c','845083','ff957d','ffd3a6','b394ed','ffe0d4'),
 'moon': ('0a1039','28268b','6972f9','ecdfff','7184eb','b196ff'),
 'pine': ('031942','044c85','52a4cb','bbfff7','67a0f7','a7ceff'),
 'gumdrop': ('302060','a24994','ff9fa0','ffedb4','cca3ff','ffcfcb'),
 'blue': ('050f35','103271','3a80dd','75d9ff','5b84e1','7ba2ef'),
 'lantern': ('250e30','722653','fe7763','ffbe7f','bd6085','ffc291'),
 'square': ('150d43','372681','a964d4','ffc4a6','897ce8','bda0ff'),
 'town': ('031a3b','104171','0494ac','93f5ef','69b4f4','88d3e7'),
 'eve': ('090d31','132e6b','2677b8','e7828e','738be4','ffb9a1'),
}
pal=palettes[name]
def rgb(h):
 if not isinstance(h,str):return tuple(h)
 return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(*rgb(pal[4]),1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.98
mats={}
def mat(h,power=0):
 if type(h)!=str:return h
 k=(h,power)
 if k in mats:return mats[k]
 m=b.data.materials.new(h)
 m.use_nodes=True
 n=m.node_tree.nodes.get('Principled BSDF')
 n.inputs['Base Color'].default_value=(*rgb(h),1)
 n.inputs['Roughness'].default_value=.65
 if power:
  n.inputs['Emission Color'].default_value=(*rgb(h),1)
  n.inputs['Emission Strength'].default_value=power
 mats[k]=m
 return m
def add(mesh,pos,scale,col,rotation=(0,0,0),parent=None):
 o=b.data.objects.new("Miniature",mesh)
 b.context.collection.objects.link(o)
 if parent:o.parent=parent
 o.location=pos
 o.scale=scale
 o.rotation_euler=rotation
 if col:
  if not mesh.materials:mesh.materials.append(mat(col))
  o.material_slots[0].link='OBJECT'
  o.material_slots[0].material=mat(col)
 return o
def dummy(x,y,z,yaw):
 return add(None,(x,y,z),(1,1,1),None,(0,0,yaw))
b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12)
orb=b.context.object.data
for f in orb.polygons:f.use_smooth=True
b.data.objects.remove(b.context.object,do_unlink=True)
b.ops.mesh.primitive_cube_add()
cube=b.context.object.data
b.data.objects.remove(b.context.object,do_unlink=True)
def box(x,y,z,w,d,h,m,bevel=0,parent=None,r=0):
 o=add(cube,(x,y,z),(w/2,d/2,h/2),m,(0,r,0),parent)
 if bevel:
  mod=o.modifiers.new('Soft','BEVEL')
  mod.width=bevel
  mod.segments=3
 return o
def ball(x,y,z,r,m,parent=None):
 if type(r)!=tuple:r=(r,)*3
 return add(orb,(x,y,z),r,m,parent=parent)
def light(x,y,z,col,energy,radius=1,kind='POINT',target=(0,0,0),parent=None):
 l=b.data.lights.new('Lamp',kind)
 l.energy=energy
 l.color=rgb(col)
 if kind=='POINT':l.shadow_soft_size=radius
 else:l.shape='DISK';l.size=radius
 o=add(l,(x,y,z),(1,1,1),None,parent=parent)
 if kind=='AREA':o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 return o
cam=add(b.data.cameras.new('Camera'),(0,-20,4.1),(1,1,1),None,(math.radians(86.5),0,0))
cam.data.lens=35
cam.data.clip_end=200
s.camera=cam
# Painted evening sky with a soft band of light over the ridge
sky=mat('fffffe',1)
nt=sky.node_tree
g=nt.nodes.new('ShaderNodeTexCoord')
v=nt.nodes.new('ShaderNodeSeparateXYZ')
r=nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(g.outputs['Generated'],v.inputs[0])
nt.links.new(v.outputs['Z'],r.inputs[0])
cr=r.color_ramp
cr.elements.remove(cr.elements[1])
for i,(pos,h) in enumerate([(0,pal[3]),(.19,pal[2]),(.38,pal[1]),(.67,pal[0]),(1,pal[0])]):
 e=cr.elements.new(pos) if i else cr.elements[0];e.color=(*rgb(h),1)
skyshader=nt.nodes.new('ShaderNodeEmission')
nt.links.new(r.outputs[0],skyshader.inputs[0])
nt.links.new(skyshader.outputs[0],nt.nodes.get('Material Output').inputs[0])
back=box(0,65,16,170,1,40,sky)
back.visible_diffuse=False
back.visible_glossy=False
light(-9,4,19,pal[5],3200,12,'AREA',(0,0,0))
light(0,-12,9,'87bcff',1250,10,'AREA',(0,0,1))
snow='edf6ff'
greens=['084551','075054','103650','15445a']
lamps=[mat(h,14) for h in ('ffab35','ffac42','ffd36c','ffbd40','ff5d16')]
bed=box(0,0,-1.4,150,140,2.6,snow)
for i in range(40):
 x=rand(-33,33);y=rand(18,36)
 ball(x,y,-8,(rand(5,18),rand(4,11),rand(9,13.5)),pick(['8aacea','88a0ce','afcbfa']))
for i in range(65):
 x=rand(-23,23);y=rand(3,22)
 ball(x,y,-1.4,(rand(1.8,6),rand(3,6),rand(1.4,2.1)),snow)
for side in [-1,1]:
 for i in range(12):
  ball(side*rand(4.5,11),rand(-6,0),-.7,(rand(2,4.2),rand(2,5),rand(.7,1.45)),snow)
# Tiered conifer boughs and pillow-like snow caps
def bell(tip=False):
 verts=[];faces=[];N=40
 profile=([(0,.12),(.74,.068),(.91,.066),(.97,.103),(.98,.17),(.91,.27),(.71,.37),(.33,.76),(.13,.96),(0,1)] if not tip else
 [(0,.18),(.70,.066),(.95,.094),(1,.155),(.98,.225),(.85,.33),(.6,.5),(.36,.70),(.20,.96),(.11,1.05),(0,1.07)])
 for radius,z in profile:
  for j in range(N):
   a=j*2*pi/N;sub=radius*(1+.062*cos(8*a))
   verts.append((cos(a)*sub,sin(a)*sub,z-.038*radius*cos(8*a)))
 for k in range(len(profile)-1):
  for j in range(N):
   a=k*N+j;c=k*N+(j+1)%N;faces.append((a,c,c+N,a+N))
 me=b.data.meshes.new('Bough')
 me.from_pydata(verts,[],faces)
 for f in me.polygons:f.use_smooth=True
 return me
branch=bell()
cap=bell(True)
def pine(x,y,h,z=-.25,lit=False,near=False):
 green=pick(greens)
 box(x,y,z+.13*h,.06*h,.06*h,.26*h,'331932')
 w=rand(.21,.264)
 n=4 if near else 3
 for j in range(n):
  radius=h*w*(1-j*.59/(n-1))
  zz=z+h*(.044+.63*j/(n-1))
  ht=h*(.404-.078*j/(n-1))
  az=rand(0,2*pi)
  add(branch,(x,y,zz),(radius,radius,ht),green,(0,0,az))
  add(cap,(x,y,zz+ht*.145),(radius*.945,radius*.945,ht*.905),snow,(0,0,az))
  if lit:
   for k in range(7-j):
    u=(k+.55+rand(-.14,.14))/(7-j)
    a=pi*(1+u)
    ball(x+cos(a)*radius,y+sin(a)*radius,zz+ht*(.18+.14*(2*u-1)**2),rand(.009,.014)*h,pick(lamps))
 if lit:light(x,y-.1*h,z+.18*h,'ffae4e',12*h,.8)
for i in range(68):
 x=rand(-28,28);y=rand(15,31)
 pine(x,y,rand(1.6,5.3),rand(0,2.25)-max(0,1-abs(x)/7))
def house(x,y,w,yaw,z=0,festive=False):
 p=dummy(x,y,z,yaw);p.scale=(w,w,w)
 wood=pick(['842d26','954939','973328','a56037','493442','754038'])
 trim=pick(['532020','371e25','4a2f37'])
 roof=pick(['99312b','394264','552835','075265'])
 hot=mat(pick(['ffc25c','ffab36','ffcd66']),4)
 box(0,0,.31,1,.91,.75,wood,.03,p)
 box(0,0,.65,.68,.90,.68,wood,.04,p,.785)
 for i in [-1,1]:
  box(i*.297,0,.765,.87,1.15,.114,roof,.11,p,i*.78)
  box(i*.297,0,.827,.89,1.17,.133,snow,.56,p,i*.78)
  box(i*.468,-.465,.32,.05,.04,.62,trim,0,p)
  for u in [-1,0,1]:
   box(i*.504,u*.29,.356,.041,.19,.248,trim,0,p)
   for offset in [-1,1]:
    box(i*.532,u*.29+offset*.041,.36,.013,.065,.19,hot,0,p)
  box(i*.304,-.471,.357,.24,.045,.259,trim,0,p)
  box(i*.304,-.499,.358,.19,.016,.213,hot,0,p)
  box(i*.304,-.51,.358,.019,.012,.215,trim,0,p)
  box(i*.304,-.51,.372,.195,.012,.022,trim,0,p)
  box(i*.304,-.53,.238,.266,.086,.036,snow,.55,p)
 box(0,-.469,.192,.224,.04,.408,trim,.08,p)
 box(0,-.495,.294,.128,.028,.136,hot,0,p)
 box(0,-.48,.774,.18,.036,.164,hot,.3,p)
 box(0,-.51,.774,.018,.018,.168,trim,0,p)
 box(.34,.24,.894,.144,.16,.49,wood,.09,p)
 box(.34,.24,1.153,.18,.198,.086,snow,.56,p)
 if festive:
  for i in [-1,1]:
   for j in range(9):
    ball(i*(j+.5)*.066,-.59,1.01-.066*j,.016,pick(lamps),p)
 light(0,-.65,.32,'ff912b',6*w*w,.25,'POINT',parent=p)
 light(-.61,0,.30,'ffb23f',3*w*w,.21,'POINT',parent=p)
for x in [-20,-15,-9,-5,5,10.4,16,21]:
 if name not in ('aurora','pine') or abs(x)<9:house(x,rand(11,16),rand(2.2,4.5),rand(-.52,.52),.34)
woodland=name in ('aurora','pine','orchard')
for side in [-1,1]:
 if woodland:
  for i in range(8):pine(side*rand(5,15),rand(4,14),rand(3.6,8),-.1,i%3==0)
 else:
  d=rand(4.7,7.4);w=rand(3.55,5.2)
  if side==1 and seed%2==0 or side==-1 and seed%2:w*=.71;d+=2.6
  house(side*rand(7.6,8.9),d,w,-side*rand(.19,.56),-.04,True)
  pine(side*rand(5.1,5.9),d+.7,rand(2.1,3.7),-.07)
  pine(side*rand(11,13),d+2,rand(5.8,8.2))
  for k in range(8):
   x=side*rand(5.3,13)
   ball(x,2.8,-.43,(rand(.5,2.1),1.25,rand(.5,1.15)),snow)
 if name not in ('lantern','square'):
  pine(side*rand(8.5,9.6),rand(-2.3,-.2),rand(7.8,10.8),-.32,True,True)
  pine(side*rand(7.1,8.5),rand(-4.3,-2.5),rand(3.5,5.5),-.25,seed%3!=0,True)
 else:
  pine(side*rand(9,10),-.5,7.4,-.2,True,True)
  x=side*6.6;y=-1
  box(x,y,1.87,.13,.13,3.8,'152037')
  box(x,y,3.68,.66,.66,.92,mat('ffb545',6),.15)
  box(x,y,4.18,.89,.89,.18,'311833',.18)
  ball(x,y,4.33,(.51,.51,.19),snow)
  light(x,y,3.5,'ff9312',230,.41)
for i in range(22):
 x=pick([-1,1])*rand(4.2,10);y=rand(-.3,4.6)
 ball(x,y,-.18,(rand(.5,1.1),.9,rand(.18,.44)),snow)
# Defocus and bloom for the models in the distance
if name in ('moon','aurora','pine','blue','eve'):
 x,y,z=(-15.1 if name in ('moon','blue') else 15.3),38,10.8
 ball(x,y,z,2.1,mat('ffffee',3.8))
if name in ('lantern','square','blue','town'):
 # A warm timber room, a toy theater and two different candlelit windows
 gold='c48c43'
 dark='351b2e' if name not in ('blue','town') else '152d58'
 table='844535' if name not in ('blue','town') else '2c5491'
 box(0,0,-.15,42,30,.72,table,.04)
 for i in range(15):
  box(0,4-i*.8,.223,40,.03,.01,dark)
 box(0,2.02,.37,28,.7,.47,dark,.10)
 box(0,2.02,.65,28,.75,.17,gold,.22)
 for side in [-1,1]:
  x=side*6
  if name in ('blue','town'):
   for xx in [5.78,9.2,12.65]:
    box(side*xx,2.35,4,.23,.36,9,dark,.13)
   box(side*8.9,2.36,3.57,7,.36,.24,dark,.13)
   for i in range(4):
    x=side*(6+rand(.2,3.5));y=rand(-1.9,.25);z=rand(.8,2.5)
    box(x,y,.26+z/2,.43,.43,z,'fff1cf',.38)
    ball(x,y,.55+z,(.095,.095,.243),mat('ffbb4e',15))
    light(x,y,.57+z,'ff9e28',31,.26)
    box(x,y,.41,.67,.7,.32,gold,.18)
  if name=='square':
   for u in range(15):
    x=side*(6.3+u*.41)
    ball(x,1.02+sin(u*2),6,(1.23,.62,8),pick(['940434','b5113e','c9183b','790125']))
   for u in range(2):
    x=side*(5+u*2.42)
    ball(x,0,.41,.22,mat('ffbd48',14))
    light(x,0,.85,'ff9530',52,.38)
   light(side*6,-4,4,'ffac42',430,2,'AREA',(side*6,1,5))
  if name=='lantern':
   x=side*8.15
   box(x,1.42,4,6,.8,10,'783123')
   box(x,.91,1.52,4.26,.44,3.5,'29182a')
   box(x,.8,3.58,6.3,.8,.46,'bf6340',.13)
   box(x,.8,3.89,6.4,.95,.21,'542231',.26)
   for i in range(18):
    xx=x+rand(-1.85,1.85)
    ball(xx,rand(.36,.60),.67,(.3,.27,rand(.43,1.63)),mat(pick(['ff7812','ff3805','ffcb40']),rand(2,6)))
   for i in range(2):
    light(x,-.4,1.6+i*2.8,'ff8514',530,1.4)
   for i in range(14):
    xx=x-3+i*.45
    ball(xx,.14,3.91+rand(-.12,.15),(.51,.41,.33),pick(greens))
    ball(xx,-.24,3.97+rand(-.14,.14),.085,pick(lamps))
s.use_nodes=True
nt=s.node_tree
nt.nodes.clear()
layers=nt.nodes.new('CompositorNodeRLayers')
glare=nt.nodes.new('CompositorNodeGlare')
glare.glare_type='FOG_GLOW'
glare.quality='HIGH'
glare.threshold=1.28
glare.mix=0.08
glare.size=7
blur=nt.nodes.new('CompositorNodeBlur')
blur.filter_type='GAUSS'
blur.size_x=8;blur.size_y=8;blur.use_bokeh=True
out=nt.nodes.new('CompositorNodeComposite')
nt.links.new(layers.outputs['Image'],glare.inputs['Image'])
nt.links.new(glare.outputs[0],blur.inputs[0])
nt.links.new(blur.outputs[0],out.inputs[0])
b.ops.render.render(write_still=True)
