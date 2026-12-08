 import { db } from '../api/supabase.js';
import { fetchAlbums, fetchAlbumPreview, fetchAlbumPhotos, createAlbum } from '../api/albums_folders.js';
import { getPublicUrl, createPhoto, linkPhoto } from '../api/photos.js';

export async function renderAlbumsTab() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">Загрузка альбомов...</div>';
    try {
        const albums = await fetchAlbums();
        let html = '<div style="padding: 80px 15px 100px 15px; max-width: 800px; margin: 0 auto;">';
        
        html += `<button onclick="window.openCreateAlbumModal()" style="width: 100%; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 12px; font-size: 16px; font-weight: bold; cursor: pointer; margin-bottom: 20px; position: relative; z-index: 10005; box-shadow: 0 4px 12px rgba(0,122,255,0.4);">+ Создать альбом</button>`;

        if (!albums || albums.length === 0) {
            html += '<div style="text-align: center; color: var(--fg-dim); margin-top: 30px;">Альбомов пока нет.</div>';
        } else {
            html += '<div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">';
            for (const a of albums) {
                const previews = await fetchAlbumPreview(a.id);
                const p = previews || [];
                let mosaic = '';
                if (p.length === 0) {
                    mosaic = '<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--fg-dim); font-size: 40px; background: var(--bg3);">📁</div>';
                } else {
                    mosaic = '<div style="display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; width: 100%; height: 100%; gap: 2px;">';
                    for (let i = 0; i < 4; i++) {
                        if (p[i]) {
                            mosaic += `<img src="${getPublicUrl(p[i])}" style="width: 100%; height: 100%; object-fit: cover; display: block;">`;
                        } else {
                            mosaic += `<div style="background: var(--bg3);"></div>`;
                        }
                    }
                    mosaic += '</div>';
                }
                html += `<div onclick="window.openAlbum('${a.id}')" style="background: var(--bg2); border-radius: 12px; border: 1px solid var(--bg3); cursor: pointer; overflow: hidden; position: relative; z-index: 10;">
                    <div style="width: 100%; aspect-ratio: 1; overflow: hidden;">${mosaic}</div>
                    <div style="padding: 10px; color: var(--fg); font-size: 14px; text-align: center; font-weight: 600;">${a.name}</div>
                </div>`;
            }
            html += '</div>';
        }
        html += '</div>';
        container.innerHTML = html;
    } catch (err) {
        container.innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${err.message}</div>`;
    }
}

export async function openAlbum(id) {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">Загрузка альбома...</div>';
    try {
        const photos = await fetchAlbumPhotos(id);
        let html = '<div style="padding: 80px 15px 100px 15px; max-width: 800px; margin: 0 auto;">';
        
        html += `<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <button onclick="window.switchGalleryTab('albums')" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; font-size: 15px; display: flex; align-items: center; gap: 5px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад
            </button>
            <h2 style="color: var(--fg); margin: 0; font-size: 18px;">Фото в альбоме</h2>
            <button onclick="window.deleteAlbum('${id}')" style="background: transparent; border: none; color: #ff453a; cursor: pointer; font-size: 15px;">Удалить</button>
        </div>`;

        html += `
            <div style="margin-bottom: 20px; display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
                <button onclick="document.getElementById('album-photo-input').click()" style="padding: 12px 20px; background: var(--accent); color: white; border: none; border-radius: 20px; font-size: 14px; font-weight: bold; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    С телефона
                </button>
                <button onclick="window.openGalleryPicker('${id}')" style="padding: 12px 20px; background: var(--bg3); color: var(--fg); border: 1px solid var(--border); border-radius: 20px; font-size: 14px; font-weight: bold; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                    Из галереи
                </button>
                <input type="file" id="album-photo-input" accept="image/*" multiple style="display: none;" onchange="window.uploadToAlbum(event, '${id}')">
            </div>

        `;
        if (!photos || photos.length === 0) {
            html += '<div style="text-align: center; color: var(--fg-dim); margin-top: 30px;">В альбоме пока нет фото.</div>';
        } else {
            html += '<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px;">';
            photos.forEach(ph => {
                html += `<div style="position: relative; aspect-ratio: 1; border-radius: 8px; overflow: hidden; background: #000;">
                    <img src="${getPublicUrl(ph.storage_path)}" style="width: 100%; height: 100%; object-fit: cover; display: block;">
                    <button onclick="window.removePhotoFromAlbum('${id}', '${ph.id}')" style="position: absolute; top: 5px; right: 5px; background: rgba(255,0,0,0.8); color: white; border: none; border-radius: 50%; width: 24px; height: 24px; font-size: 14px; cursor: pointer;">&times;</button>
                </div>`;
            });
            html += '</div>';
        }
        html += '</div>';
        container.innerHTML = html;
    } catch (err) {
        container.innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${err.message}</div>`;
    }
}

