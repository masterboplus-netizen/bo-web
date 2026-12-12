export function renderPhotosBlock() {
    return `
        <div style="margin-bottom:15px;">
            <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Фото</label>
            <div style="display:flex; gap:10px; margin-bottom:10px;">
                <input type="file" id="d-photo-camera" accept="image/*" capture="environment" style="display:none;">
                <button onclick="document.getElementById('d-photo-camera').click()" style="flex:1; padding:12px; background:var(--bg3); border:1px solid var(--border); border-radius:8px; color:var(--fg); font-size:14px; cursor:pointer;">📷 Камера</button>
                <input type="file" id="d-photo-gallery" accept="image/*" multiple style="display:none;">
                <button onclick="document.getElementById('d-photo-gallery').click()" style="flex:1; padding:12px; background:var(--bg3); border:1px solid var(--border); border-radius:8px; color:var(--fg); font-size:14px; cursor:pointer;">🖼 Галерея</button>
            </div>
            <div id="d-photo-preview" style="display:flex; gap:8px; flex-wrap:wrap;"></div>
        </div>
    `;
}

export function initPhotosBlock() {
    let selectedFiles = [];
    const handleFiles = (files) => {
        Array.from(files).forEach(file => {
            selectedFiles.push(file);
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.style.cssText = 'width:60px; height:60px; border-radius:8px; object-fit:cover; border:1px solid var(--border);';
            document.getElementById('d-photo-preview').appendChild(img);
        });
    };
    document.getElementById('d-photo-camera').onchange = (e) => handleFiles(e.target.files);
    document.getElementById('d-photo-gallery').onchange = (e) => handleFiles(e.target.files);
    return selectedFiles;
}
