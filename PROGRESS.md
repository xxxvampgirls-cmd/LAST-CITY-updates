# LAST CITY Classic 137 DEV

## Classic · Итог матча и следующий шаг · 2026-12-19

Итог показывает, сколько башен разрушила каждая команда и кто захватил Лорда. Одна подсказка основана на фактах матча, но не выдаёт их за единственную причину исхода. В Chromium проверены обычная победа и поражение, оба исхода испытания, размеры от 320×568, награды и обе кнопки без прокрутки. Боевые правила и Evolution не менялись.

## Classic · Читаемость роботов-миньонов · 2026-12-19

На светлой дороге команды различаются по цвету корпуса и форме знака: ромб либо двойные полосы. Оригинальный робот, анимация, баланс и число активных пакетов поз сохранены. [Кадры одинакового столкновения 844×390 и замеры](docs/classic-minion-readability.md).

## Classic · Живой магазин и цель на карте · 2026-12-19

Магазин стал компактным, у каждого предмета показана нехватка золота матча, фокус возвращается после закрытия. Бой продолжается как прежде. Карточка Лорда показывает его состояние и подсказывает атаку или оборону, прыжок камеры не двигает персонажа. Итоговый экран теперь сообщает о захватах Лорда. Исходные цены, награды, таймеры, боевые правила и Evolution не менялись.

## Classic · Понятный первый матч · 2026-12-19

Для нового игрока главным действием стал первый матч с подсказками. В матче указатели ведут к линии, первой цели, золоту и башне; сообщения боя больше не прячутся под обучением. Подобранное после первого удара золото учитывается, даже если урок ещё показывает способности. Правила боя, цены, звуки и Evolution сохранены. Проверены фактические WASD и сенсорный джойстик, выбор Нео-Токио, закрытие обучения и обычная кнопка «В бой» после закрытия.

## Classic · Тише и различимее шаги · 2026-12-19

Шаги героя игрока примерно на 6 дБ тише при прежней настройке FX. У героев различаются удар пятки, перекат, шорох подошвы и звук экипировки на шести поверхностях. Те же варианты доступны в Audio Studio. Ходьба и звук проверены через WASD и сенсорный джойстик. Игровое движение, остальной звук и Evolution не менялись. [Сравнение RMS и пиков](docs/classic-footsteps-check.md).

## Classic · Звуки Энергоголема и Хранителя · 2026-12-19

У Энергоголема слышны каменные шаги, кристаллические удары и обрушение; у Хранителя — свой характер движения, атаки и гибели, отдельный сигнал подготовки и фактической ударной волны. Сигналы позиционные, без речи и с ограничением наложения. В Audio Studio доступны восемь новых превью. Урон, награды, щит Хранителя и таймеры возрождения не менялись.
## Classic · Меньше передач неизменных поз · 2026-12-19

Babylon.js перестал повторно отправлять одинаковые матрицы объектов. В одинаковой 120-кадровой сцене API загрузок: 736 → 87, 10 кадров побайтно совпали. Это не замер FPS на телефоне или RTX 3060. [Устройство и сравнение](docs/classic-pose-batch.md).

## Classic · Тихие звуки лис-спутников · 2026-12-19

Призыв, настороженность, игра, воссоединение и победа имеют отдельные оригинальные сигналы без речи, по пять вариантов. Звуки позиционные, тихие и привязаны к реальным событиям, а не к кадрам анимации. Вражеские питомцы не выдают позицию команды. Все пять сигналов есть в Audio Studio; механику, модели, музыку и Evolution не меняли.

## Classic · Хват молота Кицунэ · 2026-12-19

Положение молота настроено по деформированной ладони конкретной модели Кицунэ. Зазор в стойке 4,47 → 1,46 и при выбранной фазе взмаха 4,66 → 1,30. Негативных изменений размера оружия, боевого урона или анимаций других бойцов нет. [Кадры WebGL](docs/classic-checks/kitsune-hammer-grip.jpg).

## Classic · Пересадочные кварталы Нео-Токио · 2026-12-19

- Две зеркальные станции за центральным районом, новые дворики и разметка. Здания на прежних препятствиях, никаких новых коллизий. 60 старых подходов и четыре маршрута к новым кварталам проверены. [Детали](docs/classic-neo-tokyo-outer-districts.md).
## Classic · Танцующее лобби, экономика матча и спутники · 2026-12-19

