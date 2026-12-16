"""Return Plan Arctic scene builder. Run: blender -b --python build_arctic_scene.py"""
import bpy, math, random, os, sys
from mathutils import Vector
random.seed(27)
ROOT=os.path.dirname(os.path.abspath(__file__))
# Ubuntu's Blender package ships its exporter separately from the embedded Python path.
for candidate in ['/usr/lib/python3/dist-packages', '/usr/lib/python3.12/dist-packages']:
    if os.path.isdir(candidate) and candidate not in sys.path: sys.path.append(candidate)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def mat(n,c,r=.8,m=0):
 x=bpy.data.materials.new(n); x.diffuse_color=(*c,1); x.use_nodes=True
 p=x.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=r; p.inputs['Metallic'].default_value=m
 return x
snow=mat('Wind packed snow',(.72,.83,.9)); fresh=mat('Fresh snow',(.94,.98,1)); timber=mat('Weathered cedar',(.22,.12,.07)); log=mat('Sun bleached log',(.38,.25,.15)); metal=mat('Dark metal',(.055,.07,.08),.4,.65); glass=mat('Frosted glass',(.12,.28,.36),.2,.3); amber=mat('Warm interior light',(1,.3,.055),.3); roof=mat('Charcoal roof',(.07,.09,.1),.6,.25); rock=mat('Granite',(.18,.21,.24)); green=mat('Evergreen',(.025,.09,.07)); green2=mat('Pine shadow',(.012,.045,.04)); red=mat('Rescue truck red',(.38,.1,.06),.45,.2); rubber=mat('Tyre rubber',(.012,.016,.02)); canvas=mat('Tarp canvas',(.2,.24,.21))
def cube(n,p,s,m,b=.03):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p); o=bpy.context.object; o.name=n; o.dimensions=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
 if b: q=o.modifiers.new('Soft worn edges','BEVEL'); q.width=b; q.segments=2; o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
def cyl(n,p,r,d,m,v=16,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=p,rotation=rot); o=bpy.context.object; o.name=n; o.data.materials.append(m); q=o.modifiers.new('Edge bevel','BEVEL'); q.width=.02; q.segments=2; return o
def ico(n,p,s,m):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=p); o=bpy.context.object; o.name=n; o.scale=s; o.data.materials.append(m); return o
def beam(n,a,b,r,m):
 v=Vector(b)-Vector(a); o=cyl(n,(Vector(a)+Vector(b))/2,r,v.length,m,12); o.rotation_mode='QUATERNION'; o.rotation_quaternion=v.to_track_quat('Z','Y'); return o
# Snowfield, drifts and rocky horizon
cube('Frozen terrain',(0,0,-.5),(70,70,1),snow,.15)
for i in range(65):
 x=random.uniform(-28,28); y=random.uniform(-25,25)
 if abs(x)<7 and abs(y)<7: continue
 ico('Wind sculpted snow drift',(x,y,-.02),(random.uniform(1,3.5),random.uniform(.8,2.5),random.uniform(.12,.4)),fresh)
for i in range(34):
 x=random.choice([-1,1])*random.uniform(18,30); y=random.uniform(-24,24)
 ico('Snow buried boulder',(x,y,.1),(random.uniform(1,3),random.uniform(1,2.5),random.uniform(.7,2)),rock)
# Log cabin, raised stone base and pitched roof
cube('Stone cabin footing',(0,1,.25),(8.8,6.8,.55),rock,.1); cube('Cabin core',(0,1,2.05),(8.2,6.2,3.5),timber,.08)
for z in [ .62+i*.34 for i in range(10)]:
 for y in [-2.16,4.16]: beam('Horizontal wall log',(-4.2,y,z),(4.2,y,z),.115,log)
 for x in [-4.16,4.16]: beam('Side wall log',(x,-2.1,z),(x,4.1,z),.115,log)
for side in [-1,1]:
 a=cube('Standing seam roof',(0,1+side*1.72,4.28),(9.5,4.15,.28),roof,.06); a.rotation_euler[0]=side*math.radians(36)
 a=cube('Heavy roof snow',(0,1+side*1.72,4.46),(9.35,4.02,.2),fresh,.08); a.rotation_euler[0]=side*math.radians(36)
beam('Ridge timber',(-4.8,1,5.55),(4.8,1,5.55),.16,log)
cube('Covered porch',(0,-3.05,.32),(4.8,1.5,.28),log,.05)
for x in [-2.15,2.15]:
 cube('Porch post',(x,-3.55,1.75),(.18,.18,2.8),log)
 beam('Porch brace',(x,-3.55,2.65),(x+(-.45 if x>0 else .45),-3.55,2.1),.07,log)
cube('Reinforced front door',(0,-2.22,1.55),(1.25,.14,2.35),log)
for z in [.65,1.25,1.85,2.35]: cube('Door cross brace',(0,-2.32,z),(1.12,.07,.1),timber)
cyl('Door handle',(.48,-2.39,1.5),.07,.06,metal,12,(math.pi/2,0,0))
for x in [-2.65,2.65]:
 cube('Window recess',(x,-2.24,2.25),(1.35,.13,1.2),metal)
 cube('Amber window glow',(x,-2.33,2.25),(1.08,.035,.92),amber)
 cube('Window mullion vertical',(x,-2.37,2.25),(.07,.05,1),log)
 cube('Window mullion horizontal',(x,-2.37,2.25),(1.15,.05,.07),log)
 for dx in [-.72,.72]: cube('Window frame',(x+dx,-2.32,2.25),(.12,.15,1.35),log)
 for dz in [-.65,.65]: cube('Window sill',(x,-2.32,2.25+dz),(1.55,.2,.12),log)
