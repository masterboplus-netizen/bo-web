import { getPublicUrl } from '../api/photos.js';
import { renderAlbumsTab, createNewAlbum, openAlbum, removePhotoFromAlbum, deleteAlbum } from './albums.js';
import { renderFoldersTab, createNewFolder, openFolder } from './folders.js';
import { db } from '../api/supabase.js';
import { fetchAllPhotos, getPublicUrl } from '../api/photos.js';
import { openPhotoLinkModal } from '../modals/photo_link_modal.js';
import { openPhotoSearch } from '../modals/photo_search.js';

window.safePhotoId = function(id, source) {
    if (id === null || id === undefined || id === 'null' || id === 'undefined' || isNaN(Number(id))) {
        console.error('❌ NULL PHOTO ID from: ' + source + ' | value: ' + id);
        return null;
    }
    return Number(id);
};

window._galleryFilter = 'all';
window._galleryPhotos = [];
window._galleryIndex = 0;

export async function renderPhotos() {
    const currentTab = window._galleryTab || 'photos';
    if (currentTab === 'albums') return renderAlbumsTab();
    if (currentTab === 'folders') return renderFoldersTab();

    if (window.setNavActive) window.setNavActive('photos');
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">Загрузка галереи...</div>';

    try {
        const photos = await fetchAllPhotos();
        window._galleryPhotos = photos || [];

        let filtered = window._galleryPhotos;
        const filter = window._galleryFilter || 'all';
        if (filter !== 'all') filtered = filtered.filter(p => (p.category || 'none') === filter);

        let html = `
            <div id="gallery-top-overlay" style="position: fixed; top: 110px; left: 0; width: 100%; z-index: 100; padding: 10px 15px; box-sizing: border-box; display: flex; justify-content: space-between; align-items: center; pointer-events: none; background: linear-gradient(to bottom, var(--bg) 0%, transparent 100%);">
                <div style="flex: 1; text-align: center; pointer-events: none;">
                    <span id="gallery-current-month" style="color: var(--fg); font-size: 16px; font-weight: bold; background: rgba(0,0,0,0.3); padding: 4px 12px; border-radius: 12px;">${new Date().toLocaleString('ru-RU', { month: 'long' }).replace(/^./, c => c.toUpperCase())}</span>
                </div>
                <button onclick="window.showGallerySettings()" style="background: rgba(255,255,255,0.15); border: none; color: white; width: 36px; height: 36px; border-radius: 50%; font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center; pointer-events: auto;">⋮</button>
            </div>
            <div style="padding: 10px; max-width: 800px; margin: 0 auto; padding-bottom: 100px;">`;

        if (filtered.length === 0) {
            html += `<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Фото пока нет.</div>`;
        } else {
            html += '<div id="photo-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; user-select: none;">';
            filtered.forEach((p) => {
                if (!p) return;
                const globalIdx = window._galleryPhotos.findIndex(ph => ph.id === p.id);
                const url = getPublicUrl(p.storage_path);
                html += `<div class="photo-cell" data-photo-id="${p.id}" onclick="window.handlePhotoClick(${globalIdx})" style="position: relative; aspect-ratio: 1; border-radius: 8px; overflow: hidden; cursor: pointer; background: #000;">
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
                <button style="width: 50px; height: 50px; border-radius: 50%; background: var(--bg2); border: 1px solid var(--bg3); display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; box-shadow: 0 4px 12px rgba(0,0,0,0.4); pointer-events: auto;" onclick="window.openPhotoSearch()">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--fg)" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </button>
            </div>
        `;

        container.innerHTML = html;
    } catch (err) {
        console.error(err);
        container.innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${err.message}</div>`;
    }
}

window.openPhotos = function() {
    if (window.saveCurrentScreen) window.saveCurrentScreen('photos');
    renderPhotos();
};

window.openFullGallery = function(index) {
    window._galleryIndex = index;
    renderFullGallery();
};

function renderFullGallery() {
    const photos = window._galleryPhotos;
    const container = document.getElementById('app-content');
    const photo = photos[window._galleryIndex];

    if (!photo) {
        window._galleryIndex = 0;
        window.openPhotos();
        return;
    }

    const url = getPublicUrl(photo.storage_path);

    container.innerHTML = `
        <div style="padding: 20px; max-width: 600px; margin: 0 auto; height: 100vh; display: flex; flex-direction: column;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <button onclick="window.openPhotos()" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; padding: 10px 0;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                </button>
                <div style="display: flex; gap: 10px;">
                    <button onclick="window.openPhotoLinkModal(${photo.id})" style="background: var(--bg3); border: none; color: var(--fg); padding: 8px 12px; border-radius: 8px; cursor: pointer; font-size: 14px;">Привязать к...</button>
                    <button onclick="window.deletePhotoPermanently(${photo.id})" style="background: rgba(255,0,0,0.2); border: none; color: #ff3b30; padding: 8px 12px; border-radius: 8px; cursor: pointer; font-size: 14px;">Удалить</button>
                </div>
            </div>
            <div style="flex: 1; display: flex; align-items: center; justify-content: center; background: #000; border-radius: 12px; overflow: hidden;">
                <img src="${url}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
            </div>
        </div>
    `;
}

window.handlePhotoClick = function(idx) {
    window.openFullGallery(idx);
};
