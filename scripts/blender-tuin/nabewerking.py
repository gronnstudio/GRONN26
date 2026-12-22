# gebruik: nabewerking.py <map met exr> <uitmap>
# nabewerking: waternevel op diepte, waterlijn, lichtstralen en kleur
import OpenEXR,numpy as np,json,glob,sys,os,cv2
from multiprocessing import Pool
IN,UIT=sys.argv[1:3];os.makedirs(UIT,exist_ok=True)
def doe(f):
    p={k:v for q in OpenEXR.File(f).parts for k,v in q.channels.items()};key=lambda s:[k for k in p if k.endswith(s)]
    c=[k for k in p if 'Combined' in k];k=c[0];im=p[k].pixels
    if im.ndim==2:im=np.dstack([p[k.rsplit('.',1)[0]+'.'+q].pixels for q in 'RGB'])
    im=im[...,:3].astype(np.float32);z=[p[k].pixels for k in p if 'Depth.Z' in k][0].astype(np.float32);z=z[...,0] if z.ndim==3 else z
    j=json.load(open(f[:-3]+'json'));H,B=z.shape;cam=np.array(j['cam']);k=np.array(j['kijk'])-cam;k/=np.linalg.norm(k);r=np.cross(k,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,k)
    h=18/26*min(1,B/H);X,Y=np.meshgrid(np.linspace(-h,h,B),np.linspace(h,-h,H)*H/B);d=k+X[...,None]*r+Y[...,None]*u
    w=j['peil'];on=np.clip((w+.003*np.sin(X*7+j['t']*2)+.002*np.sin(X*17-j['t']*3)-(cam[2]+d[...,2]*.16))/.006+.5,0,1).astype(np.float32)
    if on.max()>0:
        z=np.minimum(z,60);stijg=np.maximum(d[...,2],1e-4);pad=np.where(d[...,2]>0,np.minimum(z,(w-cam[2])/stijg if w>cam[2] else 0),z).clip(0)
        licht=np.array([.045,.105,.075] if j['af'] else [.10,.13,.085],np.float32)*(1+1.1*np.clip(d[...,2:3]+.15,-.5,1))
        q=np.arctan2(X-.25,Y+1.6);straal=sum(np.sin(q*f+j['t']*s+o) for f,s,o in((21,.35,0),(37,-.28,2),(58,.2,4)))/3;licht=licht*(1+.45*np.clip(straal,0,1)*np.clip(Y/.6+.6,0,1))[...,None]
        T=np.exp(-pad[...,None]*np.array([.42,.17,.25],np.float32)*(1+12*np.exp(-((j['t']-6.75)/.32)**2)));onder=im*T*np.array([.85,1.05,.92])*1.25+licht*(1-T)
        lijn=np.exp(-((on-.5)/.28)**2)*(on>0.02)*(on<.98)
        im=im*(1-on[...,None])+onder*on[...,None];im=im*(1-.35*lijn[...,None])
    im=im*(np.array([2.1,1.85,1.55],np.float32)*(1-on[...,None])+1.5*on[...,None] if j['af'] else 1.15)
    gl=cv2.GaussianBlur(cv2.resize(np.clip(im-1,0,6),(B//4,H//4),interpolation=3),(0,0),max(B,H)/160);im+=.12*cv2.resize(gl,(B,H))
    im=np.clip(im*(2.51*im+.03)/(im*(2.43*im+.59)+.14),0,1)**(1/2.2)
    rand=((X/h)**2+(Y/h)**2)/max(1,(H/B)**2);im=im*(1-.16*rand[...,None]);cv2.imwrite(f'{UIT}/{os.path.basename(f)[:-4]}.jpg',(np.clip(im,0,1)[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,95])
if __name__=='__main__':
    with Pool(4) as p:p.map(doe,sorted(glob.glob(IN+'/*.exr')))
