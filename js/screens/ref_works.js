import { supabase } from '../api/supabase.js';

export async function renderRefWorks() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка работ...</div>';

    // Загружаем работы и подзадачи
    const { data: works, error: worksError } = await supabase.from('ref_works').select('*').order('name', { ascending: true });
    const { data: subworks, error: subError } = await supabase.from('ref_subworks').select('*').order('name', { ascending: true });

    if (worksError || subError) {
        container.innerHTML = `<div style="color: red; padding: 20px;">Ошибка: ${worksError?.message || subError?.message}</div>`;
        return;
    }

    // Группируем работы по категориям
    const grouped = {};
    if (works) {
        works.forEach(w => {
            const cat = w.category || 'Без категории';
            if (!grouped[cat]) grouped[cat] = [];
            grouped[cat].push(w);
        });
    }

    // Функция для рендера стрелки
    const renderArrow = () => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--fg-dim)" stroke-width="2" class="arrow-icon" style="transition: transform 0.3s;"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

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

    if (Object.keys(grouped).length === 0) {
        html += '<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Список пуст. Добавьте первую работу!</div>';
    } else {
        Object.keys(grouped).sort().forEach(category => {
            html += `
                <div style="margin-bottom: 10px; border: 1px solid var(--bg3); border-radius: 12px; overflow: hidden;">
                    <!-- Уровень 1: Категория -->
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
                        ${renderArrow()}
                    </div>
                    
                    <div style="display: none; background: var(--bg1); padding: 10px;">
            `;
            
            grouped[category].forEach(w => {
                // Фильтруем подзадачи для этой работы
                const workSubworks = subworks ? subworks.filter(sw => sw.work_id === w.id) : [];
                
                html += `
                    <div style="margin-bottom: 5px; border-radius: 8px; overflow: hidden;">
                        <!-- Уровень 2: Работа -->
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
                        " style="padding: 12px; background: var(--bg3); cursor: pointer; display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
                            <div style="display: flex; flex-direction: column;">
                                <span style="color: var(--fg); font-size: 14px; font-weight: 500;">${w.name}</span>
                                <span style="color: var(--fg-dim); font-size: 11px;">${w.unit}</span>
                            </div>
                            ${workSubworks.length > 0 ? renderArrow() : '<div style="width: 20px;"></div>'}
                        </div>
                        
                        <div style="display: none; padding-left: 20px;">
                            ${workSubworks.map(sw => `
                                <div style="padding: 10px; border-left: 2px solid var(--accent); margin-bottom: 5px; color: var(--fg-dim); font-size: 13px;">
                                    ${sw.name}
                                </div>
                            `).join('')}
                            <button onclick="window.addRefSubwork(${w.id})" style="background: transparent; border: 1px dashed var(--border); color: var(--fg-dim); padding: 8px; border-radius: 8px; font-size: 12px; cursor: pointer; width: 100%; margin-top: 5px;">+ Добавить подзадачу</button>
                        </div>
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

window.renderRefWorks = renderRefWorks;
window.openRefWorks = () => renderRefWorks();

window.addRefWork = async () => {
    const name = prompt('Введите название работы:');
    if (!name) return;
    const category = prompt('Введите категорию (например, Отделка):') || null;
    const unit = prompt('Введите единицу измерения (м2, шт):') || 'шт';
    const { error } = await supabase.from('ref_works').insert([{ name, category, unit }]);
    if (error) alert('Ошибка: ' + error.message);
    else renderRefWorks();
};

window.addRefSubwork = async (workId) => {
    const name = prompt('Введите название подзадачи (например, Установка маяков):');
    if (!name) return;
    const { error } = await supabase.from('ref_subworks').insert([{ work_id: workId, name }]);
    if (error) alert('Ошибка: ' + error.message);
    else renderRefWorks();
};
