import { useState } from 'react';
import type { Ticket } from '../types/ticket';

interface SelectionPanelProps {
  selectedTickets: Set<string>;
  tickets: Ticket[];
  onClearSelection: () => void;
}

const MESSAGE_TEMPLATES = {
  simphony: {
    single: `Добрый день! По итогам вчерашнего дня ({date} - {dayOfWeek}) обнаружено {errorCount} неуспешных заказов с ошибкой "{failReason}", которые не были интегрированы в кассу.
Точка: {restaurantName}
Просим проверить:

Стабильность интернет-соединения
Выполнить перезапуск кассы Simphony

Необходимо принять меры для предотвращения подобных ситуаций в будущем.
С уважением,
Техническая поддержка Kwaaka`,
    multiple: `Добрый день! По итогам вчерашнего дня ({date} - {dayOfWeek}) обнаружено {totalErrors} неуспешных заказов с ошибкой "{failReason}", которые не были интегрированы в кассу.
Точки:
{restaurantsList}
Просим проверить:

Стабильность интернет-соединения
Выполнить перезапуск кассы Simphony

Необходимо принять меры для предотвращения подобных ситуаций в будущем.
С уважением,
Техническая поддержка Kwaaka`,
  },
  internet_pos: {
    single: `Добрый день! По итогам вчерашнего дня ({date} - {dayOfWeek}) обнаружено {errorCount} неуспешных заказов, которые не были интегрированы в кассу из-за проблем с интернет-соединением/обменом с POS сервером/электроснабжением кассы.
Точка: {restaurantName}
Просим проверить:

Стабильность интернет-соединения
Состояние POS сервера и обмен данными
Электроснабжение кассового оборудования

Необходимо принять меры для предотвращения подобных ситуаций в будущем.
С уважением,
Техническая поддержка Kwaaka`,
    multiple: `Добрый день! По итогам вчерашнего дня ({date} - {dayOfWeek}) обнаружено {totalErrors} неуспешных заказов, которые не были интегрированы в кассу из-за проблем с интернет-соединением/обменом с POS сервером/электроснабжением кассы.
Точки:
{restaurantsList}
Просим проверить:

Стабильность интернет-соединения
Состояние POS сервера и обмен данными
Электроснабжение кассового оборудования

Необходимо принять меры для предотвращения подобных ситуаций в будущем.
С уважением,
Техническая поддержка Kwaaka`,
  },
  default: {
    single: `Добрый день! По итогам вчерашнего дня ({date} - {dayOfWeek}) обнаружено {errorCount} неуспешных заказов с ошибкой "{failReason}", которые не были интегрированы в кассу.
Точка: {restaurantName}
Просим проверить причину ошибки и принять меры для предотвращения подобных ситуаций в будущем.
С уважением,
Техническая поддержка Kwaaka`,
    multiple: `Добрый день! По итогам вчерашнего дня ({date} - {dayOfWeek}) обнаружено {totalErrors} неуспешных заказов с ошибкой "{failReason}".
Точки:
{restaurantsList}
Просим проверить причину ошибки и принять меры для предотвращения подобных ситуаций в будущем.
С уважением,
Техническая поддержка Kwaaka`,
  },
};

function getYesterdayInfo() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const daysOfWeek = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

  const day = String(yesterday.getDate()).padStart(2, '0');
  const month = String(yesterday.getMonth() + 1).padStart(2, '0');
  const year = yesterday.getFullYear();

  return {
    date: `${day}.${month}.${year}`,
    dayOfWeek: daysOfWeek[yesterday.getDay()],
  };
}

function getTemplateType(failReason: string): 'simphony' | 'internet_pos' | 'default' {
  const lowerReason = failReason.toLowerCase();
  // Simphony касса не доступна, или любая ошибка с simphony/касса не доступна
  if (
    lowerReason.includes('simphony') ||
    lowerReason.includes('касса не доступна') ||
    lowerReason.includes('касса недоступна')
  ) {
    return 'simphony';
  }
  // Ошибки интернета/POS/электроснабжения
  if (
    lowerReason.includes('неполадкой интернета') ||
    lowerReason.includes('pos сервер') ||
    lowerReason.includes('электроснабжени') ||
    lowerReason.includes('неуспешных в кассу заказов')
  ) {
    return 'internet_pos';
  }
  return 'default';
}

function generateMessage(selectedTicketsData: Ticket[]) {
  if (selectedTicketsData.length === 0) return '';

  const { date, dayOfWeek } = getYesterdayInfo();
  const templateType = getTemplateType(selectedTicketsData[0].fail_reason);
  const templates = MESSAGE_TEMPLATES[templateType] || MESSAGE_TEMPLATES.default;

  if (selectedTicketsData.length === 1) {
    const ticket = selectedTicketsData[0];
    return templates.single
      .replace('{date}', date)
      .replace('{dayOfWeek}', dayOfWeek)
      .replace('{errorCount}', String(ticket.error_count))
      .replace('{failReason}', ticket.fail_reason)
      .replace('{restaurantName}', ticket.restaurant_name);
  } else {
    const totalErrors = selectedTicketsData.reduce((sum, t) => sum + t.error_count, 0);
    const restaurantsList = selectedTicketsData
      .map((t) => `- ${t.restaurant_name} (${t.error_count} заказов)`)
      .join('\n');

    return templates.multiple
      .replace('{date}', date)
      .replace('{dayOfWeek}', dayOfWeek)
      .replace('{totalErrors}', String(totalErrors))
      .replace('{failReason}', selectedTicketsData[0].fail_reason)
      .replace('{restaurantsList}', restaurantsList);
  }
}

export function SelectionPanel({ selectedTickets, tickets, onClearSelection }: SelectionPanelProps) {
  const [notification, setNotification] = useState<string | null>(null);

  if (selectedTickets.size === 0) {
    return null;
  }

  const selectedTicketsData = tickets.filter((t) => selectedTickets.has(t.id));

  const showNotification = (message: string) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3000);
  };

  const copyTemplate = () => {
    if (selectedTicketsData.length === 0) {
      showNotification('Выберите хотя бы один тикет');
      return;
    }

    if (selectedTicketsData.length > 1) {
      const firstReason = selectedTicketsData[0].fail_reason;
      const sameReason = selectedTicketsData.every((t) => t.fail_reason === firstReason);

      if (!sameReason) {
        showNotification('Для формирования общего шаблона выберите тикеты с одинаковой ошибкой');
        return;
      }
    }

    const message = generateMessage(selectedTicketsData);

    navigator.clipboard
      .writeText(message)
      .then(() => {
        showNotification('Шаблон скопирован в буфер обмена!');
      })
      .catch(() => {
        const textarea = document.createElement('textarea');
        textarea.value = message;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showNotification('Шаблон скопирован в буфер обмена!');
      });
  };

  return (
    <>
      <div className="selection-panel">
        <span>Выбрано: {selectedTickets.size}</span>
        <button className="btn btn-primary" onClick={copyTemplate}>
          Скопировать шаблон
        </button>
        <button className="btn btn-secondary" onClick={onClearSelection}>
          Отменить выбор
        </button>
      </div>
      {notification && <div className="copy-notification show">{notification}</div>}
    </>
  );
}