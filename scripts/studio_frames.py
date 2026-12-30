"""Strict matched-camera PNG comparison for existing Playwright captures. Python stdlib."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import struct
import zlib


def png(raw):
    if raw[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("PNG required")
    i, data = 8, bytearray()
    tag,kind,w,h = None,0,0,0
    while i < len(raw):
        size = int.from_bytes(raw[i:i+4], 'big')
        tag = raw[i+4:i+8]
        end = i+8+size
        body = raw[i+8:end]
        if end+4 > len(raw) or zlib.crc32(raw[i+4:end]) != int.from_bytes(raw[end:end+4],'big'):
            raise ValueError("PNG CRC")
        if tag == b'IHDR':
            w,h,bits,kind,comp,flt,inter = struct.unpack('>IIBBBBB',body)
            if bits != 8 or kind not in (2,6) or inter or comp or flt or not 0 < w*h <= 12000000:
                raise ValueError("need non-interlaced RGB(A)8")
        elif tag == b'IDAT':
            data += body
        elif tag == b'IEND':
            break
        i = end+4
    if tag != b'IEND':
        raise ValueError("truncated PNG")
    n = 3 if kind==2 else 4
    stride = n*w
    decoder = zlib.decompressobj()
    buf = decoder.decompress(data,(stride+1)*h+1)
    if not decoder.eof or len(buf)!=(stride+1)*h:
        raise ValueError("bad PNG size")
    pixels=bytearray()
    prev=bytearray(stride)
    for y in range(h):
        k=y*(stride+1)
        f=buf[k]
        line=bytearray(buf[k+1:k+1+stride])
        if f>4:
            raise ValueError("bad filter")
        if f:
            for j in range(stride):
                a=line[j-n] if j>=n else 0
                b=prev[j]
                c=prev[j-n] if j>=n else 0
                if f==4:
                    pa,pb,pc=abs(b-c),abs(a-c),abs(a+b-2*c)
                    pred=a if pa<=pb and pa<=pc else b if pb<=pc else c
                else:
                    pred=a if f==1 else b if f==2 else (a+b)//2
                line[j]=(line[j]+pred)&255
        prev=line
        if n==4:
            if line[3::4].count(255)!=w:
                raise ValueError("nonopaque canvas")
            pixels.extend(bytes(v for j,v in enumerate(line) if j%4!=3))
        else:
            pixels.extend(line)
    if max(pixels)==min(pixels):
        raise ValueError("blank capture")
    return [w,h],pixels


def compare(folder,a,b,strict=False):
    for k in ('checkpoint','backend','resolution','camera','light','native'):
        if not a[k] or a[k]!=b[k]:
            raise ValueError("unmatched "+k)
    if a['native'] is not True:
        raise ValueError("native pair required")
    for k in ('view','projection'):
        if len(a['camera'][k])!=16:
            raise ValueError("camera matrix required")
    if not a['light']['lights']:
        raise ValueError("missing lights")
    images=[]
    for f in (a,b):
        if not re.fullmatch(r'[A-Za-z0-9_-]+\.png',f['name']):
            raise ValueError('invalid filename')
        data=(folder/f['name']).read_bytes()
        if hashlib.sha256(data).hexdigest()!=f['sha256']:
            raise ValueError('frame hash')
        size,img=png(data)
        if size!=f['resolution']:
            raise ValueError('resolution')
        images.append(img)
    result=metrics(*images)
    result['counter_match']=all(isinstance(a.get(k),int) and a[k]>0 and a[k]==b.get(k)
                                for k in ('draws','indices'))
    if strict and (result['max'] or not result['counter_match']):
        raise ValueError('performance-only change drift: '+str(result))
    return result


def metrics(a,b):
    if len(a)!=len(b):
        raise ValueError('dimensions')
    diffs=bytes(abs(x-y) for x,y in zip(a,b))
    return dict(mae=sum(diffs)/len(diffs),max=max(diffs),
                changed_pixels=sum(bool(x|y|z) for x,y,z in zip(diffs[0::3],diffs[1::3],diffs[2::3])))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('before',type=Path)
    p.add_argument('after',type=Path)
    p.add_argument('--strict',action='store_true')
    args=p.parse_args()
    if args.before.parent!=args.after.parent:
        p.error('keep pair in one directory')
    print(json.dumps(compare(args.before.parent,json.loads(args.before.read_text()),
                             json.loads(args.after.read_text()),args.strict)))
