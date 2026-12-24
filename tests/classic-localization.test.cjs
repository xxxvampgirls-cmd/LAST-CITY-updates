const {test}=require('node:test'),assert=require('node:assert/strict');
let L;try{L=require('../arena/classic-localization.js')}catch{}
test('Russian is default and English choice persists independently from game profile',()=>{
 assert.ok(L,'missing localization module');
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 const l=L.create(storage);assert.equal(l.language,'ru');assert.equal(l.text('На базу'),'На базу');
 assert.equal(l.setLanguage('en'),true);assert.equal(l.text('На базу'),'Recall');
 assert.equal(L.create(storage).language,'en');assert.equal(l.setLanguage('xx'),false);
 assert.equal(l.language,'en');assert.equal(l.setLanguage('ru'),true);assert.equal(L.create(storage).language,'ru');
 assert.equal(values.size,1);
});
test('static text and dynamic combat values translate without touching markup or identifiers',()=>{
 assert.ok(L,'missing localization module');
 const l=L.create(null,'en');
 for(const [source,target] of [['Лобби','Lobby'],['  БЛОК  ','  BLOCK  '],['Сад сакуры','Sakura Garden'],['Золото матча: 430 ◈','Match gold: 430 ◈'],['Не хватает 31 ◈','Need 31 more ◈'],['⌂ 6 с','⌂ 6s'],['КОМБО 3/3 · ФИНАЛЬНЫЙ УДАР','COMBO 3/3 · FINISHER'],['attack_01','attack_01'],['LAST CITY','LAST CITY']])assert.equal(l.text(source),target,source);
 assert.equal(l.text(120),120);assert.equal(l.text('Новая неизвестная фраза'),'Новая неизвестная фраза');
 assert.deepEqual(l.missing(),['Новая неизвестная фраза']);
});
test('storage disabled or corrupt must not break the game',()=>{
 assert.ok(L,'missing localization module');
 const l=L.create({getItem(){throw Error('no storage')},setItem(){throw Error('no storage')}});
 assert.equal(l.language,'ru');assert.equal(l.setLanguage('en'),true);
 assert.equal(l.text('Атака'),'Attack');assert.equal(L.create({getItem:()=> 'invalid'}).language,'ru');
});
test('all direct Russian HTML text and accessibility labels have English copy',()=>{
 assert.ok(L,'missing localization module');
 const fs=require('node:fs'),html=fs.readFileSync(require('node:path').join(__dirname,'../arena/index.html'),'utf8');
 const staticHtml=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<!--[\s\S]*?-->/g,'');
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,'\u00a0');
 const rows=[...staticHtml.matchAll(/>([^<>]+)</g)].map(m=>decode(m[1].trim())).concat([...staticHtml.matchAll(/\b(?:title|aria-label|placeholder|alt)=(?:"([^"]*)"|'([^']*)')/g)].map(m=>decode(m[1]??m[2]))).filter(x=>/[А-Яа-яЁё]/.test(x));
 const l=L.create(null,'en');rows.forEach(x=>l.text(x));
 assert.ok(new Set(rows).size>=79);assert.deepEqual(l.missing(),[]);
});
test('compound match notifications translate names and preserve numeric state',()=>{
 const l=L.create(null,'en');
 for(const [ru,en] of [
  ['Цель: башня','Target: tower'],['Куплено: Плазменная катана · 2/6','Purchased: Plasma Katana · 2/6'],
  ['Приказ: На Лорда','Command: Attack Lord'],['Сад сакуры · 3000 × 3000','Sakura Garden · 3000 × 3000'],
  ['ПЕРВЫЙ МАТЧ · 2 / 5','FIRST MATCH · 2 / 5'],['Сложность ботов Эксперт','Bot difficulty: Expert'],
  ['Лорд захвачен: синие · штурм средней линии','Lord captured: blue · push mid lane'],
  ['Кицунэ · ур. 7','Kitsune · Lv. 7']])assert.equal(l.text(ru),en,ru);
});
test('presentation binding restores original text on RU switch and handles later DOM updates',()=>{
 const l=L.create(null,'en'),track=L.createTextBinding(l),node={};
 assert.equal(track(node,'text','Атака'),'Attack');
 assert.equal(track(node,'text','Attack'),'Attack');
 l.setLanguage('ru');assert.equal(track(node,'text','Attack'),'Атака');
 l.setLanguage('en');assert.equal(track(node,'text','Атака'),'Attack');
 assert.equal(track(node,'text','На базу'),'Recall');
 l.setLanguage('ru');assert.equal(track(node,'text','Recall'),'На базу');
 assert.equal(track(node,'aria-label','Камера'),'Камера');
});
test('lobby collections, monster ability, recap and dynamic status strings use accurate English',()=>{
 const l=L.create(null,'en');
 for(const [ru,en] of [
  ['Пончик','Ponchik'],['Удар бамбука','Bamboo Strike'],['Рудное лезвие','Ore Blade'],
  ['Лорд через 0:16','Lord in 0:16'],['При сильном давлении вернитесь на верхнюю линию до падения последней башни.','Under heavy pressure, return to top lane before the last tower falls.'],
  ['Закрыто 45 из 57 · В работе 7 · Ожидают 5','Completed 45 of 57 · Active 7 · Waiting 5'],
  ['Установленная версия: 175.6','Installed version: 175.6'],
  ['Яйца','Eggs'],['Талисманы Сакуры','Sakura Talismans']])assert.equal(l.text(ru),en,ru);
});

