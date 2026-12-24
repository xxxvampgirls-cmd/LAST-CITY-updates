"""Edit only licensed real-world nonmusical recordings. No sound synthesis."""
from pathlib import Path
import numpy as np, subprocess, json, base64, hashlib
from scipy.signal import butter,sosfiltfilt,resample_poly
import argparse
parser=argparse.ArgumentParser(description="Reproduce edited CC0 Sakura sound bank from verified recorded previews.")
parser.add_argument("source_dir",type=Path)
parser.add_argument("output_dir",type=Path)
args=parser.parse_args();root=args.source_dir.resolve();args.output_dir.mkdir(parents=True,exist_ok=True)
expected={"Swale.ogg":"b71def4798508e588229a5f801fefaed9ac51c5dbad224274123c92e6d183fff","445788.mp3":"08d88f108d77109f8c99061019fe2ac9061b703ff02056e22e719200b326f2b8","637547.mp3":"9239c21a736914a7edd8ebe68ff8153284f0952ee58b96249aa03f72d507986c","630006.mp3":"048ec6ba57cfb47a2829bd5ae6fd1e53d229ff52117947f0dad6187e22534b11"}
for file,sha in expected.items():
 if hashlib.sha256((root/file).read_bytes()).hexdigest()!=sha:raise ValueError("Source mismatch: "+file)
R=24000
def decode(file):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(root/file),'-f','f32le','-ac','1','-ar',str(R),'-']),dtype=np.float32).astype(np.float64)
def filter_(a,lo,hi):
 return sosfiltfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),a)
def norm(a,rms,peak):
 # Gentle bounded peak reduction on existing material, not a generated layer.
 a=a-a.mean();a=a*rms/(np.sqrt(np.mean(a*a))+1e-12)
 a=peak*np.tanh(a/peak)
 return a
def clip(a,t,d,attack,release):
 a=a[round(t*R):round((t+d)*R)].copy();n=len(a)
 x=np.arange(n)
 a*=np.sin(np.minimum(1,x/(attack*R))*np.pi/2)**2*np.sin(np.minimum(1,(n-1-x)/(release*R))*np.pi/2)**2
 return a
bank={};report={};segments={}
def save(group,a,sr,source,time_range):
 if sr!=R:
  from math import gcd
  g=gcd(R,sr);a=resample_poly(a,sr//g,R//g)
 a=np.clip(a,-.999,.999);pcm=np.round(a*32767).astype('<i2').tobytes()
 bank.setdefault(group,[]).append([sr,base64.b64encode(pcm).decode()])
 key=group+str(len(bank[group])-1)
 report[key]={'source':source,'segment':time_range,'rate':sr,'seconds':len(a)/sr,'rms':float(np.sqrt(np.mean(a*a))),'peak':float(np.max(abs(a))),'pcm_sha256':hashlib.sha256(pcm).hexdigest()}
 segments[key]=a
# Swale: actual gentle trickling stream. Remove low wind/handling and nasal fizz;
# a half-second crossfade uses the adjacent original recording, not synthetic filler.
a=filter_(decode('Swale.ogg'),170,4600);start=5.0;length=11.5;xf=.50
x=a[round(start*R):round((start+length+xf)*R)].copy();n=round(length*R);k=round(xf*R)
fade=np.linspace(0,1,k,endpoint=False);fade=fade*fade*(3-2*fade)
x[:k]=x[n:n+k]*(1-fade)+x[:k]*fade
save('river',norm(x[:n],.075,.25),16000,'Swale.ogg',[start,start+length+xf])
# Two field recordings, no microphone bumps; select quiet, short leaf movement.
sources={f:filter_(decode(f),240,6500) for f in ['445788.mp3','637547.mp3']}
for f,t,d in [('445788.mp3',5.88,.43),('445788.mp3',7.48,.45),('637547.mp3',34.30,.42),('637547.mp3',44.54,.46)]:
 a=clip(sources[f],t,d,.040,.10);save('bush',norm(a,.062,.23),22050,f,[t,t+d])
# Six individual actual footfalls through grass, cut around the contact, no background/handling.
g=filter_(decode('630006.mp3'),180,5200)
for t,d in [(1.12,.25),(1.58,.25),(2.24,.24),(2.67,.30),(3.07,.26),(3.49,.29)]:
 a=clip(g,t,d,.014,.050);save('grass',norm(a,.0128,.055),22050,'630006.mp3',[t,t+d])
out=args.output_dir/'classic-nature-recordings.js'
out.write_text("""/* Real CC0 nature recordings, edited and downsampled. Source and segment credits: classic-nature-credits.txt. */
(function(w){'use strict';
const bank="""+json.dumps(bank,separators=(',',':'))+""";
const cache=new WeakMap();
function buffer(ctx,kind,index=0){
 const clips=bank[kind];if(!clips)return null;
 index=Math.max(0,Math.trunc(index)||0)%clips.length;
 let map=cache.get(ctx);if(!map){map=new Map();cache.set(ctx,map);}
 const id=kind+':'+index;if(map.has(id))return map.get(id);
 const [rate,encoded]=clips[index],bytes=atob(encoded),n=bytes.length/2,b=ctx.createBuffer(1,n,rate),d=b.getChannelData(0);
 for(let i=0;i<n;i++){let v=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);if(v>=32768)v-=65536;d[i]=v/32768;}
 map.set(id,b);return b;
}
w.ClassicNatureRecordings=Object.freeze({buffer});
})(window);
""")
(args.output_dir/'edited-report.json').write_text(json.dumps(report,indent=2))
for k,v in report.items():print(k,round(v['rms'],5),round(v['peak'],5),v['seconds'])
print('JS bytes',out.stat().st_size)
