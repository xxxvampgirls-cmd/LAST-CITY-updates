from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,subprocess
src=Path('render-foreleg-reel');dest=Path('render-foreleg-caption');dest.mkdir(exist_ok=True)
rows=json.loads((src/'records.json').read_text());before=[x for x in rows if x['model']=='before'];after=[x for x in rows if x['model']=='after'];font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',21)
lab=['Ходьба','Галоп','Прыжок с разбега','Прыжок и приземление'];idx=0;stills=[]
for k,(a,b) in enumerate(zip(before,after)):
 assert a['count']==b['count'];repeat=2 if k<2 else 1;cycle=a['count']//repeat
 for i,(q,r) in enumerate(zip(a['frames'],b['frames'])):
  im=Image.new('RGB',(720,376),'#172231');d=ImageDraw.Draw(im);d.text((12,5),f'{k+1}/4 · {lab[k]}',font=title,fill='white');d.text((12,33),'ДО: обратный сгиб',font=font,fill='#ffbc88');d.text((372,33),'ПОСЛЕ: анатомический сгиб',font=font,fill='#8cdfb5');im.paste(Image.open(q).convert('RGB'),(0,58));im.paste(Image.open(r).convert('RGB'),(360,58));d.rectangle((0,367,int(720*(i+1)/a['count']),371),fill='#72bd99');p=dest/f'{idx:05}.png';im.save(p);idx+=1
  if i in [int(.31*cycle),int(.60*cycle),int(.79*cycle)]:stills.append(p)
sheet=Image.new('RGB',(1080,6*282),'#172231')
for i,p in enumerate(stills):
 im=Image.open(p);im.thumbnail((540,282));sheet.paste(im,((i%2)*540,(i//2)*282))
sheet.save('LAST-CITY-Foreleg-Reel-Check.jpg',quality=90)
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','18','-i',str(dest/'%05d.png'),'-c:v','libx264','-crf','18','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','-an','LAST-CITY-Foreleg-Before-After.mp4'],check=True)
print(idx,'actual paired frames',flush=True)
