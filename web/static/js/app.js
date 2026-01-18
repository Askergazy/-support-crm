// API Base URL
const API_BASE = '/api';

// Current tickets data
let ticketsData = [];

// Selected tickets for template generation
let selectedTickets = new Set();

// Sorting state
let currentSortBy = '';
let currentSortOrder = 'desc';

// Message templates
const MESSAGE_TEMPLATES = {
    'simphony': {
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
Техническая поддержка Kwaaka`
    },
    'internet_pos': {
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
Техническая поддержка Kwaaka`
    },
    'default': {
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
Техническая поддержка Kwaaka`
    }
};

// Load initial data
document.addEventListener('DOMContentLoaded', () => {
    loadStatistics();
    loadTickets();
});

// Load statistics
async function loadStatistics() {
    try {
        const response = await fetch(`${API_BASE}/statistics`);
        const stats = await response.json();
        
        document.getElementById('totalTickets').textContent = stats.total_tickets || 0;
        document.getElementById('newTickets').textContent = stats.new_tickets || 0;
        document.getElementById('inProgressTickets').textContent = stats.in_progress_tickets || 0;
        document.getElementById('resolvedTickets').textContent = stats.resolved_tickets || 0;
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// Load tickets with filters
async function loadTickets() {
    try {
        const filters = getFilterParams();
        const queryString = new URLSearchParams(filters).toString();
        
        const response = await fetch(`${API_BASE}/tickets?${queryString}`);
        ticketsData = await response.json();
        
        renderTicketsTable(ticketsData);
    } catch (error) {
        console.error('Error loading tickets:', error);
        document.getElementById('ticketsTableBody').innerHTML = 
            '<tr><td colspan="9" class="loading">Ошибка загрузки данных</td></tr>';
    }
}

// Get filter parameters
function getFilterParams() {
    const params = {};

    const category = document.getElementById('categoryFilter').value;
    const status = document.getElementById('statusFilter').value;
    const priority = document.getElementById('priorityFilter').value;
    const dateFrom = document.getElementById('dateFromFilter').value;
    const dateTo = document.getElementById('dateToFilter').value;
    const search = document.getElementById('searchFilter').value;

    if (category) params.category = category;
    if (status) params.status = status;
    if (priority) params.priority = priority;
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    if (search) params.search = search;

    // Add sorting parameters
    if (currentSortBy) {
        params.sort_by = currentSortBy;
        params.sort_order = currentSortOrder;
    }

    return params;
}

// Sort by column
function sortBy(column) {
    if (currentSortBy === column) {
        // Toggle sort order
        currentSortOrder = currentSortOrder === 'asc' ? 'desc' : 'asc';
    } else {
        currentSortBy = column;
        currentSortOrder = 'desc'; // Default to descending for new column
    }

    updateSortIndicators();
    loadTickets();
}

// Update sort indicators in table headers
function updateSortIndicators() {
    // Remove all existing indicators
    document.querySelectorAll('.sort-indicator').forEach(el => {
        el.textContent = '';
    });

    // Add indicator to current sorted column
    if (currentSortBy) {
        const indicator = document.querySelector(`[data-sort="${currentSortBy}"] .sort-indicator`);
        if (indicator) {
            indicator.textContent = currentSortOrder === 'asc' ? ' ▲' : ' ▼';
        }
    }
}

// Apply filters
function applyFilters() {
    loadTickets();
}

// Clear filters
function clearFilters() {
    document.getElementById('categoryFilter').value = '';
    document.getElementById('statusFilter').value = '';
    document.getElementById('priorityFilter').value = '';
    document.getElementById('dateFromFilter').value = '';
    document.getElementById('dateToFilter').value = '';
    document.getElementById('searchFilter').value = '';

    // Reset sorting
    currentSortBy = '';
    currentSortOrder = 'desc';
    updateSortIndicators();

    loadTickets();
}

// Render tickets table
function renderTicketsTable(tickets) {
    const tbody = document.getElementById('ticketsTableBody');

    if (!tickets || tickets.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="loading">Нет данных</td></tr>';
        return;
    }

    tbody.innerHTML = tickets.map(ticket => `
        <tr class="${selectedTickets.has(ticket.id) ? 'selected-row' : ''}">
            <td onclick="event.stopPropagation()">
                <input type="checkbox"
                    class="ticket-checkbox"
                    data-id="${ticket.id}"
                    ${selectedTickets.has(ticket.id) ? 'checked' : ''}
                    onchange="toggleTicketSelection('${ticket.id}')">
            </td>
            <td onclick="showTicketDetails('${ticket.id}')">${ticket.id.substring(0, 8)}...</td>
            <td onclick="showTicketDetails('${ticket.id}')"><strong>${ticket.restaurant_name}</strong></td>
            <td onclick="showTicketDetails('${ticket.id}')">${ticket.fail_reason}</td>
            <td onclick="showTicketDetails('${ticket.id}')">${getCategoryBadge(ticket.category)}</td>
            <td onclick="showTicketDetails('${ticket.id}')">${getStatusBadge(ticket.status)}</td>
            <td onclick="showTicketDetails('${ticket.id}')">${getPriorityBadge(ticket.priority)}</td>
            <td onclick="showTicketDetails('${ticket.id}')">${ticket.error_count}</td>
            <td onclick="showTicketDetails('${ticket.id}')">${formatDate(ticket.last_occurred)}</td>
            <td onclick="event.stopPropagation()">
                ${getActionButtons(ticket)}
            </td>
        </tr>
    `).join('');

    updateSelectionPanel();
}

// Get category badge
function getCategoryBadge(category) {
    const badges = {
        'first_line': '<span class="badge badge-first-line">Первая линия</span>',
        'second_line': '<span class="badge badge-second-line">Вторая линия</span>',
        'iiko_error': '<span class="badge badge-iiko">iiko ошибки</span>'
    };
    return badges[category] || category;
}

// Get status badge
function getStatusBadge(status) {
    const badges = {
        'new': '<span class="badge badge-new">Новое</span>',
        'in_progress': '<span class="badge badge-progress">В работе</span>',
        'waiting': '<span class="badge badge-waiting">Ожидание</span>',
        'resolved': '<span class="badge badge-resolved">Решено</span>',
        'closed': '<span class="badge badge-closed">Закрыто</span>'
    };
    return badges[status] || status;
}

// Get priority badge
function getPriorityBadge(priority) {
    const badges = {
        'critical': '<span class="badge badge-critical">⚠️ Критический</span>',
        'high': '<span class="badge badge-high">🔴 Высокий</span>',
        'medium': '<span class="badge badge-medium">🟡 Средний</span>',
        'low': '<span class="badge badge-low">🟢 Низкий</span>'
    };
    return badges[priority] || priority;
}

// Get action buttons
function getActionButtons(ticket) {
    let buttons = '';
    
    if (ticket.status === 'new') {
        buttons += `<button class="btn btn-sm btn-success" onclick="updateStatus('${ticket.id}', 'in_progress')">Взять в работу</button>`;
    } else if (ticket.status === 'in_progress') {
        buttons += `<button class="btn btn-sm btn-primary" onclick="updateStatus('${ticket.id}', 'resolved')">Решить</button>`;
    }
    
    return buttons;
}

// Format date
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Show ticket details
async function showTicketDetails(ticketId) {
    try {
        const response = await fetch(`${API_BASE}/tickets/${ticketId}`);
        const ticket = await response.json();
        
        const detailsHtml = `
            <div class="ticket-header">
                <h2>${ticket.restaurant_name}</h2>
                <p>${getCategoryBadge(ticket.category)} ${getStatusBadge(ticket.status)} ${getPriorityBadge(ticket.priority)}</p>
            </div>
            
            <div class="ticket-info">
                <div class="info-item">
                    <span class="info-label">ID обращения</span>
                    <span class="info-value">${ticket.id}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">ID ресторана</span>
                    <span class="info-value">${ticket.restaurant_id}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Причина ошибки</span>
                    <span class="info-value">${ticket.fail_reason}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Решение</span>
                    <span class="info-value">${ticket.solution || 'Не указано'}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Количество ошибок</span>
                    <span class="info-value">${ticket.error_count}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Ответственный</span>
                    <span class="info-value">${ticket.assigned_to || 'Не назначен'}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Первая ошибка</span>
                    <span class="info-value">${formatDate(ticket.first_occurred)}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Последняя ошибка</span>
                    <span class="info-value">${formatDate(ticket.last_occurred)}</span>
                </div>
            </div>
            
            <div class="ticket-actions">
                <select id="statusSelect" class="filter-group select">
                    <option value="new" ${ticket.status === 'new' ? 'selected' : ''}>Новое</option>
                    <option value="in_progress" ${ticket.status === 'in_progress' ? 'selected' : ''}>В работе</option>
                    <option value="waiting" ${ticket.status === 'waiting' ? 'selected' : ''}>Ожидание</option>
                    <option value="resolved" ${ticket.status === 'resolved' ? 'selected' : ''}>Решено</option>
                    <option value="closed" ${ticket.status === 'closed' ? 'selected' : ''}>Закрыто</option>
                </select>
                <button class="btn btn-primary" onclick="updateStatusModal('${ticket.id}')">Обновить статус</button>
                <input type="text" id="assignInput" placeholder="Имя ответственного" value="${ticket.assigned_to || ''}">
                <button class="btn btn-secondary" onclick="assignTicketModal('${ticket.id}')">Назначить</button>
            </div>
            
            <div class="notes-section">
                <h3>Комментарии</h3>
                <div id="notesList">
                    ${ticket.notes && ticket.notes.length > 0 ? 
                        ticket.notes.map(note => `
                            <div class="note">
                                <div class="note-header">
                                    <span class="note-author">${note.author}</span>
                                    <span class="note-time">${formatDate(note.created_at)}</span>
                                </div>
                                <div class="note-content">${note.content}</div>
                            </div>
                        `).join('') : 
                        '<p>Нет комментариев</p>'
                    }
                </div>
                
                <div class="add-note">
                    <textarea id="noteContent" placeholder="Добавить комментарий..."></textarea>
                    <input type="text" id="noteAuthor" placeholder="Ваше имя" style="margin-top: 8px; padding: 8px; width: 100%; border: 1px solid #cbd5e0; border-radius: 6px;">
                    <button class="btn btn-primary" onclick="addNote('${ticket.id}')" style="margin-top: 8px;">Добавить комментарий</button>
                </div>
            </div>
        `;
        
        document.getElementById('ticketDetails').innerHTML = detailsHtml;
        document.getElementById('ticketModal').style.display = 'block';
    } catch (error) {
        console.error('Error loading ticket details:', error);
    }
}

// Close ticket modal
function closeTicketModal() {
    document.getElementById('ticketModal').style.display = 'none';
}

// Update status from modal
async function updateStatusModal(ticketId) {
    const status = document.getElementById('statusSelect').value;
    await updateStatus(ticketId, status);
    closeTicketModal();
}

// Update status
async function updateStatus(ticketId, status) {
    try {
        await fetch(`${API_BASE}/tickets/${ticketId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        
        loadStatistics();
        loadTickets();
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Ошибка обновления статуса');
    }
}

// Assign ticket from modal
async function assignTicketModal(ticketId) {
    const assignedTo = document.getElementById('assignInput').value;
    if (!assignedTo) {
        alert('Введите имя ответственного');
        return;
    }
    
    try {
        await fetch(`${API_BASE}/tickets/${ticketId}/assign`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ assigned_to: assignedTo })
        });
        
        alert('Ответственный назначен');
        loadTickets();
        closeTicketModal();
    } catch (error) {
        console.error('Error assigning ticket:', error);
        alert('Ошибка назначения ответственного');
    }
}

