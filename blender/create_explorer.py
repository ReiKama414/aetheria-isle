"""Aetheria's original rigged character. Run in Blender 5.x via the connected MCP.
The default/user scene is preserved in a separate scene. Units are metres.
"""
import bpy, math, json, os
from mathutils import Vector

ROOT = r'C:\Users\User\Rei\Code\Web\aetheria-isle'
scene = bpy.data.scenes.new('Aetheria_Character_Studio')
bpy.context.window.scene = scene
collection = bpy.data.collections.new('Aetheria_Explorer')
scene.collection.children.link(collection)

def material(name, color, roughness=.6, metallic=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=roughness
    p.inputs['Metallic'].default_value=metallic
    return m

skin=material('Warm porcelain',(0.79,.57,.44),.75)
white=material('Ivory cotton',(.88,.86,.79),.85)
navy=material('Midnight blue wool',(.055,.09,.16),.72)
blue=material('Cornflower silk',(.17,.31,.46),.45)
hair=material('Rose quartz hair',(.57,.25,.32),.48)
hair_light=material('Blush hair highlights',(.76,.39,.43),.45)
hair_dark=material('Rose shadow',(.36,.13,.21),.6)
iris=material('Violet iris',(.29,.22,.48),.25)
black=material('Eyelashes and pupils',(.025,.018,.04),.55)
gold=material('Brushed brass',(.64,.43,.18),.35,.65)
shoe=material('Soft leather boots',(.055,.067,.10),.7)
pink=material('Cheek blush',(.72,.30,.31),.85)
parts=[]

def keep(obj,bone):
    for c in list(obj.users_collection):c.objects.unlink(obj)
    collection.objects.link(obj)
    obj['bone']=bone
    parts.append(obj)
    return obj

def ellipsoid(name,loc,scale,mat,bone,segments=24,rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc)
    o=bpy.context.object;o.name=name;o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    return keep(o,bone)

def tube(name,points,radii,mat,bone,sides=12):
    if len(points)>=3:
        controls=[Vector(p) for p in points];smooth=[];sizes=[]
        for k in range(len(points)-1):
            p0=controls[max(0,k-1)];p1=controls[k];p2=controls[k+1];p3=controls[min(len(points)-1,k+2)]
            for sub in range(5):
                t=sub/5;point=.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t)
                smooth.append(tuple(point));sizes.append(radii[k]*(1-t)+radii[k+1]*t)
        smooth.append(points[-1]);sizes.append(radii[-1]);points=smooth;radii=sizes
    verts=[];faces=[]
    for i,(point,radius) in enumerate(zip(points,radii)):
        p=Vector(point)
        tangent=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])
        tangent.normalize();side=tangent.cross(Vector((0,1,0)))
        if side.length<.01:side=tangent.cross(Vector((1,0,0)))
        side.normalize();other=tangent.cross(side).normalized()
        for j in range(sides):
            a=j*math.tau/sides;v=p+radius*(math.cos(a)*side+math.sin(a)*other);verts.append(tuple(v))
        if i:
            for j in range(sides):faces.append(((i-1)*sides+j,(i-1)*sides+(j+1)%sides,i*sides+(j+1)%sides,i*sides+j))
    faces.append(tuple(reversed(range(sides))));faces.append(tuple((len(points)-1)*sides+j for j in range(sides)))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);collection.objects.link(o);o.data.materials.append(mat)
    for p in mesh.polygons:p.use_smooth=True
    parts.append(o);o['bone']=bone
    return o

def profile(name,rings,mat,bone,sides=32,pleats=0):
    verts=[];faces=[]
    for i,(z,rx,ry,y) in enumerate(rings):
        for j in range(sides):
            a=j*math.tau/sides;f=1+pleats*math.cos(a*12)
            verts.append((rx*math.cos(a)*f, y+ry*math.sin(a)*f,z))
        if i:
            for j in range(sides):faces.append(((i-1)*sides+j,(i-1)*sides+(j+1)%sides,i*sides+(j+1)%sides,i*sides+j))
    faces.extend([tuple(reversed(range(sides))),tuple((len(rings)-1)*sides+j for j in range(sides))])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);collection.objects.link(o)
    o.data.materials.append(mat);o['bone']=bone;parts.append(o)
    for p in mesh.polygons:p.use_smooth=True
    return o

