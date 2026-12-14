import { getPublicUrl, restorePhotoFromTrash, deletePhotoPermanently, fetchTrashPhotos } from '../api/photos.js';

function askConfirm(title, onOk) {
    if (window.showConfirm) window.showConfirm(title, onOk);
    else onOk();
}

function updateCheckmark(el, isSelected) {
    const check = el.querySelector('.checkmark');
    if (!check) return;
    if (isSelected) {
        check.style.background = 'var(--accent)';
        check.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    } else {
        check.style.background = 'rgba(0,0,0,0.3)';
        check.innerHTML = '';
    }
}

function updateCounter() {
    const counter = document.querySelector('#trash-header .select-counter');
    if (counter) counter.textContent = (window._selectedPhotos ? window._selectedPhotos.size : 0);
}

function enterTrashSelectMode() {
    window._selectMode = true;
    const header = document.getElementById('trash-header');
    if (header) {
        const closeBtn = header.querySelector('.trash-close-select');
        if (closeBtn) closeBtn.style.display = 'block';
        const counter = header.querySelector('.select-counter');
        if (counter) counter.style.display = 'block';
        const title = header.querySelector('.trash-title');
        if (title) title.style.display = 'none';
        const clearBtn = header.querySelector('.trash-clear');
        if (clearBtn) clearBtn.style.display = 'none';
    }
    document.querySelectorAll('#trash-grid .photo-cell .checkmark').forEach(c => c.style.display = 'flex');
    updateCounter();
}

function exitTrashSelectMode() {
    window._selectMode = false;
    if (window._selectedPhotos) window._selectedPhotos.clear();
    const sheet = document.getElementById('photo-action-sheet');
    if (sheet) sheet.remove();
    const header = document.getElementById('trash-header');
    if (header) {
        const closeBtn = header.querySelector('.trash-close-select');
        if (closeBtn) closeBtn.style.display = 'none';
        const counter = header.querySelector('.select-counter');
        if (counter) counter.style.display = 'none';
        const title = header.querySelector('.trash-title');
        if (title) title.style.display = 'block';
        const clearBtn = header.querySelector('.trash-clear');
        if (clearBtn) clearBtn.style.display = '';
    }
    document.querySelectorAll('#trash-grid .photo-cell .checkmark').forEach(c => { c.style.display = 'none'; c.style.background = 'rgba(0,0,0,0.3)'; c.innerHTML = ''; });
}

export async function renderTrashScreen() {
    const container = document.getElementById('app-content');
    if (!container) return;

    if (!window._selectedPhotos) window._selectedPhotos = new Set();

    let photos = [];
    let loadError = null;
    try { photos = await fetchTrashPhotos(); } catch (e) { loadError = e; }
    window._trashPhotos = photos;

    let html = `<div style="max-width:800px; margin:0 auto; padding-bottom:120px;">`;
    html += `<div id="trash-header" style="display:flex; align-items:center; gap:10px; padding:14px 16px; border-bottom:1px solid var(--bg3);">
        <button onclick="window.closeTrash()" style="background:transparent; border:none; color:var(--fg); font-size:22px; cursor:pointer; padding:4px 8px;">←</button>
        <button class="trash-close-select" onclick="window.exitTrashSelectMode()" style="background:transparent; border:none; color:var(--fg); font-size:22px; cursor:pointer; padding:4px 8px; display:none;">✕</button>
        <span class="select-counter" style="font-size:18px; color:var(--fg); display:none;">0</span>
        <div class="trash-title" style="flex:1; font-size:17px; font-weight:600; color:var(--fg);">Корзина</div>
        ${photos.length > 0 ? `<button class="trash-clear" onclick="window.emptyTrash()" style="background:#ff453a; color:#fff; border:none; border-radius:10px; padding:7px 10px; font-size:13px; cursor:pointer;">Очистить всё</button>` : ''}
    </div>`;

    html += `<div id="trash-grid" style="padding:10px;">`;
    if (loadError) {
        html += `<div style="color:#ff453a; padding:16px;">Ошибка: ${loadError.message}</div>`;
    } else if (photos.length === 0) {
        html += `<div style="text-align:center; color:var(--fg-dim); padding:40px 0;">Корзина пуста</div>`;
    } else {
        html += `<div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px;">`;
        photos.forEach((p, i) => {
            const url = getPublicUrl(p.storage_path);
            html += `<div class="photo-cell" data-id="${p.id}" data-index="${i}" data-mode="trash-full" style="position:relative; aspect-ratio:1; overflow:hidden; cursor:pointer; background:var(--bg3); border-radius:8px; user-select:none; -webkit-touch-callout:none;">
                <img src="${url}" style="width:100%; height:100%; object-fit:cover; display:block; pointer-events:none; -webkit-touch-callout:none; user-select:none; -webkit-user-drag:none;">
                <div class="checkmark" style="display:none; position:absolute; top:5px; left:5px; width:22px; height:22px; border-radius:50%; align-items:center; justify-content:center; border:2px solid white; background:rgba(0,0,0,0.3); box-shadow:0 1px 3px rgba(0,0,0,0.5);"></div>
            </div>`;
        });
        html += `</div>`;
    }
    html += `</div></div>`;
    container.innerHTML = html;

    attachTrashLongPress(container, 'trash-full');
}

