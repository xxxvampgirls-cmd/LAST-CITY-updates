const assert=require('node:assert/strict'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
module.exports=function(source,{qa=false}={}){
 assert.equal(hash(source),'5a49d3be17ad2736ea00704f34a91c02785974665cc04d638b6f9e3c3c7c0e07');
 let s=source.toString('utf8'),patches=[
  [" const meter=new B.SceneInstrumentation(scene);", " const meter=new B.SceneInstrumentation(scene);\n // Only the pre-existing opt-in render category diagnostic observes reset;\n // registered after SceneInstrumentation, which resets on beforeAnimations.\n if(categoryProbe)scene.onBeforeAnimationsObservable.add(()=>categoryProbe?.frameReset());\n let completedDrawCalls=null;"],
  ["  try{if(categorySample&&categoryProbe)categoryProbe.end(", "  if(categoryProbe){const current=meter.drawCallsCounter?.current;completedDrawCalls=Number.isFinite(current)&&current>=0?{frame,draws:current,activeIndices:scene.getActiveIndices(),resolution:canvas.width+'×'+canvas.height}:null;}\n  try{if(categorySample&&categoryProbe)categoryProbe.end("],
  ["drawCalls:calls,meanFPS,resolution:", "drawCalls:calls,...(categoryProbe?{completedDrawCalls}:{}),meanFPS,resolution:"]
 ];
 if(qa)patches.push([" let completedDrawCalls=null;", " let completedDrawCalls=null;\n if(settings.get('counterQa')==='1'&&categoryProbe)window.__lcCategoryProbeWitness=()=>categoryProbe?.between(0,Infinity)||[];"]);
 for(const[a,b]of patches){assert.equal(s.split(a).length,2,'anchor');s=s.replace(a,b)}
 let back=s;for(const[a,b]of patches.slice().reverse()){assert.equal(back.split(b).length,2);back=back.replace(b,a)}
 assert.equal(hash(Buffer.from(back)),hash(source));return Buffer.from(s)
}
