---
id: TASK-96
title: Случайный тест связок иногда не перебирает все связки
status: To Do
assignee: []
created_date: '2026-12-24T00:42:00Z'
labels:
  - quality
milestone: m-7
dependencies: []
references:
  - sim
priority: low
type: bug
ordinal: 102000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Найдено на CI PR #2 (TASK-88, TASK-89): тест «в любом месте и повороте предметы доходят до выходов каждой связки» (packages/sim/src/invariants.bundles.test.ts) упал на expect(used.size).toBe(BUNDLES.length): 5 вместо 6. Симуляция тут ни при чём: зерно fast-check случайное, и за 20 прогонов по 1–3 связки одна из шести иногда не выпадает. Замер на 5000 повторов: 67 промахов, около 1,3 % запусков.

Соседний тест в том же файле уже закрепил зерно (seed: 20261121). Можно так же, но лучше проверять каждую связку явно (it.each по BUNDLES со случайным местом и поворотом): тогда случайность остаётся, а пропуска быть не может.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Каждая связка из BUNDLES проверяется в каждом запуске независимо от зерна
- [ ] #2 pnpm test зелёный
<!-- AC:END -->
