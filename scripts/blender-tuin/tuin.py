# De tuin als echt 3D-model, zonder credits. Gescande stenen en planten: Poly Haven (CC0).
# De camera vliegt in één lijn: lege kuil, water stijgt, onder water, avondtuin (16,5 s).
# gebruik: blender -b -P tuin.py -- <b> <h> <samples> <uitmap> <tijden: 0,4.5,9 of van:tot:stap>
# eerst: haal-scans.py (zet de scans in ./scans), daarna: nabewerking.py
import bpy,sys,math,random,glob,os,time
import numpy as np
from mathutils import Vector
ARG=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
HIER=os.path.dirname(os.path.abspath(__file__))
B,H,SPP,UIT=int(ARG[0]),int(ARG[1]),int(ARG[2]),os.path.abspath(ARG[3]);os.makedirs(UIT,exist_ok=True)
a=ARG[4];TIJD=[float(x) for x in a.split(',')] if ':' not in a else list(np.arange(*[float(x) for x in a.split(':')]))
AS=HIER+'/scans/';rnd=random.Random(5)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=S.collection
def groep(n):
    c=bpy.data.collections.new(n);C.children.link(c);return c
ALTIJD,BOUW,AF=groep('altijd'),groep('bouw'),groep('af')
def haal(k,filt):
    with bpy.data.libraries.load(glob.glob(AS+k+'/*.blend')[0]) as (x,y):y.objects=[o for o in x.objects if filt(o)]
    r=[]
    for o in y.objects:
        if o.type!='MESH':continue
        for m in o.modifiers:m.show_render=False
        r.append(o.data)
    return r
def maten(me):
    v=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3);return v.min(0),v.max(0)
# ---- grond
VIJ=np.array([(-2.9,.1),(-2.5,1.4),(-1.2,2.0),(.4,2.0),(1.7,2.2),(2.8,1.3),(2.7,.1),(2.0,-.8),(1.5,-1.9),(.2,-2.3),(-1.2,-1.7),(-2.2,-1.1)])
def glad(p,n=12):
    q=[];l=len(p)
    for i in range(l):
        a,b,c,d=p[i-1],p[i],p[(i+1)%l],p[(i+2)%l]
        for t in np.linspace(0,1,n,endpoint=False):q.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(q)
RAND=glad(VIJ)
def afstand(P):
    d=np.full(len(P),1e9);inn=np.zeros(len(P),bool);Q=np.roll(RAND,-1,0)
    for a,b in zip(RAND,Q):
        t=np.clip(((P-a)@(b-a))/((b-a)@(b-a)),0,1);d=np.minimum(d,np.hypot(*(P-a-t[:,None]*(b-a)).T))
        k=((a[1]>P[:,1])!=(b[1]>P[:,1]))&(P[:,0]<(b[0]-a[0])*(P[:,1]-a[1])/(b[1]-a[1]+1e-12)+a[0]);inn^=k
    return np.where(inn,-d,d)
def ruis(P,f,s=0):
    x,y=(P*f).T;return (np.sin(x*1.3+s+1.7*np.sin(y*.9+s))+np.sin(y*1.7-s+1.3*np.sin(x*1.1)))*.5
def hoogte(P):
    d=afstand(P);u=np.clip(-d/1.1,0,1);u=u*u*(3-2*u);z=-1.35*u-.12*np.clip(-d/.2,0,1)
    z+=np.clip(d/7,0,1)*.35*(P[:,1]>-3)+ruis(P,1.1)*.035+ruis(P,4,2)*.015+np.where(d<0,ruis(P,3,1)*.05,0)
    z+=np.clip((P[:,1]-2)/6,0,1)**1.2*.9
    t=np.clip(1.6-np.maximum(np.maximum(-4.7-P[:,0],P[:,0]-.0),np.maximum(1.2-P[:,1],P[:,1]-4.7)).clip(0)/.55,0,1);z=z*(1-t)+np.minimum(z,.12)*t
    return z
