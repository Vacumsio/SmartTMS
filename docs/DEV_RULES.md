Ниже — практичный план запуска MVP **SmartTMS** с помощью нейросети, основанный на твоём Vision & Scope и приоритетах **P0 / MVP**.

Главная идея: **не начинать с “напиши весь проект”**, а сначала зафиксировать контекст, границы, модель данных, API-контракт, затем генерировать код маленькими частями и проверять его тестами.

---

# 1. Главные правила разработки MVP с нейросетью

## 1.1. Держи жёсткие границы MVP

Для первой версии **не добавляй**:

- полноценную RBAC-матрицу;
- billing / подписки;
- AI-ассистента, vector search, Ollama, pgvector;
- комментарии, вложения, теги;
- сложную иерархию Epic → Story → Task → Sub-task;
- WIP-лимиты;
- кастомные статусы и поля;
- сложную историю аудита;
- проверку актуальности тестов в Git;
- интеграции, не указанные в P0.

В MVP входят:

1. Projects / workspace.
2. Упрощённая идентификация / API token.
3. Task Tracking: CRUD задач, статусы, исполнитель, приоритет, Kanban, drag-and-drop.
4. TMS: test suites, test cases, steps, test runs, результаты.
5. CI/CD inbound: приём результатов тестов.
6. CI/CD outbound: запуск внешнего pipeline.
7. Базовый UI.
8. PostgreSQL + NestJS + Vue 3 + REST API.

---

## 1.2. Не проси нейросеть “сделать всё сразу”

Правильный стиль:

> Сначала — анализ и план.  
> Затем — схема данных.  
> Затем — API-контракт.  
> Затем — backend по модулям.  
> Затем — frontend.  
> Затем — тесты и интеграция.

Если попросить:

> “Сделай мне полностью SmartTMS”

нейросеть почти наверняка:

- перегрузит архитектуру;
- добавит лишние сущности;
- нарушит границы MVP;
- сгенерирует несогласованный код;
- забудет про CI/CD-mapping, UTC, токены, валидацию.

---

# 2. Рекомендуемый порядок действий

## Общая последовательность

```text
0. Зафиксировать контекст MVP
1. Подготовить репозиторий и окружение
2. Спроектировать модель данных
3. Спроектировать REST API / OpenAPI
4. Поднять backend-каркас
5. Сделать упрощённую аутентификацию / API tokens
6. Сделать Projects
7. сделать Task Tracking API
8. Сделать Test Management API
9. Сделать CI/CD inbound
10. Сделать CI/CD outbound
11. Сделать frontend: базовый UI
12. Сделать Kanban drag-and-drop
13. Сделать UI для TMS и Test Runs
14. Добавить seed-данные
15. Написать integration/e2e-тесты
16. Стабилизировать и подготовить демо
```

---

# 3. Этап 0. Зафиксируй контекст для нейросети

Создай в репозитории файлы:

```text
docs/
  VISION.md
  MVP_SCOPE.md
  ARCHITECTURE.md
  DATA_MODEL.md
  API_CONTRACT.md
  AI_RULES.md
```

`VISION.md` — твой загруженный Vision and Scope.

`MVP_SCOPE.md` — текст P0, который ты прислал.

`AI_RULES.md` — правила для нейросети.

Пример `AI_RULES.md`:

```md
# AI Rules for SmartTMS MVP

Ты помогаешь разрабатывать MVP SmartTMS.

## Stack

- Backend: NestJS, TypeScript, REST API
- Frontend: Vue 3, Vite
- DB: PostgreSQL
- ORM/Migration: Prisma или TypeORM, выбрать один и использовать последовательно
- Dates: только UTC
- Auth: упрощённый API token / service token
- No AI features in MVP

## Hard out of scope

- billing
- subscriptions
- RBAC matrix
- comments
- attachments
- tags
- custom fields
- WIP limits
- complex task hierarchy
- vector search
- embeddings
- Ollama
- pgvector
- Redis
- BullMQ
- GPU inference

## MVP scope

- projects
- simple auth / API tokens
- task CRUD
- task statuses: todo, in_progress, done
- assignee
- priority
- kanban board
- drag-and-drop
- test suites
- test cases
- test steps
- test runs
- test results: passed, failed, blocked, skipped, retest
- CI inbound webhook/API
- CI outbound pipeline trigger
- basic UI

## Quality rules

- Always validate DTOs
- Never store plaintext secrets
- Use environment variables for secrets
- Return consistent JSON errors
- Use ISO 8601 UTC dates
- Do not add dependencies unless necessary
- Ask clarifying questions if requirement is ambiguous
```

Этот файл можно вставлять в начало каждого большого промпта или подключать как контекст в Cursor / Qwen / другом инструменте.

---

# 4. Этап 1. Подготовь репозиторий и окружение

## 4.1. Рекомендуемая структура

Для MVP лучше использовать простой монорепозиторий:

```text
smarttms/
  docker-compose.yml
  README.md
  docs/
  backend/
    src/
    prisma/ или migrations/
    test/
    package.json
  frontend/
    src/
    package.json
```

Не усложняй микросервисами. Для MVP это вредно.

---

## 4.2. Минимальный docker-compose

Нужен хотя бы PostgreSQL:

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: smarttms
      POSTGRES_USER: smarttms
      POSTGRES_PASSWORD: smarttms
    ports:
      - '5432:5432'
    volumes:
      - db_data:/var/lib/postgresql/data

volumes:
  db_data:
```

Для MVP этого достаточно.

---

## 4.3. Промпт для нейросети: подготовка проекта

```text
Ты — senior full-stack developer. Мы начинаем MVP проекта SmartTMS.

Контекст:
- Backend: NestJS + TypeScript + REST API
- Frontend: Vue 3 + Vite
- DB: PostgreSQL
- Используется монорепозиторий: backend/ и frontend/
- MVP не должен включать AI, RBAC, billing, comments, attachments, tags, custom fields, Redis, BullMQ, Ollama, pgvector.

Задача:
1. Предложи простую структуру монорепозитория для MVP.
2. Напиши docker-compose.yml только для PostgreSQL.
3. Напиши README.md с командами запуска.
4. Не добавляй лишние сервисы.
5. Учитывай, что дальше будут NestJS backend и Vue frontend.

