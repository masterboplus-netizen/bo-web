import { db } from './api/supabase.js';
import { getCurrentUser, onAuthStateChange } from './api/auth.js';
import { renderLogin } from './screens/login.js';
import { openMenuSettings, openWidgetSettings } from './screens/settings.js';
import { openMenu } from './screens/menu.js';
import { initFloatingMenu } from './ui/floating_menu.js';
import { initAudioButton } from './modals/audio_modal.js';
import { openAddMenu } from './modals/add_menu.js';
import { openNewObject } from './modals/object_create.js';
import { initAssistantCapsule } from './ui/assistant_capsule.js'; 
import './brain/index.js';

// СТРАХОВКА: Если через 3 секунды сплэш все еще висит, принудительно его скрываем
setTimeout(() => {
    const splash = document.getElementById('splash-screen');
    if (splash && splash.style.display !== 'none') {
        console.warn('Принудительное скрытие сплэша (страховка)');
        splash.style.opacity = '0';
        setTimeout(() => splash.style.display = 'none', 600);
    }
}, 3000);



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
        logo.style.width = '120px';
        logo.style.height = '120px';
        logo.style.borderRadius = '28px';
        logo.style.transform = 'translateY(-15vh)';
        setTimeout(() => {
            splash.style.opacity = '0';
            setTimeout(() => splash.style.display = 'none', 600);
        }, 400);
    }
};