_g=np.linspace(-14,14,701);_a,_b=np.meshgrid(_g,_g);_p=np.c_[_a.ravel(),_b.ravel()];HG=hoogte(_p).reshape(701,701);DG=afstand(_p).reshape(701,701)
def uit(G,x,y):
    i,j=min(699.99,max(0,(y+14)*25)),min(699.99,max(0,(x+14)*25));a,b=int(i),int(j);u,v=i-a,j-b;return float((G[a,b]*(1-v)+G[a,b+1]*v)*(1-u)+(G[a+1,b]*(1-v)+G[a+1,b+1]*v)*u)
def hz(x,y):return uit(HG,x,y)
def beeld(k,s):
    f=[x for x in glob.glob(AS+k+'/textures/*') if s in x][0];i=bpy.data.images.load(f,check_existing=True)
    if s!='diff':i.colorspace_settings.name='Non-Color'
    return i
def textuur(naam,k,schaal,tint=(1,1,1),sat=1.,ruw=None,nk=1.,m=None):
    nieuw=m is None
    if nieuw:m=bpy.data.materials.new(naam);m.use_nodes=True
    N=m.node_tree.nodes;L=m.node_tree.links;p=N['Principled BSDF'] if nieuw else N.new('ShaderNodeBsdfPrincipled')
    c=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(schaal,)*3;L.new(c.outputs['Object'],mp.inputs[0])
    def t(s):
        n=N.new('ShaderNodeTexImage');n.image=beeld(k,s);n.projection='BOX';n.projection_blend=.25;L.new(mp.outputs[0],n.inputs[0]);return n
    d=t('diff');h=N.new('ShaderNodeMix');h.data_type='RGBA';h.blend_type='MULTIPLY';h.inputs[0].default_value=1;h.inputs[7].default_value=(*tint,1);hs=N.new('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=sat;L.new(d.outputs[0],hs.inputs['Color']);L.new(hs.outputs[0],h.inputs[6]);L.new(h.outputs[2],p.inputs['Base Color'])
    b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.5*nk;b.inputs['Distance'].default_value=.03;L.new(d.outputs[0],b.inputs['Height']);L.new(b.outputs[0],p.inputs['Normal'])
    if ruw is None:L.new(t('rough').outputs[0],p.inputs['Roughness'])
    else:p.inputs['Roughness'].default_value=ruw
    return m if nieuw else p
TEGEL=textuur('tegel','excavated_soil_wall',.43,(2.3,2.2,2.05),.2,.75)
def oever(naam,boven,onder,grens):
    """gras of grond boven, bodem onder; de rand loopt rafelig in elkaar over op afstand tot het water"""
    m=textuur(naam,*boven[0],**boven[1]);N=m.node_tree.nodes;L=m.node_tree.links;p=N['Principled BSDF'];q=textuur('',*onder[0],**onder[1],m=m)
    a=N.new('ShaderNodeAttribute');a.attribute_name='afstand';c=N.new('ShaderNodeTexCoord');z=N.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=9;z.inputs['Detail'].default_value=6;L.new(c.outputs['Object'],z.inputs['Vector'])
    z2=N.new('ShaderNodeMapRange');z2.inputs['To Min'].default_value=-.16;z2.inputs['To Max'].default_value=.16;L.new(z.outputs[0],z2.inputs[0])
    o=N.new('ShaderNodeMath');L.new(a.outputs['Fac'],o.inputs[0]);L.new(z2.outputs[0],o.inputs[1])
    f=N.new('ShaderNodeMapRange');f.interpolation_type='SMOOTHSTEP';f.inputs['From Min'].default_value=grens-.05;f.inputs['From Max'].default_value=grens+.05;L.new(o.outputs[0],f.inputs[0])
    x=N.new('ShaderNodeMixShader');L.new(f.outputs[0],x.inputs[0]);L.new(q.outputs[0],x.inputs[1]);L.new(p.outputs[0],x.inputs[2]);L.new(x.outputs[0],N['Material Output'].inputs['Surface']);return m
A='excavated_soil_wall'
KAAL=oever('kaal',((A,.62,(.42,.36,.31),.55),dict(nk=2)),((A,.75,(.8,.7,.6),.6),dict(nk=2)),0)
GROEN=oever('groen',(('leafy_grass',.6,(.42,.6,.3)),{}),((A,.9,(.62,.66,.5),.5),dict(nk=2)),.1)
def mesh(n,v,f,mats,col,vlak=None,glad_=True):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(x) for x in v],[],f)
    for m in mats:me.materials.append(m)
    if vlak is not None:me.polygons.foreach_set('material_index',vlak)
    if glad_:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(n,me);col.objects.link(o);return o
