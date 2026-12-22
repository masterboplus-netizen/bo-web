import { openDateModal } from './diary_blocks/date_modal.js';
import { openTimeModal } from './diary_blocks/time_modal.js';
import { getTodayDateString, getCurrentTimeString } from '../api/datetime_utils.js';
import { supabase } from '../api/supabase.js';
import { getCurrentUser } from '../api/auth.js';

// Импортируем наши новые блоки
import { renderWorksBlock, initWorksBlock, collectWorks } from './diary_blocks/works.js';
import { renderIncidentsBlock, initIncidentsBlock, collectIncidents } from './diary_blocks/incidents.js';
import { renderNeedsBlock, initNeedsBlock, collectNeeds } from './diary_blocks/needs.js';
import { renderBlocksBlock, initBlocksBlock, collectBlocks } from './diary_blocks/blocks.js';
import { renderPhotosBlock, initPhotosBlock } from './diary_blocks/photos.js';

export async function openDiaryCreate() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка формы...</div>';

    // Загружаем все справочники
    const { data: objects } = await supabase.from('objects').select('id, name, code');
    const { data: works } = await supabase.from('ref_works').select('id, name, unit').order('name');
    const { data: profiles } = await supabase.from('profiles').select('id, first_name, last_name');
    const { data: materials } = await supabase.from('catalog_items').select('id, name, unit').eq('is_active', 1).order('name');
    const { data: subworks } = await supabase.from('ref_subworks').select('id, name').order('sort_order');

    // Формируем HTML для опций
    let objectOptions = '<option value="">Выберите объект...</option>';
    if (objects) objects.forEach(o => objectOptions += `<option value="${o.id}">${o.name}</option>`);

    let workOptions = '<option value="">Выберите работу...</option>';
    if (works) works.forEach(w => workOptions += `<option value="${w.id}">${w.name} (${w.unit})</option>`);

    let subworkOptions = '<option value="">Выберите этап...</option>';
    if (subworks) subworks.forEach(s => subworkOptions += `<option value="${s.id}">${s.name}</option>`);

    let materialOptions = '<option value="">Выберите материал...</option>';
    if (materials) materials.forEach(m => materialOptions += `<option value="${m.id}" data-unit="${m.unit}">${m.name}</option>`);

    let workersHtml = '';
    const currentUserId = (await getCurrentUser())?.id;
    if (profiles) profiles.forEach(p => { const name = [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Мастер'; const isCurrent = p.id === currentUserId; workersHtml += `<label style="display:flex; align-items:center; gap:8px; padding:6px 0; font-size:14px; color:var(--fg);"><input type="checkbox" class="worker-checkbox" value="${p.id}" ${isCurrent ? 'checked disabled' : ''} style="width:16px; height:16px; accent-color:var(--accent);">${name} ${isCurrent ? '(Вы)' : ''}</label>`; });

    // Собираем форму из блоков
    container.innerHTML = `
        <div style="padding: 15px 15px 100px 15px; max-width: 600px; margin: 0 auto;">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:15px;">
                <button onclick="window.renderDiary()" style="background:none; border:none; color:var(--fg-dim); font-size:20px; cursor:pointer; padding:0;">←</button>
                <h2 style="margin:0; font-size:20px; color:var(--fg);">Новая запись</h2>
            </div>

            <div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3);">
                
                <div style="display:flex; gap:10px; margin-bottom:12px;">
                    <div style="flex:1;" onclick="window.openDateModal(document.getElementById('d-date').value, (val) => { document.getElementById('d-date').value = val; document.getElementById('date-btn').innerText = val; })">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Дата</label>
                        <input type="hidden" id="d-date" value="${getTodayDateString()}">
                        <div id="date-btn" onclick="window.openDateModal(document.getElementById('d-date').value, (val) => { document.getElementById('d-date').value = val; document.getElementById('date-btn').innerText = val; })" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; cursor:pointer; box-sizing:border-box;">${getTodayDateString()}</div>
                    </div>
                    <div style="flex:1;" onclick="window.openTimeModal(document.getElementById('d-time').value, (val) => { document.getElementById('d-time').value = val; document.getElementById('time-btn').innerText = val; })">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Время</label>
                        <input type="hidden" id="d-time" value="${getCurrentTimeString()}">
                        <div id="time-btn" onclick="window.openTimeModal(document.getElementById('d-time').value, (val) => { document.getElementById('d-time').value = val; document.getElementById('time-btn').innerText = val; })" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; cursor:pointer; box-sizing:border-box;">${getCurrentTimeString()}</div>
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

                

                <div style="display:flex; gap:10px; margin-bottom:12px;">
                    <div style="flex:1;">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Начало работ</label>
                        <div id="start-btn" onclick="window.openTimeModal(document.getElementById('d-start-time').value || '09:00', (val) => { document.getElementById('d-start-time').value = val; this.innerText = val; })" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; cursor:pointer; box-sizing:border-box;">09:00</div>
                        <input type="hidden" id="d-start-time" value="09:00">
                    </div>
                    <div style="flex:1;">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Окончание работ</label>
                        <div id="end-btn" onclick="window.openTimeModal(document.getElementById('d-end-time').value || '18:00', (val) => { document.getElementById('d-end-time').value = val; this.innerText = val; })" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; cursor:pointer; box-sizing:border-box;">18:00</div>
                        <input type="hidden" id="d-end-time" value="18:00">
                    </div>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Часы (если не считаете по времени)</label>
                    <input id="d-hours" type="number" step="0.5" placeholder="0" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; box-sizing:border-box;">
                </div>

                ${renderWorksBlock(workOptions)}
                ${renderIncidentsBlock()}
                ${renderNeedsBlock()}
                ${renderBlocksBlock()}
                ${renderPhotosBlock()}

                <div style="margin-bottom:20px;">
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Комментарий (необязательно)</label>
                    <input id="d-comment" type="text" placeholder="Например: Стена была кривая..." style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; box-sizing:border-box;">
                </div>
                
                <div style="margin-bottom:20px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Кто выполнял</label>
                    <div style="background:var(--bg3); padding:12px; border-radius:8px; max-height:120px; overflow-y:auto;">${workersHtml}</div>
                </div>
                
                <button id="d-save-btn" style="width:100%; padding:16px; background:var(--accent); color:white; border:none; border-radius:10px; font-size:16px; font-weight:600; cursor:pointer;">Сохранить</button>
            </div>
        </div>
    `;

    // Инициализируем логику блоков
    initWorksBlock(workOptions);
    initIncidentsBlock();
    initNeedsBlock(materialOptions);
    initBlocksBlock();
    const selectedFiles = initPhotosBlock();

    // Логика сохранения
    document.getElementById('d-save-btn').onclick = async () => {
        const btn = document.getElementById('d-save-btn');
        const objectId = document.getElementById('d-object').value;
        const dateVal = document.getElementById('d-date').value;
        const timeVal = document.getElementById('d-time').value;
        const subworkId = document.getElementById('d-subwork').value;
        const startTime = document.getElementById('d-start-time').value;
        const endTime = document.getElementById('d-end-time').value;
        const createdAt = new Date().toISOString(); // Всегда текущее время
        const text = document.getElementById('d-comment').value.trim();
        const hours = parseFloat(document.getElementById('d-hours').value) || 0;

        
        // Собираем данные из блоков
        const works = collectWorks();
        const incidents = collectIncidents();
        const needs = collectNeeds();
        const blocks = collectBlocks();

        if (!text && works.length === 0 && incidents.length === 0 && needs.length === 0 && blocks.length === 0) {
            return alert('Заполните хотя бы одно поле');
        }

        btn.disabled = true; btn.textContent = 'Сохранение...';

        try {
            const user = await getCurrentUser();
            if (!user) throw new Error('Вы не авторизованы');

            // --- ГЕНЕРАЦИЯ УМНОГО НОМЕРА ---
            let prefix = 'GEN';
            if (objectId) {
                const selectedObj = objects.find(o => String(o.id) === String(objectId));
                if (selectedObj && selectedObj.code) prefix = selectedObj.code;
            }
            const year = new Date().getFullYear();
            const searchPrefix = `${prefix}-${year}-`;
            const { data: lastEntries } = await supabase.from('diary_entries').select('report_number').like('report_number', searchPrefix + '%').order('report_number', { ascending: false }).limit(1);
            
            let seqNum = 1;
            if (lastEntries && lastEntries.length > 0 && lastEntries[0].report_number) {
                const parts = lastEntries[0].report_number.split('-');
                seqNum = parseInt(parts[2]) + 1;
            }
            const nextReportNumber = `${searchPrefix}${String(seqNum).padStart(4, '0')}`;
            // ------------------------------

            const { data: entry, error: entryError } = await supabase.from('diary_entries').insert([{ object_id: objectId || null, text, hours, created_by: user.id, created_at: createdAt, subwork_id: subworkId || null, start_time: startTime || null, end_time: endTime || null, report_number: nextReportNumber }]).select().single();
            if (entryError) throw entryError;

            if (works.length > 0) {
                for (const w of works) {
                    const workId = parseInt(w.work_id);
                    if (!workId) continue;
                    let { data: existingTask } = await supabase.from('tasks')
                        .select('id')
                        .eq('work_id', workId)
                        .eq('object_id', objectId)
                        .limit(1)
                        .maybeSingle();
                    let taskId = existingTask?.id;
                    if (!taskId) {
                        const { data: createdTask } = await supabase.from('tasks').insert([{
                            object_id: objectId || null,
                            work_id: workId,
                            title: w.name || 'Задача по работе',
                            status: 'new',
                            domain: 'work',
                            source: 'diary'
                        }]).select().single();
                        taskId = createdTask?.id;
                    }
                    if (taskId) {
                        await supabase.from('diary_tasks').insert([{ diary_id: entry.id, task_id: taskId }]);
                        await supabase.from('task_progress').insert([{
                            task_id: taskId,
                            user_id: user.id,
                            work_date: createdAt,
                            hours: hours || null,
                            qty: w.qty || null,
                            unit: w.unit || null,
                            description: text || null,
                            raw_text: text || null,
                            source: 'diary'
                        }]);
                    }
                }
            }

            
            const selectedWorkers = Array.from(document.querySelectorAll('.worker-checkbox:checked')).map(cb => cb.value);
            const workersToInsert = selectedWorkers.map(wId => ({ diary_id: entry.id, worker_id: wId }));
            await supabase.from('diary_workers').insert(workersToInsert);

            const events = [];
            incidents.forEach(i => events.push({ diary_id: entry.id, event_type: 'incident', description: i.description }));
            needs.forEach(n => events.push({ diary_id: entry.id, event_type: 'need', entity_type: 'catalog_item', entity_id: n.catalog_item_id, quantity: n.quantity }));
            blocks.forEach(b => events.push({ diary_id: entry.id, event_type: 'block', description: b.description }));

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
