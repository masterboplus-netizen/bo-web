// Единая утилита для работы с датой и временем
// Используем время из базы (UTC), а показываем в местном формате

export function formatDate(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    // Формат: 11 декабря, 14:30
    return date.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

export function formatTime(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    // Формат: 14:30
    return date.toLocaleString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function formatShortDate(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    // Формат: 11.12.2026
    return date.toLocaleDateString('ru-RU');
}
