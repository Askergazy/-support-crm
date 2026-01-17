package models

import (
	"time"
)

// IssueCategory - типизация проблем
type IssueCategory string

const (
	FirstLine  IssueCategory = "first_line"  // Первая линия поддержки
	SecondLine IssueCategory = "second_line" // Вторая линия поддержки
)

// TicketStatus - статус обращения
type TicketStatus string

const (
	StatusNew        TicketStatus = "new"         // Новое
	StatusInProgress TicketStatus = "in_progress" // В работе
	StatusWaiting    TicketStatus = "waiting"     // Ожидание
	StatusResolved   TicketStatus = "resolved"    // Решено
	StatusClosed     TicketStatus = "closed"      // Закрыто
)

// Priority - приоритет
type Priority string

const (
	PriorityLow    Priority = "low"
	PriorityMedium Priority = "medium"
	PriorityHigh   Priority = "high"
	PriorityCrit   Priority = "critical"
)

// Ticket - основная структура обращения
type Ticket struct {
	ID             string        `json:"id"`
	RestaurantID   string        `json:"restaurant_id"`
	RestaurantName string        `json:"restaurant_name"`
	FailReason     string        `json:"fail_reason"`
	Solution       string        `json:"solution"`
	Category       IssueCategory `json:"category"`
	Status         TicketStatus  `json:"status"`
	Priority       Priority      `json:"priority"`
	ErrorCount     int           `json:"error_count"`      // Общее количество ошибок (или за период)
	TotalErrors    int           `json:"total_errors"`     // Всего ошибок за всё время
	DailyErrors    []DailyError  `json:"daily_errors"`     // Ошибки по дням
	FirstOccurred  time.Time     `json:"first_occurred"`
	LastOccurred   time.Time     `json:"last_occurred"`
	AssignedTo     string        `json:"assigned_to,omitempty"`
	CreatedAt      time.Time     `json:"created_at"`
	UpdatedAt      time.Time     `json:"updated_at"`
	Notes          []Note        `json:"notes,omitempty"`
}

// GetErrorCountForPeriod - подсчёт ошибок за период
func (t *Ticket) GetErrorCountForPeriod(from, to *time.Time) int {
	if from == nil && to == nil {
		return t.TotalErrors
	}

	var count int
	for _, de := range t.DailyErrors {
		if from != nil && de.Date.Before(*from) {
			continue
		}
		if to != nil && de.Date.After(*to) {
			continue
		}
		count += de.ErrorCount
	}
	return count
}

// Note - комментарий к обращению
type Note struct {
	ID        string    `json:"id"`
	TicketID  string    `json:"ticket_id"`
	Author    string    `json:"author"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"created_at"`
}

// DailyError - ошибка за конкретный день
type DailyError struct {
	Date       time.Time `json:"date"`
	ErrorCount int       `json:"error_count"`
}

// Statistics - статистика для дашборда
type Statistics struct {
	TotalTickets      int            `json:"total_tickets"`
	NewTickets        int            `json:"new_tickets"`
	InProgressTickets int            `json:"in_progress_tickets"`
	ResolvedTickets   int            `json:"resolved_tickets"`
	ByCategory        map[string]int `json:"by_category"`
	ByPriority        map[string]int `json:"by_priority"`
}

// SortOrder - направление сортировки
type SortOrder string

const (
	SortAsc  SortOrder = "asc"  // По возрастанию
	SortDesc SortOrder = "desc" // По убыванию
)

// FilterParams - параметры фильтрации
type FilterParams struct {
	Category    IssueCategory `json:"category,omitempty"`
	Status      TicketStatus  `json:"status,omitempty"`
	Priority    Priority      `json:"priority,omitempty"`
	DateFrom    *time.Time    `json:"date_from,omitempty"`
	DateTo      *time.Time    `json:"date_to,omitempty"`
	Restaurant  string        `json:"restaurant,omitempty"`
	FailReason  string        `json:"fail_reason,omitempty"` // Поиск по причине ошибки
	AssignedTo  string        `json:"assigned_to,omitempty"`
	SearchQuery string        `json:"search_query,omitempty"`
	SortBy      string        `json:"sort_by,omitempty"`    // Поле для сортировки
	SortOrder   SortOrder     `json:"sort_order,omitempty"` // Направление сортировки
}
