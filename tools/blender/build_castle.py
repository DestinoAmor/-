import bpy
import math
import os
from mathutils import Vector

# Deterministic, procedural Blender asset. All dimensions are in metres.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for block in bpy.data.materials:
    bpy.data.materials.remove(block)

def material(name, color, roughness=0.86, metallic=0.0, emission=None, strength=0.0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*color,1)
    bs.inputs["Roughness"].default_value=roughness
    bs.inputs["Metallic"].default_value=metallic
    if emission:
        emission_socket = bs.inputs.get("Emission Color") or bs.inputs.get("Emission")
        if emission_socket:
            emission_socket.default_value=(*emission,1)
        if bs.inputs.get("Emission Strength"):
            bs.inputs["Emission Strength"].default_value=strength
    return m

stone=material("Weathered warm limestone",(0.39,0.37,0.33),.94)
trim=material("Pale carved stone",(0.57,0.53,0.46),.9)
shadow=material("Deep recess stone",(0.105,0.12,0.14),.95)
roof=material("Aged slate roofs",(0.075,0.09,0.12),.78)
roof2=material("Slate roof variation",(0.12,0.14,0.17),.8)
glass=material("Amber leaded glass",(0.75,0.39,0.13),.34,.12,(1.0,.32,.06),.65)
iron=material("Dark iron",(0.055,.06,.065),.42,.72)
gold=material("Old brass",(0.48,.31,.12),.34,.72)

def assign(obj, mat):
    obj.data.materials.append(mat)
    return obj

def bevel(obj, amount=.16, segments=3):
    mod=obj.modifiers.new("Soft worn masonry edges","BEVEL")
    mod.width=amount
    mod.segments=segments
    obj.modifiers.new("Weighted corner normals","WEIGHTED_NORMAL")
    return obj

def cube(name, loc, scale, mat, edge=.12):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o=bpy.context.object
    o.name=name
    o.dimensions=scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    assign(o,mat)
    if edge: bevel(o,edge)
    return o

def cylinder(name, loc, radius, depth, mat, vertices=32, edge=.08):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    o=bpy.context.object; o.name=name; assign(o,mat)
    # Blender cylinders are Z-axis by default; this project authors architecture Y-up.
    o.rotation_euler[0]=math.radians(90)
    if edge: bevel(o,edge,2)
    return o

def cone(name, loc, radius, depth, mat, vertices=32):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius, radius2=0.035, depth=depth, location=loc)
    o=bpy.context.object; o.name=name; assign(o,mat)
    # Match the Y-up architectural convention used by all wall and roof dimensions.
    o.rotation_euler[0]=math.radians(90)
    bevel(o,.035,2)
    return o

def sphere(name,loc,r,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r, location=loc)
    o=bpy.context.object; o.name=name; assign(o,mat)
    return o

def wall_window(x,y,z,side=1,scale=1.0):
    # Recess, luminous pane, stone jambs, sill and pointed hood.
    w=.95*scale; h=2.25*scale
    cube("Window shadow recess",(x,y,z),(w+.38*scale,.16,.18),shadow,.045)
    cube("Amber window glass",(x,y,z-.105*side),(w,.09,.08),glass,.025)
    for xx in (-w/2-.08*scale,w/2+.08*scale):
        cube("Carved window jamb",(x+xx,y,z-.18*side),(.16*scale,h,.24),trim,.045)
    cube("Window sill",(x,y-h/2,z-.18*side),(w+.42*scale,.18*scale,.3),trim,.05)
    cube("Window lintel",(x,y+h/2,z-.18*side),(w+.3*scale,.16*scale,.25),trim,.05)
    # Pointed arch cap made from two angled stone ribs.
    for sign in (-1,1):
        rib=cube("Pointed arch rib",(x+sign*.29*scale,y+h/2+.19*scale,z-.19*side),(.14*scale,.72*scale,.22),trim,.04)
        rib.rotation_euler[1]=sign*math.radians(38)

