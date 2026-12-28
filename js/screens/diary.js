import { openMaterialIssueModal } from '../modals/material_issue.js';
import { supabase } from '../api/supabase.js';

export async function renderDiary() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка записей...</div>';

    // Получаем записи из новой таблицы, подтягивая связанные объекты
    const { data: entries, error } = await supabase
        .from('diary_entries')
        .select(`
            id,
            report_number,
            text,
            hours,
            created_at,
            objects ( id, name )
        `)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Ошибка загрузки дневника:', error);
        container.innerHTML = `<div style="color: red; padding: 20px;">Ошибка: ${error.message}</div>`;
        return;
    }

    let html = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">
            <button onclick="window.openMenu()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                В меню
            </button>
            <h2 style="color: var(--fg); margin-bottom: 20px;">Дневник работ</h2>
    `;

    if (!entries || entries.length === 0) {
        html += `<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Записей пока нет. Создайте первую!</div>`;
    } else {
        entries.forEach(entry => {
            const date = new Date(entry.created_at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
            const objectName = entry.objects ? entry.objects.name : 'Без объекта';
            const objectId = entry.objects ? entry.objects.id : null;
            
            html += `
                <div style="background: var(--bg2); border-radius: 12px; padding: 15px; margin-bottom: 15px; border: 1px solid var(--bg3); cursor:pointer;" onclick="window.openDiaryEntryDetail('${entry.id}')">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="color: var(--fg-dim); font-size: 12px;">${date}</span>
                                                    </div>
                        </div>
                        <span style="color: var(--accent); font-size: 12px; font-weight: 600;">${objectName}</span>
                    </div>
      ${entry.report_number ? `<div style="margin-bottom:10px; background:var(--bg2); border:1px solid var(--bg3); border-radius:8px; padding:6px 10px; display:inline-block;"><span style="color:var(--fg-dim); font-size:11px;">Номер записи</span><span style="color:var(--accent); font-size:14px; font-weight:600; margin-left:6px;">№ ${entry.report_number}</span></div>` : ''}
                    <div style="color: var(--fg); font-size: 15px; margin-bottom: 10px;">${entry.text}</div>
                    <div style="display: flex; gap: 10px; align-items: center;">
                        <span style="background: var(--accent); color: white; padding: 4px 10px; border-radius: 8px; font-size: 12px; font-weight: bold;">${entry.hours || 0} ч.</span>
                        ${objectId ? `<button onclick="event.stopPropagation(); window.openMaterialIssue('${objectId}')" style="background:var(--bg3); color:var(--fg); border:1px solid var(--bg3); padding:4px 10px; border-radius:8px; cursor:pointer; font-size:12px;">+ Нет материала</button>` : ''}
                    </div>
                </div>
            `;
        });
    }

    html += `</div>`;
    container.innerHTML = html;
}

window.renderDiary = renderDiary;
window.openDiary = () => {
    if (window.saveCurrentScreen) window.saveCurrentScreen('diary');
    renderDiary();
};

// Глобальный вызов для кнопки "Нет материала"
window.openMaterialIssue = (objectId) => {
    openMaterialIssueModal(objectId, () => {
        // Перезагружаем дневник после создания задачи
        if (window.renderDiary) window.renderDiary(objectId);
        else location.reload();
    });
};

// Динамический импорт экрана деталей журнала (Этап 1 — только просмотр)
if (!window.openDiaryEntryDetail) {
  window.openDiaryEntryDetail = async (id) => {
    try {
      const mod = await import('./diary_entry.js');
      if (mod && mod.openDiaryEntryDetail) await mod.openDiaryEntryDetail(id);
    } catch (e) {
      alert('Ошибка открытия записи: ' + (e && e.message ? e.message : e));
    }
  };
}
