import { db } from '../api/supabase.js';
import { createPhoto, linkPhoto, unlinkPhoto } from '../api/photos.js';

export function openCategoryPicker(callback) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.7); z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 10px; box-sizing: border-box;';
    const modal = document.createElement('div');
    modal.style.cssText = 'width: 100%; max-width: 400px; background: var(--bg2); border-radius: 16px; padding: 16px; border: 1px solid var(--border);';
    let selectedCategory = 'none';
    const categories = [{ id: 'works', label: 'Работы' }, { id: 'docs', label: 'Документы' }, { id: 'questions', label: 'Вопросы' }, { id: 'drawings', label: 'Чертежи' }, { id: 'hidden', label: 'Скрытые работы' }, { id: 'none', label: 'Без категории' }];
    let buttonsHtml = '';
    categories.forEach(cat => { buttonsHtml += `<button onclick="window._selectCategory('${cat.id}')" id="cat-btn-${cat.id}" style="padding: 10px; border-radius: 8px; border: 1px solid var(--bg3); background: ${cat.id === 'none' ? 'var(--accent)' : 'var(--bg2)'}; color: ${cat.id === 'none' ? 'white' : 'var(--fg)'}; font-size: 14px; cursor: pointer; margin-bottom: 8px; width: 100%; text-align: left;">${cat.label}</button>`; });
    modal.innerHTML = `<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;"><h3 style="margin: 0; color: var(--fg); font-size: 16px;">В какую категорию добавить?</h3></div><div id="cat-buttons-container">${buttonsHtml}</div><div style="display: flex; gap: 10px; margin-top: 15px;"><button onclick="window._cancelCategoryPicker()" style="flex: 1; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 10px; font-size: 15px; cursor: pointer;">Отмена</button><button onclick="window._confirmCategory()" style="flex: 1; padding: 12px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 15px; font-weight: bold; cursor: pointer;">Сохранить</button></div>`;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    window._selectCategory = function(catId) {
        selectedCategory = catId;
        categories.forEach(cat => {
            const btn = document.getElementById('cat-btn-' + cat.id);
            if (btn) { btn.style.background = (cat.id === catId) ? 'var(--accent)' : 'var(--bg2)'; btn.style.color = (cat.id === catId) ? 'white' : 'var(--fg)'; }
        });
    };
    window._cancelCategoryPicker = function() { overlay.remove(); };
    window._confirmCategory = function() { overlay.remove(); callback(selectedCategory); };
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
}

export async function uploadTaskPhoto(taskId, input) {
    if (!input.files || input.files.length === 0) return;
    window.openSmartCategoryPicker(Array.from(input.files), taskId);
    input.value = '';
}

export async function deleteTaskPhoto(photoId, taskId) {
    if (!photoId) return;
    window.showConfirm('Удалить это фото?', async () => {
        try {
            await unlinkPhoto(photoId, 'task', taskId);
            if (window.openTaskDetail && taskId) window.openTaskDetail(taskId);
        } catch (err) { alert('Ошибка отвязки: ' + err.message); }
    });
}

// Функция сжатия изображения перед загрузкой
async function compressImage(file, maxWidth = 1200) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.8);
            };
            img.onerror = () => resolve(file); // Если не удалось сжать, отдаем оригинал
        };
        reader.onerror = () => resolve(file);
    });
}

