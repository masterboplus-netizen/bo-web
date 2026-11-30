import { getCurrentUser } from './api/auth.js';
import { renderLogin } from './screens/login.js';

console.log('[DEBUG] main.js загружен');

async function startApp() {
    console.log('[DEBUG] startApp начал работу');
    
    try {
        const user = await getCurrentUser();
        console.log('[DEBUG] getCurrentUser вернул:', user ? 'Пользователя' : 'null');

        if (!user) {
            console.log('[DEBUG] Пользователь не авторизован, показываем экран входа');
            document.querySelector('nav').style.display = 'none';
            const header = document.getElementById('app-header');
            if (header) header.style.display = 'none';
            document.body.classList.add('login-mode');
            renderLogin(document.getElementById('app-content'));
            return;
        }

        console.log('[DEBUG] Пользователь авторизован, показываем меню');
        document.querySelector('nav').style.display = 'flex';
        const header = document.getElementById('app-header');
        if (header) header.style.display = 'flex';
        document.body.classList.remove('login-mode');
        
        document.getElementById('app-content').innerHTML = '<h2 style="text-align:center; margin-top:50px;">Добро пожаловать!</h2><p style="text-align:center; color:grey;">Вы вошли в систему.</p>';
        
    } catch (e) {
        console.error('[DEBUG] Ошибка в startApp:', e);
        document.getElementById('app-content').innerHTML = `<div style="color:red; padding:20px;">Ошибка: ${e.message}</div>`;
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
} else {
    startApp();
}
