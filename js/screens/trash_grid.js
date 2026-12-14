import { getPublicUrl, restorePhotoFromTrash, deletePhotoPermanently, fetchTrashPhotos } from '../api/photos.js';

function findGalleryContainer() {
    return document.getElementById('gallery-container') ||
           document.querySelector('.gallery-container') ||
           document.querySelector('main') ||
           document.body;
}

function getHeaderHtml(count) {
    return `
    <div id="trash-screen-header" style="position: sticky; top: 0; z-index: 200; background: rgba(13,17,23,0.92); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); display: flex; align-items: center; gap: 12px; height: 60px; padding: 0 12px; border-bottom: 1px solid var(--bg3);">
        <button onclick="window.closeTrash()" style="background: transparent; border: none; color: var(--fg); font-size: 22px; cursor: pointer; padding: 6px 10px; line-height: 1;">←</button>
        <div style="flex: 1; font-size: 17px; font-weight: 600; color: var(--fg);">Корзина</div>
        ${count > 0 ? `<button onclick="window.emptyTrash()" style="background: #ff453a; color: white; border: none; border-radius: 10px; padding: 8px 12px; font-size: 13px; cursor: pointer;">Очистить всё</button>` : ``}
    </div>`;
}

export async function renderTrashScreen() {
    const container = findGalleryContainer();

    let photos = [];
    let loadError = null;
    try {
        photos = await fetchTrashPhotos();
    } catch (e) {
        loadError = e;
    }

    let html = `<div id="trash-screen-root" style="max-width: 800px; margin: 0 auto; padding-bottom: 40px; min-height: 100vh; background: var(--bg);">`;
    html += getHeaderHtml(photos.length);

    if (loadError) {
        html += `<div style="color:#ff453a; padding:20px;">Ошибка загрузки корзины: ${loadError.message}</div>`;
    } else if (photos.length === 0) {
        html += `<div style="text-align:center; color:var(--fg-dim); margin-top:60px;">Корзина пуста</div>`;
    } else {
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

    // Скрываем капсулу табов, пока открыта корзина (если она в body)
    const capsule = document.getElementById('global-gallery-capsule-container');
    if (capsule) capsule.style.display = 'none';

    container.innerHTML = html;
}

window.closeTrash = function() {
    const capsule = document.getElementById('global-gallery-capsule-container');
    if (capsule) capsule.style.display = '';
    if (window.renderPhotos) window.renderPhotos();
};

window.restoreFromTrash = async function(id) {
    if (!confirm('Восстановить фото?')) return;
    try {
        await restorePhotoFromTrash(id);
        renderTrashScreen();
    } catch (e) { alert('Ошибка восстановления: ' + e.message); }
};

window.deleteFromTrash = async function(id) {
    if (!confirm('Удалить фото навсегда?')) return;
    try {
        await deletePhotoPermanently(id);
        renderTrashScreen();
    } catch (e) { alert('Ошибка удаления: ' + e.message); }
};

window.emptyTrash = async function() {
    if (!confirm('Очистить корзину полностью? Это необратимо.')) return;
    try {
        const photos = await fetchTrashPhotos();
        for (const p of photos) await deletePhotoPermanently(p.id);
        renderTrashScreen();
    } catch (e) { alert('Ошибка очистки: ' + e.message); }
};

window.renderTrashScreen = renderTrashScreen;
window.renderTrashTab = renderTrashScreen; // совместимость
