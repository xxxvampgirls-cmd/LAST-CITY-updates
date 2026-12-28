from pathlib import Path
p=Path(__file__).resolve().parent;s=(p/'classic-world-nature-preview.mjs').read_text()
def rep(a,b):
 global s
 if s.count(a)!=1:raise RuntimeError('preview v2 seam '+a)
 s=s.replace(a,b)
rep("tree:'rounded-foliage-atlas.png',green:'green-foliage-atlas.png'","tree:'rounded-foliage-atlas.webp',green:'green-foliage-atlas.webp'")
rep("naturePrepared={id:w.id,art,textures:atlases,valley:v,layout,canvas,bake};\n        natureStatus={enabled:true,prepareMs:performance.now()-start,assets:Object.keys(art).length,worker:bake};","""const nativeHorizon=await import('./nature-horizon.mjs?v=nature2-1');
        const horizon=await nativeHorizon.prepareNatureHorizon(scene,new URL('./sakura-horizon-painted.jpg?v=nature2-1',import.meta.url).href);
        naturePrepared={id:w.id,art,textures:atlases,valley:v,layout,canvas,bake};
        natureStatus={enabled:true,prepareMs:performance.now()-start,assets:Object.keys(art).length,worker:bake,horizon};""")
(p/'classic-world-nature-preview-v2.mjs').write_text(s)
