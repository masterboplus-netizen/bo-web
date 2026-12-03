import { db } from './api/supabase.js';
import { getCurrentUser, onAuthStateChange } from './api/auth.js';
import { renderLogin } from './screens/login.js';
import { openMenu } from './screens/menu.js';
import { renderObjects } from './screens/objects.js';
import { initFloatingMenu } from './ui/floating_menu.js';
import { fetchObjects } from './api/objects.js';
import { openAddMenu } from './modals/add_menu.js';
import { initAudioButton } from './modals/audio_modal.js';
import './modals/camera_modal.js';
import { renderTasks } from './screens/tasks.js';
import { initAssistantCapsule } from './ui/assistant_capsule.js'; 
import './brain/index.js';

console.log('🚀 main.js (MasterBoss 7.1) успешно загружен!');

// === ТВОЙ СТАРЫЙ КОД (СОХРАНЕН ПОЛНОСТЬЮ) ===
window.renderMainMenu = function() {
    document.getElementById('app-content').innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">
        <h3 style="color: var(--fg);">Добро пожаловать в MasterBoss!</h3>
        <p>Выберите раздел в меню внизу.</p>
    </div>`;
    window.setNavActive('main');
};

window.openObjects = async function() {
    document.getElementById('app-content').innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">Загрузка...</div>';
    try {
        const objects = await fetchObjects();
        renderObjects(objects);
    } catch (e) {
        document.getElementById('app-content').innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${e.message}</div>`;
    }
    window.setNavActive('objects');
};

window.openTasks = renderTasks;

window.openAddMenu = openAddMenu;

window.openSettings = function() {
    document.getElementById('app-content').innerHTML = `
        <div style="background: var(--bg2); border-radius: 12px; padding: 20px; margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; border-bottom: 1px solid var(--bg3); padding-bottom: 10px;">
                <span>Версия приложения</span>
                <span style="color: var(--fg-dim);">7.1</span>
            </div>
        </div>
    `;
    window.setNavActive('main');
};

window.showStub = function(title, tabId) {
    document.getElementById('app-content').innerHTML = `
        <div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">
            <div style="font-size: 50px; margin-bottom: 20px;">🚧</div>
            <h3>${title}</h3>
            <p>Раздел в разработке.</p>
        </div>`;
    if (tabId) window.setNavActive(tabId);
};

window.setNavActive = function(tabId) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const el = document.getElementById('nav-' + tabId);
    if (el) el.classList.add('active');
}

// === НОВАЯ ЛОГИКА ДЛЯ АВТОРИЗАЦИИ И ЗАПУСКА ===
async function startApp() {
    console.log('🔥 startApp() начал выполняться');
    const user = await getCurrentUser();
    
    if (!user) {
        // Если не залогинен — показываем логин
        document.querySelector('nav').style.display = 'none';
        const header = document.getElementById('app-header');
        if (header) header.style.display = 'none';
        document.body.classList.add('login-mode');
        renderLogin(document.getElementById('app-content'));
        return;
    }
    
    // Если залогинен — инициализируем всё
    document.querySelector('nav').style.display = 'flex';
    const header = document.getElementById('app-header');
    if (header) header.style.display = 'flex';
    document.body.classList.remove('login-mode');
    
    // Загружаем аватарку (как было)
    try {
        const { data: prof } = await db.from('profiles').select('avatar_url').eq('id', user.id).single();
        const avatarDiv = document.querySelector('#app-header > div:last-child > div:last-child');
        if (avatarDiv) {
            if (prof && prof.avatar_url) {
                avatarDiv.innerHTML = `<img src="${prof.avatar_url}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
            } else {
                avatarDiv.innerText = 'А';
            }
        }
    } catch (e) { console.warn('Не удалось загрузить аватарку', e); }

    // Запускаем твой старый интерфейс
    window.renderMainMenu();
    setTimeout(() => initFloatingMenu(), 100);
    if (typeof initAssistantCapsule === 'function') initAssistantCapsule();
    if (typeof initAudioButton === 'function') initAudioButton();
    
    onAuthStateChange((event) => { if (event === 'SIGNED_OUT') window.location.reload(); });
}

// Запуск после загрузки страницы
document.addEventListener('DOMContentLoaded', () => {
    startApp();
});
