import { db } from '../api/supabase.js';
import { createObjectWithOwner } from '../api/objects.js';

export function openNewObject() {
    const container = document.getElementById('app-content');
    container.innerHTML = `
        <div style="padding: 20px; max-width: 500px; margin: 0 auto;">
            <button onclick="window.openObjects()" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; padding: 10px 0; display: flex; align-items: center; gap: 8px; font-size: 15px; margin-bottom: 15px;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
            </button>
            <h2 style="color: var(--fg); margin-bottom: 20px;">Новый объект</h2>

            <div style="display: flex; flex-direction: column; gap: 15px;">
                <div>
                    <label style="display: block; color: var(--fg-dim); margin-bottom: 5px;">Название *</label>
                    <input type="text" id="new-obj-name" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;" placeholder="Название объекта">
                </div>

                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <label style="display: block; color: var(--fg-dim);">Ссылка на Яндекс.Карты (необязательно)</label>
                    <input type="text" id="new-addr-link" placeholder="https://yandex.ru/maps/-/..." style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;">
                    
                    <label style="display: block; color: var(--fg-dim); margin-top: 5px;">Или введите адрес вручную</label>
                    <input type="text" id="new-addr-full" placeholder="Москва, ул. Ленина, д. 5" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box; margin-bottom: 5px;">
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                        <input type="text" id="new-addr-city" placeholder="Город" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;">
                        <input type="text" id="new-addr-street" placeholder="Улица" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;">
                        <input type="text" id="new-addr-house" placeholder="Дом" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;">
                        <input type="text" id="new-addr-block" placeholder="Корпус" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;">
                        <input type="text" id="new-addr-entrance" placeholder="Подъезд" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;">
                        <input type="text" id="new-addr-floor" placeholder="Этаж" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;">
                        <input type="text" id="new-addr-flat" placeholder="Кв" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box; grid-column: span 2;">
                    </div>
                </div>

                <div>
                    <label style="display: block; color: var(--fg-dim); margin-bottom: 5px;">Бюджет (₽)</label>
                    <input type="number" id="new-obj-budget" value="0" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;">
                </div>

                <button onclick="window.saveNewObject()" style="width: 100%; padding: 16px; background: var(--accent); color: white; border: none; border-radius: 12px; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 10px;">Сохранить</button>
                <button onclick="window.openObjects()" style="width: 100%; padding: 14px; background: transparent; color: var(--fg-dim); border: none; border-radius: 12px; font-size: 14px; cursor: pointer;">Отмена</button>
            </div>
        </div>
    `;
}

let isSavingObject = false;

export async function saveNewObject() {
    if (isSavingObject) return;
    isSavingObject = true;

    const name = document.getElementById('new-obj-name').value.trim();
    const budget = document.getElementById('new-obj-budget').value;
    const link = document.getElementById('new-addr-link').value.trim();
    
    const city = document.getElementById('new-addr-city').value.trim();
    const street = document.getElementById('new-addr-street').value.trim();
    const house = document.getElementById('new-addr-house').value.trim();
    const block = document.getElementById('new-addr-block').value.trim();
    const entrance = document.getElementById('new-addr-entrance').value.trim();
    const floor = document.getElementById('new-addr-floor').value.trim();
    const flat = document.getElementById('new-addr-flat').value.trim();
    
    let parts = [];
    if (city) parts.push(city);
    if (street) parts.push(street);
    if (house) parts.push('д. ' + house);
    if (block) parts.push('корп. ' + block);
    if (entrance) parts.push('подъезд ' + entrance);
    if (floor) parts.push('этаж ' + floor);
    if (flat) parts.push('кв. ' + flat);
    
    // Если ввели ссылку, сохраняем её как адрес (или отдельным полем, если база поддерживает)
    let address = parts.join(', ');
    if (link) {
        // В будущем здесь можно сохранять link в отдельное поле, но пока пихаем в конец адреса
        address = address ? address + ' | ' + link : link;
    }

    if (!name) {
        alert('Введите название объекта!');
        isSavingObject = false;
        return;
    }

    try {
        // Получаем текущего пользователя, чтобы передать его ID в базу
        const user = await db.auth.getUser();
        if (!user.data.user) throw new Error('Пользователь не авторизован');
        
        // Вызываем создание объекта с явной передачей created_by
        // (если createObjectWithOwner не поддерживает это, используем прямой insert)
        const { data, error } = await db.from('objects').insert([{
            name: name,
            address: address,
            budget: budget,
            created_by: user.data.user.id
        }]).select();

        if (error) throw error;
        window.openObjects();
    } catch (err) {
        alert('Ошибка сохранения: ' + err.message);
        isSavingObject = false;
    }
}

window.openNewObject = openNewObject;
window.saveNewObject = saveNewObject;
