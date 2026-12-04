window._selectedPhotos = new Set();
window._selectMode = false;

window.enterSelectMode = function() {
    window._selectMode = true;
};

window.exitSelectMode = function() {
    window._selectMode = false;
    window._selectedPhotos.clear();
    document.querySelectorAll('.photo-cell').forEach(el => {
        el.style.transform = '';
        el.style.border = 'none';
        el.classList.remove('selected');
        const check = el.querySelector('.checkmark');
        if (check) check.style.display = 'none';
    });
};

window.togglePhotoSelection = function(photoId, el) {
    if (!window._selectMode) return;
    const safeId = Number(photoId);
    
    if (window._selectedPhotos.has(safeId)) {
        window._selectedPhotos.delete(safeId);
        el.classList.remove('selected');
        el.style.border = 'none';
        el.style.transform = '';
        const check = el.querySelector('.checkmark');
        if (check) check.style.display = 'none';
    } else {
        if (window._selectedPhotos.size >= 10) {
            alert('Максимум 10 фото');
            return;
        }
        window._selectedPhotos.add(safeId);
        el.classList.add('selected');
        el.style.border = '2px solid var(--accent)';
        el.style.transform = 'scale(0.9)';
        const check = el.querySelector('.checkmark');
        if (check) check.style.display = 'flex';
    }
};

window.handlePhotoClick = function(globalIdx, el, photoId) {
    if (window._selectMode) {
        window.togglePhotoSelection(photoId, el);
    } else {
        window.openFullGallery(globalIdx);
    }
};

// Инициализация обработчиков для всех элементов при клике
document.addEventListener('DOMContentLoaded', () => {
    document.body.addEventListener('touchstart', (e) => {
        const cell = e.target.closest('.photo-cell');
        if (!cell || window._selectMode) return;
        
        const photoId = parseInt(cell.dataset.id);
        if (!photoId) return;

        cell._longPressTimer = setTimeout(() => {
            if (!window._selectMode) {
                window._selectMode = true;
                window.togglePhotoSelection(photoId, cell);
                if (navigator.vibrate) navigator.vibrate(50);
            }
        }, 500); // 0.5 сек
    }, { passive: true });

    document.body.addEventListener('touchend', (e) => {
        const cell = e.target.closest('.photo-cell');
        if (cell && cell._longPressTimer) {
            clearTimeout(cell._longPressTimer);
            cell._longPressTimer = null;
        }
    });

    document.body.addEventListener('touchmove', (e) => {
        const cell = e.target.closest('.photo-cell');
        if (cell && cell._longPressTimer) {
            clearTimeout(cell._longPressTimer);
            cell._longPressTimer = null;
        }
    }, { passive: true });

    // Отключаем контекстное меню
    document.body.addEventListener('contextmenu', (e) => {
        if (e.target.closest('.photo-cell')) e.preventDefault();
    });
});