def panel(name,vertices,mat,bone):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],[tuple(range(len(vertices)))]);mesh.update()
    o=bpy.data.objects.new(name,mesh);collection.objects.link(o);o.data.materials.append(mat)
    solid=o.modifiers.new('Fabric thickness','SOLIDIFY');solid.thickness=.006
    bevel=o.modifiers.new('Soft stitched edges','BEVEL');bevel.width=.005;bevel.segments=2
    bpy.context.view_layer.objects.active=o
    for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
    o['bone']=bone;parts.append(o)
    return o

# Slender, complete anatomy and a fitted, layered outfit; front faces Blender -Y.
profile('Tailored blouse',[(.77,.14,.10,0),(.87,.115,.085,0),(1.02,.145,.095,0),(1.12,.18,.085,0),(1.17,.14,.07,0)],white,'Chest')
profile('Navy bodice',[(.78,.143,.105,-.003),(.87,.12,.091,-.004),(.98,.137,.102,-.006)],navy,'Spine')
profile('Pleated skirt',[(.79,.145,.106,0),(.73,.177,.127,0),(.64,.22,.145,0),(.59,.231,.15,0)],navy,'Hips',48,.045)
profile('Ivory hem binding',[(.588,.233,.152,0),(.61,.23,.152,0)],white,'Hips',48,.045)
profile('Blue waist piping',[(.785,.15,.109,0),(.81,.143,.106,0)],blue,'Spine')
ellipsoid('Neck',(0,0,1.20),(.055,.049,.08),skin,'Neck')
# Soft heart-shaped face; the hair is built from individually tapered curved locks.
head=ellipsoid('Face',(0,-.008,1.415),(.178,.14,.202),skin,'Head',32,24)
for v in head.data.vertices:
    if v.co.z<-.025:v.co.x*=.86+.14*(v.co.z+.202)/.177
ellipsoid('Nose',(0,-.147,1.391),(.018,.018,.026),skin,'Head',16,10)
for s in [-1,1]:
    ellipsoid('Ear', (s*.17,-.002,1.407),(.026,.022,.044),skin,'Head')
    ellipsoid('Eye white',(s*.066,-.137,1.43),(.047,.013,.059),white,'Head')
    ellipsoid('Violet eye',(s*.066,-.149,1.428),(.031,.008,.046),iris,'Head')
    ellipsoid('Pupil',(s*.066,-.155,1.43),(.013,.004,.034),black,'Head')
    ellipsoid('Eye glint',(s*.057,-.159,1.447),(.009,.0025,.012),white,'Head',12,8)
    tube('Upper lashes',[(s*.108,-.143,1.459),(s*.081,-.154,1.48),(s*.045,-.151,1.478),(s*.025,-.141,1.458)],[.005,.007,.006,.002],black,'Head',8)
    ellipsoid('Cheek',(s*.111,-.128,1.365),(.026,.003,.012),pink,'Head',16,8)
    tube('Brow',[(s*.028,-.132,1.51),(s*.062,-.142,1.52),(s*.097,-.132,1.513)],[.002,.004,.002],hair_dark,'Head',8)
tube('Quiet smile',[(-.026,-.144,1.336),(0,-.151,1.329),(.026,-.144,1.336)],[.002,.003,.002],hair_dark,'Head',8)
# A scalp cap open at the face, then a bob silhouette and layered fringe.
verts=[];faces=[];cols=40;rows=14
for i in range(rows+1):
    for j in range(cols):
        a=j*math.tau/cols
        front=max(0,-math.sin(a))
        end=2.28-front*.92
        p=.035+(end-.035)*i/rows
        verts.append((.19*math.sin(p)*math.cos(a),.012+.153*math.sin(p)*math.sin(a),1.44+.209*math.cos(p)))
        if i:faces.append(((i-1)*cols+j,(i-1)*cols+(j+1)%cols,i*cols+(j+1)%cols,i*cols+j))
