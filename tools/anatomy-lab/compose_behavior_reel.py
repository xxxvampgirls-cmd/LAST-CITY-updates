from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,subprocess
src=Path('render-behavior-video');dest=Path('render-behavior-caption');dest.mkdir(exist_ok=True)
rows=json.loads((src/'frames.json').read_text());font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
lab=['Приглашение к игре','Подкрадывание','Отряхивание','Исследование запаха','Внимание и настороженность']
for k,row in enumerate(rows):
 for i in range(row['count']):
  idx=row['start']+i;frame=Image.open(src/f'{idx:05}.png').convert('RGB');out=Image.new('RGB',(480,426),'#172231');out.paste(frame,(0,55));dr=ImageDraw.Draw(out);dr.text((12,5),f'{k+1:02} / 05 · {lab[k]}',font=title,fill='white');dr.text((12,30),'LAST CITY · ЛАБОРАТОРИЯ ДВИЖЕНИЙ',font=font,fill='#a8cbd2');dr.rectangle((0,418,int(480*(i+1)/row['count']),422),fill='#72bd99')
  out.save(dest/f'{idx:05}.png')
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','18','-i',str(dest/'%05d.png'),'-c:v','libx264','-crf','18','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','-an','LAST-CITY-Volchok-Behavior-Reel.mp4'],check=True)
