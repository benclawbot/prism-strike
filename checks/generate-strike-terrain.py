"""Bake original, repeating aerial relief maps for the campaign. No external imagery."""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image,ImageDraw
D=Path(__file__).resolve().parents[1]/'dist'
w,h=640,888
Y,X=np.mgrid[:h,:w]; x=X/w;y=Y/h
def terrain(name,seed):
 rng=np.random.default_rng(seed)
 def noise(k,ky=None):
  ky=ky or int(k*h/w); ar=rng.random((ky,k))
  return np.clip(map_coordinates(ar,[y*ky,x*k],order=3,mode='grid-wrap'),0,1)
 a,b,c,f=noise(3),noise(8),noise(24),noise(72)
 n=.48*a+.29*b+.15*c+.08*f
 grain=rng.normal(0,1.2,(h,w))
 def rgb(s):return np.array(list(bytes.fromhex(s)),float)
 def mix(i,j,t):
  if isinstance(i,str):i=rgb(i)
  if isinstance(j,str):j=rgb(j)
  return i+(j-i)*np.clip(t,0,1)[:,:,None]
 def light(v,k):return np.clip(k*(np.roll(v,2,axis=1)-v+.7*(np.roll(v,2,axis=0)-v)),-28,28)
 if name in ['arctic','glacier']:
  if name=='arctic':
   # Periodic Voronoi pack ice with fissures exposing a deep blue sea.
   best=np.full((h,w),10.);second=best.copy()
   for px,py in rng.random((52,2)):
    dx=abs((x+(b-.5)*.05-px+.5)%1-.5);dy=abs((y+(c-.5)*.03-py+.5)%1-.5)*1.39
    dd=np.hypot(dx,dy);second=np.minimum(second,np.maximum(best,dd));best=np.minimum(best,dd)
   v=second-best; cover=np.clip((v-.010)*100,0,1)*np.clip((n-.33)*17,0,1)
   col=mix(mix('18384a','45778b',b),mix('7090a0','b4ccd0',c*.45+n*.75),cover);e=cover+.1*f
  else:
   ribs=np.sin(2*np.pi*(5*x-2*y+(a-.5)*.75+(c-.5)*.09))
   e=.42+.44*ribs+.23*b+.14*f; col=mix('33526a','bad1d3',e);col=mix(col,'315467',np.maximum(0,np.cos(2*np.pi*(20*x-6*y+a*2+b*.8))-.62)*.9)
 elif name=='desert':
  wave=2*np.pi*(4*x-3*y+.72*a+.2*b);ridge=(.5+.5*np.cos(wave))**2
  e=ridge+.45*n;col=mix('835536','dda36c',ridge*.56+n*.54)
  col+=np.sin(wave*10+f*2)[:,:,None]*2.2
 elif name in ['night-city','shipyard']:
  port=name=='shipyard'; angle=(x*4+y*2)%1; lane=(x-y*2)%1; district=np.minimum(np.minimum(angle,1-angle)*45,np.minimum(lane,1-lane)*35)
  wet=(np.sin(2*np.pi*(x-y+.12*a))>.38) if port else (np.sin(2*np.pi*(x-y+.10*b))>.9)
  col=mix('172c39' if port else '101c31','395565' if port else '273753',n)
  district=np.clip(district,0,1);col=mix(col,'49535d' if port else '3e4254',district*.48*(~wet));e=n*.1
  # Extruded building blocks, windows, piers and gantry cranes.
  pic=Image.fromarray(np.uint8(np.clip(col,0,255)));p=ImageDraw.Draw(pic)
  for i in range(500):
   xx,yy=rng.integers(w),rng.integers(h);bw=int(rng.integers(4,15));bh=int(rng.integers(8,31))
   if wet[yy,xx] or district[yy,xx]<.72 or xx+bw+4>=w or yy+bh+5>=h:continue
   p.rectangle((xx+3,yy+4,xx+bw+3,yy+bh+4),fill='#101d2a')
   p.rectangle((xx,yy,xx+bw,yy+bh),fill=rng.choice(['#334459','#3f5061','#495262'] if not port else ['#86594f','#566f70','#647c87']))
   p.line((xx,yy,xx+bw,yy),fill='#8b8e88' if port else '#717b8b')
   for j in range(yy+2,yy+bh-1,5):p.point((xx+1,j),fill='#d2ad72')
  col=np.array(pic,float)
 elif name=='volcanic':
  e=n+.13*np.sin((x*2+y)*2*np.pi)
  vein=np.exp(-abs(e-.52)*120);flow=np.exp(-abs(e-.52)*27)
  col=mix('292936','675454',n);col=mix(col,'a7482c',flow*.80);col=mix(col,'ffae5e',vein*.94)
 elif name=='atoll':
  d=np.abs(n-.51); e=np.exp(-d*23)
  col=mix('154b62','47999d',np.exp(-d*10));col=mix(col,'d2c6a5',np.clip((e-.69)*5,0,1)); col=mix(col,'698870',np.clip((e-.83)*7,0,1))
 elif name=='monsoon':
  theta=2*np.pi;bb=np.sin(theta*(x+y))+np.cos(theta*(2*y-x));rr=np.maximum(0,.50+.5*np.sin(bb*4+a*6+b*2))**3
  e=.50*n+.38*rr;col=mix('1b3849','71848c',e);col=mix(col,'9babb0',rr*c*.24)
 elif name=='aurora':
  e=.45*n+.23*np.cos(2*np.pi*(2*x+y+.4*b));col=mix('172840','6b8192',e)
  ribbon=np.exp(-abs(np.sin(2*np.pi*(2*x+y*.99+.58*a+.12*b)))*7)
  col=mix(col,'58aa99',ribbon*(.2+.5*n))
 else:
  # Ancient crater field; periodic toroidal distance makes seamless lunar ground.
  e=n*.48
  for j in range(58):
   px,py=rng.random(2);r=rng.uniform(.012,.125)**1.13
   d=np.hypot(abs((x-px+.5)%1-.5),1.387*abs((y-py+.5)%1-.5))/r
   e=e+.27*np.exp(-((d-1)/.13)**2)-.24*np.exp(-(d/.78)**4)
  col=mix('272338','8d788a',e+.10)
 col+= (light(e,115)+grain)[:,:,None]
 pic=Image.fromarray(np.uint8(np.clip(col,0,255)))
 # Ground-scale scenery, cut into the map rather than painted across combatants.
 draw=ImageDraw.Draw(pic,'RGBA')
 if name in ('shipyard','desert','arctic','night-city','glacier'):
  for j in range(5):
   for tries in range(150):
    cx,cy=rng.integers(42,w-42),rng.integers(45,h-45)
    if name not in ['shipyard','night-city'] or not wet[cy,cx]:break
   angle=rng.uniform(-.55,.55)
   def xy(aa,bb):return (cx+aa*np.cos(angle)-bb*np.sin(angle),cy+aa*np.sin(angle)+bb*np.cos(angle))
   def rect(x,y,a,b,color):draw.polygon([xy(x,y),xy(a,y),xy(a,b),xy(x,b)],fill=color)
   def line(pts,color,width=1):draw.line([xy(a,b) for a,b in pts],fill=color,width=width)
   if name=='shipyard':
    rect(-22,-7,26,8,(103,112,111,250));rect(-22,-7,26,-6,(188,189,161,210))
    for i in range(8):
     rect(-18+i*5,-4,-15+i*5,2,rng.choice(['#9b6a58','#798d8a','#a89b75']))
    # Twin gantry legs, supported cross beam, angled boom and its shadow.
    for a in [-12,5]:
     line([(a+4,8),(a+8,17),(a+26,14)],(32,45,58,135),2)
     line([(a,6),(a+1,-7),(a+19,-18)],(210,166,98,255),2)
     line([(a+3,-4),(a+19,-18),(a+17,-11),(a+5,-2)],(147,122,85,240))
   else:
    rect(-13,-9,14,10,(77,87,91,172));rect(-10,-5,1,8,(147,148,140,248));line([(-10,-5),(1,-5)],(200,200,180,255),2)
    rect(3,-6,10,2,(99,118,129,255))
    ax,ay=xy(7,-2);draw.ellipse((ax-3,ay-3,ax+3,ay+3),fill=(199,201,190,255),outline=(99,111,120,255))
    line([(-11,7),(-24,15),(-31,16)],(116,122,121,196),2)
    line([(3,5),(6,4),(10,9)],(47,62,73,125),2);line([(2,7),(2,-4)],(172,172,157,255))
 pic.save(D/f'strike-zone-{name}.webp',quality=84,method=5)
for seed,name in enumerate('arctic desert night-city volcanic monsoon atoll glacier shipyard aurora eclipse'.split(),51): terrain(name,seed)
