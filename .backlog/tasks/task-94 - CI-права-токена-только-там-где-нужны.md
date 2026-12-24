---
id: TASK-94
title: 'CI: права токена только там, где нужны'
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
ordinal: 100000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Найдено проверкой TASK-88.
- .github/workflows/deploy.yml: pages: write и id-token: write заданы на весь workflow, хотя нужны только задаче deploy. Задача build с этими же правами ставит зависимости и запускает тесты, то есть чужой код из npm.
- .github/workflows/ci.yml: блока permissions нет. Сейчас токен получает только чтение (по логу запуска от 2026-11-16: contents, metadata, packages), но это настройка репозитория, а не файла: если её поменять, права вырастут молча.
- actions/checkout в обоих файлах оставляет токен в .git/config (persist-credentials по умолчанию true); push из CI не делается, токен там не нужен.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 ci.yml: permissions: contents: read на весь workflow
- [ ] #2 deploy.yml: contents: read на весь workflow, pages: write и id-token: write только у задачи deploy
- [ ] #3 persist-credentials: false у actions/checkout
- [ ] #4 Деплой после слияния прошёл, сайт открывается
<!-- AC:END -->
