'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'run-phase9-ui-ordinary-diagnostic.cjs'),'utf8'),pins=require('./pins-phase9-ui-ordinary-diagnostic.json');
const i=src.indexOf('function diagnosticUiOutcome('),j=src.indexOf('fs.mkdirSync(output',i);assert.ok(i>=0&&j>i);
const outcome=new Function(src.slice(i,j)+';return diagnosticUiOutcome')();
const gates={exactRoutes:true,exactExternal:true,noPageOrRouteErrors:true,nativeRoot:true,actualFrameHashes:true,noOverrides:true,actualCommittedTerrain:true,navAndWorld:true,strictReady90s:true,actualStockUi:true};
const ui={realAim:true,naturalCounterWard:true,naturalCounterPierce:true,earnedMultitouch:true};
test('even all hypothetical UI evidence green remains strict prior-pixel HOLD',()=>{
 const r=outcome(gates,ui,true);assert.equal(r.nativeUiEvidence.all,true);assert.equal(r.status,'HOLD');assert.equal(r.releaseEligible,false);assert.equal(r.priorPixelParityAccepted,false);assert.deepEqual(r.releaseHoldReasons,['exactPriorPixels']);
});
test('ordinary replay/source/hash failure cannot promote any UI evidence',()=>{
 for(const k of ['exactRoutes','exactExternal','noPageOrRouteErrors','nativeRoot','actualFrameHashes','noOverrides','actualCommittedTerrain','navAndWorld']){
  const r=outcome({...gates,[k]:false},ui,true);assert.deepEqual(r.nativeUiEvidence,{trustedSourceAndReplay:false,aim:false,ward:false,pierce:false,earnedBuy:false,all:false});assert.equal(r.releaseEligible,false);
 }
 assert.equal(outcome(gates,ui,false).nativeUiEvidence.all,false);
});
test('partial native UI evidence remains separate and slow startup adds hold only',()=>{
 const r=outcome({...gates,actualStockUi:false,strictReady90s:false},{...ui,naturalCounterPierce:false},true);
 assert.equal(r.nativeUiEvidence.aim,true);assert.equal(r.nativeUiEvidence.ward,true);assert.equal(r.nativeUiEvidence.pierce,false);assert.equal(r.nativeUiEvidence.earnedBuy,true);assert.equal(r.nativeUiEvidence.all,false);assert.deepEqual(r.releaseHoldReasons,['exactPriorPixels','strictReady90s']);assert.equal(r.releaseEligible,false);
});
test('pins preserve actual A receipt and exact diagnostic candidate, not old manifest or updated thresholds',()=>{
 const a=pins.diagnosticCapture;assert.equal(a.runId,53288716520);assert.equal(a.status,'HOLD');assert.equal(a.exactPriorPixels,false);assert.equal(a.priorPixelParityAccepted,false);assert.equal(a.releaseEligible,false);
 assert.equal(pins.base,'b1f8ae0402845832a0ad5650028cfbb3bc2e09ee');assert.deepEqual(pins.changedRoutes,[]);assert.notEqual(pins.expectedIdentity,pins.priorIdentity);assert.notEqual(pins.expectedRGBA,a.priorRgbaSHA);assert.notEqual(pins.expectedPaint,a.priorPaintSHA);
 assert.deepEqual(pins.routes['terrain-prebake/sakura-ultra2048.png'],{blob:a.pngBlob,sha256:a.pngSHA,bytes:a.pngBytes});assert.deepEqual(pins.routes['terrain-prebake/sakura-ultra2048.json'],{blob:a.jsonBlob,sha256:a.jsonSHA,bytes:a.jsonBytes});
 assert.match(src,/diagnostic must use detached worktree/);assert.match(src,/actual ordinary diagnostic replay did not use exact native A artifact/);assert.match(src,/process\.exitCode=1;/);assert.doesNotMatch(src,/generated\.has|generated\.set/);assert.match(src,/viewport:\{width:832,height:384\}/);assert.ok(src.indexOf('if(!exactReplay)')<src.indexOf('await p.setViewportSize({width:844,height:390})'));
});