Формат ответа:
- сначала кратко объясни решение;
- затем дай файлы и команды;
- в конце перечисли, что ты НЕ добавил сознательно.
```

---

# 5. Этап 2. Спроектируй модель данных

Это один из самых важных шагов. Если модель данных плохая, потом придётся переписывать всё.

---

## 5.1. Минимальные сущности MVP

Для MVP тебе нужны примерно такие таблицы:

### `users`

Минимально:

```text
id
name
email
password_hash — опционально, если будет простой login
created_at
updated_at
```

Для MVP можно начать даже с seeded-пользователей и API-токенов.

---

### `api_tokens`

```text
id
user_id
name
token_hash
last_used_at
created_at
```

Важно:

- API-токен нельзя хранить в открытом виде;
- пользователю можно показать токен один раз при создании;
- в базе хранится hash.

---

### `projects`

```text
id
name
key
description
inbound_token_hash
created_at
updated_at
```

`key` — короткий ключ проекта, например `SMART`.

`inbound_token_hash` — токен для CI inbound webhook.

---

### `project_members`

Для MVP можно сделать упрощённо:

```text
id
project_id
user_id
created_at
```

Без сложной роли. Позже сюда добавится RBAC.

Если совсем упрощаем, то на первом этапе можно разрешить любому аутентифицированному пользователю доступ к любому проекту, но для production-like MVP лучше сразу добавить `project_members`.

---

### `tasks`

```text
id
project_id
title
description
status
priority
assignee_id
created_by_id
sort_order
created_at
updated_at
```

Статусы:

```text
todo
in_progress
done
```

Приоритеты:

```text
low
medium
high
critical
```

`sort_order` нужен для Kanban drag-and-drop.

---

### `test_suites`

```text
id
project_id
parent_id
name
description
sort_order
created_at
updated_at
```

`parent_id` позволяет делать дерево.

Для MVP можно ограничить вложенность, но структура уже должна поддерживать дерево.

---

### `test_cases`

```text
id
project_id
suite_id
title
description
preconditions
external_id
priority
created_at
updated_at
```

Важно:

- `external_id` нужен для маппинга результатов из CI;
- уникальность: `project_id + external_id`.

---

### `test_case_steps`

```text
id
test_case_id
step_number
action
expected_result
test_data
created_at
updated_at
```

---

### `test_runs`

```text
id
project_id
name
source
status
pipeline_id
ci_job_id
started_at
finished_at
created_by_id
created_at
updated_at
```

`source`:

```text
manual
ci
```

`status` можно сделать так:

```text
planned
running
completed
failed
```

Но для MVP можно упростить:

```text
created
completed
```

---

### `test_run_items`

```text
id
test_run_id
test_case_id
status
duration_ms
error_message
external_test_id
executed_at
created_at
updated_at
```

Статусы:

```text
passed
failed
blocked
skipped
retest
```

---

### `ci_integrations`

Для outbound-запуска:

```text
id
project_id
name
provider
base_url
pipeline_reference
token_encrypted
enabled
created_at
updated_at
```

`provider` для MVP может быть:

```text
generic
gitlab
github
```

Но лучше начать с `generic`.

---

## 5.2. Промпт для генерации модели данных

```text
Ты — senior backend architect. Спроектируй схему базы данных PostgreSQL для MVP SmartTMS.

Контекст:
- MVP включает projects, simple auth, task tracking, test management, CI inbound, CI outbound.
- Не добавляй AI, RBAC matrix, billing, comments, attachments, tags, custom fields, Redis, vector search.
- Используй UUID как primary keys, если это не усложняет разработку.
- Все даты должны быть UTC.
- Для CI inbound нужен внешний идентификатор теста, например external_id.
- Test cases должны принадлежать project и могут находиться в test suites.
- Test suites должны поддерживать дерево через parent_id.
- Test runs должны содержать результаты прохождения test cases.
- Results: passed, failed, blocked, skipped, retest.
- Task statuses: todo, in_progress, done.
- Task priorities: low, medium, high, critical.

Задача:
1. Предложи минимальную, но корректную схему БД.
2. Укажи таблицы, поля, типы, индексы и уникальные ограничения.
3. Особое внимание удели:
   - project isolation через project_id;
   - external_id для test cases;
   - token_hash для API tokens и inbound webhook token;
   - связям между test runs, test cases и results.
4. Не добавляй лишние таблицы.
5. В конце перечисли допущения и риски.

Формат:
- список таблиц;
- поля каждой таблицы;
- индексы;
- ограничения;
- пояснения.
```

---

## 5.3. Промпт для генерации Prisma Schema

Если выбираешь Prisma:

```text
На основе предыдущей модели данных SmartTMS MVP сгенерируй prisma/schema.prisma.

Требования:
- PostgreSQL provider
- UUID primary keys
- relations
- enums или string constants, если enum усложняет миграции
- unique constraints:
  - users.email unique
  - projects.key unique
  - test_cases external_id unique within project
  - api_tokens.token_hash unique
- индексы по project_id, status, assignee_id, suite_id, test_run_id
- все datetime поля должны быть UTC-compatible
- не добавляй AI, embeddings, comments, attachments, tags, custom fields

