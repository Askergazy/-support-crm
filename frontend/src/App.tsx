import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFilters } from './hooks/useFilters';
import { useTickets, useStatistics } from './hooks/useTickets';
import { FilterBar } from './components/FilterBar';
import { StatsGrid } from './components/StatsGrid';
import { TicketTable } from './components/TicketTable';
import { TicketDetailModal } from './components/TicketDetailModal';
import { ImportExcelModal, GoogleSheetsModal } from './components/ImportModals';
import { SelectionPanel } from './components/SelectionPanel';
import './App.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      refetchOnWindowFocus: false,
    },
  },
});

function AppContent() {
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showGoogleSheetsModal, setShowGoogleSheetsModal] = useState(false);
  const [selectedTickets, setSelectedTickets] = useState<Set<string>>(new Set());

  const { filters, sortBy, sortOrder, updateFilter, handleSort, clearFilters, getFilterParams } =
    useFilters();
  const { data: tickets = [], isLoading } = useTickets(getFilterParams());
  const { data: statistics } = useStatistics();

  const handleToggleSelect = (id: string) => {
    setSelectedTickets((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleToggleSelectAll = () => {
    if (tickets.every((t) => selectedTickets.has(t.id))) {
      setSelectedTickets(new Set());
    } else {
      setSelectedTickets(new Set(tickets.map((t) => t.id)));
    }
  };

  const handleClearSelection = () => {
    setSelectedTickets(new Set());
  };

  return (
    <div className="container">
      <header className="header">
        <h1>Kwaaka Support CRM</h1>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => setShowGoogleSheetsModal(true)}>
            Google Sheets
          </button>
          <button className="btn btn-secondary" onClick={() => setShowImportModal(true)}>
            Import Excel
          </button>
        </div>
      </header>

      {statistics && <StatsGrid statistics={statistics} />}

      <FilterBar filters={filters} onFilterChange={updateFilter} onClear={clearFilters} />

      <SelectionPanel
        selectedTickets={selectedTickets}
        tickets={tickets}
        onClearSelection={handleClearSelection}
      />

      <TicketTable
        tickets={tickets}
        isLoading={isLoading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        onTicketClick={setSelectedTicketId}
        selectedTickets={selectedTickets}
        onToggleSelect={handleToggleSelect}
        onToggleSelectAll={handleToggleSelectAll}
      />

      {selectedTicketId && (
        <TicketDetailModal ticketId={selectedTicketId} onClose={() => setSelectedTicketId(null)} />
      )}

      {showImportModal && <ImportExcelModal onClose={() => setShowImportModal(false)} />}

      {showGoogleSheetsModal && (
        <GoogleSheetsModal onClose={() => setShowGoogleSheetsModal(false)} />
      )}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}

export default App;
