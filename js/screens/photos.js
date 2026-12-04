import { renderAlbumsTab } from './albums.js';
import { renderFoldersTab } from './folders.js';
import { fetchAllPhotos, getPublicUrl } from '../api/photos.js';
import '../modals/photo_select.js';

window._galleryFilter = 'all';
window._galleryPhotos = [];
window._galleryIndex = 0;

function getMonthName(dateString) {
    if (!dateString) return 'Месяц';
    const date = new Date(dateString);
    const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    return months[date.getMonth()];
}

export async function renderPhotos() {
    window._galleryTab = 'photos'; 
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

        const currentMonth = filtered.length > 0 ? getMonthName(filtered[0].created_at) : 'Месяц';

        // Основной контейнер (без лишних отступов сверху)
        let html = `<div style="max-width: 800px; margin: 0 auto; position: relative;">`;

        // ВЕРХНЯЯ ПАНЕЛЬ (липкая, как в Google Фото)
        html += `
            <div id="selection-panel" style="position: sticky; top: 0; z-index: 100; background: rgba(13, 17, 23, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; color: white; border-bottom: 1px solid rgba(255,255,255,0.05);">
                <!-- Левая часть: Крестик и счетчик (только в режиме выделения) -->
                <div style="display: ${window._selectMode ? 'flex' : 'none'}; align-items: center; gap: 12px; flex: 1;">
                    <button onclick="window.exitSelectMode()" style="background: transparent; border: none; color: white; font-size: 24px; cursor: pointer; padding: 0; display: flex; align-items: center;">✕</button>
                    <span class="select-counter" style="font-size: 16px; font-weight: 500;">${window._selectedPhotos ? window._selectedPhotos.size : 0}</span>
                </div>
                
                <!-- Центр: Месяц -->
                <div style="flex: 2; text-align: ${window._selectMode ? 'center' : 'left'}; font-weight: 500; font-size: 16px; pointer-events: none;">
                    ${currentMonth}
                </div>
                
                <!-- Правая часть: Три точки -->
                <div style="display: flex; gap: 15px; justify-content: flex-end; flex: 1;">
                    <button onclick="window.showStub('Меню', 'more')" style="background: transparent; border: none; color: white; font-size: 20px; cursor: pointer; padding: 0; display: flex; align-items: center; justify-content: center;">⋮</button>
                </div>
            </div>
        `;

        // Сетка фотографий
        if (filtered.length === 0) {
            html += `<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Фото пока нет.</div>`;
        } else {
            const gridStyle = window._selectMode 
                ? 'display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px;' 
                : 'display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; padding: 0;';

            html += `<div style="${gridStyle} user-select: none; transition: all 0.2s;">`;
            filtered.forEach((p) => {
                if (!p) return;
                const globalIdx = window._galleryPhotos.findIndex(ph => ph.id === p.id);
                const url = getPublicUrl(p.storage_path);
                const isSelected = window._selectedPhotos && window._selectedPhotos.has(String(p.id));
                
                // В режиме выделения фото немного скругляются, в обычном — квадратные
                const borderRadius = window._selectMode ? '8px' : '0px';
                
                html += `<div class="photo-cell" data-id="${p.id}" onclick="window.handlePhotoClick(${globalIdx}, this, '${p.id}')" style="position: relative; aspect-ratio: 1; border-radius: ${borderRadius}; overflow: hidden; cursor: pointer; background: #1a1a1a; transition: all 0.2s;">
                    <img src="${url}" loading="lazy" style="width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; opacity: ${window._selectMode ? '0.8' : '1'};">
                    <div class="checkmark" style="display: ${window._selectMode ? 'flex' : 'none'}; position: absolute; top: 8px; left: 8px; width: 22px; height: 22px; border-radius: 50%; align-items: center; justify-content: center; border: 2px solid white; background: ${isSelected ? 'var(--accent)' : 'rgba(0,0,0,0.3)'}; box-shadow: 0 1px 3px rgba(0,0,0,0.5);">
                        ${isSelected ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
                    </div>
                </div>`;
            });
            html += '</div>';
        }
        
        // Отступ снизу, чтобы нижние панели не перекрывали последние фото
        html += `<div style="height: 180px;"></div>`;
        html += '</div>';

        // НИЖНЯЯ ПАНЕЛЬ (только в режиме выделения)
        if (window._selectMode) {
            html += `
                <div style="position: fixed; bottom: 0; left: 0; width: 100%; background: rgba(20, 20, 20, 0.9); backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px); padding: 12px 10px 25px 10px; z-index: 10005; display: flex; justify-content: space-around; align-items: center; color: white; box-sizing: border-box; border-top: 1px solid rgba(255,255,255,0.1);">
                    <button onclick="window.showStub('Поделиться', 'share')" style="background: transparent; border: none; color: white; display: flex; flex-direction: column; align-items: center; gap: 5px; cursor: pointer; font-size: 11px;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
                        Поделиться
                    </button>
                    <button onclick="window.showStub('В альбом', 'album')" style="background: transparent; border: none; color: white; display: flex; flex-direction: column; align-items: center; gap: 5px; cursor: pointer; font-size: 11px;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
                        В альбом
                    </button>
                    <button onclick="window.deleteSelectedPhotos()" style="background: transparent; border: none; color: #ff3b30; display: flex; flex-direction: column; align-items: center; gap: 5px; cursor: pointer; font-size: 11px;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        Удалить
                    </button>
                </div>
            `;
        }

        // НИЖНЕЕ МЕНЮ (Фото, Альбомы, Папки) - СКРЫВАЕМ в режиме выделения
        if (!window._selectMode) {
            html += `
                <div style="position: fixed; bottom: 100px; left: 0; width: 100%; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 0 15px; box-sizing: border-box; z-index: 10002; pointer-events: none;">
                    <div style="display: flex; background: rgba(30, 30, 30, 0.8); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border-radius: 24px; padding: 4px; border: 1px solid rgba(255,255,255,0.1); width: 260px; flex-shrink: 0; box-shadow: 0 4px 12px rgba(0,0,0,0.4); pointer-events: auto;">
                        <button onclick="window.switchGalleryTab('photos')" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: ${currentTab === 'photos' ? 'var(--accent)' : 'transparent'}; color: ${currentTab === 'photos' ? 'white' : 'var(--fg-dim)'}; font-size: 13px; font-weight: bold; cursor: pointer;">Фото</button>
                        <button onclick="window.switchGalleryTab('albums')" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: transparent; color: var(--fg-dim); font-size: 13px; cursor: pointer;">Альбомы</button>
                        <button onclick="window.switchGalleryTab('folders')" style="flex: 1; padding: 10px 12px; border-radius: 20px; border: none; background: transparent; color: var(--fg-dim); font-size: 13px; cursor: pointer;">Папки</button>
                    </div>
                </div>
            `;
        }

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
