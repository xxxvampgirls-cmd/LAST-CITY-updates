from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path(__file__).resolve().parent;out=p/'art-composition-006';out.mkdir(exist_ok=True)
prefix='ART-COMPOSITION-1810-006-';font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
def compare(name,paths,labels):
 ims=[Image.open(p/x).convert('RGB') for x in paths];w,h=ims[0].size;bar=39
 sheet=Image.new('RGB',(w,(h+bar)*len(ims)),(17,25,32));d=ImageDraw.Draw(sheet)
 for i,(im,label) in enumerate(zip(ims,labels)):
  y=i*(h+bar);d.text((18,y+5),label,font=font,fill=(240,236,223));sheet.paste(im.resize((w,h)),(0,y+bar))
 sheet.save(out/(prefix+name+'.jpg'),quality=93,subsampling=0)
def single(name,path):
 im=Image.open(p/path).convert('RGB');im.save(out/(prefix+name+'.jpg'),quality=94,subsampling=0)
compare('garden-day', ['rendered-native-nature-preview-v2/native-preview-etalon.png','rendered-native-nature-preview-v9/native-preview-etalon.png'],['До — предыдущий пакет 005, тот же ракурс','После — единая композиция 006, тот же ракурс'])
compare('sparse-road', ['rendered-nature-ground-ab/sparse-day-before.png','rendered-native-nature-preview-v9/sparse-day.png'],['До — прежний почвенный покров','После — контактные тени, грунт и короткие растения'])
compare('river-meadow', ['rendered-native-nature-preview-v8/meadow-river-day.png','rendered-native-nature-preview-v9/meadow-river-day.png'],['Промежуточный вариант — отдельные точки','После — более крупные сгруппированные растения'])
compare('terrain-microdetail', ['rendered-native-nature-preview-v9/native-preview-etalon-no-detail.png','rendered-native-nature-preview-v9/native-preview-etalon.png'],['Тот же кадр без микродетализации','Тот же кадр с микродетализацией, Ultra'])
compare('red-exterior', ['rendered-native-nature-preview-v6/red-day.png','rendered-native-nature-preview-v9/red-day.png'],['Промежуточный вариант — отдельные скалы на дальнем фоне','После — сплошной горный рельеф'])
compare('blue-night-composition', ['rendered-native-nature-preview-v4/night-baseline.png','rendered-native-nature-preview-v9/night-enhanced.png'],['До — прежняя ночная сцена','После — луна, фонари, окна, мягкие горы'])
single('red-night','rendered-native-nature-preview-v9/red-night.png');single('night-overhead','rendered-native-nature-preview-v9/night-overhead.png')
single('neutral-sakura','rendered-spray-canopy-neutral/sakura-compare.png');single('neutral-maple','rendered-spray-canopy-neutral/maple-compare.png')
compare('neutral-rock-samples',['rendered-hybrid-rock-neutral/limestone-compare.png','rendered-hybrid-rock-neutral/peak-compare.png'],['Известняк: слева прежняя форма, справа камни у основания','Скала: слева прежняя форма, справа камни у основания'])
frames=[(f'rendered-native-nature-preview-v9/natural-{t}-third.png',label) for t,label in [(150,'Реальный матч — 2:30, день'),(390,'Реальный матч — 6:30, ночь'),(600,'Реальный матч — 10:00, день')] if (p/f'rendered-native-nature-preview-v9/natural-{t}-third.png').exists()]
if frames:compare('natural-5v5',[x[0] for x in frames],[x[1] for x in frames])
