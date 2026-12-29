#!/usr/bin/env python3
"""Independent read-only architecture terrain contact audit. No browser/game execution."""
import argparse,collections,json,math,sys
from pathlib import Path

CRITICAL_KINDS={'house','temple','shrine','ruin','tower','citadel','base','castle','merchant','inn','villa','forge','wall','gate'}
EXTERIOR_SCOPES={'exterior','decorative','non-gameplay','intentional-floating'}
CONTACT={'contact_vertex','contact_edge','contact_face','support_point'}
FLOOR={'floor_visible','floor_walkable'}
SAMPLE_KINDS=CONTACT|FLOOR|{'footprint_terrain','decorative_surface'}

def req(ok,msg):
    if not ok: raise AssertionError(msg)
def finite(x):return type(x) in (int,float) and math.isfinite(x)
def close(a,b,tol=1e-5):return finite(a) and finite(b) and abs(a-b)<=tol
def xz(a):return a['x'],a.get('z',a.get('y'))
def summary_values(v):
    if not v:return None
    q=sorted(v);n=len(q)
    return {'min':q[0],'median':q[n//2] if n%2 else (q[n//2-1]+q[n//2])/2,'p95':q[math.ceil(n*.95)-1],'max':q[-1]}
def point(s):return {k:s[k] for k in ('x','z','terrainY','kind','part','triangleId') if k in s}
def transform(m,p):
    return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]
def severity(gaps,pen):
    """Heuristic contact triage in engine world units, not artistic score."""
    n_g8=sum(x>8 for x in gaps);n_p4=sum(x>4 for x in pen)
    maxg=max(gaps,default=0);maxp=max(pen,default=0)
    if maxg>15 or maxp>8 or n_g8>=2 or n_p4>=2:return 'P0'
    if maxg>2 or maxp>1:return 'P1'
    if maxg>0.65 or maxp>0.5:return 'P2'
    return 'PASS_SAMPLED'

def main():
    ap=argparse.ArgumentParser();ap.add_argument('input',type=Path);ap.add_argument('--output',type=Path,default=Path('architecture-terrain-qa.json'));ap.add_argument('--markdown',type=Path,default=Path('AI_QA_REPORT_ARCHITECTURE_TERRAIN.md'));o=ap.parse_args()
    if not o.input.is_file():print(json.dumps({'status':'NOT_RUN','missing':str(o.input)}));return 2
    d=json.loads(o.input.read_text());req(d.get('schema')=='architecture-terrain-audit-v1','unexpected schema version')
    req(d.get('errors')==[],'runtime page/shader errors or error evidence missing')
    if 'worldBefore' in d and 'worldAfter' in d:
        req(d['worldBefore']==d['worldAfter'],'authoritative world changed during audit');worldExact=True
    elif 'worldHashBefore' in d and 'worldHashAfter' in d:
        req(d['worldHashBefore']==d['worldHashAfter'] and bool(d['worldHashBefore']),'authoritative world hash changed/missing');worldExact=True
    else:worldExact=None
    src=d['sourceInventory'];nat=d['placements'];req(type(src) is list and type(nat) is list and src and nat,'missing source/native inventory')
    def keyset(rows,where):
        for a in rows:
            req(all(isinstance(a.get(k),str) and bool(a[k]) for k in ('id','kind','scope')) and all(finite(v) for v in xz(a)),f'invalid {where} placement identity')
        req(len({a['id'] for a in rows})==len(rows),f'duplicate {where} IDs')
        return {a['id']:a for a in rows}
    source=keyset(src,'source');native=keyset(nat,'native');unmapped=sorted(set(native)-set(source));req(not unmapped,'native placements missing source identity: '+','.join(unmapped))
    rows=[];excluded=[];unknown=[];native_count=collections.Counter();source_count=collections.Counter(a['kind'] for a in src)
    for ident,a in source.items():
        if ident not in native:continue
        b=native[ident];native_count[a['kind']]+=1
        req(a['kind']==b['kind'] and a['scope']==b['scope'] and all(close(u,v) for u,v in zip(xz(a),xz(b))),f'placement source/native mismatch: {ident}')
        if a.get('asset') is not None and b.get('asset') is not None:req(a['asset']==b['asset'],f'asset identity mismatch: {ident}')
        matrix=b.get('matrix');parts=b.get('parts',[]);partMatrices={q['name']:q['matrix'] for q in parts if 'name' in q and 'matrix' in q};allM=[m for m in [matrix,*partMatrices.values()] if m is not None]
        req(all(len(m)==16 and all(finite(v) for v in m) for m in allM),f'bad native matrix: {ident}')
        seen=set();samples=b.get('samples',[]);req(type(samples) is list,f'bad samples list: {ident}')
        if not samples and a['scope'] in EXTERIOR_SCOPES:
            excluded.append(ident);continue
        if not samples:
            unknown.append({'id':ident,'kind':a['kind'],'x':xz(a)[0],'z':xz(a)[1],'reason':'native geometry present but no sampled contact/floor evidence'});continue
        gap_rows=[];pen_rows=[];footprint=0;transformed=0;contactCounts=collections.Counter();floorParts=set();supportParts=set()
        rawContactKinds=collections.Counter(q['kind'] for q in samples if q['kind'] in CONTACT)
        for q in samples:
            req(q['kind'] in SAMPLE_KINDS and all(finite(q.get(k)) for k in ('x','z','terrainY')),f'invalid sample {ident}')
            k=q['kind'];v=q.get('supportY') if k in CONTACT else q.get('floorY') if k in FLOOR else None
            if k in CONTACT|FLOOR:req(finite(v),f'missing surface height {ident}')
            # Duplicate exact samples can inflate severity; dedupe by position/surface/part.
            dedupe=('support' if k in CONTACT else 'floor' if k in FLOOR else k,round(q['x'],5),round(q['z'],5),round(q['terrainY'],5),round(v,5) if v is not None else None)
            if dedupe in seen:continue
            seen.add(dedupe)
            if 'local' in q:
                m=partMatrices.get(q.get('part'),matrix);req(m is not None and len(q['local'])==3 and all(finite(w) for w in q['local']),f'local evidence without matrix {ident}')
                w=transform(m,q['local']);req(close(w[0],q['x'],1e-3) and close(w[2],q['z'],1e-3) and (v is None or close(w[1],v,1e-3)),f'native local-to-world transform mismatch {ident}');transformed+=1
            if k in CONTACT:
                gap=v-q['terrainY'];req('gap' not in q or close(q['gap'],gap,1e-4),f'contact arithmetic mismatch {ident}');gap_rows.append((gap,q));contactCounts[k]+=1;supportParts.add(q.get('part','unspecified'))
            elif k in FLOOR:
                # Floor probes are classified by source/harness, not inferred from generic AABB.
                pen=q['terrainY']-v;req('penetration' not in q or close(q['penetration'],pen,1e-4),f'floor arithmetic mismatch {ident}');pen_rows.append((pen,q));floorParts.add(q.get('part','unspecified'))
            elif k=='footprint_terrain':footprint+=1
        gaps=[x for x,_ in gap_rows];pen=[x for x,_ in pen_rows];maxgap=max(gaps,default=None);maxpen=max(pen,default=None)
        # Signed negative support gap means buried support, not gameplay-floor penetration.
        examples=[]
        if gap_rows:
            v,q=max(gap_rows,key=lambda z:z[0]);examples.append({'type':'maxSupportGap','value':v,**point(q),'supportY':q['supportY']})
        if pen_rows:
            v,q=max(pen_rows,key=lambda z:z[0]);examples.append({'type':'maxFloorPenetration','value':v,**point(q),'floorY':q['floorY']})
        scope=a['scope'];excludedScope=scope in EXTERIOR_SCOPES
        status='EXCLUDED_SCOPE' if excludedScope else severity(gaps,pen) if gaps or pen else 'INSUFFICIENT_CONTACT_EVIDENCE'
        if scope not in EXTERIOR_SCOPES and not gaps:unknown.append({'id':ident,'kind':a['kind'],'x':xz(a)[0],'z':xz(a)[1],'reason':'no confirmed support contact samples; floor/terrain only'})
        row={'id':ident,'kind':a['kind'],'asset':a.get('asset'),'scope':scope,'x':xz(a)[0],'z':xz(a)[1],'severity':status,'supportSamples':len(gaps),'floorSamples':len(pen),'footprintTerrainSamples':footprint,'transformedLocalSamples':transformed,'contactSampleKinds':dict(contactCounts),'rawContactSampleKinds':dict(rawContactKinds),'distinctSupportParts':len(supportParts),'distinctFloorParts':len(floorParts),'supportGapStats':summary_values(gaps),'floorPenetrationStats':summary_values(pen),'gapGt2':sum(v>2 for v in gaps),'gapGt8':sum(v>8 for v in gaps),'floorPenetrationGt1':sum(v>1 for v in pen),'floorPenetrationGt4':sum(v>4 for v in pen),'maxGap':maxgap,'maxFloorPenetration':maxpen,'footprintSamplesAreNotArea':True,'examples':examples,'coverageCaveats':[]}
        if not pen:row['coverageCaveats'].append('No classified low visible/walkable floor candidate samples: penetration status unknown.')
        if not rawContactKinds.get('contact_edge'):row['coverageCaveats'].append('No sampled bottom-contact edges: between-vertex gap not assessed.')
        if not footprint:row['coverageCaveats'].append('No independent footprint terrain grid; support locations only.')
        if not allM:row['coverageCaveats'].append('No actual native matrices emitted; geometric source correspondence cannot be independently checked.')
        if not transformed:row['coverageCaveats'].append('No local point evidence transformed independently.')
        if excludedScope:excluded.append(ident)
        rows.append(row)
    absent=[{'id':k,'kind':source[k]['kind'],'asset':source[k].get('asset'),'scope':source[k]['scope'],'x':xz(source[k])[0],'z':xz(source[k])[1],'reason':source[k].get('sourceOnlyReason','not present or not loaded in this native capture')} for k in sorted(set(source)-set(native))]
    rank={'P0':0,'P1':1,'P2':2,'PASS_SAMPLED':3,'INSUFFICIENT_CONTACT_EVIDENCE':4,'EXCLUDED_SCOPE':5}
    rows.sort(key=lambda q:(rank[q['severity']],-max(q['maxGap'] or 0,q['maxFloorPenetration'] or 0),q['id']))
    status=collections.Counter(q['severity'] for q in rows);cover={kind:{'source':source_count[kind],'native':native_count[kind],'sampled':sum(q['kind']==kind for q in rows),'withSupport':sum(q['kind']==kind and q['supportSamples']>0 for q in rows),'withFloor':sum(q['kind']==kind and q['floorSamples']>0 for q in rows)} for kind in sorted(source_count)}
    result={'status':'NATIVE_ARCHITECTURE_TERRAIN_AUDIT_COMPLETE' if not absent and not unknown and not excluded and all(q['floorSamples']>0 for q in rows) else 'NATIVE_ARCHITECTURE_TERRAIN_AUDIT_PARTIAL_COVERAGE','runtimeExclusions':d.get('exclusions',[]),'sourceCoverage':len(src),'nativeCoverage':len(nat),'sampledCoverage':len(rows),'worldExact':worldExact,'byKind':cover,'severityCounts':dict(status),'priorities':rows,'sourceOnly':absent,'unknown':unknown,'excludedScopeIDs':excluded,'thresholds':{'P0':'gap >15 or penetration >8, or >=2 samples gap>8 or penetration>4','P1':'gap>2 or visible floor penetration>1','P2':'gap>0.65 or visible floor penetration>0.5','pass':'only sampled points within limits'},'artApproval':False,'gameplayChanges':False,'deviceFPSVerified':False}
    o.output.parent.mkdir(parents=True,exist_ok=True);o.output.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    out=['# QA BOT — Architecture Terrain Audit','',f'Status: {result["status"]}',f'Coverage source {len(src)} / native {len(nat)} / sampled {len(rows)}. Authoritative world unchanged evidence: {worldExact}.','', '| Kind | Source | Native | Sampled | Support | Visible floor |','|---|---:|---:|---:|---:|---:|']
    for k,v in cover.items():out.append('| '+k+' | '+' | '.join(str(v[x]) for x in ('source','native','sampled','withSupport','withFloor'))+' |')
    out.extend(['','## Prioritized issues (sampled native geometry, world units)','| Priority | ID / kind | X,Z | Max support gap | Max floor penetration | Contact/floor probes |','|---|---|---|---:|---:|---:|'])
    fmt=lambda v:'unknown' if v is None else f'{v:.2f}'
    for q in rows:
        if q['severity'] not in ('P0','P1','P2'):continue
        out.append(f'| {q["severity"]} | {q["id"]} / {q["kind"]} | {q["x"]:.3f}, {q["z"]:.3f} | {fmt(q["maxGap"])} | {fmt(q["maxFloorPenetration"])} | {q["supportSamples"]}/{q["floorSamples"]} |')
    out.extend(['','## Coverage limits',f'Source-only (not loaded/sampled): {len(absent)}. Unknown support evidence: {len(unknown)}. Explicit exterior/decorative exclusions: {len(excluded)}. See JSON for exact IDs, coordinates, worst native sample and limitations.','Support gap and low flat visible-facade/floor candidate penetration are distinct. Heuristic floor classification is not proof of a habitable surface. A buried foundation is not by itself a buried habitable floor. Sample counts are not physical area. Absence of confirmed floor or edge samples cannot establish absence of defects. Severity is QA triage, not visual art approval. No simulation changes, device FPS, CI, release, or full all-map claims.'])
    o.markdown.write_text('\n'.join(out)+'\n');print(json.dumps({k:v for k,v in result.items() if k not in ('priorities','sourceOnly','unknown')},indent=2));return 0

if __name__=='__main__':
    try:sys.exit(main())
    except (AssertionError,KeyError,ValueError,OSError,TypeError) as e:print(json.dumps({'status':'FAIL','reason':str(e)},ensure_ascii=False),file=sys.stderr);sys.exit(1)
