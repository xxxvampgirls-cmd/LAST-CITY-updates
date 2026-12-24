import json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
r=json.load(open('render-hyena-v15-reel/records.json'));smooth=json.load(open('render-hyena-v15-smooth-run/records.json'))[0];travel=json.load(open('render-hyena-v15-travel/records.json'))[0];runTravel=json.load(open('render-hyena-v15-smooth-travel/records.json'))[0];jump=json.load(open('render-hyena-v15-full-jump/records.json'))[0]
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);g=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15);p=Path('render-v15-review');p.mkdir(exist_ok=True);i=0
def save(im):
 global i
 im.save(p/f'{i:05d}.png');i+=1
for before,after,title,desc in [(r[0],r[2],'Ходьба','Рывок сустава: 44° → 6° за контрольный интервал 1/120 с'),(r[1],smooth,'Бег','Рывок сустава: 65° → 10° · появилась фаза полёта')]:
 for a,b in zip(before['frames'],after['frames']):
  im=Image.new('RGB',(720,420),'#1b202d');d=ImageDraw.Draw(im);d.text((360,15),title+' · Хохотала',font=f,fill='white',anchor='mt');d.text((180,49),'БЫЛО',font=g,fill='#f8b2a3',anchor='mm');d.text((540,49),'ИСПРАВЛЕНО',font=g,fill='#b6edcb',anchor='mm')
  im.paste(Image.open(a).convert('RGB'),(0,65));im.paste(Image.open(b).convert('RGB'),(360,65));d.text((360,394),desc,font=g,fill='#b9c4da',anchor='mm');save(im)
for rows,title,desc in [(travel,'Ходьба с реальным перемещением','Подошвы удерживаются у стационарной разметки пола'),(runTravel,'Галоп с реальным перемещением','Смена опоры и короткий полёт без резкого сгиба'),(jump,'Новый полный прыжок','Сначала касаются земли две передние лапы, затем задние')]:
 for a in rows['frames']:
  im=Image.new('RGB',(720,420),'#1b202d');d=ImageDraw.Draw(im);d.text((360,12),title,font=f,fill='white',anchor='mt');src=Image.open(a).convert('RGB').resize((414,345),Image.Resampling.LANCZOS);im.paste(src,((720-src.width)//2,44));d.text((360,404),desc,font=g,fill='#b9c4da',anchor='mm');save(im)
print(i)