// Add note
async function addNote(ticketId) {
    const content = document.getElementById('noteContent').value;
    const author = document.getElementById('noteAuthor').value;
    
    if (!content || !author) {
        alert('Заполните все поля');
        return;
    }
    
    try {
        await fetch(`${API_BASE}/tickets/${ticketId}/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ author, content })
        });
        
        document.getElementById('noteContent').value = '';
        showTicketDetails(ticketId); // Reload details
    } catch (error) {
        console.error('Error adding note:', error);
        alert('Ошибка добавления комментария');
    }
}

// Show import modal
function showImportModal() {
    document.getElementById('importModal').style.display = 'block';
}

// Close import modal
function closeImportModal() {
    document.getElementById('importModal').style.display = 'none';
}

// Show Google Sheets modal
function showGoogleSheetsModal() {
    // Предзаполняем URL вашей таблицы
    document.getElementById('sheetURL').value = 'https://docs.google.com/spreadsheets/d/1yf8uCIS9EuDG4_fzP5uXhHqK0SvqErrFbiF36F0qaxQ/edit?usp=sharing';
    document.getElementById('googleSheetsModal').style.display = 'block';
}

// Close Google Sheets modal
function closeGoogleSheetsModal() {
    document.getElementById('googleSheetsModal').style.display = 'none';
}

// Handle import
async function handleImport(event) {
    event.preventDefault();
    
    const fileInput = document.getElementById('excelFile');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Выберите файл');
        return;
    }
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
        const response = await fetch(`${API_BASE}/import`, {
            method: 'POST',
            body: formData
        });
        
        if (response.ok) {
            alert('Данные успешно импортированы');
            closeImportModal();
            loadStatistics();
            loadTickets();
        } else {
            const error = await response.json();
            alert('Ошибка импорта: ' + (error.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error importing data:', error);
        alert('Ошибка импорта');
    }
}

// Handle Google Sheets import
async function handleGoogleSheetsImport(event) {
    event.preventDefault();
    
    const sheetURL = document.getElementById('sheetURL').value;
    
    if (!sheetURL) {
        alert('Введите URL таблицы');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/import/google-sheets`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                sheet_url: sheetURL
            })
        });
        
        if (response.ok) {
            alert('Данные успешно импортированы из Google Sheets!');
            closeGoogleSheetsModal();
            loadStatistics();
            loadTickets();
        } else {
            const error = await response.json();
            alert('Ошибка импорта: ' + (error.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error importing from Google Sheets:', error);
        alert('Ошибка импорта из Google Sheets');
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    const ticketModal = document.getElementById('ticketModal');
    const importModal = document.getElementById('importModal');
    const googleSheetsModal = document.getElementById('googleSheetsModal');

    if (event.target === ticketModal) {
        closeTicketModal();
    }
    if (event.target === importModal) {
        closeImportModal();
    }
    if (event.target === googleSheetsModal) {
        closeGoogleSheetsModal();
    }
}

// ============ SELECTION AND TEMPLATE FUNCTIONS ============

// Toggle single ticket selection
function toggleTicketSelection(ticketId) {
    if (selectedTickets.has(ticketId)) {
        selectedTickets.delete(ticketId);
    } else {
        selectedTickets.add(ticketId);
    }
    updateSelectionPanel();
    updateSelectAllCheckbox();
    // Update row styling
    const row = document.querySelector(`[data-id="${ticketId}"]`)?.closest('tr');
    if (row) {
        row.classList.toggle('selected-row', selectedTickets.has(ticketId));
    }
}

// Toggle select all checkboxes
function toggleSelectAll() {
    const selectAllCheckbox = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.ticket-checkbox');

    if (selectAllCheckbox.checked) {
        // Select all visible tickets
        ticketsData.forEach(ticket => selectedTickets.add(ticket.id));
    } else {
        // Deselect all
        selectedTickets.clear();
    }

    // Update all checkboxes and row styling
    checkboxes.forEach(cb => {
        cb.checked = selectAllCheckbox.checked;
        const row = cb.closest('tr');
        if (row) {
            row.classList.toggle('selected-row', selectAllCheckbox.checked);
        }
    });

    updateSelectionPanel();
}

// Update the select all checkbox state
function updateSelectAllCheckbox() {
    const selectAllCheckbox = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.ticket-checkbox');

    if (checkboxes.length === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
        return;
    }

    const checkedCount = document.querySelectorAll('.ticket-checkbox:checked').length;

    if (checkedCount === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
    } else if (checkedCount === checkboxes.length) {
        selectAllCheckbox.checked = true;
        selectAllCheckbox.indeterminate = false;
    } else {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = true;
    }
}

// Update selection panel visibility and count
function updateSelectionPanel() {
    const panel = document.getElementById('selectionPanel');
    const countSpan = document.getElementById('selectedCount');

    if (selectedTickets.size > 0) {
        panel.style.display = 'flex';
        countSpan.textContent = `Выбрано: ${selectedTickets.size}`;
    } else {
        panel.style.display = 'none';
    }
}

// Clear all selections
function clearSelection() {
    selectedTickets.clear();
    document.querySelectorAll('.ticket-checkbox').forEach(cb => {
        cb.checked = false;
        const row = cb.closest('tr');
        if (row) {
            row.classList.remove('selected-row');
        }
    });
    document.getElementById('selectAll').checked = false;
    document.getElementById('selectAll').indeterminate = false;
    updateSelectionPanel();
}

// Get yesterday's date info
function getYesterdayInfo() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const daysOfWeek = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

    const day = String(yesterday.getDate()).padStart(2, '0');
    const month = String(yesterday.getMonth() + 1).padStart(2, '0');
    const year = yesterday.getFullYear();

    return {
        date: `${day}.${month}.${year}`,
        dayOfWeek: daysOfWeek[yesterday.getDay()]
    };
}

// Determine which template to use based on fail_reason
function getTemplateType(failReason) {
    const lowerReason = failReason.toLowerCase();
    if (lowerReason.includes('simphony') || lowerReason.includes('касса не доступна') || lowerReason.includes('касса недоступна')) {
        return 'simphony';
    }
    // Ошибки интернета/POS/электроснабжения
    if (lowerReason.includes('неполадкой интернета') || lowerReason.includes('pos сервер') || lowerReason.includes('электроснабжени') || lowerReason.includes('неуспешных в кассу заказов')) {
        return 'internet_pos';
    }
    return 'default';
}

// Generate message from template
function generateMessage(tickets) {
    if (tickets.length === 0) return '';

    const { date, dayOfWeek } = getYesterdayInfo();
    const templateType = getTemplateType(tickets[0].fail_reason);
    const templates = MESSAGE_TEMPLATES[templateType] || MESSAGE_TEMPLATES['default'];

    if (tickets.length === 1) {
        // Single ticket template
        const ticket = tickets[0];
        return templates.single
            .replace('{date}', date)
            .replace('{dayOfWeek}', dayOfWeek)
            .replace('{errorCount}', ticket.error_count)
            .replace('{failReason}', ticket.fail_reason)
            .replace('{restaurantName}', ticket.restaurant_name);
    } else {
        // Multiple tickets template
        const totalErrors = tickets.reduce((sum, t) => sum + t.error_count, 0);
        const restaurantsList = tickets.map(t => `- ${t.restaurant_name} (${t.error_count} заказов)`).join('\n');

        return templates.multiple
            .replace('{date}', date)
            .replace('{dayOfWeek}', dayOfWeek)
            .replace('{totalErrors}', totalErrors)
            .replace('{failReason}', tickets[0].fail_reason)
            .replace('{restaurantsList}', restaurantsList);
    }
}

// Copy template to clipboard
function copyTemplate() {
    if (selectedTickets.size === 0) {
        alert('Выберите хотя бы один тикет');
        return;
    }

    // Get selected tickets data
    const selectedTicketsData = ticketsData.filter(t => selectedTickets.has(t.id));

    // Check if all selected tickets have the same fail_reason (for multiple selection)
    if (selectedTicketsData.length > 1) {
        const firstReason = selectedTicketsData[0].fail_reason;
        const sameReason = selectedTicketsData.every(t => t.fail_reason === firstReason);

        if (!sameReason) {
            alert('Для формирования общего шаблона выберите тикеты с одинаковой ошибкой');
            return;
        }
    }

    const message = generateMessage(selectedTicketsData);

    // Copy to clipboard
    navigator.clipboard.writeText(message).then(() => {
        // Show success notification
        showNotification('Шаблон скопирован в буфер обмена!');
    }).catch(err => {
        console.error('Failed to copy:', err);
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = message;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showNotification('Шаблон скопирован в буфер обмена!');
    });
}

// Show notification
function showNotification(message) {
    // Remove existing notification if any
    const existingNotification = document.querySelector('.copy-notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = 'copy-notification';
    notification.textContent = message;
    document.body.appendChild(notification);

    // Trigger animation
    setTimeout(() => notification.classList.add('show'), 10);

    // Remove after 3 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}
