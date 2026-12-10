from pathlib import Path
import sys,json
from PIL import Image
import numpy as np
from scipy.ndimage import label,find_objects,distance_transform_edt
root=Path(__file__).resolve().parent.parent
sheet=Image.open(sys.argv[1]).convert("RGBA");arr=np.asarray(sheet);alpha=arr[:,:,3]
labels,count=label(alpha>=120,structure=np.ones((3,3)))
sizes=np.bincount(labels.ravel());bigs=np.argsort(sizes[1:])[-9:]+1
if len(bigs)!=9 or min(sizes[bigs])<2500: raise RuntimeError(f'Unexpected connected silhouettes {sizes[bigs]}')
slices=find_objects(labels);info=[]
for i in bigs:
 yy,xx=slices[i-1];info.append((i,xx.start,yy.start,xx.stop,yy.stop,(xx.start+xx.stop)/2,(yy.start+yy.stop)/2))
info.sort(key=lambda o:o[6]);rows=[sorted(info[j:j+3],key=lambda o:o[5]) for j in range(0,9,3)];ordered=[o for row in rows for o in row]
print('Source',sheet.size,'silhouettes',[(o[1],o[2],o[3],o[4]) for o in ordered],flush=True)
main=np.isin(labels,bigs);dist,nn=distance_transform_edt(~main,return_indices=True);owner=labels[nn[0],nn[1]]
names=['player','scout','wing','heavy','boss','dart','sniper','minelayer','bulwark']
out={}
for name,o in zip(names,ordered):
 i=o[0];mask=(owner==i)&(dist<=4)&(alpha>=9)
 a=np.where(mask,alpha,0).astype('uint8')
 # Respect generated transparency; discard stray far-away matte crumbs.
 yy,xx=np.where(a>0);x0=max(0,xx.min()-2);x1=min(sheet.width,xx.max()+3);y0=max(0,yy.min()-2);y1=min(sheet.height,yy.max()+3)
 data=np.array(arr[y0:y1,x0:x1]).copy();data[:,:,3]=a[y0:y1,x0:x1]
 # Edge unmatting: semitransparent fringe takes pigment from the closest solid source pixel.
 solid=(data[:,:,3]>=235)
 _,cl=distance_transform_edt(~solid,return_indices=True)
 soft=(data[:,:,3]>0)&(data[:,:,3]<190);data[soft,:3]=data[cl[0][soft],cl[1][soft],:3]
 data[data[:,:,3]==0,:3]=0
 im=Image.fromarray(data)
 if name!='player':im=im.transpose(Image.Transpose.ROTATE_180)
 # Optimize transport without flattening translucency or losing key player highlights.
 cap=600 if name=='boss' else 410
 im.thumbnail((cap,cap),Image.Resampling.LANCZOS)
 im=im.crop(im.getchannel('A').getbbox());framed=Image.new('RGBA',(im.width+4,im.height+4));framed.paste(im,(2,2));im=framed
 im.save(root/'dist'/f'strike-{name}.png',format='PNG',optimize=True)
 reread=Image.open(root/'dist'/f'strike-{name}.png'); assert reread.mode=='RGBA'
 av=np.array(reread.getchannel('A'));assert np.min(av)==0 and np.max(av)==255 and np.all(av[[0,-1],:]==0) and np.all(av[:,[0,-1]]==0),name
 out[name]=(im.size,round(np.mean(av>120),2),round((root/'dist'/f'strike-{name}.png').stat().st_size/1024))
print(json.dumps(out),flush=True)

