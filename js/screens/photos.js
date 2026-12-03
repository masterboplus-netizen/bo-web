import { db } from '../api/supabase.js';
import { renderAlbumsTab } from './albums.js';
import { renderFoldersTab } from './folders.js';
import { fetchAllPhotos, getPublicUrl } from '../api/photos.js';

window._galleryFilter = 'all';
window._galleryPhotos = [];
window._galleryIndex = 0;

export async function renderPhotos() {
    window._galleryTab = 'photos'; // Принудительно открываем Фото
    const currentTab = window._galleryTab || 'photos';
    if (currentTab === 'albums') return renderAlbumsTab();
    if (currentTab === 'folders') return renderFoldersTab();

    if (window.setNavActive) window.setNavActive('photos');
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">Загрузка галереи...</div>';

    try {
        let testMsg = '';
        try {
            const { data, error } = await db.from('photos').select('id').limit(1);
            if (error) {
                testMsg = 'ОШИБКА RLS/БАЗЫ: ' + error.message;
            } else {
                testMsg = 'БАЗА ОТВЕЧАЕТ. Записей: ' + (data ? data.length : 0);
            }
        } catch (e) {
            testMsg = 'СИСТЕМНАЯ ОШИБКА: ' + e.message;
        }
        
        container.innerHTML = '<div style="color: lime; padding: 20px; font-size: 18px;">' + testMsg + '</div>';
        
        // Ждём 3 секунды, чтобы прочитать, и грузим дальше
        await new Promise(r => setTimeout(r, 3000));
        
        const photos = await fetchAllPhotos();
        window._galleryPhotos = photos || [];

        let filtered = window._galleryPhotos;
        const filter = window._galleryFilter || 'all';
        if (filter !== 'all') filtered = filtered.filter(p => (p.category || 'none') === filter);

        let html = `<div style="padding: 80px 10px 100px 10px; max-width: 800px; margin: 0 auto;">`;

        if (filtered.length === 0) {
            html += `<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Фото пока нет.</div>`;
        } else {
            html += '<div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; user-select: none;">';
            filtered.forEach((p) => {
                if (!p) return;
                const globalIdx = window._galleryPhotos.findIndex(ph => ph.id === p.id);
                const url = getPublicUrl(p.storage_path);
                html += `<div onclick="window.openFullGallery(${globalIdx})" style="position: relative; aspect-ratio: 1; border-radius: 8px; overflow: hidden; cursor: pointer; background: #000;">
                    <img src="${url}" style="width: 100%; height: 100%; object-fit: cover; display: block;">
                </div>`;
            });
            html += '</div>';
        }
        html += '</div>';

        html += `
            <div style="position: fixed; bottom: 100px; left: 0; width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 15px; box-sizing: border-box; z-index: 10002; pointer-events: none;">
                <div style="display: flex; background: var(--bg2); border-radius: 24px; padding: 4px; border: 1px solid var(--bg3); width: 260px; flex-shrink: 0; box-shadow: 0 4px 12px rgba(0,0,0,0.4); pointer-events: auto;">
                    <button onclick="window.switchGalleryTab('photos')" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: ${currentTab === 'photos' ? 'var(--accent)' : 'transparent'}; color: ${currentTab === 'photos' ? 'white' : 'var(--fg-dim)'}; font-size: 13px; font-weight: bold; cursor: pointer;">Фото</button>
                    <button onclick="window.switchGalleryTab('albums')" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: transparent; color: var(--fg-dim); font-size: 13px; cursor: pointer;">Альбомы</button>
                    <button onclick="window.switchGalleryTab('folders')" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: transparent; color: var(--fg-dim); font-size: 13px; cursor: pointer;">Папки</button>
                </div>
            </div>
        `;

        container.innerHTML = html;
    } catch (err) {
        console.error(err);
        container.innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${err.message}</div>`;
    }
}

window.openPhotos = function() { window.renderPhotos(); };
window.switchGalleryTab = function(tab) { window._galleryTab = tab; if (window.renderPhotos) window.renderPhotos(); };
window.openFullGallery = function(index) { window._galleryIndex = index; renderFullGallery(); };

function renderFullGallery() {
    const photos = window._galleryPhotos;
    const container = document.getElementById('app-content');
    const photo = photos[window._galleryIndex];
    if (!photo) { window.openPhotos(); return; }
    const url = getPublicUrl(photo.storage_path);

    container.innerHTML = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; height: 100vh; display: flex; flex-direction: column;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <button onclick="window.openPhotos()" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; padding: 10px 0;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                </button>
            </div>
            <div style="flex: 1; display: flex; align-items: center; justify-content: center; background: #000; border-radius: 12px; overflow: hidden;">
                <img src="${url}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
            </div>
        </div>
    `;
}
window.renderPhotos = renderPhotos;
window.renderPhotos = renderPhotos;

window.openPhotoSearchSafe = async function() {
    try {
        // Загружаем поиск только в момент клика
        const mod = await import('../modals/photo_search.js');
        if (mod && mod.openPhotoSearch) mod.openPhotoSearch();
    } catch (e) {
        alert('Ошибка загрузки поиска: ' + e.message);
    }
};
