"""Generate seamless, hand-directed original archipelago and cloud atlases."""
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt
from PIL import Image,ImageDraw
from pathlib import Path
rng=np.random.default_rng(194109)
w,h=832,1152
Y,X=np.mgrid[:h,:w];x=X/w;y=Y/h
def noise(radius):
 a=gaussian_filter(rng.normal(size=(h,w)),radius,mode='wrap')
 return (a-a.mean())/a.std()
N=[noise(r) for r in (46,20,9,4,1.6,.55)]
def delta(a,c):return (a-c+.5)%1-.5
form=np.zeros((h,w))
for cx,cy,rx,ry,amp,ang in [( .14,.14,.15,.21,1.3,.4),(.18,.31,.075,.11,1.1,.0),(.06,.58,.11,.26,1.36,-.35),(.74,.69,.11,.17,1.38,-.6),(.806,.83,.071,.082,1.,-.2),(.87,.11,.09,.12,1.19,.5),(.50,.89,.041,.068,.94,-.3),(.34,.47,.032,.038,.99,-.1),(.69,.32,.025,.045,1.02,.3)]:
 dx=delta(x,cx);dy=delta(y,cy);ax=dx*np.cos(ang)+dy*np.sin(ang);ay=-dx*np.sin(ang)+dy*np.cos(ang)
 form+=amp*np.exp(-((ax/rx)**2+(ay/ry)**2))
n=.115*N[0]+.09*N[1]+.056*N[2]+.033*N[3]+.012*N[4]
height=form+n-.68
def mix(a,b,t):
 a=np.array(a);b=np.array(b);t=np.clip(t,0,1)[...,None];return a*(1-t)+b*t
clamp=lambda v:np.clip(v,0,1)
deep=mix([10,27,45],[22,67,82],.39+.18*N[0]+.063*N[2]+.18*form)
water=mix(deep,[29,116,128],clamp((height+.56)*1.85))
water=mix(water,[114,190,175],clamp((height+.20)*5.0)**1.7)
# Fine wind-driven rippling glints are directional, not white noise.
crests=np.sin(2*np.pi*(y*218+x*33+.31*N[2]+.16*N[4]))
spec=clamp((crests-.71)*3.4)*clamp(.20+.22*N[1]+.12*N[3])
water+=spec[...,None]*np.array([23,37,36])
foam=np.exp(-((height+.036+.011*N[4])/.021)**2)*(.45+.3*clamp(N[3]+.5))
water=mix(water,[230,240,207],foam)
foam2=np.exp(-((height+.10+.013*N[3])/.013)**2)*clamp(.22+.23*N[2])
water=mix(water,[190,226,203],foam2)
base=mix([203,172,132],[90,116,92],clamp(height*12))
base=mix(base,[51,81,77],clamp((height-.07)*6))
base=mix(base,[148,138,113],clamp((height-.24)*2+N[2]*.14))
gx,gy=np.gradient(height+.027*N[4]+.013*N[5]);shade=clamp(.56-(gx+gy*.65)*9)
base*= (.56+.89*shade+.08*N[3])[...,None]
# Small west-facing ridges catch sunset; canopy gives shorelines scale.
base+= (clamp((shade-.59)*3.2)*clamp(height*5))[...,None]*[24,17,8]
coast=clamp((height+.008)*58)
out=mix(water,base,coast)
# Warm band along west side and cool haze in the distance.
out+=np.array([6,3,0])*clamp(.5+.17*N[0])[...,None]
out=np.clip(out,0,255).astype('uint8');im=Image.fromarray(out)
# A few tiny installations embedded in land, scaled for altitude.
d=ImageDraw.Draw(im,'RGBA')
for cx,cy in [(120,174),(639,815),(52,655)]:
 def uv(a,b):return (cx+a*.84+b*.40,cy-a*.40+b*.84)
 def slab(ax,ay,bx,by,col):d.polygon([uv(ax,ay),uv(bx,ay),uv(bx,by),uv(ax,by)],fill=col)
 slab(-33,-4,33,4,(47,58,61,255));slab(-31,-3.3,31,-2.7,(208,196,166,180));slab(-31,2.7,31,3.3,(208,196,166,180))
 for j in range(-27,28,6):slab(j,-.40,j+2,.40,(239,228,201,220))
 for i in range(6):
  bx=-17+i%3*10;by=7+i//3*5.5;slab(bx+1,by+1,bx+8,by+5,(36,54,50,150));slab(bx,by,bx+7,by+4,(154,157,144,255));slab(bx,by,bx+7,by+1.4,(202,192,157,215))
# Fishing fleet and wakes in the open strait: a familiar object fixes the altitude scale.
for cx,cy,scale,angle in [(392,348,1.08,.29),(438,393,.70,.24),(321,663,.86,-.85),(318,958,.65,-.47)]:
 def v(a,b):return (cx+scale*(a*np.cos(angle)-b*np.sin(angle)),cy+scale*(a*np.sin(angle)+b*np.cos(angle)))
 def patch(pts,color):d.polygon([v(a,b) for a,b in pts],fill=color)
 for side in [-1,1]:
  for off,alpha in [(0,105),(2,60)]:
   d.line([v(side*(3+off),-7),v(side*(4+off),7),v(side*(9+off),23),v(side*(14+off),32)],fill=(151,208,204,alpha),width=1)
 patch([(0,-16),(4,-9),(4,8),(2,12),(-3,12),(-4,7),(-4,-9)],(34,47,55,246))
 patch([(0,-13),(3,-7),(3,8),(-3,8),(-3,-7)],(174,168,140,255))
 patch([(-2,-7),(2,-7),(2,-1),(-2,-1)],(228,219,195,255))
 patch([(-2,2),(2,2),(2,7),(-2,7)],(97,114,117,255))
for cx,cy in [(119,160),(638,801),(49,640)]:
 d.line([(cx+3,cy+1),(cx+9,cy+7)],fill=(29,39,48,164),width=3)
 d.ellipse((cx-4,cy-4,cx+4,cy+4),fill=(82,98,99,250),outline=(46,60,62,255))
 d.ellipse((cx-3,cy-3,cx+2,cy+1),fill=(189,192,169,245));d.point((cx-2,cy-2),fill=(237,219,181,255))
dest=Path(__file__).resolve().parent.parent/'dist';im.save(dest/'strike-archipelago.webp',quality=93,method=5)
# A separate, seamless upper deck drifting at a slightly different speed.
N=[noise(r) for r in (62,24,10,4,1.9)]
shape=.70*N[0]+.38*N[1]+.21*N[2]+.105*N[3]+.06*N[4]
edges=clamp((shape-.64)/.84);gx,gy=np.gradient(shape)
relief=clamp(.51-(gx*.77+gy)*2.6 +.13*N[2]);col=mix([82,125,155],[248,226,202],relief)
alpha=(245*edges**1.27).astype('uint8');im=Image.fromarray(np.dstack([np.clip(col,0,255).astype('uint8'),alpha]));im.save(dest/'strike-clouds.webp',quality=88,method=5)
