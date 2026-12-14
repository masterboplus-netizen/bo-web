import { getPublicUrl, restorePhotoFromTrash, deletePhotoPermanently, fetchTrashPhotos } from '../api/photos.js';

function askConfirm(title, onOk) {
    if (window.showConfirm) window.showConfirm(title, onOk);
    else onOk();
}

export async function renderTrashScreen() {
    const container = document.getElementById('app-content');
    if (!container) return;

    let photos = [];
    let loadError = null;
    try { photos = await fetchTrashPhotos(); } catch (e) { loadError = e; }

    let html = `<div style="max-width:800px; margin:0 auto; padding-bottom:120px;">`;
    html += `<div style="display:flex; align-items:center; gap:10px; padding:14px 16px; border-bottom:1px solid var(--bg3);">
        <button onclick="window.closeTrash()" style="background:transparent; border:none; color:var(--fg); font-size:22px; cursor:pointer; padding:4px 8px;">←</button>
        <div style="flex:1; font-size:17px; font-weight:600; color:var(--fg);">Корзина</div>
        ${photos.length > 0 ? `<button onclick="window.emptyTrash()" style="background:#ff453a; color:#fff; border:none; border-radius:10px; padding:7px 10px; font-size:13px; cursor:pointer;">Очистить всё</button>` : ''}
    </div>`;

    html += `<div style="padding:10px;">`;
    if (loadError) {
        html += `<div style="color:#ff453a; padding:16px;">Ошибка: ${loadError.message}</div>`;
    } else if (photos.length === 0) {
        html += `<div style="text-align:center; color:var(--fg-dim); padding:40px 0;">Корзина пуста</div>`;
    } else {
        html += `<div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px;">`;
        photos.forEach(p => {
            const url = getPublicUrl(p.storage_path);
            html += `<div style="position:relative; aspect-ratio:1; border-radius:8px; overflow:hidden; background:var(--bg3);">
                <img src="${url}" style="width:100%; height:100%; object-fit:cover; display:block;">
                <div style="position:absolute; bottom:0; left:0; right:0; display:flex; gap:4px; padding:6px; background:linear-gradient(transparent, rgba(0,0,0,0.85));">
                    <button onclick="window.restoreFromTrash(${p.id})" style="flex:1; padding:6px; background:var(--accent); color:#fff; border:none; border-radius:6px; font-size:11px; cursor:pointer;">Вернуть</button>
                    <button onclick="window.deleteFromTrash(${p.id})" style="flex:1; padding:6px; background:#ff453a; color:#fff; border:none; border-radius:6px; font-size:11px; cursor:pointer;">Удалить</button>
                </div>
            </div>`;
        });
        html += `</div>`;
    }
    html += `</div></div>`;
    container.innerHTML = html;
}

window.closeTrash = function() {
    if (window.renderPhotos) window.renderPhotos();
};

window.restoreFromTrash = function(id) {
    askConfirm('Восстановить фото?', async () => {
        try { await restorePhotoFromTrash(id); renderTrashScreen(); }
        catch (e) { alert('Ошибка восстановления: ' + e.message); }
    });
};

window.deleteFromTrash = function(id) {
    askConfirm('Удалить фото навсегда?', async () => {
        try { await deletePhotoPermanently(id); renderTrashScreen(); }
        catch (e) { alert('Ошибка удаления: ' + e.message); }
    });
};

window.emptyTrash = function() {
    askConfirm('Очистить корзину полностью? Это необратимо.', async () => {
        try {
            const photos = await fetchTrashPhotos();
            for (const p of photos) await deletePhotoPermanently(p.id);
            renderTrashScreen();
        } catch (e) { alert('Ошибка очистки: ' + e.message); }
    });
};

window.renderTrashScreen = renderTrashScreen;