cube('Masonry chimney',(3.15,2.35,5.15),(.75,.75,2.1),rock,.06); cube('Chimney cap',(3.15,2.35,6.25),(1,.95,.22),metal)
# Fuel drums, crates and generator
for i in range(3): cube('Supply crate',(-5.2+i*.85,-.3,.45),(.72,.72,.72),log,.05)
for x in [-5.1,-4.15]:
 cyl('Fuel drum',(x,1.35,.55),.38,1.05,metal,20)
 for z in [.2,.9]: cyl('Drum reinforcing band',(x,1.35,z),.395,.07,log,20)
cube('Diesel generator',(-5.3,3,.75),(1.2,.8,.95),metal,.1); cube('Generator panel',(-5.3,2.57,.82),(.55,.05,.38),log)
# Weathered rescue truck
cube('Truck chassis',(8,-1,.72),(5.8,2.45,.42),metal,.12); cube('Truck body',(7.7,-1,1.35),(4.5,2.35,1.05),red,.12); cube('Truck bonnet',(9.75,-1,1.55),(1.35,2.25,.55),red,.1); cube('Truck cab',(6.45,-1,2.05),(2.25,2.25,1.55),red,.1)
cube('Truck windshield',(6.45,-2.15,2.25),(1.78,.055,.95),glass)
for x in [5.75,7.15]: cube('Cab side window',(x,-2.18,2.15),(.58,.04,.75),glass)
for x in [5.9,9.35]:
 for y in [-2.18,.18]:
  cyl('All terrain tyre',(x,y,.68),.63,.32,rubber,24,(math.pi/2,0,0)); cyl('Wheel hub',(x,y-.18 if y<0 else y+.18,.68),.28,.04,metal,16,(math.pi/2,0,0))
for x in [5.5,7.35]: beam('Roof rack rail',(x,-1.9,2.88),(x,-.1,2.88),.045,metal)
for y in [-1.8,-.2]: beam('Roof rack crossbar',(5.45,y,2.88),(7.4,y,2.88),.045,metal)
cube('Canvas cargo bundle',(6.45,-1,3.12),(1.55,1.35,.48),canvas,.1)
# Fir forest with snow-laden layered branches
for i in range(48):
 x=random.choice([-1,1])*random.uniform(10,26); y=random.uniform(-21,21)
 if abs(x)<10 and -6<y<8: continue
 h=random.uniform(4.5,9); cyl('Fir trunk',(x,y,h*.27),.18,h*.55,timber,10)
 for j in range(4):
  z=h*(.25+j*.17); r=h*.22*(1-j*.17)
  bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=r,radius2=.035,depth=h*.42,location=(x,y,z+h*.12)); bpy.context.object.name='Evergreen branch tier'; bpy.context.object.data.materials.append(green if j%2 else green2)
  bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=r*.7,radius2=.02,depth=h*.34,location=(x-.12,y-.08,z+h*.15)); bpy.context.object.name='Snow on fir'; bpy.context.object.data.materials.append(fresh)
# Footprints, fence and hazard sign
for i in range(12): ico('Footprint',(math.sin(i*.7)*.32,-10+i*.55,.015),(.11,.2,.025),rock)
for x in [-8,-6,10,12]: cube('Fence post',(x,-5,1),(.18,.18,2),log)
for z in [.55,1.35]: beam('Fence rail',(-8,-5,z),(12,-5,z),.07,log)
cube('Hazard sign',(11,-5,2.05),(1.4,.12,.85),metal)
for z in [1.82,2.05,2.28]: cube('Sign reflective stripe',(11,-5.08,z),(.85,.025,.045),amber)
# Lighting and camera
w=bpy.context.scene.world; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.19,.27,.38,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
bpy.ops.object.light_add(type='SUN',location=(4,-8,14)); sun=bpy.context.object; sun.data.energy=2; sun.rotation_euler=(math.radians(25),math.radians(-28),math.radians(-25))
bpy.ops.object.light_add(type='AREA',location=(0,-5,5)); area=bpy.context.object; area.data.energy=900; area.data.shape='DISK'; area.data.size=8; area.rotation_euler=(math.radians(22),0,0)
bpy.ops.object.light_add(type='POINT',location=(0,-1.8,2.2)); lamp=bpy.context.object; lamp.data.energy=65; lamp.data.color=(1,.25,.07); lamp.data.shadow_soft_size=2
bpy.ops.object.camera_add(location=(16,-24,13)); cam=bpy.context.object; target=Vector((1,0,1.5)); cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.lens=42; bpy.context.scene.camera=cam
s=bpy.context.scene; s.render.engine='BLENDER_EEVEE_NEXT' if bpy.app.version >= (4,2,0) else 'BLENDER_EEVEE'; s.eevee.taa_render_samples=48; s.render.resolution_x=1600; s.render.resolution_y=1000; s.view_settings.view_transform='AgX'; s.render.image_settings.file_format='PNG'; s.render.filepath=os.path.join(ROOT,'preview.png')
bpy.ops.object.select_all(action='DESELECT'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'scene.blend')); bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'scene.glb'),export_format='GLB',export_apply=True); bpy.ops.render.render(write_still=True)
print('Exported scene.blend, scene.glb and preview.png')
