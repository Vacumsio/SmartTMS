---

# Проверка получения токена (curl)

```
curl http://localhost:3000/api/v1/health
```

Ожидаемый ответ

```
{
  "status":"ok",
  "timestamp":"2026-09-07T12:48:50.133Z",
  "database":"connected",
  "uptime":2068.4820522
}
```

## Проверка, что защищённые эндпоинты требуют токен

```
curl http://localhost:3000/api/v1/auth/me
```

Ожидаемый ответ

```
{
  "statusCode":401,
  "timestamp":"2026-09-07T12:48:14.301Z",
  "path":"/api/v1/auth/me",
  "method":"GET",
  "message":"Missing or invalid Authorization header. Use: Bearer <token>"
}
```

## Создание нового API токена

```bash
curl -X POST http://localhost:3000/api/v1/api-tokens \
  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" \
  -H "Content-Type: application/json" \
  -d "{\"name\": \"My New Local Token\"}"
```

Ожидаемый ответ

```
{
  "id":"5cff65c3-67af-4ab6-bd68-fd5ddedc15f5",
  "name":"My New Local Token",
  "token":"st_DF910753smwFonwOjXNPeSMfie0swGbw",
  "createdAt":"2026-09-07T12:40:35.082Z"
}
```

## Получение информации о текущем пользователе

```
curl http://localhost:3000/api/v1/auth/me -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

Ожидаемый ответ

```
{
  "id":"4479a7f5-f1d3-47e5-bb66-7d76b03b783f",
  "email":"demo@smarttms.local",
  "name":"Demo User"
}
```

## Список токенов

```
curl http://localhost:3000/api/v1/api-tokens -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

Ожидаемый ответ

```
[
  {
  "id":"5cff65c3-67af-4ab6-bd68-fd5ddedc15f5",
  "name":"My New Local Token",
  "lastUsedAt":null,
  "createdAt":"2026-09-07T12:40:35.082Z"
  },
  {
  "id":"112932f3-ec2a-40ae-b1cb-9d6451828858",
  "name":"My New Local Token",
  "lastUsedAt":null,
  "createdAt":"2026-09-02T21:45:36.790Z"
  },
  {
  "id":"88779eb6-ef33-43ec-93a1-2958a581119f",
  "name":"Demo API Token",
  "lastUsedAt":"2026-09-07T13:01:35.410Z",
  "createdAt":"2026-09-02T21:39:10.866Z"
  }
]
```

## Отзыв токена

```
curl.exe -X DELETE http://localhost:3000/api/v1/api-tokens/<UUID_TOKEN_ID> -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

Ожидаемый ответ

```
[
  {
  "id":"2038d1d2-6997-4cf3-8fc8-0354ccab0d95",
  "name":"Demo API Token",
  "lastUsedAt":"2026-09-07T13:26:20.987Z",
  "createdAt":"2026-09-07T13:19:48.361Z"
  }
]
```

# Проверка создания проекта

## Создание проекта без явного key

```
curl -X POST http://localhost:3000/api/v1/projects -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh" -H "Content-Type: application/json" -d "{\"name\": \"My New Project\", \"description\": \"Test project\"}"

```

Ожидаемый ответ

```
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

Ожидаемый ответ

```
{"id":"8db37f49-6831-4a92-af37-3cf7eef80803","name":"Demo CI Project","key":"CIPROJ","description":"For CI tests","createdById":"b2b4dc71-7caa-4663-994c-86821311c0a4","createdAt":"2026-09-07T16:17:43.199Z","updatedAt":"2026-09-07T16:17:43.199Z","inboundToken":"ci_uSzB_M9YKsgsTwxzM-3-AW42qg2KZ8bH"}
```

## Получение списка проектов

```
curl http://localhost:3000/api/v1/projects -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

Ожидаемый ответ

```
[{"id":"3e039f60-d57e-4513-b4b9-8c2e83b9dce7","name":"My New Project","key":"73E39164","description":"Test project","createdById":"b2b4dc71-7caa-4663-994c-86821311c0a4","createdAt":"2026-09-07T15:56:21.498Z","updatedAt":"2026-09-07T15:56:21.498Z"},{"id":"c1ce574a-12c7-4b3b-9e6f-6e2accc332a4","name":"My New Project","key":"0D6CBD81","description":"Test project","createdById":"b2b4dc71-7caa-4663-994c-86821311c0a4","createdAt":"2026-09-07T15:40:22.705Z","updatedAt":"2026-09-07T15:40:22.705Z"},{"id":"332ee8b1-ee55-4e87-b665-356a2daf48e4","name":"SmartTMS Demo","key":"DEMO","description":"Demo project for SmartTMS MVP","createdById":"b2b4dc71-7caa-4663-994c-86821311c0a4","createdAt":"2026-09-07T13:19:48.370Z","updatedAt":"2026-09-07T13:19:48.370Z"}]
```

## Получение проекта по id

```
curl http://localhost:3000/api/v1/projects/<PROJECT_ID> -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

Ожидаемый ответ

```
{"id":"c1ce574a-12c7-4b3b-9e6f-6e2accc332a4","name":"My New Project","key":"0D6CBD81","description":"Test project","createdById":"b2b4dc71-7caa-4663-994c-86821311c0a4","createdAt":"2026-09-07T15:40:22.705Z","updatedAt":"2026-09-07T15:40:22.705Z"}
```

## Обновление проекта

```
curl -X PATCH http://localhost:3000/api/v1/projects/<PROJECT_ID>  -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"  -H "Content-Type: application/json"  -d "{\"name\": \"Updated Project Name\"}"
```

Ожидаемый ответ

```
{"id":"c1ce574a-12c7-4b3b-9e6f-6e2accc332a4","name":"Updated Project Name","key":"0D6CBD81","description":"Test project","createdById":"b2b4dc71-7caa-4663-994c-86821311c0a4","createdAt":"2026-09-07T15:40:22.705Z","updatedAt":"2026-09-07T16:07:12.434Z"}
```

## Удаление проекта

```
curl -X DELETE http://localhost:3000/api/v1/projects/<PROJECT_ID> -H "Authorization: Bearer st_demo_wfiwuItbkemoJEUGZsPLamokPSWnBiYh"
```

```
{"success":true}
```
