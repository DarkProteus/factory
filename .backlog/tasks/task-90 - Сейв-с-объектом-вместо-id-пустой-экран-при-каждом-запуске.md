---
id: TASK-90
title: 'Сейв с объектом вместо id: пустой экран при каждом запуске'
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
  - packages/app/src/persist.test.ts
  - packages/app/src/persist.ts
  - packages/save/src/errors.ts
  - packages/save/src/index.forged.test.ts
  - packages/save/src/index.ts
  - packages/save/src/validate.ts
  - packages/save/src/validateResearch.ts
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
- [x] #1 Тест: объект и глубоко вложенный массив вместо id предмета, здания, рецепта, технологии и версии дают SaveError
- [x] #2 Тест: любая ошибка проверки сейва в loadGame ведёт к новой партии с сообщением, текст сейва лежит в factory.save.broken
- [x] #3 Тест: длинное значение в сообщении обрезано
- [x] #4 pnpm test зелёный
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Значения из сейва попадают в сообщения через show() (save/src/errors.ts): содержимое объектов и списков не читается, строки обрезаются до 40 символов. Обрезаются и ключи: номер здания и id технологии в progress.
loadGame считает битым сейв при любой ошибке проверки, а не только при SaveError: партия начинается заново, текст лежит в factory.save.broken. Если перенос не удался (квота), поведение прежнее: сейв остаётся на месте до следующего автосохранения.
<!-- SECTION:NOTES:END -->
