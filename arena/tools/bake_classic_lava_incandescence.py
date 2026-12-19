#!/usr/bin/env python3
"""UV-space lava-only emissive layer from Classic's existing painted albedo."""
from io import BytesIO
import json
from pathlib import Path
import struct
import sys

import numpy as np
from PIL import Image


def albedo(glb):
    data = glb.read_bytes()
    length = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + length])
    image = doc['images'][doc['textures'][doc['materials'][0]
        ['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
    view = doc['bufferViews'][image['bufferView']]
    start = 28 + length + view.get('byteOffset', 0)
    return Image.open(BytesIO(data[start:start + view['byteLength']])).convert('RGB')


def smooth(x, low, high):
    t = np.clip((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def bake(source, target):
    # The existing amber/red incision art, not the red-brown basalt, green moss
    # or dark shading, emits. Preserve the authored UV layout and base color.
    r, g, b = np.asarray(albedo(source), dtype=np.float32).transpose(2, 0, 1)
    heat = (smooth(r, 161, 231) * smooth(r - b, 75, 143)
            * smooth(r - g, 13, 42) * smooth(g, 33, 68)
            * smooth(g - b, 10, 28))
    rgb = np.stack((heat * 228, heat * (63 + .41 * g),
                    heat * (25 + .16 * g)), axis=-1)
    layer = Image.fromarray(np.round(rgb).astype('uint8')).resize(
        (1024, 1024), Image.Resampling.BOX)
    layer.save(target, lossless=True, method=6)
    print(f'Selected hot texels (.15 threshold): {(heat > .15).mean():.2%}')


if __name__ == '__main__':
    arena = Path(__file__).resolve().parents[1]
    arguments = sys.argv[1:] or [
        arena / 'magnific_image-to-3d_lJQ0Xsfgv9.glb',
        arena / 'classic-heroes/lava-incandescence.webp']
    bake(*map(Path, arguments))
