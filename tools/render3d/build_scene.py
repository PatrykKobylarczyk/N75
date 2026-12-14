"""N75 – fotorealistyczna scena mieszkania w Blenderze (Cycles) z geometrii modelu 3D strony.

Wejście: <id>-mesh.json (eksport N75Doll._model: trójkąty M i szkło G, kolory, materiały, pomieszczenia).
Wyjście: panoramy 360° (equirectangular) z wysokości oczu w wybranych pomieszczeniach.

Układ: model strony ma oś Y w górę (x, z – plan). Blender ma Z w górę: (x, y, z)_www -> (x, -z, y).
Użycie: python3 build_scene.py <mesh.json> <out_dir> <szer> <próbki> [tylko_test]
"""
import sys, json, math, os
import bpy
from mathutils import Vector

src, out_dir, W, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
TEST = len(sys.argv) > 5 and sys.argv[5] == 'test'
D = json.load(open(src))
os.makedirs(out_dir, exist_ok=True)
WALL_H = 2.6

def B(x, y, z):  # współrzędne strony -> Blender
    return (x, -z, y)

def lin(c):  # sRGB 0..1 -> liniowe
    return [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c]

# ---------- czysta scena ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- materiały (PBR, proceduralne faktury) ----------
def mat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs[0], out.inputs['Surface'])
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    build(nt, bsdf, vc, out)
    return m

def tex_coord(nt):
    t = nt.nodes.new('ShaderNodeTexCoord'); return t.outputs['Object']

def mix_col(nt, a, b, fac):
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    nt.links.new(fac, mx.inputs['Factor']); nt.links.new(a, mx.inputs[6]); nt.links.new(b, mx.inputs[7]); return mx.outputs[2]

def bump(nt, bsdf, h, strength, dist=0.002):
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    nt.links.new(h, bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])

def m_generic(nt, bsdf, vc, out):
    nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = 0.5

def m_wall(nt, bsdf, vc, out):   # tynk: matowy, bardzo delikatna faktura
    nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = 0.88
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 180; n.inputs['Detail'].default_value = 6
    nt.links.new(tex_coord(nt), n.inputs['Vector']); bump(nt, bsdf, n.outputs['Fac'], 0.08)

