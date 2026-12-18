/* Original procedural audio; no external assets. Classic only. */
window.ClassicImmersiveAudio=function(get){
 let noise,ctx,active=0,last=null,nextStep=0,nextMusic=0,nextAir=0,beat=0,lastFight=0;
 function ready(){const s=get();if(!s.on||document.hidden||!s.ctx||s.ctx.state!=='running')return null;if(ctx!==s.ctx){ctx=s.ctx;noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}return s;}
 function voice(f,d,amp,type='sine',end=f,pan=0,band=0){if(!ready()||active>=24||amp<=0)return;const t=ctx.currentTime,g=ctx.createGain(),o=band?ctx.createBufferSource():ctx.createOscillator();if(band){o.buffer=noise;const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=band;filter.Q.value=.7;o.connect(filter);filter.connect(g);}else{o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+d);o.connect(g);}g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),t+Math.min(.018,d/3));g.gain.exponentialRampToValueAtTime(.0001,t+d);let p;if(ctx.createStereoPanner){p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(ctx.destination);}else g.connect(ctx.destination);active++;o.onended=()=>{active--;o.disconnect();g.disconnect();p?.disconnect();};o.start(t);o.stop(t+d+.01);}
 function announce(line){const s=ready();if(!s||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;try{const u=new SpeechSynthesisUtterance(line);u.lang='ru-RU';u.rate=.94;u.pitch=.82;u.volume=Math.min(1,s.fx*.75);if(u.volume>0&&!speechSynthesis.speaking)speechSynthesis.speak(u);}catch(e){}}
 function effect(kind,source,f=330,d=.1){const s=ready();if(!s)return;const dist=source&&s.player?Math.hypot(source.x-s.player.x,source.y-s.player.y):0;if(dist>700)return;const pan=source&&s.player?Math.max(-1,Math.min(1,((source.x-s.player.x)*s.ca+(source.y-s.player.y)*s.sa)/340)):0;const a=.09*s.fx/(1+dist/150);if(kind==='tone'){kind=f<140?'impact':f>500?'reward':source?'slash':'ui';}
 if(kind==='coin'){voice(1240,.12,a*.5,'sine',1560,pan);voice(1860,.18,a*.25,'sine',1100,pan);}
 else if(kind==='egg'){voice(1,.45,a*.5,'sine',1,pan,1700);voice(330,.8,a*.35,'triangle',880,pan);}
 else if(kind==='magic'){lastFight=performance.now();voice(120,.55,a*.6,'triangle',740,pan);voice(1,.4,a*.35,'sine',1,pan,2900);}
 else if(kind==='impact'||kind==='tower'){lastFight=performance.now();voice(95,.23,a,'sine',32,pan);voice(1,.19,a*.6,'sine',1,pan,kind==='tower'?350:850);}
 else if(kind==='slash'){lastFight=performance.now();voice(1,.14,a*.65,'sine',1,pan,2200);voice(f,.12,a*.3,'triangle',f*.65,pan);}
 else if(kind==='step'){voice(1,.095,a*.35,'sine',1,pan,source?.surface==='water'?1600:480);}
 else if(kind==='reward'||kind==='victory'||kind==='start'){[1,1.25,1.5].forEach((n,i)=>voice(440*n,.3+i*.08,a*.35,'sine',440*n,pan));}
 else if(kind==='defeat'){voice(180,.6,a*.6,'triangle',65);}
 else {voice(f,Math.min(.22,d),a*.35,'sine',f*.85,pan);}
 }
 function tick(){const s=ready();if(!s){last=null;return;}const now=performance.now(),p=s.player;if(s.match&&!s.paused&&p){if(last&&Math.hypot(p.x-last.x,p.y-last.y)>2&&now>nextStep){effect('step',p);nextStep=now+280;}last={x:p.x,y:p.y};}else last=null;
 const combat=s.match&&now-lastFight<3500;const scale=[0,2,4,7,9],root=[196,220,174,233][Math.abs(s.map||0)%4];if(now>nextMusic){const f=root*Math.pow(2,scale[(beat*3+Math.floor(beat/5))%5]/12);voice(f,.65,.025*s.music,'sine',f);voice(f*2,.25,.012*s.music,'triangle',f*2);if(combat)voice(root/2,.18,.025*s.music,'sine',root/3);beat++;nextMusic=now+(combat?330:720);}
 if(now>nextAir){voice(1,1.8,.014*s.ambient,'sine',1,0,s.match?450+((s.map||0)%4)*180:700);nextAir=now+1900;}
 }
 const timer=setInterval(tick,100);return {effect,announce,dispose(){clearInterval(timer);}};
};
