# Draai vanuit de hoofdmap: python3 scripts/tuinfilm/volg.py (nodig: opencv-python, numpy)
# volgt een vast punt in de tuin door de filmbeelden (LK + RANSAC), zodat een lijst daar blijft staan
import cv2,json,numpy as np
D='public/tuinfilm/%03d.webp'
# naam: anker, van, tot, zoekvlak (x0,y0,x1,y1), voet (x,y) en breedte, alles in delen van het beeld
P=[(512,504,527,(.2,.15,.95,.85),(.62,.93),.27),
   (670,640,686,(0,.12,.62,.5),(.27,.46),.27),
   (830,806,852,(.05,.15,.95,.62),(.42,.6),.36),
   (951,934,972,(.05,.2,.95,.98),(.34,.93),.25)]
uit=[]
for anker,a,b,v,voet,br in P:
    L=lambda f:cv2.cvtColor(cv2.imread(D%f),cv2.COLOR_BGR2GRAY)
    g0=L(anker);h,w=g0.shape
    M={anker:np.eye(3)};fout=0
    for r in (1,-1):
        vorig=g0;T=np.eye(3)
        for f in range(anker+r,(b if r>0 else a)+r,r):
            nu=L(f)
            q=np.array([[v[0]*w,v[1]*h],[v[2]*w,v[1]*h],[v[2]*w,v[3]*h],[v[0]*w,v[3]*h]],np.float32)
            q=cv2.transform(q[None],T[:2])[0];mask=np.zeros_like(vorig);cv2.fillPoly(mask,[q.astype(int)],255)
            p=cv2.goodFeaturesToTrack(vorig,500,.01,6,mask=mask)
            n,s,_=cv2.calcOpticalFlowPyrLK(vorig,nu,p,None,winSize=(21,21),maxLevel=3)
            t,_,_=cv2.calcOpticalFlowPyrLK(nu,vorig,n,None,winSize=(21,21),maxLevel=3)
            ok=(s[:,0]==1)&(np.abs(t-p).max(axis=(1,2))<.7)
            A,inl=cv2.estimateAffinePartial2D(p[ok],n[ok],ransacReprojThreshold=1.5)
            T=np.vstack([A,[0,0,1]])@T;M[f]=T;vorig=nu;fout=max(fout,1-inl.mean())
    pad=[]
    for f in range(a,b+1):
        T=M[f];x,y=(T@[voet[0]*w,voet[1]*h,1])[:2];k=np.hypot(T[0,0],T[1,0]);pad.append([x/w,y/h,br*k])
    pad=np.array(pad);k=np.array([1,2,3,2,1.])/9
    glad=np.stack([np.convolve(np.pad(pad[:,i],2,mode='reflect',reflect_type='odd'),k,'valid') for i in range(3)],1)
    uit.append({'van':a,'pad':[[round(float(c),4) for c in r] for r in glad]})
    print(anker,'max uitval %.2f'%fout,glad[0].round(3),glad[anker-a].round(3),glad[-1].round(3))
json.dump(uit,open('src/components/tuinfilm/lijsten.json','w'),separators=(',',':'))