После схемы:
1. дай команды для миграции;
2. дай пример seed-скрипта;
3. перечисли, что нужно проверить вручную после миграции.
```

---

# 6. Этап 3. Спроектируй API-контракт

Перед backend-кодом лучше зафиксировать REST API.

---

## 6.1. Минимальный набор endpoint’ов

### Auth / tokens

```http
POST /api/v1/auth/login
POST /api/v1/api-tokens
GET  /api/v1/api-tokens
DELETE /api/v1/api-tokens/:id
```

Для MVP можно упростить:

```http
POST /api/v1/api-tokens
```

если пользователи создаются seed-скриптом.

---

### Projects

```http
POST   /api/v1/projects
GET    /api/v1/projects
GET    /api/v1/projects/:id
PATCH  /api/v1/projects/:id
DELETE /api/v1/projects/:id
```

---

### Tasks

```http
POST   /api/v1/projects/:projectId/tasks
GET    /api/v1/projects/:projectId/tasks
GET    /api/v1/projects/:projectId/tasks/:id
PATCH  /api/v1/projects/:projectId/tasks/:id
DELETE /api/v1/projects/:projectId/tasks/:id
PATCH  /api/v1/projects/:projectId/tasks/:id/move
```

Endpoint `/move` нужен для Kanban drag-and-drop:

```json
{
  "status": "in_progress",
  "sort_order": 1200
}
```

---

### Test Suites

```http
POST   /api/v1/projects/:projectId/test-suites
GET    /api/v1/projects/:projectId/test-suites
GET    /api/v1/projects/:projectId/test-suites/:id
PATCH  /api/v1/projects/:projectId/test-suites/:id
DELETE /api/v1/projects/:projectId/test-suites/:id
```

---

### Test Cases

```http
POST   /api/v1/projects/:projectId/test-cases
GET    /api/v1/projects/:projectId/test-cases
GET    /api/v1/projects/:projectId/test-cases/:id
PATCH  /api/v1/projects/:projectId/test-cases/:id
DELETE /api/v1/projects/:projectId/test-cases/:id
```

Test case должен принимать шаги:

```json
{
  "suite_id": "uuid",
  "title": "Login with valid credentials",
  "preconditions": "User exists",
  "external_id": "auth/login_valid",
  "steps": [
    {
      "step_number": 1,
      "action": "Open login page",
      "expected_result": "Login form is displayed"
    },
    {
      "step_number": 2,
      "action": "Enter valid credentials",
      "expected_result": "User is redirected to dashboard"
    }
  ]
}
```

---

### Test Runs

```http
POST   /api/v1/projects/:projectId/test-runs
GET    /api/v1/projects/:projectId/test-runs
GET    /api/v1/projects/:projectId/test-runs/:id
PATCH  /api/v1/projects/:projectId/test-runs/:id
DELETE /api/v1/projects/:projectId/test-runs/:id
```

---

### CI Inbound

```http
POST /api/v1/ci/inbound/:projectKey/results
```

Заголовок:

```http
X-CI-Token: secret-token
```

---

### CI Outbound

```http
POST /api/v1/projects/:projectId/ci-integrations
GET  /api/v1/projects/:projectId/ci-integrations
POST /api/v1/projects/:projectId/ci-integrations/:id/trigger
```

---

## 6.2. Промпт для генерации OpenAPI

```text
Ты — API architect. Сгенерируй OpenAPI 3.1 спецификацию для MVP SmartTMS.

Ограничения:
- только REST API;
- без GraphQL;
- без AI endpoints;
- без billing;
- без RBAC matrix;
- без comments, attachments, tags.

Нужны endpoint groups:
1. auth/api tokens
2. projects
3. tasks
4. test suites
5. test cases
6. test runs
7. CI inbound results
8. CI outbound trigger

Требования:
- все request/response schemas должны быть описаны;
- даты в ISO 8601 UTC;
- ошибки в едином формате:
  {
    "statusCode": 400,
    "message": "Validation failed",
    "errors": []
  }
- аутентификация через Bearer token или X-CI-Token для CI inbound;
- task statuses: todo, in_progress, done;
- test result statuses: passed, failed, blocked, skipped, retest;
- test case может иметь external_id;
- CI inbound endpoint принимает projectKey в path и results array.

Формат ответа:
- сначала кратко опиши design decisions;
- затем YAML OpenAPI;
- затем список вопросов/рисков.
```

---

# 7. Этап 4. Backend-каркас

Сначала сделай минимальный NestJS skeleton.

---

## 7.1. Что должно быть в каркасе

- NestJS app;
- ConfigModule;
- health endpoint;
- global validation pipe;
- global exception filter;
- Prisma/TypeORM;
- logger;
- environment validation;
- базовая структура модулей.

---

## 7.2. Промпт для backend skeleton

```text
Ты — senior NestJS developer. Создай базовый backend для SmartTMS MVP.

Требования:
- NestJS + TypeScript
- REST API prefix /api/v1
- PostgreSQL через Prisma
- ConfigModule с валидацией env variables
- Global ValidationPipe
- Global exception filter с единым форматом ошибок
- Health endpoint GET /api/v1/health
- Структура модулей:
  - auth
  - projects
  - tasks
  - test-suites
  - test-cases
  - test-runs
  - ci
- Не реализуй пока бизнес-логику полностью, только каркас модулей.
- Не добавляй AI, Redis, BullMQ, GraphQL, Microservices.
- Все даты должны быть UTC.

Формат ответа:
1. структура папок;
2. package.json scripts;
3. main.ts;
4. app.module.ts;
5. health controller;
6. environment validation;
7. команды запуска.
```

---

# 8. Этап 5. Упрощённая аутентификация

Для MVP не нужен полноценный JWT Access + Refresh.

Хороший минимальный вариант:

- пользователи создаются через seed;
- пользователь создаёт API token;
- token показывается один раз;
- в БД хранится hash;
- каждый запрос содержит:

```http
Authorization: Bearer <token>
```

---

## 8.1. Промпт для API token auth

```text
Реализуй упрощённую аутентификацию для SmartTMS MVP на NestJS.

Контекст:
- MVP не должен иметь полноценный JWT Access + Refresh.
- Нужен простой механизм API tokens.
- Пользователи могут быть seeded.
- Токен должен показываться один раз при создании.
- В базе должен храниться только hash токена.
- Используй Node crypto.
- Не используй passport-jwt, если это не нужно.
- Не добавляй password policy, email verification, refresh tokens.

Задача:
1. Создай сущность users.
2. Создай сущность api_tokens.
3. Создай endpoint POST /api/v1/api-tokens.
4. Создай middleware/guard, который проверяет Authorization: Bearer token.
5. Добавь GET /api/v1/me, который возвращает текущего пользователя.
6. Добавь unit-тесты для проверки токена.
7. Убедись, что plaintext token не логируется и не возвращается после создания.

Формат ответа:
- код по файлам;
- объяснение, как создаётся и проверяется токен;
- curl-примеры;
- тесты.
```

---

# 9. Этап 6. Projects

Projects — первая полноценная сущность.

---

## 9.1. Требования

При создании проекта:

- генерируется `key`, например `SMART`;
- создаётся inbound token для CI;
- проект привязывается к владельцу;
- можно получить список проектов.

Для MVP можно не делать сложную изоляцию, но фильтрация по `project_id` должна быть везде.

---

## 9.2. Промпт для Projects module

```text
Реализуй модуль Projects для SmartTMS MVP на NestJS + Prisma.

Требования:
- Только аутентифицированные пользователи могут создавать проекты.
- Проект имеет:
  - id
  - name
  - key
  - description
  - inbound_token_hash
  - created_by_id
- key должен быть уникальным, коротким, uppercase.
- При создании проекта нужно сгенерировать inbound token и показать его один раз.
- В базе хранить только hash inbound token.
- GET /api/v1/projects должен возвращать только проекты, доступные пользователю.
- Для MVP можно использовать простую связь project_members без сложной RBAC.
- Не добавляй roles matrix.
- Не добавляй billing.