window.openSmartCategoryPicker = function(files, taskId) {
    const categories = [{ id: 'works', label: 'Работы' }, { id: 'docs', label: 'Документы' }, { id: 'questions', label: 'Вопросы' }, { id: 'drawings', label: 'Чертежи' }, { id: 'hidden', label: 'Скрытые работы' }, { id: 'none', label: 'Без категории' }];
    let currentFiles = [...files];
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.8); z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 10px; box-sizing: border-box;';
    const modal = document.createElement('div');
    modal.style.cssText = 'width: 100%; max-width: 500px; max-height: 90vh; background: var(--bg2); border-radius: 16px; padding: 16px; border: 1px solid var(--border); display: flex; flex-direction: column; box-sizing: border-box;';
    modal.innerHTML = `<h3 style="margin: 0 0 15px 0; color: var(--fg); font-size: 18px;">Добавить фото (${files.length})</h3><div id="smart-picker-list" style="flex: 1; overflow-y: auto; margin-bottom: 15px; display: flex; flex-direction: column; gap: 10px;"></div><div style="display: flex; gap: 10px;"><button id="smart-picker-cancel" style="flex: 1; padding: 14px; background: var(--bg3); color: var(--fg); border: none; border-radius: 10px; font-size: 15px; cursor: pointer;">Отмена</button><button id="smart-picker-save" style="flex: 1; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 15px; font-weight: bold; cursor: pointer;">Сохранить</button></div>`;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    const listContainer = modal.querySelector('#smart-picker-list');
    
    function renderList() {
        listContainer.innerHTML = '';
        currentFiles.forEach((file, index) => {
            const url = URL.createObjectURL(file);
            const row = document.createElement('div');
            row.style.cssText = 'display: flex; align-items: center; gap: 10px; padding-bottom: 10px; border-bottom: 1px solid var(--bg3);';
            row.innerHTML = `<img src="${url}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px; flex-shrink: 0;"><div style="flex: 1;"><select data-index="${index}" style="width: 100%; padding: 8px; background: var(--bg3); color: var(--fg); border: 1px solid var(--border); border-radius: 6px; font-size: 13px;">${categories.map(c => `<option value="${c.id}" ${c.id === 'none' ? 'selected' : ''}>${c.label}</option>`).join('')}</select></div><button data-delete="${index}" style="background: transparent; border: none; color: #ff3b30; cursor: pointer; padding: 5px;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>`;
            row.querySelector('[data-delete]').onclick = () => { currentFiles.splice(index, 1); if (currentFiles.length === 0) { overlay.remove(); } else { renderList(); } };
            listContainer.appendChild(row);
        });
    }
    renderList();
    modal.querySelector('#smart-picker-cancel').onclick = () => overlay.remove();
    
    modal.querySelector('#smart-picker-save').onclick = async () => {
        const saveBtn = modal.querySelector('#smart-picker-save');
        saveBtn.textContent = 'Загрузка...';
        saveBtn.disabled = true;
        saveBtn.style.opacity = '0.5';

        const selects = listContainer.querySelectorAll('select');
        for (let i = 0; i < currentFiles.length; i++) {
            const file = currentFiles[i];
            const category = selects[i] ? selects[i].value : 'none';
            try {
                // Сжимаем фото перед загрузкой
                const compressedBlob = await compressImage(file);
                
                const ext = 'jpg';
                const fileName = `gallery/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
                
                // Пытаемся загрузить до 3 раз
                let uploadError = null;
                for (let attempt = 0; attempt < 3; attempt++) {
                    const { error } = await db.storage.from('photos').upload(fileName, compressedBlob, { contentType: 'image/jpeg' });
                    uploadError = error;
                    if (!error) break;
                    await new Promise(r => setTimeout(r, 1000)); // Пауза перед повтором
                }
                
                if (uploadError) throw new Error('Storage: ' + uploadError.message);
                
                const newPhoto = await createPhoto({ storagePath: fileName, mime: 'image/jpeg', size: compressedBlob.size, category });
                if (!newPhoto) throw new Error('DB: createPhoto вернул пусто');
                if (taskId) await linkPhoto(newPhoto.id, 'task', taskId);
            } catch (err) {
                alert('❌ ОШИБКА: ' + err.message);
                saveBtn.textContent = 'Сохранить';
                saveBtn.disabled = false;
                saveBtn.style.opacity = '1';
                return;
            }
        }
        overlay.remove();
        if (window.openTaskDetail && taskId) window.openTaskDetail(taskId);
        if (window.openPhotos) window.openPhotos();
    };
};

window.openCategoryPicker = openCategoryPicker;
window.uploadTaskPhoto = uploadTaskPhoto;
window.deleteTaskPhoto = deleteTaskPhoto;
