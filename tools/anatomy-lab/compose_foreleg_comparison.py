from PIL import Image,ImageDraw,ImageFont
import json
from pathlib import Path
r=json.load(open('foreleg-anatomy-comparison.json'))['comparisons'];a=json.load(open('render-foreleg-compare/records.json'));im=Image.new('RGB',(1120,4*320+108),'#172231');d=ImageDraw.Draw(im);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);b=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
d.text((18,10),'Передняя лапа: исправление обратного сгиба локтя',font=b,fill='white');d.text((18,49),'Те же кадры настоящего GLB · слева до, справа после',font=f,fill='#a5d1db');labels=['Ходьба','Галоп','Прыжок','Прыжок и приземление']
for i,row in enumerate(r):
 y=108+i*320;before=a[i];side=before['side'];sec=before['time'];d.text((12,y),f'{labels[i]} · {sec:.3f} c · {side}',font=f,fill='white')
 for j,k in enumerate(['before','after']):
  p=Image.open(f'render-foreleg-compare/{k}-{i}.png').convert('RGB');p.thumbnail((530,290));im.paste(p,(j*560+(560-p.width)//2,y+30));d.text((j*560+12,y+34),'ДО' if j==0 else 'ПОСЛЕ',font=b,fill='#ffbd8b' if j==0 else '#95e0b5')
im.save('LAST-CITY-Foreleg-Correction.jpg',quality=94)
