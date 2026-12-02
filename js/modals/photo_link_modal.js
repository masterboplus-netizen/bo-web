import { db } from '../api/supabase.js';
import { linkPhoto, unlinkPhoto, fetchPhotoLinks } from '../api/photos.js';

export async function openPhotoLinkModal(photoId) {
    // Загружаем объекты и задачи
    const { data: objects } = await db.from('objects').select('id, name');
    const { data: tasks } = await db.from('tasks').select('id, title, object_id');
    
    // Загружаем текущие привязки этого фото
    const currentLinks = await fetchPhotoLinks(photoId);
    const linkedIds = currentLinks.map(l => \`\${l.link_type}_\${l.link_id}\`);

    const overlay = document.createElement('div');
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.8); z-index: 100001; display: flex; align-items: center; justify-content: center; padding: 10px; box-sizing: border-box;';

    const modal = document.createElement('div');
    modal.style.cssText = 'width: 100%; max-width: 500px; max-height: 80vh; background: var(--bg2); border-radius: 16px; padding: 16px; border: 1px solid var(--border); display: flex; flex-direction: column; box-sizing: border-box;';

    let listHtml = '<div style="flex: 1; overflow-y: auto; margin-bottom: 15px; display: flex; flex-direction: column; gap: 8px;">';

    // Рендерим Объекты
    if (objects && objects.length > 0) {
        listHtml += '<div style="color: var(--fg-dim); font-size: 12px; margin-top: 5px; text-transform: uppercase;">Объекты</div>';
        objects.forEach(obj => {
            const isChecked = linkedIds.includes(\`object_\${obj.id}\`) ? 'checked' : '';
            listHtml += \`
                <label style="display: flex; align-items: center; gap: 10px; padding: 10px; background: var(--bg3); border-radius: 8px; cursor: pointer;">
                    <input type="checkbox" class="link-cb" data-type="object" data-id="\${obj.id}" \${isChecked} style="width: 20px; height: 20px; accent-color: var(--accent);">
                    <span style="color: var(--fg); font-size: 15px;">\${obj.name}</span>
                </label>
            \`;
        });
    }

    // Рендерим Задачи
    if (tasks && tasks.length > 0) {
        listHtml += '<div style="color: var(--fg-dim); font-size: 12px; margin-top: 15px; text-transform: uppercase;">Задачи</div>';
        tasks.forEach(t => {
            const isChecked = linkedIds.includes(\`task_\${t.id}\`) ? 'checked' : '';
            listHtml += \`
                <label style="display: flex; align-items: center; gap: 10px; padding: 10px; background: var(--bg3); border-radius: 8px; cursor: pointer;">
                    <input type="checkbox" class="link-cb" data-type="task" data-id="\${t.id}" \${isChecked} style="width: 20px; height: 20px; accent-color: var(--accent);">
                    <span style="color: var(--fg); font-size: 15px;">\${t.title}</span>
                </label>
            \`;
        });
    }

    if (listHtml === '<div style="flex: 1; overflow-y: auto; margin-bottom: 15px; display: flex; flex-direction: column; gap: 8px;">') {
        listHtml += '<div style="text-align: center; color: var(--fg-dim); padding: 20px;">Нет доступных объектов или задач</div>';
    }
    listHtml += '</div>';

    modal.innerHTML = \`
        <h3 style="margin: 0 0 15px 0; color: var(--fg); font-size: 18px;">Привязать фото к...</h3>
        \${listHtml}
        <div style="display: flex; gap: 10px;">
            <button id="cancel-link" style="flex: 1; padding: 14px; background: var(--bg3); color: var(--fg); border: none; border-radius: 10px; font-size: 15px; cursor: pointer;">Отмена</button>
            <button id="save-link" style="flex: 1; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 15px; font-weight: bold; cursor: pointer;">Сохранить</button>
        </div>
    \`;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    modal.querySelector('#cancel-link').onclick = () => overlay.remove();

    modal.querySelector('#save-link').onclick = async () => {
        const checkboxes = modal.querySelectorAll('.link-cb');
        const btn = modal.querySelector('#save-link');
        btn.textContent = 'Сохранение...';
        btn.disabled = true;

        try {
            for (const cb of checkboxes) {
                const type = cb.dataset.type;
                const id = cb.dataset.id;
                const isChecked = cb.checked;
                const wasLinked = linkedIds.includes(\`\${type}_\${id}\`);

                if (isChecked && !wasLinked) {
                    await linkPhoto(photoId, type, id); // Привязываем
                } else if (!isChecked && wasLinked) {
                    await unlinkPhoto(photoId, type, id); // Отвязываем
                }
            }
            overlay.remove();
            // Перерисовываем текущий экран, если это галерея
            if (window.renderPhotos) window.renderPhotos();
            if (window.openPhotos) window.openPhotos();
        } catch (err) {
            alert('Ошибка сохранения связей: ' + err.message);
            btn.textContent = 'Сохранить';
            btn.disabled = false;
        }
    };
}

window.openPhotoLinkModal = openPhotoLinkModal;