// Raw visible and accessibility literals collected by the mobile browser audit.
test("all observed runtime menu, shop, canvas and recap phrases have English copy",()=>{
 const l=L.create(null,"en"),audit=["Монеты: 800", "Яйца: 1", "Победы: 0", "3D: Ниндзя", "Сменить спутника: Кицунэ", "Главное меню", "Сложность ботов", "Опыт до нового уровня", "Мини-карта. Перетащите для обзора. Ввод открывает всю карту.", "Перетащите для обзора", "Счёт матча", "Расширенная арена: просторные фланги и отдельные площадки штабов.  18 башен", "12 лагерей", "2 общие цели.", "Расширенная арена: просторные фланги и отдельные площадки штабов.  18 башен · 12 лагерей · 2 общие цели.", "0 побед / 0 пораж. / 0 ничьих", "только косметика", "КЛАН РАССВЕТА", "Спутник: Кицунэ", "Медалей 3", "Медалей 12", "Медалей 30", "Матчей 5", "Побед 10", "10 персонажей", "развитие 1/10", "Атака 45", "Дальность 76. Уровень коллекции меняет внешний вид, не силу в 5×5.", "HP 345 · Атака 45 · Дальность 76. Уровень коллекции меняет внешний вид, не силу в 5×5.", "Прокачать", "Прокачать · 100 ◈", "Спутник для Ниндзя", "3D-модель: Кицунэ", "Кицунэ — Лисёнок", "Пельмешек — Котёнок", "Пончик — Панда", "Умка — Белый медвежонок", "Улыбашка — Лесной зверёк", "Шустрик — Сурикат", "Тигрица — Белая тигрица", "Полосатик — Енот", "· Верный и настороженный. Держится рядом с героем.", "Опыт дружбы", "40 XP до следующего уровня", "Инкубация", "Развить", "Развить · 0 ◈", "3D-модель", "Раскрыть талисман", "Раскрыть талисман · 0", "Личная коллекция", "Личная коллекция · 0/24", "Выбор для Ниндзя", "Кицунэ — Обычный печать: 0", "Кицунэ — Редкий печать: 0", "Кицунэ — Легендарный печать: 0", "Пельмешек — Обычный печать: 0", "Пельмешек — Редкий печать: 0", "Пельмешек — Легендарный печать: 0", "Пончик — Обычный печать: 0", "Пончик — Редкий печать: 0", "Пончик — Легендарный печать: 0", "Умка — Обычный печать: 0", "Умка — Редкий печать: 0", "Умка — Легендарный печать: 0", "Улыбашка — Обычный печать: 0", "Улыбашка — Редкий печать: 0", "Улыбашка — Легендарный печать: 0", "Шустрик — Обычный печать: 0", "Шустрик — Редкий печать: 0", "Шустрик — Легендарный печать: 0", "Тигрица — Обычный печать: 0", "Тигрица — Редкий печать: 0", "Тигрица — Легендарный печать: 0", "Полосатик — Обычный печать: 0", "Полосатик — Редкий печать: 0", "Полосатик — Легендарный печать: 0", "Открой яйцо выбранного героя: Кицунэ. Если он уже открыт, получишь 160 монет.", "Испытание 1", "Испытание 2", "Испытание 3", "Выбранная карта: Сад сакуры", "Роль Убийца", "Лес. Каждый матч начинается на равных.", "0 / 3 сегодня", "Открыто: 1 из 3 испытаний. Проверь себя в охоте на Лорда.", "Ниндзя / Кицунэ", "5×5 · Ниндзя / Кицунэ", "Карта и текстуры", "Модели и кадры анимации", "Подготовка скелетов героев", "Компиляция материалов и шейдеров", "призови", "Контрпредметы", "Плазменная катана ◇", "+15 атаки", "+100 здоровья", "+22 атаки", "+45 здоровья", "+22 атаки · +45 здоровья", "золото 0", "командный счёт 0 : 0", "Награда: 150 ◈"];
 for(const value of audit)assert.doesNotMatch(l.text(value),/[А-Яа-яЁё]/u,value);
});

test('compound mastery and daily challenge strings translate every segment',()=>{
 const l=L.create(null,'en');
 assert.equal(l.text('До следующего ранга 100 XP · Не влияет на боевые характеристики.'),'Next rank in 100 XP · Does not affect combat stats.');
 assert.equal(l.text('0 / 3 сегодня · обновление в 00:00 UTC · медали открывают титулы'),'0 / 3 today · Refresh at 00:00 UTC · Medals unlock titles');
});
test('current talismans and legacy archive are distinct, including weekly titles and challenge rewards',()=>{
 const l=L.create(null,'en');
 const pairs={
  'Талисманы: 2':'Talismans: 2',
  'Печати наследия · 9':'Legacy seals · 9',
  'Наследие клана · Кицунэ · закрыт':'Clan legacy · Kitsune · locked',
  'Недель 4':'4 weeks',
  'Награда: 150 ◈ + печать наследия':'Reward: 150 ◈ + legacy seal',
  'Архив наград':'Legacy rewards'
 };
 for(const [ru,en] of Object.entries(pairs))assert.equal(l.text(ru),en);
});
