import { supabase } from '../api/supabase.js';
import { getCurrentUser } from '../api/auth.js';

export async function openDiaryCreate() {
    // Создаем модальное окно
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.8); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 20px; box-sizing: border-box;';
    
    const modal = document.createElement('div');
    modal.style.cssText = 'background: var(--bg2); border-radius: 16px; padding: 20px; width: 100%; max-width: 500px; max-height: 90vh; overflow-y: auto; border: 1px solid var(--border);';

    // Получаем список объектов для выпадающего списка
    const { data: objects } = await supabase.from('objects').select('id, name');
    let objectOptions = '<option value="">Выберите объект...</option>';
    if (objects) {
        objects.forEach(obj => {
            objectOptions += `<option value="${obj.id}">${obj.name}</option>`;
        });
    }

    modal.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h3 style="color: var(--fg); margin: 0;">Новая запись</h3>
            <button id="close-diary-modal" style="background: transparent; border: none; color: var(--fg-dim); font-size: 24px; cursor: pointer;">&times;</button>
        </div>

        <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Объект</label>
        <select id="diary-object" style="width: 100%; padding: 12px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 14px;">
            ${objectOptions}
        </select>

        <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Что сделано</label>
        <textarea id="diary-text" placeholder="Опишите выполненную работу..." style="width: 100%; padding: 12px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 14px; min-height: 100px; resize: vertical;"></textarea>

        <label style="color: var(--fg-dim); font-size: 12px; margin-bottom: 5px; display: block;">Затраченное время (часы)</label>
        <input id="diary-hours" type="number" step="0.5" placeholder="Например: 5" style="width: 100%; padding: 12px; margin-bottom: 15px; border-radius: 8px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); font-size: 14px;">

        <div id="diary-error" style="color: #ff453a; font-size: 14px; margin-bottom: 15px; text-align: center; display: none;"></div>

        <button id="save-diary-btn" style="width: 100%; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: 600; cursor: pointer;">Сохранить запись</button>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Закрытие по крестику
    document.getElementById('close-diary-modal').onclick = () => overlay.remove();
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

    // Обработка сохранения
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

            // Закрываем модалку и обновляем ленту
            overlay.remove();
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
