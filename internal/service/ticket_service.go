package service

import (
	"fmt"
	"strconv"
	"strings"
	"support-crm/internal/models"
	"support-crm/internal/repository"
	"time"

	"github.com/google/uuid"
	"github.com/xuri/excelize/v2"
)

// TicketService - сервис для работы с обращениями
type TicketService struct {
	Repo *repository.TicketRepository // Публичное поле для доступа
}

// NewTicketService - создание нового сервиса
func NewTicketService(repo *repository.TicketRepository) *TicketService {
	return &TicketService{
		Repo: repo,
	}
}

// ImportFromExcel - импорт данных из Excel файла
func (s *TicketService) ImportFromExcel(filePath string) error {
	f, err := excelize.OpenFile(filePath)
	if err != nil {
		return fmt.Errorf("failed to open excel file: %w", err)
	}
	defer f.Close()

	rows, err := f.GetRows("Sheet1")
	if err != nil {
		return fmt.Errorf("failed to get rows: %w", err)
	}

	if len(rows) < 2 {
		return fmt.Errorf("no data rows found")
	}

	headers := rows[0]
	dateColumns := s.extractDateColumns(headers)

	// Обработка каждой строки данных
	for i := 1; i < len(rows); i++ {
		row := rows[i]
		if len(row) < 4 {
			continue
		}

		restaurantID := row[0]
		restaurantName := row[1]
		failReason := row[2]
		solution := ""
		if len(row) > 3 {
			solution = row[3]
		}

		// Подсчет ошибок и определение дат
		var totalErrors int
		var dailyErrors []models.DailyError
		var firstOccurred, lastOccurred time.Time

		for _, dateInfo := range dateColumns {
			if dateInfo.Index >= len(row) {
				continue
			}

			countStr := row[dateInfo.Index]
			count := s.parseErrorCount(countStr)
			if count > 0 {
				totalErrors += count
				dailyErrors = append(dailyErrors, models.DailyError{
					Date:       dateInfo.Date,
					ErrorCount: count,
				})
				if firstOccurred.IsZero() || dateInfo.Date.Before(firstOccurred) {
					firstOccurred = dateInfo.Date
				}
				if lastOccurred.IsZero() || dateInfo.Date.After(lastOccurred) {
					lastOccurred = dateInfo.Date
				}
			}
		}

		// Пропускаем строки без ошибок
		if totalErrors == 0 {
			continue
		}

		// Создание обращения
		ticket := &models.Ticket{
			ID:             uuid.New().String(),
			RestaurantID:   restaurantID,
			RestaurantName: restaurantName,
			FailReason:     failReason,
			Solution:       solution,
			Category:       s.categorizeIssue(failReason),
			Status:         models.StatusNew,
			Priority:       s.determinePriority(totalErrors, lastOccurred),
			ErrorCount:     totalErrors,
			TotalErrors:    totalErrors,
			DailyErrors:    dailyErrors,
			FirstOccurred:  firstOccurred,
			LastOccurred:   lastOccurred,
		}

		if err := s.Repo.Create(ticket); err != nil {
			return fmt.Errorf("failed to create ticket: %w", err)
		}
	}

	return nil
}

// DateColumnInfo - информация о колонке с датой
type DateColumnInfo struct {
	Index int
	Date  time.Time
}

// extractDateColumns - извлечение колонок с датами
func (s *TicketService) extractDateColumns(headers []string) []DateColumnInfo {
	var dateColumns []DateColumnInfo

	for i, header := range headers {
		// Пропускаем первые 4 колонки (restaurant_id, restaurant_name, --------, fail_reason.solution)
		if i < 4 {
			continue
		}

		// Парсим дату из заголовка типа "10.12.2025 - Среда"
		parts := strings.Split(header, " - ")
		if len(parts) < 1 {
			continue
		}

		dateStr := strings.TrimSpace(parts[0])
		date, err := time.Parse("02.01.2006", dateStr)
		if err != nil {
			continue
		}

		dateColumns = append(dateColumns, DateColumnInfo{
			Index: i,
			Date:  date,
		})
	}

	return dateColumns
}

// parseErrorCount - парсинг количества ошибок
func (s *TicketService) parseErrorCount(countStr string) int {
	countStr = strings.TrimSpace(countStr)
	if countStr == "" || countStr == "0" {
		return 0
	}

	count, err := strconv.Atoi(countStr)
	if err != nil {
		// Попробуем распарсить как float
		floatCount, err := strconv.ParseFloat(countStr, 64)
		if err != nil {
			return 0
		}
		return int(floatCount)
	}

	return count
}

