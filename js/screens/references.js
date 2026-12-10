export function renderReferences() {
    const container = document.getElementById('app-content');
    if (!container) return;

    // Список справочников (пока статичный, потом подтянем из базы)
    const refs = [
        { id: 'works', name: 'Работы', icon: '🔨' },
        { id: 'materials', name: 'Материалы', icon: '📦' },
        { id: 'tools', name: 'Инструменты', icon: '🛠️' },
        { id: 'skills', name: 'Навыки', icon: '🧠' },
        { id: 'positions', name: 'Должности', icon: '👔' },
        { id: 'companies', name: 'Компании', icon: '🏢' },
        { id: 'clients', name: 'Контрагенты', icon: '👥' },
        { id: 'addresses', name: 'Адреса', icon: '📍' },
        { id: 'finances', name: 'Финансы', icon: '💰' },
    ];

    let html = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">
            <h2 style="color: var(--fg); margin-bottom: 20px;">Справочники</h2>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
    `;

    refs.forEach(ref => {
        html += `
            <div onclick="window.showStub('${ref.name}', 'refs')" style="background: var(--bg2); border: 1px solid var(--bg3); border-radius: 12px; padding: 15px; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; gap: 10px;">
                <div style="font-size: 30px;">${ref.icon}</div>
                <div style="color: var(--fg); font-size: 14px; font-weight: bold;">${ref.name}</div>
            </div>
        `;
    });

    html += `
            </div>
        </div>
    `;

    container.innerHTML = html;
    if (window.setNavActive) window.setNavActive('refs');
}

window.renderReferences = renderReferences;
