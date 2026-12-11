export function getTodayString() {
    const now = new Date();
    
    // Дата: "11 декабря 2026 г."
    const optionsDate = { day: 'numeric', month: 'long', year: 'numeric' };
    let dateStr = now.toLocaleDateString('ru-RU', optionsDate);
    
    // День недели: "Пятница"
    const optionsDay = { weekday: 'long' };
    let dayStr = now.toLocaleDateString('ru-RU', optionsDay);
    dayStr = dayStr.charAt(0).toUpperCase() + dayStr.slice(1);

    // Время: "21:55"
    const optionsTime = { hour: '2-digit', minute: '2-digit' };
    let timeStr = now.toLocaleTimeString('ru-RU', optionsTime);

    return `Сегодня, ${dateStr}<br>${dayStr} • ${timeStr}`;
}

// Функция для запуска живых часов на главной
export function startClock(elementId) {
    const update = () => {
        const el = document.getElementById(elementId);
        if (el) el.innerHTML = getTodayString();
        else clearInterval(intervalId); // Останавливаем, если элемент удален
    };
    update();
    const intervalId = setInterval(update, 1000 * 10); // Обновляем каждые 10 секунд (чтобы не жрало батарею)
}
