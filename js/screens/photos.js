// Временно отключаем все импорты для диагностики
import { renderAlbumsTab } from './albums.js';
import { renderFoldersTab } from './folders.js';
// import { fetchAllPhotos, getPublicUrl } from '../api/photos.js';
// import { openPhotoLinkModal } from '../modals/photo_link_modal.js';
// import { openPhotoSearch } from '../modals/photo_search.js';

export async function renderPhotos() {
    if (window._galleryTab === 'albums') return renderAlbumsTab();
    if (window._galleryTab === 'folders') return renderFoldersTab();
    const container = document.getElementById('app-content');
    if (window.setNavActive) window.setNavActive('photos');
    
    container.innerHTML = `
        <div style="padding: 80px 20px; text-align: center; color: var(--fg);">
            <h2>Галерея временно отключена</h2>
            <p style="color: var(--fg-dim); margin-top: 10px;">Идет поиск ошибки в модулях.</p>
            <div style="margin-top: 30px; display: flex; justify-content: center; gap: 10px;">
                <button onclick="window.openMenu()" style="padding: 10px 20px; background: var(--accent); color: white; border: none; border-radius: 8px;">В меню</button>
            </div>
        </div>
    `;
}
