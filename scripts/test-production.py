from contextlib import closing
"""Real CLI, OS lock, crash, local detector and retest tests. No remote calls."""
import json
from pathlib import Path
import runpy
import sqlite3
import struct
import sys
import tempfile
import unittest
import zlib

HERE=Path(__file__).resolve().parent
factory=runpy.run_path(str(HERE/'studio-production.py'))
spy=runpy.run_path(str(HERE/'spy-review.py'))
atomic,digest,lock=(factory[k] for k in ('atomic','digest','lock'))

def png(rgb):
    def chunk(tag,data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
    return (b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',8,8,8,2,0,0,0))
        +chunk(b'IDAT',zlib.compress((b'\x00'+rgb*8)*8))+chunk(b'IEND',b''))

class Tests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.source=self.root/'frames.json'
        self.img=self.root/'west-after.png'
        atomic(self.img,png(bytes([253,1,255])))
        atomic(self.source,[dict(name=self.img.name,sha256=digest(self.img.read_bytes()))])

    def test_idle_and_timeout(self):
        for deadline,idle,reason in [(3,.4,'idle'),(.4,3,'deadline')]:
            with self.assertRaisesRegex(TimeoutError,reason):
                factory['supervise']([sys.executable,'-c','import time; time.sleep(8)'],
                    self.root,deadline,idle,lambda **k:None)

    def test_queue_continues(self):
        q=self.root/'jobs.json'
        base=dict(input='frames.json',kind='inspect')
        atomic(q,dict(packages=[dict(base,id='last'),dict(base,id='low',memoryMiB=10**9,priority=2),
          dict(base,id='busy',locks=['renderer'],priority=3),dict(base,id='missing',input='absent',priority=1)]))
        with lock(self.root/'resource-renderer.lock'):
            rows=factory['run'](q,self.root)
        self.assertEqual([r['id'] for r in rows],['busy','low','missing','last'])
        self.assertEqual([r['status'] for r in rows],['HOLD']*3+['PROCESSED'])
        self.assertIn('reserve',rows[1]['reason'])

    def test_duplicate_and_fix(self):
        key='["offline","west","canvas","magenta"]'
        atomic(self.root/'issue-aliases.json',{key:'KNOWN-01'})
        for _ in range(2):
            spy['inspect'](self.source,self.root,self.root)
        with closing(sqlite3.connect(self.root/'player-spy/review/issues.sqlite')) as db,db:
            self.assertEqual(db.execute('SELECT id FROM observations').fetchall(),[('KNOWN-01',)])
        self.assertEqual((self.root/'ART_REVIEW_INBOX.md').read_text().count('[ ]'),1)
        manifest=self.root/'new.json'
        atomic(manifest,dict(commit='a'*40))
        atomic(self.root/'ready-for-retest.json',[dict(id='KNOWN-01',manifest=manifest.name,sha256=digest(manifest.read_bytes()))])
        self.assertEqual(spy['retests'](self.root),spy['retests'](self.root))
        self.assertEqual(len(spy['retests'](self.root)),1)
        atomic(manifest,b'{}')
        with self.assertRaises(ValueError):
            spy['retests'](self.root)
        atomic(self.img,b'changed')
        with self.assertRaisesRegex(ValueError,'frame drift'):
            spy['inspect'](self.source,self.root,self.root)

    def test_actor_and_render_signals(self):
        m=dict(commit='a'*40,tree='b'*40,map='Sakura',sources={'/':dict(bytes=1,sha256=digest(b'x'))})
        atomic(self.root/'manifest.json',m)
        f=dict(name=self.img.name,sha256=digest(self.img.read_bytes()),native=True,
            phase='night',commit=m['commit'],resolution=[8,8],light=dict(lights=[]),camera=dict(view=[],projection=[]))
        row=dict(time=2,over=False,heroes=[[-100,100,10,False]])
        data=dict(commit=m['commit'],tree=m['tree'],digest=digest((self.root/'manifest.json').read_bytes()),
            sources=[dict(path='/',**m['sources']['/'])],shots=[f],match=[row,row])
        p=self.root/'receipt.json'
        atomic(p,data)
        rules={r[2] for r in spy['analyze'](p)[-1]}
        self.assertTrue({'invalid-position','roster','stalled','magenta','invalid-transform','no-light-or-draw'}<=rules)
        data['sources'][0]['bytes']=2
        atomic(p,data)
        with self.assertRaises(ValueError):
            spy['analyze'](p)

if __name__=='__main__':
    unittest.main()
