import type { Ticket, SortOrder } from '../types/ticket';

interface TicketTableProps {
  tickets: Ticket[];
  isLoading: boolean;
  sortBy: string;
  sortOrder: SortOrder;
  onSort: (column: string) => void;
  onTicketClick: (id: string) => void;
  selectedTickets: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
}

const getCategoryBadge = (category: string) => {
  const badges: Record<string, string> = {
    first_line: '<span class="badge badge-blue">Первая линия</span>',
    second_line: '<span class="badge badge-purple">Вторая линия</span>',
    iiko_error: '<span class="badge badge-orange">iiko</span>',
  };
  return badges[category] || category;
};

const getStatusBadge = (status: string) => {
  const badges: Record<string, string> = {
    new: '<span class="badge badge-gray">Новое</span>',
    in_progress: '<span class="badge badge-blue">В работе</span>',
    waiting: '<span class="badge badge-yellow">Ожидание</span>',
    resolved: '<span class="badge badge-green">Решено</span>',
    closed: '<span class="badge badge-dark">Закрыто</span>',
  };
  return badges[status] || status;
};

const getPriorityBadge = (priority: string) => {
  const badges: Record<string, string> = {
    low: '<span class="badge badge-gray">Низкий</span>',
    medium: '<span class="badge badge-yellow">Средний</span>',
    high: '<span class="badge badge-orange">Высокий</span>',
    critical: '<span class="badge badge-red">Критический</span>',
  };
  return badges[priority] || priority;
};

const formatDate = (dateString: string) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export function TicketTable({
  tickets,
  isLoading,
  sortBy,
  sortOrder,
  onSort,
  onTicketClick,
  selectedTickets,
  onToggleSelect,
  onToggleSelectAll,
}: TicketTableProps) {
  const getSortIndicator = (column: string) => {
    if (sortBy !== column) return '';
    return sortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  const allSelected = tickets.length > 0 && tickets.every((t) => selectedTickets.has(t.id));
  const someSelected = tickets.some((t) => selectedTickets.has(t.id)) && !allSelected;

  if (isLoading) {
    return (
      <div className="table-container">
        <table className="tickets-table">
          <tbody>
            <tr>
              <td colSpan={10} className="loading">
                Загрузка данных...
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="tickets-table">
        <thead>
          <tr>
            <th style={{ width: 40 }}>
              <input
                type="checkbox"
                checked={allSelected}
                ref={(el) => {
                  if (el) el.indeterminate = someSelected;
                }}
                onChange={onToggleSelectAll}
              />
            </th>
            <th>ID</th>
            <th className="sortable" onClick={() => onSort('restaurant_name')}>
              Ресторан{getSortIndicator('restaurant_name')}
            </th>
            <th>Причина ошибки</th>
            <th className="sortable" onClick={() => onSort('category')}>
              Категория{getSortIndicator('category')}
            </th>
            <th className="sortable" onClick={() => onSort('status')}>
              Статус{getSortIndicator('status')}
            </th>
            <th className="sortable" onClick={() => onSort('priority')}>
              Приоритет{getSortIndicator('priority')}
            </th>
            <th className="sortable" onClick={() => onSort('error_count')}>
              Кол-во ошибок{getSortIndicator('error_count')}
            </th>
            <th className="sortable" onClick={() => onSort('last_occurred')}>
              Последняя ошибка{getSortIndicator('last_occurred')}
            </th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {tickets.length === 0 ? (
            <tr>
              <td colSpan={10} className="loading">
                Нет данных
              </td>
            </tr>
          ) : (
            tickets.map((ticket) => (
              <tr
                key={ticket.id}
                onClick={() => onTicketClick(ticket.id)}
                style={{ cursor: 'pointer' }}
                className={selectedTickets.has(ticket.id) ? 'selected-row' : ''}
              >
                <td onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedTickets.has(ticket.id)}
                    onChange={() => onToggleSelect(ticket.id)}
                  />
                </td>
                <td>{ticket.id.slice(0, 8)}...</td>
                <td>{ticket.restaurant_name}</td>
                <td>{ticket.fail_reason}</td>
                <td dangerouslySetInnerHTML={{ __html: getCategoryBadge(ticket.category) }} />
                <td dangerouslySetInnerHTML={{ __html: getStatusBadge(ticket.status) }} />
                <td dangerouslySetInnerHTML={{ __html: getPriorityBadge(ticket.priority) }} />
                <td>{ticket.error_count}</td>
                <td>{formatDate(ticket.last_occurred)}</td>
                <td>
                  <button
                    className="btn btn-small"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTicketClick(ticket.id);
                    }}
                  >
                    Открыть
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
