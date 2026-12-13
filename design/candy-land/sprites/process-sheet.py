import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); a = np.array(im).astype(int)
bg = np.median(np.concatenate([a[:20].reshape(-1,3), a[-20:].reshape(-1,3)]),axis=0)
d = np.abs(a-bg).sum(2)
r=a/np.maximum(a.sum(2,keepdims=True),1); br=a.sum(2)/bg.sum()
shadow=(np.abs(r-bg/bg.sum()).sum(2)<0.06)&(br<0.95)&(br>0.35)
fg = (d>60)&~shadow
fg = ndi.binary_closing(fg, iterations=2)
fg = ndi.binary_fill_holes(fg)
# drop soft shadow: dark but near-bg hue handled by black outline; keep
fg = ndi.binary_opening(fg, iterations=2)
cols = fg.any(0)
lab, n = ndi.label(ndi.binary_dilation(fg, iterations=12)); lab=lab*fg
objs = ndi.find_objects(lab)
order=sorted(range(len(objs)),key=lambda k:objs[k][1].start)
names = ['gumball_lolly','cupcake','swirl_lolly','tree','gingerbread_house']

print(bg, len(objs))
res=[]
for nm,i in zip(names,order):
    s=objs[i]
    sub = fg[s] & (lab[s]==i+1); rgb = a[s].astype(np.uint8)
    h,w = sub.shape
    # target height in px
    th = {'gumball_lolly':56,'cupcake':32,'swirl_lolly':56,'tree':36,'gingerbread_house':56}[nm]
    tw = max(1,round(w*th/h))
    alpha = Image.fromarray((sub*255).astype(np.uint8)).resize((tw,th),Image.BOX)
    col = Image.fromarray(rgb).resize((tw,th),Image.BOX)
    al = np.array(alpha)>127
    c = np.array(col)
    arr = np.zeros((th+2,tw+2,4),np.uint8)
    arr[1:-1,1:-1,:3]=c; arr[1:-1,1:-1,3]=al*255
    img = Image.fromarray(arr)
    # palette quantize (16 colors) on opaque pixels
    q = Image.fromarray(arr[:,:,:3]).quantize(16, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    qa = np.array(q); m = arr[:,:,3]>0
    # outline black
    ol = ndi.binary_dilation(m, structure=np.ones((3,3)))&~m
    outa = np.zeros_like(arr); outa[m,:3]=qa[m]; outa[m,3]=255
    outa[ol]=[0,0,0,255]
    Image.fromarray(outa).save(f'{out}/{nm}.png'); res.append((nm,outa))
# sheet at 6x on grey checker
W=sum(r.shape[1] for _,r in res)+10*(len(res)+1); H=max(r.shape[0] for _,r in res)+20
sh=np.full((H,W,4),(120,200,235,255),np.uint8); x=10
for _,r in res:
    y=H-10-r.shape[0]; sub=sh[y:y+r.shape[0],x:x+r.shape[1]]
    m=r[:,:,3:]>0; sub[:]=np.where(m,r,sub); x+=r.shape[1]+10
Image.fromarray(sh).resize((W*6,H*6),Image.NEAREST).save(f'{out}/sheet.png')
