---
id: TASK-91
title: Сейв с нетопливом в ячейке топлива вешает вкладку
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
  - packages/save/src/validate.ts
  - packages/save/src/validateResearch.ts
priority: medium
type: bug
ordinal: 97000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Найдено проверкой TASK-88. checkBuilding проверяет b.fuel только как стопку предметов: не проверяет, что предмет горит, и не ограничивает количество. burnTick и burnEnergy (sim/src/fuel.ts) сжигают предметы в цикле, пока не наберут энергию. У железной руды энергия 0, поэтому {item: 'ironOre', count: 1e300} крутит цикл вечно (вычитание 1 из 1e300 ничего не меняет): вкладка виснет на первом же тике с работающим потребителем, и так при каждом запуске. Проверено на печи и генераторе; count 1e9 даёт паузу около 3 с.

Количество в остальных стопках тоже не ограничено (принимается 1e300).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Тест: предмет без fuel в ячейке топлива отклоняется с SaveError
- [x] #2 Тест: количество в стопке больше допустимого для предмета отклоняется; сейвы, сделанные самой игрой, проходят (в лаборатории возврат единицы может превысить запас)
- [x] #3 pnpm test зелёный
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
В ячейке топлива допустим только предмет с fuel. Количество в любой стопке ограничено stack предмета. У лаборатории предел больше на одну единицу технологии (labRefund): возврат единицы не ограничен вместимостью ячейки, см. sim/lab.ts.
Цикл сжигания в sim/fuel.ts не менялся: игра сама нетопливо в ячейку не кладёт.
<!-- SECTION:NOTES:END -->
