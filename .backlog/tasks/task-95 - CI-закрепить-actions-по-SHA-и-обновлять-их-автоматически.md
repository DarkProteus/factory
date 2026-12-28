---
id: TASK-95
title: 'CI: закрепить actions по SHA и обновлять их автоматически'
status: To Do
assignee: []
created_date: '2026-12-24T00:35:00Z'
labels:
  - quality
milestone: m-7
dependencies: []
references: []
priority: low
type: chore
ordinal: 101000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Найдено проверкой TASK-88. Все actions подключены по подвижным тегам (actions/checkout@v5, pnpm/action-setup@v4, actions/setup-node@v5, actions/upload-artifact@v5, actions/upload-pages-artifact@v4, actions/deploy-pages@v4): владелец тега или тот, кто его взломает, может подменить код без изменений в нашем репозитории. Важнее всего pnpm/action-setup: это единственный action не от GitHub, и он работает в сборке, которая уходит на сайт. Он же отстал: в Marketplace последняя версия 6.x, у нас v4.

Полный SHA с версией в комментарии закрывает подмену, Dependabot (package-ecosystem: github-actions) присылает обновления отдельными PR.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Все uses в ci.yml и deploy.yml закреплены полным SHA, версия указана в комментарии
- [ ] #2 Есть .github/dependabot.yml с обновлением github-actions
- [ ] #3 pnpm/action-setup обновлён до текущей версии или в задаче записано, почему нет
- [ ] #4 CI на PR зелёный
<!-- AC:END -->
