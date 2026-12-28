---
id: TASK-92
title: 'Сейв: здания, карта и исследования не сверяются между собой'
status: Done
assignee: []
created_date: '2026-12-24T00:35:00Z'
updated_date: '2026-12-28T00:17:00Z'
labels:
  - quality
milestone: m-7
dependencies: []
references:
  - save
modified_files:
  - packages/save/src/index.forged.test.ts
  - packages/save/src/migrate.test.ts
  - packages/save/src/validate.ts
  - packages/save/src/validateResearch.ts
priority: low
type: bug
ordinal: 98000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Найдено проверкой TASK-88. validateState проверяет поля по отдельности, но не их согласованность. Каждый случай проверен запуском на поддельном сейве:
- Ключ buildings вида «01» при id 1 проходит (Number('01') === 1), тик падает с TypeError в stepPower. Кадр после исключения не планируется, игра замирает без сообщения.
- x и y — любые конечные числа. Снос здания с x = 1e9 пишет в occupancy далеко за её длину, после чего партия больше не сохраняется («Invalid string length»).
- Элементы map.occupancy не проверяются совсем, nextId может быть меньше уже занятых id (новое здание затрёт старое).
- Число зданий не ограничено размером карты: 8000 столбов в одной клетке (0,6 МБ) дают паузу около 11 с, 20 000 (1,6 МБ) не посчитались за 12 с, wireTree перебирает все пары.
- research.active может уже быть в research.done: технология изучается второй раз, и следующий сейв игры не читается («повтор технологии»), партия теряется.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Тест: ключ здания принимается только в каноничном виде (String(id) === ключ), id — целое больше 0 и меньше nextId
- [x] #2 Тест: здание целиком на карте, occupancy совпадает с отпечатками зданий (отсюда же граница на число зданий)
- [x] #3 Тест: research.active не входит в research.done
- [x] #4 pnpm test зелёный
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
checkPlacement (validate.ts) строит карту занятости по отпечаткам зданий и сверяет её с occupancy; здания не могут пересекаться, поэтому их не больше, чем клеток. nextId — точное целое не меньше 1: за 2^53 номера перестали бы расти.
В migrate.test.ts исправлен тест «изученная технология сохраняется»: в нём одна технология была и активной, и изученной, а игра такого состояния не создаёт.
Проверка размера карты и прочих полей сюда не входит, см. TASK-93.
<!-- SECTION:NOTES:END -->