mesh=bpy.data.meshes.new('Sculpted bob');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('Sculpted rose bob',mesh);collection.objects.link(o);o.data.materials.append(hair);o['bone']='Head';parts.append(o)
for p in mesh.polygons:p.use_smooth=True
for s in [-1,1]:
    for i in range(5):
        y=.08-i*.033;x=s*(.161+.014*math.sin(i))
        tube('Bob side lock',[(s*.12,y,1.6),(s*.188,y-.005,1.49),(x,y-.018,1.33),(s*(.14-i*.004),y-.028,1.255+i*.009)],[.04,.042,.027,.001],hair_light if i%3==0 else hair,'Head')
    # Low, compact tied strands frame the shoulders.
    for i in range(3):tube('Side braid',[(s*.157,.075,1.34),(s*.19,.09,1.25),(s*(.20+i*.012),.078,1.16-i*.014)],[.037,.032,.003],hair_light if i==1 else hair,'Head')
    ellipsoid('Hair ribbon',(s*.17,.07,1.31),(.053,.035,.021),navy,'Head')
    ellipsoid('Ribbon wing',(s*.203,.07,1.31),(.036,.017,.034),blue,'Head')
for i in range(9):
    x=(i-4)*.038;tip=1.459+(.045 if i in [3,4] else -.008*math.cos(i))
    tube('Swept fringe',[(x*.7,-.078,1.62),(x,-.145,1.55),(x+.018,-.153,tip)],[.034,.032,.002],hair_light if i%3==0 else hair,'Head')
for s in [-1,1]:
    panel('Sailor collar',[(s*.055,-.086,1.178),(s*.162,-.084,1.123),(s*.06,-.119,1.025),(0,-.12,1.088)],navy,'Chest')
    tube('Collar stitched edge',[(s*.15,-.09,1.127),(s*.06,-.125,1.047),(s*.014,-.126,1.086)],[.004,.004,.004],white,'Chest',6)
panel('Sailor back collar',[(-.153,.087,1.135),(.153,.087,1.135),(.126,.11,1.017),(-.126,.11,1.017)],navy,'Chest')
for s in [-1,1]:ellipsoid('Silk bow',(s*.035,-.13,1.074),(.038,.016,.023),blue,'Chest')
ellipsoid('Bow pin',(0,-.148,1.075),(.012,.007,.015),gold,'Chest')
panel('Ribbon tails',[(-.012,-.133,1.065),(.012,-.133,1.065),(.025,-.123,1.0),(-.018,-.123,1.007)],blue,'Chest')
for s,label in [(-1,'L'),(1,'R')]:
    arm='UpperArm.'+label;fore='LowerArm.'+label;hand='Hand.'+label
    ellipsoid('Puff sleeve',(s*.196,0,1.095),(.075,.074,.09),white,arm)
    tube('Sleeve cuff',[(s*.216,0,1.05),(s*.232,0,1.02)],[.054,.05],navy,arm)
    tube('Upper arm',[(s*.23,0,1.035),(s*.258,-.005,.93)],[.043,.035],skin,arm)
    tube('Forearm',[(s*.258,-.005,.93),(s*.273,-.018,.815)],[.034,.025],skin,fore)
    ellipsoid('Hand',(s*.275,-.02,.775),(.03,.026,.052),skin,hand)
    ellipsoid('Thumb',(s*.25,-.04,.786),(.014,.015,.029),skin,hand,12,8)
    thigh='Thigh.'+label;shin='Shin.'+label;foot='Foot.'+label
    tube('Thigh',[(s*.095,0,.73),(s*.099,0,.45)],[.066,.048],skin,thigh)
    ellipsoid('Knee',(s*.099,0,.443),(.047,.047,.05),skin,shin)
    tube('Ivory stocking',[(s*.099,0,.432),(s*.097,.005,.27),(s*.095,0,.13)],[.047,.042,.028],white,shin)
    tube('Blue stocking band',[(s*.099,0,.405),(s*.099,0,.425)],[.048,.048],navy,shin)
    ellipsoid('Ankle boot',(s*.095,-.027,.083),(.055,.10,.068),shoe,foot)
    tube('Boot cuff',[(s*.095,0,.09),(s*.095,0,.17)],[.038,.037],shoe,foot)
    ellipsoid('Sole',(s*.095,-.035,.026),(.058,.105,.02),navy,foot)
    ellipsoid('Boot button',(s*.13,-.025,.127),(.008,.009,.009),gold,foot,12,8)

