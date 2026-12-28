from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,statistics
root=Path(__file__).resolve().parent
a=root/'rendered-smart-river-abc';b=root/'rendered-smart-river-v1.1';old=root/'rendered-river-art-selected-C'
reports={p:json.loads((q/'report.json').read_text()) for p,q in [('1.0',a),('1.1',b)]}
out=root/'smart-river-comparison';out.mkdir(exist_ok=True)
labels=['day','night','overhead']
for name,r in reports.items():
    for label in labels:
        f=[q for q in r['frames'] if q['label'].startswith(label+'-') and not q['label'].endswith('flow')]
        assert len(f)==3
        for q in f[1:]:
            assert q['time']==f[0]['time'] and q['eye']==f[0]['eye'] and q['target']==f[0]['target'] and q['lighting']==f[0]['lighting']
            assert [q[k] for k in ('draws','triangles','textures')]==[f[0][k] for k in ('draws','triangles','textures')]
    assert not r['errors']
assert reports['1.0']['geometry']==reports['1.1']['geometry']
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
for label in labels:
    original=old/('river-'+label+'.png')
    fs=[('C baseline | original shore layout',original),('C | new asymmetric shore, shader off',a/(label+'-off.png')),('Shader v1.0 B | texture mix',a/(label+'-B.png')),('Shader v1.1 B | detail-preserving modulation',b/(label+'-B.png'))]
    imgs=[Image.open(f).convert('RGB') for _,f in fs];w,h=imgs[0].size;row=h+44
    im=Image.new('RGB',(w,row*len(imgs)),(18,23,28));d=ImageDraw.Draw(im)
    for i,((name,_),p) in enumerate(zip(fs,imgs)):
        y=i*row;d.text((12,y+9),name,font=font,fill=(240,245,245));im.paste(p,(0,y+44))
    im.save(out/(label+'.jpg'),quality=91,subsampling=0)
# Measured fixed actual ray points, not perceived quality score.
pts=json.loads((root/'river-root-report.json').read_text())['roi']
def lum(rgb):return sum(a*b for a,b in zip(rgb,[.2126,.7152,.0722]))
metrics={}
for ver,folder in [('1.0',a),('1.1',b)]:
    metrics[ver]={}
    for m in ['off','A','B']:
        im=Image.open(folder/('day-'+m+'.png')).convert('RGB')
        metrics[ver][m]={k:round(statistics.mean(lum(im.getpixel(tuple(pt))) for pt in d['points']),2) for k,d in pts.items()}
(out/'luma.json').write_text(json.dumps(metrics,indent=2));print(json.dumps(metrics,indent=2))