g=np.linspace(-1,1,241);ax=np.sign(g)*(np.abs(g)*8+np.abs(g)**4*14);X,Y=np.meshgrid(ax,ax+1);P=np.c_[X.ravel(),Y.ravel()];Z=hoogte(P);D=afstand(P);n=241
F=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(n-1) for j in range(n-1)]
V=np.c_[P,Z]
for naam,m,col in(('grond_bouw',KAAL,BOUW),('grond_af',GROEN,AF)):
    o=mesh(naam,V,F,[m],col);o.data.attributes.new('afstand','FLOAT','POINT').data.foreach_set('value',D.astype('f'))
# ---- terras, half over het water
def blok(x0,x1,y0,y1,z0,z1,m,col):
    e=.012;v=[(x,y,z) for z in(z0,z1) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
    o=mesh('blok',v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],[m],col,None,False);b=o.modifiers.new('b','BEVEL');b.width=e;b.segments=2;return o
TZ=.34;y=1.35
for r,dy in enumerate((.75,.95,.75,.95)):
    x=-4.6
    while x<-.35:
        w=min(rnd.choice((.8,1.1,1.45)),-.1-x)
        if w<.35:break
        if not(r==0 and x<-2.6):blok(x+.006,x+w-.006,y+.006,y+dy-.006,TZ-.09+rnd.uniform(-.003,.003),TZ+rnd.uniform(-.003,.003),TEGEL,ALTIJD)
        x+=w
    y+=dy
blok(-4.5,-.3,1.75,4.7,-.3,TZ-.1,TEGEL,ALTIJD)
for i in range(6):blok(-3.7,-2.0,4.75+i*.42,5.25+i*.42,.1+i*.15,TZ+.16+i*.15,TEGEL,ALTIJD)
# ---- stenen
KEI=[haal(k,lambda o:o.endswith('LOD1') or o.endswith('LOD2') and 0)[0] for k in('boulder_01','namaqualand_boulder_02','namaqualand_boulder_03','namaqualand_boulder_05','namaqualand_boulder_04','namaqualand_boulder_06')]
KEIM=[maten(m) for m in KEI]
for me in KEI:
    for m in me.materials:
        N=m.node_tree.nodes;L=m.node_tree.links
        for p in [x for x in N if x.type=='BSDF_PRINCIPLED']:
            q=p.inputs['Base Color'].links
            if q:
                h=N.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=.3;h.inputs['Value'].default_value=.95;b=q[0].from_socket;L.new(b,h.inputs['Color']);L.new(h.outputs[0],p.inputs['Base Color'])
def kei(x,y,s,col=ALTIJD,zak=.22,i=None,z=None):
    i=rnd.randrange(len(KEI)) if i is None else i;lo,hi=KEIM[i];k=s/max(hi-lo);o=bpy.data.objects.new('kei',KEI[i]);col.objects.link(o)
    o.scale=(k,k,k*rnd.uniform(.95,1.25));o.rotation_euler=(rnd.uniform(-.12,.12),rnd.uniform(-.12,.12),rnd.uniform(0,6.28));zz=hz(x,y) if z is None else z
    o.location=(x,y,zz-lo[2]*k-(hi[2]-lo[2])*k*zak);return o
l=len(RAND)
i=0
while i<l:
    x,y=RAND[i]
    if not(x<-.2 and y>1.2):
        s=rnd.choice((.45,.6,.8,1.05,1.3));c=RAND.mean(0);nrm=(RAND[i]-c)/np.hypot(*(RAND[i]-c));p=RAND[i]+nrm*(s*.12)
        if not(-.9<x<.7 and y<-1.5):kei(p[0],p[1],s,z=max(-.08,hz(*p)-.05))
        i+=int(s*12)+rnd.randrange(1,5)
    else:i+=3
