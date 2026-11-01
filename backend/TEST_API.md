---

# Проверка получения токена (curl)

```
curl http://localhost:3000/api/v1/health
```

```json
{
  "status": "ok",
  "timestamp": "2026-09-07T12:48:50.133Z",
  "database": "connected",
  "uptime": 2068.4820522
}
```

## Проверка, что защищённые эндпоинты требуют токен

```
curl http://localhost:3000/api/v1/auth/me
```

```json
{
  "statusCode": 401,
  "timestamp": "2026-09-07T12:48:14.301Z",
  "path": "/api/v1/auth/me",
  "method": "GET",
  "message": "Missing or invalid Authorization header. Use: Bearer <token>"
}
```

## Создание нового API токена

```bash
curl -X POST http://localhost:3000/api/v1/api-tokens \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d "{\"name\": \"My New Local Token\"}"
```

```json
{
  "id": "5cff65c3-67af-4ab6-bd68-fd5ddedc15f5",
  "name": "My New Local Token",
  "token": "st_DF910753smwFonwOjXNPeSMfie0swGbw",
  "createdAt": "2026-09-07T12:40:35.082Z"
}
```

## Получение информации о текущем пользователе

```
curl http://localhost:3000/api/v1/auth/me -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{
  "id": "4479a7f5-f1d3-47e5-bb66-7d76b03b783f",
  "email": "demo@smarttms.local",
  "name": "Demo User"
}
```

## Список токенов

```
curl http://localhost:3000/api/v1/api-tokens -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "5cff65c3-67af-4ab6-bd68-fd5ddedc15f5",
    "name": "My New Local Token",
    "lastUsedAt": null,
    "createdAt": "2026-09-07T12:40:35.082Z"
  },
  {
    "id": "112932f3-ec2a-40ae-b1cb-9d6451828858",
    "name": "My New Local Token",
    "lastUsedAt": null,
    "createdAt": "2026-09-02T21:45:36.790Z"
  },
  {
    "id": "88779eb6-ef33-43ec-93a1-2958a581119f",
    "name": "Demo API Token",
    "lastUsedAt": "2026-09-07T13:01:35.410Z",
    "createdAt": "2026-09-02T21:39:10.866Z"
  }
]
```

## Отзыв токена

```
curl.exe -X DELETE http://localhost:3000/api/v1/api-tokens/<UUID_TOKEN_ID> -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "2038d1d2-6997-4cf3-8fc8-0354ccab0d95",
    "name": "Demo API Token",
    "lastUsedAt": "2026-09-07T13:26:20.987Z",
    "createdAt": "2026-09-07T13:19:48.361Z"
  }
]
```

# Проверка создания проекта

## Создание проекта без явного key

```
curl -X POST http://localhost:3000/api/v1/projects -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" -H "Content-Type: application/json" -d "{\"name\": \"My New Project\", \"description\": \"Test project\"}"

```

```json
{
  "id": "uuid",
  "name": "My New Project",
  "key": "A1B2C3D4",
  "description": "Test project",
  "createdById": "uuid",
  "createdAt": "2026-08-11T12:30:00.000Z",
  "updatedAt": "2026-08-11T12:30:00.000Z",
  "inboundToken": "ci_xYz..."
}
```

## Создание проекта с собственным key

```
curl -X POST http://localhost:3000/api/v1/projects -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" -H "Content-Type: application/json" -d "{\"name\": \"Demo CI Project\", \"key\": \"CIPROJ\", \"description\": \"For CI tests\"}"
```

```json
{
  "id": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "Demo CI Project",
  "key": "CIPROJ",
  "description": "For CI tests",
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-07T16:17:43.199Z",
  "updatedAt": "2026-09-07T16:17:43.199Z",
  "inboundToken": "ci_uSzB_M9YKsgsTwxzM-3-AW42qg2KZ8bH"
}
```

## Получение списка проектов

```
curl http://localhost:3000/api/v1/projects -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "3e039f60-d57e-4513-b4b9-8c2e83b9dce7",
    "name": "My New Project",
    "key": "73E39164",
    "description": "Test project",
    "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
    "createdAt": "2026-09-07T15:56:21.498Z",
    "updatedAt": "2026-09-07T15:56:21.498Z"
  },
  {
    "id": "c1ce574a-12c7-4b3b-9e6f-6e2accc332a4",
    "name": "My New Project",
    "key": "0D6CBD81",
    "description": "Test project",
    "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
    "createdAt": "2026-09-07T15:40:22.705Z",
    "updatedAt": "2026-09-07T15:40:22.705Z"
  },
  {
    "id": "332ee8b1-ee55-4e87-b665-356a2daf48e4",
    "name": "SmartTMS Demo",
    "key": "DEMO",
    "description": "Demo project for SmartTMS MVP",
    "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
    "createdAt": "2026-09-07T13:19:48.370Z",
    "updatedAt": "2026-09-07T13:19:48.370Z"
  }
]
```

