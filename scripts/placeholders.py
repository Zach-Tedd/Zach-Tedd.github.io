import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFilter
W,H=1600,1000
INK=(14,13,12); PAPER=(236,232,224); ACC=(231,111,61)
rng=np.random.default_rng(7)
def noise(sc,seed):
    r=np.random.default_rng(seed); small=r.random((int(H/sc)+2,int(W/sc)+2))
    im=Image.fromarray((small*255).astype('uint8')).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(sc/3))
    return np.asarray(im)/255.0
def grain(im,a=10):
    arr=np.asarray(im).astype(np.int16)+rng.normal(0,a,(H,W,1)).astype(np.int16)
    return Image.fromarray(np.clip(arr,0,255).astype('uint8'))
def save(im,name): grain(im).save(f'photos/{name}.jpg',quality=88)

# heat: thermal field
n=noise(160,1)*0.6+noise(60,2)*0.4
yy,xx=np.mgrid[0:H,0:W]; hot=np.exp(-(((xx-1050)/260)**2+((yy-520)/200)**2))
v=np.clip(n*0.55+hot*0.75,0,1)
stops=np.array([[10,8,30],[70,20,90],[190,50,60],[245,140,40],[255,235,170]])/255
idx=v*(len(stops)-1); i0=np.floor(idx).astype(int).clip(0,len(stops)-2); t=(idx-i0)[...,None]
rgb=(stops[i0]*(1-t)+stops[i0+1]*t)*255
im=Image.fromarray(rgb.astype('uint8')); d=ImageDraw.Draw(im)
for x in range(0,W,80): d.line([(x,0),(x,H)],fill=(255,255,255,),width=1)
for y in range(0,H,80): d.line([(0,y),(W,y)],fill=(255,255,255),width=1)
im=Image.blend(Image.fromarray(rgb.astype('uint8')),im,0.12); d=ImageDraw.Draw(im)
d.rectangle([840,330,1270,720],outline=(255,255,255),width=4)
save(im,'ph-douse')

# bench: grid of runs
im=Image.new('RGB',(W,H),INK); d=ImageDraw.Draw(im); r=random.Random(3)
cols,rows=16,10; cw,ch=W/cols,H/rows
for i in range(cols):
    for j in range(rows):
        x,y=i*cw+8,j*ch+8; c=(40,38,35)
        if r.random()<0.55: c=(70,68,62)
        if r.random()<0.12: c=ACC
        d.rounded_rectangle([x,y,x+cw-16,y+ch-16],radius=10,fill=c)
save(im,'ph-bench')

# planner: day timeline
im=Image.new('RGB',(W,H),PAPER); d=ImageDraw.Draw(im); r=random.Random(5)
for k in range(14):
    y=60+k*66; d.line([(80,y),(W-80,y)],fill=(210,205,196),width=2)
x=80
for k in range(9):
    w=r.randint(90,260); y=60+r.randint(0,12)*66+8
    d.rounded_rectangle([x,y,x+w,y+50],radius=25,fill=[INK,ACC,(120,116,108)][k%3]); x+=w+r.randint(20,80)
    if x>W-300: x=120+r.randint(0,200)
d.line([(900,40),(900,H-40)],fill=ACC,width=4); d.ellipse([888,28,912,52],fill=ACC)
save(im,'ph-planner')

# contour map
v=noise(220,11)*0.7+noise(90,12)*0.3
im=Image.new('RGB',(W,H),(214,222,200)); arr=np.asarray(im).copy()
greens=v>0.55; arr[greens]=(150,170,120)
lines=(np.abs((v*22)%1-0.5)<0.035); arr[lines]=(90,70,40)
im=Image.fromarray(arr); d=ImageDraw.Draw(im)
for k in range(5): 
    x,y=random.Random(k).randint(100,1300),random.Random(k+9).randint(100,750)
    d.rectangle([x,y,x+180,y+130],outline=ACC,width=4)
save(im,'ph-contour')

