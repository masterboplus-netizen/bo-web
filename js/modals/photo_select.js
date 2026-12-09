// Управление режимом выделения фото и шторкой

window._selectedPhotos = new Set();
window._selectMode = false;

// 1. Функция входа в режим выделения
window.enterSelectMode = function() {
    window._selectMode = true;
    const header = document.getElementById('gallery-sticky-header');
    if (header) {
        // Показываем крестик и счетчик, прячем кнопку меню
        const closeBtn = header.querySelector('button[onclick="window.exitSelectMode()"]');
        if (closeBtn) closeBtn.style.display = 'block';
        const counter = header.querySelector('.select-counter');
        if (counter) counter.style.display = 'block';
        const menuBtn = header.querySelector('button[onclick="window.showStub(\'Меню\', \'more\')"]');
        if (menuBtn) menuBtn.style.display = 'none';
    }
    // Вызываем шторку
    if (typeof window.showPhotoActionSheet === 'function') {
        window.showPhotoActionSheet();
    }
};

// 2. Функция выхода из режима
window.exitSelectMode = function() {
    window._selectMode = false;
    window._selectedPhotos.clear();
    
    // Убираем шторку
    const sheet = document.getElementById('photo-action-sheet');
    if (sheet) sheet.remove();

    // Возвращаем шапку
    const header = document.getElementById('gallery-sticky-header');
    if (header) {
        const closeBtn = header.querySelector('button[onclick="window.exitSelectMode()"]');
        if (closeBtn) closeBtn.style.display = 'none';
        const counter = header.querySelector('.select-counter');
        if (counter) counter.style.display = 'none';
        const menuBtn = header.querySelector('button[onclick="window.showStub(\'Меню\', \'more\')"]');
        if (menuBtn) menuBtn.style.display = 'block';
    }
    
    // Перерисовываем сетку (снимаем выделение)
    if (window.renderPhotos) window.renderPhotos();
};

// 3. Обработчик клика (только для выделения)
window.handlePhotoClick = function(globalIdx, el, photoId) {
    if (window._selectedPhotos.has(photoId)) {
        window._selectedPhotos.delete(photoId);
    } else {
        window._selectedPhotos.add(photoId);
    }

    // Обновляем визуал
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

    // Обновляем счетчик
    const counter = document.querySelector('.select-counter');
    if (counter) counter.textContent = window._selectedPhotos.size;

    // Если ничего не выбрано — выходим из режима
    if (window._selectedPhotos.size === 0) {
        window.exitSelectMode();
    } else if (!window._selectMode) {
        window.enterSelectMode(); // Включаем режим при первом клике
    }
};