def m_oak(nt, bsdf, vc, out):    # dąb w jodełkę (klepki 42 × 12 cm pod kątem 45°), lakier satynowy
    co = tex_coord(nt)
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(45))
    nt.links.new(co, mp.inputs['Vector'])
    br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = 0.5; br.squash = 1.0
    br.inputs['Scale'].default_value = 1.0; br.inputs['Mortar Size'].default_value = 0.0015
    br.inputs['Brick Width'].default_value = 0.42; br.inputs['Row Height'].default_value = 0.12
    br.inputs['Color1'].default_value = (0.95, 0.95, 0.95, 1); br.inputs['Color2'].default_value = (0.78, 0.76, 0.74, 1)
    br.inputs['Mortar'].default_value = (0.35, 0.33, 0.3, 1)
    nt.links.new(mp.outputs[0], br.inputs['Vector'])
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.inputs['Scale'].default_value = 28
    wv.inputs['Distortion'].default_value = 9; wv.inputs['Detail'].default_value = 4
    nt.links.new(mp.outputs[0], wv.inputs['Vector'])
    gr = nt.nodes.new('ShaderNodeMapRange'); gr.inputs['To Min'].default_value = 0.86; gr.inputs['To Max'].default_value = 1.0
    nt.links.new(wv.outputs['Fac'], gr.inputs['Value'])
    c1 = mix_col(nt, vc.outputs['Color'], br.outputs['Color'], br.outputs['Fac'] if False else gr.outputs[0])
    c2 = mix_col(nt, c1, br.outputs['Color'], gr.outputs[0])
    nt.links.new(c2, bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.32
    bsdf.inputs['Coat Weight'].default_value = 0.25; bsdf.inputs['Coat Roughness'].default_value = 0.18
    bump(nt, bsdf, br.outputs['Fac'], 0.25, 0.001)

def m_tile(nt, bsdf, vc, out):   # płytki 60 × 60, półpołysk
    co = tex_coord(nt)
    br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = 0.0
    br.inputs['Scale'].default_value = 1.0; br.inputs['Mortar Size'].default_value = 0.002
    br.inputs['Brick Width'].default_value = 0.6; br.inputs['Row Height'].default_value = 0.6
    br.inputs['Color1'].default_value = (1, 1, 1, 1); br.inputs['Color2'].default_value = (0.96, 0.96, 0.95, 1)
    br.inputs['Mortar'].default_value = (0.6, 0.58, 0.55, 1)
    nt.links.new(co, br.inputs['Vector'])
    nt.links.new(mix_col(nt, vc.outputs['Color'], br.outputs['Color'], br.outputs['Fac']), bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.22; bump(nt, bsdf, br.outputs['Fac'], 0.3, 0.001)

def m_deck(nt, bsdf, vc, out):   # deska tarasowa
    co = tex_coord(nt)
    br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = 0.5
    br.inputs['Brick Width'].default_value = 2.0; br.inputs['Row Height'].default_value = 0.145; br.inputs['Mortar Size'].default_value = 0.006
    br.inputs['Color1'].default_value = (1, 1, 1, 1); br.inputs['Color2'].default_value = (0.9, 0.9, 0.88, 1); br.inputs['Mortar'].default_value = (0.2, 0.2, 0.2, 1)
    nt.links.new(co, br.inputs['Vector'])
    nt.links.new(mix_col(nt, vc.outputs['Color'], br.outputs['Color'], br.outputs['Fac']), bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.6; bump(nt, bsdf, br.outputs['Fac'], 0.4, 0.002)

def m_veneer(nt, bsdf, vc, out):  # fornir orzechowy z pionowym usłojeniem
    co = tex_coord(nt)
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'X'
    wv.inputs['Scale'].default_value = 12; wv.inputs['Distortion'].default_value = 6; wv.inputs['Detail'].default_value = 6
    nt.links.new(co, wv.inputs['Vector'])
    gr = nt.nodes.new('ShaderNodeMapRange'); gr.inputs['To Min'].default_value = 0.82; gr.inputs['To Max'].default_value = 1.0
    nt.links.new(wv.outputs['Fac'], gr.inputs['Value'])
    nt.links.new(mix_col(nt, vc.outputs['Color'], vc.outputs['Color'], gr.outputs[0]), bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.38; bsdf.inputs['Coat Weight'].default_value = 0.15

def m_marble(nt, bsdf, vc, out):  # polerowany marmur z żyłkami
    co = tex_coord(nt)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 12; n.inputs['Distortion'].default_value = 2.5
    nt.links.new(co, n.inputs['Vector'])
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 2.2; wv.inputs['Distortion'].default_value = 14; wv.inputs['Detail'].default_value = 8
    nt.links.new(co, wv.inputs['Vector'])
    vr = nt.nodes.new('ShaderNodeValToRGB'); vr.color_ramp.elements[0].position = 0.86; vr.color_ramp.elements[0].color = (1, 1, 1, 1)
    vr.color_ramp.elements[1].position = 1.0; vr.color_ramp.elements[1].color = (0.55, 0.55, 0.56, 1)
    nt.links.new(wv.outputs['Fac'], vr.inputs['Fac'])
    nt.links.new(mix_col(nt, vc.outputs['Color'], vr.outputs['Color'], n.outputs['Fac']), bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.08; bsdf.inputs['Coat Weight'].default_value = 0.3

def m_fabric(nt, bsdf, vc, out):  # tkanina: matowa z miękkim połyskiem
    nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.95; bsdf.inputs['Sheen Weight'].default_value = 0.6; bsdf.inputs['Sheen Roughness'].default_value = 0.4
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 400
    nt.links.new(tex_coord(nt), n.inputs['Vector']); bump(nt, bsdf, n.outputs['Fac'], 0.15)

def m_glass(nt, bsdf, vc, out):
    # szkło architektoniczne: przezroczystość + odbicie zależne od kąta (Fresnel); przepuszcza słońce i cienie bez kaustyk
    nt.nodes.remove(bsdf)
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value = (0.9, 0.94, 0.93, 1)
    gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.0
    fr = nt.nodes.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value = 1.52
    mx = nt.nodes.new('ShaderNodeMixShader')
    # odbicie tylko dla promieni bezpośrednich: odbicie odbicia (między taflami) jest przezroczyste – inaczej limit odbić daje czarne plamy
    lp = nt.nodes.new('ShaderNodeLightPath')
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    nt.links.new(lp.outputs['Is Glossy Ray'], inv.inputs[1])
    m1 = nt.nodes.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; nt.links.new(fr.outputs[0], m1.inputs[0]); nt.links.new(inv.outputs[0], m1.inputs[1])
    m2 = nt.nodes.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = 0.7; nt.links.new(m1.outputs[0], m2.inputs[0])
    nt.links.new(m2.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])

def m_emit(nt, bsdf, vc, out):
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 25; em.inputs['Color'].default_value = (1.0, 0.86, 0.7, 1)
    nt.links.new(em.outputs[0], out.inputs['Surface'])

def m_ceiling(nt, bsdf, vc, out):
    bsdf.inputs['Base Color'].default_value = (0.86, 0.85, 0.83, 1); bsdf.inputs['Roughness'].default_value = 0.9

MATS = {0: mat('ogolny', m_generic), 1: mat('dab', m_oak), 2: mat('plytki', m_tile), 3: mat('deska', m_deck),
        4: mat('tynk', m_wall), 5: mat('fornir', m_veneer), 6: mat('marmur', m_marble), 7: mat('tkanina', m_fabric)}
GLASS = mat('szklo', m_glass)

# ---------- siatki ----------
def build_mesh(name, P, C, Mi, mats):
    n = len(P) // 9
    verts, faces, cols, fm = [], [], [], []
    for t in range(n):
        for k in range(3):
            i = t * 9 + k * 3
            verts.append(B(P[i], P[i + 1], P[i + 2]))
            cols.append(lin(C[i:i + 3]) + [1.0])
        faces.append((t * 3, t * 3 + 2, t * 3 + 1))   # zamiana kolejności – lustrzane odbicie osi
        fm.append(Mi[t * 3])
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    # kolor na narożnikach ścian (nie na wierzchołkach) – po scaleniu wierzchołków kolory sąsiednich ścian się nie mieszają
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for li, lp in enumerate(me.loops): ca.data[li].color = cols[lp.vertex_index]
    keys = sorted(set(fm)); idx = {k: i for i, k in enumerate(keys)}
    for k in keys: me.materials.append(mats(k))
    for p, k in zip(me.polygons, fm): p.material_index = idx[k]; p.use_smooth = False
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    # scal wierzchołki w tym samym miejscu i wylicz normalne
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0005)
    bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    ob.select_set(False)
    return ob

build_mesh('mieszkanie', D['M']['p'], D['M']['c'], D['M']['m'], lambda k: MATS.get(k, MATS[0]))
if D['G']['p']: build_mesh('szyby', D['G']['p'], D['G']['c'], D['G']['m'], lambda k: GLASS)

# ---------- sufit z oczkami (w modelu strony go nie ma) ----------
x0, z0, x1, z1 = D['box'][0], D['box'][1], D['box'][2], D['box'][3]
CEIL = mat('sufit', m_ceiling); EMIT = mat('oczko', m_emit)
bpy.ops.mesh.primitive_cube_add(size=1)
ce = bpy.context.active_object; ce.name = 'sufit'
ce.scale = (x1 - x0 + 0.6, z1 - z0 + 0.6, 0.2); ce.location = ((x0 + x1) / 2, -(z0 + z1) / 2, WALL_H + 0.1)
ce.data.materials.append(CEIL)

def in_poly(p, P):
    c = False; j = len(P) - 1
    for i in range(len(P)):
        if (P[i][1] > p[1]) != (P[j][1] > p[1]) and p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1] + 1e-12) + P[i][0]: c = not c
        j = i
    return c

rooms = [f for f in D['walk']['floors'] if not f['out']]
for f in rooms:   # oczka w siatce ok. 1,3 m wewnątrz pomieszczeń
    xs = [p[0] for p in f['p']]; zs = [p[1] for p in f['p']]
    nx, nz = max(1, round((max(xs) - min(xs)) / 1.4)), max(1, round((max(zs) - min(zs)) / 1.4))
    for i in range(nx):
        for j in range(nz):
            p = (min(xs) + (i + 0.5) * (max(xs) - min(xs)) / nx, min(zs) + (j + 0.5) * (max(zs) - min(zs)) / nz)
            if not in_poly(p, f['p']): continue
            bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=0.004, location=(p[0], -p[1], WALL_H - 0.001))
            bpy.context.active_object.data.materials.append(EMIT)

