"""Full skin contact verification and nominal in-place stance slip measurement.
No physical ground forces or device FPS asserted."""
from hyena_contact_review import *
def main():
 f=Rig('actual-pet-studies/Hohotala-Gait-6-Lab.glb');old=Rig('actual-pet-studies/Hohotala-Reduced-half-Lab.glb');H=profile(f)['height'];newRows=[]
 for clip,oldname,meta_file,meta_index in [('walk','walk_lab_fit','hyena-contact-v3-fit.json',0),('run','run_lab_volume','hyena-contact-v4-fit.json',0)]:
  m=json.loads(Path(meta_file).read_text())[meta_index];targets=np.array(m['padTargets']);stance=targets[:,:,1]<.02;new=contacts(f,clip+'_hyena_v15');before=contacts(old,oldname);out=[]
  for a,b in zip(before,new):
   t=np.array(b['times']);gap=np.array(b['gaps']);center=np.array(b['centers']);q=center.copy();q[:,:,1]=gap;delta=q-targets;mask=stance[:-1]&stance[1:];targetV=np.diff(targets[:,:,2],axis=0)/np.diff(t)[:,None];vel=np.diff(center[:,:,2],axis=0)/np.diff(t)[:,None];baselineVel=np.diff(np.array(a['centers'])[:,:,2],axis=0)/np.diff(t)[:,None];oldGaps=np.array(a['gaps']);oldMask=(oldGaps[:-1]<.025*H)&(oldGaps[1:]<.025*H)
   opt=-baselineVel[oldMask].mean();beforeDrift=float(np.sqrt(np.mean((baselineVel[oldMask]+opt)**2))/H);slip=float(np.sqrt(np.mean((vel[mask]-targetV[mask])**2))/H);actualFlight=(gap.min(1)>.025*H)
   row=dict(lod=b['lod'],sampleCount=len(t),stanceRmse=float(np.sqrt(np.mean(delta[stance]**2))),stanceMaxError=float(abs(delta[stance]).max()),actualAirFraction=float(actualFlight.mean()),flightSamples=np.flatnonzero(actualFlight).tolist(),flightDurationApprox=float(actualFlight[:-1].sum()*np.diff(t).mean()),sourceAirFraction=a['noGeometricSupportFrac'],baselineOptimalStanceSlipHeightPerSec=beforeDrift,plannedStanceSlipHeightPerSec=slip,actualMinGap=float(gap.min()),stanceMaxGap=float(gap[stance].max()))
   out.append(row);print(clip,row,flush=True)
  newRows.append(dict(clip=clip,rows=out,old=before,new=new))
 Path('hyena-gait-v15-contact.json').write_text(json.dumps(newRows,indent=2))
if __name__=='__main__':main()
