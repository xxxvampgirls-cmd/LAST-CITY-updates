from PIL import Image,ImageFont,ImageDraw
from pathlib import Path
import json
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';big=ImageFont.truetype(font,28);med=ImageFont.truetype(font,20);sm=ImageFont.truetype(font,15)
names=[('Лиса • 53 сустава • 21 клип','fox-study'),('Лошадь • 56 суставов • 14 клипов','horse-study'),('Птица • 55 суставов • 9 клипов','bird-study'),('Собака • вариант 53','templates/dog'),('Кошка • вариант 53','templates/cat'),('Панда • вариант 53','templates/panda'),('Лошадь • вариант 53','templates/horse')]
cw=320;ch=348;W=4*cw;H=90+2*ch
im=Image.new('RGB',(W,H),'#13232d');d=ImageDraw.Draw(im);d.text((20,12),'LAST CITY · БИБЛИОТЕКА СКЕЛЕТОВ',font=big,fill='#ebf6f8');d.text((20,51),'Учебные CC0-риги Mesh2Motion · фактический скиннинг и кости · не игровые модели',font=med,fill='#a2c0cb')
for i,(label,folder) in enumerate(names):
 root=Path('open-rig-library')/folder;r=json.load(open(root/'study.json'));c=next(z for z in r['clips'] if 'rest' in z['clip'].lower());tile=Image.open(root/c['image']).convert('RGB');x=(i%4)*cw;y=90+(i//4)*ch;d.text((x+8,y+8),label,font=sm,fill='#d7eced')
 for row in range(2):
  crop=tile.crop((0,row*165,220,(row+1)*165)).resize((200,150));im.paste(crop,(x+60,y+30+150*row))
d.text((3*cw+16,90+ch+38),'3 разных семейства',font=med,fill='#a7e8bd');d.text((3*cw+16,90+ch+72),'44 исходных движения',font=med,fill='#a7e8bd');d.text((3*cw+16,90+ch+108),'4 шаблона покоя',font=med,fill='#a7e8bd');d.text((3*cw+16,90+ch+144),'Перенос между видами',font=sm,fill='#f3d3a0');d.text((3*cw+16,90+ch+166),'требует отдельной подгонки.',font=sm,fill='#f3d3a0')
im.save('LAST-CITY-Open-Rig-Atlas.jpg',quality=91)
# Selected donor run and jump real projected skin+rig atlas. No animation from the film is used.
root=Path('open-rig-library/fox-study');r=json.load(open(root/'study.json'))
a=Image.open(root/next(c['image'] for c in r['clips'] if c['clip']=='Run')).convert('RGB');b=Image.open(root/next(c['image'] for c in r['clips'] if c['clip']=='Jump')).convert('RGB')
sheet=Image.new('RGB',(880,1400),'#132632');dr=ImageDraw.Draw(sheet);dr.text((10,5),'МЕХАНИКА БЕГА / CC0-ЛИСА',font=med,fill='white');sheet.paste(a,(0,35));dr.text((10,700),'МЕХАНИКА ПРЫЖКА / CC0-ЛИСА',font=med,fill='white');sheet.paste(b,(0,735));sheet.save('LAST-CITY-Open-Fox-Motion-Atlas.jpg',quality=91)
