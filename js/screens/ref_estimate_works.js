import { supabase } from '../api/supabase.js';

export async function renderRefEstimateWorks() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка сметных работ...</div>';

    const { data: works, error } = await supabase.from('ref_estimate_works').select('*').order('category', { ascending: true });
    
    if (error) {
        container.innerHTML = `<div style="color: red; padding: 20px;">Ошибка: ${error.message}</div>`;
        return;
    }

    // Группируем по категориям
    const grouped = {};
    if (works) {
        works.forEach(w => {
            const cat = w.category || 'Без категории';
            if (!grouped[cat]) grouped[cat] = [];
            grouped[cat].push(w);
        });
    }

    let html = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <button onclick="window.openReferences()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; display:flex; align-items:center; gap:8px;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                    Назад
                </button>
            </div>
            <h2 style="color: var(--fg); margin-bottom: 20px;">Сметные работы (ФЕР/ОКПД2)</h2>
    `;

    if (Object.keys(grouped).length === 0) {
        html += '<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Список пуст.</div>';
    } else {
        Object.keys(grouped).sort().forEach(category => {
            html += `
                <div style="margin-bottom: 10px; border: 1px solid var(--bg3); border-radius: 12px; overflow: hidden;">
                    <div onclick="
                        const content = this.nextElementSibling;
                        const arrow = this.querySelector('.arrow-icon');
                        if (content.style.display === 'none') {
                            content.style.display = 'block';
                            arrow.style.transform = 'rotate(180deg)';
                        } else {
                            content.style.display = 'none';
                            arrow.style.transform = 'rotate(0deg)';
                        }
                    " style="background: var(--bg2); padding: 15px; cursor: pointer; display: flex; justify-content: space-between; align-items: center;">
                        <span style="color: var(--fg); font-weight: bold; font-size: 16px;">${category}</span>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--fg-dim)" stroke-width="2" class="arrow-icon" style="transition: transform 0.3s; transform: rotate(0deg);"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    </div>
                    <div style="display: none; background: var(--bg1); padding: 10px;">
            `;
            
            grouped[category].forEach(w => {
                html += `
                    <div style="padding: 10px; border-bottom: 1px solid var(--bg3);">
                        <div style="color: var(--fg); font-size: 14px;">${w.name}</div>
                        <div style="color: var(--fg-dim); font-size: 11px;">Код: ${w.code || '-'} • ${w.unit || '-'}</div>
                    </div>
                `;
            });

            html += `
                    </div>
                </div>
            `;
        });
    }

    html += '</div>';
    container.innerHTML = html;
}

window.renderRefEstimateWorks = renderRefEstimateWorks;
window.openRefEstimateWorks = () => renderRefEstimateWorks();
