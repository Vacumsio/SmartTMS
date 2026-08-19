# SmartTMS MVP Infrastructure

Локальная инфраструктура для MVP SmartTMS.

В Docker поднимаются только:

- PostgreSQL;
- pgAdmin — админка для PostgreSQL.

Backend на NestJS и frontend на Vue 3 будут добавлены позже и пока предполагаются как локальные dev-приложения вне Docker.

---

## Требования

- Docker;
- Docker Compose v2;
- Node.js понадобится позже для backend/frontend.

---

## Быстрый старт

### 1. Скопировать переменные окружения

```bash
cp .env.example .env
```

cd backend
npm install
npx prisma migrate dev
npx prisma db seed
