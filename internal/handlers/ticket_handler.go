package handlers

import (
	"encoding/json"
	"io"
	"net/http"
	"os"
	"support-crm/internal/models"
	"support-crm/internal/service"
	"time"

	"github.com/gorilla/mux"
)

// TicketHandler - обработчик HTTP запросов
type TicketHandler struct {
	service       *service.TicketService
	googleService *service.GoogleSheetsService
}

// NewTicketHandler - создание нового обработчика
func NewTicketHandler(ticketService *service.TicketService, googleService *service.GoogleSheetsService) *TicketHandler {
	return &TicketHandler{
		service:       ticketService,
		googleService: googleService,
	}
}

// GetStatistics - получение статистики
func (h *TicketHandler) GetStatistics(w http.ResponseWriter, r *http.Request) {
	stats := h.service.GetStatistics()
	respondJSON(w, http.StatusOK, stats)
}

// ListTickets - получение списка обращений
func (h *TicketHandler) ListTickets(w http.ResponseWriter, r *http.Request) {
	// Парсинг параметров фильтрации
	filter := &models.FilterParams{
		Category:    models.IssueCategory(r.URL.Query().Get("category")),
		Status:      models.TicketStatus(r.URL.Query().Get("status")),
		Priority:    models.Priority(r.URL.Query().Get("priority")),
		Restaurant:  r.URL.Query().Get("restaurant"),
		FailReason:  r.URL.Query().Get("fail_reason"),
		AssignedTo:  r.URL.Query().Get("assigned_to"),
		SearchQuery: r.URL.Query().Get("search"),
		SortBy:      r.URL.Query().Get("sort_by"),
		SortOrder:   models.SortOrder(r.URL.Query().Get("sort_order")),
	}

	// Парсинг дат
	if dateFromStr := r.URL.Query().Get("date_from"); dateFromStr != "" {
		dateFrom, err := time.Parse("2006-01-02", dateFromStr)
		if err == nil {
			filter.DateFrom = &dateFrom
		}
	}

	if dateToStr := r.URL.Query().Get("date_to"); dateToStr != "" {
		dateTo, err := time.Parse("2006-01-02", dateToStr)
		if err == nil {
			filter.DateTo = &dateTo
		}
	}

	tickets, err := h.service.ListTickets(filter)
	if err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, tickets)
}

// GetTicket - получение обращения по ID
func (h *TicketHandler) GetTicket(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	ticket, err := h.service.GetTicket(id)
	if err != nil {
		respondError(w, http.StatusNotFound, "Ticket not found")
		return
	}

	respondJSON(w, http.StatusOK, ticket)
}

// CreateTicket - создание нового обращения
func (h *TicketHandler) CreateTicket(w http.ResponseWriter, r *http.Request) {
	var ticket models.Ticket
	if err := json.NewDecoder(r.Body).Decode(&ticket); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request payload")
		return
	}

	if err := h.service.CreateTicket(&ticket); err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusCreated, ticket)
}

// UpdateTicket - обновление обращения
func (h *TicketHandler) UpdateTicket(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	var ticket models.Ticket
	if err := json.NewDecoder(r.Body).Decode(&ticket); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request payload")
		return
	}

	ticket.ID = id
	if err := h.service.UpdateTicket(&ticket); err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, ticket)
}

// UpdateStatus - обновление статуса
func (h *TicketHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	var req struct {
		Status models.TicketStatus `json:"status"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request payload")
		return
	}

	if err := h.service.UpdateStatus(id, req.Status); err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Status updated successfully"})
}

// AssignTicket - назначение ответственного
func (h *TicketHandler) AssignTicket(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	var req struct {
		AssignedTo string `json:"assigned_to"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request payload")
		return
	}

	if err := h.service.AssignTicket(id, req.AssignedTo); err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Ticket assigned successfully"})
}

// AddNote - добавление комментария
func (h *TicketHandler) AddNote(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	var req struct {
		Author  string `json:"author"`
		Content string `json:"content"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request payload")
		return
	}

	if err := h.service.AddNote(id, req.Author, req.Content); err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusCreated, map[string]string{"message": "Note added successfully"})
}

// ImportGoogleSheets - импорт данных из Google Sheets по URL
func (h *TicketHandler) ImportGoogleSheets(w http.ResponseWriter, r *http.Request) {
	var req struct {
		SheetURL string `json:"sheet_url"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request payload")
		return
	}

	if req.SheetURL == "" {
		respondError(w, http.StatusBadRequest, "sheet_url is required")
		return
	}
	
	if err := h.googleService.ImportFromGoogleSheets(req.SheetURL); err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Import from Google Sheets successful"})
}

// ImportExcel - импорт данных из Excel
func (h *TicketHandler) ImportExcel(w http.ResponseWriter, r *http.Request) {
	// Парсинг multipart form
	if err := r.ParseMultipartForm(32 << 20); err != nil { // 32 MB max
		respondError(w, http.StatusBadRequest, "Failed to parse form")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		respondError(w, http.StatusBadRequest, "Failed to get file")
		return
	}
	defer file.Close()

	// Сохранение временного файла
	tmpFile := "/tmp/" + header.Filename
	outFile, err := os.Create(tmpFile)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create temp file")
		return
	}
	defer outFile.Close()

	// Копирование загруженного файла
	if _, err := io.Copy(outFile, file); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to save file")
		return
	}

	if err := h.service.ImportFromExcel(tmpFile); err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Import successful"})
}

// Вспомогательные функции

func respondJSON(w http.ResponseWriter, status int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(payload)
}

func respondError(w http.ResponseWriter, status int, message string) {
	respondJSON(w, status, map[string]string{"error": message})
}
