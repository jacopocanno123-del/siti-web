# fotogrammi render -> webp ritagliati sul contenuto + posizioni; stessa correzione colore per tutti
import os,sys,json
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np
S='/tmp/claude-0/s/784014492903/scratchpad/bl/'; P='/home/user/siti-web/iphone-concept/'
dati={}
def uno(a):
    fmt,k,larg,q=a; x=Image.open(f'{S}{"fl2" if fmt=="largo" else "fa2"}/{k:02d}.png'); v=np.asarray(x.convert('RGBA'),float)/255; c=v[...,:3]*v[...,3:]
    if fmt=='alto': # striscia di destra (schermi più larghi), unita con una dissolvenza di 44 px
        z=np.asarray(Image.open(f'{S}fas/{k:02d}.png').convert('RGBA'),float)/255; z=z[...,:3]*z[...,3:]; H=min(len(z),len(c)); i=998-z.shape[1]; o=np.zeros((H,998,3)); o[:,:860]=c[:H]; p=np.clip((np.arange(860)-i-8)/44,0,1)[i:,None]; o[:,i:860]=c[:H,i:]*(1-p)+z[:H,:860-i]*p; o[:,860:]=z[:H,860-i:]; c=o
    m=None; l=(c@np.array([.2126,.7152,.0722]))[...,None]
    c=l+(c-l)*1.14; c=np.clip(c,0,1); c=c*.82+(c*c*(3-2*c))*.18; c=np.clip(c,0,1)
    m=c.max(2)>.012; ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]
    H,W=m.shape; x0,x1,y0,y1=max(0,xs[0]-3),min(W,xs[-1]+4),max(0,ys[0]-3),min(H,ys[-1]+4)
    i=Image.fromarray((c[y0:y1,x0:x1]*255+.5).astype('uint8')); d=f'{P}public/filmato/{fmt}'; os.makedirs(d,exist_ok=True); i.save(f'{d}/{k:02d}.webp',quality=q,method=6)
    return k,[round(float(n),5) for n in (x0/W,y0/H,(x1-x0)/W,(y1-y0)/H)]
for fmt,larg,q in (('largo',1920,84),('alto',860,82)):
    ks=[k for k in range(60) if os.path.exists(f'{S}{"fl2" if fmt=="largo" else "fa2"}/{k:02d}.png')]
    with ThreadPoolExecutor(3) as ex: r=dict(ex.map(uno,[(fmt,k,larg,q) for k in ks]))
    # se manca qualche fotogramma (solo in prova) si ripete il più vicino
    dati[fmt]=[r.get(k) for k in range(60)]
    print(fmt,len(ks),sum(os.path.getsize(f'{P}public/filmato/{fmt}/{k:02d}.webp') for k in ks)//1024,'KB')
open(P+'src/filmato-dati.js','w').write('// generato: riquadro occupato da ogni fotogramma (x, y, larghezza, altezza in frazioni)\nexport default '+json.dumps(dati,separators=(',',':'))+';\n')