# A small actual rig. Each sculpted piece is weighted to the appropriate bone;
# smooth meshes and rounded joints remain intact while bending.
rig_data=bpy.data.armatures.new('Aetheria_Skeleton')
rig=bpy.data.objects.new('Aetheria_Rig',rig_data);collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bones={}
def bone(name,head,tail,parent=None):
    b=rig_data.edit_bones.new(name);b.head=head;b.tail=tail
    if parent:b.parent=bones[parent]
    bones[name]=b
bone('Hips',(0,0,.76),(0,0,.87))
bone('Spine',(0,0,.87),(0,0,1.01),'Hips')
bone('Chest',(0,0,1.01),(0,0,1.16),'Spine')
bone('Neck',(0,0,1.16),(0,0,1.26),'Chest')
bone('Head',(0,0,1.26),(0,0,1.62),'Neck')
for s,label in [(-1,'L'),(1,'R')]:
    bone('UpperArm.'+label,(s*.17,0,1.13),(s*.258,-.005,.93),'Chest')
    bone('LowerArm.'+label,(s*.258,-.005,.93),(s*.273,-.018,.815),'UpperArm.'+label)
    bone('Hand.'+label,(s*.273,-.018,.815),(s*.275,-.02,.75),'LowerArm.'+label)
    bone('Thigh.'+label,(s*.095,0,.76),(s*.099,0,.445),'Hips')
    bone('Shin.'+label,(s*.099,0,.445),(s*.095,0,.13),'Thigh.'+label)
    bone('Foot.'+label,(s*.095,0,.13),(s*.095,-.105,.06),'Shin.'+label)
bpy.ops.object.mode_set(mode='OBJECT')
for obj in parts:
    group=obj.vertex_groups.new(name=obj['bone']);group.add(list(range(len(obj.data.vertices))),1,'REPLACE')
    mod=obj.modifiers.new('Aetheria skin','ARMATURE');mod.object=rig;obj.parent=rig
    if obj['bone'] in ['Spine','Chest'] and obj.name=='Tailored blouse':
        # The torso flexes smoothly across the chest/waist transition.
        for name in ['Spine','Chest']:
            if not obj.vertex_groups.get(name):obj.vertex_groups.new(name=name)
        for vertex in obj.data.vertices:
            z=(obj.matrix_world@vertex.co).z;t=max(0,min(1,(z-.9)/.2))
            obj.vertex_groups['Spine'].add([vertex.index],1-t,'REPLACE');obj.vertex_groups['Chest'].add([vertex.index],t,'REPLACE')

