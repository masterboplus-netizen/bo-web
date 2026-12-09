import { db } from './api/supabase.js';
import { getCurrentUser, onAuthStateChange } from './api/auth.js';
import { renderLogin } from './screens/login.js';

// ОСТАЛЬНЫЕ ИМПОРТЫ ВРЕМЕННО ОТКЛЮЧЕНЫ
// import { openMenu } from './screens/menu.js';
// import { initFloatingMenu } from './ui/floating_menu.js';
// import { initAudioButton } from './modals/audio_modal.js';
// import { openAddMenu } from './modals/add_menu.js';
// import { initAssistantCapsule } from './ui/assistant_capsule.js'; 
// import './brain/index.js';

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
    content.innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);"><h3 style="color: var(--fg);">Добро пожаловать в Master&Boss!</h3><p>Выберите раздел в меню внизу.</p></div>`;
    window.setNavActive('main');
};

window.openFinance = () => alert('Финансы (временно отключено)');
window.openDiary = () => alert('Дневник (временно отключено)');
window.openCalendar = () => alert('Календарь (временно отключено)');
window.openTasks = () => alert('Задачи (временно отключено)');
window.openObjects = () => alert('Объекты (временно отключено)');
window.openNotepad = () => alert('Блокнот (временно отключено)');
window.openSocial = () => alert('CRM (временно отключено)');
window.openPhotos = () => alert('Галерея (временно отключено)');
window.openCameraModal = () => alert('Камера (временно отключено)');
window.openAddMenu = () => alert('Плюс (временно отключено)');
window.openAccount = () => alert('Профиль (временно отключено)');
window.openAssistant = () => alert('Бо (временно отключено)');

async function startApp() {
    console.log('🔥 startApp() начал выполняться');
    
    // ТАЙМАУТ ДЛЯ БАЗЫ: если не ответит за 5 сек, запускаем логин
    let user = null;
    try {
        user = await Promise.race([
            getCurrentUser(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Таймаут')), 5000))
        ]);
    } catch (e) {
        console.warn('База не ответила:', e.message);
    }

    if (!user) {
        document.querySelector('nav').style.display = 'none';
        const header = document.getElementById('app-header'); if (header) header.style.display = 'none';
        renderLogin(document.getElementById('app-content'));
        window.hideSplash(); // Убираем логотип в любом случае
        return;
    }

    document.querySelector('nav').style.display = 'flex';
    const header = document.getElementById('app-header'); if (header) header.style.display = 'flex';

    window.renderMainMenu();
    window.hideSplash(); // Убираем логотип
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { startApp(); });
else { startApp(); }
