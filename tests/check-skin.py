import json
import sys
from pathlib import Path

def samples(folder, actor, speed):
    frames = json.loads((Path(folder)/f'{actor}-{speed}.json').read_text())
    rows = [f['stretch'] for f in frames if 'stretch' in f]
    assert len(rows) == 8
    return max(r['peak'] for r in rows), sum(r['bad'] for r in rows)

before, after = sys.argv[1:3]
for actor in range(1, 10):
    old, previous = samples(before, actor, 98)
    new, current = samples(after, actor, 98)
    print(f'{actor}: peak edge growth {old:.2%} -> {new:.2%}, directed edges over 5% {previous} -> {current}')
    assert new < old and current < previous
# Relative regression test only. Check contact sheets and extremes before shipping.