// categorizeIssue - автоматическая категоризация проблемы
// avoidable: true = SecondLine (можно избежать - ответственность ресторана)
// avoidable: false = FirstLine (технические проблемы - не зависит от ресторана)
func (s *TicketService) categorizeIssue(failReason string) models.IssueCategory {
	reasonLower := strings.ToLower(failReason)

	// Вторая линия (avoidable: true) - ошибки которые можно избежать
	secondLinePatterns := []string{
		"only active products can be added to order",
		"product not found in pos menu",
		"attribute not found in pos menu",
		"need heal order",
		"has invalid group amount",
		"заданный аргумент находится вне диапазона допустимых значений",
		"entity not found",
		"therefore product size must be specified",
		"is excluded from menu for order",
		"cannot find fixed simple modifiers item",
		"cannot find fixed group modifiers",
		"mandatory modifier should have been added",
		"phone.phonevalue length is",
		"is bound to the template",
		"отсутствует в меню",
		"seq number converting error",
		"bad integer attribute id value",
		"unknown menu index",
		"cannot be applied to the order item",
		"отличается от цены в прейскуранте",
		"doesn't have cooking place type",
		"не подходит к блюду",
		"already exist",
		"закончилось",
		"required property 'latitude' not found",
		"invalid_body_json_format",
		"не входит в торговую группу",
		"terminalid is empty",
		"payment type .+ is deleted",
		"тип оплаты не найден",
		"запрещено давать сдачу",
		"invalid_combo_side",
		"could not find master with object",
		"is not a condiment",
		"incorrect side count",
		"mainitem.menuitemid",
		"включен в стоп лист",
		"discounttype is not active",
		"not a combo meal side item",
	}

	for _, pattern := range secondLinePatterns {
		if strings.Contains(reasonLower, pattern) {
			return models.SecondLine
		}
	}

	// По умолчанию - первая линия (avoidable: false - технические проблемы)
	return models.FirstLine
}

// determinePriority - определение приоритета
func (s *TicketService) determinePriority(errorCount int, lastOccurred time.Time) models.Priority {
	// Критический: много ошибок и недавно
	hoursAgo := time.Since(lastOccurred).Hours()
	if errorCount > 30 && hoursAgo < 24 {
		return models.PriorityCrit
	}

	// Высокий: много ошибок или очень недавно
	if errorCount > 10 || hoursAgo < 12 {
		return models.PriorityHigh
	}

	// Средний: средние значения
	if errorCount > 5 || hoursAgo < 72 {
		return models.PriorityMedium
	}

	// Низкий: все остальное
	return models.PriorityLow
}

// CreateTicket - создание нового обращения
func (s *TicketService) CreateTicket(ticket *models.Ticket) error {
	ticket.ID = uuid.New().String()
	return s.Repo.Create(ticket)
}

// UpdateTicket - обновление обращения
func (s *TicketService) UpdateTicket(ticket *models.Ticket) error {
	return s.Repo.Update(ticket)
}

// GetTicket - получение обращения по ID
func (s *TicketService) GetTicket(id string) (*models.Ticket, error) {
	return s.Repo.GetByID(id)
}

// ListTickets - получение списка обращений с фильтрацией
func (s *TicketService) ListTickets(filter *models.FilterParams) ([]*models.Ticket, error) {
	return s.Repo.List(filter)
}

// AddNote - добавление комментария
func (s *TicketService) AddNote(ticketID, author, content string) error {
	note := &models.Note{
		ID:       uuid.New().String(),
		TicketID: ticketID,
		Author:   author,
		Content:  content,
	}
	return s.Repo.AddNote(note)
}

// UpdateStatus - обновление статуса обращения
func (s *TicketService) UpdateStatus(ticketID string, status models.TicketStatus) error {
	ticket, err := s.Repo.GetByID(ticketID)
	if err != nil {
		return err
	}

	ticket.Status = status
	return s.Repo.Update(ticket)
}

// AssignTicket - назначение ответственного
func (s *TicketService) AssignTicket(ticketID, assignedTo string) error {
	ticket, err := s.Repo.GetByID(ticketID)
	if err != nil {
		return err
	}

	ticket.AssignedTo = assignedTo
	return s.Repo.Update(ticket)
}

// GetStatistics - получение статистики
func (s *TicketService) GetStatistics() *models.Statistics {
	return s.Repo.GetStatistics()
}
