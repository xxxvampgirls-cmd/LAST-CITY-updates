/* Classic's recap reads final objectives; it never changes points, rewards or match state. */
(function(root) {
  'use strict';
  const laneName=['верхней','средней','нижней'];
  const laneObject=['верхнюю','среднюю','нижнюю'];
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  function recap({towers,lordCaptures,side,win,mode}) {
    const down=team=>towers.filter(t=>t.team===team&&t.hp<=0).length;
    const breached=team=>laneName.map((_,lane)=>lane).filter(lane=>{
      const line=towers.filter(t=>t.team===team&&t.lane===lane);
      return line.length>0&&line.every(t=>t.hp<=0);
    });
    const ourLanes=breached(side),theirLanes=breached(1-side);
    let outcome='',hint;
    if(mode==='challenge'){
      outcome=win?'Испытание выполнено: Лорд захвачен':'Испытание не выполнено: Лорд не захвачен вашей командой';
      hint='Соберитесь с союзниками у логова Лорда, прежде чем начать бой.';
    }else if(!win&&ourLanes.length){
      hint=ourLanes.length===1?'При сильном давлении вернитесь на '+laneObject[ourLanes[0]]+' линию до падения последней башни.':
        'Если открыто несколько линий, остановите ближайшую к базе волну и позовите союзников на вторую.';
    }else if(win&&theirLanes.length){
      hint=theirLanes.length===1?'Когда путь открыт, идите с миньонами к базе по '+laneName[theirLanes[0]]+' линии.':
        'Если открыто несколько линий, идите за волной, которая уже ближе к вражеской базе.';
    }else if(count(lordCaptures[1-side])>0){
      hint='Если соперник возьмёт Лорда, соберитесь у средней башни и остановите осаду.';
    }else if(count(lordCaptures[side])>0){
      hint='После захвата Лорда сопровождайте осадного миньона по центру.';
    }else{
      hint='Перед атакой на башню дождитесь своей волны миньонов.';
    }
    return {ourTowers:down(1-side),theirTowers:down(side),ourLords:count(lordCaptures[side]),theirLords:count(lordCaptures[1-side]),outcome,hint};
  }
  function render(input) {
    const {ourTowers,theirTowers,ourLords,theirLords,outcome,hint}=recap(input);
    return '<section class="lcRecap" aria-labelledby="lcRecapTitle">'+
      '<h3 id="lcRecapTitle">Ключевые цели</h3>'+
      (outcome?'<p class="lcRecapMode">'+outcome+'</p>':'')+
      '<p class="lcRecapMetric">Разрушено башен: <b>мы '+ourTowers+' · соперник '+theirTowers+'</b></p>'+
      '<p class="lcRecapMetric lcResultObjective">Захваты Лорда: <b>'+ourLords+' у нас · '+theirLords+' у соперника</b></p>'+
      '<p class="lcRecapHint"><strong>На следующий матч</strong> '+hint+'</p></section>';
  }
  const api=Object.freeze({recap,render});
  if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicMatchRecap=api;
})(globalThis);
