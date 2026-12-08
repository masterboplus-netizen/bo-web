import { db } from './api/supabase.js';
import { getCurrentUser, onAuthStateChange } from './api/auth.js';
import { renderLogin } from './screens/login.js';
import { openMenu } from './screens/menu.js';
import { initFloatingMenu } from './ui/floating_menu.js';
import { initAudioButton } from './modals/audio_modal.js';
import { openAddMenu } from './modals/add_menu.js';
import { initAssistantCapsule } from './ui/assistant_capsule.js'; 
import './brain/index.js';

console.log('🚀 main.js успешно загружен!');

function saveCurrentScreen(screen) { localStorage.setItem('currentScreen', screen); }

window.setNavActive = function(tabId) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    const el = document.getElementById('nav-' + tabId);
    if (el) el.classList.add('active');
};

window.hideGalleryCapsule = function() {
    const capsule = document.getElementById('gallery-global-capsule');
    if (capsule) capsule.style.display = 'none';
};

window.showGalleryCapsule = function() {
    const capsule = document.getElementById('gallery-global-capsule');
    if (capsule) capsule.style.display = 'flex';
};

window.hideSplash = () => {
    const splash = document.getElementById('splash-screen');
    const logo = document.getElementById('splash-logo');
    if (splash && logo) {
        logo.style.width = '120px'; logo.style.height = '120px'; logo.style.borderRadius = '28px'; logo.style.transform = 'translateY(-15vh)';
        setTimeout(() => { splash.style.opacity = '0'; setTimeout(() => splash.style.display = 'none', 600); }, 400);
    }
};

window.renderMainMenu = function() {
    
    const content = document.getElementById('app-content');
    if (!content) return;
    content.innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);"><h3 style="color: var(--fg);">Добро пожаловать в Master&Boss!</h3><p>Выберите раздел в меню внизу.</p></div>`;
    window.setNavActive('main');
};

// --- Единый роутер экранов (Без костылей) ---
async function navigateTo(screenId, modulePath, renderFuncName) {
    // 1. Сохраняем состояние и подсвечиваем вкладку
    saveCurrentScreen(screenId);
    window.setNavActive(screenId);
    
    // 2. Очищаем контейнер от старых экранов и висящих панелей (как Альбомы)
    const content = document.getElementById('app-content');
    if (content) content.innerHTML = '';
    
    // 3. Лениво загружаем модуль и рендерим
    try {
        const mod = await import(modulePath);
        if (mod && typeof mod[renderFuncName] === 'function') {
            mod[renderFuncName]();
        } else {
            console.error('Функция рендера не найдена:', renderFuncName);
        }
    } catch (e) {
        alert('Ошибка загрузки экрана: ' + e.message);
    }
}

// --- Публичные методы для вызова из HTML ---
window.openFinance = () => navigateTo('finance', './screens/finance.js', 'renderFinance');
window.openDiary = () => navigateTo('diary', './screens/diary.js', 'renderDiary');
window.openCalendar = () => navigateTo('calendar', './screens/calendar.js', 'renderCalendar');
window.openTasks = () => navigateTo('tasks', './screens/tasks.js', 'renderTasks');
window.openNotepad = () => navigateTo('notepad', './screens/notepad.js', 'renderNotepad');
window.openSocial = () => navigateTo('social', './social/index.js', 'renderSocialScreen');
window.openPhotos = () => navigateTo('photos', './screens/photos.js', 'renderPhotos');

// Объекты требуют передачи данных (fetchObjects)
window.openObjects = async function() {
    saveCurrentScreen('objects');
    window.setNavActive('objects');
    document.getElementById('app-content').innerHTML = '';
    
    try {
        const mod = await import('./screens/objects.js');
        const api = await import('./api/objects.js');
        if (mod && mod.renderObjects && api && api.fetchObjects) {
            const objects = await api.fetchObjects();
            mod.renderObjects(objects);
        }
    } catch(e) { 
        alert('Ошибка Объекты: ' + e.message); 
    }
};

// --- Ленивая загрузка модалок для кнопки Плюс ---
window.openMenu = openMenu;
window.openNewTask = async function() {
    try {
        const mod = await import('./modals/task_create.js');
        if (mod && mod.openNewTask) mod.openNewTask();
    } catch(e) { alert('Ошибка формы задачи: ' + e.message); }
};