for x,y,s in((1.05,2.55,1.1),(2.15,2.6,1.35),(1.0,3.3,1.2),(2.3,3.5,1.5),(3.6,2.4,1.7),(4.2,-.6,1.5),(-3.9,-1.6,1.4),(3.2,-3.2,1.1),(-5.6,1.2,1.2),(.7,4.4,.9),(2.2,4.5,1.0)):kei(x,y,s)
for _ in range(420):
    x,y=rnd.uniform(-2.4,2.4),rnd.uniform(-1.8,1.8)
    if afstand(np.array([[x,y]]))[0]<-.35:kei(x,y,rnd.choice((.05,.07,.1,.14,.2,.34)),AF,.3)
# ---- waterval: bak met rotsplaat en een vel water
def water_mat(naam,ruisk,schaal,wit=0):
    m=bpy.data.materials.new(naam);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;p=N['Principled BSDF'];u=N['Material Output']
    p.inputs['Transmission Weight'].default_value=1;p.inputs['IOR'].default_value=1.33;p.inputs['Roughness'].default_value=.02;p.inputs['Base Color'].default_value=(.82,.93,.9,1)
    t=N.new('ShaderNodeTexNoise');t.noise_dimensions='4D';t.inputs['Scale'].default_value=schaal;t.inputs['Detail'].default_value=3;c=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');L.new(c.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],t.inputs['Vector'])
    b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=ruisk;b.inputs['Distance'].default_value=.05;L.new(t.outputs[0],b.inputs['Height']);L.new(b.outputs[0],p.inputs['Normal'])
    tr=N.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.8,.92,.88,1);lp=N.new('ShaderNodeLightPath');mx=N.new('ShaderNodeMixShader');L.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]);bas=p.outputs[0]
    if wit:
        mp.inputs['Scale'].default_value=(9,9,.7);w=N.new('ShaderNodeBsdfDiffuse');w.inputs[0].default_value=(.9,.95,1,1);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.52;r.color_ramp.elements[1].position=.78;L.new(t.outputs[0],r.inputs[0]);q=N.new('ShaderNodeMixShader');L.new(r.outputs[0],q.inputs[0]);L.new(bas,q.inputs[1]);L.new(w.outputs[0],q.inputs[2]);bas=q.outputs[0]
    L.new(bas,mx.inputs[1]);L.new(tr.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],u.inputs[0]);return m,t,mp
WM,WT,_=water_mat('water',.32,2.2);VM,VT,VMP=water_mat('val',.5,3,1)
VX,VY=1.62,2.35
blok(VX-.55,VX+.55,VY,VY+1.6,.0,.62,TEGEL,ALTIJD)
v=[];nx,ns=24,26
for j in range(ns):
    s=j/(ns-1)
    for i in range(nx):
        x=VX-.4+.8*i/(nx-1);r=max(0,(s-.25)/.75);yy=VY+.6-(.62*min(1,s/.25))-.22*r**.6-.02*math.sin(i*1.9);zz=.635-.95*r**1.7;v.append((x+math.sin(i*2.3+j*.4)*.006,yy,zz))
VAL=mesh('val',v,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ns-1) for i in range(nx-1)],[VM],AF)
vv=[(x*1.02,y*1.02,0) for x,y in RAND];WATER=mesh('water',vv,[tuple(range(len(vv)))],[WM],ALTIJD,None,False)
PAD=[(-.35,-3.3),(-.2,-2.4),(-.15,-1.75),(0,-1.2),(-.4,-.8),(-.75,-.55),(-.9,-1.15),(-.95,-1.7),(-1,-2.3),(-1.4,-3.4),(-1.9,-4.6)]
# ---- planten
def set_(k,suf,minh=0):
    r=[]
    for m in haal(k,lambda o:o.endswith(suf)):
        lo,hi=maten(m)
        if hi[2]-lo[2]>=minh:r.append((m,lo,hi))
    print(k,len(r));return r
