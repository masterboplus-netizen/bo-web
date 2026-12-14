import { getPublicUrl } from '../api/photos.js';

export function renderFullGallery(container, photos, index, mode = 'gallery-full') {
    const photo = photos[index];
    if (!photo) { window.openPhotos(); return; }
    const url = getPublicUrl(photo.storage_path);
    
    const date = new Date(photo.created_at || Date.now());
    const monthName = date.toLocaleString('ru-RU', { month: 'long' });
    const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);

    
    // Скрываем капсулу вкладок
    const tabsCapsule = document.getElementById('gallery-tabs-capsule');
    if (tabsCapsule) tabsCapsule.style.display = 'none';

    // Сворачиваем правую капсулу (меню) через язычок
    const toggleBtn = document.getElementById('toggle-capsule');
    if (toggleBtn) {
        const isExpanded = toggleBtn.querySelector('svg').style.transform !== 'rotate(180deg)';
        if (isExpanded) {
            toggleBtn.click();
            window._capsuleWasExpanded = true;
        } else {
            window._capsuleWasExpanded = false;
        }
    }

    container.innerHTML = `
        <div style="position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; background: #000; overflow: hidden;">
            
            <!-- Плавающая панель сверху -->
            <div style="position: absolute; top: 0; left: 0; width: 100%; z-index: 100; background: rgba(13, 17, 23, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); display: flex; justify-content: space-between; align-items: center; height: 60px; padding: 0 10px; box-sizing: border-box;">
                <div style="display: flex; align-items: center; width: 80px;">
                    <button onclick="window.openPhotos()" style="background: transparent; border: none; color: white; font-size: 24px; cursor: pointer; line-height: 1; padding: 0;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                    </button>
                </div>
                
                <div style="flex: 1; display: flex; justify-content: center;">
                    <div style="background: rgba(255,255,255,0.15); padding: 6px 20px; border-radius: 20px; font-weight: 500; font-size: 15px; color: white; letter-spacing: 0.5px;">
                        ${capitalizedMonth}
                    </div>
                </div>

                <div style="display: flex; gap: 15px; justify-content: flex-end; width: 80px; align-items: center;">
                    <button onclick="window.showStub('Меню', 'more')" style="background: transparent; border: none; color: white; font-size: 24px; cursor: pointer; padding: 0; line-height: 1;">⋮</button>
                </div>
            </div>

            <!-- Само фото -->
            <div style="flex: 1; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; padding-top: 60px; box-sizing: border-box;">
                <img src="${url}" style="max-width: 100%; max-height: 100%; object-fit: contain; user-select: none; -webkit-user-drag: none;">
            </div>
        </div>
    `;
    // Плавно показываем шторку действий для этого фото
    window._selectedPhotos = new Set([photo.id]);
    setTimeout(function() {
        if (window.showPhotoActionSheet) window.showPhotoActionSheet(mode);
    }, 50);

}