rig.animation_data_create()
clips=[]
def animate(name,frames,stride=0,bounce=0,jump=False,sit=False):
    action=bpy.data.actions.new(name);rig.animation_data.action=action
    for frame in range(1,frames+1,3):
        phase=(frame-1)/(frames-1)*math.tau
        for pb in rig.pose.bones:pb.rotation_mode='XYZ';pb.rotation_euler=(0,0,0);pb.location=(0,0,0)
        rig.pose.bones['Hips'].location.z=abs(math.sin(phase))*bounce if stride else math.sin(phase)*.006
        rig.pose.bones['Chest'].rotation_euler.y=math.sin(phase)*(.035 if stride else .009)
        for s,label in [(-1,'L'),(1,'R')]:
            swing=math.sin(phase)*stride*s
            rig.pose.bones['Thigh.'+label].rotation_euler.x=swing
            rig.pose.bones['Shin.'+label].rotation_euler.x=max(0,-swing)*.9
            rig.pose.bones['UpperArm.'+label].rotation_euler.x=-swing*.65
            rig.pose.bones['LowerArm.'+label].rotation_euler.x=-.12-abs(swing)*.2
            if jump:
                rig.pose.bones['Thigh.'+label].rotation_euler.x=-.35
                rig.pose.bones['Shin.'+label].rotation_euler.x=.6
                rig.pose.bones['UpperArm.'+label].rotation_euler.x=-.6
            if sit:
                rig.pose.bones['Thigh.'+label].rotation_euler.x=-math.pi/2
                rig.pose.bones['Shin.'+label].rotation_euler.x=math.pi/2
                rig.pose.bones['UpperArm.'+label].rotation_euler.x=-.25
        for pb in rig.pose.bones:
            pb.keyframe_insert(data_path='rotation_euler',frame=frame,group=pb.name)
            if pb.name=='Hips':pb.keyframe_insert(data_path='location',frame=frame,group=pb.name)
    track=rig.animation_data.nla_tracks.new();track.name=name
    strip=track.strips.new(name,1,action);strip.name=name
    rig.animation_data.action=None;clips.append(name)
animate('Idle',73)
animate('Walk',25,.48,.018)
animate('Run',19,.8,.034)
animate('Jump',25,jump=True)
animate('Sit',49,sit=True)
for track in rig.animation_data.nla_tracks:track.mute=True
for pb in rig.pose.bones:pb.rotation_euler=(0,0,0);pb.location=(0,0,0)
scene.frame_set(1);scene.render.fps=24

bpy.ops.object.select_all(action='DESELECT')
for obj in parts:obj.select_set(True)
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join()
joined=bpy.context.object;joined.name='Aetheria_Explorer_Mesh';parts=[joined]

# A studio stays in the .blend for continued art work, outside the glTF export.
world=bpy.data.worlds.new('Aetheria Studio World');world.use_nodes=True
background=next(n for n in world.node_tree.nodes if n.type=='BACKGROUND')
background.inputs[0].default_value=(.22,.25,.28,1);background.inputs[1].default_value=.6;scene.world=world
def area(name,loc,power,size):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size
    obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=loc;obj.rotation_euler=(Vector((0,0,.9))-obj.location).to_track_quat('-Z','Y').to_euler()
area('Soft key',(3,-4,5),500,4);area('Rose rim',(-3,2,3),350,3);area('Front fill',(-3,-4,2),150,3)
camera_data=bpy.data.cameras.new('Explorer portrait');camera=bpy.data.objects.new('Explorer portrait',camera_data);scene.collection.objects.link(camera)
camera.location=(2.4,-5,2.35);camera.rotation_euler=(Vector((0,0,.87))-camera.location).to_track_quat('-Z','Y').to_euler();camera_data.type='ORTHO';camera_data.ortho_scale=2.1;scene.camera=camera
scene.render.resolution_x=800;scene.render.resolution_y=1000;scene.render.resolution_percentage=100

# Select only the model and skeleton for a real GLB with a compact scene graph.
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for obj in parts:obj.select_set(True)
bpy.context.view_layer.objects.active=rig
for track in rig.animation_data.nla_tracks:track.mute=False
kwargs=dict(filepath=os.path.join(ROOT,'public','models','aetheria-explorer.glb'),use_selection=True,use_active_scene=True,export_animations=True,export_force_sampling=True,export_skins=True,export_yup=True)
props=bpy.ops.export_scene.gltf.get_rna_type().properties
if 'export_animation_mode' in props:kwargs['export_animation_mode']=next(i.identifier for i in props['export_animation_mode'].enum_items if i.identifier=='NLA_TRACKS')
bpy.ops.export_scene.gltf(**kwargs)
for track in rig.animation_data.nla_tracks:track.mute=True
for pb in rig.pose.bones:pb.rotation_euler=(0,0,0);pb.location=(0,0,0)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'blender','aetheria-explorer.blend'))
print(json.dumps({'model':'public/models/aetheria-explorer.glb','objects':len(parts),'clips':clips,'bones':len(rig.data.bones),'blend':'blender/aetheria-explorer.blend'}))
