package repository

import (
	"encoding/json"
	"errors"
	"os"
	"sort"
	"strings"
	"support-crm/internal/models"
	"sync"
	"time"
)

var (
	ErrTicketNotFound = errors.New("ticket not found")
	ErrNoteNotFound   = errors.New("note not found")
)

const defaultDataFile = "data/tickets.json"

// TicketRepository - репозиторий для работы с обращениями
type TicketRepository struct {
	mu       sync.RWMutex
	tickets  map[string]*models.Ticket
	notes    map[string]*models.Note
	dataFile string
}

// persistedData - структура для сохранения данных в файл
type persistedData struct {
	Tickets map[string]*models.Ticket `json:"tickets"`
	Notes   map[string]*models.Note   `json:"notes"`
}

// NewTicketRepository - создание нового репозитория
func NewTicketRepository() *TicketRepository {
	return NewTicketRepositoryWithFile(defaultDataFile)
}

// NewTicketRepositoryWithFile - создание репозитория с указанием файла для хранения
func NewTicketRepositoryWithFile(dataFile string) *TicketRepository {
	repo := &TicketRepository{
		tickets:  make(map[string]*models.Ticket),
		notes:    make(map[string]*models.Note),
		dataFile: dataFile,
	}
	// Загружаем данные из файла при создании
	repo.Load()
	return repo
}

// Save - сохранение данных в файл
func (r *TicketRepository) Save() error {
	r.mu.RLock()
	defer r.mu.RUnlock()

	data := persistedData{
		Tickets: r.tickets,
		Notes:   r.notes,
	}

	jsonData, err := json.MarshalIndent(data, "", "  ")
	if err != nil {
		return err
	}

	// Создаём директорию если не существует
	dir := "data"
	if err := os.MkdirAll(dir, 0755); err != nil {
		return err
	}

	return os.WriteFile(r.dataFile, jsonData, 0644)
}

// Load - загрузка данных из файла
func (r *TicketRepository) Load() error {
	r.mu.Lock()
	defer r.mu.Unlock()

	jsonData, err := os.ReadFile(r.dataFile)
	if err != nil {
		if os.IsNotExist(err) {
			// Файл не существует - это нормально при первом запуске
			return nil
		}
		return err
	}

	var data persistedData
	if err := json.Unmarshal(jsonData, &data); err != nil {
		return err
	}

	if data.Tickets != nil {
		r.tickets = data.Tickets
	}
	if data.Notes != nil {
		r.notes = data.Notes
	}

	return nil
}

// Create - создание нового обращения
func (r *TicketRepository) Create(ticket *models.Ticket) error {
	r.mu.Lock()
	ticket.CreatedAt = time.Now()
	ticket.UpdatedAt = time.Now()
	r.tickets[ticket.ID] = ticket
	r.mu.Unlock()

	// Сохраняем изменения в файл
	return r.Save()
}

// GetByID - получение обращения по ID
func (r *TicketRepository) GetByID(id string) (*models.Ticket, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	ticket, exists := r.tickets[id]
	if !exists {
		return nil, ErrTicketNotFound
	}
	return ticket, nil
}

// Update - обновление обращения
func (r *TicketRepository) Update(ticket *models.Ticket) error {
	r.mu.Lock()
	if _, exists := r.tickets[ticket.ID]; !exists {
		r.mu.Unlock()
		return ErrTicketNotFound
	}

	ticket.UpdatedAt = time.Now()
	r.tickets[ticket.ID] = ticket
	r.mu.Unlock()

	// Сохраняем изменения в файл
	return r.Save()
}

// Delete - удаление обращения
func (r *TicketRepository) Delete(id string) error {
	r.mu.Lock()
	if _, exists := r.tickets[id]; !exists {
		r.mu.Unlock()
		return ErrTicketNotFound
	}

	delete(r.tickets, id)
	r.mu.Unlock()

	// Сохраняем изменения в файл
	return r.Save()
}

// List - получение списка обращений с фильтрацией
func (r *TicketRepository) List(filter *models.FilterParams) ([]*models.Ticket, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	var result []*models.Ticket

	for _, ticket := range r.tickets {
		if r.matchesFilter(ticket, filter) {
			// Создаём копию тикета для изменения ErrorCount
			ticketCopy := *ticket
			ticketCopy.Notes = ticket.Notes
			ticketCopy.DailyErrors = ticket.DailyErrors

			// Пересчитываем количество ошибок за выбранный период
			if filter != nil && (filter.DateFrom != nil || filter.DateTo != nil) {
				ticketCopy.ErrorCount = ticket.GetErrorCountForPeriod(filter.DateFrom, filter.DateTo)
			}

			result = append(result, &ticketCopy)
		}
	}

	// Сортировка
	r.sortTickets(result, filter)

	return result, nil
}

