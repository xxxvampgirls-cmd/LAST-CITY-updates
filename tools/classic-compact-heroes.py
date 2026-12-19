#!/usr/bin/env python3
"""Rebuild Classic's optional mobile textures from the checked-in originals (Pillow)."""
from io import BytesIO
from pathlib import Path
import json
import struct
from PIL import Image

ARENA = Path(__file__).resolve().parents[1] / 'arena'
NAMES = ('mayk', 'magnific_image-to-3d_WD4HkERcXe', 'voron', 'iskra', 'oni',
         'zhbec', 'nexia', 'magnific_image-to-3d_lJQ0Xsfgv9', 'krayn')

def repack(glb):
    assert glb[:8] == b'glTF\x02\0\0\0'
    json_size, kind = struct.unpack_from('<I4s', glb, 12)
    assert kind == b'JSON'
    doc = json.loads(glb[20:20+json_size])
    binary_size, kind = struct.unpack_from('<I4s', glb, 20+json_size)
    data = glb[28+json_size:]
    assert kind == b'BIN\0' and len(data) == binary_size
    images = {i['bufferView'] for i in doc.get('images', [])
              if i.get('mimeType') == 'image/jpeg' and 'bufferView' in i}
    assert len(doc['buffers']) == 1 and len(images) == 1
    result = bytearray()
    for i, view in enumerate(doc['bufferViews']):
        assert view.get('buffer', 0) == 0
        start = view.get('byteOffset', 0)
        chunk = data[start:start+view['byteLength']]
        assert len(chunk) == view['byteLength']
        if i in images:
            assert not any(a.get('bufferView') == i for a in doc['accessors'])
            image = Image.open(BytesIO(chunk))
            assert image.size == (2048, 2048)
            jpeg = BytesIO()
            image.save(jpeg, format='JPEG', quality=90, subsampling=0, optimize=True)
            chunk = jpeg.getvalue()
        result.extend(b'\0' * (-len(result) % 4))
        view['byteOffset'], view['byteLength'] = len(result), len(chunk)
        result.extend(chunk)
    doc['buffers'][0]['byteLength'] = len(result)
    result.extend(b'\0' * (-len(result) % 4))
    meta = json.dumps(doc, separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    return (struct.pack('<III', 0x46546c67, 2, len(meta)+len(result)+28)
            + struct.pack('<I4s', len(meta), b'JSON') + meta
            + struct.pack('<I4s', len(result), b'BIN\0') + result)

def main():
    target = ARENA / 'classic-hero-mobile'
    target.mkdir(exist_ok=True)
    for name in NAMES:
        file = name + '.glb'
        original = (ARENA / file).read_bytes()
        compact = repack(original)
        assert len(compact) < len(original), file
        (target / file).write_bytes(compact)
        print(f'{file}: {len(original)} → {len(compact)} bytes')

if __name__ == '__main__':
    main()
