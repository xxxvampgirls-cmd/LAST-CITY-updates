"""Use AI Studio's existing renderer lease and private review inbox."""
import argparse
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
    args=p.parse_args()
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
        subprocess.run(cmd,timeout=900,check=True)
        check(root,args.world)
        review['inspect'](root/'frames.json',state,root)
        if args.movie:
            subprocess.run(['ffmpeg','-loglevel','error','-framerate','24','-i',root/'movie'/'%03d.jpg',
              '-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',root/'Preview.mp4'],
              timeout=180,check=True)
        if args.local_game:
            game=root/'local-game'
            subprocess.run(['node',here/'spy-local-game.mjs',args.arena,game],timeout=300,check=True)
            review['inspect'](game/'frames.json',state,game)
