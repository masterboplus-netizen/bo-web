import { db } from './api/supabase.js';
import { getCurrentUser, onAuthStateChange } from './api/auth.js';
import { renderLogin } from './screens/login.js';

// === ШАГ 1: Пробуем импортировать task_create.js ===
import { openNewTask } from './modals/task_create.js';
console.log('✅ task_create.js импортирован');

console.log('🚀 main.js загружен');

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
    content.innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);"><h3 style="color: var(--fg);">Добро пожаловать!</h3><p>Шаг 1: task_create.js загружен.</p></div>`;
};

window.openNewTask = openNewTask;

window.openTasks = async function() {
    const content = document.getElementById('app-content');
    content.innerHTML = `<div style="padding: 20px;">Список задач (заглушка)</div>`;
};

async function startApp() {
    console.log('🔥 startApp() начал выполняться');
    try {
        const user = await getCurrentUser();
        if (!user) {
            document.querySelector('nav').style.display = 'none';
            const header = document.getElementById('app-header'); if (header) header.style.display = 'none';
            document.body.classList.add('login-mode');
            renderLogin(document.getElementById('app-content'));
        } else {
            document.querySelector('nav').style.display = 'flex';
            const header = document.getElementById('app-header'); if (header) header.style.display = 'flex';
            document.body.classList.remove('login-mode');
            window.renderMainMenu();
        }
    } catch (e) {
        console.error('Ошибка старта:', e);
        document.getElementById('app-content').innerHTML = '<div style="color:red">Ошибка: ' + e.message + '</div>';
    } finally {
        window.hideSplash();
    }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startApp);
else startApp();
