"""Build silent review exclusively from actual Blender renders."""
import json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from donor_motion import Rig
from foreleg_constraint import chain_info
import numpy as np
r=json.load(open('render-hyena-reel/records.json'));f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);g=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
i=0;out=Path('render-v14-combined');out.mkdir(exist_ok=True)
for p in sorted(Path('render-curious-reel').glob('*.png')):
 im=Image.new('RGB',(720,420),'#1b202d');d=ImageDraw.Draw(im);d.text((360,15),'Волчок · услышал что-то интересное',font=f,fill='white',anchor='mt')
 src=Image.open(p).convert('RGB');src.thumbnail((650,348));im.paste(src,((720-src.width)//2,45))
 d.text((360,401),'Перенос веса, поднятая лапа, движение головы и ушей',font=g,fill='#b9c4da',anchor='mm');im.save(out/f'{i:05d}.png');i+=1
names=['Ходьба','Галоп (пока без отдельной фазы полёта)','Прыжок','Приземление'];source=Rig('actual-pet-studies/Hohotala-expressive-closed.glb');sheet=Image.new('RGB',(920,1000),'#1b202d');d=ImageDraw.Draw(sheet);d.text((460,15),'Хохотала: первый перенос анатомического метода',font=f,fill='white',anchor='mt');d.text((230,50),'До',font=f,fill='#f8b2a3',anchor='mm');d.text((690,50),'После',font=f,fill='#b6edcb',anchor='mm')
for k,title in enumerate(names):
 for a,b in zip(r[k]['frames'],r[k+4]['frames']):
  im=Image.new('RGB',(720,420),'#1b202d');dr=ImageDraw.Draw(im);dr.text((360,14),'Хохотала · '+title,font=f,fill='white',anchor='mt');dr.text((180,49),'ДО',font=g,fill='#f8b2a3',anchor='mm');dr.text((540,49),'ПОСЛЕ',font=g,fill='#b6edcb',anchor='mm')
  im.paste(Image.open(a).convert('RGB'),(0,65));im.paste(Image.open(b).convert('RGB'),(360,65));dr.text((360,394),'Своя длина костей · те же исходные модель и тайминг',font=g,fill='#b9c4da',anchor='mm');im.save(out/f'{i:05d}.png');i+=1
 # worst reverse bend among source actual key frames
 count=len(r[k]['frames'])//(2 if k<2 else 1);_,_,T,R,S,M=source.sample(r[k]['clip'],count);score=np.zeros(count)
 for side in ['L','R']:
  for pref,fore in [(['Scapula','Humerus','Forearm','Metacarpus','ForeToe'],True),(['Femur','Tibia','Metatarsus','HindToe'],False)]:
   ix=[source.names[x+'.'+side] for x in pref];a=np.array([chain_info(z[ix,:3,3])[1] for z in M]);score+=np.maximum(0,-a[:,1]) if fore else np.maximum(0,a[:,0])+np.maximum(0,-a[:,1])
 j=int(np.argmax(score));y=72+k*229
 for side,x in [(0,0),(4,460)]:
  src=Image.open(r[k+side]['frames'][j]).convert('RGB');src=src.crop((45,28,325,285));src.thumbnail((400,207));sheet.paste(src,(x+(460-src.width)//2,y))
 d.text((460,y+215),title,font=g,fill='white',anchor='mm')
sheet.save('LAST-CITY-Hyena-Anatomy-Comparison.jpg',quality=93)
print('video frames',i)
