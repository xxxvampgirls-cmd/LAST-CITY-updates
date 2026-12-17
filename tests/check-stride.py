import json, sys, statistics
from pathlib import Path

files = [p for folder in sys.argv[1:] for p in Path(folder).glob('*-*.json')]
assert files
for p in files:
    actor = int(p.stem.split('-')[0])
    frames = json.loads(p.read_text())
    if actor > 14:
        continue  # rigid parts and flying drones need separate measurements
    assert len(frames) >= 30, p
    clearance = [min(s[0] for s in f['soles'] if s[0] is not None) for f in frames]
    assert max(map(abs, clearance)) <= (2 if actor in (13,14) else 1.2 if not actor else .6), p
    if '--1' in p.stem:
        assert all(f['clip'] for f in frames), p
        continue  # strike contact, not a walking cycle
    legs = [[(f['x'], x, y) for f in frames for n,x,y,z in f['pos'] if n == name]
            for name,*_ in frames[0]['pos'] if any(k in name.lower() for k in ('foot','ankle','lowerleg'))]
    assert legs, p
    contacts = []
    for leg in legs:
        assert max(x for _,x,_ in leg)-min(x for _,x,_ in leg) > 1, (p,'frozen')
        floor = min(y for _,_,y in leg)
        slip = [abs(a+b-c-d) for (a,b,h),(c,d,j) in zip(leg,leg[1:]) if max(h,j)<floor+.6]
        contacts.extend(slip)
    if 1 <= actor <= 9:
        assert contacts and statistics.median(contacts)<.2, (p,contacts)
    print(p.stem, 'OK')
