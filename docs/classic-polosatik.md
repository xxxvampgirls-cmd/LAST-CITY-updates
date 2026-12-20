# Полосатик · LAST CITY Classic

Серый енот с темной маской, кольцами на хвосте, листком и красным платком. Новая широкая форма морды, пятипалые лапы и длинный хвост; не перекраска Тигрицы. Меш и анимации созданы в проекте, каталог служил визуальным референсом.

- 24 кости, 12 нативных клипов. Свой шаг и бег, принюхивание, умывание лапами и короткий приветственный поклон. Движение, бой и сбор монет имеют приоритет над спокойными действиями.
- LOD0 15 580 треугольников в галерее; LOD1 5 294 в матче. Один материал; собственный альфа-портрет для 2D.
- Выбор сохраняется отдельно для каждого героя. Правила золота, сила и время призыва, модель Тигрицы и Evolution не изменены.

Исходник: `tools/classic-polosatik.py`. Для повторной проверки: `blender --factory-startup -b -t 4 --python tools/classic-polosatik.py -- audit`, `node --test tests/classic-polosatik.cjs`, `CLASSIC_TEST_PET=polosatik node tests/classic-selectable-pets-browser.cjs --touch --move-check`, `CLASSIC_LOOT_SPECIES=polosatik node tests/classic-pet-loot-browser.cjs`.
