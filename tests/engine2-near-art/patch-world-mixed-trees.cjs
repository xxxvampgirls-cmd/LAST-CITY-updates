let base=require('./patch-world-green-plants.cjs');
function repl(a,b){if(base.split(a).length!==2)throw Error('mixed canopy seam: '+a);base=base.replace(a,b)}
repl("const variantBases={limestone:", "const variantBases={'sakura-rich':'sakura','maple-rich':'maple',limestone:");
repl("if(!grouped.has(key))grouped.set(key,[]);","if(modernWorld?.index===0&&['sakura','maple'].includes(key)){const S=modernWorld.size,xx=Math.round(Math.min(a.x,S-a.x)),yy=Math.round(Math.min(a.y,S-a.y));if(((Math.imul(xx,73856093)^Math.imul(yy,19349663))>>>0)%100<43)key+='-rich';}\n      if(!grouped.has(key))grouped.set(key,[]);");
repl("batches.filter(x=>['sakura','maple'].includes(x.key))","batches.filter(x=>['sakura','maple','sakura-rich','maple-rich'].includes(x.key))");
repl("const old=library.get(b.key),m=b.mesh,source=old.data;","const old=library.get(b.key.replace('-rich','')),m=b.mesh,source=old.data;");
repl("if(records.length!==2)throw Error('expected 2 native tree batches');","if(records.length!==4||records.reduce((n,r)=>n+r.placements,0)!==238)throw Error('expected 238 trees in four native batches');");
repl('assets[b.key]?.fringeCards==="ordinary-airy"','["ordinary-airy","ordinary-rich"].includes(assets[b.key]?.fringeCards)');
repl('/^(sakura|maple|pine|bamboo|house|merchant|inn|villa|forge|castle|shrine|wall|gate|crag|limestone|basalt|peak|ruin|lantern)$/','/^(sakura|maple|sakura-rich|maple-rich|pine|bamboo|house|merchant|inn|villa|forge|castle|shrine|wall|gate|crag|limestone|basalt|peak|ruin|lantern)$/');
module.exports=base;
