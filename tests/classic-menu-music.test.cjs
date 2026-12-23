const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const root=path.resolve(__dirname,'../arena'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),audio=fs.readFileSync(path.join(root,'classic-quiet-audio.js'),'utf8');
test('Owner supplied menu music replaces the previous asset, exact audio',()=>{
 const track=fs.readFileSync(path.join(root,'dance_free.mp3'));
 assert.equal(crypto.createHash('sha256').update(track).digest('hex'),'bf004a9a46517b954c9b1f88aaa1463a1b2232800fa0bce318f2cd6edfb5f3e5');
 assert.equal((audio.match(/new Audio\('\.\/dance_free\.mp3\?v=menu1760'\)/g)||[]).length,1);
 assert.match(audio,/menu.loop=true/);
});
test('Sound enabled on fresh load and starts with normal trusted user interaction',()=>{
 assert.match(html,/let soundOn=true,audioCtx/);
 assert.match(html,/id="soundToggle" data-audio-pending="true" aria-pressed="true"/);
 assert.match(html,/document.addEventListener\('pointerup',classicSoundGesture,true\)/);
 assert.match(html,/document.addEventListener\('keydown',classicSoundGesture,true\)/);
 assert.match(html,/if\(!e.isTrusted\|\|!soundOn\|\|e.target\?\.closest\?\.\('#soundToggle,#lobbyAudio'\)\)return/);
 assert.match(html,/quietAudio\?\.stop\(\);classicMixer\?\.setMuted\(true\)/);
 assert.match(html,/setTimeout\(primeClassicMenu,0\)/);
 assert.match(html,/if\(soundOn&&!classicAudioReady\(\)\)\{enableClassicAudio\(\);syncClassicSoundButton\(\);return;\}/);
 assert.match(html,/quietAudio\?\.sync\(true\)/);
 assert.match(audio,/menu\.paused&&\(!menuPending\|\|force\)/);
});
