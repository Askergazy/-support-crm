# Kwaaka Support CRM Dashboard

CRM-система для управления обращениями в службу поддержки ресторанных интеграций с автоматической синхронизацией с Google Sheets.

## Содержание

- [Возможности](#возможности)
- [Технологии](#технологии)
- [Архитектура](#архитектура)
- [Установка и запуск](#установка-и-запуск)
- [API Endpoints](#api-endpoints)
- [Ключевые точки логики](#ключевые-точки-логики)
- [Google Sheets интеграция](#google-sheets-интеграция)
- [Расширение функционала](#расширение-функционала)

## Возможности

### Основной функционал

**Типизация на 3 категории:**
- Первая линия поддержки
- Вторая линия поддержки
- iiko ошибки

**CRM функционал:**
- Присвоение статусов (Новое, В работе, Ожидание, Решено, Закрыто)
- Приоритеты (Критический, Высокий, Средний, Низкий)
- Назначение ответственных
- Добавление комментариев с указанием автора и времени

**Фильтрация и поиск:**
- Фильтр по категории
- Фильтр по статусу
- Фильтр по приоритету
- Фильтр по датам (от-до)
- **Отдельный поиск по ресторану** (параметр `restaurant`)
- **Отдельный поиск по ошибкам** (параметр `fail_reason`)
- Полнотекстовый поиск (параметр `search`)

**Dashboard статистики:**
- Общее количество обращений
- Новые обращения
- В работе
- Решенные

**Импорт данных:**
- Импорт из Excel (.xlsx файлы)
- Импорт из Google Sheets (по URL)
- Автоматическая синхронизация с Google Sheets каждые 5 минут

---

## Технологии

### Backend (Go)

| Компонент | Технология |
|-----------|------------|
| **Язык** | Go 1.24+ |
| **Роутинг** | gorilla/mux |
| **Хранилище** | In-Memory (sync.RWMutex) |
| **Excel** | excelize |
| **UUID** | google/uuid |

### Frontend (React)

| Компонент | Технология |
|-----------|------------|
| **Фреймворк** | React 18 + TypeScript |
| **Сборка** | Vite |
| **Состояние** | React Query (@tanstack/react-query) |
| **HTTP клиент** | Axios |

---

## Архитектура

### Backend - Слоистая архитектура

```
cmd/server/main.go          → Точка входа, роутинг, CORS
    ↓
internal/handlers/          → HTTP обработчики
    ↓
internal/service/           → Бизнес-логика
    ↓
internal/repository/        → Слой данных (In-Memory)
    ↓
internal/models/            → Структуры данных
```

### Frontend - Компонентная архитектура

```
src/
├── api/ticketApi.ts        → API слой (axios)
├── hooks/
│   ├── useFilters.ts       → Управление фильтрами
│   └── useTickets.ts       → React Query хуки
├── components/
│   ├── FilterBar.tsx       → Панель фильтров
│   ├── StatsGrid.tsx       → Статистика
│   ├── TicketTable.tsx     → Таблица тикетов
│   ├── TicketDetailModal.tsx → Детали тикета
│   └── ImportModals.tsx    → Модалки импорта
├── types/ticket.ts         → TypeScript типы
└── App.tsx                 → Главный компонент
```

---

## Установка и запуск

### Backend

```bash
cd support-crm
go mod download
go run cmd/server/main.go
```

Сервер запустится на `http://localhost:8080`

### Frontend

```bash
cd support-crm/frontend
npm install
npm run dev
```

Фронтенд запустится на `http://localhost:3000` с прокси на бэкенд.

### Production сборка

```bash
cd frontend
npm run build
```

Собранные файлы будут в `frontend/dist/`

---

## API Endpoints

### Statistics
```
GET /api/statistics
```

### Tickets
```
GET    /api/tickets              - Список с фильтрами
POST   /api/tickets              - Создать
GET    /api/tickets/{id}         - Получить по ID
PUT    /api/tickets/{id}         - Обновить
PUT    /api/tickets/{id}/status  - Обновить статус
PUT    /api/tickets/{id}/assign  - Назначить ответственного
POST   /api/tickets/{id}/notes   - Добавить комментарий
```

### Import
```
POST /api/import               - Импорт из Excel
POST /api/import/google-sheets - Импорт из Google Sheets
```

### Параметры фильтрации (GET /api/tickets)

| Параметр | Описание | Пример |
|----------|----------|--------|
| `category` | Категория | `iiko_error`, `first_line`, `second_line` |
| `status` | Статус | `new`, `in_progress`, `waiting`, `resolved`, `closed` |
| `priority` | Приоритет | `critical`, `high`, `medium`, `low` |
| `date_from` | Дата от | `2026-01-01` |
| `date_to` | Дата до | `2026-01-15` |
| `restaurant` | **Поиск по ресторану** | `Pizza` |
| `fail_reason` | **Поиск по ошибке** | `timeout` |
| `search` | Полнотекстовый поиск | `iiko` |
| `sort_by` | Сортировка | `error_count`, `last_occurred`, `priority` |
| `sort_order` | Направление | `asc`, `desc` |

### Примеры запросов

```bash
# Поиск по ресторану
curl "http://localhost:8080/api/tickets?restaurant=Pizza"

# Поиск по ошибке
curl "http://localhost:8080/api/tickets?fail_reason=timeout"

# Комбинированный поиск
curl "http://localhost:8080/api/tickets?restaurant=Pizza&fail_reason=iiko&status=new"

# Сортировка по количеству ошибок
curl "http://localhost:8080/api/tickets?sort_by=error_count&sort_order=desc"
```

---

## Ключевые точки логики

### 1. Автоматическая категоризация

**Файл:** `internal/service/ticket_service.go:178-204`

```go
func (s *TicketService) categorizeIssue(failReason string) models.IssueCategory
```

| Категория | Ключевые слова |
|-----------|----------------|
| `iiko_error` | "iiko", "продукт не найден", "rkeeper", "пос меню", "заказ заблокирован" |
| `second_line` | "timeout", "api", "integration", "сервер", "connection", "недоступен" |
| `first_line` | Всё остальное |

### 2. Определение приоритета

**Файл:** `internal/service/ticket_service.go:206-226`

```go
func (s *TicketService) determinePriority(errorCount int, lastOccurred time.Time) models.Priority
```

| Приоритет | Условие |
|-----------|---------|
| `critical` | `errorCount > 50` **И** `hoursAgo < 24` |
| `high` | `errorCount > 20` **ИЛИ** `hoursAgo < 12` |
| `medium` | `errorCount > 5` **ИЛИ** `hoursAgo < 72` |
| `low` | Всё остальное |

### 3. Фильтрация тикетов

**Файл:** `internal/repository/ticket_repository.go:177-237`

```go
func (r *TicketRepository) matchesFilter(ticket *models.Ticket, filter *models.FilterParams) bool
```

**Порядок проверки фильтров:**
1. Категория (точное совпадение)
2. Статус (точное совпадение)
3. Приоритет (точное совпадение)
4. Даты (наличие ошибок в периоде)
5. **Ресторан** (подстрока в `restaurant_name` или `restaurant_id`)
6. **Причина ошибки** (подстрока в `fail_reason`)
7. Ответственный (точное совпадение)
8. Полнотекстовый поиск (подстрока в `restaurant_name`, `fail_reason`, `solution`)

### 4. Сортировка по приоритету

**Файл:** `internal/repository/ticket_repository.go:161-175`

```go
func getPriorityWeight(p models.Priority) int
```

| Приоритет | Вес |
|-----------|-----|
| `critical` | 4 |
| `high` | 3 |
| `medium` | 2 |
| `low` | 1 |

### 5. Подсчёт ошибок за период

**Файл:** `internal/models/models.go:58-75`

```go
func (t *Ticket) GetErrorCountForPeriod(from, to *time.Time) int
```

При фильтрации по датам `ErrorCount` пересчитывается только для ошибок в указанном диапазоне.

### 6. Синхронизация с Google Sheets

**Файл:** `internal/service/google_sheets_service.go`

- Автозапуск при старте сервера
- Интервал: 5 минут
- При синхронизации данные **полностью перезаписываются**

---

## Структура проекта

```
support-crm/
├── cmd/server/
│   └── main.go                 # Точка входа
├── internal/
│   ├── models/
│   │   └── models.go           # Структуры данных
│   ├── repository/
│   │   └── ticket_repository.go # In-Memory хранилище
│   ├── service/
│   │   ├── ticket_service.go   # Бизнес-логика
│   │   └── google_sheets_service.go # Google Sheets
│   └── handlers/
│       └── ticket_handler.go   # HTTP обработчики
├── web/                        # Старый фронтенд (vanilla JS)
│   ├── static/
│   │   ├── css/style.css
│   │   └── js/app.js
│   └── templates/index.html
├── frontend/                   # Новый фронтенд (React)
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── App.css
│   ├── package.json
│   └── vite.config.ts
├── go.mod
└── README.md
```

---

## Google Sheets интеграция

### Формат таблицы

| Колонка | Описание |
|---------|----------|
| A | restaurant_id |
| B | restaurant_name |
| C | fail_reason |
| D | solution |
| E+ | Даты с количеством ошибок (формат: "10.01.2026 - Среда") |

### Импорт через UI

1. Нажмите "Google Sheets"
2. Вставьте ссылку на таблицу
3. Нажмите "Импортировать"

### Импорт через API

```bash
curl -X POST http://localhost:8080/api/import/google-sheets \
  -H "Content-Type: application/json" \
  -d '{"sheet_url":"https://docs.google.com/spreadsheets/d/..."}'
```

---

## Расширение функционала

### Добавление PostgreSQL

Замените `TicketRepository` на реализацию с БД:

```go
type TicketRepository interface {
    Create(ticket *models.Ticket) error
    GetByID(id string) (*models.Ticket, error)
    Update(ticket *models.Ticket) error
    Delete(id string) error
    List(filter *models.FilterParams) ([]*models.Ticket, error)
}
```

### Добавление аутентификации

```go
func authMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        token := r.Header.Get("Authorization")
        // Проверка JWT
        next.ServeHTTP(w, r)
    })
}
```

### Webhook уведомления

```go
func (s *TicketService) NotifySlack(ticket *models.Ticket) error {
    // Отправка в Slack при изменении статуса
}
```

---

## Разработка

### Hot Reload (Backend)

```bash
go install github.com/cosmtrek/air@latest
air
```

### Hot Reload (Frontend)

```bash
cd frontend
npm run dev
```

### Тестирование

```bash
go test ./...
```

### Production сборка

```bash
# Backend
go build -o support-crm cmd/server/main.go

# Frontend
cd frontend && npm run build
```

---

## Лицензия

MIT

## Автор

Разработано для Kwaaka