## Получение проекта по id

```
curl http://localhost:3000/api/v1/projects/<PROJECT_ID> -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{
  "id": "c1ce574a-12c7-4b3b-9e6f-6e2accc332a4",
  "name": "My New Project",
  "key": "0D6CBD81",
  "description": "Test project",
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-07T15:40:22.705Z",
  "updatedAt": "2026-09-07T15:40:22.705Z"
}
```

## Обновление проекта

```
curl -X PATCH http://localhost:3000/api/v1/projects/<PROJECT_ID>  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"  -H "Content-Type: application/json"  -d "{\"name\": \"Updated Project Name\"}"
```

```json
{
  "id": "c1ce574a-12c7-4b3b-9e6f-6e2accc332a4",
  "name": "Updated Project Name",
  "key": "0D6CBD81",
  "description": "Test project",
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-07T15:40:22.705Z",
  "updatedAt": "2026-09-07T16:07:12.434Z"
}
```

## Удаление проекта

```
curl -X DELETE http://localhost:3000/api/v1/projects/<PROJECT_ID> -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{ "success": true }
```

# Проверка создания задач task

## Создание задачи

```bash
curl -X POST http://localhost:3000/api/v1/projects/<PROJECT_ID>/tasks \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"title": "Implement login page", "description": "Create Vue component", "priority": "HIGH"}'
```

```json
{
  "id": "6efd8aaa-05f4-4870-b257-ee875f509170",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "title": "Implement login page",
  "description": "Create Vue component",
  "status": "TODO",
  "priority": "HIGH",
  "assigneeId": null,
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "sortOrder": 1000,
  "createdAt": "2026-09-15T07:31:07.964Z",
  "updatedAt": "2026-09-15T07:31:07.964Z"
}
```

## Список задач проекта

```bash
curl http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/tasks \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "6efd8aaa-05f4-4870-b257-ee875f509170",
    "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
    "title": "Implement login page",
    "description": "Create Vue component",
    "status": "TODO",
    "priority": "HIGH",
    "assigneeId": null,
    "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
    "sortOrder": 1000,
    "createdAt": "2026-09-15T07:31:07.964Z",
    "updatedAt": "2026-09-15T07:31:07.964Z"
  }
]
```

## Получение задачи по id

пример

```bash
curl http://localhost:3000/api/v1/projects/<PROJECT_ID>/tasks/<TASK_ID> \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/tasks/6efd8aaa-05f4-4870-b257-ee875f509170 \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{
  "id": "6efd8aaa-05f4-4870-b257-ee875f509170",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "title": "Implement login page",
  "description": "Create Vue component",
  "status": "TODO",
  "priority": "HIGH",
  "assigneeId": null,
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "sortOrder": 1000,
  "createdAt": "2026-09-15T07:31:07.964Z",
  "updatedAt": "2026-09-15T07:31:07.964Z"
}
```

## Обновление задачи

example

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/<PROJECT_ID>/tasks/<TASK_ID> \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{"title": "Implement login page with validation", "priority": "CRITICAL"}'
```

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/tasks/6efd8aaa-05f4-4870-b257-ee875f509170 \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"title": "Implement login page with validation", "priority": "CRITICAL"}'
```

```json
{
  "id": "6efd8aaa-05f4-4870-b257-ee875f509170",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "title": "Implement login page with validation",
  "description": "Create Vue component",
  "status": "TODO",
  "priority": "CRITICAL",
  "assigneeId": null,
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "sortOrder": 1000,
  "createdAt": "2026-09-15T07:31:07.964Z",
  "updatedAt": "2026-09-15T07:46:20.683Z"
}
```

## Перемещение задачи (Kanban move)

example

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/<PROJECT_ID>/tasks/<TASK_ID>/move \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"status": "IN_PROGRESS", "sortOrder": 1000}'
```

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/tasks/6efd8aaa-05f4-4870-b257-ee875f509170/move \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"status": "IN_PROGRESS", "sortOrder": 1000}'
```

```json
{
  "id": "6efd8aaa-05f4-4870-b257-ee875f509170",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "title": "Implement login page with validation",
  "description": "Create Vue component",
  "status": "IN_PROGRESS",
  "priority": "CRITICAL",
  "assigneeId": null,
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "sortOrder": 1000,
  "createdAt": "2026-09-15T07:31:07.964Z",
  "updatedAt": "2026-09-15T07:51:20.957Z"
}
```

