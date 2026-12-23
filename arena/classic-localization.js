/* LAST CITY Classic presentation-only localization.
 * Do not translate gameplay identifiers/role strings, save keys, animation names or raw state.
 * The locale is deliberately separate from the saved player profile.
 */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicLocalization=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const KEY='classic.language.v1',CYR=/[А-Яа-яЁё]/;
 const pairs=`· изменено: масштаб и положение ·	· scale and position adjusted ·
Лаборатория	Laboratory
Загрузка арены	Loading arena
CLASSIC · АРЕНА 5×5	CLASSIC · 5v5 ARENA
Подготовка арены	Preparing arena
Подключение графического движка	Starting graphics engine
Этапы подготовки арены	Arena loading stages
Вернуться в лобби	Return to lobby
Пропустить ›	Skip ›
ВЕРСИЯ	VERSION
ПОСЛЕДНИЙ ГОРОД. ПЕРВАЯ БИТВА.	LAST CITY. THE FIRST BATTLE.
ВОЙТИ В ИГРУ　›	ENTER THE GAME　›
Киберсамураи · Арена 5×5 · Эволюция спутников	Cyber samurai · 5v5 Arena · Companion evolution
Заставка	Intro
Звук: выкл	Sound: off
Звук: вкл	Sound: on
Полный экран	Fullscreen
Пять арен · 5 на 5 · сухопутная MOBA	Five arenas · 5v5 · Land-based MOBA
⛶ Экран	⛶ Fullscreen
НАСТРОЙКИ МАТЧА	MATCH SETTINGS
Продолжить игру	Resume game
Графика: 3D	Graphics: 3D
Камера: 38°	Camera: 38°
В лобби	To lobby
▣ Предметы	▣ Items
↻ Новый матч	↻ New match
⏸ Пауза	⏸ Pause
Вся карта	Map overview
На базу	Recall
Камера: далеко	Camera: far
Скорость симуляции	Simulation speed
Скорость ×1	Speed ×1
Скорость ×2	Speed ×2
Скорость ×4	Speed ×4
Сторона	Team
Синие	Blue
Красные	Red
Подготовка к матчу	Match preparation
◇ САД САКУРЫ ◇	◇ SAKURA GARDEN ◇
Подготовка · магазин открыт	Preparation · shop open
Подсказки первого матча	First-match tips
Скрыть обучение	Hide tutorial
Магазин матча	Match shop
Игровое поле	Battlefield
Магазин: золото матча	Shop: match gold
Настройки	Settings
УКРЫТИЕ · ВНЕ ОБЗОРА ВРАГА	CONCEALED · OUT OF ENEMY SIGHT
Масштаб карты	Map zoom
Отдалить	Zoom out
Приблизить	Zoom in
Вернуться к герою	Return to hero
◎ Герой	◎ Hero
WASD / ↑↓←→ · ЛКМ: идти · SPACE: атака · C: камера · F: модуль	WASD / ↑↓←→ · LMB: move · SPACE: attack · C: camera · F: module
Поверни телефон	Rotate your phone
Для полноценной игры используй горизонтальный экран. Матч поставлен на паузу.	Play in landscape for the full experience. The match is paused.
⛶ Полный экран	⛶ Fullscreen
Играть вертикально	Play in portrait
Выйти из матча?	Leave match?
Текущий бой будет завершён без награды. Прогресс коллекции сохранится.	This match will end without a reward. Collection progress is saved.
Продолжить бой	Continue battle
Навыки питомца	Companion abilities
Кицунэ · ур. 1	Kitsune · Lv. 1
Сбор монет	Coin collection
Атака миньонов	Attack minions
Помощь в лесу	Jungle assistance
Замедление	Slow
Щит хозяина	Owner shield
Разведка кустов	Bush scouting
Лисьи огни	Foxfire
Рывок	Dash
Спутник	Companion
Ульта	Ultimate
Атака	Attack
Башни · синие / красные	Towers · blue / red
Герой · уровень / золото	Hero · level / gold
Лорд	Lord
Проверка структуры	Structure check
Нейтральные	Neutrals
Укрытия	Cover
Управление: касание земли или джойстик / WASD · пробел — атака · Q — рывок · E — спутник · R — ульта. Мини-карта открывает обзор. В обзоре нажмите точку, чтобы дать приказ на движение. Боты управляют остальными 9 героями. Локальный 2D-полигон, без сетевого режима.	Controls: tap the ground or use the joystick / WASD · Space — attack · Q — dash · E — companion · R — ultimate. The minimap opens the overview. Tap a point to issue a move command. Bots control the other nine heroes. Local 2D practice arena, no online mode.
Сад сакуры	Sakura Garden
Нео-Токио	Neo Tokyo
Завод «Химера»	Chimera Factory
Ледяная цитадель	Ice Citadel
Последний город	Last City
Ниндзя	Ninja
Ронин	Ronin
Сакура	Sakura
Боец	Fighter
Ханами	Hanami
Убийца	Assassin
Лес	Jungle
Кицунэ	Kitsune
Лесной голем	Forest Golem
Танк	Tank
Роум	Roam
Сиба	Shiba
Они	Oni
Стрелок	Marksman
Золото	Gold
Киберворон	Cyber Raven
Тануки	Tanuki
Маг	Mage
Центр	Mid lane
Котёнок	Kitten
Серебряный ниндзя	Silver Ninja
Демон-волк	Demon Wolf
Хранитель леса	Forest Guardian
Киберскорпион	Cyber Scorpion
Цербер	Cerberus
Лавовый голем	Lava Golem
Мехапаук	Mecha Spider
Энергоголем	Energy Golem
Кибердракон	Cyber Dragon
Лобби	Lobby
Герои	Heroes
Спутники	Companions
Карты	Maps
Награды	Rewards
Испытания	Challenges
Подготовка	Preparation
Задания	Quests
БЛОК	BLOCK
В БОЙ	BATTLE
ПОБЕДА	VICTORY
ПОРАЖЕНИЕ	DEFEAT
ВОЖАК	ALPHA
Вожак стаи	Pack leader
Скарабей	Scarab
Плазмозверь	Plasma Beast
Киберволк	Cyberwolf
Дрон-охотник	Hunter Drone
Рудный жук	Ore Beetle
Хранитель	Guardian
Собраться	Group up
Отступаем	Retreat
На Лорда	Attack Lord
Защищаем башню	Defend tower
Атакуем	Attack
Ночная охота · из гор слышен вой	Night Hunt · howls echo from the mountains
Рассвет · стаи возвращаются в горы	Dawn · the packs return to the mountains
Стая прикрывает раненого вожака	The pack protects its wounded leader
Вожак пал · стая потеряла координацию	The alpha has fallen · the pack is disorganized
Новый вожак собирает стаю	A new alpha rallies the pack
Ночная стая заметила тебя!	The night pack spotted you!
Союзник обнаружил ночную стаю	An ally spotted a night pack
▶ Продолжить	▶ Resume
Укрытие	Cover
Доступен	Available
ПАУЗА	PAUSED`;
 const dictionary=Object.freeze(Object.fromEntries(pairs.split('\n').map(row=>row.split('\t'))));
 const patterns=[
  [/^Золото матча: (\d+) ◈$/,m=>'Match gold: '+m[1]+' ◈'],
  [/^Не хватает (\d+) ◈$/,m=>'Need '+m[1]+' more ◈'],
  [/^⌂ (\d+) с$/,m=>'⌂ '+m[1]+'s'],
  [/^КОМБО (\d+\/\d+)( · ФИНАЛЬНЫЙ УДАР)?$/,m=>'COMBO '+m[1]+(m[2]?' · FINISHER':'')]
 ];
 function create(storage,initial){
  function valid(v){return v==='en'||v==='ru'}
  let language=valid(initial)?initial:'ru';
  if(!valid(initial))try{const v=storage?.getItem(KEY);if(valid(v))language=v}catch{}
  const unknown=new Set();
  function setLanguage(v){if(!valid(v))return false;language=v;try{storage?.setItem(KEY,v)}catch{}return true}
  function text(value){
   if(language!=='en'||typeof value!=='string'||!CYR.test(value))return value;
   const core=value.trim();if(!core)return value;
   let out=Object.hasOwn(dictionary,core)?dictionary[core]:null;
   if(out===null)for(const [pattern,format] of patterns){const match=core.match(pattern);if(match){out=format(match);break}}
   if(out===null){if(unknown.size<1000)unknown.add(core);return value}
   return value.slice(0,value.indexOf(core))+out+value.slice(value.indexOf(core)+core.length);
  }
  return Object.freeze({get language(){return language},setLanguage,text,missing:()=>[...unknown]});
 }
 return Object.freeze({KEY,create,dictionary});
});
