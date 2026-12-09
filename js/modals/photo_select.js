window._selectedPhotos = new Set();
window._selectMode = false;
window._isLongPress = false;

window.exitSelectMode = function() {
    window._selectMode = false;
    window._selectedPhotos.clear();
    if (window.renderPhotos) window.openPhotos();
};

window.deleteSelectedPhotos = async function() {
    if (window._selectedPhotos.size === 0) return;
    window.showConfirm('Удалить выбранные фото (' + window._selectedPhotos.size + ')?', async () => {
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
    });
};

window.handlePhotoClick = function(globalIdx, el, photoId) {
    // Если это был долгий тап, игнорируем клик
    if (window._isLongPress) {
        window._isLongPress = false;
        return;
    }

    if (!window._selectMode) {
        window.openFullGallery(globalIdx);
        return;
    }

    const safeId = Number(photoId);
    const check = el.querySelector('.checkmark');

    if (window._selectedPhotos.has(safeId)) {
        window._selectedPhotos.delete(safeId);
        if (check) { check.style.background = 'rgba(0,0,0,0.3)'; check.innerHTML = ''; }
    } else {
        if (window._selectedPhotos.size >= 10) { alert('Максимум 10 фото'); return; }
        window._selectedPhotos.add(safeId);
        if (check) { check.style.background = 'var(--accent)'; check.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>'; }
    }

    const counter = document.querySelector('.select-counter');
    if (counter) counter.textContent = window._selectedPhotos.size;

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

        // Показываем верхнюю панель и меняем кнопки
        const panel = document.getElementById('gallery-sticky-header');
        if (panel) {
            const leftDiv = panel.children[0];
            if (leftDiv) {
                const btn = leftDiv.querySelector('button');
                const span = leftDiv.querySelector('span');
                if (btn) btn.style.display = 'block';
                if (span) span.style.display = 'block';
            }
            const rightDiv = panel.children[2];
            if (rightDiv) {
                const btn = rightDiv.querySelector('button[onclick*="deleteSelectedPhotos"]');
                if (btn) btn.style.display = 'block';
            }
        }

        // Включаем стили выделения для всех фото
        document.querySelectorAll('.photo-cell').forEach(c => {
            c.style.transform = 'scale(0.85)';
            c.style.borderRadius = '12px';
            c.style.boxShadow = '0 2px 8px rgba(0,0,0,0.5)';
            const check = c.querySelector('.checkmark');
            if (check) check.style.display = 'flex';
        });

        // Принудительно выделяем текущее фото
        const safeId = Number(cell.dataset.id);
        const check = cell.querySelector('.checkmark');
        if (check) {
            window._selectedPhotos.add(safeId);
            check.style.background = 'var(--accent)';
            check.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        }
        
        // Обновляем счетчик
        const counter = document.querySelector('.select-counter');
        if (counter) counter.textContent = window._selectedPhotos.size;
    }, 600);
}, { passive: true });

document.addEventListener('pointerup', function() {
    if (window._longPressTimer) { clearTimeout(window._longPressTimer); window._longPressTimer = null; }
    // Небольшая задержка, чтобы onclick не сработал раньше времени
    setTimeout(() => { window._isLongPress = false; }, 100);
});
document.addEventListener('pointermove', function() {
    if (window._longPressTimer) { clearTimeout(window._longPressTimer); window._longPressTimer = null; }
});

// --- Принудительный вызов шторки при выделении ---
setTimeout(() => {
    if (window._selectedPhotos && window._selectedPhotos.size > 0 && window.showPhotoActionSheet) {
        console.log('🚨 Принудительный вызов шторки из photo_select.js');
        window.showPhotoActionSheet();
    }
}, 200);