## Удаление задачи

example

```bash
curl -X DELETE http://localhost:3000/api/v1/projects/<PROJECT_ID>/tasks/<TASK_ID> \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl -X DELETE http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/tasks/6efd8aaa-05f4-4870-b257-ee875f509170 \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{ "success": true }
```

# Проверка Test suites, Test cases

## Создание корневого Test Suite

example

```bash
curl -X POST http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-suites \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{"name": "Authentication", "description": "Login and auth flows"}'
```

```bash
curl -X POST http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-suites \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"name": "Authentication", "description": "Login and auth flows"}'
```

```json
{
  "id": "2a19c143-a22e-46da-9357-eb07d0133ede",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "parentId": null,
  "name": "Authentication",
  "description": "Login and auth flows",
  "sortOrder": 0,
  "createdAt": "2026-09-15T10:54:25.253Z",
  "updatedAt": "2026-09-15T10:54:25.253Z"
}
```

## Создание дочернего Test Suite

example

```bash
curl -X POST http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-suites \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{"name": "Positive Cases", "parentId": "<PARENT_SUITE_ID>"}'
```

```bash
curl -X POST http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-suites \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"name": "Positive Cases", "parentId": "2a19c143-a22e-46da-9357-eb07d0133ede"}'
```

```json
{
  "id": "65ab57f5-56d9-4d8e-92b3-30007c0d1248",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "parentId": "2a19c143-a22e-46da-9357-eb07d0133ede",
  "name": "Positive Cases",
  "description": null,
  "sortOrder": 0,
  "createdAt": "2026-09-15T10:58:12.485Z",
  "updatedAt": "2026-09-15T10:58:12.485Z"
}
```

## Получение дерева Test Suites

example

```bash
curl http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-suites \
  -H "Authorization: Bearer st_demo_..."

```

```bash
curl http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-suites \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "2a19c143-a22e-46da-9357-eb07d0133ede",
    "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
    "parentId": null,
    "name": "Authentication",
    "description": "Login and auth flows",
    "sortOrder": 0,
    "createdAt": "2026-09-15T10:54:25.253Z",
    "updatedAt": "2026-09-15T10:54:25.253Z",
    "children": [
      {
        "id": "8db37f49-6831-4a92-af37-3cf7eef80803",
        "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
        "parentId": "2a19c143-a22e-46da-9357-eb07d0133ede",
        "name": "Positive Cases",
        "description": null,
        "sortOrder": 0,
        "createdAt": "2026-09-15T10:58:12.485Z",
        "updatedAt": "2026-09-15T10:58:12.485Z",
        "children": []
      }
    ]
  }
]
```

## Попытка циклической зависимости (негативный сценарий)

example

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-suites/2a19c143-a22e-46da-9357-eb07d0133ede \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"parentId": "65ab57f5-56d9-4d8e-92b3-30007c0d1248"}'
```

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-suites/2a19c143-a22e-46da-9357-eb07d0133ede \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"parentId": "65ab57f5-56d9-4d8e-92b3-30007c0d1248"}'
```

```json
{
  "statusCode": 409,
  "timestamp": "2026-09-15T11:05:54.017Z",
  "path": "/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-suites/2a19c143-a22e-46da-9357-eb07d0133ede",
  "method": "PATCH",
  "message": "Cannot move suite under its own descendant"
}
```

## Создание Test Case с шагами

example

```bash
curl -X POST http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-cases \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Login with valid credentials",
    "suiteId": "8db37f49-6831-4a92-af37-3cf7eef80803",
    "externalId": "auth/login_valid",
    "priority": "HIGH",
    "steps": [
      {
        "stepNumber": 1,
        "action": "Open login page",
        "expectedResult": "Login form is displayed"
      },
      {
        "stepNumber": 2,
        "action": "Enter valid credentials",
        "expectedResult": "User is redirected to dashboard"
      }
    ]
  }'
```

В ответе /test-suites у тебя есть два сьюта:
Authentication (корневой) → id: 2a19c143-a22e-46da-9357-eb07d0133ede
Positive Cases (дочерний) → id: 8db37f49-6831-4a92-af37-3cf7eef80803
Для создания тест-кейса возьмём корневой suite Authentication, чтобы избежать путаницы.

```bash
curl -X POST http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-cases \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Login with valid credentials",
    "suiteId": "2a19c143-a22e-46da-9357-eb07d0133ede",
    "externalId": "auth/login_valid",
    "priority": "HIGH",
    "steps": [
      {
        "stepNumber": 1,
        "action": "Open login page",
        "expectedResult": "Login form is displayed"
      },
      {
        "stepNumber": 2,
        "action": "Enter valid credentials",
        "expectedResult": "User is redirected to dashboard"
      }
    ]
  }'
```

