window._selectedPhotos = new Set();
window._selectMode = false;

window.handlePhotoClick = function(globalIdx, el, photoId) {
    if (window._selectMode) {
        const safeId = Number(photoId);
        if (window._selectedPhotos.has(safeId)) {
            window._selectedPhotos.delete(safeId);
            el.style.transform = '';
            el.style.border = 'none';
            const check = el.querySelector('.checkmark');
            if (check) check.style.display = 'none';
        } else {
            window._selectedPhotos.add(safeId);
            el.style.transform = 'scale(0.9)';
            el.style.border = '2px solid var(--accent)';
            const check = el.querySelector('.checkmark');
            if (check) check.style.display = 'flex';
        }
    } else {
        window.openFullGallery(globalIdx);
    }
};

document.addEventListener('pointerdown', function(e) {
    const cell = e.target.closest('.photo-cell');
    if (!cell || window._selectMode) return;

    window._longPressTimer = setTimeout(() => {
        window._selectMode = true;
        if (navigator.vibrate) navigator.vibrate(50);
        window.handlePhotoClick(null, cell, cell.dataset.id);
    }, 800);
}, { passive: true });

document.addEventListener('pointerup', function() {
    if (window._longPressTimer) { clearTimeout(window._longPressTimer); window._longPressTimer = null; }
});
document.addEventListener('pointermove', function() {
    if (window._longPressTimer) { clearTimeout(window._longPressTimer); window._longPressTimer = null; }
});
