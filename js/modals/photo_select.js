window._selectedPhotos = new Set();
window._selectMode = false;
window._isLongPress = false;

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
    // Если было долгое нажатие, игнорируем этот клик
    if (window._isLongPress) {
        window._isLongPress = false;
        return;
    }

    // Если режим выделения НЕ включен - открываем фото
    if (!window._selectMode) {
        window.openFullGallery(globalIdx);
        return;
    }

    // Режим выделения включен - ставим/снимаем галочку
    const safeId = Number(photoId);
    const check = el.querySelector('.checkmark');

    if (window._selectedPhotos.has(safeId)) {
        window._selectedPhotos.delete(safeId);
        if (check) { 
            check.style.background = 'rgba(0,0,0,0.3)'; 
            check.innerHTML = ''; 
        }
    } else {
        if (window._selectedPhotos.size >= 10) { alert('Максимум 10 фото'); return; }
        window._selectedPhotos.add(safeId);
        if (check) { 
            check.style.background = 'var(--accent)'; 
            check.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>'; 
        }
    }

    // Обновляем счетчик
    const counter = document.querySelector('.select-counter');
    if (counter) counter.textContent = 'Выбрано: ' + window._selectedPhotos.size;

    // Если сняли все галочки - выходим
    if (window._selectedPhotos.size === 0) {
        window.exitSelectMode();
    }
};

// Обработка долгого нажатия
document.addEventListener('pointerdown', function(e) {
    const cell = e.target.closest('.photo-cell');
    if (!cell || window._selectMode) return;

    window._isLongPress = false;
    window._longPressTimer = setTimeout(() => {
        window._isLongPress = true;
        window._selectMode = true;
        
        if (navigator.vibrate) navigator.vibrate(50);

        const panel = document.getElementById('selection-panel');
        if (panel) {
            panel.style.display = 'flex';
            
            // Включаем стили выделения для всех фото
            document.querySelectorAll('.photo-cell').forEach(c => {
                c.style.transform = 'scale(0.85)';
                c.style.borderRadius = '12px';
                c.style.boxShadow = '0 2px 8px rgba(0,0,0,0.5)';
                const check = c.querySelector('.checkmark');
                if (check) check.style.display = 'flex';
            });
            
            // Сразу выделяем текущее фото
            window.handlePhotoClick(null, cell, cell.dataset.id);
        }
    }, 600); // 600 мс долгое нажатие
}, { passive: true });

document.addEventListener('pointerup', function() {
    if (window._longPressTimer) { clearTimeout(window._longPressTimer); window._longPressTimer = null; }
});
document.addEventListener('pointermove', function() {
    if (window._longPressTimer) { clearTimeout(window._longPressTimer); window._longPressTimer = null; }
});
