from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,subprocess,numpy as np
src=Path('render-husky-reel');dest=Path('render-husky-caption');dest.mkdir(exist_ok=True)
rows=json.loads((src/'records.json').read_text());source=[x for x in rows if x['model']=='source'];fit=[x for x in rows if x['model']=='fit'];S=json.loads(Path('open-rig-library/extended/husky-study/study.json').read_text());F=json.loads(Path('husky-adaptive-studies/study.json').read_text());F['clips']+=json.loads(Path('husky-arc-study/study.json').read_text())['clips'];font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',21);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)
lab=['Ходьба','Галоп','Прыжок с разбега','Прыжок и приземление'];idx=0;stills=[]
for k,(a,b) in enumerate(zip(source,fit)):
 assert a['count']==b['count'],(a,b)
 sa=next(c for c in S['clips'] if c['clip']==a['clip']);fb=next(c for c in F['clips'] if c['clip']==b['clip']);repeat=2 if k<2 else 1;cycle=a['count']//repeat
 for i,(q,r) in enumerate(zip(a['frames'],b['frames'])):
  phase=(i%cycle)/(cycle-1);im=Image.new('RGB',(720,398),'#172231');d=ImageDraw.Draw(im);d.text((12,5),f'{k+1}/4 · {lab[k]}',font=title,fill='white');d.text((12,34),'Хаски · CC0, исходное движение',font=font,fill='#a8cbd2');d.text((372,34),'Волчок · свой скелет, перенос',font=font,fill='#94e4ba');im.paste(Image.open(q).convert('RGB'),(0,58));im.paste(Image.open(r).convert('RGB'),(360,58))
  for off,study in [(0,sa),(360,fb)]:
   x=np.array(study['contact']).T;v=x[min(len(x)-1,int(phase*len(x)))];v=v[[1,0,3,2]] if off else v;d.text((off+12,362),'Опора (геом.)',font=small,fill='#acbec9')
   for j,on in enumerate(v):
    xx=off+126+j*51;d.ellipse((xx,365,xx+11,376),fill='#72bd99' if on else '#455668');d.text((xx+14,362),['ПЛ','ПП','ЗЛ','ЗП'][j],font=small,fill='#dce9ed')
  d.rectangle((0,390,int(720*(i+1)/a['count']),394),fill='#72bd99');p=dest/f'{idx:05}.png';im.save(p);idx+=1
  if (i==int(.31*cycle) or i==int(.68*cycle) or (k==3 and i==int(.52*cycle)) or (k==3 and i==int(.78*cycle))):stills.append((k,i,p))
sheet=Image.new('RGB',(1080,5*299),'#172231');count=0
for k,i,p in stills:
 x=Image.open(p);x.thumbnail((540,299));sheet.paste(x,((count%2)*540,(count//2)*299));count+=1
sheet.crop((0,0,1080,((count+1)//2)*299)).save('LAST-CITY-Husky-Volchok-Phase-Check.jpg',quality=94)
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','18','-i',str(dest/'%05d.png'),'-c:v','libx264','-crf','18','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','-an','LAST-CITY-Husky-Volchok-Locomotion.mp4'],check=True)
print(idx,'actual paired frames',flush=True)