GR=set_('grass_medium_02',('_b','_c','_d','_e'));SH2=set_('shrub_02','LOD1');SH4=set_('shrub_04','LOD1');SH3=set_('shrub_03','LOD0');VAR=set_('fern_02',('_a','_b','_c','_d'));SH1=set_('shrub_01','LOD3');MAAG=set_('periwinkle_plant','LOD2');BOOM=set_('island_tree_02','02_LOD1')
def plant(st,x,y,h,col=AF,z=None):
    m,lo,hi=rnd.choice(st);k=h/(hi[2]-lo[2]);o=bpy.data.objects.new('plant',m);col.objects.link(o);o.scale=(k,)*3;o.rotation_euler=(0,0,rnd.uniform(0,6.28));o.location=(x,y,(hz(x,y) if z is None else z)-lo[2]*k*.9-.01);return o
def vrij(x,y,m=.15):
    if any(math.hypot(x-a,y-b)<.75 for a,b in PAD):return False
    if uit(DG,x,y)<m:return False
    if -4.8<x<0 and 1.2<y<4.8 or -3.9<x<-1.8 and y>4.6 or abs(x-VX)<.6 and 2<y<4.2:return False
    return True
def strooi(st,aantal,hmin,hmax,bij,col=AF):
    k=0
    for _ in range(aantal*12):
        if k>=aantal:break
        x,y=rnd.uniform(-9,9),rnd.uniform(-5.5,10)
        if vrij(x,y) and rnd.random()<bij(x,y):plant(st,x,y,rnd.uniform(hmin,hmax),col);k+=1
rf=lambda x,y:uit(DG,x,y)
vlek=lambda x,y,s:max(0,math.sin(x*.9+s)*math.cos(y*1.1-s*.7))
strooi(GR,6500,.2,.48,lambda x,y:1 if rf(x,y)<4 and y<6 else .25);strooi(SH3,260,.35,.7,lambda x,y:vlek(x,y,1)*(rf(x,y)<4));strooi(SH4,260,.3,.6,lambda x,y:vlek(x,y,3));strooi(VAR,110,.3,.55,lambda x,y:vlek(x,y,5)*(y>0));strooi(MAAG,420,.12,.25,lambda x,y:vlek(x,y,2)*(rf(x,y)<3));strooi(SH1,150,.5,1.0,lambda x,y:(y>2.5)*.7)
strooi(SH2,120,.9,1.9,lambda x,y:1 if y>4.5 or abs(x)>5.5 else 0)
for x,y,h in((-6.2,6.5,4.6),(3.6,6.4,3.9),(7.5,4.0,4.4),(-8.5,2.5,4.2),(.4,9.2,5),(-3.5,10,5.2),(8,9,5),(5.2,9.8,4.6)):plant(BOOM,x,y,h,ALTIJD)
strooi(SH2,60,.9,1.8,lambda x,y:1 if y>6.5 or abs(x)>7.5 else 0,BOUW)
# waterplanten: riet aan de rand en stengels onder water
for _ in range(80):
    q=RAND[rnd.choice([*range(20,34),*range(96,112),*range(126,143)])%l]*rnd.uniform(.84,.95);any(math.hypot(q[0]-a,q[1]-b)<.7 for a,b in PAD) or plant(GR,q[0],q[1],rnd.uniform(.5,.95),AF,-.35)
for _ in range(46):
    x,y=rnd.uniform(-2.3,2.3),rnd.uniform(-1.8,1.7)
    if rf(x,y)<-.45 and all(math.hypot(x-a,y-b)>.6 for a,b in PAD):plant(SH3 if rnd.random()<.6 else SH4,x,y,rnd.uniform(.3,.85),AF)