window.openCreateAlbumModal = function() {
    const overlay = document.createElement('div');
    overlay.id = 'album-create-overlay';
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.8); z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 20px; box-sizing: border-box; opacity: 0; transition: opacity 0.2s;';

    const modal = document.createElement('div');
    modal.style.cssText = 'width: 100%; max-width: 400px; background: var(--bg2); border-radius: 16px; padding: 24px; border: 1px solid var(--border); transform: scale(0.9); transition: transform 0.2s;';

    modal.innerHTML = `
        <h3 style="margin: 0 0 15px 0; color: var(--fg); font-size: 18px;">Новый альбом</h3>
        <input type="text" id="new-album-name" placeholder="Введите название..." style="width: 100%; padding: 12px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none; margin-bottom: 15px;">
        
        <div style="margin-bottom: 20px;">
            <button onclick="document.getElementById('new-album-files').click()" style="width: 100%; padding: 12px; background: var(--bg3); border: 1px dashed var(--fg-dim); color: var(--fg); border-radius: 10px; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Добавить фото
            </button>
            <input type="file" id="new-album-files" accept="image/*" multiple style="display: none;" onchange="window.handleNewAlbumFiles(event)">
            <div id="new-album-preview" style="display: flex; gap: 5px; overflow-x: auto; margin-top: 10px;"></div>
        </div>

        <div style="display: flex; gap: 10px;">
            <button onclick="window.closeAlbumModal()" style="flex: 1; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 10px; font-size: 15px; cursor: pointer;">Отмена</button>
            <button id="create-album-submit" style="flex: 1; padding: 12px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 15px; font-weight: bold; cursor: pointer;">Создать</button>
        </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    setTimeout(() => {
        overlay.style.opacity = '1';
        modal.style.transform = 'scale(1)';
        document.getElementById('new-album-name').focus();
    }, 10);

    window._newAlbumFiles = [];
    window.handleNewAlbumFiles = function(e) {
        const files = Array.from(e.target.files);
        window._newAlbumFiles = files;
        const preview = document.getElementById('new-album-preview');
        preview.innerHTML = '';
        files.forEach(f => {
            const url = URL.createObjectURL(f);
            preview.innerHTML += `<img src="${url}" style="width: 40px; height: 40px; border-radius: 6px; object-fit: cover;">`;
        });
    };

    document.getElementById('create-album-submit').onclick = async () => {
        const name = document.getElementById('new-album-name').value.trim();
        if (!name) return alert('Введите название');
        
        const btn = document.getElementById('create-album-submit');
        btn.textContent = 'Создание...';
        btn.disabled = true;

        try {
            const newAlbum = await createAlbum(name, null);
            
            if (window._newAlbumFiles && window._newAlbumFiles.length > 0) {
                btn.textContent = 'Загрузка фото...';
                for (const file of window._newAlbumFiles) {
                    try {
                        const ext = file.name.split('.').pop() || 'jpg';
                        const fileName = `gallery/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
                        const { error: uploadError } = await db.storage.from('photos').upload(fileName, file);
                        if (uploadError) throw uploadError;
                        const newPhoto = await createPhoto({ storagePath: fileName, mime: file.type, size: file.size });
                        await linkPhoto(newPhoto.id, 'album', newAlbum.id);
                    } catch (uploadErr) {
                        console.error('Ошибка загрузки фото:', uploadErr);
                    }
                }
            }
            
            window.closeAlbumModal();
            openAlbum(newAlbum.id);
        } catch (err) {
            alert('Ошибка создания: ' + err.message);
            btn.textContent = 'Создать';
            btn.disabled = false;
        }
    };
    
    overlay.onclick = (e) => { if (e.target === overlay) window.closeAlbumModal(); };
};

window.closeAlbumModal = function() {
    const overlay = document.getElementById('album-create-overlay');
    if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => overlay.remove(), 200);
    }
};

window.uploadToAlbum = async function(event, albumId) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    const btn = event.target.previousElementSibling;
    const originalText = btn.innerHTML;
    btn.innerHTML = 'Загрузка...';
    btn.disabled = true;

    for (const file of files) {
        try {
            const ext = file.name.split('.').pop() || 'jpg';
            const fileName = `gallery/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
            
            const { error: uploadError } = await db.storage.from('photos').upload(fileName, file);
            if (uploadError) throw uploadError;

            const newPhoto = await createPhoto({ storagePath: fileName, mime: file.type, size: file.size });
            await linkPhoto(newPhoto.id, 'album', albumId);
        } catch (err) {
            alert('Ошибка загрузки: ' + err.message);
        }
    }
    
    btn.innerHTML = originalText;
    btn.disabled = false;
    openAlbum(albumId);
};

export async function removePhotoFromAlbum(albumId, photoId) {
    if (!confirm('Удалить фото из альбома?')) return;
    try {
        const { error } = await db.from('photo_links').delete().eq('link_type', 'album').eq('link_id', albumId).eq('photo_id', photoId);
        if (error) throw error;
        window.openAlbum(albumId);
    } catch (err) { alert('Ошибка: ' + err.message); }
}

export async function deleteAlbum(id) {
    if (!confirm('Удалить весь альбом?')) return;
    try {
        const { error } = await db.from('photo_albums').delete().eq('id', id);
        if (error) throw error;
        window.switchGalleryTab('albums');
    } catch (err) { alert('Ошибка: ' + err.message); }
}

window.renderAlbumsTab = renderAlbumsTab;
window.openAlbum = openAlbum;
window.removePhotoFromAlbum = removePhotoFromAlbum;
window.deleteAlbum = deleteAlbum;