Endpoint'ы:
POST /api/v1/projects
GET /api/v1/projects
GET /api/v1/projects/:id
PATCH /api/v1/projects/:id
DELETE /api/v1/projects/:id

Добавь:
- DTO validation;
- unit tests;
- curl examples;
- объяснение, как проверяется доступ к проекту.
```

---

# 10. Этап 7. Task Tracking

Это ядро Agile-части MVP.

---

## 10.1. Минимальные требования

Task должен иметь:

- title;
- description;
- status;
- priority;
- assignee;
- project;
- sort_order.

Kanban должен поддерживать:

- колонки `To Do`, `In Progress`, `Done`;
- перемещение задач между колонками;
- изменение порядка внутри колонки.

---

## 10.2. Промпт для Tasks API

```text
Реализуй модуль Tasks для SmartTMS MVP.

Контекст:
- NestJS + Prisma
- только REST
- без comments, attachments, tags, custom fields
- без сложной иерархии задач
- без WIP limits
- без audit log

Требования:
- Задача принадлежит проекту.
- Поля:
  - title
  - description
  - status: todo | in_progress | done
  - priority: low | medium | high | critical
  - assignee_id nullable
  - created_by_id
  - sort_order
- Нужны CRUD endpoints внутри проекта:
  POST /api/v1/projects/:projectId/tasks
  GET /api/v1/projects/:projectId/tasks
  GET /api/v1/projects/:projectId/tasks/:id
  PATCH /api/v1/projects/:projectId/tasks/:id
  DELETE /api/v1/projects/:projectId/tasks/:id
- Нужен endpoint для Kanban move:
  PATCH /api/v1/projects/:projectId/tasks/:id/move
- Move принимает status и sort_order.
- Все даты UTC.
- Валидация DTO обязательна.
- Доступ только к задачам внутри проекта пользователя.

Формат:
1. Prisma model изменения;
2. controller/service код;
3. DTO;
4. тесты;
5. curl examples;
6. edge cases.
```

---

## 10.3. Промпт для Kanban drag-and-drop

```text
Реализуй Kanban board для SmartTMS MVP на Vue 3.

Требования:
- Vue 3 Composition API
- Vite
- без сложного state management, если можно использовать Pinia минимально
- board показывает задачи по статусам:
  - todo
  - in_progress
  - done
- пользователь может перетаскивать карточку между колонками
- при перемещении нужно вызвать API:
  PATCH /api/v1/projects/:projectId/tasks/:id/move
- используй optimistic UI, но обрабатывай ошибку API
- не добавляй WIP limits, custom columns, swimlanes, filters
- UI должен быть простым и чистым

Задача:
1. Предложи компонентную структуру.
2. Напиши BoardPage.vue.
3. Напиши TaskColumn.vue.
4. Напиши TaskCard.vue.
5. Напиши composable useTasks.
6. Покажи, как вызывать API.
7. Покажи, как обрабатывать ошибку.

Ограничения:
- не используй тяжелые библиотеки, если можно использовать native drag-and-drop или минимальную библиотеку.
- не добавляй AI features.
```

---

# 11. Этап 8. Test Management

TMS обязателен, потому что CI/CD результаты должны куда-то приходить.

---

## 11.1. Минимальная TMS-логика

Нужно уметь:

- создавать test suites;
- создавать test cases;
- добавлять steps;
- создавать test runs;
- просматривать results.

---

## 11.2. Промпт для Test Suites

```text
Реализуй модуль Test Suites для SmartTMS MVP.

Требования:
- Test Suite принадлежит project.
- Test Suite может иметь parent_id для дерева.
- Поля:
  - name
  - description
  - parent_id nullable
  - sort_order
- Endpoint'ы:
  POST /api/v1/projects/:projectId/test-suites
  GET /api/v1/projects/:projectId/test-suites
  GET /api/v1/projects/:projectId/test-suites/:id
  PATCH /api/v1/projects/:projectId/test-suites/:id
  DELETE /api/v1/projects/:projectId/test-suites/:id
- GET должен уметь возвращать дерево suite'ов.
- Не добавляй attachments, tags, comments.
- Проверь, что suite нельзя переместить под собственного потомка.
- Добавь DTO validation и unit tests.

Формат:
- Prisma model;
- service;
- controller;
- DTO;
- tree-building logic;
- tests;
- curl examples.
```

---

## 11.3. Промпт для Test Cases

```text
Реализуй модуль Test Cases для SmartTMS MVP.

Требования:
- Test Case принадлежит project.
- Test Case может принадлежать suite.
- Поля:
  - title
  - description
  - preconditions
  - external_id nullable
  - priority nullable
- Test Case имеет шаги:
  - step_number
  - action
  - expected_result
  - test_data nullable
- external_id должен быть уникален в пределах проекта.
- Endpoint'ы:
  POST /api/v1/projects/:projectId/test-cases
  GET /api/v1/projects/:projectId/test-cases
  GET /api/v1/projects/:projectId/test-cases/:id
  PATCH /api/v1/projects/:projectId/test-cases/:id
  DELETE /api/v1/projects/:projectId/test-cases/:id
- При создании test case можно передать steps array.
- При обновлении можно заменить steps полностью или обновить по шагам. Выбери простой вариант для MVP и объясни выбор.
- Добавь validation.
- Добавь unit tests.
- Покажи curl examples.

Ограничения:
- без attachments;
- без comments;
- без tags;
- без AI generation.
```

---

## 11.4. Промпт для Test Runs

```text
Реализуй модуль Test Runs для SmartTMS MVP.

Требования:
- Test Run принадлежит project.
- Test Run может быть создан вручную или через CI.
- Поля:
  - name
  - source: manual | ci
  - status: created | running | completed | failed
  - pipeline_id nullable
  - ci_job_id nullable
  - started_at nullable
  - finished_at nullable
- Test Run содержит items:
  - test_case_id
  - status: passed | failed | blocked | skipped | retest
  - duration_ms nullable
  - error_message nullable
  - external_test_id nullable
  - executed_at nullable
- Endpoint'ы:
  POST /api/v1/projects/:projectId/test-runs
  GET /api/v1/projects/:projectId/test-runs
  GET /api/v1/projects/:projectId/test-runs/:id
  PATCH /api/v1/projects/:projectId/test-runs/:id
  DELETE /api/v1/projects/:projectId/test-runs/:id
