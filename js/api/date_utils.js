export function getTodayString() {
    const now = new Date();
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    const dateStr = now.toLocaleDateString('ru-RU', options);
    const dayStr = now.toLocaleDateString('ru-RU', { weekday: 'long' });
    return `${dateStr}\n${dayStr.charAt(0).toUpperCase() + dayStr.slice(1)}`;
}
