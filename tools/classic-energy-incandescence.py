"""Build a shared UV0 emissive mask from the two existing playable Krayn GLBs."""
import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ARENA = Path(__file__).resolve().parents[1] / "arena"


def texture_rgb(path):
    data = path.read_bytes()
    length, _ = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20:20 + length])
    binary = data[28 + length:]
    material = gltf["materials"][0]["pbrMetallicRoughness"]
    texture = material["baseColorTexture"]
    assert texture.get("texCoord", 0) == 0
    image = gltf["images"][gltf["textures"][texture["index"]]["source"]]
    view = gltf["bufferViews"][image["bufferView"]]
    start = view.get("byteOffset", 0)
    source = Image.open(io.BytesIO(binary[start:start + view["byteLength"]])).convert("RGB")
    source.thumbnail((1024, 1024))
    return np.asarray(source, dtype=np.float32) / 255


def teal(rgb):
    red, green, blue = rgb.transpose(2, 0, 1)
    return np.minimum.reduce([
        (green - .55) / .32, (blue - .48) / .35,
        (green - red - .22) / .36, (blue - red - .19) / .36,
    ]).clip(0, 1)


def main():
    original = texture_rgb(ARENA / "krayn.glb")
    compact = texture_rgb(ARENA / "classic-hero-mobile" / "krayn.glb")
    assert original.shape == compact.shape and np.mean(np.abs(original - compact)) < .008
    mask = np.minimum(teal(original), teal(compact))
    assert .035 < np.mean(mask > .18) < .075
    eased = mask ** .88
    rgb = np.stack([eased * .27, eased * .86, eased * .77], axis=2)
    asset = Image.fromarray(np.uint8(255 * rgb)).resize((512, 512), Image.Resampling.LANCZOS)
    asset.save(ARENA / "classic-heroes" / "energy-glow.webp", lossless=True, method=6)


if __name__ == "__main__":
    main()