window.exitTrashSelectMode = exitTrashSelectMode;

function attachTrashLongPress(container, mode) {
    let timer = null;
    let isLong = false;
    let startX = 0, startY = 0;

    container.querySelectorAll('#trash-grid .photo-cell').forEach(cell => {
        cell.addEventListener('pointerdown', (e) => {
            isLong = false;
            startX = e.clientX || 0;
            startY = e.clientY || 0;
            timer = setTimeout(() => {
                isLong = true;
                const id = cell.dataset.id;
                if (!window._selectMode) enterTrashSelectMode();
                if (window._selectedPhotos.has(id)) {
                    window._selectedPhotos.delete(id);
                    updateCheckmark(cell, false);
                } else {
                    window._selectedPhotos.add(id);
                    updateCheckmark(cell, true);
                }
                updateCounter();
                if (window.showPhotoActionSheet) window.showPhotoActionSheet(mode);
                if (navigator.vibrate) navigator.vibrate(50);
            }, 500);
        }, { passive: true });

        cell.addEventListener('pointerup', () => {
            if (timer) { clearTimeout(timer); timer = null; }
            if (isLong) { isLong = false; return; }
            const id = cell.dataset.id;
            const idx = parseInt(cell.dataset.index);
            if (window._selectMode) {
                if (window._selectedPhotos.has(id)) {
                    window._selectedPhotos.delete(id);
                    updateCheckmark(cell, false);
                } else {
                    window._selectedPhotos.add(id);
                    updateCheckmark(cell, true);
                }
                updateCounter();
                if (window._selectedPhotos.size === 0) exitTrashSelectMode();
            } else {
                if (window.openTrashFull) window.openTrashFull(idx);
            }
        }, { passive: true });

        cell.addEventListener('pointermove', (e) => {
            if (!timer) return;
            const dx = Math.abs((e.clientX || 0) - startX);
            const dy = Math.abs((e.clientY || 0) - startY);
            if (dx > 10 || dy > 10) { clearTimeout(timer); timer = null; }
        }, { passive: true });
    });
}

window.closeTrash = function() {
    exitTrashSelectMode();
    window._currentSection = 'gallery';
    window._galleryTab = 'photos';
    const capsule = document.getElementById('global-gallery-capsule-container');
    if (capsule) capsule.style.display = '';
    if (window.switchGalleryTab) window.switchGalleryTab('photos');
    else if (window.renderPhotos) window.renderPhotos();
};

window.openTrashFull = function(index) {
    const container = document.getElementById('app-content');
    import('./photos_full.js').then(m => m.renderFullGallery(container, window._trashPhotos || [], index, 'trash-full'));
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