# spectrogram
def spect(name,seed,accent):
    v=noise(30,seed)*0.5+noise(8,seed+1)*0.5
    band=np.exp(-((yy-np.sin(xx/140+seed)*120-H*0.55)/90)**2)
    s=np.clip(v*0.5+band*0.7-(yy/H)*0.15,0,1)
    rgb=np.stack([s*accent[0],s*accent[1],s*accent[2]],-1)+np.array(INK)*(1-s[...,None])
    save(Image.fromarray(np.clip(rgb,0,255).astype('uint8')),name)
spect('ph-ecoguard',21,(120,220,140)); spect('ph-audio',31,(240,170,90))

# ecg
im=Image.new('RGB',(W,H),(250,236,232)); d=ImageDraw.Draw(im)
for x in range(0,W,40): d.line([(x,0),(x,H)],fill=(240,200,195) if x%200 else (225,160,155),width=1)
for y in range(0,H,40): d.line([(0,y),(W,y)],fill=(240,200,195) if y%200 else (225,160,155),width=1)
for base in (300,560,820):
    pts=[]
    for x in range(0,W,3):
        p=(x%260)/260; y=0
        if 0.30<p<0.34: y=-25*math.sin((p-0.30)/0.04*math.pi)
        if 0.40<p<0.42: y=30
        if 0.42<p<0.45: y=-170*math.sin((p-0.42)/0.03*math.pi)
        if 0.45<p<0.47: y=40
        if 0.58<p<0.68: y=-35*math.sin((p-0.58)/0.10*math.pi)
        pts.append((x,base+y))
    d.line(pts,fill=(30,20,20),width=4)
save(im,'ph-ecg')

# dryer: decay curves + sensor dots
im=Image.new('RGB',(W,H),(40,34,26)); d=ImageDraw.Draw(im)
for k in range(7):
    pts=[(x,200+k*25+520*math.exp(-x/(380+k*70))) for x in range(80,W-80,6)]
    pts=[(x,H-y+160) for x,y in pts]
    d.line(pts,fill=(230,190,90) if k==3 else (150,120,70),width=5 if k==3 else 2)
for k in range(12):
    x,y=120+k*120,140; d.ellipse([x-14,y-14,x+14,y+14],fill=ACC if k%4==0 else (200,170,110))
save(im,'ph-dryer')

# road
im=Image.new('RGB',(W,H),(30,30,34)); d=ImageDraw.Draw(im)
d.polygon([(0,H),(W,H),(W*0.56,H*0.38),(W*0.44,H*0.38)],fill=(55,55,60))
for k in range(12):
    t0=k/12; t1=(k+0.5)/12
    def p(t): return H*0.38+(H*0.62)*t**1.8
    y0,y1=p(t0),p(t1); w0,w1=4+30*t0,4+30*t1
    d.polygon([(W/2-w0/2,y0),(W/2+w0/2,y0),(W/2+w1/2,y1),(W/2-w1/2,y1)],fill=(240,200,60))
for k in range(9):
    a=-0.9+k*0.225; d.line([(W/2,H*0.95),(W/2+math.sin(a)*900,H*0.95-math.cos(a)*560)],fill=(231,111,61),width=2)
save(im,'ph-road')

# flow: automation nodes
im=Image.new('RGB',(W,H),PAPER); d=ImageDraw.Draw(im)
nodes=[(220,500),(560,300),(560,700),(920,500),(1260,300),(1260,700)]
for a,b in [(0,1),(0,2),(1,3),(2,3),(3,4),(3,5)]:
    (x1,y1),(x2,y2)=nodes[a],nodes[b]; d.line([(x1,y1),((x1+x2)/2,y1),((x1+x2)/2,y2),(x2,y2)],fill=(120,116,108),width=4)
for i,(x,y) in enumerate(nodes):
    d.rounded_rectangle([x-110,y-60,x+110,y+60],radius=22,fill=ACC if i==3 else INK)
save(im,'ph-flow')
print('ok')
