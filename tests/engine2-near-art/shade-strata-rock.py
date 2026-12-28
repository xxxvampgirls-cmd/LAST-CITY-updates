import pathlib,json,numpy as np
p=pathlib.Path(__file__).resolve().parent
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
for k in ('crag','limestone','basalt','peak'):
 d=json.loads((p/(k+'-moss-rock.json')).read_text());P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);lo,hi=np.array(d['bounds']);x,y,z=((P-lo)/(hi-lo)).T
 # Narrow dark directional bedding seams plus asymmetrically weathered faces, not random green pillars.
 phase=y*11+1.8*(x-.5)-.7*(z-.5)+.21*np.sin(x*8+z*3)
 seam=np.exp(-((np.sin(np.pi*phase))/.42)**2)
 bed=.91-.20*seam-.07*(.5+.5*np.cos(phase*np.pi*2))
 side=.93+.07*np.clip(.7*N[:,0]+.3*N[:,2],-.9,1)
 patch=.5+.27*np.sin(x*17+z*8+1.6)+.20*np.sin(z*18-y*10+1.3)+.08*np.cos(y*21+x*11)
 foot=(1-sm(.075,.20,y))*sm(.40,.78,patch)
 ledge=sm(.47,.82,N[:,1])*sm(.56,.87,patch)*sm(.25,.45,y)*(1-.63*sm(.74,.99,y))
 moss=np.clip(foot*.62+ledge*.61,0,.74)
 if k=='basalt':moss*=.65
 shade=(bed*side)*(.94 if k=='limestone' else .98)
 colors=np.column_stack([shade*(1-.37*moss),shade*(1-.04*moss),shade*(.98-.49*moss)])
 d['colors']=np.clip(colors,0,1).reshape(-1).tolist();d['mossRock']=True;d['strataShading']=True
 (p/(k+'-strata-rock.json')).write_text(json.dumps(d,separators=(',',':')))
