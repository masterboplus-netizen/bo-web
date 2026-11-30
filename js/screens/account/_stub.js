// Универсальный рендер заглушки раздела ЛК
export function renderStub({ title, icon, parentFn, fields }) {
    let rows = '';
    fields.forEach(f => {
        const [label, type] = f;
        rows += `
            <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:14px; margin-bottom:8px;">
                <span style="color:var(--fg); font-size:14px;">${label}</span>
                <span style="color:var(--fg-dim); font-size:12px; background:var(--bg3); padding:4px 10px; border-radius:8px;">${type}</span>
            </div>
        `;
    });

    document.getElementById('app-content').innerHTML = `
        <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
            <button onclick="window.${parentFn}()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад в Личный кабинет
            </button>
            <h2 style="color:var(--fg); margin-bottom:20px;">${icon} ${title}</h2>
            ${rows}
            <div style="margin-top:20px; padding:14px; background:var(--bg2); border:1px dashed var(--bg3); border-radius:12px; text-align:center; color:var(--fg-dim); font-size:13px;">
                ⚙️ Раздел в разработке — визуальный каркас
            </div>
        </div>
    `;
}
