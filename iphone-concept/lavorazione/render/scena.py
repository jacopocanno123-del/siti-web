# scena.py formato larghezza campioni uscita k [k...] : fotogrammi fotografici del modello originale
import bpy, json, sys, math, os
from mathutils import Matrix, Vector
S='/tmp/claude-0/s/784014492903/scratchpad/'; PUB='/home/user/siti-web/iphone-concept/public/modello/'
fmt,larg,camp,usc=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; ks=[int(x) for x in sys.argv[5:]]
FIN=os.environ.get('FINITURA','borgogna')
pose=json.load(open(f'{S}bl/pose_{fmt}.json')); w,h=pose['w'],pose['h']; Htot={'largo':960,'alto':880}[fmt]; wt=float(os.environ.get('LARTOT',w)) # wt: ripresa più larga dell'inquadratura, verso destra
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=S+'bl/pro.glb')
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1))); Ci=C.inverted()
def M(a): return Matrix([[a[c*4+r] for c in range(4)] for r in range(4)])
pezzi={o.name:o for o in bpy.data.objects if o.type=='MESH'}
for o in pezzi.values(): o.parent=None
D=json.load(open(PUB+'materiali.json')); TINTA={'borgogna':(1,.9,.87),'ghiacciaio':(1.03,1.04,.91),'argento':(1,1,.98),'nero':(1,1,1)}[FIN]
im={}
def immagine(t,colore):
    k=(t,colore)
    if k not in im:
        i=bpy.data.images.load(f'{PUB}t/{t}.webp',check_existing=False); i.colorspace_settings.name='sRGB' if colore else 'Non-Color'; im[k]=i
    return im[k]
METALLO={'vUgmkmbQjXTaqEc','hGSiEINnkluBUrq','NTEUvFZCGwiAbXI','crYYDRbonRWlXIT','vmHtEpzvjsKvWzR'}
def materiale(n):
    d={**D['base'].get(n,{}),**D['varianti'][FIN].get(n,{})}
    m=bpy.data.materials.new('v_'+n); m.use_nodes=True; nt=m.node_tree; P=nt.nodes['Principled BSDF']; L=nt.links
    def tex(x,colore):
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=immagine(x['t'],colore); t.extension='REPEAT' if x.get('s_wrapS')!='clamp' else 'EXTEND'
        u=nt.nodes.new('ShaderNodeUVMap'); u.uv_map='UVMap' if x.get('uv',0)==0 else 'UVMap.001'; L.new(u.outputs[0],t.inputs[0]); return t
    c=d.get('diffuseColor',[.18]*3)
    if isinstance(c,dict):
        t=tex(c,True); mul=nt.nodes.new('ShaderNodeMix'); mul.data_type='RGBA'; mul.blend_type='MULTIPLY'; mul.inputs[0].default_value=1; mul.inputs[7].default_value=(*TINTA,1); L.new(t.outputs[0],mul.inputs[6]); L.new(mul.outputs[2],P.inputs['Base Color'])
    else: P.inputs['Base Color'].default_value=(*[a*b for a,b in zip(c,TINTA)],1)
    for k,s,df in (('roughness','Roughness',.5),('metallic','Metallic',0)):
        x=d.get(k,df)
        if isinstance(x,dict): t=tex(x,False); L.new(t.outputs[0],P.inputs[s])
        else: P.inputs[s].default_value=x
    if n=='NZtZZWsItDhUsxA': # lamelle: stessa schiaritura del sito
        g=nt.nodes.new('ShaderNodeMix'); g.data_type='RGBA'; g.blend_type='MULTIPLY'; g.clamp_result=False; g.inputs[0].default_value=1; g.inputs[7].default_value=(6.5,6.8,7.8,1); L.new(mul.outputs[2],g.inputs[6]); 
        t=tex(d['occlusion'],False); pw=nt.nodes.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=2.2; L.new(t.outputs[0],pw.inputs[0]); a=nt.nodes.new('ShaderNodeMix'); a.data_type='RGBA'; a.blend_type='MULTIPLY'; a.inputs[0].default_value=1; L.new(g.outputs[2],a.inputs[6]); L.new(pw.outputs[0],a.inputs[7]); L.new(a.outputs[2],P.inputs['Base Color']); L.new(a.outputs[2],P.inputs['Emission Color']); P.inputs['Emission Strength'].default_value=float(os.environ.get('LAMA','8'))
    if isinstance(d.get('normal'),dict):
        t=tex(d['normal'],False); nm=nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map='UVMap'; nm.inputs[0].default_value=.8; L.new(t.outputs[0],nm.inputs[1]); L.new(nm.outputs[0],P.inputs['Normal'])
    P.inputs['Coat Weight'].default_value=d.get('clearcoat',0) or 0; P.inputs['Coat Roughness'].default_value=max(.02,d.get('clearcoatRoughness',.03) or .03)
    op=d.get('opacity',1)
    if isinstance(op,(int,float)) and op<1:
        mx=nt.nodes.new('ShaderNodeMixShader'); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); out=nt.nodes['Material Output']
        # un vetro vero riflette per incidenza anche dove è quasi trasparente
        fr=nt.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.5; mxv=nt.nodes.new('ShaderNodeMath'); mxv.operation='MAXIMUM'; mxv.inputs[1].default_value=op; L.new(fr.outputs[0],mxv.inputs[0])
        L.new(mxv.outputs[0],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(P.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0])
    return m
primo=pose['f'][0]['m']; mats={}
for n,o in pezzi.items():
    if n not in primo: print('fuori',n); o.hide_render=True; continue
    q=primo[n]['mat']; mats[q]=mats.get(q) or materiale(q); o.data.materials.clear(); o.data.materials.append(mats[q])
