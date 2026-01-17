import type { FilterParams } from '../types/ticket';

interface FilterBarProps {
  filters: FilterParams;
  onFilterChange: (key: keyof FilterParams, value: string) => void;
  onClear: () => void;
}

export function FilterBar({ filters, onFilterChange, onClear }: FilterBarProps) {
  return (
    <div className="filters">
      <div className="filter-group">
        <label>Категория:</label>
        <select
          value={filters.category || ''}
          onChange={(e) => onFilterChange('category', e.target.value)}
        >
          <option value="">Все</option>
          <option value="first_line">Первая линия</option>
          <option value="second_line">Вторая линия</option>
        </select>
      </div>

      <div className="filter-group">
        <label>Статус:</label>
        <select
          value={filters.status || ''}
          onChange={(e) => onFilterChange('status', e.target.value)}
        >
          <option value="">Все</option>
          <option value="new">Новое</option>
          <option value="in_progress">В работе</option>
          <option value="waiting">Ожидание</option>
          <option value="resolved">Решено</option>
          <option value="closed">Закрыто</option>
        </select>
      </div>

      <div className="filter-group">
        <label>Приоритет:</label>
        <select
          value={filters.priority || ''}
          onChange={(e) => onFilterChange('priority', e.target.value)}
        >
          <option value="">Все</option>
          <option value="critical">Критический</option>
          <option value="high">Высокий</option>
          <option value="medium">Средний</option>
          <option value="low">Низкий</option>
        </select>
      </div>

      <div className="filter-group">
        <label>Дата от:</label>
        <input
          type="date"
          value={filters.date_from || ''}
          onChange={(e) => onFilterChange('date_from', e.target.value)}
        />
      </div>

      <div className="filter-group">
        <label>Дата до:</label>
        <input
          type="date"
          value={filters.date_to || ''}
          onChange={(e) => onFilterChange('date_to', e.target.value)}
        />
      </div>

      <div className="filter-group search-group">
        <label>Ресторан:</label>
        <input
          type="text"
          placeholder="Название ресторана..."
          value={filters.restaurant || ''}
          onChange={(e) => onFilterChange('restaurant', e.target.value)}
        />
      </div>

      <div className="filter-group search-group">
        <label>Ошибка:</label>
        <input
          type="text"
          placeholder="Причина ошибки..."
          value={filters.fail_reason || ''}
          onChange={(e) => onFilterChange('fail_reason', e.target.value)}
        />
      </div>

      <button className="btn btn-secondary" onClick={onClear}>
        Очистить фильтры
      </button>
    </div>
  );
}
