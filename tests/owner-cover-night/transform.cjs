const crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
module.exports=function(base){
 assert.equal(sha(base),'22706d3985f7ded72436b8d17f4a1e2716ec672a56639284ab16fa028b6ba8e7');
 const expr='stealthAlpha:sakuraReadability()?stealthVisual(h).alpha:1',replacement='stealthAlpha:rigStealthAlpha(h,preferBabylon)';
 const anchor='function stealthVisual(h){const cover=inCover(h);return window.ClassicCombatReadability.concealment({sameTeam:h.team===side,inCover:cover,hidden:hidden(h,cover),alive:alive(h)})}';
 const helper='function rigStealthAlpha(h,babylon){if(!sakuraReadability())return 1;const alpha=stealthVisual(h).alpha;if(!babylon||h!==player||alpha!==.45||artParams.get("ownerCoverNight")!=="1")return alpha;const night=window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||"dynamic")?.audioNight;return Number.isFinite(night)?alpha+.23*Math.max(0,Math.min(1,night)):alpha;}';
 const s=base.toString();assert.equal(s.split(expr).length,2);assert.equal(s.split(anchor).length,2);
 const next=s.replace(expr,replacement).replace(anchor,anchor+'\n'+helper);
 assert.equal(next.replace(replacement,expr).replace(anchor+'\n'+helper,anchor),s);
 const out=Buffer.from(next);assert.equal(sha(out),'127a7c37286fc81a5e2c1d326ba92257ba1aabcfb9db3f86bf553f8b19743c61');return out;
};
