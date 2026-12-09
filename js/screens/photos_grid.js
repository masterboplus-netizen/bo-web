import { getPublicUrl } from '../api/photos.js';

export function renderSkeleton(container) {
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

export function renderGrid(container, photos, filter, selectMode, selectedPhotos) {
    let filtered = photos;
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

    // Верхняя панель (sticky)
    html += `
        <div id="gallery-sticky-header" style="position: sticky; top: 0; z-index: 100; background: rgba(13, 17, 23, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); display: flex; justify-content: space-between; align-items: center; height: 60px; padding: 0 10px; margin: 0 -10px 10px -10px; pointer-events: none;">
            <div style="display: flex; align-items: center; gap: 15px; pointer-events: auto; width: 80px;">
                <button onclick="window.exitSelectMode()" style="background: transparent; border: none; color: white; font-size: 24px; cursor: pointer; line-height: 1; padding: 0; ${selectMode ? 'display: block;' : 'display: none;'}">✕</button>
                <span class="select-counter" style="font-size: 18px; color: white; ${selectMode ? 'display: block;' : 'display: none;'}">${selectedPhotos ? selectedPhotos.size : 0}</span>
            </div>
            <div style="flex: 1; display: flex; justify-content: center; pointer-events: none;">
                <div id="month-indicator" style="background: rgba(255,255,255,0.15); padding: 6px 20px; border-radius: 20px; font-weight: 500; font-size: 15px; color: white; letter-spacing: 0.5px; transition: opacity 0.2s;">
                    ${Object.keys(months)[0] || ''}
                </div>
            </div>
            <div style="display: flex; gap: 15px; pointer-events: auto; justify-content: flex-end; width: 80px; align-items: center;">
                <button onclick="window.deleteSelectedPhotos()" style="background: transparent; border: none; color: #ff453a; font-size: 15px; cursor: pointer; font-weight: bold; padding: 0; ${selectMode ? 'display: block;' : 'display: none;'}">Удалить</button>
                <button onclick="window.showStub('Меню', 'more')" style="background: transparent; border: none; color: white; font-size: 24px; cursor: pointer; padding: 0; line-height: 1;">⋮</button>
            </div>
        </div>
    `;

    if (filtered.length === 0) {
        html += `<div style="text-align: center; color: var(--fg-dim); margin-top: 50px;">Фото пока нет.</div>`;
    } else {
        const gridStyle = selectMode 
            ? 'display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 10px;' 
            : 'display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;';

        for (const [month, monthPhotos] of Object.entries(months)) {
            html += `<div class="month-header" data-month="${month}" style="display: none;">${month}</div>`;
            html += `<div style="${gridStyle} user-select: none; transition: all 0.3s;">`;
            monthPhotos.forEach((p) => {
                if (!p) return;
                const globalIdx = photos.findIndex(ph => ph.id === p.id);
                const url = getPublicUrl(p.storage_path);
                const isSelected = selectedPhotos && selectedPhotos.has(p.id);
                const cellScale = selectMode 
                    ? 'transform: scale(0.85); border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.5);' 
                    : 'border-radius: 8px;';

                html += `<div class="photo-cell" data-id="${p.id}" onclick="this.style.border='3px solid red'; window.handlePhotoClick(${globalIdx}, this, '${p.id}')" style="position: relative; aspect-ratio: 1; overflow: hidden; cursor: pointer; background: var(--bg3); transition: all 0.2s; pointer-events: auto; ${cellScale}">
                    <img src="${url}" loading="lazy" decoding="async" onerror="this.style.opacity='0'" style="width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none;">
                    <div class="checkmark" style="display: ${selectMode ? 'flex' : 'none'}; position: absolute; top: 5px; left: 5px; width: 22px; height: 22px; border-radius: 50%; align-items: center; justify-content: center; border: 2px solid white; background: ${isSelected ? 'var(--accent)' : 'rgba(0,0,0,0.3)'}; box-shadow: 0 1px 3px rgba(0,0,0,0.5);">
                        ${isSelected ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
                    </div>
                </div>`;
            });
            html += '</div>';
        }
    }
    html += '</div>';




    container.innerHTML = html;

    if (filtered.length > 0) {
        window._monthHeaders = container.querySelectorAll('.month-header');
        container.removeEventListener('scroll', window.handleGalleryScroll);
        container.addEventListener('scroll', window.handleGalleryScroll, { passive: true });
    }
}


// Правильная функция удаления выделенных фото (через API)
window.deleteSelectedPhotos = async function() {
    if (typeof window._selectedPhotos === "undefined" || window._selectedPhotos.size === 0) return;
    
    const count = window._selectedPhotos.size;
    
    const ids = Array.from(window._selectedPhotos);
    try {
        const { deletePhotoPermanently } = await import("../api/photos.js");
        for (const id of ids) {
            await deletePhotoPermanently(id);
        }
        if (window.exitSelectMode) window.exitSelectMode();
    if (window.renderPhotos && typeof window.renderPhotos === "function" && !window._isRendering) { window._isRendering = true; window.renderPhotos(); setTimeout(() => window._isRendering = false, 100); }
    setTimeout(() => { if (window._selectMode) { if (window.showPhotoActionSheet) window.showPhotoActionSheet(); } }, 50);
    } catch (e) {
        alert("Ошибка удаления: " + e.message);
    }
};



// --- Нижняя панель (Bottom Sheet) для выделенных фото ---
window.showPhotoActionSheet = function() {
    console.log('showPhotoActionSheet вызвана');
    alert('Шторка вызывается!');

    console.log("🔥 showPhotoActionSheet вызвана");
    const oldSheet = document.getElementById('photo-action-sheet');
    if (oldSheet) oldSheet.remove();

    if (typeof window._selectedPhotos === "undefined" || window._selectedPhotos.size === 0) return;

    const sheet = document.createElement('div');
    sheet.id = 'photo-action-sheet';
    sheet.style.cssText = "position: fixed; bottom: 120px; left: 0; width: 100%; background: var(--bg2); border-top: 1px solid var(--border); z-index: 999999; padding: 15px 0; display: flex; gap: 15px; overflow-x: auto; scrollbar-width: none; animation: slideUp 0.3s ease; box-shadow: 0 -4px 20px rgba(0,0,0,0.5);";
    
    if (typeof document.getElementById('sheet-anim-style') === "undefined" || document.getElementById('sheet-anim-style') === null) {
        const style = document.createElement('style');
        style.id = 'sheet-anim-style';
        style.innerText = '@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }';
        document.head.appendChild(style);
    }

    const actions = [
        { icon: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>', text: 'Поделиться', action: () => alert('Поделиться') },
        { icon: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>', text: 'В альбом', action: () => alert('В альбом') },
        { icon: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>', text: 'В корзину', action: () => window.deleteSelectedPhotos() },
        { icon: '<polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/>', text: 'В архив', action: () => alert('В архив') },
        { icon: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>', text: 'В личную папку', action: () => alert('В личную папку') }
    ];

    actions.forEach(item => {
        const btn = document.createElement('div');
        btn.style.cssText = 'flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; padding: 0 15px;';
        btn.innerHTML = '<div style="width: 44px; height: 44px; border-radius: 50%; background: var(--bg3); display: flex; align-items: center; justify-content: center;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--fg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + item.icon + '</svg></div><span style="font-size: 11px; color: var(--fg-dim); text-align: center; white-space: nowrap;">' + item.text + '</span>';
        btn.onclick = item.action;
        sheet.appendChild(btn);
    });

    document.body.appendChild(sheet);
};

const oldExitSelectMode = window.exitSelectMode;
window.exitSelectMode = function() {
    const sheet = document.getElementById('photo-action-sheet');
    if (sheet) sheet.remove();
    if (oldExitSelectMode) oldExitSelectMode();
};

const oldEnterSelectMode = window.enterSelectMode;
window.enterSelectMode = function() {
    if (oldEnterSelectMode) oldEnterSelectMode();
    window.showPhotoActionSheet();
};

// Функция обработки клика по фото (добавлена для работы выделения)
window.handlePhotoClick = function(globalIdx, el, photoId) {
    if (!window._selectedPhotos) window._selectedPhotos = new Set();
    
    // Если фото уже выбрано — убираем, иначе добавляем
    if (window._selectedPhotos.has(photoId)) {
        window._selectedPhotos.delete(photoId);
    } else {
        window._selectedPhotos.add(photoId);
    }
    
    // Обновляем режим выделения (включаем, если есть выбранные фото)
    window._selectMode = window._selectedPhotos.size > 0;
    
    // Перерисовываем сетку (renderPhotos теперь передаст правильный _selectMode)
    if (window.renderPhotos && typeof window.renderPhotos === "function" && !window._isRendering) { window._isRendering = true; window.renderPhotos(); setTimeout(() => window._isRendering = false, 100); }
    setTimeout(() => { if (window._selectMode) { if (window.showPhotoActionSheet) window.showPhotoActionSheet(); } }, 50);
    
    // Показываем/скрываем панель
    if (window._selectMode) {
        if (window.showPhotoActionSheet) window.showPhotoActionSheet();
    } else {
        const sheet = document.getElementById('photo-action-sheet');
        if (sheet) sheet.remove();
    }
};
