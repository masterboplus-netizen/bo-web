export function getTodayString() {
    const now = new Date();
    const optionsDate = { day: 'numeric', month: 'long', year: 'numeric' };
    let dateStr = now.toLocaleDateString('ru-RU', optionsDate);
    const optionsDay = { weekday: 'long' };
    let dayStr = now.toLocaleDateString('ru-RU', optionsDay);
    dayStr = dayStr.charAt(0).toUpperCase() + dayStr.slice(1);
    const optionsTime = { hour: '2-digit', minute: '2-digit' };
    let timeStr = now.toLocaleTimeString('ru-RU', optionsTime);
    return `Сегодня, ${dateStr}<br>${dayStr} • ${timeStr}`;
}

export function startClock(elementId) {
    const update = () => {
        const el = document.getElementById(elementId);
        if (el) el.innerHTML = getTodayString();
    };
    update();
    setInterval(update, 60000); 
}
