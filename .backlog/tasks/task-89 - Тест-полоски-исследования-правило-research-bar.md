---
id: TASK-89
title: Тест полоски исследования (правило research-bar)
status: Done
assignee: []
created_date: '2026-11-21T19:39:00Z'
updated_date: '2026-12-24T00:37:00Z'
labels:
  - quality
milestone: m-7
dependencies: []
references:
  - ui
modified_files:
  - packages/app/src/ui/ResearchBar.test.tsx
ordinal: 95000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Правило design.md research-bar (M3, «Интерфейс»): вверху всегда видна полоска активного исследования; без активной — «Выберите исследование»; по завершении — уведомление «Изучено: …» на 4 с. Тестов нет (найдено pnpm rules, TASK-75). Логика в packages/app/src/techUi.ts, game.ts, ui/ResearchBar.tsx. Тест пометить комментарием // rule: research-bar.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Тест: без активной технологии текст «Выберите исследование»
- [x] #2 Тест: с активной технологией — имя и доля прогресса
- [x] #3 Тест: после завершения «Изучено: …» видно 4 с и затем исчезает
- [x] #4 pnpm rules не показывает research-bar, pnpm test зелёный
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Тест запускает настоящую игру через startGame: партия читается из поддельного localStorage, цикл идёт по поддельным часам, лаборатория доводит технологию до конца сама. Подменены только рендер и браузер. Так проверяется вся цепочка: событие sim, уведомление в game.ts и текст в ResearchBar. Код игры не менялся.
Проверено, что тест ловит поломки: 3,9 с и 4,1 с вместо 4 с, потерянный вызов pickNotice, другой текст без технологии, доля без учёта текущей единицы.
<!-- SECTION:NOTES:END -->
