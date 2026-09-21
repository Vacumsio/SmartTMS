# Автоматизированный скрипт подготовки демо-данных

## Если нужно быстро подготовить данные для демонстрации, используй этот скрипт. Сохрани его как demo-setup.ps1 в корне репозитория.

```powershell
# demo-setup.ps1
# Быстрая подготовка демо-данных через API

$baseUrl = "http://localhost:3000/api/v1"
$token = Read-Host "Enter your API token (st_demo_...)"

$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

Write-Host "1. Creating project..." -ForegroundColor Cyan
$projectBody = @{
    name = "SmartTMS Demo"
    key = "DEMO"
    description = "Demo project for MVP presentation"
} | ConvertTo-Json

try {
    $project = Invoke-RestMethod -Uri "$baseUrl/projects" -Method Post -Headers $headers -Body $projectBody
    Write-Host "Project created. ID: $($project.id)" -ForegroundColor Green
    Write-Host "INBOUND TOKEN (save it): $($project.inboundToken)" -ForegroundColor Yellow
} catch {
    Write-Host "Project already exists or error: $($_.Exception.Message)" -ForegroundColor Yellow
    $project = (Invoke-RestMethod -Uri "$baseUrl/projects" -Headers $headers) | Where-Object { $_.key -eq "DEMO" }
}

$projectId = $project.id

Write-Host "2. Creating tasks..." -ForegroundColor Cyan
$task1 = @{ title = "Setup CI pipeline"; priority = "HIGH" } | ConvertTo-Json
$task2 = @{ title = "Write login tests"; priority = "MEDIUM" } | ConvertTo-Json

Invoke-RestMethod -Uri "$baseUrl/projects/$projectId/tasks" -Method Post -Headers $headers -Body $task1 | Out-Null
Invoke-RestMethod -Uri "$baseUrl/projects/$projectId/tasks" -Method Post -Headers $headers -Body $task2 | Out-Null
Write-Host "Tasks created." -ForegroundColor Green

Write-Host "3. Creating test suite..." -ForegroundColor Cyan
$suiteBody = @{ name = "Authentication"; description = "Login flows" } | ConvertTo-Json
$suite = Invoke-RestMethod -Uri "$baseUrl/projects/$projectId/test-suites" -Method Post -Headers $headers -Body $suiteBody
Write-Host "Suite created. ID: $($suite.id)" -ForegroundColor Green

Write-Host "4. Creating test case..." -ForegroundColor Cyan
$caseBody = @{
    title = "Login with valid credentials"
    suiteId = $suite.id
    externalId = "auth/login_valid"
    priority = "HIGH"
    steps = @(
        @{ stepNumber = 1; action = "Open login page"; expectedResult = "Form displayed" },
        @{ stepNumber = 2; action = "Enter valid credentials"; expectedResult = "Redirect to dashboard" }
    )
} | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri "$baseUrl/projects/$projectId/test-cases" -Method Post -Headers $headers -Body $caseBody | Out-Null
Write-Host "Test case created." -ForegroundColor Green

Write-Host "5. Sending CI inbound results..." -ForegroundColor Cyan
$inboundToken = Read-Host "Enter project inbound token (ci_demo_...)"
$ciHeaders = @{
    "X-CI-Token" = $inboundToken
    "Content-Type" = "application/json"
}

$ciBody = @{
    source = "github"
    pipeline_id = "demo-pipeline-$(Get-Date -Format 'HHmmss')"
    job_id = "demo-job"
    results = @(
        @{ external_test_id = "auth/login_valid"; status = "PASSED"; duration_ms = 120 }
    )
} | ConvertTo-Json -Depth 3

$ciResult = Invoke-RestMethod -Uri "$baseUrl/ci/inbound/DEMO/results" -Method Post -Headers $ciHeaders -Body $ciBody
Write-Host "CI results sent. Test run ID: $($ciResult.test_run_id)" -ForegroundColor Green

Write-Host "Demo setup completed!" -ForegroundColor Green
Write-Host "Open http://localhost:5173/projects/$projectId/board to see the board."
Write-Host "Open http://localhost:5173/projects/$projectId/test-runs to see test runs."
```

Запуск:

```powershell
cd C:\Users\vacum\smarttms
powershell -ExecutionPolicy Bypass -File demo-setup.ps1
```