```json
{
  "id": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "suiteId": "2a19c143-a22e-46da-9357-eb07d0133ede",
  "title": "Login with valid credentials",
  "description": null,
  "preconditions": null,
  "externalId": "auth/login_valid",
  "priority": "HIGH",
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-15T11:09:33.899Z",
  "updatedAt": "2026-09-15T11:09:33.899Z",
  "steps": [
    {
      "id": "cb68499a-6fc0-4f1c-a9c6-6ee516550259",
      "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
      "stepNumber": 1,
      "action": "Open login page",
      "expectedResult": "Login form is displayed",
      "testData": null,
      "createdAt": "2026-09-15T11:09:33.899Z",
      "updatedAt": "2026-09-15T11:09:33.899Z"
    },
    {
      "id": "4887c791-44fa-4797-af87-8f56c783df50",
      "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
      "stepNumber": 2,
      "action": "Enter valid credentials",
      "expectedResult": "User is redirected to dashboard",
      "testData": null,
      "createdAt": "2026-09-15T11:09:33.899Z",
      "updatedAt": "2026-09-15T11:09:33.899Z"
    }
  ]
}
```

## Попытка создать дубликат external_id (негативный сценарий)

### Отправь тот же запрос ещё раз с тем же externalId. : 409 Conflict.

```bash
curl -X POST http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-cases \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Login with valid credentials",
    "suiteId": "2a19c143-a22e-46da-9357-eb07d0133ede",
    "externalId": "auth/login_valid",
    "priority": "HIGH",
    "steps": [
      {
        "stepNumber": 1,
        "action": "Open login page",
        "expectedResult": "Login form is displayed"
      },
      {
        "stepNumber": 2,
        "action": "Enter valid credentials",
        "expectedResult": "User is redirected to dashboard"
      }
    ]
  }'
```

```json
{
  "statusCode": 409,
  "timestamp": "2026-09-15T11:12:00.809Z",
  "path": "/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-cases",
  "method": "POST",
  "message": "externalId must be unique within the project"
}
```

## Обновление Test Case с заменой шагов

example

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-cases/<TEST_CASE_ID> \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated title",
    "steps": [
      {
        "stepNumber": 1,
        "action": "Only new step",
        "expectedResult": "Old steps removed"
      }
    ]
  }'
```

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-cases/b9f69f6c-fd30-47ed-8923-48d02597ac07 \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated title",
    "steps": [
      {
        "stepNumber": 1,
        "action": "Only new step",
        "expectedResult": "Old steps removed"
      }
    ]
  }'
```

```json
{
  "id": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "suiteId": "2a19c143-a22e-46da-9357-eb07d0133ede",
  "title": "Updated title",
  "description": null,
  "preconditions": null,
  "externalId": "auth/login_valid",
  "priority": "HIGH",
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-15T11:09:33.899Z",
  "updatedAt": "2026-09-15T11:17:29.353Z",
  "steps": [
    {
      "id": "e7b426b6-fa07-47c4-b825-3ae5adb46fd1",
      "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
      "stepNumber": 1,
      "action": "Only new step",
      "expectedResult": "Old steps removed",
      "testData": null,
      "createdAt": "2026-09-15T11:17:29.353Z",
      "updatedAt": "2026-09-15T11:17:29.353Z"
    }
  ]
}
```

## Список Test Cases с фильтром по Suite

example

```bash
curl "http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-cases?suiteId=<SUITE_ID>" \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl "http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-cases?suiteId=2a19c143-a22e-46da-9357-eb07d0133ede" \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
    "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
    "suiteId": "2a19c143-a22e-46da-9357-eb07d0133ede",
    "title": "Updated title",
    "description": null,
    "preconditions": null,
    "externalId": "auth/login_valid",
    "priority": "HIGH",
    "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
    "createdAt": "2026-09-15T11:09:33.899Z",
    "updatedAt": "2026-09-15T11:17:29.353Z",
    "steps": [
      {
        "id": "e7b426b6-fa07-47c4-b825-3ae5adb46fd1",
        "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
        "stepNumber": 1,
        "action": "Only new step",
        "expectedResult": "Old steps removed",
        "testData": null,
        "createdAt": "2026-09-15T11:17:29.353Z",
        "updatedAt": "2026-09-15T11:17:29.353Z"
      }
    ]
  }
]
```

# Проверка Test runs

## Создание пустого прогона

