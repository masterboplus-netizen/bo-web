import { supabase } from '../api/supabase.js';

export async function renderRefSubworks() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка этапов...</div>';

    // Получаем этапы вместе с названием родительской работы
    const { data: subworks, error } = await supabase
        .from('ref_subworks')
        .select(`
            id,
            name,
            work_id,
            ref_works ( name )
        `)
        .order('sort_order', { ascending: true });

    if (error) {
        container.innerHTML = `<div style="color: red; padding: 20px;">Ошибка: ${error.message}</div>`;
        return;
    }

    let html = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:20px;">
                <button onclick="window.openReferences()" style="background:none; border:none; color:var(--fg-dim); font-size:20px; cursor:pointer; padding:0;">←</button>
                <h2 style="margin:0; font-size:20px; color:var(--fg);">Этапы работ</h2>
                <button onclick="window.openRefWorkAddModal(window.renderRefSubworks)" style="margin-left:auto; background:var(--accent); color:white; border:none; padding:8px 12px; border-radius:8px; font-size:14px; cursor:pointer;">+ Добавить</button>
            </div>

            <div style="display:flex; flex-direction:column; gap:10px;">
    `;

    if (!subworks || subworks.length === 0) {
        html += `<div style="text-align: center; color: var(--fg-dim); margin-top: 30px;">Этапов пока нет. Добавьте первый!</div>`;
    } else {
        // Группируем по родительской работе
        const grouped = {};
        subworks.forEach(s => {
            const parentName = s.ref_works ? s.ref_works.name : 'Без родителя';
            if (!grouped[parentName]) grouped[parentName] = [];
            grouped[parentName].push(s);
        });

        for (const [parentName, items] of Object.entries(grouped)) {
            html += `
                <div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
                    <div style="color:var(--accent); font-weight:bold; margin-bottom:10px; font-size:15px;">${parentName}</div>
                    ${items.map(item => `
                        <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid var(--bg3);">
                            <span style="color:var(--fg); font-size:14px;">${item.name}</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }
    }

    html += `</div></div>`;
    container.innerHTML = html;
}

window.renderRefSubworks = renderRefSubworks;
