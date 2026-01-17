package service

import (
	"encoding/csv"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"support-crm/internal/models"
	"support-crm/internal/repository"
	"time"

	"github.com/google/uuid"
)

// GoogleSheetsService - сервис для работы с Google Sheets
type GoogleSheetsService struct {
	repo          *repository.TicketRepository
	ticketService *TicketService
}

// NewGoogleSheetsService - создание нового сервиса
func NewGoogleSheetsService(repo *repository.TicketRepository, ticketService *TicketService) *GoogleSheetsService {
	return &GoogleSheetsService{
		repo:          repo,
		ticketService: ticketService,
	}
}

// ImportFromGoogleSheets - импорт данных из Google Sheets по URL
func (s *GoogleSheetsService) ImportFromGoogleSheets(sheetURL string) error {
	// Конвертируем URL в CSV export URL
	csvURL := convertToCsvExportURL(sheetURL)

	// Скачиваем CSV
	resp, err := http.Get(csvURL)
	if err != nil {
		return fmt.Errorf("failed to fetch Google Sheet: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("failed to fetch sheet: status %d", resp.StatusCode)
	}

	// Парсим CSV
	reader := csv.NewReader(resp.Body)
	reader.LazyQuotes = true
	reader.FieldsPerRecord = -1 // Разрешаем разное количество полей

	// Читаем все строки
	records, err := reader.ReadAll()
	if err != nil {
		return fmt.Errorf("failed to parse CSV: %w", err)
	}

	if len(records) < 2 {
		return fmt.Errorf("no data rows found")
	}

	headers := records[0]
	dateColumns := s.extractDateColumnsFromHeaders(headers)

	// Создаём индекс существующих тикетов по ключу (restaurant_id + fail_reason)
	existingTickets := s.buildTicketIndex()

	// Обработка каждой строки
	for i := 1; i < len(records); i++ {
		row := records[i]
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

		// Подсчет ошибок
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

		// Ключ для поиска существующего тикета
		ticketKey := s.makeTicketKey(restaurantID, failReason)

		// Проверяем, есть ли уже такой тикет
		if existingTicket, exists := existingTickets[ticketKey]; exists {
			// Обновляем существующий тикет, сохраняя статус, комментарии и assigned_to
			existingTicket.RestaurantName = restaurantName
			existingTicket.Solution = solution
			existingTicket.ErrorCount = totalErrors
			existingTicket.TotalErrors = totalErrors
			existingTicket.DailyErrors = dailyErrors
			existingTicket.FirstOccurred = firstOccurred
			existingTicket.LastOccurred = lastOccurred
			existingTicket.Priority = s.ticketService.determinePriority(totalErrors, lastOccurred)
			// Статус, Notes, AssignedTo - НЕ трогаем!

			if err := s.repo.Update(existingTicket); err != nil {
				return fmt.Errorf("failed to update ticket: %w", err)
			}
		} else {
			// Создаём новый тикет
			ticket := &models.Ticket{
				ID:             uuid.New().String(),
				RestaurantID:   restaurantID,
				RestaurantName: restaurantName,
				FailReason:     failReason,
				Solution:       solution,
				Category:       s.ticketService.categorizeIssue(failReason),
				Status:         models.StatusNew,
				Priority:       s.ticketService.determinePriority(totalErrors, lastOccurred),
				ErrorCount:     totalErrors,
				TotalErrors:    totalErrors,
				DailyErrors:    dailyErrors,
				FirstOccurred:  firstOccurred,
				LastOccurred:   lastOccurred,
			}

			if err := s.repo.Create(ticket); err != nil {
				return fmt.Errorf("failed to create ticket: %w", err)
			}
		}
	}

	return nil
}

// makeTicketKey - создание уникального ключа для тикета
func (s *GoogleSheetsService) makeTicketKey(restaurantID, failReason string) string {
	return restaurantID + "|" + failReason
}

// buildTicketIndex - создание индекса существующих тикетов
func (s *GoogleSheetsService) buildTicketIndex() map[string]*models.Ticket {
	index := make(map[string]*models.Ticket)
	tickets := s.repo.GetAll()
	for _, ticket := range tickets {
		key := s.makeTicketKey(ticket.RestaurantID, ticket.FailReason)
		index[key] = ticket
	}
	return index
}

// convertToCsvExportURL - конвертирует Google Sheets URL в CSV export URL
func convertToCsvExportURL(sheetURL string) string {
	// Извлекаем ID таблицы
	// Пример: https://docs.google.com/spreadsheets/d/SHEET_ID/edit
	parts := strings.Split(sheetURL, "/")
	var sheetID string
	for i, part := range parts {
		if part == "d" && i+1 < len(parts) {
			sheetID = parts[i+1]
			break
		}
	}

	// Формируем URL для экспорта в CSV
	return fmt.Sprintf("https://docs.google.com/spreadsheets/d/%s/export?format=csv", sheetID)
}

// extractDateColumnsFromHeaders - извлечение колонок с датами из заголовков
func (s *GoogleSheetsService) extractDateColumnsFromHeaders(headers []string) []DateColumnInfo {
	var dateColumns []DateColumnInfo

	for i, header := range headers {
		// Пропускаем первые 4 колонки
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
func (s *GoogleSheetsService) parseErrorCount(countStr string) int {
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


// SyncWithGoogleSheets - синхронизация с Google Sheets (периодическая)
func (s *GoogleSheetsService) SyncWithGoogleSheets(sheetURL string, intervalMinutes int) {
	ticker := time.NewTicker(time.Duration(intervalMinutes) * time.Minute)
	defer ticker.Stop()

	// Первая синхронизация сразу
	if err := s.ImportFromGoogleSheets(sheetURL); err != nil {
		fmt.Printf("Sync error: %v\n", err)
	} else {
		fmt.Println("Initial sync completed successfully")
	}

	// Периодическая синхронизация
	for range ticker.C {
		if err := s.ImportFromGoogleSheets(sheetURL); err != nil {
			fmt.Printf("Sync error: %v\n", err)
		} else {
			fmt.Println("Sync completed successfully")
		}
	}
}
