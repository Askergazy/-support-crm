import { useState } from 'react';
import { useTicketDetail, useUpdateStatus, useAssignTicket, useAddNote } from '../hooks/useTickets';

interface TicketDetailModalProps {
  ticketId: string;
  onClose: () => void;
}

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

export function TicketDetailModal({ ticketId, onClose }: TicketDetailModalProps) {
  const { data: ticket, isLoading } = useTicketDetail(ticketId);
  const updateStatus = useUpdateStatus();
  const assignTicket = useAssignTicket();
  const addNote = useAddNote();

  const [newStatus, setNewStatus] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('');
  const [noteContent, setNoteContent] = useState('');

  const handleUpdateStatus = () => {
    if (newStatus) {
      updateStatus.mutate({ id: ticketId, status: newStatus });
    }
  };

  const handleAssign = () => {
    if (assignedTo) {
      assignTicket.mutate({ id: ticketId, assigned_to: assignedTo });
      setAssignedTo('');
    }
  };

  const handleAddNote = () => {
    if (noteAuthor && noteContent) {
      addNote.mutate({ id: ticketId, author: noteAuthor, content: noteContent });
      setNoteContent('');
    }
  };

  if (isLoading || !ticket) {
    return (
      <div className="modal" style={{ display: 'flex' }}>
        <div className="modal-content">
          <span className="close" onClick={onClose}>
            &times;
          </span>
          <p>Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="modal" style={{ display: 'flex' }}>
      <div className="modal-content">
        <span className="close" onClick={onClose}>
          &times;
        </span>

        <h2>{ticket.restaurant_name}</h2>

        <div className="ticket-info">
          <p>
            <strong>ID:</strong> {ticket.id}
          </p>
          <p>
            <strong>Restaurant ID:</strong> {ticket.restaurant_id}
          </p>
          <p>
            <strong>Причина ошибки:</strong> {ticket.fail_reason}
          </p>
          <p>
            <strong>Решение:</strong> {ticket.solution || '-'}
          </p>
          <p>
            <strong>Категория:</strong> {ticket.category}
          </p>
          <p>
            <strong>Статус:</strong> {ticket.status}
          </p>
          <p>
            <strong>Приоритет:</strong> {ticket.priority}
          </p>
          <p>
            <strong>Количество ошибок:</strong> {ticket.error_count}
          </p>
          <p>
            <strong>Ответственный:</strong> {ticket.assigned_to || 'Не назначен'}
          </p>
          <p>
            <strong>Первая ошибка:</strong> {formatDate(ticket.first_occurred)}
          </p>
          <p>
            <strong>Последняя ошибка:</strong> {formatDate(ticket.last_occurred)}
          </p>
        </div>

        <hr />

        <div className="status-section">
          <h3>Изменить статус</h3>
          <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
            <option value="">Выберите статус</option>
            <option value="new">Новое</option>
            <option value="in_progress">В работе</option>
            <option value="waiting">Ожидание</option>
            <option value="resolved">Решено</option>
            <option value="closed">Закрыто</option>
          </select>
          <button className="btn btn-primary" onClick={handleUpdateStatus} disabled={!newStatus}>
            Обновить статус
          </button>
        </div>

        <div className="assign-section">
          <h3>Назначить ответственного</h3>
          <input
            type="text"
            placeholder="Имя ответственного"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
          />
          <button className="btn btn-primary" onClick={handleAssign} disabled={!assignedTo}>
            Назначить
          </button>
        </div>

        <hr />

        <div className="notes-section">
          <h3>Комментарии</h3>
          {ticket.notes && ticket.notes.length > 0 ? (
            <ul className="notes-list">
              {ticket.notes.map((note) => (
                <li key={note.id} className="note-item">
                  <strong>{note.author}</strong> ({formatDate(note.created_at)}):
                  <p>{note.content}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>Нет комментариев</p>
          )}

          <h4>Добавить комментарий</h4>
          <input
            type="text"
            placeholder="Автор"
            value={noteAuthor}
            onChange={(e) => setNoteAuthor(e.target.value)}
          />
          <textarea
            placeholder="Комментарий"
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            rows={3}
          />
          <button
            className="btn btn-primary"
            onClick={handleAddNote}
            disabled={!noteAuthor || !noteContent}
          >
            Добавить
          </button>
        </div>
      </div>
    </div>
  );
}