- Десять индивидуальных скелетных танцев под исходный трек, пять фонов карт, фазовая синхронизация при смене героя, выключатель танцев и ползунок музыки. Карты сверху, портреты снизу. [Детали лобби](docs/classic-dancing-lobby.md).
- Короткие сигналы получения своих монет, удачной покупки, награды, уровня, треска скорлупы и появления спутника. Банк доступен в Audio Studio. Одновременный сбор трёх монет не утраивает звук.
- Лисы реагируют на видимую угрозу, обходя хозяина. Боты уклоняются от прицельной атаки Дрона, не получая защиты от Лорда. Баланс героя, Дрона и Лорда не менялся.
- Опциональный замер времени кадра через `?framebench=1`, включая 1% low. Это инструмент для замера, не подтверждение 120 FPS. [Сценарий замера](docs/classic-frame-bench.md). Evolution и исходный трек не изменены.

## Classic · Индивидуальные звуки ульт · 2026-12-19

У десяти героев и прежнего варианта Ронина появились отдельные звуки запуска и подтверждённого попадания ульты. При ударе по группе звучит один контакт вместо наложения, а блок щитом сохраняет свой звук. Все 22 сигнала доступны в Audio Studio. Урон, тайминги, визуальные эффекты и Evolution не менялись.

## Classic · Звук дальних атак · 2026-12-19

Тетива и стрела отличаются от запуска и попадания магического снаряда. Пять оригинальных вариаций каждого из четырёх сигналов, позиционная громкость и ограничение повторов. При промахе звук попадания не звучит, а щит сохраняет отдельный звук блока. Четыре сигнала доступны в Audio Studio. Урон, тайминги боя, графика, музыка и Evolution не менялись.

## Classic · Плазменные сады · 2026-12-19

- Обсидиановая чаша, узкие бирюзовые каналы и голубые кристаллы на двух существующих камнях Сада сакуры. Проверены оба лагеря, четыре подхода, 24 секунды возрождения и 40 монет. [Устройство и проверки](docs/classic-sakura-plasma-reactors.md). Evolution не менялась.

## Classic · Звук башен и роботов · 2026-12-18

У башни отдельно звучат запуск снаряда и разрушение, у роботов — короткий электрический импульс и отключение. Четыре варианта каждого эффекта, позиционная громкость, лимиты одновременных сигналов и запас для разрушения башни в массовом бою. Звуки синтезируются из оригинальных слоёв в браузере без загрузок и доступны в Audio Studio. Существующие урон, тайминги, анимации, музыка и Evolution не менялись.

## Classic · Записанные звуки ближнего боя · 2026-12-18

Взмах, лёгкое и тяжёлое попадание, удар по укреплению и блок щитом звучат по-разному. Взмах идёт с началом атаки, контакт только после подтверждённого попадания. Записи CC0 и их слои доступны в Audio Studio; Opus с запасной копией MP3, пространственное затухание и защита от наложения. Урон, анимации, лобби, музыка и Evolution не менялись. Источники: [Classic contact audio](docs/classic-contact-sources.md).

## Classic · Карты и герои в одном лобби · 2026-12-18

Пять карт сразу наверху, герой и спутник в центральной 3D-сцене, десять портретов внизу. Кнопка входа показывает выбранную карту. Выбор карты сохраняется между запусками и не пересоздаёт просмотр героя. Добавлена навигация клавишами по картам. Вертикальное меню больше не повёрнуто боком; бой сохраняет существующее поведение. Проверены 320×568, 360×640, 844×390, 1280×720 и реальный запуск Нео-Токио с Кицунэ. Музыка, Evolution и игровой баланс не менялись.

## Classic · Оригинальная музыка лобби · 2026-12-18

Автор предоставил и разрешил опубликовать оригинальный `dance_free.mp3` (mangust_music, Suno). В меню трек сохраняет позицию при смене героя, затихает за 2 секунды при входе в бой и продолжается после возвращения. Исходный MP3 не перекодирован.

## Classic · Premium Sound Design, первый этап · 2026-12-18

Единый микшер с четырьмя каналами, шаги по шести поверхностям, новые фоновые слои карт и Audio Studio без реплик. Переход музыка меню → матч занимает 2 секунды. Файл `dance_free.mp3` ещё нужен: проверка перехода использует только тестовый сигнал, которого нет в сборке. Скелеты, модели, графика, баланс и Evolution не менялись. См. [Classic audio](docs/classic-premium-sound.md).