- GET test run by id должен возвращать:
  - test run info;
  - items;
  - counts by status.
- Добавь DTO validation.
- Добавь unit tests.
- Покажи curl examples.

Не добавляй:
- screenshots;
- attachments;
- comments;
- AI suggestions.
```

---

# 12. Этап 9. CI/CD inbound

Это критическая часть MVP.

---

## 12.1. Что нужно реализовать

Endpoint:

```http
POST /api/v1/ci/inbound/:projectKey/results
```

Заголовок:

```http
X-CI-Token: <inbound_token>
```

Пример payload:

```json
{
  "source": "gitlab",
  "pipeline_id": "12345",
  "job_id": "67890",
  "started_at": "2026-08-09T10:00:00Z",
  "finished_at": "2026-08-09T10:05:00Z",
  "results": [
    {
      "external_test_id": "auth/login_valid",
      "status": "passed",
      "duration_ms": 150
    },
    {
      "external_test_id": "auth/login_invalid",
      "status": "failed",
      "duration_ms": 210,
      "error_message": "Expected 401 but got 500"
    }
  ]
}
```

---

## 12.2. Правила маппинга

Рекомендую такой порядок:

1. Найти проект по `projectKey`.
2. Проверить inbound token.
3. Найти или создать Test Run.
4. Для каждого результата:
   - сначала искать test case по `external_id` внутри проекта;
   - если найден — создать `test_run_item`;
   - если не найден — вернуть warning или error.

Для MVP лучше сделать строгий вариант:

> Если `external_test_id` не найден среди test cases проекта, запись помечается как unresolved, и API возвращает warning.

Но если хочется проще — можно отклонять весь payload. Это хуже для CI, но проще реализовать.

Рекомендация: принять результат, но создать `unresolved` запись только если ты добавишь nullable `test_case_id`. Если не хочешь усложнять — отклоняй unresolved test cases с понятной ошибкой.

---

## 12.3. Промпт для CI inbound

```text
Реализуй CI inbound endpoint для SmartTMS MVP.

Endpoint:
POST /api/v1/ci/inbound/:projectKey/results

Авторизация:
- заголовок X-CI-Token
- токен сравнивается с inbound_token_hash проекта
- plaintext token не хранится

Payload:
{
  "source": "gitlab",
  "pipeline_id": "12345",
  "job_id": "67890",
  "started_at": "2026-08-09T10:00:00Z",
  "finished_at": "2026-08-09T10:05:00Z",
  "results": [
    {
      "external_test_id": "auth/login_valid",
      "status": "passed",
      "duration_ms": 150
    }
  ]
}

Требования:
1. Найти проект по projectKey.
2. Проверить inbound token.
3. Создать или переиспользовать Test Run для pipeline_id + job_id.
4. Создать test run items.
5. Маппинг test case выполнять по project_id + external_id.
6. Поддерживать статусы:
   - passed
   - failed
   - blocked
   - skipped
   - retest
7. Вернуть summary:
   - test_run_id
   - total
   - matched
   - unresolved
   - counts by status
8. Обработать повторную отправку того же pipeline_id + job_id.
9. Добавить unit tests и integration tests.
10. Не добавлять AI, очереди, Redis, webhook retries.

Формат:
- controller;
- service;
- DTO;
- mapping logic;
- idempotency logic;
- tests;
- curl example;
- примеры ошибок.
```

---

## 12.4. Важный вопрос: идемпотентность

CI может отправить webhook повторно. Нужно избежать дублей.

Минимальная защита:

```text
unique(project_id, pipeline_id, job_id)
```

для Test Run.

Или:

```text
unique(test_run_id, test_case_id, external_test_id)
```

для items.

Попроси нейросеть явно реализовать идемпотентность.

Промпт:

```text
Проверь мой CI inbound design на идемпотентность.

Вопросы:
1. Что произойдёт, если один и тот же pipeline_id + job_id придёт дважды?
2. Создастся ли дублирующий Test Run?
3. Создадутся ли дублирующие test run items?
4. Какие unique constraints нужно добавить в PostgreSQL?
5. Какой HTTP status лучше вернуть при повторной отправке: 200, 201 или 409?

Дай рекомендации для MVP без Redis и message queue.
```

---

# 13. Этап 10. CI/CD outbound

Outbound нужен для запуска внешнего pipeline из SmartTMS.

---

## 13.1. Минимальная логика

SmartTMS отправляет HTTP POST во внешний CI/CD.

Например, для GitLab:

```http
POST https://gitlab.example.com/api/v4/projects/123/trigger/pipeline
```

или:

```http
POST https://gitlab.example.com/api/v4/projects/123/pipeline
Header: PRIVATE-TOKEN: <token>
```

Для MVP можно сделать generic HTTP trigger:

- URL;
- method;
- headers;
- body template;
- token.

Но проще начать с GitLab-compatible trigger.

---

## 13.2. Промпт для CI outbound

```text
Реализуй CI outbound trigger для SmartTMS MVP.

Цель:
SmartTMS должен уметь запускать внешний CI/CD pipeline по HTTP POST.

Требования:
1. Сущность ci_integrations:
   - project_id
   - name
   - provider
   - base_url
   - pipeline_reference
   - token_encrypted
   - enabled
2. Endpoint'ы:
   POST /api/v1/projects/:projectId/ci-integrations
   GET /api/v1/projects/:projectId/ci-integrations
   GET /api/v1/projects/:projectId/ci-integrations/:id
   PATCH /api/v1/projects/:projectId/ci-integrations/:id
   DELETE /api/v1/projects/:projectId/ci-integrations/:id
   POST /api/v1/projects/:projectId/ci-integrations/:id/trigger
3. Token не должен возвращаться в API response.
4. Token должен шифроваться или хотя бы не храниться в plaintext, если это возможно в MVP.
5. Trigger endpoint должен отправить HTTP POST во внешний CI.
6. Для MVP поддержи provider = generic.
7. Добавь timeout для внешнего запроса.
8. Добавь обработку ошибок внешнего CI.
9. Логируй факт запуска, но не логируй token.
10. Добавь unit tests с mocked HTTP client.

Не добавляй:
- полноценный GitHub App;
- OAuth;
- webhook subscriptions;
- queue;
- retries;
- AI.

