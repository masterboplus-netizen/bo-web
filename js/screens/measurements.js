// ===== ЭКРАН: ЗАМЕРЫ =====
export function renderMeasurements() {
    const content = document.getElementById('app-content');
    if (!content) return;

    content.innerHTML = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">
<button onclick="window.backToMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;padding:10px 0;display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:15px;">← В меню</button>
            <button onclick="window.renderMainMenu()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад на главную
            </button>
            <h2 style="color: var(--fg); margin-bottom: 20px;">Замеры</h2>
            <div style="background: var(--bg2); border: 1px solid var(--bg3); border-radius: 12px; padding: 20px; color: var(--fg-dim); text-align: center;">
                Пока нет замеров.<br>
                <span style="font-size: 13px;">Раздел готов для наполнения.</span>
            </div>
        </div>
    `;
}

window.openMeasurements = renderMeasurements;
