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