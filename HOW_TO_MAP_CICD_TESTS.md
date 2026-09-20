Вкладка **Test Runs** пустая, потому что в систему ещё не приходил ни один запрос с результатами тестов. Данные появляются только после того, как внешний сервис (или ты вручную) отправит запрос на `POST /api/v1/ci/inbound/:projectKey/results`.

Ниже два варианта: быстрая проверка локально и правильная настройка реального CI на примере GitHub Actions.

---

## 1. Быстрая проверка через curl (локально)

Чтобы убедиться, что всё работает, отправь запрос вручную. Это имитирует внешний сервис.

Убедись, что бекенд запущен, а в проекте `DEMO` есть тест-кейсы с `external_id` (например, `auth/login_valid`, `auth/login_invalid`).

```powershell
curl -X POST http://localhost:3000/api/v1/ci/inbound/DEMO/results `
  -H "X-CI-Token: ТВОЙ_INBOUND_TOKEN" `
  -H "Content-Type: application/json" `
  -d "{
    \"source\": \"github\",
    \"pipeline_id\": \"100\",
    \"job_id\": \"200\",
    \"started_at\": \"2026-09-21T10:00:00Z\",
    \"finished_at\": \"2026-09-21T10:02:00Z\",
    \"results\": [
      {
        \"external_test_id\": \"auth/login_valid\",
        \"status\": \"PASSED\",
        \"duration_ms\": 120
      },
      {
        \"external_test_id\": \"auth/login_invalid\",
        \"status\": \"FAILED\",
        \"duration_ms\": 180,
        \"error_message\": \"Expected 401 but got 500\"
      }
    ]
  }"
```

После этого во вкладке **Test Runs** должен появиться прогон.

---

## 2. Настройка реального CI на примере GitHub Actions

Чтобы тесты отправлялись автоматически из GitHub, нужно настроить **workflow**, который после прогона тестов отправит результаты в SmartTMS.

### 2.1. Проблема доступности локального сервера

GitHub Actions выполняется на удалённых серверах. Если твой бекенд запущен локально на `localhost:3000`, GitHub не сможет до него достучаться.

Для локальной разработки есть два решения:

1. **Туннель** (например, `ngrok`, `cloudflared`, `localtunnel`). Он создаёт публичный адрес, который перенаправляет трафик на твой локальный порт.
2. **Деплой бекенда** на публичный сервер (например, Render, Railway, VPS).

Для быстрого старта рекомендую `ngrok`.

Установи и запусти:

```powershell
ngrok http 3000
```

Ты получишь публичный адрес вида:

```text
https://abcd1234.ngrok-free.app
```

Этот адрес нужно будет использовать в GitHub workflow.

---

### 2.2. Создай секреты в репозитории

Зайди в GitHub репозиторий:

```text
Settings → Secrets and variables → Actions → New repository secret
```

Добавь два секрета:

| Имя                      | Значение                                                              |
| ------------------------ | --------------------------------------------------------------------- |
| `SMARTTMS_BASE_URL`      | Публичный адрес бекенда (например, `https://abcd1234.ngrok-free.app`) |
| `SMARTTMS_INBOUND_TOKEN` | Inbound token проекта `DEMO`                                          |

---

### 2.3. Workflow для GitHub Actions

Создай файл `.github/workflows/e2e-smarttms.yml` в репозитории с тестами.

Этот пример запускает простой скрипт, который имитирует прогон тестов и отправляет результаты в SmartTMS.

```yaml
name: Run tests and report to SmartTMS

on:
  workflow_dispatch:
  push:
    branches: [main]

jobs:
  test-and-report:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      # Здесь может быть установка зависимостей и запуск реальных тестов.
      # Для демонстрации используем простой скрипт.

      - name: Send results to SmartTMS
        env:
          SMARTTMS_BASE_URL: ${{ secrets.SMARTTMS_BASE_URL }}
          SMARTTMS_INBOUND_TOKEN: ${{ secrets.SMARTTMS_INBOUND_TOKEN }}
        run: |
          # Формируем результат.
          # В реальном проекте здесь будет парсинг вывода тест-фреймворка.
          cat <<EOF > results.json
          {
            "source": "github",
            "pipeline_id": "${{ github.run_id }}",
            "job_id": "${{ github.job }}",
            "started_at": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
            "finished_at": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
            "results": [
              {
                "external_test_id": "auth/login_valid",
                "status": "PASSED",
                "duration_ms": 120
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
          }
          EOF

          # Отправляем результаты в SmartTMS
          curl -X POST "$SMARTTMS_BASE_URL/api/v1/ci/inbound/DEMO/results" \
            -H "X-CI-Token: $SMARTTMS_INBOUND_TOKEN" \
            -H "Content-Type: application/json" \
            --data-binary @results.json
```

---

### 2.4. Запуск

1. Запушь файл `.github/workflows/e2e-smarttms.yml` в репозиторий.
2. Перейди в репозитории во вкладку **Actions**.
3. Найди workflow **Run tests and report to SmartTMS**.
4. Нажми **Run workflow**.
5. После завершения во вкладке **Test Runs** в SmartTMS появится прогон.

---

## 3. Как маппить реальные тесты

В примере выше результаты захардкожены. В реальном проекте нужно:

1. Запустить тесты (например, `pytest`, `jest`, `cypress`).
2. Получить результаты в структурированном виде (например, `JUnit XML`).
3. Преобразовать их в формат, который принимает наш эндпоинт.

Пример простого скрипта на Node для преобразования `JUnit XML` в наш формат:

```bash
npm i -D fast-xml-parser
```

```ts
import { XMLParser } from 'fast-xml-parser';
import { readFileSync, writeFileSync } from 'node:fs';

const xml = readFileSync('junit.xml', 'utf-8');
const parser = new XMLParser();
const result = parser.parse(xml);

const results = [];

for (const suite of result.testsuites.testsuite) {
  for (const testCase of suite.testcase) {
    results.push({
      external_test_id: `${suite.$.name}/${testCase.$.name}`,
      status: testCase.failure ? 'FAILED' : 'PASSED',
      duration_ms: Math.round(parseFloat(testCase.$.time || '0') * 1000),
      error_message: testCase.failure ? testCase.failure._text : undefined,
    });
  }
}

writeFileSync('results.json', JSON.stringify({ results }, null, 2));
```

Этот подход можно адаптировать под любой тест-фреймворк.

---

## Что НЕ добавлено сознательно

1. **Полноценный парсер для всех тест-фреймворков.** Для примера показан базовый вариант с `JUnit XML`.
2. **Автоматическое обнаружение `external_id`.** Предполагается, что имя теста в отчёте совпадает с `external_id` в SmartTMS.
3. **Повторные попытки при недоступности сервера.** Если бекенд упал, запрос упадёт. Для production можно добавить ретраи.
4. **Аутентификация через OAuth или JWT.** Используем простой `X-CI-Token`, как и договорились для MVP.

---

Когда настроишь туннель и запустишь workflow, во вкладке **Test Runs** появятся данные. Если что-то из шагов не сработает, скажи, какой именно, и я помогу отладить.