# ---------- otoczenie: fizyczne niebo ze słońcem, teren poniżej (4 piętro) ----------
world = bpy.data.worlds.new('niebo'); sc.world = world; world.use_nodes = True
wn = world.node_tree; wn.nodes.clear()
sky = wn.nodes.new('ShaderNodeTexSky')
try: sky.sky_type = 'NISHITA'
except Exception: pass
SUN_EL, SUN_AZ = math.radians(float(os.environ.get('SUN_EL', 22))), math.radians(float(os.environ.get('SUN_AZ', 180)))   # AZ: 180 = słońce od strony -X (okna salonu)
SKY_K = float(os.environ.get('SKY_K', 0.9))
for attr, val in (('sun_elevation', SUN_EL), ('sun_rotation', SUN_AZ + math.radians(90)), ('altitude', 60), ('air_density', 1.2), ('dust_density', 2.0)):
    if hasattr(sky, attr): setattr(sky, attr, val)
if hasattr(sky, 'sun_disc'): sky.sun_disc = False   # tarczę słońca daje osobna lampa – pełna kontrola kierunku
bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = SKY_K
wo = wn.nodes.new('ShaderNodeOutputWorld')
wn.links.new(sky.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], wo.inputs[0])
# słońce: lampa kierunkowa o miękkiej tarczy (0,6°) świecąca w okna
to_sun = Vector((math.cos(SUN_EL) * math.cos(SUN_AZ), math.cos(SUN_EL) * math.sin(SUN_AZ), math.sin(SUN_EL)))
sl = bpy.data.lights.new('slonce', 'SUN'); sl.energy = float(os.environ.get('SUN_E', 4.5)); sl.angle = math.radians(0.6); sl.color = (1.0, 0.93, 0.84)
so = bpy.data.objects.new('slonce', sl); sc.collection.objects.link(so)
so.rotation_mode = 'QUATERNION'; so.rotation_quaternion = to_sun.to_track_quat('Z', 'Y')
bpy.ops.mesh.primitive_plane_add(size=400, location=((x0 + x1) / 2, -(z0 + z1) / 2, -13.0))
gmat = bpy.data.materials.new('teren'); gmat.use_nodes = True
gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.16, 0.17, 0.14, 1)
gmat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95
bpy.context.active_object.data.materials.append(gmat)