def facade(name,x,z,w,d,h,levels=3):
    cube(name+" great stone mass",(x,h/2,z),(w,h,d),stone,.38)
    cube(name+" lower plinth",(x,1.1,z),(w+1.5,2.2,d+1.5),trim,.22)
    cube(name+" string course",(x,h*.38,z),(w+1.1,.55,d+1.1),trim,.12)
    cube(name+" upper cornice",(x,h-.2,z),(w+1.6,.65,d+1.6),trim,.16)
    # Repeated, vertically aligned windows on all visible elevations.
    for level in range(levels):
        yy=5+level*(h-10)/max(1,levels-1)
        for i in range(max(2,int(w/6))):
            xx=x-w*.42+i*(w*.84/max(1,max(2,int(w/6))-1))
            wall_window(xx,yy,z-d/2-.03,1,.82 if level else .92)
        for i in range(max(2,int(d/7))):
            zz=z-d*.40+i*(d*.80/max(1,max(2,int(d/7))-1))
            wall_window(x+w/2+.03,yy,zz,1,.78)
    # Buttresses with sloped shoulders and carved caps.
    for side in (-1,1):
        for zz in (-d*.38,0,d*.38):
            cube("Massive wall buttress",(x+side*(w/2+.5),h*.31,z+zz),(1.5,h*.62,1.8),trim,.18)
            shoulder=cube("Sloping buttress shoulder",(x+side*(w/2+.42),h*.69,z+zz),(1.05,h*.22,1.45),stone,.12)
            shoulder.rotation_euler[1]=side*-.13
            cube("Buttress capital",(x+side*(w/2+.5),h*.82,z+zz),(1.8,.5,2.0),trim,.12)
    # Battlement rhythm.
    for xx in [x-w/2+i*2.8 for i in range(int(w/2.8)+1)]:
        cube("Parapet merlon",(xx,h+.85,z-d/2),(1.15,1.7,.9),trim,.1)
        cube("Parapet merlon",(xx,h+.85,z+d/2),(1.15,1.7,.9),trim,.1)
    for zz in [z-d/2+i*2.8 for i in range(int(d/2.8)+1)]:
        cube("Parapet merlon",(x-w/2,h+.85,zz),(.9,1.7,1.15),trim,.1)
        cube("Parapet merlon",(x+w/2,h+.85,zz),(.9,1.7,1.15),trim,.1)
    # Roof ridge and multiple steep slate planes as gabled roof.
    for side in (-1,1):
        panel=cube("Steep slate roof plane",(x,h+3.8,z+side*d*.24),(w+3,1.0,d*.64),roof,.12)
        panel.rotation_euler[0]=side*math.radians(34)
    cube("Roof ridge cap",(x,h+7.0,z),(w+3,.65,1.1),roof2,.16)

def tower(x,z,r,h,base=0,windows=True):
    y=base+h/2
    cylinder("Round tower shaft",(x,y,z),r,h,stone,32,.12)
    cylinder("Tower foot ring",(x,base+1.0,z),r*1.18,1.7,trim,32,.1)
    for yy in (base+h*.28,base+h*.58,base+h*.83):
        cylinder("Tower carved string band",(x,yy,z),r*1.035,.42,trim,32,.06)
    # Tall lancet windows around the tower circumference.
    if windows:
        for yy in (base+h*.43,base+h*.70):
            for a in (0,math.pi/2,math.pi,3*math.pi/2):
                px=x+math.cos(a)*(r+.05); pz=z+math.sin(a)*(r+.05)
                win=cube("Tower lancet",(px,yy,pz),(.42,2.4,.12),glass,.04)
                win.rotation_euler[1]=-a
                frame=cube("Tower window frame",(px,yy+1.25,pz),(.7,.18,.2),trim,.04)
                frame.rotation_euler[1]=-a
    cylinder("Tower crown collar",(x,base+h+.15,z),r*1.2,.75,trim,32,.07)
    cone("High pointed slate spire",(x,base+h+ h*.22,z),r*1.42,h*.48,roof,32)
    sphere("Spire brass finial",(x,base+h+h*.47,z),.28,gold)
    # Small dormer-like roof ribs.
    for a in (0,math.pi/2,math.pi,3*math.pi/2):
        px=x+math.cos(a)*(r*.82); pz=z+math.sin(a)*(r*.82)
        cube("Tower corbel",(px,base+h*.91,pz),(.6,.7,.6),trim,.1)

