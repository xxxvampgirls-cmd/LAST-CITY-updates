from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path(__file__).resolve().parent;o=p.parent/'art-review'/'ART-ROUNDED-NATURE-1810-005';o.mkdir(exist_ok=True,parents=True);pre='ART-ROUNDED-NATURE-1810-005-'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21);sm=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
def pair(name,a,b,title,labs,q=91):
 a,b=[Image.open(p/n).convert('RGB') for n in (a,b)];w,h=a.size;assert a.size==b.size
 out=Image.new('RGB',(w*2,h+76),(22,25,29));d=ImageDraw.Draw(out);d.text((18,8),title,font=f,fill='white')
 for i,(im,lab) in enumerate(zip((a,b),labs)):
  d.text((i*w+18,40),lab,font=sm,fill='white');out.paste(im,(i*w,76))
 out.save(o/(pre+name),quality=q,subsampling=0,optimize=True)
pair('day-third-person.jpg','rendered-round-canopies/day-before-rounded.png','rendered-nature-etalon/day-moss-tint.png','Actual Classic 181.0 | Day t150 | matched camera | no generated gameplay',('BEFORE: previous mixed trees/green/rock','AFTER: rounded crowns, refined plants, moss rocks (tint)'))
pair('sunset-third-person.jpg','rendered-round-canopies/sunset-before-rounded.png','rendered-round-canopies/sunset-rounded.png','Actual Classic 181.0 | Sunset t300 | matched camera | tree-only A/B',('BEFORE: prior mixed trees','AFTER: four distinct rounded canopies'))
pair('night-third-person.jpg','rendered-round-canopies/night-before-rounded.png','rendered-nature-etalon/night-moss-tint.png','Actual Classic 181.0 | Night t390 | matched camera',('BEFORE: prior mixed trees/green/rock','AFTER: rounded crowns, refined plants, moss rocks (tint)'))
pair('moba-overhead.jpg','rendered-round-canopies/moba-before-rounded.png','rendered-nature-etalon/moba-moss-tint.png','Actual Classic 181.0 | Overhead t390 | same actual camera',('BEFORE: prior mixed canopies','AFTER: rounded canopies + refined greenery + stone materials'))
pair('neutral-sakura.jpg','rendered-round-canopy-before-neutral/sakura-varieties.png','rendered-round-canopy-neutral/sakura-varieties.png','Same orthographic studio camera | Babylon 9.39 | actual asset geometry',('BEFORE: prior airy + rich Sakura','AFTER: spreading airy + rounded layered rich'),92)
pair('neutral-maple.jpg','rendered-round-canopy-before-neutral/maple-varieties.png','rendered-round-canopy-neutral/maple-varieties.png','Same orthographic studio camera | Babylon 9.39 | actual asset geometry',('BEFORE: prior airy + rich Maple','AFTER: upright leader + asymmetric layered maple'),92)
Image.open(p/'rendered-rounded-landmark-neutral/landmark.png').save(o/(pre+'neutral-unique-landmark.png'),optimize=True)
Image.open(p/'rendered-moss-neutral/neutral-four.png').save(o/(pre+'neutral-four-rocks.png'),optimize=True)
# five native green asset views on white, true geometry, no generation.
out=Image.new('RGB',(1800,1170),'white');d=ImageDraw.Draw(out);d.text((20,8),'Actual Babylon 9.39 asset renders | refined green kit',font=f,fill=(20,25,30))
for i,k in enumerate(['pine','bamboo','bush','grass','flower']):
 im=Image.open(p/'rendered-soft-green-neutral'/(k+'.png')).convert('RGB').crop((140,140,1060,720));im.thumbnail((585,470));x=(i%3)*600+(600-im.width)//2;y=50+(i//3)*550;d.text((x+20,y+4),k.title(),font=sm,fill=(20,25,30));out.paste(im,(x,y+40))
out.save(o/(pre+'neutral-refined-green.jpg'),quality=92,subsampling=0,optimize=True)
# Actual native Ultra phone viewport fixed visual etalon and natural match frames.
for name in ['etalon-day','etalon-sunset','etalon-night']:
 Image.open(p/'rendered-nature-full'/(name+'.png')).convert('RGB').save(o/(pre+name+'.jpg'),quality=91,subsampling=0,optimize=True)
out=Image.new('RGB',(1800,900),(23,27,31));d=ImageDraw.Draw(out);d.text((18,8),'Actual natural 5x5 | t150 / 390 / 600 | mobile viewport, software renderer',font=f,fill='white')
for i,time in enumerate([150,390,600]):
 for j,mode in enumerate(['moba','third']):
  im=Image.open(p/'rendered-nature-full'/f'natural-{time}-{mode}.png').convert('RGB');im.thumbnail((590,360));x=i*600+5;y=48+j*405;d.text((x+5,y),f'{time}s | {mode}',font=sm,fill='white');out.paste(im,(x,y+29))
out.save(o/(pre+'natural-full-5v5.jpg'),quality=91,subsampling=0,optimize=True)