## Classic · Центральный квартал Нео-Токио · 2026-12-18

- Центральный район: японские городские павильоны, новая разметка без ярких сплошных линий, низкие укрытия и контрастные площадки боссов. Внешние кварталы пока прежние.
- Проверены 60 подходов, два завершённых матча и сенсорное управление в Chromium. [Кадры и замеры](docs/classic-neo-tokyo-crossing.md).
- Premium Sound Design добавлен отдельным этапом в MASTER_PLAN. Звук, модели, баланс и Evolution в этом выпуске не менялись.

## Classic · Инеевая кузница Киберволка · 2026-12-18

- Оба лагеря получили металлический двор, дорожные вставки и медный маховик на прежней скале. Киберволк контрастирует с приглушённым полом.
- Подходы, возрождение через 24 секунды, награда 40 золотых и отрисовка всех 10 геройских скелетов проверены. [Кадры и ограничения замеров](docs/classic-sakura-cyberwolf-foundry.md).

## Classic · Зеркальные руины Скарабея · 2026-12-18

- Два лагеря получили отдельные дворы и песчаные руины на старых твёрдых скалах; таймер и награда 40 сохранены.
- После звукового обновления восстановлена загрузка моделей и скелетных анимаций: страница и бой используют один микшер.
- [Проверки и игровые кадры](docs/classic-sakura-scarab-ruins.md). Evolution не менялась.

## Classic · Святилище Лорда · 2026-12-18

- Оригинальное многоуровневое святилище с колоколом над непроходимой частью реки и контрастная сухопутная арена. Если кровля закрывает героя, она плавно становится прозрачной.
- Старые маршруты, матч, таймер, награда 200 золотых и Evolution сохранены. [Проверки и сравнение кадров](docs/classic-sakura-lord-sanctuary.md).

## Classic · Две крепости Сада сакуры · 2026-12-18

- Широкий Дворец Лазурного сада и многоярусный Бастион Багрового клёна дополняют различия сторон карты. Оригинальная геометрия и единый материал на секции; размеры коллизий, здоровье, защита и разрушение сохранены.
- Одинаковый ракурс до и после: [кадры браузера](docs/classic-checks/sakura-fortresses.jpg), [замеры и ограничения](docs/classic-sakura-fortresses.md).


## Classic · Sakura Battleground · 2026-12-18

- «Сад сакуры» (3000×3000): новая карта рельефа вокруг существующих скал, разные светлая и тёмная стороны, более мягкие края дорог, прибрежные растения и три заново собранных каменных моста. Другие карты и Evolution не переделывались.
- Сначала проверена центральная переправа; затем тот же стиль применён ко всему «Саду сакуры». Размеры, центры кампусов, укрытия, коллизии, защита башен, навигация и награды сохраняются.
- Единый запечённый атлас, разбиение земли по секторам для отсечения камерой, существующие Thin Instances/LOD, пресеты Low/Medium/High/Ultra; [игровые кадры до и после](docs/classic-checks/sakura-battleground-before-after.jpg).
- Браузерная регрессия проверяет три линии, три моста, 34 контрольные точки и механику восьми типов существ. Физические Android и RTX 3060 не измерялись. [Детали и источники](docs/classic-sakura-battleground.md).


## Classic · Первый матч и доступная осада · 2026-12-18

- `MASTER_PLAN.md` фиксирует исходный релиз, аудит 20 систем, приоритеты и ворота публикации. Исходная рабочая точка — `009b6a5`.
- В лобби появился необязательный первый матч с подсказками. Шаги отмечаются по настоящему движению, урону, способности, подбору золота и удару по башне; можно пропустить или запустить снова из «Снаряжения». Результат урока сохраняется локально. Матч, управление, награды и баланс не подменяются.
- Ближний Ниндзя до этого не доставал до открытой базы из-за её коллизии. Теперь удар достигает края, а непрорванная база по-прежнему защищена: браузерная проверка 1900 → 1853 HP без входа в коллизию 106.
- Проверки первого входа, осады, лагерей и профиля добавлены к существующему Classic CI. Снимок: `docs/classic-checks/first-match-before-after.jpg`.
- Аппаратные 120 FPS на RTX 3060 и физические телефоны не измерялись в этом этапе.

