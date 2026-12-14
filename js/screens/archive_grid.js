import { getPublicUrl, restorePhotoFromArchive, movePhotoToTrash, fetchArchivedPhotos } from '../api/photos.js';

function askConfirm(title, onOk) {
    if (window.showConfirm) window.showConfirm(title, onOk);
    else onOk();
}

export async function renderArchiveScreen() {
    const container = document.getElementById('app-content');
    if (!container) return;

    let photos = [];
    let loadError = null;
    try { photos = await fetchArchivedPhotos(); } catch (e) { loadError = e; }
    window._archivedPhotos = photos;

    let html = `<div style="max-width:800px; margin:0 auto; padding-bottom:120px;">`;
    html += `<div style="display:flex; align-items:center; gap:10px; padding:14px 16px; border-bottom:1px solid var(--bg3);">
        <button onclick="window.closeArchive()" style="background:transparent; border:none; color:var(--fg); font-size:22px; cursor:pointer; padding:4px 8px;">←</button>
        <div style="flex:1; font-size:17px; font-weight:600; color:var(--fg);">Архив</div>
    </div>`;

    html += `<div style="padding:10px;">`;
    if (loadError) {
        html += `<div style="color:#ff453a; padding:16px;">Ошибка: ${loadError.message}</div>`;
    } else if (photos.length === 0) {
        html += `<div style="text-align:center; color:var(--fg-dim); padding:40px 0;">Архив пуст</div>`;
    } else {
        html += `<div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px;">`;
        photos.forEach((p, i) => {
            const url = getPublicUrl(p.storage_path);
            html += `<div class="photo-cell" data-id="${p.id}" data-index="${i}" data-mode="archive-full" style="position:relative; aspect-ratio:1; user-select:none; -webkit-touch-callout:none; border-radius:8px; overflow:hidden; background:var(--bg3);">
                <img src="${url}" style="width:100%; height:100%; object-fit:cover; display:block; pointer-events:none; -webkit-touch-callout:none; user-select:none; -webkit-user-drag:none;">
                </div>`;
        });
        html += `</div>`;
    }
    html += `</div></div>`;
    container.innerHTML = html;
    attachArchiveLongPress(container, 'archive-full');
}

window.closeArchive = function() {
    if (window._selectedPhotos) window._selectedPhotos.clear();
    window._selectMode = false;
    const sheet = document.getElementById('photo-action-sheet');
    if (sheet) sheet.remove();
    window._currentSection = 'gallery';
    window._galleryTab = 'photos';
    const capsule = document.getElementById('global-gallery-capsule-container');
    if (capsule) capsule.style.display = '';
    if (window.switchGalleryTab) window.switchGalleryTab('photos');
    else if (window.renderPhotos) window.renderPhotos();
};

window.restoreFromArchive = function(id) {
    askConfirm('Вернуть фото из архива?', async () => {
        try { await restorePhotoFromArchive(id); renderArchiveScreen(); }
        catch (e) { alert('Ошибка: ' + e.message); }
    });
};

window.archiveToTrash = function(id) {
    askConfirm('Переместить фото в корзину?', async () => {
        try { await movePhotoToTrash(id); renderArchiveScreen(); }
        catch (e) { alert('Ошибка: ' + e.message); }
    });
};

window.renderArchiveScreen = renderArchiveScreen;

window.openArchiveFull = function(index) {
    const container = document.getElementById('app-content');
    import('./photos_full.js').then(m => m.renderFullGallery(container, window._archivedPhotos || [], index, 'archive-full'));
};

function attachArchiveLongPress(container, mode) {
    let timer = null;
    let isLong = false;
    container.querySelectorAll('.photo-cell').forEach(cell => {
        cell.addEventListener('pointerdown', (e) => {
            isLong = false;
            timer = setTimeout(() => {
                isLong = true;
                const id = cell.dataset.id;
                if (!window._selectedPhotos) window._selectedPhotos = new Set();
                window._selectedPhotos.clear();
                window._selectedPhotos.add(id);
                if (window.showPhotoActionSheet) window.showPhotoActionSheet(mode);
                if (navigator.vibrate) navigator.vibrate(50);
            }, 500);
        }, { passive: true });

        cell.addEventListener('pointerup', (e) => {
            if (timer) { clearTimeout(timer); timer = null; }
            if (!isLong) {
                const idx = parseInt(cell.dataset.index);
                if (mode === 'archive-full' && window.openArchiveFull) window.openArchiveFull(idx);
            }
            isLong = false;
        }, { passive: true });

        cell.addEventListener('pointermove', () => {
            if (timer) { clearTimeout(timer); timer = null; }
        }, { passive: true });
    });
}