example

```bash
curl -X POST http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-runs \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{"name": "Manual Regression Run", "source": "MANUAL"}'
```

```bash
curl -X POST http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-runs \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"name": "Manual Regression Run", "source": "MANUAL"}'
```

```json
{
  "id": "f50b8557-29cb-4326-983e-c27ed99ef34c",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "Manual Regression Run",
  "source": "MANUAL",
  "status": "CREATED",
  "pipelineId": null,
  "jobId": null,
  "externalKey": null,
  "startedAt": null,
  "finishedAt": null,
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-15T11:55:02.057Z",
  "updatedAt": "2026-09-15T11:55:02.057Z",
  "items": [],
  "counts": {
    "total": 0,
    "passed": 0,
    "failed": 0,
    "blocked": 0,
    "skipped": 0,
    "retest": 0
  }
}
```

## Создание прогона с результатами

example

```bash
curl -X POST http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-runs \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "CI Dry Run",
    "source": "MANUAL",
    "status": "COMPLETED",
    "items": [
      {
        "testCaseId": "<TEST_CASE_ID_1>",
        "status": "PASSED",
        "durationMs": 150
      },
      {
        "testCaseId": "<TEST_CASE_ID_2>",
        "status": "FAILED",
        "durationMs": 210,
        "errorMessage": "Expected 200 but got 500"
      }
    ]
  }'
```

```bash
curl -X POST http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-runs \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "CI Dry Run",
    "source": "MANUAL",
    "status": "COMPLETED",
    "items": [
      {
        "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
        "status": "PASSED",
        "durationMs": 150
      }
    ]
  }'
```

```json
{
  "id": "22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "CI Dry Run",
  "source": "MANUAL",
  "status": "COMPLETED",
  "pipelineId": null,
  "jobId": null,
  "externalKey": null,
  "startedAt": null,
  "finishedAt": null,
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-15T11:59:51.876Z",
  "updatedAt": "2026-09-15T11:59:51.876Z",
  "items": [
    {
      "id": "22e16846-5a94-4d5c-8ae7-ea8a6aee7a29",
      "testRunId": "22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe",
      "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
      "status": "PASSED",
      "durationMs": 150,
      "errorMessage": null,
      "externalTestId": null,
      "executedAt": null,
      "createdAt": "2026-09-15T11:59:51.876Z",
      "updatedAt": "2026-09-15T11:59:51.876Z",
      "testCase": {
        "id": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
        "title": "Updated title",
        "externalId": "auth/login_valid"
      }
    }
  ],
  "counts": {
    "total": 1,
    "passed": 0,
    "failed": 0,
    "blocked": 0,
    "skipped": 0,
    "retest": 0
  }
}
```

## Список прогонов

example

```
curl http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-runs \
  -H "Authorization: Bearer st_demo_..."
```

```
curl http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-runs \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe",
    "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
    "name": "CI Dry Run",
    "source": "MANUAL",
    "status": "COMPLETED",
    "pipelineId": null,
    "jobId": null,
    "externalKey": null,
    "startedAt": null,
    "finishedAt": null,
    "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
    "createdAt": "2026-09-15T11:59:51.876Z",
    "updatedAt": "2026-09-15T11:59:51.876Z"
  },
  {
    "id": "f50b8557-29cb-4326-983e-c27ed99ef34c",
    "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
    "name": "Manual Regression Run",
    "source": "MANUAL",
    "status": "CREATED",
    "pipelineId": null,
    "jobId": null,
    "externalKey": null,
    "startedAt": null,
    "finishedAt": null,
    "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
    "createdAt": "2026-09-15T11:55:02.057Z",
    "updatedAt": "2026-09-15T11:55:02.057Z"
  }
]
```

## Детали прогона с подсчётами

example

```bash
curl http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-runs/<TEST_RUN_ID> \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-runs/22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{
  "id": "22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "CI Dry Run",
  "source": "MANUAL",
  "status": "COMPLETED",
  "pipelineId": null,
  "jobId": null,
  "externalKey": null,
  "startedAt": null,
  "finishedAt": null,
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-15T11:59:51.876Z",
  "updatedAt": "2026-09-15T11:59:51.876Z",
  "items": [
    {
      "id": "22e16846-5a94-4d5c-8ae7-ea8a6aee7a29",
      "testRunId": "22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe",
      "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
      "status": "PASSED",
      "durationMs": 150,
      "errorMessage": null,
      "externalTestId": null,
      "executedAt": null,
      "createdAt": "2026-09-15T11:59:51.876Z",
      "updatedAt": "2026-09-15T11:59:51.876Z",
      "testCase": {
        "id": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
        "title": "Updated title",
        "externalId": "auth/login_valid"
      }
    }
  ],
  "counts": {
    "total": 1,
    "passed": 0,
    "failed": 0,
    "blocked": 0,
    "skipped": 0,
    "retest": 0
  }
}
```

