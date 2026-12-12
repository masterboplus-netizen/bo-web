function generateObjectPrefix(name) {
    const words = name.replace(/[^a-zA-Zа-яА-Я0-9 ]/g, '').split(' ').filter(w => w.length > 0);
    if (words.length === 0) return 'OBJ';
    let prefix = words.map(w => w[0].toUpperCase()).join('').substring(0, 3);
    if (prefix.length === 1 && words[0].length > 1) prefix += words[0][1].toUpperCase();
    const map = { 'А':'A', 'Б':'B', 'В':'V', 'Г':'G', 'Д':'D', 'Е':'E', 'Ж':'Z', 'З':'Z', 'И':'I', 'Й':'Y', 'К':'K', 'Л':'L', 'М':'M', 'Н':'N', 'О':'O', 'П':'P', 'Р':'R', 'С':'S', 'Т':'T', 'У':'U', 'Ф':'F', 'Х':'H', 'Ц':'C', 'Ч':'C', 'Ш':'S', 'Щ':'S', 'Ы':'Y', 'Э':'E', 'Ю':'U', 'Я':'Y' };
    return prefix.split('').map(char => map[char] || char).join('');
}

import { db } from '../api/supabase.js';
import { createObjectWithOwner } from '../api/objects.js';

export function openNewObject() {
    // Принудительно скрываем панель вкладок галереи, если она осталась на экране
    const galleryTabs = document.getElementById('gallery-tabs-capsule');
    if (galleryTabs) galleryTabs.style.display = 'none';
    
    // Дальше идет ваш оригинальный код...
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
                    <input type="text" id="new-obj-name" oninput="window.updateObjPrefix()" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;" placeholder="Название объекта">
                </div>
                <div>
                    <label style="display: block; color: var(--fg-dim); margin-bottom: 5px;">Код объекта (префикс для отчетов)</label>
                    <input type="text" id="new-obj-code" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg2); color: var(--fg); box-sizing: border-box;" placeholder="KL">
<div id="new-obj-name-error" style="display: none; color: #ff3b30; font-size: 13px; margin-top: 5px;">Объект с таким названием уже существует!</div>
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

    const nameInput = document.getElementById('new-obj-name');
    const name = nameInput.value.trim();
    // Сброс ошибки при вводе
    nameInput.addEventListener('input', () => {
        nameInput.style.borderColor = '';
        const errDiv = document.getElementById('new-obj-name-error');
        if (errDiv) errDiv.style.display = 'none';
    }, { once: true });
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

    let address = parts.join(', ');
    if (link) {
        address = address ? address + ' | ' + link : link;
    }

    if (!name) {
        alert('Введите название объекта!');
        isSavingObject = false;
        return;
    }

    try {
        // Вызываем функцию, которая уже сама создает объект и добавляет владельца в object_members
        const prefixInput = document.getElementById('new-obj-code');
            const prefix = prefixInput ? prefixInput.value.trim() : generateObjectPrefix(name);
            await createObjectWithOwner(name, address, budget, prefix);
        window.openObjects();
    } catch (err) {
        if (err.code === '23505') {
            const nameInput = document.getElementById('new-obj-name');
            const errorDiv = document.getElementById('new-obj-name-error');
            if (nameInput && errorDiv) {
                nameInput.style.borderColor = '#ff3b30';
                errorDiv.style.display = 'block';
            } else {
                alert('Объект с таким названием уже существует!');
            }
        } else {
            alert('Ошибка сохранения: ' + err.message);
        }
        isSavingObject = false;
    }
}

window.openNewObject = openNewObject;
window.saveNewObject = saveNewObject;
