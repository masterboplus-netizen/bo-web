import { getPublicUrl, restorePhotoFromArchive, movePhotoToTrash, fetchArchivedPhotos } from '../api/photos.js';

function closeModal() {
    const m = document.getElementById('archive-modal-overlay');
    if (m) m.remove();
}

function askConfirm(title, onOk) {
    closeModal();
    if (window.showConfirm) window.showConfirm(title, () => onOk());
    else if (confirm(title)) onOk();
}

export async function renderArchiveScreen() {
    closeModal();
    const overlay = document.createElement('div');
    overlay.id = 'archive-modal-overlay';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:99990; background:rgba(0,0,0,0.7); display:flex; align-items:center; justify-content:center; padding:16px;';

    let photos = [];
    let loadError = null;
    try { photos = await fetchArchivedPhotos(); } catch (e) { loadError = e; }

    let inner = `<div style="width:100%; max-width:520px; max-height:80vh; background:var(--bg2); border-radius:16px; border:1px solid var(--bg3); overflow:hidden; display:flex; flex-direction:column;">`;
    inner += `<div style="display:flex; align-items:center; gap:10px; padding:14px 16px; border-bottom:1px solid var(--bg3);">
        <div style="flex:1; font-size:17px; font-weight:600; color:var(--fg);">Архив</div>
        <button onclick="window.closeArchive()" style="background:transparent; border:none; color:var(--fg); font-size:22px; cursor:pointer; padding:4px 8px;">✕</button>
    </div>`;

    inner += `<div style="overflow-y:auto; padding:10px;">`;
    if (loadError) {
        inner += `<div style="color:#ff453a; padding:16px;">Ошибка: ${loadError.message}</div>`;
    } else if (photos.length === 0) {
        inner += `<div style="text-align:center; color:var(--fg-dim); padding:40px 0;">Архив пуст</div>`;
    } else {
        inner += `<div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px;">`;
        photos.forEach(p => {
            const url = getPublicUrl(p.storage_path);
            inner += `<div style="position:relative; aspect-ratio:1; border-radius:8px; overflow:hidden; background:var(--bg3);">
                <img src="${url}" style="width:100%; height:100%; object-fit:cover; display:block;">
                <div style="position:absolute; bottom:0; left:0; right:0; display:flex; gap:4px; padding:6px; background:linear-gradient(transparent, rgba(0,0,0,0.85));">
                    <button onclick="window.restoreFromArchive(${p.id})" style="flex:1; padding:6px; background:var(--accent); color:#fff; border:none; border-radius:6px; font-size:11px; cursor:pointer;">Вернуть</button>
                    <button onclick="window.archiveToTrash(${p.id})" style="flex:1; padding:6px; background:#ff453a; color:#fff; border:none; border-radius:6px; font-size:11px; cursor:pointer;">В корзину</button>
                </div>
            </div>`;
        });
        inner += `</div>`;
    }
    inner += `</div></div>`;

    overlay.innerHTML = inner;
    overlay.onclick = (e) => { if (e.target === overlay) closeModal(); };
    document.body.appendChild(overlay);
}

window.closeArchive = closeModal;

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
