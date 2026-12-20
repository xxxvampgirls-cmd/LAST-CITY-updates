const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../arena/index.html'),'utf8');
const eventBlock=html.slice(html.indexOf("C.addEventListener('pointerdown',e=>{if(!cameraInputAllowed())"),html.indexOf("let stick=$('stick')"));
const twist=html.match(/function twist\(\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(eventBlock.length>1000&&twist);
const listeners={},C={addEventListener:(n,f)=>listeners[n]=f,setPointerCapture:()=>{},getBoundingClientRect:()=>({left:0,top:0,width:800,height:400})};
const box={C,Math,fieldPointers:new Map(),gestureMoved:false,gesturePinched:false,gestureStart:null,pinchStart:null,orbit:0,tiltGoal:0,cameraGoal:.78,
 cameraInputAllowed:()=>true,minimapPoint:()=>null,pinchDistance:()=>{const [a,b]=box.fieldPointers.values();return Math.hypot(b.x-a.x,b.y-a.y)},setCameraGoal:z=>box.cameraGoal=z};
vm.runInNewContext(twist+'\n'+eventBlock,box);
const send=(name,pointerId,clientX,clientY)=>listeners[name]({pointerId,clientX,clientY,pointerType:'touch',button:0,preventDefault(){}});
for(const release of ['pointerup','pointercancel','lostpointercapture']){
 send('pointerdown',1,100,100);send('pointerdown',2,200,100);
 send('pointermove',2,220,100);const first=box.cameraGoal;assert.ok(first>.78,'normal pinch does not zoom');
 send('pointerdown',3,320,270);
 const before=[box.cameraGoal,box.orbit,box.tiltGoal];
 send(release,1,100,100);send('pointermove',2,220,100);
 assert.deepEqual([box.cameraGoal,box.orbit,box.tiltGoal],before,'changing which two fingers are tracked must not jump');
 send('pointermove',3,360,300);
 assert.ok(box.cameraGoal>before[0],'replacement pair did not resume pinch');
 send('pointerup',2,220,100);send('pointerup',3,360,300);
 box.cameraGoal=.78;box.orbit=box.tiltGoal=0;
}
console.log('PASS Classic camera tracks a new pinch pair without zoom, orbit or pitch jump');
