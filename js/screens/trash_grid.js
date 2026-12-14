import { getPublicUrl, restorePhotoFromTrash, deletePhotoPermanently, fetchTrashPhotos } from '../api/photos.js';

export async function renderTrashTab() {
    const container = document.getElementById('gallery-container') ||
                      document.querySelector('.gallery-container') ||
                      document.querySelector('main') ||
                      document.body;

    let photos = [];
    try {
        photos = await fetchTrashPhotos();
    } catch (e) {
        container.innerHTML = `<div style="color:#ff453a; padding:20px;">Ошибка загрузки корзины: ${e.message}</div>`;
        return;
    }

    let html = `<div style="max-width:800px; margin:0 auto; padding-bottom:120px;">`;

    if (photos.length === 0) {
        html += `<div style="text-align:center; color:var(--fg-dim); margin-top:60px;">Корзина пуста</div>`;
    } else {
        html += `<div style="display:flex; justify-content:space-between; align-items:center; padding:10px 15px;">
            <span style="color:var(--fg);">Удалено: ${photos.length}</span>
            <button onclick="window.emptyTrash()" style="background:#ff453a; color:white; border:none; border-radius:10px; padding:8px 14px; cursor:pointer;">Очистить всё</button>
        </div>`;
        html += `<div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px; padding:10px;">`;
        photos.forEach(p => {
            const url = getPublicUrl(p.storage_path);
            html += `<div style="position:relative; aspect-ratio:1; border-radius:8px; overflow:hidden; background:var(--bg3);">
                <img src="${url}" style="width:100%; height:100%; object-fit:cover; display:block;">
                <div style="position:absolute; bottom:0; left:0; right:0; display:flex; gap:4px; padding:6px; background:linear-gradient(transparent, rgba(0,0,0,0.8));">
                    <button onclick="window.restoreFromTrash(${p.id})" style="flex:1; padding:6px; background:var(--accent); color:white; border:none; border-radius:6px; font-size:11px; cursor:pointer;">Вернуть</button>
                    <button onclick="window.deleteFromTrash(${p.id})" style="flex:1; padding:6px; background:#ff453a; color:white; border:none; border-radius:6px; font-size:11px; cursor:pointer;">Удалить</button>
                </div>
            </div>`;
        });
        html += `</div>`;
    }
    html += `</div>`;
    container.innerHTML = html;
}

window.restoreFromTrash = async function(id) {
    if (!confirm('Восстановить фото?')) return;
    try {
        await restorePhotoFromTrash(id);
        renderTrashTab();
    } catch (e) { alert('Ошибка восстановления: ' + e.message); }
};

window.deleteFromTrash = async function(id) {
    if (!confirm('Удалить фото навсегда?')) return;
    try {
        await deletePhotoPermanently(id);
        renderTrashTab();
    } catch (e) { alert('Ошибка удаления: ' + e.message); }
};

window.emptyTrash = async function() {
    if (!confirm('Очистить корзину полностью? Это необратимо.')) return;
    try {
        const photos = await fetchTrashPhotos();
        for (const p of photos) await deletePhotoPermanently(p.id);
        renderTrashTab();
    } catch (e) { alert('Ошибка очистки: ' + e.message); }
};

window.renderTrashTab = renderTrashTab;