## Добавление результата в существующий прогон

example

```bash
curl -X POST http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-runs/<TEST_RUN_ID>/results \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{
    "testCaseId": "<TEST_CASE_ID>",
    "status": "BLOCKED",
    "errorMessage": "Environment is down"
  }'
```

```bash
curl -X POST http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-runs/22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe/results \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{
    "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
    "status": "BLOCKED",
    "errorMessage": "Environment is down"
  }'
```

```json
{
  "id": "22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "CI Dry Run",
  "source": "MANUAL",
  "status": "COMPLETED",
  "pipelineId": null,
  "jobId": null,
  "externalKey": null,
  "startedAt": null,
  "finishedAt": null,
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-15T11:59:51.876Z",
  "updatedAt": "2026-09-15T11:59:51.876Z",
  "items": [
    {
      "id": "22e16846-5a94-4d5c-8ae7-ea8a6aee7a29",
      "testRunId": "22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe",
      "testCaseId": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
      "status": "BLOCKED",
      "durationMs": 150,
      "errorMessage": "Environment is down",
      "externalTestId": null,
      "executedAt": null,
      "createdAt": "2026-09-15T11:59:51.876Z",
      "updatedAt": "2026-09-15T12:13:55.978Z",
      "testCase": {
        "id": "b9f69f6c-fd30-47ed-8923-48d02597ac07",
        "title": "Updated title",
        "externalId": "auth/login_valid"
      }
    }
  ],
  "counts": {
    "total": 1,
    "passed": 0,
    "failed": 0,
    "blocked": 0,
    "skipped": 0,
    "retest": 0
  }
}
```

## Обновление статуса прогона

example

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-runs/<TEST_RUN_ID> \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{"status": "COMPLETED", "finishedAt": "2026-08-11T15:00:00Z"}'
```

```bash
curl -X PATCH http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-runs/22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"status": "COMPLETED", "finishedAt": "2026-08-11T15:00:00Z"}'
```

```json
{
  "id": "22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "CI Dry Run",
  "source": "MANUAL",
  "status": "COMPLETED",
  "pipelineId": null,
  "jobId": null,
  "externalKey": null,
  "startedAt": null,
  "finishedAt": "2026-08-11T15:00:00.000Z",
  "createdById": "b2b4dc71-7caa-4663-994c-86821311c0a4",
  "createdAt": "2026-09-15T11:59:51.876Z",
  "updatedAt": "2026-09-15T12:16:22.704Z"
}
```

## Удаление прогона

example

```bash
curl -X DELETE http://localhost:3000/api/v1/projects/<PROJECT_ID>/test-runs/<TEST_RUN_ID> \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl -X DELETE http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/test-runs/22f17a85-ef4f-4fd9-a0c8-65d3d5849cbe \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{ "success": true }
```

# Проверка CI

Используй ключ проекта DEMO и сохранённый inbound CI token (ci_demo_...).

## Успешный запрос

Убедись, что в проекте DEMO есть тест-кейсы с external_id, например auth/login_valid, auth/login_invalid, projects/create_project, ci/inbound_accepts_results, ci/outbound_triggers_pipeline.

example

```bash
curl -X POST http://localhost:3000/api/v1/ci/inbound/DEMO/results \
  -H "X-CI-Token: ci_demo_GNidL5KLTLVSHzSmS7bAcd-3cwBUI7qB" \
  -H "Content-Type: application/json" \
  -d '{
    "source": "gitlab",
    "pipeline_id": "12345",
    "job_id": "67890",
    "started_at": "2026-08-11T10:00:00Z",
    "finished_at": "2026-08-11T10:05:00Z",
    "results": [
      {
        "external_test_id": "auth/login_valid",
        "status": "PASSED",
        "duration_ms": 150
      },
      {
        "external_test_id": "auth/login_invalid",
        "status": "FAILED",
        "duration_ms": 210,
        "error_message": "Expected 401 but got 500"
      },
      {
        "external_test_id": "projects/create_project",
        "status": "SKIPPED"
      }
    ]
  }'
