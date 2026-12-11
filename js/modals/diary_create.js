import { supabase } from '../api/supabase.js';
import { getCurrentUser } from '../api/auth.js';

export async function openDiaryCreate() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка формы...</div>';

    // Загружаем объекты
    const { data: objects } = await supabase.from('objects').select('id, name');
    let objectOptions = '<option value="">Выберите объект...</option>';
    if (objects) {
        objects.forEach(obj => {
            objectOptions += `<option value="${obj.id}">${obj.name}</option>`;
        });
    }

    // Загружаем работы из справочника
    const { data: works } = await supabase.from('ref_works').select('id, name, unit').order('sort_order', { ascending: true }).order('name', { ascending: true });
    let workOptions = '';
    if (works) {
        works.forEach(w => {
            workOptions += `<option value="${w.id}">${w.name} (${w.unit})</option>`;
        });
    }

    // Загружаем мастеров
    const { data: profiles } = await supabase.from('profiles').select('id, name');
    let workersHtml = '';
    if (profiles) {
        profiles.forEach(p => {
            workersHtml += `
                <label style="display: flex; align-items: center; gap: 10px; padding: 8px 0; color: var(--fg);">
                    <input type="checkbox" class="worker-checkbox" value="${p.id}" style="width: 20px; height: 20px; accent-color: var(--accent);">
                    ${p.name || 'Мастер'}
                </label>
            `;
        });
    }

    container.innerHTML = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">
            <button onclick="window.renderDiary()" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; margin-bottom: 15px; font-size: 14px; display: flex; align-items: center; gap: 8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад в Дневник
            </button>
            
            <h2 style="color: var(--fg); margin-bottom: 20px;">Новая запись</h2>

            <div style="background: var(--bg2); border-radius: 12px; padding: 20px; border: 1px solid var(--bg3);">
                
                <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Объект</label>
                <select id="diary-object" style="width: 100%; padding: 12px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 15px;">
                    ${objectOptions}
                </select>

                <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Что сделано</label>
                <textarea id="diary-text" placeholder="Опишите выполненную работу..." style="width: 100%; padding: 12px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 15px; min-height: 80px; resize: vertical;"></textarea>

                <!-- БЛОК РАБОТ -->
                <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Выполненные работы (выберите из списка)</label>
                <div id="works-container" style="margin-bottom: 15px;">
                    <div class="work-item" style="display: flex; gap: 10px; margin-bottom: 10px;">
                        <select class="work-select" style="flex: 2; padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg);">
                            <option value="">Выберите работу...</option>
                            ${workOptions}
                        </select>
                        <input type="number" class="work-qty" placeholder="Кол-во" style="flex: 1; padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg);">
                        <button onclick="this.parentElement.remove()" style="background: transparent; border: none; color: #ff453a; cursor: pointer; font-size: 20px;">✕</button>
                    </div>
                </div>
                <button onclick="window.addWorkRow()" style="background: var(--bg3); color: var(--fg); border: 1px dashed var(--border); padding: 10px; border-radius: 8px; font-size: 14px; cursor: pointer; width: 100%; margin-bottom: 15px;">
                    + Добавить еще работу
                </button>

                <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Время (часы)</label>
                <input id="diary-hours" type="number" step="0.5" placeholder="5" style="width: 100%; padding: 12px; margin-bottom: 20px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 15px;">

                <!-- Блок ФОТО -->
                <div style="margin-bottom: 20px;">
                    <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Фотофиксация</label>
                    <input type="file" id="diary-photo-input" accept="image/*" style="display: none;">
                    <div id="photo-preview-container" style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 10px;"></div>
                    <button onclick="document.getElementById('diary-photo-input').click()" style="background: var(--bg3); color: var(--fg); border: 1px dashed var(--border); padding: 10px 15px; border-radius: 8px; font-size: 14px; cursor: pointer; width: 100%;">
                        + Добавить фото
                    </button>
                </div>

                <!-- Блок БРИГАДА -->
                <div style="margin-bottom: 20px;">
                    <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Кто выполнял</label>
                    <div style="background: var(--bg3); border-radius: 8px; padding: 10px; max-height: 150px; overflow-y: auto;">
                        ${workersHtml || '<div style="color: var(--fg-dim); font-size: 13px;">Нет доступных мастеров</div>'}
                    </div>
                </div>

                <div id="diary-error" style="color: #ff453a; font-size: 14px; margin-bottom: 15px; text-align: center; display: none;"></div>

                <button id="save-diary-btn" style="width: 100%; padding: 15px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: 600; cursor: pointer;">Сохранить</button>
            </div>
        </div>
    `;

    // Функция добавления строки работы
    window.addWorkRow = () => {
        const container = document.getElementById('works-container');
        const div = document.createElement('div');
        div.className = 'work-item';
        div.style.cssText = 'display: flex; gap: 10px; margin-bottom: 10px;';
        div.innerHTML = `
            <select class="work-select" style="flex: 2; padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg);">
                <option value="">Выберите работу...</option>
                ${workOptions}
            </select>
            <input type="number" class="work-qty" placeholder="Кол-во" style="flex: 1; padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg);">
            <button onclick="this.parentElement.remove()" style="background: transparent; border: none; color: #ff453a; cursor: pointer; font-size: 20px;">✕</button>
        `;
        container.appendChild(div);
    };

    // Логика превью фото
    let selectedFiles = [];
    document.getElementById('diary-photo-input').onchange = (e) => {
        const files = Array.from(e.target.files);
        selectedFiles = files;
        const preview = document.getElementById('photo-preview-container');
        preview.innerHTML = '';
        files.forEach(file => {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.style.cssText = 'width: 60px; height: 60px; border-radius: 8px; object-fit: cover; border: 1px solid var(--border);';
            preview.appendChild(img);
        });
    };

    // Сохранение
    document.getElementById('save-diary-btn').onclick = async () => {
        const objectId = document.getElementById('diary-object').value;
        const text = document.getElementById('diary-text').value.trim();
        const hours = parseFloat(document.getElementById('diary-hours').value) || 0;
        const errorDiv = document.getElementById('diary-error');
        const btn = document.getElementById('save-diary-btn');

        // Собираем выбранных мастеров
        const selectedWorkers = Array.from(document.querySelectorAll('.worker-checkbox:checked')).map(cb => cb.value);

        // Собираем работы
        const workItems = [];
        document.querySelectorAll('.work-item').forEach(item => {
            const select = item.querySelector('.work-select');
            const qty = item.querySelector('.work-qty');
            if (select.value) {
                workItems.push({ work_id: select.value, qty: parseFloat(qty.value) || 0 });
            }
        });

        if (!text && workItems.length === 0) {
            errorDiv.textContent = 'Напишите текст или выберите работу.';
            errorDiv.style.display = 'block';
            return;
        }

        btn.disabled = true;
        btn.textContent = 'Сохранение...';
        errorDiv.style.display = 'none';

        try {
            const user = await getCurrentUser();
            if (!user) throw new Error('Вы не авторизованы');

            // 1. Создаем запись
            const { data: entry, error: entryError } = await supabase
                .from('diary_entries')
                .insert([{ object_id: objectId || null, text, hours, created_by: user.id }])
                .select()
                .single();
            if (entryError) throw entryError;

            // 2. Привязываем работы
            if (workItems.length > 0) {
                const tasksToInsert = workItems.map(w => ({ 
                    diary_id: entry.id, 
                    task_id: parseInt(w.work_id) 
                }));
                await supabase.from('diary_tasks').insert(tasksToInsert);
            }

            // 3. Привязываем мастеров
            const workersToInsert = selectedWorkers.map(wId => ({ diary_id: entry.id, worker_id: wId }));
            if (!selectedWorkers.includes(user.id)) {
                workersToInsert.push({ diary_id: entry.id, worker_id: user.id });
            }
            await supabase.from('diary_workers').insert(workersToInsert);

            // 4. Загружаем фото
            for (const file of selectedFiles) {
                const fileName = `diary_${entry.id}_${Date.now()}_${file.name.replace(/\s/g, '_')}`;
                const { error: uploadError } = await supabase.storage.from('photos').upload(fileName, file);
                if (uploadError) throw uploadError;
                
                const { data: urlData } = supabase.storage.from('photos').getPublicUrl(fileName);
                
                await supabase.from('diary_photos').insert([{
                    diary_id: entry.id,
                    photo_url: urlData.publicUrl
                }]);
            }

            // Возвращаемся в ленту
            if (window.renderDiary) window.renderDiary();

        } catch (err) {
            console.error('Ошибка сохранения:', err);
            errorDiv.textContent = err.message || 'Ошибка при сохранении';
            errorDiv.style.display = 'block';
            btn.disabled = false;
            btn.textContent = 'Сохранить';
        }
    };
}

window.openDiaryCreate = openDiaryCreate;
