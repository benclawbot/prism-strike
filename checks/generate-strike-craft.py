"""Author the four aircraft as original mirrored plate assemblies. Nose faces down."""
from PIL import Image, ImageDraw
import numpy as np
from pathlib import Path
D=Path(__file__).resolve().parents[1]/'dist'
def build(kind):
 im=Image.new('RGBA',(320,320));p=ImageDraw.Draw(im)
 accent={'dart':'#69ddd2','sniper':'#ec7399','minelayer':'#e5b858','bulwark':'#85ade4'}[kind]
 def plate(points,c,edge='#242d3a',mirror=True):
  for side in ([1,-1] if mirror else [1]):
   pts=[(160+side*x,y) for x,y in points];p.polygon(pts,fill=c,outline=edge,width=3)
   p.line(pts[:2],fill='#a6b8be',width=2)
 if kind=='dart':
  plate([(5,126),(94,32),(81,131),(40,182),(20,221)],'#506b74')
  plate([(13,133),(79,63),(56,139),(18,184)],accent)
  plate([(14,74),(35,40),(29,139),(12,152)],'#899799')
  plate([(0,67),(17,107),(27,162),(13,209),(0,259)],'#909da0')
 elif kind=='sniper':
  plate([(8,124),(130,86),(116,121),(47,154),(18,182)],'#697487')
  plate([(47,132),(108,106),(84,126)],accent)
  plate([(8,95),(25,45),(36,68),(24,131)],'#6c7480')
  plate([(0,44),(14,57),(25,153),(9,216),(0,224)],'#9b99ab')
  plate([(0,165),(7,158),(5,260),(0,271)],'#b6b1b7')
 elif kind=='minelayer':
  plate([(8,104),(72,59),(117,68),(133,102),(122,173),(91,191),(31,159)],'#756953')
  plate([(48,83),(87,73),(116,90),(112,161),(76,172),(49,152)],'#343947')
  for j in range(3):
   for side in (-1,1):
    xx=160+side*86; yy=98+j*24;p.ellipse((xx-12,yy-9,xx+12,yy+9),fill='#a68c65',outline='#292c38',width=3);p.line((xx-4,yy,xx+4,yy),fill=accent,width=2)
  plate([(0,64),(24,75),(42,144),(18,193),(0,215)],'#a19b8d')
 else:
  plate([(8,96),(55,57),(91,53),(138,97),(134,155),(105,190),(41,176),(8,206)],'#52637d')
  plate([(36,100),(82,68),(121,100),(113,131),(66,123)],'#8091a2')
  plate([(49,122),(114,133),(103,144),(55,142)],accent)
  plate([(48,148),(104,156),(87,177),(36,168)],'#485568')
  plate([(0,59),(32,85),(46,148),(21,194),(0,219)],'#a1a9ac')
 # canopy, keel, engine intake, identification stripes
 plate([(0,95),(8,104),(12,132),(0,153)],'#2c5366')
 plate([(0,101),(5,110),(6,125),(0,136)],accent)
 plate([(9,81),(16,81),(19,96),(12,99)],'#293c4d')
 bbox=im.getbbox();im=im.crop((bbox[0]-2,bbox[1]-2,bbox[2]+2,bbox[3]+2)); ar=np.array(im)
 yy,xx=np.mgrid[:ar.shape[0],:ar.shape[1]]; noise=np.random.default_rng(17).normal(0,3,xx.shape)+7*np.sin(xx*.12+yy*.025)
 ar[:,:,:3]=np.clip(ar[:,:,:3]+noise[:,:,None],0,255);Image.fromarray(ar).save(D/f'strike-{kind}.png')
for k in ['dart','sniper','minelayer','bulwark']:build(k)
