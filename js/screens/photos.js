import { renderAlbumsTab } from './albums.js';
import { renderFoldersTab } from './folders.js';
import { fetchAllPhotos, getPublicUrl } from '../api/photos.js';
import '../modals/photo_select.js';

window._galleryFilter = 'all';
window._galleryPhotos = [];
window._galleryIndex = 0;

export async function renderPhotos() {
    const currentTab = window._galleryTab || 'photos';
    
    // Если выбрана вкладка альбомов или папок — сразу передаем управление им
    if (currentTab === 'albums') return renderAlbumsTab();
    if (currentTab === 'folders') return renderFoldersTab();

    window._galleryTab = 'photos'; 
    if (window.setNavActive) window.setNavActive('photos');

    const container = document.getElementById('app-content');
    
    // 1. Пытаемся взять из кэша
    const cachedPhotos = localStorage.getItem('gallery_cache');
    if (cachedPhotos) {
        try {
            window._galleryPhotos = JSON.parse(cachedPhotos);
            renderGrid(container, 'photos'); 
        } catch(e) {}
    } else {
        renderSkeleton(container);
    }

    // 2. В фоне загружаем свежие данные
    try {
        const photos = await fetchAllPhotos();
        window._galleryPhotos = photos || [];
        localStorage.setItem('gallery_cache', JSON.stringify(window._galleryPhotos));
        renderGrid(container, 'photos');
    } catch (err) {
        console.error(err);
        if (!cachedPhotos) {
            container.innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${err.message}</div>`;
        }
    }
}

// Глобальная функция переключения вкладок
window.switchGalleryTab = function(tab) { 
    window._galleryTab = tab; 
    if (tab === 'photos') {
        renderPhotos(); 
    } else if (tab === 'albums') {
        renderAlbumsTab();
    } else if (tab === 'folders') {
        renderFoldersTab();
    }
};

// Отрисовка скелетона (пока грузится)
function renderSkeleton(container) {
    let html = `<div style="max-width: 800px; margin: 0 auto; padding-bottom: 100px;">`;
    html += `<div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin-top: 60px;">`;
    for (let i = 0; i < 16; i++) {
        html += `<div style="aspect-ratio: 1; background: var(--bg3); border-radius: 8px; animation: pulse 1.5s infinite;"></div>`;
    }
    html += `</div></div>`;
    
    if (!document.getElementById('skeleton-style')) {
        const style = document.createElement('style');
        style.id = 'skeleton-style';
        style.innerHTML = `@keyframes pulse { 0% { opacity: 0.5; } 50% { opacity: 1; } 100% { opacity: 0.5; } }`;
        document.head.appendChild(style);
    }
    
    container.innerHTML = html;
}

// Отрисовка реальной сетки
function renderGrid(container, currentTab) {
    let filtered = window._galleryPhotos;
    const filter = window._galleryFilter || 'all';
    if (filter !== 'all') filtered = filtered.filter(p => (p.category || 'none') === filter);

    filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const months = {};
    filtered.forEach(p => {
        const date = new Date(p.created_at || Date.now());
        const monthName = date.toLocaleString('ru-RU', { month: 'long' });
        const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);
        if (!months[capitalizedMonth]) months[capitalizedMonth] = [];
        months[capitalizedMonth].push(p);
    });

    let html = `<div style="max-width: 800px; margin: 0 auto; padding-bottom: 100px;">`;

    html += `
        <div id="gallery-sticky-header" style="position: sticky; top: 0; z-index: 100; background: rgba(13, 17, 23, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); display: flex; justify-content: space-between; align-items: center; height: 60px; padding: 0 10px; margin: 0 -10px 10px -10px; pointer-events: none;">
            <div style="display: flex; align-items: center; gap: 15px; pointer-events: auto; width: 80px;">
                <button onclick="window.exitSelectMode()" style="background: transparent; border: none; color: white; font-size: 24px; cursor: pointer; line-height: 1; padding: 0; ${window._selectMode ? 'display: block;' : 'display: none;'}">✕</button>
                <span class="select-counter" style="font-size: 18px; color: white; ${window._selectMode ? 'display: block;' : 'display: none;'}">${window._selectedPhotos ? window._selectedPhotos.size : 0}</span>
            </div>
            <div style="flex: 1; display: flex; justify-content: center; pointer-events: none;">
                <div id="month-indicator" style="background: rgba(255,255,255,0.15); padding: 6px 20px; border-radius: 20px; font-weight: 500; font-size: 15px; color: white; letter-spacing: 0.5px; transition: opacity 0.2s;">
                    ${Object.keys(months)[0] || ''}
                </div>
            </div>
            <div style="display: flex; gap: 15px; pointer-events: auto; justify-content: flex-end; width: 80px; align-items: center;">
                <button onclick="window.deleteSelectedPhotos()" style="background: transparent; border: none; color: #ff453a; font-size: 15px; cursor: pointer; font-weight: bold; padding: 0; ${window._selectMode ? 'display: block;' : 'display: none;'}">Удалить</button>
                <button onclick="window.showStub('Меню', 'more')" style="background: transparent; border: none; color: white; font-size: 24px; cursor: pointer; padding: 0; line-height: 1;">⋮</button>
            </div>
        </div>
    `;

    if (filtered.length === 0) {
        html += `<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Фото пока нет.</div>`;
    } else {
        const gridStyle = window._selectMode 
            ? 'display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 10px;' 
            : 'display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;';

        for (const [month, monthPhotos] of Object.entries(months)) {
            html += `<div class="month-header" data-month="${month}" style="display: none;">${month}</div>`;
            html += `<div style="${gridStyle} user-select: none; transition: all 0.3s;">`;
            monthPhotos.forEach((p) => {
                if (!p) return;
                const globalIdx = window._galleryPhotos.findIndex(ph => ph.id === p.id);
                const url = getPublicUrl(p.storage_path);
                const isSelected = window._selectedPhotos && window._selectedPhotos.has(Number(p.id));
                const cellScale = window._selectMode 
                    ? 'transform: scale(0.85); border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.5);' 
                    : 'border-radius: 8px;';

                html += `<div class="photo-cell" data-id="${p.id}" onclick="window.handlePhotoClick(${globalIdx}, this, ${p.id})" style="position: relative; aspect-ratio: 1; overflow: hidden; cursor: pointer; background: var(--bg3); transition: all 0.2s; ${cellScale}">
                    <img src="${url}" loading="lazy" decoding="async" onerror="this.style.opacity='0'" style="width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none;">
                    <div class="checkmark" style="display: ${window._selectMode ? 'flex' : 'none'}; position: absolute; top: 5px; left: 5px; width: 22px; height: 22px; border-radius: 50%; align-items: center; justify-content: center; border: 2px solid white; background: ${isSelected ? 'var(--accent)' : 'rgba(0,0,0,0.3)'}; box-shadow: 0 1px 3px rgba(0,0,0,0.5);">
                        ${isSelected ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
                    </div>
                </div>`;
            });
            html += '</div>';
        }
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

    if (filtered.length > 0) {
        window._monthHeaders = container.querySelectorAll('.month-header');
        container.removeEventListener('scroll', window.handleGalleryScroll);
        container.addEventListener('scroll', window.handleGalleryScroll, { passive: true });
    }
}

window.handleGalleryScroll = function(e) {
    const container = e.target;
    const indicator = document.getElementById('month-indicator');
    const stickyHeader = document.getElementById('gallery-sticky-header');
    if (!indicator || !window._monthHeaders || !stickyHeader) return;

    let activeMonth = '';
    const scrollTop = container.scrollTop;
    const headerHeight = stickyHeader.offsetHeight;

    for (let i = 0; i < window._monthHeaders.length; i++) {
        const header = window._monthHeaders[i];
        if (header.offsetTop - headerHeight <= scrollTop) {
            activeMonth = header.dataset.month;
        }
    }

    if (activeMonth && indicator.textContent.trim() !== activeMonth) {
        indicator.style.opacity = '0';
        setTimeout(() => {
            indicator.textContent = activeMonth;
            indicator.style.opacity = '1';
        }, 150);
    }
};

window.openPhotos = function() { window._galleryTab = 'photos'; window.renderPhotos(); };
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
