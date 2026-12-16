// ===== ПИКЕР ДОЛЖНОСТИ (шторка снизу, в стиле приложения) =====
export function openPositionPicker(positions, currentId) {
    return new Promise((resolve) => {
        document.getElementById('position-picker-overlay')?.remove();

        const overlay = document.createElement('div');
        overlay.id = 'position-picker-overlay';
        overlay.style.cssText = 'position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.72); display:flex; align-items:flex-end; justify-content:center;';

        overlay.innerHTML = `
          <div style="width:100%; max-width:560px; background:var(--bg2); color:var(--fg); border-radius:20px 20px 0 0; border:1px solid var(--bg3); border-bottom:none; max-height:70vh; display:flex; flex-direction:column; overflow:hidden; animation: posPickerUp .2s ease-out;">
            <div style="display:flex; justify-content:space-between; align-items:center; padding:16px 18px 10px;">
              <div style="font-size:17px; font-weight:700;">Должность на объекте</div>
              <button id="pos-picker-close" style="background:none; border:none; color:var(--fg-dim); font-size:22px; cursor:pointer; line-height:1; padding:4px;">×</button>
            </div>
            <div style="overflow-y:auto; padding:0 12px 18px; flex:1;">
              <div data-pos-id="" style="padding:12px 10px; border-radius:10px; cursor:pointer; font-size:15px; display:flex; justify-content:space-between; align-items:center;">
                <span>Без должности</span>
                ${!currentId ? '<span style="color:var(--accent);">✓</span>' : ''}
              </div>
              ${positions.map(p => `
                <div data-pos-id="${p.id}" style="padding:12px 10px; border-radius:10px; cursor:pointer; font-size:15px; display:flex; justify-content:space-between; align-items:center;">
                  <span>${p.name}</span>
                  ${Number(currentId) === Number(p.id) ? '<span style="color:var(--accent);">✓</span>' : ''}
                </div>
              `).join('')}
            </div>
          </div>
        `;

        document.body.appendChild(overlay);

        const close = (val) => {
            overlay.remove();
            resolve(val);
        };

        overlay.querySelector('#pos-picker-close').onclick = () => close(undefined);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(undefined); });
        overlay.querySelectorAll('[data-pos-id]').forEach(el => {
            el.onclick = () => close(el.getAttribute('data-pos-id') || null);
        });
    });
}

const style = document.createElement('style');
style.textContent = `@keyframes posPickerUp { from { transform: translateY(100%); opacity: .7; } to { transform: translateY(0); opacity: 1; } }`;
document.head.appendChild(style);