bl=bpy.data.materials.new('lelie');bl.use_nodes=True;bl.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.07,.16,.045,1);bl.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.35
LELIE=[]
for cx,cy in((-1.5,-.5),(1.5,.5)):
    for _ in range(9):
        r=rnd.uniform(.1,.19);x,y=cx+rnd.gauss(0,.36),cy+rnd.gauss(0,.28);h0=rnd.uniform(0,6);v=[(x,y,.012)]+[(x+math.cos(h0+t*.29)*r,y+math.sin(h0+t*.29)*r,.014+.01*math.sin(t*2)) for t in range(21)]
        LELIE.append(mesh('lelie',v,[(0,t,t+1) for t in range(1,21)],[bl],AF))
# ---- koi: een gestroomlijnd lijf met vinnen, dat buigt tijdens het zwemmen
def koimat(kl,seed):
    m=bpy.data.materials.new('koi');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;p=N['Principled BSDF'];p.inputs['Roughness'].default_value=.28;t=N.new('ShaderNodeTexNoise');t.noise_dimensions='4D';t.inputs['W'].default_value=seed;t.inputs['Scale'].default_value=5.5;t.inputs['Detail'].default_value=1.5;c=N.new('ShaderNodeTexCoord');L.new(c.outputs['Generated'],t.inputs['Vector']);r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.49;e[0].color=(*kl[0],1);e[1].position=.53;e[1].color=(*kl[1],1);L.new(t.outputs[0],r.inputs[0]);L.new(r.outputs[0],p.inputs['Base Color']);return m
WIT,ORJ,ZW=(.85,.8,.72),(.85,.19,.03),(.03,.03,.035)
KM=[koimat(k,i*3.1) for i,k in enumerate(((WIT,ORJ),(ORJ,(.9,.3,.05)),(WIT,ZW),(ZW,ORJ),(WIT,(.8,.12,.02))))]
NS,NR=60,28
prof=lambda s:(math.sin(math.pi*min(1,s*1.02)**.62)**.8*(1-s*.55)+.045*(1-s)) if s<1 else .02
def koi_basis():
    v=[];f=[]
    for i in range(NS):
        s=i/(NS-1);r=.105*prof(s)+.004
        for j in range(NR):
            h=j/NR*2*math.pi;v.append((.5-s,math.cos(h)*r*.72,math.sin(h)*r*(1.0 if math.sin(h)>0 else .92)))
    for i in range(NS-1):
        for j in range(NR):f.append((i*NR+j,i*NR+(j+1)%NR,(i+1)*NR+(j+1)%NR,(i+1)*NR+j))
    def vin(ps):
        b=len(v);v.extend(ps);f.append(tuple(range(b,b+len(ps))))
    vin([(-.42,0,.015),(-.55,0,.09),(-.70,0,.125),(-.62,0,.02),(-.68,0,-.11),(-.54,0,-.08),(-.42,0,-.015)])
    vin([(.14,0,.085),(.07,0,.15),(-.05,0,.12),(-.2,0,.062)])
    for q in(1,-1):vin([(.27,q*.055,-.04),(.2,q*.17,-.085),(.1,q*.16,-.09),(.17,q*.055,-.05)]);vin([(-.02,q*.045,-.06),(-.08,q*.1,-.11),(-.13,q*.08,-.1)])
    return np.array(v),f
KV,KF=koi_basis();KOI=[]
for i in range(11):
    me=bpy.data.meshes.new('koi');me.from_pydata([tuple(x) for x in KV],[],KF);me.materials.append(KM[i%5]);me.polygons.foreach_set('use_smooth',[True]*len(KF));o=bpy.data.objects.new('koi',me);AF.objects.link(o)
    KOI.append((o,rnd.uniform(.85,1.7),rnd.uniform(.5,.85),rnd.uniform(0,6.28),rnd.uniform(-.95,-.4),rnd.uniform(.34,.58),rnd.choice((1,1,1,-1)),rnd.uniform(-.4,.4),rnd.uniform(-.3,.3)))
