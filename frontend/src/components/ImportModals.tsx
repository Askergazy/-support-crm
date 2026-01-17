import { useState, type FormEvent } from 'react';
import { useImportExcel, useImportGoogleSheets } from '../hooks/useTickets';

interface ImportExcelModalProps {
  onClose: () => void;
}

export function ImportExcelModal({ onClose }: ImportExcelModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const importExcel = useImportExcel();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (file) {
      try {
        await importExcel.mutateAsync(file);
        alert('Импорт успешен!');
        onClose();
      } catch {
        alert('Ошибка импорта');
      }
    }
  };

  return (
    <div className="modal" style={{ display: 'flex' }}>
      <div className="modal-content">
        <span className="close" onClick={onClose}>
          &times;
        </span>
        <h2>Импорт данных из Excel</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={importExcel.isPending}>
            {importExcel.isPending ? 'Загрузка...' : 'Загрузить'}
          </button>
        </form>
      </div>
    </div>
  );
}

interface GoogleSheetsModalProps {
  onClose: () => void;
}

export function GoogleSheetsModal({ onClose }: GoogleSheetsModalProps) {
  const [url, setUrl] = useState('');
  const importGoogleSheets = useImportGoogleSheets();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (url) {
      try {
        await importGoogleSheets.mutateAsync(url);
        alert('Импорт успешен!');
        onClose();
      } catch {
        alert('Ошибка импорта');
      }
    }
  };

  return (
    <div className="modal" style={{ display: 'flex' }}>
      <div className="modal-content">
        <span className="close" onClick={onClose}>
          &times;
        </span>
        <h2>Импорт из Google Sheets</h2>
        <p>Вставьте ссылку на вашу Google таблицу:</p>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="https://docs.google.com/spreadsheets/d/..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '12px',
              marginBottom: '16px',
              border: '1px solid #cbd5e0',
              borderRadius: '6px',
            }}
          />
          <p style={{ fontSize: '12px', color: '#718096', marginBottom: '16px' }}>
            Убедитесь, что таблица доступна по ссылке (настройка "Доступ" → "Всем, у кого есть
            ссылка")
          </p>
          <button type="submit" className="btn btn-primary" disabled={importGoogleSheets.isPending}>
            {importGoogleSheets.isPending ? 'Импорт...' : 'Импортировать'}
          </button>
        </form>
      </div>
    </div>
  );
}