```

```json
{
  "test_run_id": "82de2014-0936-4dfa-a1e7-934d344ee571",
  "total": 3,
  "matched": 3,
  "unresolved": 0,
  "counts": {
    "total": 3,
    "passed": 0,
    "failed": 0,
    "blocked": 0,
    "skipped": 0,
    "retest": 0
  }
}
```

## Повторная отправка того же запроса (идемпотентность)

Отправь тот же запрос ещё раз. : тот же test_run_id, результаты заменены, дубликат не создан.

## Невалидный токен

example

```bash
curl -X POST http://localhost:3000/api/v1/ci/inbound/DEMO/results \
  -H "X-CI-Token: wrong-token" \
  -H "Content-Type: application/json" \
  -d "{
    \"source\": \"gitlab\",
    \"pipeline_id\": \"12345\",
    \"job_id\": \"67890\",
    \"results\": [
      {
        \"external_test_id\": \"auth/login_valid\",
        \"status\": \"PASSED\"
      }
    ]
  }"
```

```json
{
  "statusCode": 401,
  "timestamp": "2026-09-15T13:17:48.558Z",
  "path": "/api/v1/ci/inbound/DEMO/results",
  "method": "POST",
  "message": "Invalid CI token"
}
```

## Неразрешённый external_test_id

```bash
curl -X POST http://localhost:3000/api/v1/ci/inbound/DEMO/results \
  -H "X-CI-Token: ci_demo_GNidL5KLTLVSHzSmS7bAcd-3cwBUI7qB" \
  -H "Content-Type: application/json" \
  -d '{
    "source": "gitlab",
    "pipeline_id": "99999",
    "job_id": "11111",
    "results": [
      {
        "external_test_id": "nonexistent/test_case",
        "status": "PASSED",
        "duration_ms": 100
      }
    ]
  }'
```

```json
{
  "statusCode": 422,
  "timestamp": "2026-09-15T13:21:55.590Z",
  "path": "/api/v1/ci/inbound/DEMO/results",
  "method": "POST",
  "message": "Unresolved external test IDs"
}
```

## Дубликаты external_test_id

```bash
curl -X POST http://localhost:3000/api/v1/ci/inbound/DEMO/results \
  -H "X-CI-Token: ci_demo_GNidL5KLTLVSHzSmS7bAcd-3cwBUI7qB" \
  -H "Content-Type: application/json" \
  -d '{
    "source": "gitlab",
    "pipeline_id": "88888",
    "job_id": "22222",
    "results": [
      {
        "external_test_id": "auth/login_valid",
        "status": "PASSED",
        "duration_ms": 150
      },
      {
        "external_test_id": "auth/login_valid",
        "status": "FAILED",
        "duration_ms": 200,
        "error_message": "Duplicate entry"
      }
    ]
  }'
```

```json
{
  "statusCode": 400,
  "timestamp": "2026-09-15T13:23:22.126Z",
  "path": "/api/v1/ci/inbound/DEMO/results",
  "method": "POST",
  "message": "Duplicate external_test_id in results array"
}
```

# Проверка CI Outbound

## Создание интеграции

```bash
curl -X POST "http://localhost:3000/api/v1/projects/<PROJECT_ID>/ci-integrations" \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "GitLab CI Trigger",
    "baseUrl": "https://gitlab.example.com/api/v4/projects/123/trigger/pipeline",
    "pipelineReference": "main",
    "token": "glpat-xxxxxx",
    "enabled": true
  }'
```

```bash
curl -X POST "http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/ci-integrations" \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "GitLab CI Trigger",
    "baseUrl": "https://gitlab.example.com/api/v4/projects/123/trigger/pipeline",
    "pipelineReference": "main",
    "token": "glpat-xxxxxx",
    "enabled": true
  }'
```

```json
{
  "id": "20634418-ab52-49ec-a892-3d080765dfac",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "GitLab CI Trigger",
  "provider": "generic",
  "baseUrl": "https://gitlab.example.com/api/v4/projects/123/trigger/pipeline",
  "pipelineReference": "main",
  "enabled": true,
  "createdAt": "2026-09-20T13:53:21.997Z",
  "updatedAt": "2026-09-20T13:53:21.997Z",
  "hasToken": true
}
```

## Список интеграций

```bash
curl "http://localhost:3000/api/v1/projects/<PROJECT_ID>/ci-integrations" \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl "http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/ci-integrations" \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "20634418-ab52-49ec-a892-3d080765dfac",
    "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
    "name": "GitLab CI Trigger",
    "provider": "generic",
    "baseUrl": "https://gitlab.example.com/api/v4/projects/123/trigger/pipeline",
    "pipelineReference": "main",
    "enabled": true,
    "createdAt": "2026-09-20T13:53:21.997Z",
    "updatedAt": "2026-09-20T13:53:21.997Z",
    "hasToken": true
  }
]
```

## Получение интеграции по id

```bash
curl "http://localhost:3000/api/v1/projects/<PROJECT_ID>/ci-integrations/<INTEGRATION_ID>" \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl "http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/ci-integrations/20634418-ab52-49ec-a892-3d080765dfac" \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{
  "id": "20634418-ab52-49ec-a892-3d080765dfac",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "GitLab CI Trigger",
  "provider": "generic",
  "baseUrl": "https://gitlab.example.com/api/v4/projects/123/trigger/pipeline",
  "pipelineReference": "main",
  "enabled": true,
  "createdAt": "2026-09-20T13:53:21.997Z",
  "updatedAt": "2026-09-20T13:53:21.997Z",
  "hasToken": true
}
```

## Обновление интеграции (смена токена)

```bash
curl -X PATCH "http://localhost:3000/api/v1/projects/<PROJECT_ID>/ci-integrations/<INTEGRATION_ID>" \
  -H "Authorization: Bearer st_demo_..." \
  -H "Content-Type: application/json" \
  -d '{"token": "new-secret-token","baseUrl": "https://webhook.site/f88037a3-2fbc-4cb5-9c51-0d847711b9a1"}'