Формат:
- Prisma model;
- service;
- controller;
- DTO;
- encrypted token approach;
- tests;
- curl examples.
```

---

# 14. Этап 11. Frontend

Frontend лучше делать после того, как API уже работает или хотя бы описан.

---

## 14.1. Минимальный набор страниц

```text
/Login or /Token
/Projects
/Projects/:id/Board
/Projects/:id/TestSuites
/Projects/:id/TestCases
/Projects/:id/TestRuns
/Projects/:id/TestRuns/:runId
/Projects/:id/Integrations
```

Для MVP можно объединить Test Suites и Test Cases в один экран.

---

## 14.2. Промпт для frontend skeleton

```text
Создай frontend skeleton для SmartTMS MVP.

Требования:
- Vue 3
- Vite
- Vue Router
- Pinia
- TypeScript optional, но лучше использовать
- API client через fetch или axios
- авторизация через Bearer token
- токен сохраняется в localStorage только для MVP
- страницы:
  - Login/Token
  - Projects
  - Project Board
  - Test Suites/Cases
  - Test Runs
  - CI Integrations
- UI должен быть простым, без heavy design system
- не добавляй AI widgets, dashboards, charts, billing

Задача:
1. Предложи структуру frontend/src.
2. Напиши router.
3. Напиши API client.
4. Напиши auth store.
5. Напиши layout component.
6. Покажи, как защищать маршруты простым token guard.
7. Дай команды запуска.
```

---

## 14.3. Промпт для Projects UI

```text
Реализуй Projects page для SmartTMS MVP на Vue 3.

Требования:
- список проектов;
- кнопка Create Project;
- форма с name, key, description;
- после создания показывать inbound token один раз;
- предупреждение, что token нельзя будет посмотреть снова;
- переход к проекту.

Используй:
- Composition API;
- fetch API client;
- простой CSS без UI framework.

Формат:
- ProjectsPage.vue;
- CreateProjectModal.vue;
- composable useProjects;
- обработка loading/error states.
```

---

## 14.4. Промпт для Test Cases UI

```text
Реализуй Test Cases page для SmartTMS MVP на Vue 3.

Требования:
- слева дерево test suites;
- справа список test cases выбранного suite;
- можно создать test case;
- test case имеет title, description, preconditions, external_id;
- можно добавлять шаги:
  - action
  - expected_result
  - test_data
- можно редактировать и удалять test case;
- не добавляй attachments, comments, tags, AI suggestions.

Формат:
- компоненты;
- composable;
- API calls;
- validation;
- empty states.
```

---

## 14.5. Промпт для Test Run UI

```text
Реализуй Test Run details page для SmartTMS MVP на Vue 3.

Требования:
- показывать test run info:
  - name
  - source
  - status
  - pipeline_id
  - job_id
  - started_at
  - finished_at
- показывать summary counts:
  - total
  - passed
  - failed
  - blocked
  - skipped
  - retest
- таблица test run items:
  - test case title
  - external_test_id
  - status
  - duration_ms
  - error_message
- статус подсвечивать цветом:
  - passed green
  - failed red
  - blocked orange
  - skipped gray
  - retest blue
- без charts и AI insights

Формат:
- TestRunDetailsPage.vue;
- TestRunSummary.vue;
- TestRunItemsTable.vue;
- composable useTestRun;
- обработка loading/error.
```

---

# 15. Этап 12. Seed-данные

Для демо и тестов нужны seed-данные.

---

## 15.1. Промпт для seed

```text
Создай seed-скрипт для SmartTMS MVP.

Нужно создать:
1. Пользователя:
   - name: Demo User
   - email: demo@smarttms.local
2. API token для demo user.
3. Проект:
   - name: SmartTMS Demo
   - key: DEMO
4. Несколько задач:
   - todo
   - in_progress
   - done
5. Test suites:
   - Authentication
   - Projects
   - CI Integration
6. Test cases с external_id:
   - auth/login_valid
   - auth/login_invalid
   - projects/create_project
   - ci/inbound_accepts_results
7. Test run с несколькими результатами.

Требования:
- seed должен быть идемпотентным;
- использовать Prisma или выбранный ORM;
- пароли/tokens не хардкодить в репозитории, кроме demo development seed;
- вывести сгенерированный demo token в консоль один раз.

Формат:
- seed.ts;
- команды запуска;
- ожидаемый результат.
```

---

# 16. Этап 13. Тестирование

Без тестов нейросеть будет накапливать ошибки.

---

## 16.1. Минимальный набор тестов

### Backend unit tests

Проверь:

- token validation;
- project access;
- task CRUD;
- task move;
- test case external_id uniqueness;
- test run item statuses;
- CI inbound mapping;
- CI inbound invalid token;
- CI inbound unresolved external_id;
- CI outbound token not exposed.

---

### Backend integration/e2e tests

Сценарий:

```text
1. Создать пользователя и API token.
2. Создать проект.
3. Создать задачу.
4. Переместить задачу.
5. Создать test suite.
6. Создать test case с external_id.
7. Отправить CI inbound payload.
8. Проверить, что Test Run создан.
9. Проверить, что result привязан к test case.
```

---

## 16.2. Промпт для e2e теста

```text
Напиши e2e тест для SmartTMS MVP.

Сценарий:
1. Создать demo user и API token.
2. Создать проект DEMO.
3. Создать task.
4. Переместить task из todo в in_progress.
5. Создать test suite Auth.
6. Создать test case с external_id auth/login_valid.
7. Отправить CI inbound payload:
   POST /api/v1/ci/inbound/DEMO/results
   header X-CI-Token
   payload содержит result для auth/login_valid со статусом passed.
8. Проверить, что создан Test Run.
9. Проверить, что test run item имеет статус passed и связан с test case.

Требования:
- использовать Supertest или аналог для NestJS;
- использовать тестовую PostgreSQL database;
- очистить БД перед тестом;
- не использовать внешние CI сервисы;
- не использовать AI.

Формат:
- тестовый файл;
- helpers;
- команды запуска.
```

---

# 17. Этап 14. Финальная стабилизация

Перед демо проверь:

```text
- приложение запускается локально;
- миграции применяются;
- seed работает;
- API отвечает;
- frontend подключается к API;
- Kanban drag-and-drop работает;
- test cases создаются;
- test runs отображаются;
- CI inbound создаёт test run;
- CI outbound отправляет запрос;
- нет secrets в репозитории;
- даты в UTC;
- ошибки понятные.
```

---

## 17.1. Промпт для gap analysis

```text
Проведи gap analysis MVP SmartTMS.

