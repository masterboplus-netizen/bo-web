import { fetchCatalogItems, createMaterialTask } from '../api/catalog.js';

export async function openMaterialIssueModal(objectId, onSuccess) {
    const overlay = document.createElement('div');
    overlay.style = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.8); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px;';
    
    overlay.innerHTML = `
        <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; width:100%; max-width:400px; padding:20px;">
            <h3 style="margin-top:0; color:var(--fg);">Нет материала</h3>
            <p style="color:var(--fg-dim); font-size:14px;">Выберите материал, который закончился:</p>
            <select id="mat-select" style="width:100%; padding:12px; margin-bottom:15px; background:var(--bg3); color:white; border:1px solid #333; border-radius:8px; font-size:16px;">
                <option value="">Загрузка...</option>
            </select>
            <div style="display:flex; gap:10px; margin-bottom:20px;">
                <input type="number" id="mat-qty" placeholder="Кол-во" style="flex:1; padding:12px; background:var(--bg3); color:white; border:1px solid #333; border-radius:8px; font-size:16px;">
                <div id="mat-unit" style="padding:12px; background:var(--bg3); color:var(--fg-dim); border:1px solid #333; border-radius:8px; width:60px; text-align:center;">шт</div>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:10px;">
                <button id="btn-cancel" style="padding:10px 15px; background:transparent; color:var(--fg); border:none; cursor:pointer;">Отмена</button>
                <button id="btn-save" style="padding:10px 15px; background:var(--accent); color:white; border:none; border-radius:8px; cursor:pointer;">Создать задачу</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    
    const selectEl = overlay.querySelector('#mat-select');
    const qtyEl = overlay.querySelector('#mat-qty');
    const unitEl = overlay.querySelector('#mat-unit');
    
    try {
        const items = await fetchCatalogItems();
        selectEl.innerHTML = '<option value="">Выберите материал...</option>' + 
            items.map(i => `<option value="${i.id}" data-unit="${i.unit}">${i.name}</option>`).join('');
        selectEl.addEventListener('change', (e) => {
            const selectedOption = e.target.options[e.target.selectedIndex];
            unitEl.textContent = selectedOption.dataset.unit || 'шт';
        });
    } catch (err) {
        console.error(err);
        selectEl.innerHTML = '<option value="">Ошибка загрузки</option>';
    }
    
    overlay.querySelector('#btn-cancel').onclick = () => overlay.remove();
    overlay.querySelector('#btn-save').onclick = async () => {
        const itemId = selectEl.value;
        const qty = parseFloat(qtyEl.value);
        const unit = unitEl.textContent;
        if (!itemId || !qty) return alert('Выберите материал и укажите количество');
        const item = { id: itemId, name: selectEl.options[selectEl.selectedIndex].text };
        try {
            await createMaterialTask(objectId, item, qty, unit);
            overlay.remove();
            if (onSuccess) onSuccess();
        } catch (err) {
            console.error(err);
            alert('Ошибка при создании задачи');
        }
    };
}
