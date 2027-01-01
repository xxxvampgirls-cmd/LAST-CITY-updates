'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const yaml=fs.readFileSync(require('node:path').join(__dirname,'../.github/workflows/classic-browser.yml'),'utf8').replace(/\r\n/g,'\n');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const body=name=>{const marker='      - name: '+name+'\n',i=yaml.indexOf(marker);assert.ok(i>=0,'missing step '+name);const step=yaml.slice(i+marker.length).split('      - ')[0];assert.ok(step.includes('        run: |\n'));return step.split('        run: |\n')[1]};
const job=name=>{const marker='  '+name+':\n',i=yaml.indexOf(marker);assert.ok(i>=0,'missing job '+name);const after=yaml.slice(i+marker.length);const next=after.search(/^  [a-z][a-z0-9-]*:\s*$/m);return next<0?after:after.slice(0,next)};
const cmds=name=>job(name).split('\n').filter(x=>x.trim().startsWith('- run: node ')).map(x=>x.trim().slice(7));
test('parallel browser jobs execute exactly all prior 16 node commands once, and isolate evidence',()=>{
 const a=cmds('browser-preflight'),b=cmds('browser');
 assert.deepEqual(b,['node tests/classic-browser.cjs']);
 assert.equal(a.length,15);assert.equal(sha([...a,...b].join('\n')+'\n'),'e544a0d657af15da11e8e4bd3451d8351248ddae6b9fa0cb7e616e4ba51eebb0');
 assert.match(job('browser-preflight'),/name: classic-screens-preflight/);
 assert.match(job('browser'),/name: classic-screens\n/);
});
test('parallel behavior shards preserve every previous command, same shell groups and required artifact',()=>{
 assert.match(yaml,/suite: \[audio, lobby, behavior, behavior-pets, behavior-final04, frame-pacing, minion-readability\]/);
 assert.equal(sha(body('Companions and neutral encounters')+body('Companion personality and rig regression')),'a0e445c9d17379566fd42c8f86a188f67ab991cf24f38dd9fa66dc3c5a79f33e');
 assert.equal(sha(body('Grounded hero death regression')),'4d32c69d97b648c2cf6ca48a558ebc182ccdb5e637fbd7c02a7ee2e10aad7b89');
 assert.equal(sha(body('Final04 Sakura model preview')),'c02613734ca5ebdd0018f3597e1053b0b6b8992583d47cfad29b0223bb7c88a1');
 assert.match(yaml,/name: Companion personality and rig regression\n        if: matrix.suite == 'behavior-pets'/);
 assert.match(yaml,/name: Grounded hero death regression\n        if: matrix.suite == 'behavior-final04'/);
 assert.match(yaml,/name: Final04 Sakura model preview\n        if: matrix.suite == 'behavior-final04'/);
 assert.match(yaml,/if: always\(\) && matrix.suite == 'behavior-final04'\n        with:\n          name: final04-sakura-preview/);
 assert.doesNotMatch(yaml,/continue-on-error\s*:/);
});

