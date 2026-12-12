export function renderBlocksBlock() {
    return `
        <div style="margin-bottom:15px;">
            <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Простои (соседи, нет ключа)</label>
            <div id="d-blocks" style="display:flex; flex-direction:column; gap:8px;"></div>
            <button onclick="window.addDBlock()" style="background:transparent; border:1px dashed var(--fg-dim); padding:10px; border-radius:8px; color:var(--fg); width:100%; margin-top:8px; font-size:14px; cursor:pointer;">+ Добавить простой</button>
        </div>
    `;
}

export function initBlocksBlock() {
    window.addDBlock = () => document.getElementById('d-blocks').insertAdjacentHTML('beforeend', `
        <div style="display:flex; gap:8px; align-items:center;" class="d-block-row">
            <input type="text" class="d-block-text" placeholder="Причина простоя" style="flex:1; padding:10px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:14px;">
            <button onclick="this.parentElement.remove()" style="background:var(--bg3); border:none; color:#ff453a; width:40px; height:40px; border-radius:8px; cursor:pointer; font-size:16px;">✕</button>
        </div>
    `);
}

export function collectBlocks() {
    const blocks = [];
    document.querySelectorAll('.d-block-row').forEach(row => {
        const txt = row.querySelector('.d-block-text').value.trim();
        if (txt) blocks.push({ description: txt });
    });
    return blocks;
}
