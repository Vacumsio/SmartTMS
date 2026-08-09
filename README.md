**SMartTMS**

```
postgresql://postgres:mysecretpassword@localhost:5432/tms_test
```

# SmartTMS MVP monorepo

## Monorepo structure

- `backend/` — NestJS backend application (TypeScript, REST API)
- `frontend/` — Vue 3 frontend application (Vite)
- `docker-compose.yml` — local PostgreSQL service for development

This repository is intentionally simple for the MVP: backend + frontend + database only.

## PostgreSQL setup

The root `docker-compose.yml` defines a single PostgreSQL service.

To start the database:

```bash
docker compose up -d
```

To stop the database:

```bash
docker compose down
```

PostgreSQL connection details:

- Host: `localhost`
- Port: `5432`
- User: `postgres`
- Password: `mysecretpassword`
- Database: `smarttms_dev`

## Как запустить pgAdmin:

**Инструкция по подключению:**

1.  **Запустите** `docker-compose.yml` командой: `docker-compose up -d` .
2.  **Откройте** в браузере адрес: `http://localhost:5050` .
3.  **Войдите** в pgAdmin, используя email `admin@admin.com` и пароль `admin123` .
4.  **Добавьте новый сервер**: Нажмите "Add New Server".
    - Во вкладке **General**: введите любое имя, например, `TMS Test DB`.
    - Во вкладке **Connection**:
      - **Host name/address**: `postgres` (это имя вашего сервиса БД, а не `localhost`! )
      - **Port**: `5432`
      - **Maintenance database**: `tms_test`
      - **Username**: `postgres`
      - **Password**: `mysecretpassword`
    - Нажмите **Save**.

## Backend

Install dependencies and run the backend from `backend/`:

```bash
cd backend
npm install
npm run start:dev
```

The backend runs on the default NestJS port `http://localhost:3000`.

## Frontend

Install dependencies and run the frontend from `frontend/`:

```bash
cd frontend
npm install
npm run dev
```

Vite will print the local development URL, typically `http://localhost:5173`.

## Notes

- The monorepo core apps are `backend/` and `frontend/`.
- `docker-compose.yml` contains only PostgreSQL, no PgAdmin or other extra services.
- The database service is isolated and reusable for both backend and frontend development.
