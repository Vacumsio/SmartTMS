# SmartTMS MVP Data Model

Этот документ описывает минимальную P0-модель данных SmartTMS.

## Основные решения

- ORM: Prisma.
- Primary keys: UUID.
- Все даты: UTC, PostgreSQL `timestamptz`.
- Данные изолируются через `project_id` на уровне запросов backend.
- API tokens хранятся только как hash.
- CI inbound token проекта хранится только как hash.
- CI outbound token хранится как encrypted value.
- `external_id` используется для маппинга результатов из CI/CD на test cases.
- Test suites поддерживают дерево через `parent_id`.
- Test run items уникальны в рамках пары `test_run_id + test_case_id`.
- Test runs поддерживают идемпотентность через `project_id + external_key`.

## Таблицы

### users

Минимальная сущность пользователя.

Поля:

- id
- email
- name
- password_hash nullable
- is_active
- created_at
- updated_at

Ограничения:

- `users.email` unique.

### api_tokens

API tokens для пользовательских запросов.

Поля:

- id
- user_id
- name
- token_hash
- last_used_at nullable
- revoked_at nullable
- created_at

Ограничения:

- `api_tokens.token_hash` unique.

Правило:

- plaintext token показывается только один раз при создании.

### projects

Проекты / workspace.

Поля:

- id
- name
- key
- description nullable
- inbound_token_hash
- created_by_id
- created_at
- updated_at

Ограничения:

- `projects.key` unique.
- `projects.inbound_token_hash` unique.

### project_members

Связь пользователей и проектов.

Поля:

- id
- project_id
- user_id
- role
- created_at

Ограничения:

- `UNIQUE(project_id, user_id)`.

Для MVP role хранится, но полноценная RBAC matrix не реализуется.

### tasks

Задачи Kanban-трекера.

Поля:

- id
- project_id
- title
- description nullable
- status
- priority
- assignee_id nullable
- created_by_id
- sort_order
- created_at
- updated_at

Статусы:

- todo
- in_progress
- done

Приоритеты:

- low
- medium
- high
- critical

Индексы:

- `tasks.project_id`
- `tasks.status`
- `tasks.assignee_id`
- `tasks.project_id + status + sort_order`

### test_suites

Иерархические test suites.

Поля:

- id
- project_id
- parent_id nullable
- name
- description nullable
- sort_order
- created_at
- updated_at

Дерево реализуется через self-reference `parent_id`.

### test_cases

Test cases.

Поля:

- id
- project_id
- suite_id nullable
- title
- description nullable
- preconditions nullable
- external_id nullable
- priority nullable
- created_by_id
- created_at
- updated_at

Ограничения:

- `UNIQUE(project_id, external_id)`.

`external_id` нужен для маппинга результатов из CI/CD.

### test_case_steps

Шаги test case.

Поля:

- id
- test_case_id
- step_number
- action
- expected_result
- test_data nullable
- created_at
- updated_at

Ограничения:

- `UNIQUE(test_case_id, step_number)`.

### test_runs

Тестовые прогоны.

Поля:

- id
- project_id
- name
- source
- status
- pipeline_id nullable
- job_id nullable
- external_key nullable
- started_at nullable
- finished_at nullable
- created_by_id nullable
- created_at
- updated_at

`source`:

- manual
- ci

`status`:

- created
- running
- completed
- failed

Ограничения:

- `UNIQUE(project_id, external_key)`.

Для CI `external_key` может быть, например:

```text
ci:gitlab:12345:67890
```