## Classic · Living Arenas, Respawn & Sakura · 2026-12-18

- По восемь отдельных оформлений лесных территорий и эффектов возрождения. Таймер зависит от времени матча; монеты и расписание сохранены. Площадки боссов обрезаны по берегу. В пяти вариантах карты проверены маршруты и доступность всех 62 мест установки.
- Сакура возвращена в выбор героев с оригинальной 3D-моделью, нагинатой, собственным скелетом, 22 клипами и портретом той же модели. Боевые характеристики и прежний вариант лисёнка сохранены. Остальные девять моделей по этому этапу не заменялись.
- Не делались замеры на физическом Android или RTX 3060. См. docs/classic-living-arenas.md.

## 16 декабря 2026 — PR №4

Игровой код 19849b3. Карта 3000×3000, камера 360°, сенсорные жесты, самостоятельная лиса, башни, LOD растительности, WebGPU и резервный WebGL. Evolution без изменений.

- GitHub Actions 49737450903 прошёл. WebGL, настольная и мобильная эмуляция, матч 5×5 до разрушения базы, счёт 51–97.
- Edge, RTX 3060, WebGPU, 1920×1080 без VSync, лимит 120. За 1801,56 секунды отрисовано 214278 кадров. Среднее 119 FPS (119,03). 1% Low через 15 минут 53,6 FPS, итог 53,8 FPS. P95 15,8 мс, P99 17,7 мс, максимум 63,3 мс. Стабильные 120 FPS не достигнуты.
- Два матча с ботом вместо игрока завершены, 15–28 и 25–56. JS heap 91,6–165,9 МиБ, кэш геометрии 35,8 МиБ. Лиса активна в 60 из 60 замеров.
- Отдельный короткий замер общего плана WebGPU показал 254 Draw Calls. Более ранний WebGL при 1280×720 показал снижение с 2632 до 318 и с 2,27 до 1,51 млн треугольников.
- На промежуточных сборках проверены поворот, три моста, коллизии, возврат лисы, 26 клипов каждого Ronin и 13 лисы. Последняя дополнительная серия локальных WebGL-проверок прервана до записи результатов.
- Далее проверить микрофризы при вращении и смене масштаба, реальные телефоны, контакт лап и стоп с рельефом. Эмуляция не измеряет производительность телефона.

## Classic 169 · Character & Combat · 2026-12-16

Проверка Blender 4.5.17 через tests/inspect_cast.py. В столбце весов указано число костей с влиянием на вершины. У всех исходных скелетных моделей нет вершин без весов и сумм вне допуска 0,01. Это не проверка анатомии. У статических моделей игра и Character Studio строят приближённый скелет из 17 костей, веса требуют ручной проверки.

|Файл|Кости GLB|С весами|Клипы GLB|В Studio|
|---|---:|---:|---:|---:|
|mayk.glb|0|0|0|24|
|voron.glb|0|0|0|24|
|iskra.glb|0|0|0|24|
|oni.glb|0|0|0|24|
|zhbec.glb|0|0|0|24|
|nexia.glb|0|0|0|24|
|syndicate.glb|0|0|0|24|
|krayn.glb|0|0|0|24|
|Ronin_LVL100_v109_Lite.glb|46|32|26|26|
|Ronin_LVL1_v109_Lite.glb|46|32|26|26|
|lord_rigged.glb|19|19|6|6|
|lord2_rigged.glb|19|19|6|6|
|juk_rigged.glb|24|24|6|6|
|cherepaha_rigged.glb|18|18|6|6|
|animal_fox.glb|19|18|13|13|

В Edge tests/classic-studio.cjs переключил 281 клип с переходом к середине. Проверено воспроизведение, качество всех фаз пока не подтверждено. Для исходных GLB использованы оригинальные клипы. Для восьми статических героев экспортированы дельты поз Quaternius Universal Animation Library CC0 из локальной библиотеки LAST_CITY_Animation_Library_v1.blend через tests/export-ual.py. Это общий набор с разными профилями. Точки ближних атак оценены по выносу кистей или стоп в исходной анимации, контакт оружия в игре ещё проверять. У Ронина сохранены прежние маркеры. Введены разные дистанции входа и выхода из стойки. Лагеря патрулируют, лечатся дома и проигрывают гибель.

