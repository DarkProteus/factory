---
id: TASK-90
title: 'Сейв с объектом вместо id: пустой экран при каждом запуске'
status: To Do
assignee: []
created_date: '2026-12-24T00:35:00Z'
labels:
  - quality
milestone: m-7
dependencies: []
references:
  - save
priority: medium
type: bug
ordinal: 96000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Найдено проверкой TASK-88. Сообщения об ошибке собираются через String(значение) из сейва: checkItem, checkBuilding, checkCraftQueue (validate.ts), checkTech, checkResearch, checkLab (validateResearch.ts), версия (index.ts). Если вместо id лежит объект {"toString":1,"valueOf":1}, String бросает TypeError, а на массиве глубиной 20 000 — RangeError. Это не SaveError, поэтому loadGame (persist.ts) пробрасывает ошибку дальше: startGame не стартует, App её не ловит, сейв не уходит в factory.save.broken и остаётся на месте. Игра не запустится, пока игрок сам не очистит localStorage; кнопки «Новая партия» на экране ещё нет.

Рядом: id-строка длиной 4 МБ целиком попадает в сообщение игроку, значение нужно обрезать.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Тест: объект и глубоко вложенный массив вместо id предмета, здания, рецепта, технологии и версии дают SaveError
- [ ] #2 Тест: любая ошибка проверки сейва в loadGame ведёт к новой партии с сообщением, текст сейва лежит в factory.save.broken
- [ ] #3 Тест: длинное значение в сообщении обрезано
- [ ] #4 pnpm test зелёный
<!-- AC:END -->
