export function renderReferences() {
    const container = document.getElementById('app-content');
    if (!container) return;

    const refs = [
        { id: 'estimate_works', name: 'Сметные работы', svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>' },
        { id: 'works', name: 'Работы', svg: '<path d=\"M14 4l4 4-9 9H5v-4l9-9z\"/><path d=\"M12 6l2-2 4 4-2 2\"/>' },
        { id: 'subworks', name: 'Этапы работ', svg: '<path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>' },
            { id: 'materials', name: 'Материалы', svg: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>' },
        { id: 'tools', name: 'Инструменты', svg: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>' },
        { id: 'skills', name: 'Навыки', svg: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"/><path d="M12 6v6l4 2"/>' },
        { id: 'positions', name: 'Должности', svg: '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>' },
        { id: 'companies', name: 'Компании', svg: '<rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="9" y1="22" x2="9" y2="2"/><line x1="15" y1="22" x2="15" y2="2"/><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>' },
        { id: 'clients', name: 'Контрагенты', svg: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
        { id: 'addresses', name: 'Адреса', svg: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>' },
        { id: 'finances', name: 'Финансы', svg: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>' },
        { id: 'material_consumption', name: 'Расход материала', svg: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>' },

    ];

    let html = '<div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">';
    html += '<h2 style="color: var(--fg); margin-bottom: 20px;">Справочники</h2>';
    html += '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">';

    refs.forEach(ref => {
        let clickAction = "window.showStub('" + ref.name + "', 'refs')";
        if (ref.id === 'works') clickAction = "window.openRefWorks()";
        if (ref.id === 'estimate_works') clickAction = "window.openRefEstimateWorks()";
            if (ref.id === 'subworks') clickAction = "window.openRefSubworks()";
            if (ref.id === 'material_consumption') clickAction = "window.openRefMaterialConsumption()";

        html += '<div onclick="' + clickAction + '" style="background: var(--bg2); border: 1px solid var(--bg3); border-radius: 12px; padding: 15px; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; gap: 10px;">';
        html += '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--fg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ref.svg + '</svg>';
        html += '<div style="color: var(--fg); font-size: 14px; font-weight: bold; text-align: center; line-height: 1.15;">' + ref.name + '</div>';
        html += '</div>';
    });

    html += '</div></div>';
    container.innerHTML = html;
    if (window.setNavActive) window.setNavActive('refs');
}

window.renderReferences = renderReferences;

window.openRefSubworks = async function() {
    if (window.saveCurrentScreen) window.saveCurrentScreen('ref_subworks');
    if (window.setNavActive) window.setNavActive('refs');
    try {
        const mod = await import('./ref_subworks.js');
        if (mod && mod.renderRefSubworks) mod.renderRefSubworks();
    } catch(e) {
        alert('Ошибка загрузки этапов: ' + e.message);
    }
};
