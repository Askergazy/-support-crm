package main

import (
	"log"
	"net/http"
	"os"
	"strings"
	"support-crm/internal/handlers"
	"support-crm/internal/repository"
	"support-crm/internal/service"

	"github.com/gorilla/mux"
)

func main() {
	// Инициализация компонентов
	repo := repository.NewTicketRepository()
	log.Printf("Data loaded from file. Total tickets: %d", len(repo.GetAll()))

	ticketService := service.NewTicketService(repo)
	googleSheetsService := service.NewGoogleSheetsService(repo, ticketService)
	ticketHandler := handlers.NewTicketHandler(ticketService, googleSheetsService)

	// URL вашей Google таблицы
	googleSheetURL := "https://docs.google.com/spreadsheets/d/1eNhn8HD4fBKDQJx_pYl0y_8fhN17zr_7DiEQ_eaosVI/edit?gid=0#gid=0"

	// Запуск автоматической синхронизации каждые 5 минут
	go googleSheetsService.SyncWithGoogleSheets(googleSheetURL, 5)

	// Создание роутера
	r := mux.NewRouter()

	// API endpoints
	api := r.PathPrefix("/api").Subrouter()
	api.Use(corsMiddleware)

	// Statistics
	api.HandleFunc("/statistics", ticketHandler.GetStatistics).Methods("GET")

	// Tickets CRUD
	api.HandleFunc("/tickets", ticketHandler.ListTickets).Methods("GET")
	api.HandleFunc("/tickets", ticketHandler.CreateTicket).Methods("POST")
	api.HandleFunc("/tickets/{id}", ticketHandler.GetTicket).Methods("GET")
	api.HandleFunc("/tickets/{id}", ticketHandler.UpdateTicket).Methods("PUT")

	// Ticket actions
	api.HandleFunc("/tickets/{id}/status", ticketHandler.UpdateStatus).Methods("PUT")
	api.HandleFunc("/tickets/{id}/assign", ticketHandler.AssignTicket).Methods("PUT")
	api.HandleFunc("/tickets/{id}/notes", ticketHandler.AddNote).Methods("POST")

	// Import
	api.HandleFunc("/import", ticketHandler.ImportExcel).Methods("POST")
	api.HandleFunc("/import/google-sheets", ticketHandler.ImportGoogleSheets).Methods("POST")

	// React frontend (production build)
	spa := spaHandler{staticPath: "frontend/dist", indexPath: "index.html"}
	r.PathPrefix("/").Handler(spa)

	// Получаем порт из переменной окружения или используем 8080
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	// Запуск сервера
	log.Printf("Starting server on :%s", port)
	log.Println("Google Sheets auto-sync enabled (every 5 minutes)")
	log.Printf("Open http://localhost:%s in your browser", port)
	if err := http.ListenAndServe(":"+port, r); err != nil {
		log.Fatal(err)
	}
}

// spaHandler implements the http.Handler interface for serving SPA
type spaHandler struct {
	staticPath string
	indexPath  string
}

func (h spaHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	// Get the absolute path to prevent directory traversal
	path := r.URL.Path

	// Check if it's an API request (should not happen due to routing order, but safety check)
	if strings.HasPrefix(path, "/api") {
		http.NotFound(w, r)
		return
	}

	// Try to serve static file
	fullPath := h.staticPath + path
	if _, err := os.Stat(fullPath); err == nil {
		http.ServeFile(w, r, fullPath)
		return
	}

	// For all other routes, serve index.html (SPA routing)
	http.ServeFile(w, r, h.staticPath+"/"+h.indexPath)
}

// corsMiddleware - middleware для CORS
func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

// serveIndex - отдача главной страницы
func serveIndex(w http.ResponseWriter, r *http.Request) {
	http.ServeFile(w, r, "web/templates/index.html")
}
