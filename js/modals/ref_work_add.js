import { supabase } from '../api/supabase.js';

export async function openRefWorkAddModal(onSuccess) {
    const { data: works } = await supabase.from('ref_works').select('id, name').order('name');

    const modal = document.createElement('div');
    modal.id = 'ref-work-add-modal';
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 999999; display: flex; align-items: center; justify-content: center; padding: 20px;';

    let parentOptions = '';
    if (works) {
        works.forEach(w => {
            parentOptions += `<option value="${w.id}">${w.name}</option>`;
        });
    }

    modal.innerHTML = `
        <div style="background: var(--bg2); width: 90%; max-width: 380px; margin: 0 auto; border-radius: 20px; padding: 20px; box-sizing: border-box; display: flex; flex-direction: column; gap: 15px; max-height: 90vh; overflow-y: auto; overflow-x: hidden;"><style>#ref-work-add-modal input, #ref-work-add-modal select { box-sizing: border-box !important; max-width: 100% !important; }</style>
            <h3 style="margin: 0; color: var(--fg);">Добавить в справочник</h3>
            
            <div>
                <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Что добавляем?</label>
                <select id="ref-type" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg);">
                    <option value="work">Работу (вид работ)</option>
                    <option value="subwork">Подзадачу (этап)</option>
                </select>
            </div>

            <div id="parent-work-container" style="display: none;">
                <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">К какой работе относится?</label>
                <select id="ref-parent-id" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg);">
                    ${parentOptions}
                </select>
            </div>

            <div>
                <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Название *</label>
                <input type="text" id="ref-name" placeholder="Например: Штукатурка стен" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg);">
            </div>

            <div id="category-container">
                <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Категория</label>
                <input type="text" id="ref-category" placeholder="Например: Отделка" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg);">
            </div>

            <div id="unit-container">
                <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Единица измерения</label>
                <input type="text" id="ref-unit" placeholder="Например: м2, шт" style="width: 100%; padding: 10px; background: var(--bg3); border: 1px solid var(--border); border-radius: 8px; color: var(--fg);">
            </div>

            <div style="display: flex; gap: 10px; margin-top: 10px;">
                <button id="ref-cancel-btn" style="flex: 1; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 8px; cursor: pointer;">Отмена</button>
                <button id="ref-save-btn" style="flex: 1; padding: 12px; background: var(--accent); color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold;">Сохранить</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    const typeSelect = document.getElementById('ref-type');
    typeSelect.onchange = (e) => {
        const isSubwork = e.target.value === 'subwork';
        document.getElementById('parent-work-container').style.display = isSubwork ? 'block' : 'none';
        document.getElementById('category-container').style.display = isSubwork ? 'none' : 'block';
        document.getElementById('unit-container').style.display = isSubwork ? 'none' : 'block';
    };

    document.getElementById('ref-cancel-btn').onclick = () => modal.remove();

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
            
            modal.remove();
            if (onSuccess) onSuccess();
        } catch (e) {
            alert('Ошибка сохранения: ' + e.message);
        }
    };
}
