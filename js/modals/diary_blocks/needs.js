export function renderNeedsBlock() {
    return `
        <div style="margin-bottom:15px;">
            <label style="font-size:13px; color:#2196f3; margin-bottom:5px; display:block;">Не хватает (Закупка)</label>
            <div id="d-needs" style="display:flex; flex-direction:column; gap:8px;"></div>
            <button onclick="window.addDNeed()" style="background:rgba(33,150,243,0.1); border:1px dashed #2196f3; padding:10px; border-radius:8px; color:#2196f3; width:100%; margin-top:8px; font-size:14px; cursor:pointer;">+ Добавить материал</button>
        </div>
    `;
}

export function initNeedsBlock(materialOptions) {
    window.addDNeed = () => document.getElementById('d-needs').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; align-items:center;" class="d-need-row">
            <select class="d-need-select" style="flex:2; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px; -webkit-appearance:none;">${materialOptions}</select>
            <input type="number" class="d-need-qty" placeholder="Кол-во" style="flex:1; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px;">
            <button onclick="this.parentElement.remove()" style="background:var(--bg3); border:none; color:#ff453a; width:40px; height:40px; border-radius:8px; cursor:pointer; font-size:16px;">✕</button>
        </div>
    `);
}

export function collectNeeds() {
    const needs = [];
    document.querySelectorAll('.d-need-row').forEach(row => {
        const sel = row.querySelector('.d-need-select');
        if (sel.value) needs.push({ catalog_item_id: sel.value, quantity: parseFloat(row.querySelector('.d-need-qty').value) || 0 });
    });
    return needs;
}