Вот требования MVP:
1. Projects / workspace.
2. Simple auth / API token.
3. Task CRUD.
4. Task statuses: todo, in_progress, done.
5. Assignee.
6. Priority.
7. Kanban board.
8. Drag-and-drop.
9. Test suites.
10. Test cases.
11. Test steps.
12. Test runs.
13. Test results: passed, failed, blocked, skipped, retest.
14. CI inbound REST/Webhook.
15. CI outbound trigger.
16. Basic UI.

Ниже я дам текущую структуру проекта и основные файлы.

Твоя задача:
1. Найти, какие требования не реализованы.
2. Найти, где реализовано лишнее вне MVP.
3. Найти риски: безопасность, целостность данных, идемпотентность, валидация.
4. Составить список задач для завершения MVP.
5. Приоритизировать задачи как P0, P1, P2.

Формат:
- Missing requirements
- Extra scope
- Risks
- Recommended fixes
- Final MVP checklist
```

---

# 18. Рекомендуемый план по неделям

Если работать примерно 6 недель:

## Week 1: Fundamentals

- репозиторий;
- docker-compose;
- модель данных;
- backend skeleton;
- health endpoint;
- auth token;
- projects API.

## Week 2: Task Tracking

- tasks API;
- task statuses;
- assignee/priority;
- Kanban backend move endpoint;
- frontend projects/tasks;
- Kanban board.

## Week 3: TMS Core

- test suites;
- test cases;
- steps;
- test runs API;
- UI для test cases.

## Week 4: CI Inbound

- inbound token;
- webhook endpoint;
- mapping по external_id;
- создание Test Run;
- отображение результатов в UI.

## Week 5: CI Outbound + Integrations UI

- ci_integrations;
- trigger endpoint;
- UI для интеграций;
- запуск внешнего pipeline.

## Week 6: Stabilization

- seed;
- e2e tests;
- bugfix;
- README;
- демо-сценарий.

---

# 19. Демо-сценарий MVP

Для демонстрации MVP можно показать такой flow:

```text
1. Пользователь входит по API token.
2. Создаёт проект.
3. Создаёт задачу.
4. Перетаскивает задачу по Kanban-доске.
5. Создаёт test suite.
6. Создаёт test case с шагами и external_id.
7. Запускает test run вручную или через CI inbound.
8. Внешний CI отправляет результаты в SmartTMS.
9. SmartTMS создаёт Test Run и отображает passed/failed.
10. Пользователь запускает внешний pipeline из SmartTMS.
```

Это хорошо показывает идею единого трекинга задач и тестов.

---

# 20. Промпт для декомпозиции на задачи

Если тебе нужен backlog для разработки, используй этот промпт:

```text
Ты — technical lead. На основе Vision & Scope и P0 MVP SmartTMS декомпозируй разработку на задачи.

Цель:
Получить backlog для MVP, который можно выполнять по одной задаче за раз.

Требования:
- не добавлять out-of-scope;
- каждая задача должна быть маленькой;
- у каждой задачи должны быть acceptance criteria;
- задачи должны быть независимыми, где возможно;
- отдельно выделить backend, frontend, database, integration, tests.

Формат для каждой задачи:
- ID
- Title
- Description
- Dependencies
- Acceptance Criteria
- Definition of Done
- Estimated complexity: S/M/L

Начни с:
1. repo setup
2. database schema
3. auth tokens
4. projects
5. tasks
6. kanban
7. test suites
8. test cases
9. test runs
10. CI inbound
11. CI outbound
12. frontend pages
13. seed data
14. e2e tests
```

---

# 21. Промпт для генерации конкретной задачи

Когда backlog готов, используй шаблон:

```text
Ты работаешь над задачей {TASK_ID}: {TASK_TITLE}.

Контекст проекта:
- SmartTMS MVP
- NestJS backend
- Vue 3 frontend
- PostgreSQL
- без AI, RBAC, billing, comments, attachments, tags

Описание задачи:
{TASK_DESCRIPTION}

Acceptance Criteria:
{ACCEPTANCE_CRITERIA}

Требования:
1. Сначала предложи план реализации.
2. Затем напиши код.
3. Добавь валидацию.
4. Добавь тесты.
5. Укажи, как проверить вручную.
6. Не добавляй функциональность вне задачи.

Формат ответа:
- Plan
- Changed files
- Code
- Tests
- Manual verification
- Risks
```

---

# 22. Промпт для code review

После того как нейросеть дала код, обязательно прогони review:

```text
Ты — senior code reviewer. Проверь этот код для SmartTMS MVP.

Контекст:
- NestJS + PostgreSQL + Vue 3
- MVP не должен иметь AI, RBAC, billing, comments, attachments, tags
- важны простота, валидация, безопасность, тестируемость

Проверь:
1. Соответствие MVP scope.
2. Ошибки архитектуры.
3. Проблемы безопасности.
4. Неправильную работу с датами.
5. Отсутствие валидации.
6. Возможные null/undefined ошибки.
7. Отсутствие обработки ошибок API.
8. Лишние зависимости.
9. Проблемы с маппингом CI results.
10. Отсутствие тестов.

Формат:
- Critical issues
- High issues
- Medium issues
- Low issues
- Suggested improvements
- Minimal required fixes before merge
```

---

# 23. Промпт для исправления ошибки

Если что-то падает:

```text
Я получил ошибку в SmartTMS MVP.

Ошибка:
{ERROR_MESSAGE}

Стек:
{STACK_TRACE}

Файл:
{FILE_PATH}

Код:
{CODE}

Ожидаемое поведение:
{EXPECTED}

Фактическое поведение:
{ACTUAL}

