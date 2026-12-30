"""Package an offline studio review, never upload source assets or personal paths."""
import argparse
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
import shutil

def gallery(state,summary,frames,dest):
    dest.mkdir(exist_ok=True,parents=True)
    rows=json.loads(summary.read_bytes())
    photos=json.loads((frames/'frames.json').read_bytes())
    data={}
    results=[]
    for photo in photos:
        file=(frames/photo['name']).resolve(strict=True)
        if file.parent!=frames.resolve() or file.suffix!='.png':
            raise ValueError('frame path')
        blob=file.read_bytes()
        if sha256(blob).hexdigest()!=photo['sha256']:
            raise ValueError('frame drift')
        data[file.stem]='data:image/png;base64,'+b64encode(blob).decode()
    for row in rows:
        if row.get('status') not in ('PROCESSED','CACHED') or 'files' not in row:
            continue
        files=row['files']
        match=next((k for k in files if k.endswith('candidate.glb')),None)
        if not match:
            continue
        key=row['id']
        if not key.isascii() or not key.replace('-','').replace('_','').isalnum():
            raise ValueError('id')
        directory=(state/'production'/row['key']).resolve()
        asset=(directory/match).resolve(strict=True)
        if not asset.is_relative_to((state/'production').resolve()) or sha256(asset.read_bytes()).hexdigest()!=files[match]:
            raise ValueError('asset drift')
        report=json.loads((asset.parent/'asset.json').read_bytes())
        for label in (['idle','full','attacking','damaged'] if row['kind']=='retro' else ['after']):
            shot=next(p for p in photos if p['name']==key+'-'+label+'.png')
            if shot['source']!=files[match]:
                raise ValueError('image/asset mismatch')
        if row['kind']!='retro':
            before=next(p for p in photos if p['name']==key+'-before.png')
            if before['source']!=row['source']:
                raise ValueError('image/source mismatch')
        shutil.copyfile(asset,dest/(key+'.glb'))
        results.append(dict(id=key,**report))
    if not results:
        raise ValueError('empty batch')
    (dest/'assets.json').write_text(json.dumps(results,indent=2),encoding='utf8')
    html="""<!doctype html><html lang="ru"><meta charset="UTF-8"><meta name="viewport" content="width=device-width">
<title>LAST CITY · Проверка моделей</title>
<style>
body{margin:0 auto;padding:3vw;max-width:1280px;background:#10181e;color:#e6eceb;font:16px system-ui}
header{display:flex;align-items:center;gap:12px;flex-wrap:wrap}h1{letter-spacing:.05em;font-size:24px}
small,a{color:#82d9cf}button,select{border:1px solid #557782;border-radius:7px;padding:10px;background:#152832;color:inherit}
section{display:grid;grid-template-columns:1fr 1fr;gap:10px}img{width:100%;border-radius:8px}
figure{margin:0}figcaption{padding:10px 0;font-weight:600}footer{margin-top:24px;color:#9aaeb6}
@media(max-width:650px){section{grid-template-columns:1fr}}
</style>
<header><h1>LAST CITY</h1><small>ПРОВЕРКА МОДЕЛЕЙ · BABYLON</small></header>
<header><button id="prev">←</button><select id="pick" aria-label="Модель"></select><button id="next">→</button><a id="asset">Скачать GLB</a></header>
<p id="info"></p><section id="shots"></section>
<footer>Локальные модели при студийном освещении. Кадры не подтверждают игровой FPS, баланс или художественную приёмку. В GLB миньона доступны исходные анимации. Для мимики нужен контроллер retro-personality.mjs.</footer>
<script>
const items=ITEMS, pictures=PHOTOS;
const pick=document.querySelector('#pick');
items.forEach((r,i)=>pick.add(new Option((i+1)+' / '+items.length+'   '+r.id,i)));
function show(){
 const r=items[pick.selectedIndex],robot=r.kind==='retro';
 document.getElementById('asset').href=r.id+'.glb';
 document.getElementById('info').textContent=robot?'Миньон · '+r.clips.length+' анимаций':r.id+' · треугольники '+r.trianglesBefore+' → '+r.trianglesAfter;
 const container=document.getElementById('shots');container.replaceChildren();
 for(const [id,title] of Object.entries(robot?{full:'Общий вид',idle:'Покой',attacking:'Атака',damaged:'Урон'}:{before:'До',after:'После'})){
   const figure=document.createElement('figure'),img=new Image(),caption=document.createElement('figcaption');
   caption.textContent=title;img.alt=r.id+' · '+title;img.src=pictures[r.id+'-'+id];figure.append(caption,img);container.append(figure)
 }
}
function move(d){pick.selectedIndex=(pick.selectedIndex+d+items.length)%items.length;show()}
document.getElementById('prev').onclick=()=>move(-1);document.getElementById('next').onclick=()=>move(1);
pick.onchange=show;show()
</script></html>"""
    (dest/'index.html').write_text(html.replace('ITEMS',json.dumps(results).replace('<','\\u003c')).replace('PHOTOS',json.dumps(data)),encoding='utf8')
    shutil.copyfile(Path(__file__).with_name('retro-personality.mjs'),dest/'retro-personality.mjs')
    return results

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ('state','summary','frames','dest'):
        parser.add_argument(name,type=Path)
    p=parser.parse_args()
    print(len(gallery(p.state,p.summary,p.frames,p.dest)),'models')