window.renderMainMenu = function() {
    window.hideGalleryCapsule();
    const content = document.getElementById('app-content');
    if (!content) return;
    content.innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">
        <h3 style="color: var(--fg);">Добро пожаловать в Master&Boss!</h3>
        <p>Выберите раздел в меню внизу.</p>
    </div>`;
    window.setNavActive('main');
};

window.openFinance = async function() { window.hideGalleryCapsule(); saveCurrentScreen('finance'); window.setNavActive('finance'); try { const mod = await import('./screens/finance.js'); if (mod && mod.renderFinance) mod.renderFinance(); } catch(e) { alert('Ошибка Финансы: ' + e.message); } };
window.openDiary = async function() { window.hideGalleryCapsule(); saveCurrentScreen('diary'); window.setNavActive('diary'); try { const mod = await import('./screens/diary.js'); if (mod && mod.renderDiary) mod.renderDiary(); } catch(e) { alert('Ошибка Дневник: ' + e.message); } };
window.openCalendar = async function() { window.hideGalleryCapsule(); saveCurrentScreen('calendar'); window.setNavActive('calendar'); try { const mod = await import('./screens/calendar.js'); if (mod && mod.renderCalendar) mod.renderCalendar(); } catch(e) { alert('Ошибка Календарь: ' + e.message); } };
window.openTasks = async function() { window.hideGalleryCapsule(); saveCurrentScreen('tasks'); window.setNavActive('tasks'); try { const mod = await import('./screens/tasks.js'); if (mod && mod.renderTasks) mod.renderTasks(); } catch(e) { alert('Ошибка Задачи: ' + e.message); } };
window.openObjects = async function() { window.hideGalleryCapsule(); saveCurrentScreen('objects'); window.setNavActive('objects'); try { const mod = await import('./screens/objects.js'); if (mod && mod.renderObjects) mod.renderObjects(); } catch(e) { alert('Ошибка Объекты: ' + e.message); } };
window.openNotepad = async function() { window.hideGalleryCapsule(); saveCurrentScreen('notepad'); window.setNavActive('notepad'); try { const mod = await import('./screens/notepad.js'); if (mod && mod.renderNotepad) mod.renderNotepad(); } catch(e) { alert('Ошибка Блокнот: ' + e.message); } };
window.openSocial = async function() { window.hideGalleryCapsule(); saveCurrentScreen('social'); window.setNavActive('social'); try { const mod = await import('./social/index.js'); if (mod && mod.renderSocialScreen) mod.renderSocialScreen(); } catch(e) { alert('Ошибка CRM: ' + e.message); } };
window.openPhotos = async function() {
    window.showGalleryCapsule(); 
    saveCurrentScreen('photos'); 
    window.setNavActive('photos'); 
    try { 
        const mod = await import('./screens/photos.js'); 
        if (mod && mod.renderPhotos) mod.renderPhotos(); 
    } catch(e) { 
        alert('Ошибка Галерея: ' + e.message); 
    } 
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

window.openNewObject = openNewObject;
window.openNewTask = openNewTask;

window.openNewTask = async function() {
    try {
        const mod = await import('./modals/task_create.js');
        if (mod && mod.openNewTask) {
            mod.openNewTask();
        } else {
            alert('Ошибка: функция openNewTask не найдена');
        }
    } catch (e) {
        alert('Ошибка загрузки формы: ' + e.message);
    }
};

// 

window.openAccount = async () => {
    window.hideGalleryCapsule(); try { const mod = await import('./screens/account/account.js'); if (mod && mod.openAccount) mod.openAccount(); } catch (e) { console.error(e); } };
window.openAccountSection = async (id) => { try { const mod = await import('./screens/account/account.js'); if (mod && mod.openAccountSection) mod.openAccountSection(id); } catch (e) { console.error(e); } };

async function startApp() {
    console.log('🔥 startApp() начал выполняться');
    
    const user = await getCurrentUser();

    if (!user) {
        // document.querySelector('nav').style.display = 'none';
        const header = document.getElementById('app-header');
        if (header) header.style.display = 'none';
        document.body.classList.add('login-mode');
        renderLogin(document.getElementById('app-content'));
        return;
    }

    document.querySelector('nav').style.display = 'flex';
    const header = document.getElementById('app-header');
    if (header) header.style.display = 'flex';
    document.body.classList.remove('login-mode');

    try {
        const { data: prof } = await db.from('profiles').select('avatar_url').eq('id', user.id).single();
        const avatarDiv = document.querySelector('#app-header > div:last-child > div:last-child');

        if (avatarDiv) {
            avatarDiv.onclick = async () => {
                try {
                    const mod = await import('./screens/account/account.js');
                    if (mod && mod.openAccount) mod.openAccount();
                } catch (e) { console.error('Ошибка загрузки профиля:', e); }
            };
            if (prof && prof.avatar_url) {
                avatarDiv.innerHTML = `<img src="${prof.avatar_url}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
            } else {
                avatarDiv.innerText = 'А';
            }
        }
    } catch (e) { console.warn('Не удалось загрузить аватарку', e); }

    window.renderMainMenu();

    setTimeout(() => initFloatingMenu(), 100);
    if (typeof initAssistantCapsule === 'function') initAssistantCapsule();
    if (typeof initAudioButton === 'function') initAudioButton();

    onAuthStateChange((event) => { if (event === 'SIGNED_OUT') window.location.reload(); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => {
    startApp();
    setTimeout(() => window.hideSplash(), 300);
});
else {
    startApp();
    setTimeout(() => window.hideSplash(), 300);
}

window.addEventListener('error', function(e) { console.error('ГЛОБАЛЬНАЯ ОШИБКА:', e.message); });
window.addEventListener('unhandledrejection', function(e) { console.error('НЕОБРАБОТАННЫЙ PROMISE:', e.reason); });

window.openMenuSettings = openMenuSettings;
window.openWidgetSettings = openWidgetSettings;

window.goBackToAccount = async () => {
    try {
        const mod = await import('./screens/account/account.js');
        if (mod && mod.openAccount) mod.openAccount();
    } catch(e) { console.error('Ошибка возврата в ЛК:', e); }
};

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('capsule-dynamic-items');
    if (!container) return;

    let pressTimer = null;
    let isDragging = false;
    let draggedItem = null;

    container.addEventListener('touchstart', (e) => {
        const item = e.target.closest('.nav-item');
        if (!item) return;

        pressTimer = setTimeout(() => {
            isDragging = true;
            draggedItem = item;
            item.style.opacity = '0.5';
            item.style.transform = 'scale(1.05)';
            if (navigator.vibrate) navigator.vibrate(50);
        }, 1500);
    }, { passive: true });

    container.addEventListener('touchend', (e) => {
        if (pressTimer) clearTimeout(pressTimer);
        if (isDragging && draggedItem) {
            draggedItem.style.opacity = '1';
            draggedItem.style.transform = 'scale(1)';
            draggedItem = null;
            isDragging = false;
        }
    });

    container.addEventListener('touchmove', (e) => {
        if (!isDragging || !draggedItem) return;
        e.preventDefault();
        const touch = e.touches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        if (!element) return;
        const targetItem = element.closest('.nav-item');
        if (targetItem && targetItem !== draggedItem) {
            const items = Array.from(container.children);
            const draggedIndex = items.indexOf(draggedItem);
            const targetIndex = items.indexOf(targetItem);
            if (draggedIndex < targetIndex) {
                container.insertBefore(draggedItem, targetItem.nextSibling);
            } else {
                container.insertBefore(draggedItem, targetItem);
            }
        }
    }, { passive: false });
});