window.openNewObject = async function() {
    try {
        const mod = await import('./modals/object_create.js');
        if (mod && mod.openNewObject) mod.openNewObject();
    } catch(e) { alert('Ошибка формы объекта: ' + e.message); }
};

window.openDiaryCreate = async function() {
    try {
        const mod = await import('./modals/diary_create.js');
        if (mod && mod.openDiaryCreate) mod.openDiaryCreate();
    } catch(e) { alert('Ошибка формы дневника: ' + e.message); }
};

window.openCameraModal = async function() { 
    try {
        const mod = await import('./modals/camera_modal.js');
        if (mod && mod.openCameraModal) mod.openCameraModal();
        else if (mod && mod.default) mod.default();
    } catch(e) { alert('Ошибка камеры: ' + e.message); }
};

window.openAddMenu = function() {
    try { openAddMenu(); } catch(e) { alert('Ошибка меню плюс: ' + e.message); }
};

window.openAccount = async () => {
     try { const mod = await import('./screens/account/account.js'); if (mod && mod.openAccount) mod.openAccount(); } catch (e) { console.error(e); } };
window.openAccountSection = async (id) => { try { const mod = await import('./screens/account/account.js'); if (mod && mod.openAccountSection) mod.openAccountSection(id); } catch (e) { console.error(e); } };


function logSplash(msg) {
    const logo = document.getElementById('splash-logo');
    if (logo) {
        let debugDiv = document.getElementById('splash-debug');
            debugDiv = document.createElement('div');
            debugDiv.id = 'splash-debug';
            debugDiv.style.cssText = 'position: absolute; bottom: 20px; left: 0; width: 100%; text-align: center; color: #fff; font-size: 14px; z-index: 1000000;';
            document.getElementById('splash-screen').appendChild(debugDiv);
        }
        debugDiv.innerText = msg;
    }
}

async function startApp() {
    try {
    console.log('🔥 startApp() начал выполняться'); logSplash('1. Начало загрузки...');
    logSplash('2. Проверка пользователя...');
    const user = await getCurrentUser();
    logSplash('3. Пользователь проверен');

    if (!user) {
        const header = document.getElementById('app-header'); if (header) header.style.display = 'none';
        document.querySelector('nav').style.display = 'none';
        document.body.classList.add('login-mode');
        renderLogin(document.getElementById('app-content'));
        return;
    }

    document.querySelector('nav').style.display = 'flex';
    const header = document.getElementById('app-header'); if (header) header.style.display = 'flex';
    document.body.classList.remove('login-mode');

    try {
        const { data: prof } = await db.from('profiles').select('avatar_url').eq('id', user.id).single();
        const avatarDiv = document.querySelector('#app-header > div:last-child > div:last-child');
        if (avatarDiv) {
            avatarDiv.onclick = async () => { try { const mod = await import('./screens/account/account.js'); if (mod && mod.openAccount) mod.openAccount(); } catch (e) { console.error('Ошибка загрузки профиля:', e); } };
            if (prof && prof.avatar_url) avatarDiv.innerHTML = `<img src="${prof.avatar_url}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`; else avatarDiv.innerText = 'А';
        }
    } catch (e) { console.warn('Не удалось загрузить аватарку', e); }

    logSplash('4. Рендер меню...');
    window.renderMainMenu();
    logSplash('5. Меню готово');
    setTimeout(() => initFloatingMenu(), 100);
    if (typeof initAssistantCapsule === 'function') initAssistantCapsule();
    if (typeof initAudioButton === 'function') initAudioButton();
    onAuthStateChange((event) => { if (event === 'SIGNED_OUT') window.location.reload(); });
}

} catch (e) {
        console.error('Критическая ошибка при запуске:', e);
        const splash = document.getElementById('splash-screen');
        if (splash) splash.innerHTML = `<div style="color: red; padding: 20px; text-align: center;">Ошибка загрузки: ${e.message}</div>`;
    }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { startApp(); setTimeout(() => window.hideSplash(), 300); logSplash('6. Скрытие сплэша'); });
else { startApp(); setTimeout(() => window.hideSplash(), 300); logSplash('6. Скрытие сплэша'); }

window.addEventListener('error', function(e) { console.error('ГЛОБАЛЬНАЯ ОШИБКА:', e.message); });
window.addEventListener('unhandledrejection', function(e) { console.error('НЕОБРАБОТАННЫЙ PROMISE:', e.reason); });
