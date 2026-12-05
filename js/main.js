import { getCurrentUser } from './api/auth.js';
import { renderLogin } from './screens/login.js';

console.log('🚀 main.js загружен!');

window.hideSplash = () => {
    const splash = document.getElementById('splash-screen');
    if (splash) {
        splash.style.opacity = '0';
        setTimeout(() => splash.style.display = 'none', 600);
    }
};

window.renderMainMenu = function() {
    const content = document.getElementById('app-content');
    if (!content) return;
    content.innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);"><h3 style="color: var(--fg);">Добро пожаловать!</h3><p>Выберите раздел в меню внизу.</p></div>';
};

async function startApp() {
    try {
        const user = await getCurrentUser();
        if (!user) {
            const header = document.getElementById('app-header'); if (header) header.style.display = 'none';
            const nav = document.querySelector('nav'); if (nav) nav.style.display = 'none';
            document.body.classList.add('login-mode');
            renderLogin(document.getElementById('app-content'));
        } else {
            const nav = document.querySelector('nav'); if (nav) nav.style.display = 'flex';
            const header = document.getElementById('app-header'); if (header) header.style.display = 'flex';
            document.body.classList.remove('login-mode');
            window.renderMainMenu();
        }
    } catch (e) {
        document.getElementById('app-content').innerHTML = '<div style="color:red">Ошибка: ' + e.message + '</div>';
    } finally {
        window.hideSplash();
    }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startApp);
else startApp();
