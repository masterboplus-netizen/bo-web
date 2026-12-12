export function openTimeModal(currentTime, onSave) {
    const overlay = document.createElement('div');
    overlay.style = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.8); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px;';
    
    const [h, m] = (currentTime || '12:00').split(':');

    overlay.innerHTML = `
        <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; width:100%; max-width:340px; padding:20px;">
            <h3 style="margin-top:0; color:var(--fg); margin-bottom:15px;">Выберите время</h3>
            <div style="display:flex; gap:10px; justify-content:center; margin-bottom:20px;">
                <input id="time-h" type="number" min="0" max="23" value="${h}" style="width:80px; text-align:center; font-size:32px; background:var(--bg3); border:1px solid var(--border); border-radius:8px; color:var(--fg); padding:10px;">
                <span style="font-size:32px; color:var(--fg);">:</span>
                <input id="time-m" type="number" min="0" max="59" value="${m}" style="width:80px; text-align:center; font-size:32px; background:var(--bg3); border:1px solid var(--border); border-radius:8px; color:var(--fg); padding:10px;">
            </div>
            <div style="display:flex; justify-content:flex-end; gap:10px;">
                <button onclick="this.closest('div').parentElement.remove()" style="padding:10px 15px; background:transparent; color:var(--fg); border:none; cursor:pointer;">Отмена</button>
                <button onclick="window.saveTime()" style="padding:10px 15px; background:var(--accent); color:white; border:none; border-radius:8px; cursor:pointer;">ОК</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    window.saveTime = () => {
        const hh = document.getElementById('time-h').value.padStart(2, '0');
        const mm = document.getElementById('time-m').value.padStart(2, '0');
        onSave(`${hh}:${mm}`);
        overlay.remove();
    };
}
