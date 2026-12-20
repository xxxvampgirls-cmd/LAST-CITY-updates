"""Run with Python and numpy in the upstream KayKit Characters/gltf directory.
See CHARACTER_FORGE_TASKS.md for the pinned source commit and license.
Only these two mesh layouts and their shared joint order are supported.
"""

import json, struct, numpy as np


def read(f):
    b = open(f + ".glb", "rb").read()
    l = struct.unpack_from("<I", b, 12)[0]
    j = json.loads(b[20 : 20 + l])
    return j, b[28 + l :]


a, b = read("Knight")
c, d = read("Barbarian")
if [a["nodes"][i]["name"] for i in a["skins"][0]["joints"]] != [
    c["nodes"][i]["name"] for i in c["skins"][0]["joints"]
]:
    raise ValueError("Incompatible joint order")


def arr(j, data, k):
    x = j["accessors"][k]
    v = j["bufferViews"][x["bufferView"]]
    return np.frombuffer(
        data,
        {5126: "f", 5123: "H", 5125: "I", 5121: "B"}[x["componentType"]],
        offset=v.get("byteOffset", 0) + x.get("byteOffset", 0),
        count=x["count"] * dict(SCALAR=1, VEC3=3, VEC2=2)[x["type"]],
    ).reshape(x["count"], -1)


def append(raw):
    global b
    i = len(a["bufferViews"])
    a["bufferViews"].append(dict(buffer=0, byteOffset=len(b), byteLength=len(raw)))
    b += raw + bytes(-len(raw) % 4)
    return i


def copyview(k):
    v = c["bufferViews"][k]
    s = v.get("byteOffset", 0)
    return append(d[s : s + v["byteLength"]])


def copyaccess(k):
    x = c["accessors"][k].copy()
    x["bufferView"] = copyview(x["bufferView"])
    a["accessors"].append(x)
    return len(a["accessors"]) - 1


a["images"].append(dict(bufferView=copyview(6), mimeType="image/png"))
a["textures"].append(dict(source=1, sampler=0))
c["materials"][0]["pbrMetallicRoughness"]["baseColorTexture"]["index"] = 1
a["materials"] += c["materials"]
for parent in c["nodes"]:
    for k in parent.get("children", []):
        n = c["nodes"][k]
        if "mesh" not in n or not (
            n["name"].startswith("Barbarian_") or n["name"] == "1H_Axe"
        ):
            continue
        m = c["meshes"][n["mesh"]]
        for p in m["primitives"]:
            p.update(
                material=1,
                indices=copyaccess(p["indices"]),
                attributes={key: copyaccess(i) for key, i in p["attributes"].items()},
            )
        n["mesh"] = len(a["meshes"])
        a["meshes"].append(m)
        next(x for x in a["nodes"] if x["name"] == parent["name"])["children"].append(
            len(a["nodes"])
        )
        a["nodes"].append(n)
for n in a["nodes"]:
    if "mesh" not in n or not n["name"].endswith(("_Head", "_Body")):
        continue
    m = a["meshes"][n["mesh"]]
    p = m["primitives"][0]
    v = arr(a, b, p["attributes"]["POSITION"])
    x, y, z = v.T

    def morph(name, dx, dy, dz):
        delta = np.stack([dx, dy, dz], 1).astype("<f4")
        p.setdefault("targets", []).append(dict(POSITION=len(a["accessors"])))
        a["accessors"].append(
            dict(
                bufferView=append(delta.tobytes()),
                componentType=5126,
                count=len(v),
                type="VEC3",
                min=delta.min(0).tolist(),
                max=delta.max(0).tolist(),
            )
        )
        m.setdefault("extras", {}).setdefault("targetNames", []).append(name)
        m.setdefault("weights", []).append(0)

    if n["name"].endswith("_Head"):
        eye = (abs(x) < 0.26) & (abs(x) > 0.09) & (z > 0.35) & (abs(y - 1.605) < 0.07)
        morph(
            "Eyes",
            eye * (x - np.sign(x) * 0.187) * 0.32,
            eye * (y - 1.605) * 0.42,
            eye * 0.009,
        )
        morph("Face", x * 0.09 * np.exp(-(((y - 1.48) / 0.17) ** 2)), y * 0, z * 0)
    else:
        f = 0.12 * np.exp(-(((y - 0.88) / 0.22) ** 2))
        morph("Body", x * f, y * 0, z * f)
a["buffers"][0]["byteLength"] = len(b)
s = json.dumps(a, separators=(",", ":")).encode()
s += b" " * (-len(s) % 4)
open("party.glb", "wb").write(
    struct.pack("<4sIII4s", b"glTF", 2, 28 + len(s) + len(b), len(s), b"JSON")
    + s
    + struct.pack("<I4s", len(b), b"BIN\0")
    + b
)
