import { renderAlbumsTab } from './albums.js';
import { renderFoldersTab } from './folders.js';
import { fetchAllPhotos } from '../api/photos.js';
import { renderSkeleton, renderGrid } from './photos_grid.js';
import { renderFullGallery } from './photos_full.js';
import '../modals/photo_select.js';

window._galleryFilter = 'all';
window._galleryPhotos = [];
window._galleryIndex = 0;

window.updateGalleryTabs = function(activeTab) {
    const tabs = ['photos', 'albums', 'folders'];
    tabs.forEach(tab => {
        const btn = document.getElementById('tab-btn-' + tab);
        if (btn) {
            if (tab === activeTab) {
                btn.style.background = 'var(--accent)';
                btn.style.color = 'white';
                btn.style.fontWeight = 'bold';
            } else {
                btn.style.background = 'transparent';
                btn.style.color = 'var(--fg-dim)';
                btn.style.fontWeight = 'normal';
            }
        }
    });
};

export async function renderPhotos() {
    const currentTab = window._galleryTab || 'photos';

    // Капсула вкладок (глобально для всех вкладок галереи)
    const capsuleHtml = `
        <div id="gallery-tabs-capsule" style="position: fixed; bottom: 100px; left: 0; width: 100%; display: flex; justify-content: center; z-index: 10002; pointer-events: none;">
            <div style="display: flex; background: var(--bg2); border-radius: 24px; padding: 4px; border: 1px solid var(--bg3); width: 260px; box-shadow: 0 4px 12px rgba(0,0,0,0.4); pointer-events: auto;">
                <button onclick="window.switchGalleryTab('photos')" id="tab-btn-photos" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: ${(window._galleryTab || 'photos') === 'photos' ? 'var(--accent)' : 'transparent'}; color: ${(window._galleryTab || 'photos') === 'photos' ? 'white' : 'var(--fg-dim)'}; font-size: 13px; font-weight: bold; cursor: pointer;">Фото</button>
                <button onclick="window.switchGalleryTab('albums')" id="tab-btn-albums" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: ${(window._galleryTab || 'photos') === 'albums' ? 'var(--accent)' : 'transparent'}; color: ${(window._galleryTab || 'photos') === 'albums' ? 'white' : 'var(--fg-dim)'}; font-size: 13px; cursor: pointer;">Альбомы</button>
                <button onclick="window.switchGalleryTab('folders')" id="tab-btn-folders" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: ${(window._galleryTab || 'photos') === 'folders' ? 'var(--accent)' : 'transparent'}; color: ${(window._galleryTab || 'photos') === 'folders' ? 'white' : 'var(--fg-dim)'}; font-size: 13px; cursor: pointer;">Папки</button>
            </div>
        </div>
    `;

    // Вставляем капсулу в контейнер (после того как отработали вкладки)
    const oldCapsule = document.getElementById('gallery-tabs-capsule');
    if (oldCapsule) oldCapsule.remove();
    
    // Добавляем капсулу в body, чтобы она была поверх всего
    document.body.insertAdjacentHTML('beforeend', capsuleHtml);

    
    const capsule = document.getElementById('gallery-global-capsule');
    if (capsule) capsule.style.display = 'flex';
    window.updateGalleryTabs(currentTab);

    if (currentTab === 'albums') return renderAlbumsTab();
    if (currentTab === 'folders') return renderFoldersTab();

    window._galleryTab = 'photos'; 
    if (window.setNavActive) window.setNavActive('photos');

    const container = document.getElementById('app-content');
    
    const cachedPhotos = localStorage.getItem('gallery_cache');
    if (cachedPhotos) {
        try {
            window._galleryPhotos = JSON.parse(cachedPhotos);
            renderGrid(container, window._galleryPhotos, window._galleryFilter, window._selectMode, window._selectedPhotos); 
        } catch(e) {}
    } else {
        renderSkeleton(container);
    }

    try {
        const photos = await fetchAllPhotos();
        window._galleryPhotos = photos || [];
        localStorage.setItem('gallery_cache', JSON.stringify(window._galleryPhotos));
        renderGrid(container, window._galleryPhotos, window._galleryFilter, window._selectMode, window._selectedPhotos);
    } catch (err) {
        console.error(err);
        if (!cachedPhotos) {
            container.innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${err.message}</div>`;
        }
    }
}

window.switchGalleryTab = function(tab) { 
    window._galleryTab = tab; 
    window.updateGalleryTabs(tab);
    if (tab === 'photos') renderPhotos(); 
    else if (tab === 'albums') renderAlbumsTab();
    else if (tab === 'folders') renderFoldersTab();
};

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

window.openPhotos = function() { 
    window._galleryTab = 'photos'; 
    
    // Показываем капсулу (разворачиваем)
    const capsule = document.getElementById('gallery-global-capsule');
    if (capsule) capsule.style.display = 'flex';
    
    // Разворачиваем правую капсулу (меню), если она была свернута
    const toggleBtn = document.getElementById('toggle-capsule');
    if (toggleBtn && window._capsuleWasExpanded) {
        toggleBtn.click();
        window._capsuleWasExpanded = false;
    }
    
    window.renderPhotos(); 
};

window.openFullGallery = function(index) { 
    window._galleryIndex = index; 
    const container = document.getElementById('app-content');
    renderFullGallery(container, window._galleryPhotos, index);
};

window.renderPhotos = renderPhotos;
