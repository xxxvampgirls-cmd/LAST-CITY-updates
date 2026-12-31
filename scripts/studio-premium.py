"""Use AI Studio's existing renderer lease and private review inbox."""
import argparse
import hashlib
import os
from pathlib import Path
import runpy
import subprocess
import time

here=Path(__file__).resolve().parent
studio=runpy.run_path(str(here/'ai-studio-batch.py'))
review=runpy.run_path(str(here/'spy-review.py'))
load=studio['load']
def check(root,world=False):
    data=load(root/'metrics.json')
    if data['scenario']!='STUDIO_OFFLINE' or data['frames']!=load(root/'frames.json'):
        raise ValueError('unmatched fixture')
    if {f['phase'] for f in data['frames']}!={'day','night','dawn','sunset'}:
        raise ValueError('missing light phase')
    if any(f['compiled']!=data['preflight']['compiles'] or not f['drawCalls']
           or not f['activeIndices'] or not 0.86<f['span']<.88 for f in data['frames']):
        raise ValueError('shader or blade regression')
    post=data['afterWarmup']
    if post['newCompiles'] or data.get('movieCompiles',0) or post['max']-post['min']>1e-4:
        raise ValueError('action gate')
    if world:
        rows=load(root/'world.json')
        if not rows or any(r['nightCompiles'] or not r['calls'] for r in rows):
            raise ValueError('world gate')
    return data

if __name__=='__main__':
    p=argparse.ArgumentParser()
    for key in ['arena','models','state']:
        p.add_argument('--'+key,type=Path,required=True)
    p.add_argument('--movie',action='store_true')
    p.add_argument('--world',action='store_true')
    p.add_argument('--local-game',action='store_true')
    p.add_argument('--combat-fx',action='store_true')
    args=p.parse_args()
    if args.combat_fx and not args.local_game:
        p.error('--combat-fx requires --local-game')
    state=args.state.resolve()
    root=state/'production'/'premium'/str(time.time_ns())
    root.mkdir(parents=True)
    print(root,flush=True)
    with studio['lock'](state/'resource-renderer.lock'):
        cmd=['node',here/'studio-premium.mjs',args.arena,args.models,root]
        if args.movie:
            cmd.append('--movie')
        if args.world:
            cmd.append('--world')
        if args.combat_fx:
            cmd.append('--verify-fx')
        subprocess.run(cmd,timeout=900,check=True)
        check(root,args.world)
        review['inspect'](root/'frames.json',state,root)
        if args.movie:
            subprocess.run(['ffmpeg','-loglevel','error','-framerate','24','-i',root/'movie'/'%03d.jpg',
              '-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',root/'Preview.mp4'],
              timeout=180,check=True)
        if args.local_game:
            game=root/'local-game'
            subprocess.run(['node',here/'spy-local-game.mjs',args.arena,game]+(['--combat-fx'] if args.combat_fx else []),timeout=300,check=True)
            review['inspect'](game/'frames.json',state,game)
        if args.combat_fx:
            # Local evidence for WATCHDOG review only. Never approve art or enqueue a release.
            data=load(game/'local-game.json')
            rows=load(root/'world.json') if args.world else []
            if args.world and (len(rows)!=(56 if os.environ.get('LC_WORLD_GLB') else 49)
                               or any(r['changed']<=0 for r in rows)):
                raise ValueError('world coverage')
            def sha(p):
                return hashlib.sha256(p.read_bytes()).hexdigest()
            images={f"local-game/fx-{k}.png":v['sha256'] for k,v in data['combat'].items()}
            images.update({r['name']+'.png':r['image'] for r in rows if 'image' in r})
            for name,expected in images.items():
                file=(root/name).resolve(strict=True)
                if root not in file.parents or sha(file)!=expected:
                    raise ValueError('image drift')
                metrics=review['png_metrics'](file.read_bytes())
                if metrics['dark']>.985 or metrics['bright']>.985 or metrics['transparent']>.99:
                    raise ValueError('blank evidence')
            files=['metrics.json','frames.json','local-game/local-game.json','local-game/frames.json']
            if args.world:
                files.append('world.json')
            scripts=['studio-premium.py','studio-premium.mjs','spy-local-game.mjs','premium-effects.mjs','premium-materials.mjs']
            receipt=dict(status='LOCAL_ONLY',art='HOLD',acceptance=False,images=images,
                         files={n:sha(root/n) for n in files},scripts={n:sha(here/n) for n in scripts},
                         roles=['WORLD','ARCHITECT','ENGINE','QA','PLAYER SPY'])
            studio['atomic'](root/'watchdog-evidence.json',receipt)