CAMP=np.zeros(3)
def koi_zet(t):
    for o,ra,rb,f0,z,sch,ri,cx,cy in KOI:
        w=.42*ri;h=f0+w*t;x,y=cx+math.cos(h)*ra,cy+math.sin(h)*ra*rb;a=np.array([x,y])-CAMP[:2];e=np.hypot(*a)+1e-6;e2=max(e,1.25+.35*e/(1+e));x,y=CAMP[:2]+a/e*e2;dx,dy=-math.sin(h)*ri*ra,math.cos(h)*ri*ra*rb;o.location=(x,y,z+.06*math.sin(t*.8+f0));o.scale=(sch,)*3;o.rotation_euler=(0,0,math.atan2(dy,dx))
        k=KV.copy();s=.5-k[:,0];amp=.012+.085*np.clip(s,0,1.2)**2;k[:,1]+=amp*np.sin(s*5.2-t*7.5+f0)-.10*ri*s*s;o.data.vertices.foreach_set('co',k.astype(np.float32).ravel());o.data.update()
# ---- licht
def wereld(n,k,ster,draai):
    w=bpy.data.worlds.new(n);w.use_nodes=True;N=w.node_tree.nodes;L=w.node_tree.links;e=N.new('ShaderNodeTexEnvironment');e.image=bpy.data.images.load(glob.glob(AS+k+'/*.hdr')[0]);m=N.new('ShaderNodeMapping');m.inputs['Rotation'].default_value=(0,0,draai);c=N.new('ShaderNodeTexCoord');L.new(c.outputs['Generated'],m.inputs[0]);L.new(m.outputs[0],e.inputs[0]);L.new(e.outputs[0],N['Background'].inputs[0]);N['Background'].inputs[1].default_value=ster;return w
mesh_=0
for i in range(-9,10):blok(i*1.6-.01,i*1.6+1.6,11.2,11.4,-.5,3.1,TEGEL,ALTIJD)
for _ in range(420):
    x,y=rnd.uniform(-7,7),rnd.uniform(-5,6)
    if vrij(x,y,-9) and not -4.8<x<0:kei(x,y,rnd.choice((.04,.06,.09,.16)),BOUW,.3)
DAG=wereld('dag','kloofendal_48d_partly_cloudy_puresky',.55,2.4);AVOND=wereld('avond','belfast_sunset',.3,float(os.environ.get('DRAAI','-2.25')))
def zon(kl,st,rx,rz,col,hoek=.02):
    l=bpy.data.lights.new('zon','SUN');l.color=kl;l.energy=st;l.angle=hoek;o=bpy.data.objects.new('zon',l);o.rotation_euler=(rx,0,rz);col.objects.link(o)
zon((1,.95,.87),3.2,.85,.7,BOUW);zon((1,.62,.32),2.6,1.27,2.55,AF,.03)
LAMPEN=[]
for x,y,z in((1.62,2.0,-.2),(-2.6,1.2,.05),(3.1,.6,.25),(-4.2,4.9,.7),(3.9,3.2,.6)):
    l=bpy.data.lights.new('lamp','POINT');l.color=(1,.62,.28);l.energy=9;l.shadow_soft_size=.05;LAMPEN.append(l);o=bpy.data.objects.new('lamp',l);o.location=(x,y,z);o.visible_camera=o.visible_transmission=o.visible_glossy=False;AF.objects.link(o)
_l=bpy.data.lights.new('onder','AREA');_l.size=4;_l.energy=420;_l.color=(.95,1,.9);ONDER=bpy.data.objects.new('onder',_l);ONDER.location=(.4,.6,2.6);ONDER.visible_camera=ONDER.visible_transmission=ONDER.visible_glossy=False;ALTIJD.objects.link(ONDER)
# ---- camera: één lijn, zonder knip. (tijd, plek, kijkpunt)
ROUTE=[(0,(-6.4,-9.6,5.6),(0,.9,0)),(2.4,(-2.6,-7.0,2.7),(.2,.6,-.2)),(4.6,(-.35,-3.3,.62),(.45,1.4,-.35)),(6.0,(-.15,-1.75,-.12),(.7,1.8,-.35)),(7.4,(.0,-1.2,-.62),(.8,1.6,-.55)),(9.4,(-.75,-.55,-.66),(1.5,.9,-.5)),(11.0,(-.9,-1.15,-.3),(1.2,1.6,-.2)),(12.4,(-1.0,-2.3,.32),(.9,1.9,.25)),(14.5,(-1.9,-4.6,1.35),(.2,1.7,.35)),(16.5,(-2.6,-6.6,2.1),(0,1.8,.4))]
def lijn(t,k):
    T=[r[0] for r in ROUTE];t=min(max(t,T[0]),T[-1]);i=min(max(0,np.searchsorted(T,t)-1),len(T)-2);p=[np.array(r[k],float) for r in ROUTE]
    def rk(j):return (p[min(j+1,len(p)-1)]-p[max(j-1,0)])/(T[min(j+1,len(p)-1)]-T[max(j-1,0)])
    d=T[i+1]-T[i];u=(t-T[i])/d;return (2*u**3-3*u*u+1)*p[i]+(u**3-2*u*u+u)*d*rk(i)+(-2*u**3+3*u*u)*p[i+1]+(u**3-u*u)*d*rk(i+1)