Открыто: voron.glb и syndicate.glb идентичны. Нужна отдельная модель Синдиката. Проверить стопы, хвост, кисти, развороты, атаки, переходы и препятствия в полном матче. Сакура и робот остаются на прежнем рендере вне этой таблицы. Мобильное устройство, долгий матч, память GPU, 120 FPS и публикация не подтверждены.

Edge, tests/classic-cast.cjs. В контролируемом бою зарегистрировано движение костей у всех восьми героев с динамической привязкой. После исправления ролей Ворон запускает Bow_Shoot, Синдикат Pistol_Shoot. Короткая выборка 2,5 с на старте матча до контрольного боя. 1280×720 — 60,08 FPS, JS heap 305 МБ, до замера 51,1 с. 844×390 с эмуляцией касания — 60,07 FPS, 319 МБ, 29,3 с. В первом CI тест ждал блок Ронина на стандартном персонаже. Добавлен явный выбор. Для застрявшей по пути на базу лисы разрешено восстановление позиции.

Edge на 24ebefe, tests/classic-browser.cjs завершён успешно. Короткий замер requestAnimationFrame 5 секунд в начале матча — 60,05 FPS, P95 17,1 мс на ПК и 60,05 FPS, P95 17,3 мс с эмуляцией касаний. Блок, уклонение, перекат, вращение, вызов питомца, мини-карта и смена уровня Ронина сработали в обоих режимах. На ПК проверены перемещение, последовательность Attack01–03, JumpAttack, изменение HP, Death и Respawn. Ускоренная симуляция десяти героев с шагом 50 мс дошла до конца за 2536,52 игровых секунды. Счёт 11–11, базы 1900–0. Отдельная проверка freePetAI в Node подтвердила однократный возврат застрявшего питомца на базу после смерти хозяина. Длительный рендер всего матча и физический телефон не тестировались.

Продолжение PR 5. Новый профиль выбирает Ниндзя (mayk.glb) с Кицунэ. Для Ронина v109 сохранён вход ?ronin=1. Маяк использует WD4HkERcXe, Синдикат lJQ0Xsfgv9, Ворон сохраняет voron.glb. Старая таблица отражает первый срез. В Character Studio теперь 9 моделей с динамической привязкой и 33 общими клипами UAL. Для ниндзя сделана отдельная игровая секира с коррекцией обеих рук. Привязка кистей не гарантирует контакт каждого пальца. Изменены профили суставов, веса и продвижение циклов по расстоянию. Проверены игровые кадры всех 10 героев, лисы и 4 нейтралов, включая принудительное возрождение боссов. Edge WebGPU с отключённой синхронизацией, окно 1920×1080, рендер 1648×928. Короткие выборки onAfterRender по 3,6 с дали 60,24 / 119,59 / 378,23 при 60 / 120 / Unlimited. P95 соответственно 23,2 / 14,7 / 3,7 мс. Счётчик движка не измеряет вывод на монитор. Стабильные 120 не подтверждены. В проверке команд перекат блокировался продолжающейся атакой. Повторить после завершения атаки.

Edge tests/classic-ninja.cjs. Принудительно проверены появления скарабея, черепахи, Лорда и Хранителя. Зарегистрированы три клипа атак, блок, уклонение, перекат, Раскол и Лунная буря. В восьми выборках отклонение сустава от цели IK меньше 0,001 высоты. Для отхода назад используется боковой клип. Конечный контакт лезвия и постановка стоп требуют проверки по всем кадрам. В Studio выявлен лишний поворот Ворона, Синдиката, Крайта и Маяка. Удалён из общего загрузчика. Портрет снят с игрового GLB через Studio. Следующий шаг после CI — проверка PR 5 перед слиянием. В production не публиковать автоматически из DEV.

17.12.2026 • База main 9e1ebc3, опубликованный Classic 170 DEV проверен через Edge, WebGPU. Исправлено рассогласование позы удара с игровым временем. Добавлена коррекция кистей ниндзя и отступ от лица. В mayk.glb нет фаланг. Бег учитывает пропорции героев, лиса выбирает свободную сторону и отталкивается от союзников. Боссы используют патруль и преследование с возвратом. Для волка, плазмозверя и дрона добавлены фазы движения отдельных частей исходной геометрии, без выдачи их за скелетный захват. classic-ninja.cjs прошёл в Edge, включая возрождение боссов, комбо и пять команд. Точность контакта пальцев и лезвия требует отдельной проверки.

