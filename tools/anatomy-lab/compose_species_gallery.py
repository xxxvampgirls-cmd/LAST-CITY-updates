from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
r=json.load(open('render-species-gallery/records.json'));font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18);bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
im=Image.new('RGB',(1200,4*250+95),'#172231');d=ImageDraw.Draw(im);d.text((20,14),'Новые открытые эталоны движения (CC0)',font=bold,fill='white');d.text((20,51),'Кошка, хаски, альпака, олень — фактические кадры 3D, не модели игры.',font=font,fill='#a5d1db')
labels=[('cat','Кошка · 19 костей · Vuena'),('husky','Хаски · 49 костей · Quaternius'),('alpaca','Альпака · 46 костей · Quaternius'),('stag','Олень · 38 костей · Quaternius')]
for i,(k,label) in enumerate(labels):
 y=95+i*250;d.text((14,y),label,font=font,fill='white')
 for j,x in enumerate([v for v in r if v['species']==k]):
  for l,phase in enumerate([1,2]):
   p=Image.open(x['files'][phase]).convert('RGB');p.thumbnail((198,184));im.paste(p,((j*2+l)*200+(200-p.width)//2,y+28))
  d.text((j*400+12,y+208),['Ходьба','Бег / галоп','Прыжок'][j],font=font,fill='#a5d1db')
im.save('LAST-CITY-CC0-Species-Gallery.jpg',quality=93)
im=Image.new('RGB',(1200,4*252+82),'#172231');d=ImageDraw.Draw(im);d.text((20,10),'Кошка: перенос с 19 суставов на 53',font=bold,fill='white');d.text((20,48),'Независимый тест двух кошачьих ригов CC0. Без движения челюсти.',font=font,fill='#a5d1db')
qa=json.load(open('open-rig-library/templates/cat-feline-fit-study/audit.json'))
for i,x in enumerate([v for v in r if v['species']=='cat_fit']):
 y=82+i*252;ok=not qa['clips'][i]['flags'];d.text((10,y+2),['Ходьба','Бег','Прыжок','Посадка'][i]+(' · основные пороги OK' if ok else ' · сжатие сетки, отклонено'),font=font,fill='#94e4ba' if ok else '#ffbd8b')
 for j,f in enumerate(x['files']):
  p=Image.open(f).convert('RGB');p.thumbnail((296,209));im.paste(p,(j*300+(300-p.width)//2,y+23))
im.save('LAST-CITY-Feline-Motion-Fit.jpg',quality=94)
