import { supabase } from '../api/supabase.js';
import { getCurrentUser } from '../api/auth.js';

export async function openDiaryCreate() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка формы...</div>';

    // Загружаем справочники
    const { data: objects } = await supabase.from('objects').select('id, name');
    const { data: works } = await supabase.from('ref_works').select('id, name, unit').order('name');
    const { data: profiles } = await supabase.from('profiles').select('id, name');
    const { data: materials } = await supabase.from('catalog_items').select('id, name, unit').eq('is_active', 1).order('name');

    let objectOptions = '<option value="">Выберите объект...</option>';
    if (objects) objects.forEach(o => objectOptions += `<option value="${o.id}">${o.name}</option>`);

    let workOptions = '<option value="">Выберите работу...</option>';
    if (works) works.forEach(w => workOptions += `<option value="${w.id}">${w.name} (${w.unit})</option>`);

    let materialOptions = '<option value="">Выберите материал...</option>';
    if (materials) materials.forEach(m => materialOptions += `<option value="${m.id}" data-unit="${m.unit}">${m.name}</option>`);

    let workersHtml = '';
    if (profiles) profiles.forEach(p => workersHtml += `<label style="display:flex; align-items:center; gap:8px; padding:6px 0; font-size:14px;"><input type="checkbox" class="worker-checkbox" value="${p.id}" style="width:18px; height:18px; accent-color:var(--accent);">${p.name || 'Мастер'}</label>`);

    // Форма
    container.innerHTML = `
        <div style="padding: 15px; max-width: 500px; margin: 0 auto; padding-bottom: 80px;">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:20px;">
                <button onclick="window.renderDiary()" style="background:none; border:none; color:var(--fg-dim); font-size:20px; cursor:pointer; padding:0;">←</button>
                <h2 style="margin:0; font-size:18px;">Новая запись</h2>
            </div>

            <div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3);">
                <!-- Основное -->
                <label style="font-size:12px; color:var(--fg-dim); margin-bottom:4px; display:block;">Объект</label>
                <select id="d-object" style="width:100%; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); margin-bottom:12px;">${objectOptions}</select>

                <label style="font-size:12px; color:var(--fg-dim); margin-bottom:4px; display:block;">Что сделано</label>
                <textarea id="d-text" placeholder="Опишите работу..." style="width:100%; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); margin-bottom:12px; min-height:60px; resize:vertical;"></textarea>

                <label style="font-size:12px; color:var(--fg-dim); margin-bottom:4px; display:block;">Часы</label>
                <input id="d-hours" type="number" step="0.5" placeholder="0" style="width:100%; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); margin-bottom:15px;">

                <!-- Работы -->
                <label style="font-size:12px; color:var(--fg-dim); margin-bottom:4px; display:block;">Работы</label>
                <div id="d-works"></div>
                <button onclick="window.addDWork()" style="background:none; border:1px dashed var(--border); padding:8px; border-radius:8px; color:var(--fg); width:100%; margin-bottom:15px; font-size:13px; cursor:pointer;">+ Добавить работу</button>

                <!-- Проблемы (Инциденты) -->
                <label style="font-size:12px; color:#ff453a; margin-bottom:4px; display:block;">Инциденты (пробил, сломал)</label>
                <div id="d-incidents"></div>
                <button onclick="window.addDIncident()" style="background:none; border:1px dashed #ff453a; padding:8px; border-radius:8px; color:#ff453a; width:100%; margin-bottom:15px; font-size:13px; cursor:pointer;">+ Добавить инцидент</button>

                <!-- Закупки (Материалы) -->
                <label style="font-size:12px; color:#2196f3; margin-bottom:4px; display:block;">Не хватает (Закупка)</label>
                <div id="d-needs"></div>
                <button onclick="window.addDNeed()" style="background:none; border:1px dashed #2196f3; padding:8px; border-radius:8px; color:#2196f3; width:100%; margin-bottom:15px; font-size:13px; cursor:pointer;">+ Добавить материал</button>

                <!-- Простои (Блокировки) -->
                <label style="font-size:12px; color:#9e9e9e; margin-bottom:4px; display:block;">Простои (соседи, нет ключа)</label>
                <div id="d-blocks"></div>
                <button onclick="window.addDBlock()" style="background:none; border:1px dashed #9e9e9e; padding:8px; border-radius:8px; color:#9e9e9e; width:100%; margin-bottom:15px; font-size:13px; cursor:pointer;">+ Добавить простой</button>

                <!-- Фото -->
                <label style="font-size:12px; color:var(--fg-dim); margin-bottom:4px; display:block;">Фото</label>
                <div style="display:flex; gap:10px; margin-bottom:10px;">
                    <input type="file" id="d-photo-camera" accept="image/*" capture="environment" style="display:none;">
                    <button onclick="document.getElementById('d-photo-camera').click()" style="flex:1; padding:10px; background:var(--bg3); border:1px solid var(--border); border-radius:8px; color:var(--fg); font-size:13px; cursor:pointer;">📷 Камера</button>
                    <input type="file" id="d-photo-gallery" accept="image/*" style="display:none;">
                    <button onclick="document.getElementById('d-photo-gallery').click()" style="flex:1; padding:10px; background:var(--bg3); border:1px solid var(--border); border-radius:8px; color:var(--fg); font-size:13px; cursor:pointer;">🖼 Галерея</button>
                </div>
                <div id="d-photo-preview" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:15px;"></div>

                <!-- Бригада -->
                <label style="font-size:12px; color:var(--fg-dim); margin-bottom:4px; display:block;">Кто выполнял</label>
                <div style="background:var(--bg3); padding:8px; border-radius:8px; max-height:120px; overflow-y:auto; margin-bottom:15px;">${workersHtml}</div>

                <button id="d-save-btn" style="width:100%; padding:14px; background:var(--accent); color:white; border:none; border-radius:10px; font-size:15px; font-weight:600; cursor:pointer;">Сохранить</button>
            </div>
        </div>
    `;

    // Логика добавления строк
    window.addDWork = () => document.getElementById('d-works').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; margin-bottom:8px;" class="d-work-row">
            <select class="d-work-select" style="flex:2; padding:8px; border-radius:6px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:13px;">${workOptions}</select>
            <input type="number" class="d-work-qty" placeholder="Кол-во" style="flex:1; padding:8px; border-radius:6px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:13px;">
            <button onclick="this.parentElement.remove()" style="background:none; border:none; color:var(--fg-dim); cursor:pointer;">✕</button>
        </div>
    `);

    window.addDIncident = () => document.getElementById('d-incidents').insertAdjacentHTML('beforeend', `
        <div style="margin-bottom:8px;" class="d-incident-row">
            <input type="text" class="d-incident-text" placeholder="Что случилось?" style="width:100%; padding:8px; border-radius:6px; border:1px solid #ff453a; background:var(--bg3); color:var(--fg); font-size:13px; margin-bottom:4px;">
            <div style="display:flex; gap:8px;">
                <input type="number" class="d-incident-cost" placeholder="Ущерб (₽)" style="flex:1; padding:8px; border-radius:6px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:13px;">
                <button onclick="this.parentElement.parentElement.remove()" style="background:none; border:none; color:var(--fg-dim); cursor:pointer;">✕</button>
            </div>
        </div>
    `);

    window.addDNeed = () => document.getElementById('d-needs').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; margin-bottom:8px;" class="d-need-row">
            <select class="d-need-select" style="flex:2; padding:8px; border-radius:6px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:13px;">${materialOptions}</select>
            <input type="number" class="d-need-qty" placeholder="Кол-во" style="flex:1; padding:8px; border-radius:6px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:13px;">
            <button onclick="this.parentElement.remove()" style="background:none; border:none; color:var(--fg-dim); cursor:pointer;">✕</button>
        </div>
    `);

    window.addDBlock = () => document.getElementById('d-blocks').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; margin-bottom:8px;" class="d-block-row">
            <input type="text" class="d-block-text" placeholder="Причина простоя" style="flex:2; padding:8px; border-radius:6px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:13px;">
            <button onclick="this.parentElement.remove()" style="background:none; border:none; color:var(--fg-dim); cursor:pointer;">✕</button>
        </div>
    `);

    // Фото
    let selectedFiles = [];
    const handleFiles = (files) => {
        Array.from(files).forEach(file => {
            selectedFiles.push(file);
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.style.cssText = 'width:50px; height:50px; border-radius:6px; object-fit:cover; border:1px solid var(--border);';
            document.getElementById('d-photo-preview').appendChild(img);
        });
    };
    document.getElementById('d-photo-camera').onchange = (e) => handleFiles(e.target.files);
    document.getElementById('d-photo-gallery').onchange = (e) => handleFiles(e.target.files);

    // Сохранение
    document.getElementById('d-save-btn').onclick = async () => {
        const btn = document.getElementById('d-save-btn');
        const objectId = document.getElementById('d-object').value;
        const text = document.getElementById('d-text').value.trim();
        const hours = parseFloat(document.getElementById('d-hours').value) || 0;

        // Сбор данных
        const selectedWorkers = Array.from(document.querySelectorAll('.worker-checkbox:checked')).map(cb => cb.value);
        
        const works = [];
        document.querySelectorAll('.d-work-row').forEach(row => {
            const sel = row.querySelector('.d-work-select');
            if (sel.value) works.push({ work_id: sel.value, qty: parseFloat(row.querySelector('.d-work-qty').value) || 0 });
        });

        const incidents = [];
        document.querySelectorAll('.d-incident-row').forEach(row => {
            const txt = row.querySelector('.d-incident-text').value.trim();
            if (txt) incidents.push({ description: txt, cost: parseFloat(row.querySelector('.d-incident-cost').value) || 0 });
        });

        const needs = [];
        document.querySelectorAll('.d-need-row').forEach(row => {
            const sel = row.querySelector('.d-need-select');
            if (sel.value) needs.push({ catalog_item_id: sel.value, quantity: parseFloat(row.querySelector('.d-need-qty').value) || 0 });
        });

        const blocks = [];
        document.querySelectorAll('.d-block-row').forEach(row => {
            const txt = row.querySelector('.d-block-text').value.trim();
            if (txt) blocks.push({ description: txt });
        });

        if (!text && works.length === 0 && incidents.length === 0 && needs.length === 0 && blocks.length === 0) {
            return alert('Заполните хотя бы одно поле');
        }

        btn.disabled = true; btn.textContent = 'Сохранение...';

        try {
            const user = await getCurrentUser();
            if (!user) throw new Error('Вы не авторизованы');

            // 1. Основная запись
            const { data: entry, error: entryError } = await supabase.from('diary_entries').insert([{ object_id: objectId || null, text, hours, created_by: user.id }]).select().single();
            if (entryError) throw entryError;

            // 2. Работы
            if (works.length > 0) await supabase.from('diary_tasks').insert(works.map(w => ({ diary_id: entry.id, task_id: parseInt(w.work_id) })));

            // 3. Бригада
            const workersToInsert = selectedWorkers.map(wId => ({ diary_id: entry.id, worker_id: wId }));
            if (!selectedWorkers.includes(user.id)) workersToInsert.push({ diary_id: entry.id, worker_id: user.id });
            await supabase.from('diary_workers').insert(workersToInsert);

            // 4. События (Пишем в разные таблицы или в одну с разным типом? Ты сказал разделять. Значит, используем JSON поле в diary_entries или отдельные таблицы)
            // Для простоты сохраняем всё в новую таблицу diary_events с четким разделением по типу, но с расширенными полями
            const events = [];
            incidents.forEach(i => events.push({ diary_id: entry.id, type: 'incident', description: i.description, cost: i.cost }));
            needs.forEach(n => events.push({ diary_id: entry.id, type: 'need', entity_id: n.catalog_item_id, quantity: n.quantity }));
            blocks.forEach(b => events.push({ diary_id: entry.id, type: 'block', description: b.description }));

            if (events.length > 0) {
                // ВНИМАНИЕ: Если у тебя нет полей cost и type в diary_events, нужно будет обновить таблицу
                await supabase.from('diary_events').insert(events);
            }

            // 5. Фото
            for (const file of selectedFiles) {
                const fileName = `diary_${entry.id}_${Date.now()}_${file.name.replace(/\s/g, '_')}`;
                const { error: uploadError } = await supabase.storage.from('photos').upload(fileName, file);
                if (uploadError) throw uploadError;
                const { data: urlData } = supabase.storage.from('photos').getPublicUrl(fileName);
                await supabase.from('diary_photos').insert([{ diary_id: entry.id, photo_url: urlData.publicUrl }]);
            }

            window.renderDiary();

        } catch (err) {
            console.error(err);
            alert('Ошибка: ' + err.message);
            btn.disabled = false; btn.textContent = 'Сохранить';
        }
    };
}
window.openDiaryCreate = openDiaryCreate;