cam=bpy.data.cameras.new('c');cam.lens=26;cam.clip_start=.02;CO=bpy.data.objects.new('c',cam);C.objects.link(CO);S.camera=CO
def peil(t):u=min(1,max(0,(t-2.2)/(6.6-2.2)));return -1.42+1.30*u*u*(3-2*u)
# ---- renderen, op de videokaart als die er is
def kaart():
    try:p=bpy.context.preferences.addons['cycles'].preferences
    except KeyError:return print('KAART processor')
    for soort in ('OPTIX','CUDA','HIP','ONEAPI','METAL'):
        try:p.compute_device_type=soort;p.get_devices()
        except TypeError:continue
        d=[x for x in p.devices if x.type==soort]
        if d:
            for x in p.devices:x.use=x.type==soort
            S.cycles.device='GPU';return print('KAART',soort,[x.name for x in d],flush=True)
    print('KAART processor',flush=True)
R=S.render;R.engine='CYCLES';R.resolution_x=B;R.resolution_y=H;K=S.cycles;K.samples=SPP;kaart();K.use_adaptive_sampling=True;K.adaptive_threshold=.04;K.use_denoising=True;K.max_bounces=7;K.transmission_bounces=6;K.transparent_max_bounces=14;K.diffuse_bounces=2;K.glossy_bounces=3;K.caustics_reflective=K.caustics_refractive=False;K.sample_clamp_indirect=4
R.use_persistent_data=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
VL=S.view_layers[0];VL.use_pass_z=True
I=R.image_settings
try:I.media_type='MULTI_LAYER_IMAGE'
except Exception as e:print(e)
I.file_format='OPEN_EXR_MULTILAYER';I.color_depth='16';I.exr_codec='DWAA'
import json
for t in TIJD:
    q=time.time();t=float(t)
    if os.path.exists(f'{UIT}/{t:07.3f}.json'):continue
    # de lampen gaan pas aan bij het bovenkomen; onder water gaven ze een gele vlek
    for l in LAMPEN:l.energy=9*min(1,max(0,(t-11.6)/.8))
    af=t>6.75;w=peil(t);p,k=lijn(t,1),lijn(t,2)
    CAMP[:]=p;CO.location=p;CO.rotation_euler=(Vector(k)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    for c,x in((BOUW,not af),(AF,af)):c.hide_render=not x
    ONDER.hide_render=not(6.75<t and w>p[2]+.05)
    S.world=AVOND if af else DAG;S.view_settings.exposure=.35 if af else .1
    WATER.location.z=w;WATER.hide_render=t<2.2;WT.inputs['W'].default_value=t*.55;VMP.inputs['Location'].default_value=(0,0,t*1.9);koi_zet(t)
    R.filepath=f'{UIT}/{t:07.3f}.exr';bpy.ops.render.render(write_still=True)
    M=CO.matrix_world if 0 else Vector(k)-Vector(p)
    json.dump(dict(t=t,peil=w,cam=list(map(float,p)),kijk=list(map(float,k)),af=bool(af)),open(f'{UIT}/{t:07.3f}.json','w'))
    print('KLAAR',round(t,3),'sec',round(time.time()-q,1),flush=True)
