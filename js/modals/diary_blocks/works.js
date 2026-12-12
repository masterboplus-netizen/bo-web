export function renderWorksBlock(workOptions) {
    return `
        <div style="margin-bottom:15px;">
            <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Работы</label>
            <div id="d-works" style="display:flex; flex-direction:column; gap:8px;"></div>
            <button onclick="window.addDWork()" style="background:transparent; border:1px dashed var(--fg-dim); padding:10px; border-radius:8px; color:var(--fg); width:100%; margin-top:8px; font-size:14px; cursor:pointer;">+ Добавить работу</button>
        </div>
    `;
}

export function initWorksBlock(workOptions) {
    window.addDWork = () => document.getElementById('d-works').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; align-items:center;" class="d-work-row">
            <select class="d-work-select" style="flex:2; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px; -webkit-appearance:none;">${workOptions}</select>
            <input type="number" class="d-work-qty" placeholder="Кол-во" style="flex:1; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px;">
            <button onclick="this.parentElement.remove()" style="background:var(--bg3); border:none; color:#ff453a; width:40px; height:40px; border-radius:8px; cursor:pointer; font-size:16px;">✕</button>
        </div>
    `);
}

export function collectWorks() {
    const works = [];
    document.querySelectorAll('.d-work-row').forEach(row => {
        const sel = row.querySelector('.d-work-select');
        if (sel.value) works.push({ work_id: sel.value, qty: parseFloat(row.querySelector('.d-work-qty').value) || 0 });
    });
    return works;
}
