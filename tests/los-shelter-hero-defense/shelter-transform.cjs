const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const BASE_SHA='beeae776fd27061d819fbc41ed6fea9ef2dd744d9cef875ee85f65e85cfef930',BASE_BLOB='7ec21a7948733755956706f438a710865cec6042';
const oldBlock=`  options.sort((a,b)=>Number(!direct(p,a,10))-Number(!direct(p,b,10))||D(p,a)-D(p,b));
  st.goal=options[0]||null;st.phase='approach';p.shelterLift=0;p.shelterJump=false;`;
const newBlock=`  // Stable best-choice only. Do not repeat exact terrain clearance in a sort comparator.
  if(options.length>1&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&options.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y))){
   let best=options[0],blocked=Number(!direct(p,best,10)),distance=D(p,best);
   for(let i=1;i<options.length;i++){const q=options[i],b=Number(!direct(p,q,10)),d=D(p,q);if(b<blocked||b===blocked&&d<distance){best=q;blocked=b;distance=d}}
   st.goal=best;
  }else{
   options.sort((a,b)=>Number(!direct(p,a,10))-Number(!direct(p,b,10))||D(p,a)-D(p,b));
   st.goal=options[0]||null;
  }
  st.phase='approach';p.shelterLift=0;p.shelterJump=false;`;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function replaceOnce(s,a,b){assert.equal(s.split(a).length,2,'exact source anchor once');return s.replace(a,b)}
function transform(bytes){bytes=Buffer.from(bytes);assert.equal(sha(bytes),BASE_SHA);assert.equal(blob(bytes),BASE_BLOB);const out=replaceOnce(bytes.toString('utf8'),oldBlock,newBlock);assert.equal(sha(Buffer.from(reverse(out))),BASE_SHA,'exact reverse parity');return Buffer.from(out)}
function reverse(s){return replaceOnce(s,newBlock,oldBlock)}
if(require.main===module){const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);const b=transform(fs.readFileSync(input));fs.writeFileSync(output,b);console.log('candidate',b.length,sha(b),'reverse bytes PASS')}
module.exports={transform,reverse,oldBlock,newBlock,BASE_SHA,BASE_BLOB};