# ---------- render ----------
sc.render.engine = 'CYCLES'
cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_denoising = True
try: cy.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
cy.max_bounces = 12; cy.diffuse_bounces = 4; cy.glossy_bounces = 6; cy.transmission_bounces = 8; cy.caustics_reflective = False; cy.caustics_refractive = False
cy.transparent_max_bounces = 64;   # kilka nakładających się tafli szkła – bez czarnych plam w oknach
cy.light_sampling_threshold = 0.01; cy.sample_clamp_indirect = 8
sc.render.threads_mode = 'AUTO'
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.view_settings.exposure = float(os.environ.get('EXPO', 1.9))
sc.render.resolution_x = W; sc.render.resolution_y = W // 2; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88

cam_d = bpy.data.cameras.new('kamera360'); cam_d.type = 'PANO'
try: cam_d.panorama_type = 'EQUIRECTANGULAR'
except Exception: cam_d.cycles.panorama_type = 'EQUIRECTANGULAR'
cam = bpy.data.objects.new('kamera360', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam.rotation_euler = (math.radians(90), 0, 0)   # równik panoramy w poziomie, środek obrazu = kierunek -Y (strona: +Z)

# punkty panoram: środek każdego pomieszczenia (bez łazienki i komunikacji), na wysokości oczu
block = D['walk']['block']
def free(x, z, r=0.35):
    return not any(x > b[0] - r and x < b[2] + r and z > b[1] - r and z < b[3] + r for b in block)
def area(P): return abs(sum((P[j][0] + P[i][0]) * (P[j][1] - P[i][1]) for i, j in zip(range(len(P)), [len(P) - 1] + list(range(len(P) - 1)))) / 2)
points = []
for f in sorted(rooms, key=lambda f: -area(f['p'])):
    if any(w in f['n'].lower() for w in ('łazienka', 'wc', 'komunikacja', 'garderoba')): continue
    c = [sum(p[0] for p in f['p']) / len(f['p']), sum(p[1] for p in f['p']) / len(f['p'])]
    best = None
    for r in [i * 0.1 for i in range(30)]:
        for a in range(16):
            q = (c[0] + math.cos(a * 0.3927) * r, c[1] + math.sin(a * 0.3927) * r)
            if in_poly(q, f['p']) and free(*q): best = q; break
        if best: break
    if best: points.append({'n': f['n'], 'x': round(best[0], 3), 'z': round(best[1], 3)})
if TEST: points = points[:1]
json.dump(points, open(os.path.join(out_dir, 'punkty.json'), 'w'), ensure_ascii=False)
for i, p in enumerate(points):
    cam.location = (p['x'], -p['z'], 1.6)
    sc.render.filepath = os.path.join(out_dir, 'pano-%d.jpg' % i)
    bpy.ops.render.render(write_still=True)
    print('RENDER', i, p['n'], flush=True)