```

```bash
curl -X PATCH "http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/ci-integrations/20634418-ab52-49ec-a892-3d080765dfac" \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d '{"baseUrl": "https://webhook.site/f88037a3-2fbc-4cb5-9c51-0d847711b9a1"}'
```

```json
{
  "id": "20634418-ab52-49ec-a892-3d080765dfac",
  "projectId": "8db37f49-6831-4a92-af37-3cf7eef80803",
  "name": "GitLab CI Trigger",
  "provider": "generic",
  "baseUrl": "https://gitlab.example.com/api/v4/projects/123/trigger/pipeline",
  "pipelineReference": "main",
  "enabled": true,
  "createdAt": "2026-09-20T13:53:21.997Z",
  "updatedAt": "2026-09-20T13:57:37.582Z",
  "hasToken": true
}
```

## Запуск внешнего пайплайна(триггер)

```bash
curl -X POST "http://localhost:3000/api/v1/projects/<PROJECT_ID>/ci-integrations/<INTEGRATION_ID>/trigger" \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl -X POST "http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/ci-integrations/20634418-ab52-49ec-a892-3d080765dfac/trigger" \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{ "success": true, "status": 200, "response": {} }
```

## Удаление интеграции

```bash
curl -X DELETE "http://localhost:3000/api/v1/projects/<PROJECT_ID>/ci-integrations/<INTEGRATION_ID>" \
  -H "Authorization: Bearer st_demo_..."
```

```bash
curl -X DELETE "http://localhost:3000/api/v1/projects/8db37f49-6831-4a92-af37-3cf7eef80803/ci-integrations/20634418-ab52-49ec-a892-3d080765dfac" \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
{ "success": true }
```

# Получить список участников проекта

curl http://localhost:3000/api/v1/projects/<PROJECT_ID>/members `
-H "Authorization: Bearer st_demo_..."

```bash
curl.exe http://localhost:3000/api/v1/projects/332ee8b1-ee55-4e87-b665-356a2daf48e4/members -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```json
[
  {
    "id": "94b40b44-dc90-4800-a3c5-839014e1c6c4",
    "projectId": "332ee8b1-ee55-4e87-b665-356a2daf48e4",
    "userId": "b2b4dc71-7caa-4663-994c-86821311c0a4",
    "role": "owner",
    "createdAt": "2026-09-07T13:19:48.374Z",
    "user": {
      "id": "b2b4dc71-7caa-4663-994c-86821311c0a4",
      "email": "demo@smarttms.local",
      "name": "Demo User"
    }
  }
]
```

# Добавить участника (нужен id второго пользователя)

curl -X POST http://localhost:3000/api/v1/projects/<PROJECT_ID>/members `  -H "Authorization: Bearer st_demo_..."`
-H "Content-Type: application/json" `
-d "{\"userId\": \"<USER_ID>\", \"role\": \"viewer\"}"

```bash
curl.exe -X POST http://localhost:3000/api/v1/projects/332ee8b1-ee55-4e87-b665-356a2daf48e4/members -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" -H "Content-Type: application/json" -d "{\`"userId\`": \`"b2b4dc71-7caa-4663-994c-86821311c0a4\`", \`"role\`": \`"viewer\`"}"
```

```json
{
  "statusCode": 409,
  "timestamp": "2026-11-01T15:11:22.088Z",
  "path": "/api/v1/projects/332ee8b1-ee55-4e87-b665-356a2daf48e4/members",
  "method": "POST",
  "message": "User is already a member of this project"
}
```