Задача:
1. Найди вероятные причины.
2. Отсортируй их по вероятности.
3. Предложи минимальное исправление.
4. Если нужно, предложи тест для воспроизведения.
5. Не переписывай всю систему, только минимально необходимое.
```

---

# 24. Антипаттерны, которых нужно избегать

## 24.1. Не начинай с AI-функций

Для MVP AI не нужен. Если начать с vector search, ты утонешь в инфраструктуре.

---

## 24.2. Не делай сразу сложную RBAC

Для MVP достаточно простой модели:

```text
user → api_token → project membership
```

RBAC matrix можно добавить позже.

---

## 24.3. Не делай attachments и comments

Они сильно раздувают MVP:

- файловое хранилище;
- S3/MinIO;
- upload;
- вирусы/проверки;
- UI preview;
- доступы.

В P0 этого нет.

---

## 24.4. Не делай микросервисы

Для MVP NestJS monolith + Vue frontend — правильное решение.

---

## 24.5. Не игнорируй external_id

Без `external_id` будет сложно маппить результаты автотестов из CI/CD.

---

## 24.6. Не храните токены в plaintext

Минимально:

```text
token_hash = SHA-256(token + secret_salt)
```

Или лучше использовать криптографический hash с salt.

---

## 24.7. Не используй локальное время

Все даты должны быть UTC.

В TypeScript:

```ts
new Date().toISOString();
```

В PostgreSQL:

```sql
timestamp with time zone
```

---

# 25. Минимальный Definition of Done для каждой задачи

Для каждой задачи считай задачу завершённой, если:

```text
- код написан;
- код проходит lint;
- DTO валидируются;
- миграция создана;
- тесты добавлены;
- ручная проверка описана;
- нет секретов в коде;
- нет out-of-scope функций;
- API возвращает понятные ошибки;
- даты в UTC.
```

---

# 26. Итоговый чеклист MVP

## Projects

- [ ] Можно создать проект.
- [ ] Проект имеет уникальный key.
- [ ] Можно получить список проектов.
- [ ] Данные разделены по `project_id`.

## Auth

- [ ] API token создаётся.
- [ ] Токен показывается один раз.
- [ ] В БД хранится hash.
- [ ] Запросы без токена отклоняются.

## Tasks

- [ ] Можно создать задачу.
- [ ] Можно редактировать задачу.
- [ ] Можно удалить/архивировать задачу.
- [ ] Есть статусы `todo`, `in_progress`, `done`.
- [ ] Есть исполнитель.
- [ ] Есть приоритет.
- [ ] Kanban отображает задачи.
- [ ] Drag-and-drop меняет статус.

## TMS

- [ ] Можно создать test suite.
- [ ] Suite поддерживает дерево.
- [ ] Можно создать test case.
- [ ] Test case имеет шаги.
- [ ] Можно создать test run.
- [ ] Можно смотреть результаты.
- [ ] Поддерживаются статусы `passed`, `failed`, `blocked`, `skipped`, `retest`.

## CI Inbound

- [ ] Есть endpoint для приёма результатов.
- [ ] Проверяется inbound token.
- [ ] Создаётся Test Run.
- [ ] Результаты маппятся на test cases.
- [ ] Поддерживается `external_id`.
- [ ] Повторная отправка не создаёт дубли.

## CI Outbound

- [ ] Можно настроить внешний CI/CD.
- [ ] Можно отправить HTTP POST.
- [ ] Токен не виден в API.
- [ ] Ошибки внешнего CI обрабатываются.

## UI

- [ ] Можно открыть проекты.
- [ ] Можно открыть Kanban.
- [ ] Можно открыть test cases.
- [ ] Можно открыть test runs.
- [ ] Можно посмотреть CI results.

---

# 27. Самый важный промпт для старта

Если нужен один стартовый промпт, используй этот:

```text
Ты — technical lead и senior full-stack developer. Помоги мне разработать MVP SmartTMS.

Я предоставлю Vision & Scope и P0 требования MVP.

Твоя задача:
1. Внимательно изучить требования.
2. Не добавлять ничего вне MVP.
3. Предложить минимальную архитектуру.
4. Предложить порядок разработки по шагам.
5. Определить модель данных.
6. Определить REST API.
7. Разбить работу на маленькие задачи.
8. Для каждой задачи дать acceptance criteria.
9. Указать риски и зависимости.
10. Учитывать стек:
   - NestJS
   - Vue 3
   - PostgreSQL
   - REST API
   - Docker для локальной разработки

Ограничения:
- без AI features;
- без RBAC matrix;
- без billing;
- без comments, attachments, tags;
- без custom fields;
- без complex task hierarchy;
- без Redis, BullMQ, Ollama, pgvector;
- даты только UTC;
- CI inbound и CI outbound обязательны для MVP.

Сначала не пиши код. Сначала задай 5-10 уточняющих вопросов, если требования неоднозначны, затем предложи план.
```

---

# 28. Короткая версия плана

Если совсем кратко:

```text
1. Зафиксировать MVP scope и AI rules.
2. Поднять PostgreSQL и NestJS.
3. Спроектировать БД.
4. Спроектировать REST API.
5. Сделать auth tokens.
6. Сделать Projects.
7. Сделать Tasks API.
8. Сделать Kanban UI.
9. Сделать Test Suites / Test Cases / Steps.
10. Сделать Test Runs.
11. Сделать CI inbound webhook.
12. Сделать CI outbound trigger.
13. Сделать UI для Test Runs и CI results.
14. Добавить seed и e2e tests.
15. Прогнать demo scenario.
```

---

# 29. Рекомендация по стилю работы с нейросетью

Работай итерациями:

```text
Iteration 1:
- database schema
- backend skeleton
- health endpoint

Iteration 2:
- auth tokens
- projects

Iteration 3:
- tasks API
- task move

Iteration 4:
- frontend board

Iteration 5:
- test suites/cases

Iteration 6:
- test runs

Iteration 7:
- CI inbound

Iteration 8:
- CI outbound

Iteration 9:
- seed + tests + demo
```

На каждой итерации проси нейросеть:

```text
Сначала объясни план, потом код, потом тесты, потом ручную проверку.
```

И обязательно:

```text
Не добавляй функциональность вне MVP.
```

---

# 30. Предложения по источникам

Если этот проект учебный или ты будешь ссылаться на методологию, можно указать источники в APA:

- Ries, E. (2011). _The Lean Startup: How Today’s Entrepreneurs Use Continuous Innovation to Create Radically Successful Businesses_. Crown Business.
- Cohn, M. (2009). _Succeeding with Agile: Software Development Using Scrum_. Addison-Wesley.
- OWASP Foundation. (n.d.). _OWASP Cheat Sheet Series_. Retrieved August 9, 2026, from https://cheatsheetseries.owasp.org/
- PostgreSQL Global Development Group. (2026). _PostgreSQL Documentation_. https://www.postgresql.org/docs/
- NestJS. (2026). _NestJS Documentation_. https://docs.nestjs.com/
- Vue.js. (2026). _Vue.js Documentation_. https://vuejs.org/

Если проект выполняется как учебная работа, стоит честно указать, какие части были сгенерированы или поддержаны AI, а какие спроектированы и проверены тобой. Это соответствует академической честности и помогает правильно оценить твой вклад.
