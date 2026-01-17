import type { Statistics } from '../types/ticket';

interface StatsGridProps {
  statistics: Statistics;
}

export function StatsGrid({ statistics }: StatsGridProps) {
  return (
    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-value">{statistics.total_tickets}</div>
        <div className="stat-label">Всего обращений</div>
      </div>
      <div className="stat-card stat-new">
        <div className="stat-value">{statistics.new_tickets}</div>
        <div className="stat-label">Новые</div>
      </div>
      <div className="stat-card stat-progress">
        <div className="stat-value">{statistics.in_progress_tickets}</div>
        <div className="stat-label">В работе</div>
      </div>
      <div className="stat-card stat-resolved">
        <div className="stat-value">{statistics.resolved_tickets}</div>
        <div className="stat-label">Решено</div>
      </div>
    </div>
  );
}
