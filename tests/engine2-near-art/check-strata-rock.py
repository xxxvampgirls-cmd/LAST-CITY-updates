import pathlib,json,numpy as np
p=pathlib.Path(__file__).resolve().parent
for key in ('crag','limestone','basalt','peak'):
 a=json.loads((p/(key+'-moss-rock.json')).read_text());b=json.loads((p/(key+'-strata-rock.json')).read_text())
 for field in ('positions','normals','uvs','levels','bounds'):assert a[field]==b[field],(key,field)
 c=np.array(a['colors']).reshape(-1,3);d=np.array(b['colors']).reshape(-1,3)
 assert np.isfinite(d).all() and d.min()>=0 and d.max()<=1
 assert ((d[:,1]-d[:,0])>.11).sum()<((c[:,1]-c[:,0])>.11).sum()
 assert np.ptp(d.mean(1))>.1
 print(key,'green surface vertices',((c[:,1]-c[:,0])>.11).sum(),'to',((d[:,1]-d[:,0])>.11).sum())
