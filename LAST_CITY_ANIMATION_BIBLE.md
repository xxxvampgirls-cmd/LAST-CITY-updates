# LAST CITY — Animation Bible
**Редакция 0.1 · 24.12.2026 · AAA Character & Animation Research.** В работе; не утверждение, что все механики уже реализованы. Цель — живые оригинальные персонажи LAST CITY в существующем Babylon.js Classic, Сад сакуры. Пилот: Буран; только после его проверки масштабировать подход на семь остальных питомцев. Основная 178.4 и старые риги не меняются.

## 1. Источники, подход и решения

| Источник | Практическое решение | Статус / ограничения |
|---|---|---|
| [Pixar in a Box: animation](https://www.khanacademy.org/pixar/animate), [rigging](https://www.khanacademy.org/computing/pixar/pixar-rigging) | Контрольные позы, редактируемые кривые; исходный контрольный риг отдельно от игрового скелета | Учебные материалы, не ассеты |
| [Disney — Zootopia production](https://disneyanimation.com/publications/from-armadillo-to-zebra-creating-the-diverse-characters-and-world-of-zootopia/), [flesh simulation](https://disneyanimation.com/publications/flesh-flab-and-fascia-simulation-on-zootopia/) | Различия видов, силуэт, собственные деформации щёк и мягких тканей; небольшие контролируемые коррекции вместо тяжёлой симуляции | Исследование принципов, не копирование персонажей |
| [Disney — facial rigging, SIGGRAPH](https://disneyanimation.com/publications/a-deformer-based-approach-to-facial-rigging/) | Локальные контролируемые деформации, corrective poses; в мобильном GLB — ограниченные морфы, а не студийный стек | Лицевой пилот ещё открыт |
| [Disney Research — Interacting with Intelligent Characters in AR](https://studios.disneyresearch.com/wp-content/uploads/2019/03/ARQuadrupeds.pdf) | Смена походки по скорости, фаза опоры, независимый поворот головы и тела, реакция на окружающие объекты | Идея, не подключать физический solver/чужие данные |
| [Pixar Turning Red — fur guides](https://graphics.pixar.com/library/HairEmoting/paper.pdf), [Inside Out 2 rig](https://graphics.pixar.com/library/InsideOut2Rig/paper.pdf) | Считать шерсть частью силуэта и мимики; направленная фактура и локальные корректирующие формы | Не требовать миллионы волос на телефоне; реализация через поверхность и атлас |
| [DreamWorks The Bad Guys](https://www.dreamworks.com/movies/the-bad-guys), [Puss in Boots](https://www.dreamworks.com/movies/puss-in-boots-the-last-wish), [обзор студии](https://www.dreamworks.com/about) | Исследование выразительных поз, читаемого силуэта и контраста характера; Madagascar/Kung Fu Panda — характер, не заимствование моделей | Кадры/модели фильмов не извлекать, технические материалы использовать как референс |
| [Animation Mentor — quadruped walk](https://www.animationmentor.com/blog/tutorial-how-to-animate-a-quadruped-walk-cycle/), [animal motion](https://www.animationmentor.com/blog/tutorial-animate-animals-in-motion/), [iAnimate quadruped](https://store.ianimate.net/product/c1/), [animal behavior](https://store.ianimate.net/product/c2/) | Разделять кисть, лопатку, таз и скакательный сустав; сначала блокинг шага, затем перекрывающийся хвост/голова, вариации и эмоциональные реакции | Открытые описания и уроки; не приобретать платные курсы |
| [Blender Studio Humane Rigging](https://studio.blender.org/training/humane-rigging/), [Rigify basics](https://docs.blender.org/manual/en/5.3/addons/rigify/basics.html) | Строить редактируемый meta-rig, перенос весов и контроль формы в rest pose, хранить исходник .blend; игровой экспорт только deform bones | Blender офлайн; не передавать зависимости игроку |
| [Mesh2Motion app](https://github.com/Mesh2Motion/mesh2motion-app), [source assets](https://github.com/Mesh2Motion/mesh2motion-assets) | Проверяемый донор четвероногих клипов. Fox: play-bow, howl, scratch-ear, sleep, sit, trot, sneak, shake-off, idle-alert, bark, walk/run и др. Ретаргет под конкретную анатомию, не подмена индивидуальности | MIT код; собственные art assets CC0 по [LICENSE-CC0](https://github.com/Mesh2Motion/mesh2motion-app/blob/main/LICENSE-CC0.MD). Проверять конкретный источник перед импортом; внешние дополнения отдельно |
| [Quaternius animated animal pack](https://poly.pizza/bundle/Animated-Animal-Pack-ILAPXeUYiS) | CC0 исходные движения и скелеты, уже проверенная база игры | Не копировать один и тот же меш/клип всем видам |
| [AdvancedSkeleton](https://www.animationstudios.com.au/EULA.html) | Идея непрерывного fitting, IK/FK, jaw, pose-correctives | Maya, бесплатная версия только non-commercial; не использовать в продукте, не покупать |
| [OpenUSD](https://github.com/PixarAnimationStudios/OpenUSD), [OpenSubdiv](https://github.com/PixarAnimationStudios/OpenSubdiv) | Референс структуры ассетов, уровни детализации и subdivision для авторского инструмента | Текущие upstream dev-лицензии TOST 1.0 ([USD](https://raw.githubusercontent.com/PixarAnimationStudios/OpenUSD/dev/LICENSE.txt), [Subdiv](https://raw.githubusercontent.com/PixarAnimationStudios/OpenSubdiv/dev/LICENSE.txt)), отличаются от Apache-2.0 разделом trademark. Не внедрять тяжёлую зависимость в Classic |
| [AI4Animation quadruped](https://github.com/sebastianstarke/AI4Animation), [DeepLabCut](https://github.com/DeepLabCut/DeepLabCut) | Идеи фазового перехода, оценки поз, будущая ручная разметка собственных видеореференсов | AI4Animation research-only; dog mocap CC BY-NC 4.0, не импортировать в коммерческую игру. DeepLabCut LGPLv3, лицензия каждой модели/датасета отдельно. Не подключать runtime ML |
| [Babylon morph targets](https://doc.babylonjs.com/features/featuresDeepDive/mesh/morphTargets), [real-time assets](https://doc.babylonjs.com/preparingArtForBabylon/planningRealTimeAssets/) | Готовый render skin, blend shapes и AnimationGroup; мобильный LOD, исключить лишние вычисления | Встроено в существующий движок; не дублировать |
| [meshoptimizer](https://github.com/zeux/meshoptimizer), [KHR_texture_basisu](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_texture_basisu/README.md) | Сначала визуальный эталон, затем компрессия геометрии, ключей и KTX2 с проверкой декодера/материалов | MIT meshoptimizer, glTF extension; не утверждать выигрыш без A/B |
| [TripoSR](https://github.com/VAST-AI-Research/TripoSR), [model](https://huggingface.co/stabilityai/TripoSR) | Локальная реконструкция собственного референса в 3D; поворот модели во всех ракурсах, геометрия, атлас и ручной ретаргет, не плоское изображение | MIT код/веса. Реально запущено CPU, проверены хеши, не отправлялись изображения внешнему 3D-сервису. Не покупать API |

## 2. Скелет и производственный pipeline

1. Оригинальный вид из CHARACTER_STYLE_GUIDE и чистая ортографическая/3⁄4 нейтральная поза. 4 разнесённые лапы; предметы/одежда отдельны только где нужны.
2. Меш 3D с проверкой перед/бок/зад/3⁄4, без лишних ушей, слипшихся лап, дыр, слепых зон. Уточнить форму морды и направление шерсти. Удалять неудачные версии из кандидатов, но хранить исходник.
3. Канонические семантические цепи `root/body / pelvis / spine[0..n] / chest / neck[0..n] / head / jaw / eyes[L,R] / lids[L,R] / ears[L,R] / front[L,R]{scapula,upper,lower,paw,toe} / hind[L,R]{hip,thigh,hock,paw,toe} / tail[0..n]`. Не заставлять разные виды иметь одинаковые длины и число звеньев. Идентификаторы старых игровых клипов сохраняются; состав и соответствие костей — manifest для каждой модели.
4. В Blender authoring: IK/FK, цели лап, перенос поз в world→parent, bone roll/оси, rest matrix и inverse bind, ограничение суставов, seam-welded weights. Не более 4 влияний на вершину для игрового LOD. Компенсировать контакт всех четырёх лап; IK-управление не должно экспортироваться как новый игровой движок. Для retarget сохранять смысл оригинальной позы, а не blindly copy quaternion между разными осями.
5. Лицо: смыкание верхнего и нижнего века, мягкая челюсть, бровь/щёки, уши, корректирующие формы. Если поверхность реконструкции не позволяет корректно закрыть рот/глаз — исправить топологию/текстуру, не выдавать искажение плоской радужки за профессиональный facial rig. В GLB — минимальный набор реально проверенных морфов или костей; мимика косметическая.
6. Контакт: скалярная коррекция корня исправляет провал, но НЕ доказывает отсутствие скольжения. Для каждой фазы измерять world-space drift лапы в stance при фактическом перемещении root; измерять обе LOD и четыре стороны. Смена шага по фактической дистанции уже существует в classic-companion-rig, корректировать stride/кривые по виду, не менять игровую скорость.
7. Runtime: один существующий AnimationGroup, crossfade 0,16 с при переходах, priority combat > recall/death > social > idle. Отдельные микроконтроллеры дыхания/моргания/ушей с детерминированным несинхронным seed, только косметика; не дергать root scale. События попадания и урон остаются игровыми. В бою исключить случайные сценки.
8. Оптимизация: отдельные LOD0/LOD1 с атласами 1024/512; одна видимая геометрия и один материал на LOD, общий скелет, без динамических волос. Целевые ориентиры 18k/5–6k треугольников для сложного питомца и до 3 MiB при сходном качестве; не абсолютный норматив. GLB ≤25 MiB. Не заявлять 60/120 FPS без устройства.

## 3. 12 принципов анимации в игре

| Принцип | Применение / контроль |
|---|---|
| Squash & Stretch | Мягкая грудь и щёки на приземлении/дыхании, без роста всего root, коллизий или хитбоксов; сохранение объёма |
| Anticipation | Небольшая подготовка приседа/поворота перед прыжком и атакой; кадр попадания и таймер навыка не менять |
| Staging | Чёткий силуэт и направление взгляда с настоящей камеры, читаемая стойка на маленьком экране |
| Straight Ahead / Pose-to-Pose | Сначала ключевые стойки, затем живые детали ушей/хвоста; не генерировать одинаковые синусоиды всем |
| Follow Through / Overlap | После остановки корпуса хвост и уши продолжают движение с задержкой, затухание без пересечений |
| Slow In / Out | Ускорение и торможение поз, плавный crossfade; неподвижная опорная лапа не плывёт |
| Arcs | Траектории носа, хвоста и поднятой лапы по естественным дугам, не линейный рывок |
| Secondary Action | Дыхание, моргание, движения ушей и короткий взгляд; приоритет главного движения |
| Timing | Различные темпы хаски, волка, рыси, белки и шпицев; фиксированные боевые таймеры |
| Exaggeration | Усилить радость/любопытство позой и формой лица, не увеличивать физический размер |
| Solid Drawing | Убедительный объём и баланс четырёх лап во всех углах, никакой плоской картинки |
| Appeal | Узнаваемый силуэт, аккуратная мимика, видоспецифичная окраска и характер; визуальная приёмка |

## 4. LAST CITY PET MOTION LIBRARY
Единая схема имён и приоритетов, не новый редактор. Каждый клип должен иметь manifest: source/rights, species/profile, skeleton/map, duration, contact phases, authored motion vs retarget, validated camera, blend and gameplay event policy. Не объявлять замороженный/переименованный клип новым.

| Категория | Имена / план |
|---|---|
| Базовый цикл | idle, idle_alt, breath, blink, look, walk, trot, run, accelerate, brake, turn_left, turn_right |
| Воздух | jump, land |
| Безопасный быт | sleep, wake, stretch, curious, greet, play, surprise, fear, sad, laugh |
| Бой | attack, defend, hit_left/right, dodge, help_owner, victory, death |
| Взаимодействие | meet, play_bow, sniff, eat, joint_victory |
Базовые 12 клипов Бурана уже есть; дополнительные целевые поведения требуют отдельной реализации и проверки. CC0 источники применяются как стартовые позы и сравнение, не как ложный критерий готовности. Учитывать индивидуальный стиль из CHARACTER_STYLE_GUIDE для тайминга, частоты и амплитуды.

## 5. Gate пилота и масштабирования
- В каждом клипе 4 ракурса, ×0.25, ×0.5, ×1; contact min, максимальный edge stretch, непрерывность переходов, stance drift, отсутствие выворачивания, 4 лапы, позы головы/ушей/хвоста, перекрытия, facial closeup.
- Сравнить старый и новый GLB под одинаковым светом/камерой/масштабом, реальные кадры Babylon, не подменять рендерами референса. Проверить обе LOD, 844×390 и 390×720, живой матч. Не утверждать аппаратный FPS в software renderer.
- Базовая геометрия первого нового Бурана: TripoSR 128 33 710 трис; 192 79 488, decimation+атлас 17 946 / 5 156 трис, 49 костей, 12 клипов. Ручной ретаргет 588 translation accessors/сохранены rotations, 4 веса, отдельный атлас 1024/512. GLB 2 973 720 B SHA256 13ad673775d986fc841b802281bd7253e39da80339beb00fee5e1797f5dc6f6a. Blender: 509 временных поз на обе LOD (1018 отсчётов), min опоры >0 после коррекции; jump +0.649/+0.661 исходных единиц; Babylon 9.39: 24 серии, 768 поз, min +0.488 игровых единиц, 12 действительных клипов на LOD0 и LOD1, без ошибок. Внешность ближе к концепту, но **facial rig, gait/stance drift, библиотека и визуальная приёмка ещё не завершены**. Этот кандидат не публикуется.
- Сформировать один BEFORE/AFTER MP4 в одинаковой реальной 3D сцене; после внутренней художественной проверки и визуальной приёмки пилота масштабировать производственный процесс, а не клонировать характер Бурана.
- После всех 8: отдельная ветка Exact CI, FAST AUTO QA 5×5 и целевые анимационные тесты, UI/сохранения/7 уровней, прежние способности, 16 всего в тестовой сборке. Никакого релиза до новой визуальной приёмки.