# Central keep and connected wings.
facade("Grand central keep",0,0,42,34,48,4)
facade("West residential wing",-42,8,25,30,31,3)
facade("East residential wing",43,5,27,31,35,3)
facade("Rear chapel",-12,-34,30,22,27,3)
facade("Rear gallery",25,-33,27,23,30,3)
# Additional offset ranges: Hogwarts should read as a rambling, accreted complex,
# not a symmetrical five-block palace. These volumes create overlapping rooflines,
# secondary courts and several different building heights.
facade("Northwest old range",-66,-24,25,19,24,2)
facade("West cloister range",-70,17,23,18,21,2)
facade("East long range",68,2,25,19,28,3)
facade("Southeast chapel annex",48,-51,21,18,23,2)
facade("Northern gallery",-5,-59,34,16,19,2)
facade("Southwest gate range",-37,46,22,17,20,2)

# Short connecting galleries make the additions feel like one accumulated school.
cube("Northwest connecting gallery",(-52,11,-17),(18,14,9),stone,.24)
cube("West cloister connecting gallery",(-55,10,13),(18,13,8),stone,.22)
cube("East connecting gallery",(55,13,1),(19,15,9),stone,.22)
cube("Northern upper gallery",(1,14,-47),(13,16,9),stone,.2)
cube("Southeast connecting passage",(37,11,-39),(13,13,8),stone,.2)

# Distinctive skyline, with varied tower heights and diameters.
for args in [
    (0,0,6.2,78,48),(-20,2,4.5,57,30),(20,2,4.9,63,34),
    (0,-26,3.9,48,25),(58,-8,3.7,48,20),(-57,-8,3.7,48,20),
    (-55,20,3.0,39,22),(55,23,3.2,43,20),(-34,-38,2.6,34,18),
    (34,-40,2.8,38,18),(0,26,3.0,44,28),
    (-76,-28,3.1,43,17),(76,-20,4.0,52,18),
    (-67,43,2.8,36,15),(52,48,3.3,44,17),
    (-25,-64,2.4,34,15),(31,-61,2.6,38,15),
    (-80,8,2.6,31,16),(79,19,2.9,35,15)
]:
    tower(*args)

# Gatehouse with two flanking towers and deep arch-like opening.
cube("Gatehouse left pier",(-9,15,74),(8,30,7),stone,.35)
cube("Gatehouse right pier",(9,15,74),(8,30,7),stone,.35)
cube("Gatehouse upper bridge",(0,28,74),(13,5,7),trim,.22)
for x in (-9,9):
    tower(x,74,4.8,25,30,False)
for x in (-5.5,-2.75,0,2.75,5.5):
    cube("Gatehouse crown battlement",(x,31,74),(1.5,1.6,7),trim,.1)
# Stone corner turrets and rooftop chimneys.
for x,z in [(-22,-16),(22,-16),(-48,0),(49,0),(-12,-46),(25,-46)]:
    cylinder("Roof turret drum",(x,42,z),1.6,5,trim,16,.08)
    cone("Roof turret cap",(x,46,z),2.0,7,roof,16)
# Flying buttress-like braces around the keep.
for x in (-18,-9,9,18):
    for z in (-19,19):
        brace=cube("Flying buttress",(x,19,z),(1.1,22,1.4),trim,.1)
        brace.rotation_euler[0]=math.radians(28 if z>0 else -28)

# Join by material is deliberately avoided: named architectural pieces remain editable.
# Set origin to castle ground level and export a compact GLB.
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
out=os.path.abspath(os.environ.get("CASTLE_OUTPUT","public/assets/hogwarts-castle.glb"))
os.makedirs(os.path.dirname(out),exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=False,export_apply=True)
print("Exported Blender castle:",out,"objects:",len(bpy.context.scene.objects))