Classic 171 DEV. Домашняя сцена использует игровые модели mayk, fox и исходную геометрию Classic для робота. Добавлены силуэты квартала и крепости, сакура, объёмные кнопки, вертикальная раскладка, варианты домов в окружении. В Edge на 1280×720, 844×390, 390×844 проверены габариты меню, сделаны снимки, проверен вход в WebGPU. classic-systems.cjs — башня развёрнута на 180°, после захвата выстрелила по цели с ошибкой направления 0 рад в измеренной выборке. Коллизия, руины, возрождение плазмозверя и возврат лисы проверены. Ускоренный матч с шагом 50 мс завершён за 3094,22 игровой секунды со счётом 39–50. На время отсутствия героя в кадре приостановлены группы скелетной анимации.

WebGL Edge ?gpu=0&ronin=1, classic-orbit.cjs. Проверка симметрии сравнивала живые координаты гуляющих нейтралов. Теперь проверяются места появления. Повторно прошли три моста, непроходимый берег и скала, поворот на 360°, наклон и сенсорный жест, возврат лисы после потери и гибели героя, 5 монет и 40 золота, возрождение, захват цели и разрушение башни. Edge WebGPU RTX 3060 1920×1080 с выключенной синхронизацией, лимит 120, 8 секунд на режим. Среднее / 1% Low в FPS — крупный план 119,2 / 47,0, вся карта 115,3 / 83,8, вращение 110,1 / 72,6, поле 119,4 / 55,0. Стабильные 120 FPS не достигнуты. Дальше — профилирование редких длинных кадров, отдельные фаланги и покадровая проверка контакта ног.

Classic 172. Боковые кадры 171 показали неподвижные ноги при активном Jog_Fwd_Loop. В Blender у Walk_Fwd_Loop не назначался слот OBArmature.001. Исправлены привязка слотов, выборка по пройденной дистанции, колени, опора и высота подошв по матрицам скиннинга и высоте карты. Для лисы и четырёх GLB лесных существ добавлена коррекция конечностей через узлы импортированного скелета. Исправлены ориентация монстров и шаг Сакуры. Для оригинального робота добавлены отдельные Walking и Running, 24 фазы шага и калибровка подошв. Встроенный робот добавлен в Blender-аудит. При тесте используется настоящий рендер матча и контролируемое перемещение по боковой дорожке. Не считать успешный запуск клипа доказательством качества шага.

Classic 172. Keyboard match side capture in tests/gait-match.jpg and controlled jog in gait-run.jpg. First two rows v171, last two v172. Check-stride measures deformation, clearance and pooled median stance displacement. Slots 1–9 median under 0.001 at 42 and 98. Individual steps can still slip. Boss penetration up to 1.56 world units. Rigid robots and drones require visual inspection.

## World-space stance checkpoint after 172
Nine cast profiles passed check-stride.py in Edge at 42 and 98 (18 captures). Run node tests/stride-continuity.mjs for toe-off/landing derivative checks. tests/stance-comparison.jpg shows previous and new ninja jog, two rows each. The checks cover straight movement and pooled contact medians only.
Blender 4.5.17 background build-control-rigs.py and roundtrip-controls.py passed with 9 editable prototypes, 28 bones each. Static GLBs are for inspection only and have no clips. Runtime still uses existing Classic meshes and UAL. Before replacing them verify extreme poses, shoulders, digits, FK/IK switch, bindings, turns, weapon sockets and baked actions. Fox companions, other rigs, performance and full visual approval remain open.

TURN=1 node tests/classic-real-step.cjs turn173 passed locally in Edge. Ninja keyboard reversal exceeded 2.7 radians, returned to Sword_Idle. Settled 120 ms drift below 0.000031 per foot. Maximum absolute lowest sole offset across the 18 straight sequences was 0.094 walking and 0.154 jogging (world units). Does not validate every contact during turns.

