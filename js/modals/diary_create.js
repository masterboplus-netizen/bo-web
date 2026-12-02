import { supabase } from '../api/supabase.js';
import { getCurrentUser } from '../api/auth.js';

export async function openDiaryCreate() {
    const container = document.getElementById('app-content');
    
    // Сразу показываем лоадер, пока грузим объекты и задачи
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка формы...</div>';

    // Получаем список объектов
    const { data: objects } = await supabase.from('objects').select('id, name');
    let objectOptions = '<option value="">Выберите объект...</option>';
    if (objects) {
        objects.forEach(obj => {
            objectOptions += `<option value="${obj.id}">${obj.name}</option>`;
        });
    }

    // Рисуем полноценный экран
    container.innerHTML = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; padding-bottom: 100px;">
            <button onclick="window.renderDiary()" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; margin-bottom: 15px; font-size: 14px; display: flex; align-items: center; gap: 8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад в Дневник
            </button>
            
            <h2 style="color: var(--fg); margin-bottom: 20px;">Новая запись в Дневник</h2>

            <div style="background: var(--bg2); border-radius: 12px; padding: 20px; border: 1px solid var(--bg3);">
                
                <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Объект</label>
                <select id="diary-object" style="width: 100%; padding: 12px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 15px;">
                    ${objectOptions}
                </select>

                <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Что сделано (текст или голос)</label>
                <textarea id="diary-text" placeholder="Опишите выполненную работу..." style="width: 100%; padding: 12px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 15px; min-height: 120px; resize: vertical;"></textarea>

                <label style="color: var(--fg-dim); font-size: 13px; margin-bottom: 5px; display: block;">Затраченное время (часы)</label>
                <input id="diary-hours" type="number" step="0.5" placeholder="Например: 5" style="width: 100%; padding: 12px; margin-bottom: 20px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 15px;">

                <!-- Заглушки для будущих полей (Фото, Бригада, Задачи) -->
                <div style="margin-bottom: 20px; padding: 15px; border: 1px dashed var(--bg3); border-radius: 8px; text-align: center;">
                    <p style="color: var(--fg-dim); font-size: 13px; margin-bottom: 10px;">📸 Фотофиксация и Бригада</p>
                    <button onclick="alert('Добавление фото и выбор мастеров появятся на следующем шаге!')" style="background: var(--bg3); color: var(--fg); border: none; padding: 10px 15px; border-radius: 8px; font-size: 14px; cursor: pointer;">Добавить фото / Выбрать мастеров</button>
                </div>

                <div id="diary-error" style="color: #ff453a; font-size: 14px; margin-bottom: 15px; text-align: center; display: none;"></div>

                <button id="save-diary-btn" style="width: 100%; padding: 15px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: 600; cursor: pointer;">Сохранить запись</button>
            </div>
        </div>
    `;

    // Логика сохранения
    document.getElementById('save-diary-btn').onclick = async () => {
        const objectId = document.getElementById('diary-object').value;
        const text = document.getElementById('diary-text').value.trim();
        const hours = parseFloat(document.getElementById('diary-hours').value) || 0;
        const errorDiv = document.getElementById('diary-error');
        const btn = document.getElementById('save-diary-btn');

        if (!text) {
            errorDiv.textContent = 'Напишите, что было сделано.';
            errorDiv.style.display = 'block';
            return;
        }

        btn.disabled = true;
        btn.textContent = 'Сохранение...';
        errorDiv.style.display = 'none';

        try {
            const user = await getCurrentUser();
            if (!user) throw new Error('Вы не авторизованы');

            // 1. Сохраняем саму запись
            const { data: entry, error: entryError } = await supabase
                .from('diary_entries')
                .insert([{
                    object_id: objectId || null,
                    text: text,
                    hours: hours,
                    created_by: user.id
                }])
                .select()
                .single();

            if (entryError) throw entryError;

            // 2. Привязываем создателя к выполнившим (diary_workers)
            await supabase.from('diary_workers').insert([{
                diary_id: entry.id,
                worker_id: user.id
            }]);

            // Возвращаемся в ленту Дневника
            if (window.renderDiary) window.renderDiary();

        } catch (err) {
            console.error('Ошибка сохранения:', err);
            errorDiv.textContent = err.message || 'Ошибка при сохранении';
            errorDiv.style.display = 'block';
            btn.disabled = false;
            btn.textContent = 'Сохранить запись';
        }
    };
}

window.openDiaryCreate = openDiaryCreate;
