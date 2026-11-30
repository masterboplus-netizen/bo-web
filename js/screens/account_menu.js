export function openAccountMenu() {
    // Создаем оверлей
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.5); z-index:99999; display:flex; flex-direction:column; justify-content:flex-end; opacity:0; transition:opacity 0.2s;';
    
    // Создаем само меню (Bottom Sheet)
    const sheet = document.createElement('div');
    sheet.style.cssText = 'background:var(--bg2); border-radius:20px 20px 0 0; padding:20px; transform:translateY(100%); transition:transform 0.3s; display:flex; flex-direction:column; gap:10px;';
    
    sheet.innerHTML = `
        <div style="width:40px; height:4px; background:var(--bg3); border-radius:2px; margin:0 auto 15px;"></div>
        <div style="display:flex; align-items:center; gap:15px; margin-bottom:10px;">
            <div style="width:50px; height:50px; border-radius:50%; background:var(--accent); display:flex; align-items:center; justify-content:center; color:white; font-size:20px; font-weight:bold;">A</div>
            <div>
                <div style="color:var(--fg); font-size:16px; font-weight:bold;">Пользователь</div>
                <div style="color:var(--fg-dim); font-size:12px;">user@example.com</div>
            </div>
        </div>
        
        <div onclick="window.openAccount()" style="padding:14px; background:var(--bg3); border-radius:12px; cursor:pointer; color:var(--fg); display:flex; align-items:center; gap:10px;">
            👤 Мой профиль
        </div>
        <div onclick="window.openSettings()" style="padding:14px; background:var(--bg3); border-radius:12px; cursor:pointer; color:var(--fg); display:flex; align-items:center; gap:10px;">
            ⚙️ Настройки приложения
        </div>
        <div onclick="window.logout()" style="padding:14px; background:rgba(255,59,48,0.1); border-radius:12px; cursor:pointer; color:#ff3b30; display:flex; align-items:center; gap:10px; margin-top:10px;">
            🚪 Выйти
        </div>
    `;
    
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
    
    // Анимация появления
    setTimeout(() => {
        overlay.style.opacity = '1';
        sheet.style.transform = 'translateY(0)';
    }, 10);
    
    // Закрытие по клику на оверлей
    overlay.onclick = (e) => {
        if (e.target === overlay) close();
    };
    
    function close() {
        overlay.style.opacity = '0';
        sheet.style.transform = 'translateY(100%)';
        setTimeout(() => overlay.remove(), 300);
    }
    
    // Глобальная функция выхода (пока заглушка, потом подключим Supabase)
    window.logout = () => {
        if (confirm('Выйти из аккаунта?')) {
            localStorage.clear();
            window.location.reload();
        }
    };
}

window.openAccountMenu = openAccountMenu;
