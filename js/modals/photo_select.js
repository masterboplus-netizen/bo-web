// Управление режимом выделения фото и шторкой

window._selectedPhotos = new Set();
window._selectMode = false;
window._longPressTimer = null;
window._isLongPress = false;

// 1. Вход в режим выделения
window.enterSelectMode = function() {
    window._selectMode = true;
    const header = document.getElementById('gallery-sticky-header');
    if (header) {
        const closeBtn = header.querySelector('button[onclick="window.exitSelectMode()"]');
        if (closeBtn) closeBtn.style.display = 'block';
        const counter = header.querySelector('.select-counter');
        if (counter) counter.style.display = 'block';
        const menuBtn = header.querySelector('button[onclick="window.showStub(\'Меню\', \'more\')"]');
        if (menuBtn) menuBtn.style.display = 'none';
    }
    window.showPhotoActionSheet();
};

// 2. Выход из режима
window.exitSelectMode = function() {
    window._selectMode = false;
    window._selectedPhotos.clear();
    const sheet = document.getElementById('photo-action-sheet');
    if (sheet) sheet.remove();
    const header = document.getElementById('gallery-sticky-header');
    if (header) {
        const closeBtn = header.querySelector('button[onclick="window.exitSelectMode()"]');
        if (closeBtn) closeBtn.style.display = 'none';
        const counter = header.querySelector('.select-counter');
        if (counter) counter.style.display = 'none';
        const menuBtn = header.querySelector('button[onclick="window.showStub(\'Меню\', \'more\')"]');
        if (menuBtn) menuBtn.style.display = 'block';
    }
    if (window.renderPhotos) window.renderPhotos();
};

// 3. Обработчик клика (выделение)
window.handlePhotoClick = function(globalIdx, el, photoId) {
    if (!window._selectMode) return; // Работает только в режиме выделения
    
    if (window._selectedPhotos.has(photoId)) {
        window._selectedPhotos.delete(photoId);
    } else {
        window._selectedPhotos.add(photoId);
    }
    if (el) {
        const check = el.querySelector('.checkmark');
        if (check) {
            if (window._selectedPhotos.has(photoId)) {
                check.style.background = 'var(--accent)';
                check.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            } else {
                check.style.background = 'rgba(0,0,0,0.3)';
                check.innerHTML = '';
            }
        }
    }
    const counter = document.querySelector('.select-counter');
    if (counter) counter.textContent = window._selectedPhotos.size;
    if (window._selectedPhotos.size === 0) window.exitSelectMode();
};

// 4. Шторка
window.showPhotoActionSheet = function() {
    const oldSheet = document.getElementById('photo-action-sheet');
    if (oldSheet) oldSheet.remove();
    if (!window._selectedPhotos || window._selectedPhotos.size === 0) return;

    const sheet = document.createElement('div');
    sheet.id = 'photo-action-sheet';
    sheet.style.cssText = "position: fixed; bottom: 0; left: 0; width: 100%; background: var(--bg2); border-top: 1px solid var(--border); z-index: 10005; padding: 15px 0 30px 0; display: flex; gap: 15px; overflow-x: auto; scrollbar-width: none; animation: slideUp 0.3s ease; box-shadow: 0 -4px 20px rgba(0,0,0,0.5);";
    
    if (!document.getElementById('sheet-anim-style')) {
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

// 5. Глобальный перехватчик для долгого тапа
document.addEventListener('pointerdown', function(e) {
    const photoCell = e.target.closest('.photo-cell');
    if (!photoCell) return;
    
    window._isLongPress = false;
    window._longPressTimer = setTimeout(() => {
        window._isLongPress = true;
        const photoId = photoCell.dataset.id;
        const globalIdx = parseInt(photoCell.dataset.index);
        
        if (!window._selectMode) {
            window.enterSelectMode();
        }
        window._selectedPhotos.add(photoId);
        window.handlePhotoClick(globalIdx, photoCell, photoId);
        
        if (navigator.vibrate) navigator.vibrate(50);
        
    }, 500); // 500мс для долгого нажатия
}, { passive: true });

document.addEventListener('pointerup', function(e) {
    if (window._longPressTimer) {
        clearTimeout(window._longPressTimer);
        window._longPressTimer = null;
    }
    const photoCell = e.target.closest('.photo-cell');
    if (photoCell && window._selectMode && !window._isLongPress) {
        // Если это был обычный тап в режиме выделения — переключаем выделение
        const photoId = photoCell.dataset.id;
        window.handlePhotoClick(parseInt(photoCell.dataset.index), photoCell, photoId);
    }
}, { passive: true });

document.addEventListener('pointermove', function(e) {
    if (window._longPressTimer) {
        clearTimeout(window._longPressTimer);
        window._longPressTimer = null;
    }
}, { passive: true });

// --- Обработчик долгого тапа для включения режима выделения ---
window._longPressTimer = null;
window._isLongPress = false;

document.addEventListener('pointerdown', function(e) {
    const photoCell = e.target.closest('.photo-cell');
    if (!photoCell) return;
    
    window._isLongPress = false;
    window._longPressTimer = setTimeout(() => {
        window._isLongPress = true;
        if (!window._selectMode) {
            window.enterSelectMode(); // Включаем режим и показываем шторку
        }
        // Добавляем фото в выделенные
        const photoId = photoCell.dataset.id;
        if (photoId && !window._selectedPhotos.has(photoId)) {
            window._selectedPhotos.add(photoId);
            const check = photoCell.querySelector('.checkmark');
            if (check) {
                check.style.background = 'var(--accent)';
                check.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>';
                check.style.display = 'flex';
            }
            const counter = document.querySelector('.select-counter');
            if (counter) counter.textContent = window._selectedPhotos.size;
        }
        if (navigator.vibrate) navigator.vibrate(50);
    }, 500);
}, { passive: true });

document.addEventListener('pointerup', function(e) {
    if (window._longPressTimer) {
        clearTimeout(window._longPressTimer);
        window._longPressTimer = null;
    }
    // Если это был обычный тап в режиме выделения — переключаем выделение
    const photoCell = e.target.closest('.photo-cell');
    if (photoCell && window._selectMode && !window._isLongPress) {
        window.handlePhotoClick(parseInt(photoCell.dataset.index), photoCell, photoCell.dataset.id);
    }
    window._isLongPress = false;
}, { passive: true });

document.addEventListener('pointermove', function(e) {
    if (window._longPressTimer) {
        clearTimeout(window._longPressTimer);
        window._longPressTimer = null;
    }
}, { passive: true });
