import { renderDiary } from './screens/diary.js';
import './modals/diary_edit.js';
import { renderNotepad } from './screens/notepad.js';
import { renderSocialScreen } from './social/index.js';
import { getCurrentUser, onAuthStateChange } from './api/auth.js';
import { renderLogin } from './screens/login.js';
import { renderFinance } from './screens/finance.js';
import { renderCashFlow } from './screens/cashflow.js';
import './modals/finance_operation.js';
import { openMenu } from './screens/menu.js';
window.openMenu = openMenu;
import { showStub } from './ui/stub.js';
import { showConfirm } from './ui/confirm.js';
import { openSettings, openMenuSettings, openWidgetSettings } from './screens/settings.js';
import { renderCalendar } from './screens/calendar.js';
import { renderPhotos } from './screens/photos.js';
import { renderObjects } from './screens/objects.js';
import { initFloatingMenu, renderCapsule, CAPSULE_ITEMS } from './ui/floating_menu.js';
import { initAssistantCapsule } from './ui/assistant_capsule.js';
import { fetchObjects } from './api/objects.js';
import { openAddMenu } from './modals/add_menu.js';
import { initAudioButton } from './modals/audio_modal.js';
import './modals/camera_modal.js';
import { renderTasks } from './screens/tasks.js';
import { openNewTask, saveNewTask } from './modals/task_create.js';
import { openObject } from './screens/objectDetail.js';
import './modals/object_edit.js';
import './modals/object_create.js';
import './screens/taskDetail.js';
import './screens/taskEdit.js';
import './modals/task_actions.js';
import './modals/task_field_edit.js';
import './ui/calendar_modal.js';
import './modals/photo_title.js';
import './modals/photo_upload.js';
import './screens/task_gallery.js';

function saveCurrentScreen(screen) {
    localStorage.setItem('currentScreen', screen);
}

window.openObject = openObject;

window.renderMainMenu = function() {
    const content = document.getElementById('app-content');
    if (!content) return;
    content.innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">
        <h3 style="color: var(--fg);">Добро пожаловать в MasterBoss!</h3>
        <p>Выберите раздел в меню внизу.</p>
    </div>`;
    setNavActive('main');
}; */

window.openObjects = async function() {
    saveCurrentScreen('objects');
    const content = document.getElementById('app-content');
    if (!content) return;
    
    content.innerHTML = '<div style="text-align: center; margin-top: 50px; color: yellow;">[DEBUG] 1. Начало загрузки...</div>';
    
    try {
        content.innerHTML += '<div style="text-align: center; color: yellow;">[DEBUG] 2. Вызываем fetchObjects...</div>';
        const objects = await fetchObjects();
        
        content.innerHTML += '<div style="text-align: center; color: yellow;">[DEBUG] 3. Данные получены! Кол-во: ' + (objects ? objects.length : 'null') + '</div>';
        
        if (!objects || objects.length === 0) {
            content.innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">Объектов пока нет (база вернула пустой массив)</div>';
        } else {
            content.innerHTML += '<div style="text-align: center; color: yellow;">[DEBUG] 4. Начинаем renderObjects...</div>';
            renderObjects(objects);
        }
    } catch (e) {
        content.innerHTML = '<div style="color: red; padding: 20px; text-align: center;"><b>[DEBUG] ОШИБКА:</b><br>' + e.message + '<br><br><pre style="text-align: left; font-size: 12px;">' + (e.stack || '') + '</pre></div>';
        console.error('DEBUG ERROR:', e);
    }
    setNavActive('objects');
}
;

window.openTasks = function() { saveCurrentScreen('tasks'); renderTasks(); };
window.openNewTask = openNewTask;
window.saveNewTask = saveNewTask;
window.openAddMenu = openAddMenu;

export function setNavActive(tabId) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    const el = document.getElementById('nav-' + tabId);
    if (el) el.classList.add('active');
}

async function startApp() {
    const user = await getCurrentUser();

    if (!user) {
        // Не авторизован — показываем экран входа
        document.querySelector('nav').style.display = 'none';
        const header = document.querySelector('.header') || document.querySelector('header') || document.getElementById('app-header');
        if (header) header.style.display = 'none';
        document.body.classList.add('login-mode');
        const capsule = document.getElementById('floating-capsule-wrapper');
        if (capsule) capsule.style.display = 'none';
        const assistant = document.getElementById('assistant-capsule');
        if (assistant) assistant.style.display = 'none';
        renderLogin(document.getElementById('app-content'));
        return;
    }

    // Авторизован — запускаем приложение
    document.querySelector('nav').style.display = 'flex';
    const header = document.querySelector('.header') || document.querySelector('header') || document.getElementById('app-header');
    if (header) header.style.display = 'flex';
    document.body.classList.remove('login-mode');
    const capsule = document.getElementById('floating-capsule-wrapper');
    if (capsule) capsule.style.display = 'flex';
    const assistant = document.getElementById('assistant-capsule');
    if (assistant) assistant.style.display = 'block';
    window.renderMainMenu();
    initAudioButton();
    setTimeout(() => initFloatingMenu(), 100);
    if (typeof initAssistantCapsule === 'function') {
        initAssistantCapsule();
    }

    onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') window.location.reload();
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
} else {
    startApp();
}

window.openCalendar = function() { saveCurrentScreen('calendar'); renderCalendar(); };
window.openPhotos = function() { saveCurrentScreen('photos'); renderPhotos(); };
window.openDiary = function() { saveCurrentScreen('diary'); renderDiary(); };
window.openSocial = function() { saveCurrentScreen('social'); setNavActive(''); renderSocialScreen(); };
window.openNotepad = function() { saveCurrentScreen('notepad'); renderNotepad(); };
window.saveCurrentScreen = saveCurrentScreen;
window.openFinance = function() { saveCurrentScreen('finance'); renderFinance(); };
window.setNavActive = setNavActive;

// --- ГЛОБАЛЬНЫЕ ФУНКЦИИ ДЛЯ ПРИГЛАШЕНИЙ ---
// import { renderInviteScreen } from './screens/invite.js';
// import { acceptInvitation } from './api/invitations.js';

/* window.openInvite = (objectId) => {
    const container = document.getElementById('app-content') || document.body;
    renderInviteScreen(container, objectId);
};

// Обработка ссылки
window.checkInviteToken = async () => {
    const path = window.location.pathname;
    if (path.includes('/join/')) {
        const token = path.split('/join/')[1];
        try {
            const objectId = await acceptInvitation(token);
            alert('Вы успешно добавлены в объект!');
            window.history.replaceState({}, '', '/?v=' + Date.now());
            window.location.reload();
        } catch (err) {
            alert('Ошибка приглашения: ' + err.message);
        }
    }
};

// setTimeout(checkInviteToken, 1000);


// Глобальный перехватчик ошибок для отладки
window.addEventListener('unhandledrejection', event => {
    console.error('PROMISE ERROR DETAILS:', event.reason);
    console.error('ГЛОБАЛЬНАЯ ОШИБКА:', event.reason);
});
window.addEventListener('error', event => {
    console.error('GLOBAL ERROR DETAILS:', event.error);
});
