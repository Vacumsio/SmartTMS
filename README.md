# SmartTMS MVP

SmartTMS — единая платформа для управления задачами (Agile) и тестированием (TMS) с двусторонней интеграцией с CI/CD.

**MVP scope:** Projects + Basic Tasks + Kanban + TMS + Test Runs + CI/CD Inbound + CI/CD Outbound.

Безопасность, AI и advanced-функции в MVP не входят.

---

## Стек

| Слой      | Технология                     |
| --------- | ------------------------------ |
| Backend   | NestJS, TypeScript, REST API   |
| Frontend  | Vue 3, Vite, Vue Router, Pinia |
| БД        | PostgreSQL 16, Prisma ORM      |
| Окружение | Docker Compose                 |

---

## Требования

- Docker и Docker Compose
- Node.js 20+
- npm

---

## Структура репозитория

```
smarttms/
├── docker-compose.yml
├── README.md
├── docs/
├── backend/
│ ├── prisma/
│ ├── src/
│ ├── test/
│ ├── .env
│ ├── .env.example
│ └── package.json
├── frontend/
│ ├── src/
│ ├── .env
│ ├── .env.example
│ └── package.json
└── demo-setup.ps1
```

---

## Быстрый старт

### 1. Клонировать репозиторий

```bash
git clone <repo-url>
cd smarttms
```

## Поднять БД

```bash
docker compose up -d
```

### Проверить

```bash
docker compose ps
```

## Настроить окружение

Корневой .env используется для docker-compose:

POSTGRES_DB=smarttms
POSTGRES_USER=smarttms
POSTGRES_PASSWORD=change_me_postgres_password
POSTGRES_PORT=5432

PGADMIN_EMAIL=admin@smarttms.local
PGADMIN_PASSWORD=change_me_pgadmin_password
PGADMIN_PORT=5050

### Backend .env:

````bash
cd backend
cp .env.example .env
```

DATABASE_URL="postgresql://smarttms:change_me_postgres_password@localhost:5432/smarttms?schema=public"
TOKEN_HASH_SECRET="change_me_token_hash_secret"
CI_OUTBOUND_ENCRYPTION_KEY="change_me_outbound_encryption_key_32_chars"
PORT=3000
FRONTEND_URL="http://localhost:5173"

### Frontend .env:

```bash
cd ../frontend
cp .env.example .env
````

VITE_API_BASE_URL=http://localhost:3000/api/v1

## Установить зависимости и применить миграции

# Backend

```bash
cd ../backend
npm install
npx prisma migrate deploy
npx prisma db seed
```

# Frontend

```bash
cd ../frontend
npm install
```

Команда prisma migrate deploy применяет существующие миграции без создания новых.
prisma db seed создаёт demo-пользователя, проект, задачи и тест-кейсы.

## Запустить приложения

В двух отдельных терминалах:
Терминал 1 (backend):

```bash
cd backend
npm run start:dev
```

Backend: http://localhost:3000/api/v1

Терминал 2 (frontend):

```bash
cd frontend
npm run dev
```

Frontend: http://localhost:5173

## Проверить работоспособность

```bash
curl http://localhost:3000/api/v1/health
```

Ожидаемый ответ:

```json
{
  "status": "ok",
  "timestamp": "...",
  "database": "connected",
  "uptime": 12.345
}
```

## Учётные данные для демо

После выполнения npm run seed в консоли выводятся:
Demo API token: st*demo*...
Inbound CI token: ci*demo*...
Эти токены показываются один раз. Сохраните их локально.
Если токены потеряны:

```bash
cd backend
npx prisma migrate reset --force
npx prisma db seed
```

## Основные команды

| Команда                           | Описание                              |
| :-------------------------------- | :------------------------------------ |
| `docker compose up -d`            | Запустить БД и админку                |
| `docker compose down`             | Остановить БД                         |
| `docker compose down -v`          | Остановить и удалить данные           |
| `docker compose logs -f postgres` | Логи БД                               |
| `npm run start:dev`               | Запустить backend в режиме разработки |
| `npm run dev`                     | Запустить frontend                    |
| `npx prisma studio`               | UI для работы с БД                    |
| `npx prisma migrate dev`          | Создать новую миграцию                |
| `npm run test`                    | Запустить тесты                       |

## Архитектура

```text
┌────────────┐         ┌──────────────┐         ┌──────────────┐
│  Frontend  │  REST   │   Backend    │  SQL    │ PostgreSQL   │
│  Vue 3     │───────▶│   NestJS     │────────▶│   Prisma     │
└────────────┘         └──────┬───────┘         └──────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
              ┌──────────┐       ┌──────────┐
              │ External │       │ External │
              │ CI (in)  │       │ CI (out) │
              └──────────┘       └──────────┘
```

## Ключевые принципы

Все даты хранятся в UTC.
Токены хранятся только как хэши или в зашифрованном виде.
Проект-изоляция через project_id во всех сущностях.
Идемпотентность для входящих запросов из внешних систем.
