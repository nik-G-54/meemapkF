"""Create the project's original transparent looping stickers. Requires Pillow only to regenerate."""
from pathlib import Path
import math
from PIL import Image, ImageDraw
out=Path(__file__).resolve().parent.parent/'assets'/'gifs'
out.mkdir(parents=True,exist_ok=True)
palette=[(0,0,0),(255,218,69),(255,154,52),(255,88,115),(255,162,197),(250,250,245),(68,217,173),(84,172,255),(156,118,255),(32,57,55),(255,242,168)]
flat=[v for rgb in palette for v in rgb]+[0]*(768-len(palette)*3)
N=12
def star(draw,x,y,r,color,inner=.42):
    points=[(x+math.cos(i*math.pi/5-math.pi/2)*r*(1 if i%2==0 else inner),y+math.sin(i*math.pi/5-math.pi/2)*r*(1 if i%2==0 else inner)) for i in range(10)]
    draw.polygon(points,fill=color)
def heart(draw,cx,cy,r,color):
    pts=[]
    for i in range(81):
        t=2*math.pi*i/80
        x=16*math.sin(t)**3
        y=13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)
        pts.append((cx+x*r/18,cy-y*r/18))
    draw.polygon(pts,fill=color)
def frame(name,i):
    im=Image.new('P',(144,144),0);im.putpalette(flat);d=ImageDraw.Draw(im)
    t=i/N;wave=(1+math.sin(t*math.tau))/2
    if name=='heart':
        r=48+wave*13
        heart(d,72,74,r,3);heart(d,72,73,r*.72,4)
        star(d,33,37,10+wave*4,5);star(d,112,92,8+wave*4,5)
    elif name=='sparkle':
        for j,(x,y,r) in enumerate([(70,72,49),(27,32,17),(115,30,15),(117,116,12),(28,110,13)]):
            star(d,x,y,r*(.72+.28*math.sin(t*math.tau+j*1.6)**2),1 if j==0 else 10)
        star(d,70,72,18+wave*4,5)
    elif name=='celebrate':
        d.polygon([(24,114),(65,35),(108,99)],fill=2);d.line([(24,114),(108,99)],fill=1,width=5)
        for j in range(12):
            a=j*2.39996;rr=32+((t*46+j*6)%41)
            x=73+math.cos(a)*rr;y=62+math.sin(a)*rr
            if 8<x<136 and 8<y<136:
                d.rounded_rectangle((x-4,y-7,x+4,y+7),radius=2,fill=[3,6,7,8,1][j%5])
    elif name=='thumb-up':
        y=round(8*math.sin(t*math.tau));d.rounded_rectangle((32,64+y,53,116+y),radius=7,fill=7)
        d.rounded_rectangle((49,62+y,113,108+y),radius=14,fill=1)
        d.rounded_rectangle((60,29+y,79,80+y),radius=9,fill=1)
        star(d,108,28,12+wave*4,10)
    elif name=='laugh':
        y=round(5*math.sin(t*math.tau));d.ellipse((20,17+y,124,121+y),fill=1)
        d.arc((42,44+y,61,63+y),180,360,fill=9,width=5);d.arc((83,44+y,102,63+y),180,360,fill=9,width=5)
        d.rounded_rectangle((48,72+y,96,99+y),radius=12,fill=9);d.rectangle((54,74+y,90,82+y),fill=5)
        d.ellipse((23,68+y,36,87+y),fill=7);d.ellipse((108,68+y,121,87+y),fill=7)
    return im
for name in ['heart','sparkle','celebrate','thumb-up','laugh']:
    frames=[frame(name,i) for i in range(N)]
    frames[0].save(out/(name+'.gif'),save_all=True,append_images=frames[1:],duration=90,loop=0,transparency=0,disposal=2,optimize=False)