// sortTickets - сортировка тикетов по заданному полю
func (r *TicketRepository) sortTickets(tickets []*models.Ticket, filter *models.FilterParams) {
	if filter == nil || filter.SortBy == "" {
		// По умолчанию сортируем по дате обновления (новые первыми)
		sort.Slice(tickets, func(i, j int) bool {
			return tickets[i].UpdatedAt.After(tickets[j].UpdatedAt)
		})
		return
	}

	isAsc := filter.SortOrder == models.SortAsc

	sort.Slice(tickets, func(i, j int) bool {
		var less bool

		switch filter.SortBy {
		case "error_count":
			less = tickets[i].ErrorCount < tickets[j].ErrorCount
		case "restaurant_name":
			less = strings.ToLower(tickets[i].RestaurantName) < strings.ToLower(tickets[j].RestaurantName)
		case "category":
			less = string(tickets[i].Category) < string(tickets[j].Category)
		case "status":
			less = string(tickets[i].Status) < string(tickets[j].Status)
		case "priority":
			// Сортировка по приоритету: critical > high > medium > low
			less = getPriorityWeight(tickets[i].Priority) < getPriorityWeight(tickets[j].Priority)
		case "last_occurred":
			less = tickets[i].LastOccurred.Before(tickets[j].LastOccurred)
		case "first_occurred":
			less = tickets[i].FirstOccurred.Before(tickets[j].FirstOccurred)
		case "created_at":
			less = tickets[i].CreatedAt.Before(tickets[j].CreatedAt)
		case "updated_at":
			less = tickets[i].UpdatedAt.Before(tickets[j].UpdatedAt)
		case "assigned_to":
			less = strings.ToLower(tickets[i].AssignedTo) < strings.ToLower(tickets[j].AssignedTo)
		default:
			// По умолчанию по дате обновления
			less = tickets[i].UpdatedAt.Before(tickets[j].UpdatedAt)
		}

		// Инвертируем для сортировки по убыванию
		if isAsc {
			return less
		}
		return !less
	})
}

// getPriorityWeight - получение веса приоритета для сортировки
func getPriorityWeight(p models.Priority) int {
	switch p {
	case models.PriorityCrit:
		return 4
	case models.PriorityHigh:
		return 3
	case models.PriorityMedium:
		return 2
	case models.PriorityLow:
		return 1
	default:
		return 0
	}
}

// matchesFilter - проверка соответствия фильтру
func (r *TicketRepository) matchesFilter(ticket *models.Ticket, filter *models.FilterParams) bool {
	if filter == nil {
		return true
	}

	// Фильтр по категории
	if filter.Category != "" && ticket.Category != filter.Category {
		return false
	}

	// Фильтр по статусу
	if filter.Status != "" && ticket.Status != filter.Status {
		return false
	}

	// Фильтр по приоритету
	if filter.Priority != "" && ticket.Priority != filter.Priority {
		return false
	}

	// Фильтр по датам - проверяем наличие ошибок в периоде
	if filter.DateFrom != nil || filter.DateTo != nil {
		hasErrorsInPeriod := ticket.GetErrorCountForPeriod(filter.DateFrom, filter.DateTo) > 0
		if !hasErrorsInPeriod {
			return false
		}
	}

	// Фильтр по ресторану
	if filter.Restaurant != "" {
		if !strings.Contains(strings.ToLower(ticket.RestaurantName), strings.ToLower(filter.Restaurant)) &&
			!strings.Contains(strings.ToLower(ticket.RestaurantID), strings.ToLower(filter.Restaurant)) {
			return false
		}
	}

	// Фильтр по причине ошибки
	if filter.FailReason != "" {
		if !strings.Contains(strings.ToLower(ticket.FailReason), strings.ToLower(filter.FailReason)) {
			return false
		}
	}

	// Фильтр по ответственному
	if filter.AssignedTo != "" && ticket.AssignedTo != filter.AssignedTo {
		return false
	}

	// Поиск по тексту
	if filter.SearchQuery != "" {
		query := strings.ToLower(filter.SearchQuery)
		found := strings.Contains(strings.ToLower(ticket.RestaurantName), query) ||
			strings.Contains(strings.ToLower(ticket.FailReason), query) ||
			strings.Contains(strings.ToLower(ticket.Solution), query)
		if !found {
			return false
		}
	}

	return true
}

// AddNote - добавление комментария к обращению
func (r *TicketRepository) AddNote(note *models.Note) error {
	r.mu.Lock()
	ticket, exists := r.tickets[note.TicketID]
	if !exists {
		r.mu.Unlock()
		return ErrTicketNotFound
	}

	note.CreatedAt = time.Now()
	r.notes[note.ID] = note
	ticket.Notes = append(ticket.Notes, *note)
	ticket.UpdatedAt = time.Now()
	r.mu.Unlock()

	// Сохраняем изменения в файл
	return r.Save()
}

// GetStatistics - получение статистики
func (r *TicketRepository) GetStatistics() *models.Statistics {
	r.mu.RLock()
	defer r.mu.RUnlock()

	stats := &models.Statistics{
		ByCategory: make(map[string]int),
		ByPriority: make(map[string]int),
	}

	for _, ticket := range r.tickets {
		stats.TotalTickets++

		switch ticket.Status {
		case models.StatusNew:
			stats.NewTickets++
		case models.StatusInProgress:
			stats.InProgressTickets++
		case models.StatusResolved, models.StatusClosed:
			stats.ResolvedTickets++
		}

		stats.ByCategory[string(ticket.Category)]++
		stats.ByPriority[string(ticket.Priority)]++
	}

	return stats
}

// GetAll - получение всех обращений
func (r *TicketRepository) GetAll() []*models.Ticket {
	r.mu.RLock()
	defer r.mu.RUnlock()

	result := make([]*models.Ticket, 0, len(r.tickets))
	for _, ticket := range r.tickets {
		result = append(result, ticket)
	}
	return result
}
