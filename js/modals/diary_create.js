import { getTodayDateString, getCurrentTimeString } from '../api/datetime_utils.js';
import { supabase } from '../api/supabase.js';
import { getCurrentUser } from '../api/auth.js';

export async function openDiaryCreate() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка формы...</div>';

    const { data: objects } = await supabase.from('objects').select('id, name');
    const { data: works } = await supabase.from('ref_works').select('id, name, unit').order('name');
    const { data: profiles } = await supabase.from('profiles').select('id, name');
    const { data: materials } = await supabase.from('catalog_items').select('id, name, unit').eq('is_active', 1).order('name');
    const { data: subworks } = await supabase.from('ref_subworks').select('id, name').order('sort_order');

    let objectOptions = '<option value="">Выберите объект...</option>';
    if (objects) objects.forEach(o => objectOptions += `<option value="${o.id}">${o.name}</option>`);

    let workOptions = '<option value="">Выберите работу...</option>';
    if (works) works.forEach(w => workOptions += `<option value="${w.id}">${w.name} (${w.unit})</option>`);

    let subworkOptions = '<option value="">Выберите этап...</option>';
    if (subworks) subworks.forEach(s => subworkOptions += `<option value="${s.id}">${s.name}</option>`);

    let materialOptions = '<option value="">Выберите материал...</option>';
    if (materials) materials.forEach(m => materialOptions += `<option value="${m.id}" data-unit="${m.unit}">${m.name}</option>`);

    let workersHtml = '';
    if (profiles) profiles.forEach(p => workersHtml += `<label style="display:flex; align-items:center; gap:8px; padding:4px 0; font-size:14px; color:var(--fg);"><input type="checkbox" class="worker-checkbox" value="${p.id}" style="width:16px; height:16px; accent-color:var(--accent);">${p.name || 'Мастер'}</label>`);

    container.innerHTML = `
        <div style="padding: 15px 15px 100px 15px; max-width: 600px; margin: 0 auto;">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:15px;">
                <button onclick="window.renderDiary()" style="background:none; border:none; color:var(--fg-dim); font-size:20px; cursor:pointer; padding:0;">←</button>
                <h2 style="margin:0; font-size:20px; color:var(--fg);">Новая запись</h2>
            </div>

            <div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3);">
                
                <div style="display:flex; gap:10px; margin-bottom:12px;">
                    <div style="flex:1;">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Дата</label>
                        <input type="date" id="d-date" value="${getTodayDateString()}" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px;">
                    </div>
                    <div style="flex:1;">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Время</label>
                        <input type="time" id="d-time" value="${getCurrentTimeString()}" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px;">
                    </div>
                </div>

                <div style="margin-bottom:12px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Этап работы</label>
                    <select id="d-subwork" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px;">${subworkOptions}</select>
                </div>

                <div style="margin-bottom:12px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Объект</label>
                    <select id="d-object" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; -webkit-appearance:none; appearance:none; font-family: inherit;">${objectOptions}</select>
                </div>

                <div style="margin-bottom:12px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Что сделано</label>
                    <textarea id="d-text" placeholder="Опишите работу..." style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; min-height:80px; resize:vertical; box-sizing:border-box; font-family: inherit; line-height: 1.4;"></textarea>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Часы</label>
                    <input id="d-hours" type="number" step="0.5" placeholder="0" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; box-sizing:border-box;">
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Работы</label>
                    <div id="d-works" style="display:flex; flex-direction:column; gap:8px;"></div>
                    <button onclick="window.addDWork()" style="background:transparent; border:1px dashed var(--fg-dim); padding:10px; border-radius:8px; color:var(--fg); width:100%; margin-top:8px; font-size:14px; cursor:pointer; display:flex; justify-content:center; align-items:center; gap:5px;">+ Добавить работу</button>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:#ff453a; margin-bottom:5px; display:block;">Инциденты (пробил, сломал)</label>
                    <div id="d-incidents" style="display:flex; flex-direction:column; gap:8px;"></div>
                    <button onclick="window.addDIncident()" style="background:rgba(255,69,58,0.1); border:1px dashed #ff453a; padding:10px; border-radius:8px; color:#ff453a; width:100%; margin-top:8px; font-size:14px; cursor:pointer; display:flex; justify-content:center; align-items:center; gap:5px;">+ Добавить инцидент</button>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:#2196f3; margin-bottom:5px; display:block;">Не хватает (Закупка)</label>
                    <div id="d-needs" style="display:flex; flex-direction:column; gap:8px;"></div>
                    <button onclick="window.addDNeed()" style="background:rgba(33,150,243,0.1); border:1px dashed #2196f3; padding:10px; border-radius:8px; color:#2196f3; width:100%; margin-top:8px; font-size:14px; cursor:pointer; display:flex; justify-content:center; align-items:center; gap:5px;">+ Добавить материал</button>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Простои (соседи, нет ключа)</label>
                    <div id="d-blocks" style="display:flex; flex-direction:column; gap:8px;"></div>
                    <button onclick="window.addDBlock()" style="background:transparent; border:1px dashed var(--fg-dim); padding:10px; border-radius:8px; color:var(--fg); width:100%; margin-top:8px; font-size:14px; cursor:pointer; display:flex; justify-content:center; align-items:center; gap:5px;">+ Добавить простой</button>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Фото</label>
                    <div style="display:flex; gap:10px; margin-bottom:10px;">
                        <input type="file" id="d-photo-camera" accept="image/*" capture="environment" style="display:none;">
                        <button onclick="document.getElementById('d-photo-camera').click()" style="flex:1; padding:12px; background:var(--bg3); border:1px solid var(--border); border-radius:8px; color:var(--fg); font-size:14px; cursor:pointer;">📷 Камера</button>
                        <input type="file" id="d-photo-gallery" accept="image/*" multiple style="display:none;">
                        <button onclick="document.getElementById('d-photo-gallery').click()" style="flex:1; padding:12px; background:var(--bg3); border:1px solid var(--border); border-radius:8px; color:var(--fg); font-size:14px; cursor:pointer;">🖼 Галерея</button>
                    </div>
                    <div id="d-photo-preview" style="display:flex; gap:8px; flex-wrap:wrap;"></div>
                </div>

                <div style="margin-bottom:20px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Кто выполнял</label>
                    <div style="background:var(--bg3); padding:12px; border-radius:8px; max-height:120px; overflow-y:auto;">${workersHtml}</div>
                </div>

                <button id="d-save-btn" style="width:100%; padding:16px; background:var(--accent); color:white; border:none; border-radius:10px; font-size:16px; font-weight:600; cursor:pointer;">Сохранить</button>
            </div>
        </div>
    `;

    window.addDWork = () => document.getElementById('d-works').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; align-items:center;" class="d-work-row">
            <select class="d-work-select" style="flex:2; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px; -webkit-appearance:none;">${workOptions}</select>
            <input type="number" class="d-work-qty" placeholder="Кол-во" style="flex:1; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px;">
            <button onclick="this.parentElement.remove()" style="background:var(--bg3); border:none; color:#ff453a; width:40px; height:40px; border-radius:8px; cursor:pointer; font-size:16px;">✕</button>
        </div>
    `);

    window.addDIncident = () => document.getElementById('d-incidents').insertAdjacentHTML('beforeend', `
        <div class="d-incident-row" style="background:rgba(255,69,58,0.05); padding:10px; border-radius:8px; border:1px solid rgba(255,69,58,0.2);">
            <input type="text" class="d-incident-text" placeholder="Что случилось?" style="width:100%; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px; margin-bottom:8px; box-sizing:border-box;">
            <div style="display:flex; gap:8px; align-items:center;">
                <input type="number" class="d-incident-cost" placeholder="Ущерб (₽)" style="flex:1; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px;">
                <button onclick="this.closest('.d-incident-row').remove()" style="background:var(--bg3); border:none; color:#ff453a; width:40px; height:40px; border-radius:8px; cursor:pointer; font-size:16px;">✕</button>
            </div>
        </div>
    `);

    window.addDNeed = () => document.getElementById('d-needs').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; align-items:center;" class="d-need-row">
            <select class="d-need-select" style="flex:2; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px; -webkit-appearance:none;">${materialOptions}</select>
            <input type="number" class="d-need-qty" placeholder="Кол-во" style="flex:1; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px;">
            <button onclick="this.parentElement.remove()" style="background:var(--bg3); border:none; color:#ff453a; width:40px; height:40px; border-radius:8px; cursor:pointer; font-size:16px;">✕</button>
        </div>
    `);

    window.addDBlock = () => document.getElementById('d-blocks').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; align-items:center;" class="d-block-row">
            <input type="text" class="d-block-text" placeholder="Причина простоя" style="flex:1; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px;">
            <button onclick="this.parentElement.remove()" style="background:var(--bg3); border:none; color:#ff453a; width:40px; height:40px; border-radius:8px; cursor:pointer; font-size:16px;">✕</button>
        </div>
    `);

    let selectedFiles = [];
    const handleFiles = (files) => {
        Array.from(files).forEach(file => {
            selectedFiles.push(file);
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.style.cssText = 'width:60px; height:60px; border-radius:8px; object-fit:cover; border:1px solid var(--border);';
            document.getElementById('d-photo-preview').appendChild(img);
        });
    };
    document.getElementById('d-photo-camera').onchange = (e) => handleFiles(e.target.files);
    document.getElementById('d-photo-gallery').onchange = (e) => handleFiles(e.target.files);

    document.getElementById('d-save-btn').onclick = async () => {
        const btn = document.getElementById('d-save-btn');
        const objectId = document.getElementById('d-object').value;
        const dateVal = document.getElementById('d-date').value;
        const timeVal = document.getElementById('d-time').value;
        const subworkId = document.getElementById('d-subwork').value;
        const createdAt = dateVal && timeVal ? new Date(`${dateVal}T${timeVal}:00`).toISOString() : new Date().toISOString();
        const text = document.getElementById('d-text').value.trim();
        const hours = parseFloat(document.getElementById('d-hours').value) || 0;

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

            const { data: entry, error: entryError } = await supabase.from('diary_entries').insert([{ object_id: objectId || null, text, hours, created_by: user.id, created_at: createdAt, subwork_id: subworkId || null }]).select().single();
            if (entryError) throw entryError;

            if (works.length > 0) await supabase.from('diary_tasks').insert(works.map(w => ({ diary_id: entry.id, task_id: parseInt(w.work_id) })));

            const workersToInsert = selectedWorkers.map(wId => ({ diary_id: entry.id, worker_id: wId }));
            if (!selectedWorkers.includes(user.id)) workersToInsert.push({ diary_id: entry.id, worker_id: user.id });
            await supabase.from('diary_workers').insert(workersToInsert);

            const events = [];
            incidents.forEach(i => events.push({ diary_id: entry.id, type: 'incident', description: i.description, cost: i.cost }));
            needs.forEach(n => events.push({ diary_id: entry.id, type: 'need', entity_id: n.catalog_item_id, quantity: n.quantity }));
            blocks.forEach(b => events.push({ diary_id: entry.id, type: 'block', description: b.description }));

            if (events.length > 0) await supabase.from('diary_events').insert(events);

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