## Classic character skin checkpoint
Nine heroes in Edge. 27 controlled sequences (42 walk, 98 jog, -1 primary strike) from finalSkin with corrected retakes in strikeFix and lastSkin, assembled in verifiedSkin. check-stride.py and check-skin.py passed. Peak edge growth relative to bind height was 3.90%, 4.35%, 4.72% respectively across 216 sampled poses. No sampled edge above 5%. This does not certify alternate attacks, every frame, mobile performance or other creatures. Eight skin influences in Classic only. Keep Evolution unchanged.

## Sakura Citadel — road clearance
Replaced random Classic blockers with paired ridge sites and moved ambush brush off paved routes. Edge ?worldAudit exported 503 measured tree/building footprints. tests/citadel-routes.cjs passed for radii 10, 16 and 22 with 18 lane towers and access to all 12 camps, two bosses, three bridges and lane exits. Grid is a conservative sample around solid bodies, not a full match simulation.

## Sakura Citadel — visual districts
Reused Classic GLBs for cherry and pine precincts, bamboo stands, temple ruins, cliff clusters, camp arcs and guardian groves. Tint and objective markings baked into terrain. Local WebGL match passed the same grid checks with 592 measured footprints. Short rotating overview still showed uneven frame times.

## Sakura Citadel — final pass
Grouped perimeter groves, nearby drifting petals and fireflies, no extra dynamic lights. Final desktop and touch Edge matches passed validate() with 10 heroes, 34 game pathfinder queries and 566 measured footprints. WebGL RTX 3060 at 1280x720 viewport, adaptive 1178x662, 3.5 s samples. Mean FPS 113.6–119.3 by view, 1% low 52.6–70.1, draws 61–223, JS heap 381–434 MiB. No sustained 120 guarantee. Touch was emulated. Full match balance, every prop height and real device thermals remain unverified. See tests/citadel-assets.md.

## Classic treasure
LC mint and crystal thin instances. Awards stay 40, 125 and 200. Both teams use nearest living hero under 42 after 0.55 seconds. Claims are settled once before cosmetic travel. Edge test classic-treasure.cjs verified enemy ownership, no early payout and duplicate rejection. Original Web Audio chime uses the FX bus setting.

## Combat effects DEV only
Keep codex/classic-combat-fx separate from the coin release (3c24bfbc). stormB exposed draw3DOverlay dereferencing f.b on particle-only events. Both canvas passes now skip these events. Recheck attack timing, ultimate telegraphs, hero deaths and monster transitions, debris lifetime, reduced flashes, audio, hit stop, mobile performance and HUD before merging. Use tests/classic-treasure.cjs. No changes to Evolution.

## Combat FX stage 1
Integrated main 69bef8c with coin pickup and monster AI. Edge cut, charge, discharge and opposing pickups 40/125/200 passed without the previous overlay error. Blade trace samples actual axe transform. See tests/strike-phases.jpg. Further death and destruction work separate. No mobile frame-rate claim.

## Combat FX stage 2
PR 11 deployed separately at 233659a8. Existing monster Death clips blend over 140 ms, with varied timing, impact debris and a final fade. Tower pieces fade into the original collidable ruin. Edge classic-fall.cjs verified beetle defeat, visible respawn, destroyed tower hp 0, collision radius 18 and zero surviving destruction effects. See tests/fall-phases.jpg. Remaining work includes visual review of both boss deaths, individual hero death poses, damage cracks and sustained performance on mobile. No credit purchases.

## Publication hold PR 12
GitHub Actions 50150898375 failed twice at tests/classic-browser.cjs line 72 after reset(0) and 72000 simulation ticks. Both bases remained at 1900 HP after 3600 s. Scores 5–1 and 0–1. Local beetle and tower checks passed. No stage 2 deployment. Investigate wave state, stuck navigation, protected tower ranks, and compare the same seed on main. Keep the victory assertion intact. Stage 1 is live at 233659a8.

## Classic — automatic match stall
Before: 9/10 bots retreating at 480 s, both bases 1900. Lane fallback points outside the 115 healing radius caused permanent retreat. Assigned separate recovery targets at radius 110 (solid clearance 106). Bots use full existing attack range when approaching the enemy base. No changes to victory, building stats or damage.
Edge simulation, tests/classic-lanes.cjs, 50 ms ticks without graphics: over at 1971.25 s, score 64–59, bases 0/615.8. Minions hit towers 210 times, towers hit minions 225 times, heroes and minions hit bases 36 and 75 times. Single run only. Follow up on short range melee (76 vs 106 clearance) and repeat across seeds.
