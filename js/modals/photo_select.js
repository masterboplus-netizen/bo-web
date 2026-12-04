window._selectedPhotos = new Set();
window._selectMode = false;

window.exitSelectMode = function() {
    window._selectMode = false;
    window._selectedPhotos.clear();
    if (window.renderPhotos) window.renderPhotos();
};

window.deleteSelectedPhotos = async function() {
    if (window._selectedPhotos.size === 0) return;
    if (!confirm('Удалить выбранные фото (' + window._selectedPhotos.size + ')?')) return;

    const idsToDelete = Array.from(window._selectedPhotos);
    try {
        const { deletePhotoPermanently } = await import('../api/photos.js');
        for (const id of idsToDelete) {
            await deletePhotoPermanently(id);
        }
        window.exitSelectMode();
    } catch (e) {
        alert('Ошибка удаления: ' + e.message);
    }
};

window.handlePhotoClick = function(globalIdx, el, photoId) {
    if (window._selectMode) {
        const check = el.querySelector('.checkmark');

        if (window._selectedPhotos.has(photoId)) {
            window._selectedPhotos.delete(photoId);
            if (check) { check.style.background = 'rgba(0,0,0,0.3)'; check.innerHTML = ''; }
        } else {
            if (window._selectedPhotos.size >= 10) { alert('Максимум 10 фото'); return; }
            window._selectedPhotos.add(photoId);
            if (check) { check.style.background = 'var(--accent)'; check.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>'; }
        }

        const counter = document.querySelector('.select-counter');
        if (counter) counter.textContent = 'Выбрано: ' + window._selectedPhotos.size;

        // Если сняли все галочки — выходим из режима выделения
        if (window._selectedPhotos.size === 0) {
            window.exitSelectMode();
        }

    } else {
        window.openFullGallery(globalIdx);
    }
};

// === ДОЛГОЕ НАЖАТИЕ ===
let _pressStartX = 0;
let _pressStartY = 0;
const MOVE_THRESHOLD = 10;

document.addEventListener('pointerdown', function(e) {
    const cell = e.target.closest('.photo-cell');
    if (!cell || window._selectMode) return;

    _pressStartX = e.clientX;
    _pressStartY = e.clientY;

    window._longPressTimer = setTimeout(() => {
        window._selectMode = true;
        if (navigator.vibrate) navigator.vibrate(50);
        
        // Перерисовываем галерею, чтобы появились панели и кружочки
        if (window.renderPhotos) window.renderPhotos();
        
        // Выделяем текущее фото (после перерисовки)
        setTimeout(() => {
            const newCell = document.querySelector(`.photo-cell[data-id="${cell.dataset.id}"]`);
            if (newCell) window.handlePhotoClick(null, newCell, cell.dataset.id);
        }, 50);

    }, 800);
}, { passive: true });

document.addEventListener('pointerup', function() {
    if (window._longPressTimer) { clearTimeout(window._longPressTimer); window._longPressTimer = null; }
});

document.addEventListener('pointercancel', function() {
    if (window._longPressTimer) { clearTimeout(window._longPressTimer); window._longPressTimer = null; }
});

document.addEventListener('pointermove', function(e) {
    if (!window._longPressTimer) return;
    const dx = Math.abs(e.clientX - _pressStartX);
    const dy = Math.abs(e.clientY - _pressStartY);
    if (dx > MOVE_THRESHOLD || dy > MOVE_THRESHOLD) {
        clearTimeout(window._longPressTimer);
        window._longPressTimer = null;
    }
});
