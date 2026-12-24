---
id: TASK-88
title: 'Проверка безопасности: загрузка сейва и CI'
status: Done
assignee: []
created_date: '2026-11-21T19:26:00Z'
updated_date: '2026-12-24T00:35:00Z'
labels:
  - quality
milestone: m-7
dependencies: []
references:
  - save
priority: low
type: chore
ordinal: 94000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Для плагина claude-bughunter (после перезапуска Claude Code). Поверхность атаки игры — только недоверенный ввод сейва (localStorage, импорт) и GitHub Actions.

1) Сейв: поддельный JSON не ломает игру и не загрязняет прототипы (ключи __proto__, constructor, prototype в buildings, progress, inventory); огромные массивы и глубокая вложенность не вешают проверку (packages/save/src/validate.ts); ошибка показывается игроку, а приложение не падает.

2) CI (.github/workflows/ci.yml, deploy.yml): минимальные права GITHUB_TOKEN (permissions), версии сторонних actions, нет ли исполнения недоверенного ввода (pull_request_target, подстановка полей github.event в шаги run).

Найденное — отдельными задачами; чинить в рамках этой задачи не нужно.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Отчёт по сейву: проверены прототипные ключи, размер, вложенность; найденное — задачами
- [x] #2 Отчёт по CI: права, версии actions, инъекции; найденное — задачами
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Плагин claude-bughunter не использовался: проверка сделана чтением кода и запуском поддельных сейвов через настоящие loadGame, tick и saveGame в Node (около 35 вариантов). В браузере не проверялось. Код не менялся.

Модель угрозы. Импорта сейва в игре нет, сейв приходит только из localStorage, поэтому сегодня испортить его может сам игрок или другая страница на darkproteus.github.io (хранилище общее для всех проектов на этом адресе, в том числе airbase). Отсюда приоритеты не выше medium. До появления импорта сейва из файла TASK-90, 91 и 92 нужно закрыть.

Отчёт по сейву:
- Прототипные ключи: загрязнения нет. __proto__, constructor и prototype в buildings, progress, inventory, type, active отклоняются (Object.hasOwn, сверка id с ключом); в counters и корне состояния принимаются как обычные поля, Object.prototype не меняется.
- Размер: проверка не виснет (1–2 МБ разбираются за доли секунды), виснет или тормозит уже игра — TASK-91 (вечный цикл на топливе), TASK-92 (тысячи столбов).
- Вложенность: миллион вложенных массивов вместо сейва отклоняется с сообщением. Вложенный массив на месте id роняет загрузку (TASK-90), в непроверенных полях — сохранение (TASK-93).
- Ошибка игроку: SaveError показывается, битый сейв переезжает в factory.save.broken, стартует новая партия. Не работает для ошибок другого типа (TASK-90) и для падения тика после загрузки (TASK-92).
- XSS: текст ошибки выводит React с экранированием, innerHTML и eval в коде нет.

Отчёт по CI:
- Права: у deploy.yml шире, чем нужно, у ci.yml не заданы явно — TASK-94. Настройку прав по умолчанию в репозитории проверить нельзя было, судили по логам запусков.
- Версии actions: подвижные теги, pnpm/action-setup отстал — TASK-95.
- Инъекции: не найдено. pull_request_target нет, секретов в workflow нет, в шагах run нет подстановок github.event. Единственная подстановка, github.event.repository.name, идёт в env (BASE_PATH), и имя репозитория задаёт владелец.
- Зависимости ставятся с --frozen-lockfile. Сами зависимости (pnpm audit) не проверялись, это вне задачи.
<!-- SECTION:NOTES:END -->
