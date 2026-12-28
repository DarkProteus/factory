---
id: TASK-93
title: 'Сейв: лишние и непроверенные поля попадают в состояние'
status: To Do
assignee: []
created_date: '2026-12-24T00:35:00Z'
labels:
  - quality
milestone: m-7
dependencies: []
references:
  - save
priority: low
type: bug
ordinal: 99000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Найдено проверкой TASK-88. validateState возвращает разобранный объект как есть, вместе с полями, которых игра не знает, и с полями, которые не проверены: map.tiles, counters, draw и charge зданий. Массив глубиной 20 000 в counters или tiles загружается без ошибки, но JSON.stringify на нём падает, и каждое автосохранение заканчивается «Не удалось сохранить партию: Maximum call stack size exceeded»: игрок играет, а партия не сохраняется.

Прототипы при этом не загрязняются: JSON.parse делает __proto__ обычным собственным полем, глубокого слияния в коде нет.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Тест: элементы map.tiles и значения counters проверяются (тайл известен, счётчик — конечное число)
- [ ] #2 Тест: draw и charge зданий проверяются
- [ ] #3 Тест: неизвестные поля состояния и зданий не попадают в загруженное состояние
- [ ] #4 pnpm test зелёный
<!-- AC:END -->
