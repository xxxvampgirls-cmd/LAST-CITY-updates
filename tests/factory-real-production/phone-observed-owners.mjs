// Exact observed 24 owner records on 046.11.5 Ultra Galaxy S25 FE, 2026-12-31 08:25Z.
// Names and hashes from the user's supplied direct-stack trace. No full key is
// encoded or guessed: the real device creates its own key in scoped preflight.
const row=(mesh,material,keyHash,definesHash,cameraDefine,useInstances,thinInstances,receiveShadows,compileWallMs,matchSeconds,group='static',family='default')=>Object.freeze({mesh,material,keyHash,definesHash,cameraDefine,useInstances,thinInstances,receiveShadows,compileWallMs,matchSeconds,group,family,materialClass:family==='pbr'?'PBRMaterial':'StandardMaterial',submesh:0,materialIndex:0,visibility:1,passName:'Camera MOBA camera',observed:true});
const P='CAMERA_PERSPECTIVE',O='CAMERA_ORTHOGRAPHIC';
export const observedPhoneOwners=Object.freeze([
 // First-perspective spike first: 8 static owners, observed 167.0ms in one interval.
 row('garden sector 96:96','moss / limestone','8fae51f1','33f55dfc',P,false,false,true,29,158),
 row('vermilion stone crossing','river crossings: stone and vermilion','0a72d6a0','78d74859',P,false,false,true,22.9,158),
 row('classic / forge','cedar and lacquer','2a218a0e','bb95915d',P,true,true,true,22.1,158),
 row('distant flora / crag','Nature preview / rock','8bd911f4','607ea669',P,true,true,false,15.9,158),
 row('classic / limestone','Nature preview / limestone','b0d0d8c6','a551d029',P,true,true,true,22.6,158),
 row('static far citadel 1','static distant citadel','78c70f0f','d00872a6',P,false,false,false,15.4,158),
 row('distant flora / sakura','Nature preview / tree','564643db','588704e2',P,true,true,false,16.2,158),
 row('classic / pine','Nature preview / green','d2da47c3','52b00fd8',P,true,true,true,22.9,158),
 row('classic / sakura-landmark','Nature preview / tree','57a01465','a22a40f0',P,false,false,true,31.6,161),
 row('canopy fade limestone','screened limestone','fb67222c','f8fb8731',P,true,true,false,19.6,164),
 row('canopy fade bamboo','screened bamboo','53cf5f24','8047ca8b',P,true,true,false,23.6,175),
 row('canopy fade sakura-landmark','screened sakura-landmark','d6bf0dc2','c0f0bb75',O,false,false,false,24.9,69),
 row('classic / limestone','Nature preview / limestone','07f6c54e','883f130f',O,true,true,true,32.6,187),
 row('classic / sakura-landmark','Nature preview / tree','8253248b','21fb3d74',O,false,false,true,29.3,187),
 row('classic / Falls_flow0','cascade foam','a61a38df','82dc8c48',O,true,true,true,36.3,193),
 row('canopy fade limestone','screened limestone','c70ef3b0','dbeadc8f',O,true,true,false,19.3,195),
 // Dynamic/ambiguous owners are inventory only, not startup preflight targets.
 row('node0','material0','56a363ea','62338a55',P,false,false,false,51.5,158,'ambiguous','pbr'),
 row('tower:1:1686.9000000000003:1313.0999999999997 shell 124131-0','tower:1:1686.9000000000003:1313.0999999999997stone','24ffd736','1d076a0f',O,false,false,true,29.9,98,'dynamic'),
 row('cached-tower:1:0:0','painted-battle','b0c555d7','198b9a14',P,true,true,false,24.5,161,'dynamic','pbr'),
 row('tower:0:2222.096814517792:2700tower:0:300:2055.5405524913276core','tower:0:2222.096814517792:2700tower:0:300:2055.5405524913276core','1e505dba','ed1028d9',P,false,false,true,33.1,163,'dynamic'),
 row('tower:0:2222.096814517792:2700tower:0:300:2055.5405524913276level','tower:0:2222.096814517792:2700tower:0:300:2055.5405524913276level','3910e4a5','ecc895f4',P,false,false,true,15.8,163,'dynamic'),
 row('tower:1:1686.9000000000003:1313.0999999999997flash-8','tower:1:1686.9000000000003:1313.0999999999997flash','a48cbfe9','1a313aee',P,true,false,true,18.3,165,'dynamic'),
 row('jungle-fragment','fragment','3bdbc14e','fc827e63',P,false,false,false,22.3,175,'dynamic'),
 row('cut','fx 6','1011170a','08333aaf',P,true,true,false,23.1,177,'dynamic')
]);
export const observedStaticPhoneOwners=Object.freeze(observedPhoneOwners.filter(x=>x.group==='static'));
