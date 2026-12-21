# LAST CITY Classic · статус разработки

[**Играть в текущую версию**](https://last-city-arena.onrender.com/) · [Очередь задач](TASK_QUEUE.md) · [Журнал изменений](PROGRESS.md) · [Проверки и решения](PROJECT_MEMORY.md)

**Обновлено:** 21.12.2026, 04:47 (Израиль)  
**Опубликовано:** **Classic 172.3**, с исправлением размера питомцев из [PR №124](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/pull/124). Render подтвердил, что [коммит `b55fd9e`](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/b55fd9e8aa1880597f0c05df2048314f8ae339d4) в игре. Тестовые изменения PET EVOLUTION в этот релиз не входят.

## Прогресс очереди

**5,3% · 2 из 38 пунктов закрыто**

| Завершено | В работе | В очереди |
| --- | --- | --- |
| 2 | 3 | 33 |

Доля считается по галочкам именных пунктов активной очереди Classic: от MINION-SHADOW до NEXT GENERATION. Это не процент готовности всей игры и не доля затраченного времени. Исторические и замороженные пункты и несогласованный онлайн не считаются. Подэтапы отдельно не прибавляются. Полный исходный список, включая прежние зависимости: [TASK_QUEUE.md](TASK_QUEUE.md).

## Сейчас: PET EVOLUTION

**Размер питомцев в опубликованной игре исправлен.** В тестовой версии общий контроллер прокачки проверен на **3 из 9 имеющихся спутников**: Кицунэ, Пончике и Умке. Число 3/9 обозначает только охват тестами, а не готовность всей механики. Следом остальные существующие профили, баланс и приёмка; затем SAKURA-MARROW.

**Оставшееся время:** подтверждённой оценки нет. Переход к Сакуре зависит от приёмки PET EVOLUTION, а не от даты.

## Последние проверки

- **Опубликованное исправление:** [GitHub CI 6/6](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/actions/runs/50670406434); публичный 3D-тест показал, что прокачанный питомец больше не вырастает выше хозяина.
- **Локальный пилот Кицунэ:** завершён автоматический матч 5×5; монеты начисляются один раз, прокачка сбрасывается при повторе, коллекция не меняется.
- **Локальные Пончик и Умка:** 14 модульных тестов и две сцены Chromium 844×390; способности сработали от касания. Это не замер на физическом Android и не подтверждение баланса.
- **Производительность:** целевые 60/120 FPS на физических устройствах пока не подтверждены.

## Блокеры и действия владельца

**Для продолжения PET EVOLUTION действий от владельца сейчас не требуется.** Оставшиеся проверки выполняются до публикации. Для выпуска разрушаемых мостов потребуется отдельное визуальное согласование. Онлайн — только концепция; серверная работа не начнётся без отдельного разрешения.

## Очередь по приоритету

**PET EVOLUTION → Сакура → вступление и возврат на базу → командный ИИ → читаемость боя → сборки героев → долгосрочный прогресс.** Остальные утверждённые работы и зависимости сохранены; Character Forge после ранее согласованных работ.

### Следом за текущей оптимизацией — Minion Fix & Pet Evolution

- ✅ [MINION-SHADOW](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L68)
- ✅ [PET-SCALE](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L72)
- 🔧 [PET-ABILITIES](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L74)
- 🔧 [PET-AI](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L76)
- 🔧 [PET-FX/QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L77)

### Следом за MINION-SHADOW и PET EVOLUTION · SAKURA-MARROW (Dot)

- ◻️ [SAKURA-MARROW-INTAKE](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L81)
- ◻️ [SAKURA-MARROW-ADAPTER](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L82)
- ◻️ [SAKURA-MARROW-QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L83)

### После SAKURA-MARROW · MATCH EXPERIENCE + RECALL

- ◻️ [MATCH EXPERIENCE](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L87)
- ◻️ [RECALL](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L88)

### После MATCH EXPERIENCE + RECALL · LAST CITY Classic — TACTICAL INTELLIGENCE

- ◻️ [TACTICAL-1 — индивидуальный ИИ](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L92)
- ◻️ [TACTICAL-2 — командный ИИ](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L93)
- ◻️ [TACTICAL-3 — герой и питомец](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L94)
- ◻️ [TACTICAL-4 — пять сложностей](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L95)
- ◻️ [TACTICAL-5 — производительность и приёмка](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L96)

### После TACTICAL INTELLIGENCE · качество боя и прогресс

- ◻️ [COMBAT READABILITY](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L101)
- ◻️ [HERO STRATEGY](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L102)
- ◻️ [LONG-TERM PROGRESSION](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L103)

### LAST CITY Classic — LIVING PETS SYSTEM

- ◻️ [LIVING-PETS-FOX](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L107)
- ◻️ [LIVING-PETS-ROSTER](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L108)
- ◻️ [LIVING-PETS-EMOTIONS](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L109)
- ◻️ [LIVING-PETS-BOND](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L110)
- ◻️ [LIVING-PETS-COLLECTION](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L111)
- ◻️ [LIVING-PETS-TACTICAL](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L112)
- ◻️ [LIVING-PETS-QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L113)

### LAST CITY Classic — LIVING BATTLEFIELD

- ◻️ [BATTLEFIELD-CAMPS](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L118)
- ◻️ [BATTLEFIELD-LORD](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L119)
- ◻️ [BATTLEFIELD-MATCH](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L120)
- ◻️ [BATTLEFIELD-WORLD](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L121)
- ◻️ [BATTLEFIELD-QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L122)

### NEXT GENERATION · расширение Classic (20.12.2026, 22:05 Израиль)

- ◻️ [AUTO QA → общая приёмка Classic](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L129)
- ◻️ [PREMIUM COMBAT FX → текущие боевые эффекты, аудио и PET-FX/QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L130)
- ◻️ [HERO PERSONALITY → существующие задачи движений героев](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L131)
- ◻️ [HERO EVOLUTION → развитие героя внутри матча](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L132)
- ◻️ [COMBO SYSTEM → после базовых способностей героев и PET EVOLUTION](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L133)
- ◻️ [DYNAMIC MAP EVENTS → LIVING BATTLEFIELD](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L134)
- ◻️ [LIVING CITY → существующее лобби, Dancing Heroes Lobby и коллекции](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L138)
- ◻️ [SMART REPLAY → после устойчивого журнала событий AUTO QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L139)

**Вне активного счёта:** [Character Forge и другие ранее согласованные работы](TASK_QUEUE.md), [онлайн только как концепция](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L143).

---

*Данные: репозиторий GitHub и подтверждённые развертывания Render. Панель обновляется при существенных изменениях; обновление документа не публикует новую сборку игры.*
