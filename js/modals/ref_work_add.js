import { supabase } from '../api/supabase.js';

export async function openRefWorkAddModal(onSuccess) {
    // Загружаем работы и уникальные категории
    const { data: works } = await supabase.from('ref_works').select('id, name, category');
    
    let categories = new Set();
    if (works) {
        works.forEach(w => { if (w.category) categories.add(w.category); });
    }
    const categoryOptions = Array.from(categories).map(c => `<option value="${c}">${c}</option>`).join('');

    const overlay = document.createElement('div');
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.8); z-index: 999999; display: flex; align-items: center; justify-content: center; padding: 10px; box-sizing: border-box;';

    const modal = document.createElement('div');
    modal.style.cssText = 'width: 90%; max-width: 360px; max-height: 80vh; background: var(--bg2); border-radius: 16px; padding: 16px; border: 1px solid var(--border); display: flex; flex-direction: column; box-sizing: border-box; overflow-y: auto;';

    let parentOptions = '';
    if (works) {
        works.forEach(w => {
            parentOptions += `<option value="${w.id}">${w.name}</option>`;
        });
    }

    modal.innerHTML = `
        <h3 style="margin: 0 0 15px 0; color: var(--fg);">Добавить в справочник</h3>
        
        <div style="margin-bottom: 15px;">
            <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Что добавляем?</label>
            <select id="ref-type" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg); box-sizing: border-box;">
                <option value="work">Работу (вид работ)</option>
                <option value="subwork">Подзадачу (этап)</option>
            </select>
        </div>

        <div id="parent-work-container" style="display: none; margin-bottom: 15px;">
            <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">К какой работе относится?</label>
            <select id="ref-parent-id" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg); box-sizing: border-box;">
                ${parentOptions}
            </select>
        </div>

        <div style="margin-bottom: 15px;">
            <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Название *</label>
            <input type="text" id="ref-name" placeholder="Например: Штукатурка стен" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg); box-sizing: border-box;">
        </div>

        <div id="category-container" style="margin-bottom: 15px;">
            <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Категория</label>
            <input type="text" id="ref-category" list="category-list" placeholder="Выберите или введите новую" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg); box-sizing: border-box;">
            <datalist id="category-list">
                ${categoryOptions}
            </datalist>
        </div>

        <div id="unit-container" style="margin-bottom: 15px;">
            <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Единица измерения</label>
            <input type="text" id="ref-unit" placeholder="Например: м2, шт" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg); box-sizing: border-box;">
        </div>

        <div style="display: flex; gap: 10px; margin-top: 10px;">
            <button id="ref-cancel-btn" style="flex: 1; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 8px; cursor: pointer;">Отмена</button>
            <button id="ref-save-btn" style="flex: 1; padding: 12px; background: var(--accent); color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold;">Сохранить</button>
        </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const typeSelect = document.getElementById('ref-type');
    typeSelect.onchange = (e) => {
        const isSubwork = e.target.value === 'subwork';
        document.getElementById('parent-work-container').style.display = isSubwork ? 'block' : 'none';
        document.getElementById('category-container').style.display = isSubwork ? 'none' : 'block';
        document.getElementById('unit-container').style.display = isSubwork ? 'none' : 'block';
    };

    document.getElementById('ref-cancel-btn').onclick = () => overlay.remove();

    document.getElementById('ref-save-btn').onclick = async () => {
        const type = typeSelect.value;
        const name = document.getElementById('ref-name').value.trim();
        
        if (!name) { alert('Введите название'); return; }

        try {
            if (type === 'work') {
                const category = document.getElementById('ref-category').value.trim() || null;
                const unit = document.getElementById('ref-unit').value.trim() || 'шт';
                const { error } = await supabase.from('ref_works').insert([{ name, category, unit }]);
                if (error) throw error;
            } else {
                const workId = document.getElementById('ref-parent-id').value;
                if (!workId) { alert('Выберите работу'); return; }
                const { error } = await supabase.from('ref_subworks').insert([{ work_id: workId, name }]);
                if (error) throw error;
            }
            
            overlay.remove();
            if (onSuccess) onSuccess();
        } catch (e) {
            alert('Ошибка сохранения: ' + e.message);
        }
    };
}

// Привязываем функцию к глобальному объекту window, чтобы onclick ее видел
window.openRefWorkAddModal = openRefWorkAddModal;
