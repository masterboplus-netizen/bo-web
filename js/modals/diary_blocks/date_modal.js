export function openDateModal(currentDate, onSave) {
    const overlay = document.createElement('div');
    overlay.style = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.8); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px;';
    
    // Простой и красивый календарь на текущий месяц
    const today = new Date(currentDate || new Date());
    const year = today.getFullYear();
    const month = today.getMonth();
    
    // Генерируем дни месяца (упрощенно, без сложной логики сетки)
    let daysHtml = '';
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let i = 1; i <= daysInMonth; i++) {
        const isSelected = i === today.getDate();
        daysHtml += `<div onclick="window.selectDay(${i})" style="padding:10px; text-align:center; border-radius:8px; cursor:pointer; background:${isSelected ? 'var(--accent)' : 'var(--bg3)'}; color:${isSelected ? 'white' : 'var(--fg)'};">${i}</div>`;
    }

    overlay.innerHTML = `
        <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; width:100%; max-width:340px; padding:20px;">
            <h3 style="margin-top:0; color:var(--fg); margin-bottom:15px;">Выберите дату</h3>
            <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:5px; margin-bottom:20px;">
                ${daysHtml}
            </div>
            <div style="display:flex; justify-content:flex-end;">
                <button onclick="this.closest('div').parentElement.remove()" style="padding:10px 15px; background:transparent; color:var(--fg); border:none; cursor:pointer;">Отмена</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    window.selectDay = (day) => {
        const selected = new Date(year, month, day);
        onSave(selected.toISOString().split('T')[0]);
        overlay.remove();
    };
}