print('mancanti',[n for n in primo if n not in pezzi][:5])
# lettere cromate
f=bpy.data.fonts.load(S+'bl/inter700.ttf'); cu=bpy.data.curves.new('Pro','FONT'); cu.body='Pro'; cu.font=f; cu.align_x='CENTER'; cu.size=1; cu.extrude=.035; cu.bevel_depth=.028; cu.bevel_resolution=8; cu.resolution_u=24; cu.offset=-.02
pro=bpy.data.objects.new('Pro',cu); sc.collection.objects.link(pro)
mc=bpy.data.materials.new('cromo'); mc.use_nodes=True; nt=mc.node_tree; P=nt.nodes['Principled BSDF']; P.inputs['Base Color'].default_value=(.82,.83,.86,1); P.inputs['Metallic'].default_value=1; P.inputs['Roughness'].default_value=.09
mx=nt.nodes.new('ShaderNodeMixShader'); nero=nt.nodes.new('ShaderNodeEmission'); nero.inputs[1].default_value=0; nt.links.new(nero.outputs[0],mx.inputs[1]); nt.links.new(P.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes['Material Output'].inputs[0]); cu.materials.append(mc)
# macchina da presa
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.sensor_fit='HORIZONTAL'; cd.sensor_width=36; cd.clip_start=1; cd.clip_end=9000
# studio: pannelli morbidi fermi, come in un set vero (coordinate web, mm: x destra, y alto, z verso la camera)
def pannello(p,verso,lx,ly,watt,col=(1,1,1),sfuma=0):
    l=bpy.data.lights.new('p','AREA'); l.shape='RECTANGLE'; l.size=lx; l.size_y=ly; l.energy=watt; l.color=col
    o=bpy.data.objects.new('p',l); sc.collection.objects.link(o); z=C@Vector((*p,1)); a=C@Vector((*verso,1)); d=(a-z).to_3d(); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); o.location=z.to_3d(); o.visible_camera=False
    if sfuma:
        l.use_nodes=True; nt=l.node_tree; e=nt.nodes['Emission']; g=nt.nodes.new('ShaderNodeNewGeometry'); 
        # bordo del pannello che cade dolcemente: è ciò che disegna la sfumatura sul vetro
        r=nt.nodes.new('ShaderNodeValToRGB'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Parametric'],s.inputs[0]); nt.links.new(s.outputs[sfuma-1],r.inputs[0])
        r.color_ramp.interpolation='EASE'; r.color_ramp.elements[0].color=(0,0,0,1); r.color_ramp.elements[1].color=(1,1,1,1); nt.links.new(r.outputs[0],e.inputs[0]); 
    return o
exec(open(S+'bl/luci.py').read())
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.02,.021,.025,1); wd.node_tree.nodes['Background'].inputs[1].default_value=AMBIENTE; 
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=camp; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=8; cy.transparent_max_bounces=16; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=4; cy.seed=7
sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('FILI','4')); sc.render.use_persistent_data=True
sc.render.resolution_x=larg; sc.render.resolution_y=round(larg*Htot/wt); sc.render.film_transparent=True; sc.view_settings.view_transform="Khronos PBR Neutral"; sc.view_settings.look="None"; sc.view_settings.exposure=ESPOSIZIONE
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
import time
if os.environ.get('RITAGLIO'): # x0,x1,y0,y1 (0..1, y dal basso)
    a=[float(v) for v in os.environ['RITAGLIO'].split(',')]; R=sc.render; R.use_border=R.use_crop_to_border=True; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=a
for k in ks:
    if os.path.exists(f'{usc}/{k:02d}.png') and os.environ.get('SALTA'): continue
    d=pose['f'][k]; Pj=d['P']
    for n,o in pezzi.items():
        if n in d['m']: o.matrix_world=C@M(d['m'][n]['m'])@Ci; o.hide_render=not d['m'][n]['vis']
    cam.matrix_world=C@M(d['C']); fpx=h/2*Pj[5]; cd.lens=fpx/wt*36; cx=w/2*(1-Pj[8]); cyy=h/2*(1+Pj[9]); cd.shift_x=(wt/2-cx)/wt; cd.shift_y=(cyy-Htot/2)/wt
    # la tela delle lettere web è 1024x512: corpo 470 px, linea di base a 412, larghezza normalizzata
    L=M(d['L']); v=d['vL']; pro.hide_render=v<.004; mx.inputs[0].default_value=v**2.4
    e=L.to_scale(); b=L.to_translation(); ux=e.x*2/1024; uy=e.y/512; k_=min(1.3,960/(1.66846*470))
    x0=(-.83423+.0659)*470*k_*ux; x1=(-.83423+1.6289)*470*k_*ux; y0=(256-412-.0107*470)*uy; y1=(256-412+.7275*470)*uy
    q=[Vector(c) for c in pro.bound_box]; ax=min(c.x for c in q); bx=max(c.x for c in q); ay=min(c.y for c in q); by=max(c.y for c in q)
    sx=(x1-x0)/(bx-ax); sy=(y1-y0)/(by-ay)
    pro.matrix_world=C@Matrix.Translation(Vector((b.x+x0-ax*sx,b.y+y0-ay*sy,b.z)))@Matrix.Diagonal((sx,sy,sx,1))
    t=time.time(); sc.render.filepath=f'{usc}/{k:02d}.png'; bpy.ops.render.render(write_still=True); print('fatto',fmt,k,round(time.time()-t),'s',flush=True)
