export function renderIncidentsBlock() {
    return `
        <div style="margin-bottom:15px;">
            <label style="font-size:13px; color:#ff453a; margin-bottom:5px; display:block;">Инциденты (пробил, сломал)</label>
            <div id="d-incidents" style="display:flex; flex-direction:column; gap:8px;"></div>
            <button onclick="window.addDIncident()" style="background:rgba(255,69,58,0.1); border:1px dashed #ff453a; padding:10px; border-radius:8px; color:#ff453a; width:100%; margin-top:8px; font-size:14px; cursor:pointer;">+ Добавить инцидент</button>
        </div>
    `;
}

export function initIncidentsBlock() {
    window.addDIncident = () => document.getElementById('d-incidents').insertAdjacentHTML('beforeend', `
        <div class="d-incident-row" style="background:rgba(255,69,58,0.05); padding:10px; border-radius:8px; border:1px solid rgba(255,69,58,0.2);">
            <input type="text" class="d-incident-text" placeholder="Что случилось?" style="width:100%; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px; margin-bottom:8px; box-sizing:border-box;">
            <div style="display:flex; gap:8px; align-items:center;">
                <input type="number" class="d-incident-cost" placeholder="Ущерб (₽)" style="flex:1; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px;">
                <button onclick="this.closest('.d-incident-row').remove()" style="background:var(--bg3); border:none; color:#ff453a; width:40px; height:40px; border-radius:8px; cursor:pointer; font-size:16px;">✕</button>
            </div>
        </div>
    `);
}

export function collectIncidents() {
    const incidents = [];
    document.querySelectorAll('.d-incident-row').forEach(row => {
        const txt = row.querySelector('.d-incident-text').value.trim();
        if (txt) incidents.push({ description: txt, cost: parseFloat(row.querySelector('.d-incident-cost').value) || 0 });
    });
    return incidents;
}
