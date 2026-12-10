import { supabase } from '../api/supabase.js';

export async function renderRefWorks() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка работ...</div>';

    const { data: works, error } = await supabase.from('ref_works').select('*').order('created_at', { ascending: false });
    if (error) {
        container.innerHTML = `<div style="color: red; padding: 20px;">Ошибка: ${error.message}</div>`;
        return;
    }

    let html = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <button onclick="window.openReferences()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; display:flex; align-items:center; gap:8px;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                    Назад
                </button>
                <button onclick="window.addRefWork()" style="background: var(--accent); color: white; border: none; padding: 10px 15px; border-radius: 10px; cursor: pointer; font-weight: bold;">+ Добавить</button>
            </div>
            <h2 style="color: var(--fg); margin-bottom: 20px;">Работы</h2>
    `;

    if (!works || works.length === 0) {
        html += `<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Список пуст. Добавьте первую работу!</div>`;
    } else {
        works.forEach(w => {
            html += `
                <div style="background: var(--bg2); border-radius: 12px; padding: 15px; margin-bottom: 10px; border: 1px solid var(--bg3);">
                    <div style="color: var(--fg); font-size: 16px; font-weight: bold;">${w.name}</div>
                    <div style="color: var(--fg-dim); font-size: 12px; margin-top: 5px;">${w.category || 'Без категории'} • ${w.unit}</div>
                </div>
            `;
        });
    }
    html += `</div>`;
    container.innerHTML = html;
}

window.renderRefWorks = renderRefWorks;
window.openRefWorks = () => renderRefWorks();

// Функция добавления работы
window.addRefWork = async () => {
    const name = prompt('Введите название работы (например, Штукатурка стен):');
    if (!name) return;
    const category = prompt('Введите категорию (например, Отделка) или оставьте пустым:') || null;
    const unit = prompt('Введите единицу измерения (м2, шт, м.п.):') || 'шт';

    const { error } = await supabase.from('ref_works').insert([{ name, category, unit }]);
    if (error) alert('Ошибка: ' + error.message);
    else renderRefWorks();
};
