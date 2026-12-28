
function hideGalleryCapsule() {
    const container = document.getElementById('global-gallery-capsule-container');
    if (container) container.innerHTML = '';
}

// Проверка темы при запуске
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'light') document.body.classList.add('light-theme');

window.toggleTheme = function() {
    if (document.body.classList.contains('light-theme')) {
        document.body.classList.remove('light-theme');
        localStorage.setItem('theme', 'dark');
    } else {
        document.body.classList.add('light-theme');
        localStorage.setItem('theme', 'light');
    }
};
import { startClock } from './api/date_utils.js';
import { db } from './api/supabase.js';
import { getCurrentUser, onAuthStateChange } from './api/auth.js';
import { renderLogin, renderNewPasswordScreen } from './screens/login.js';
import { openMenu } from './screens/menu.js';
import { initFloatingMenu } from './ui/floating_menu.js';
import { initAudioButton } from './modals/audio_modal.js';
import { openAddMenu } from './modals/add_menu.js';
import { initAssistantCapsule } from './ui/assistant_capsule.js';
import { initPresence } from './social/presence.js';
import { initPush } from './api/push.js';
import { initNotifications } from './notifications/index.js'; 
import './brain/object_context.js';
import './brain/index.js';
import { initMainWidgets } from './ui/main_widgets.js';
import './screens/menu_settings.js';

import './ui/calendar_modal.js';
import './modals/task_actions.js';
import './modals/photo_upload.js';
import './screens/taskEdit.js';
import './screens/kpi.js';
import './screens/crm.js';
import './screens/reports.js';
import './screens/conflicts.js';
import './screens/alerts.js';
import './screens/approvals.js';
import './screens/personal.js';
import './screens/materials.js';
import './screens/equipment.js';
import './screens/works.js';
import './screens/tools.js';
import './screens/documents.js';
import './screens/dictaphone.js';
import './screens/marketing.js';
import './screens/sites.js';
import './screens/portfolio.js';
import './screens/personnel.js';
import './screens/knowledge.js';

window.backToMenu = function() {
  try {
    if (typeof window.openMenu === 'function') { window.openMenu(); return; }
    if (typeof window.renderMainMenu === 'function') { window.renderMainMenu(); return; }
    if (typeof window.openTasks === 'function') { window.openTasks(); return; }
    location.reload();
  } catch(e) { console.warn('backToMenu error', e); }
};
console.log('🚀 main.js успешно загружен!');

function saveCurrentScreen(screen) { localStorage.setItem('currentScreen', screen); }

window.setNavActive = function(tabId) {
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    const el = document.getElementById('nav-' + tabId);
    if (el) el.classList.add('active');

    // Капсула Галереи (Фото/Альбомы/Папки) видна только в разделе Галереи
    const capsule = document.getElementById('global-gallery-capsule-container');
    if (capsule) {
        capsule.style.display = (tabId === 'photos') ? '' : 'none';
    }
};

window.hideSplash = () => {
    const splash = document.getElementById('splash-screen');
    const logo = document.getElementById('splash-logo');
    if (splash && logo) {
        logo.style.width = '120px'; logo.style.height = '120px'; logo.style.borderRadius = '28px'; logo.style.transform = 'translateY(-15vh)';
        setTimeout(() => { splash.style.opacity = '0'; setTimeout(() => splash.style.display = 'none', 600); }, 400);
    } else if (splash) {
        splash.style.display = 'none';
    }
};

window.renderMainMenu = function() {
    const content = document.getElementById('app-content');
    if (!content) return;
    content.innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);"><h3 style="color: var(--fg); margin-bottom: 15px; font-size: 24px;">Добро пожаловать в Master&Boss!</h3><div id="main-date-display" style="color: var(--fg-dim); font-size: 18px; line-height: 1.5;"></div></div>`;
    window.setNavActive('main');
};

// --- Единый роутер экранов ---


async function navigateTo(screenId, modulePath, renderFuncName) {
    if (window.resetCurrentChat) window.resetCurrentChat();
    ['chat-menu-overlay','chat-item-menu','chat-list-menu'].forEach(id => document.getElementById(id)?.remove());
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    hideGalleryCapsule();
    
    saveCurrentScreen(screenId);
    window.setNavActive(screenId);
    const content = document.getElementById('app-content');
    if (content) content.innerHTML = '';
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

window.openFinance = () => navigateTo('finance', './screens/finance.js', 'renderFinance');
window.openDiary = () => navigateTo('diary', './screens/diary.js', 'renderDiary');
window.openCalendar = () => navigateTo('calendar', './screens/calendar.js', 'renderCalendar');
window.openTasks = () => navigateTo('tasks', './screens/tasks.js', 'renderTasks');
window.openNotepad = () => navigateTo('notepad', './screens/notepad.js', 'renderNotepad');
window.openSocial = () => navigateTo('social', './social/index.js', 'renderSocialScreen');
window.openPhotos = () => navigateTo('photos', './screens/photos.js', 'renderPhotos');


window.openMeasurements = async function() {
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    saveCurrentScreen('measurements');
    window.setNavActive('measurements');
    document.getElementById('app-content').innerHTML = '';
    try {
        const mod = await import('./screens/measurements.js');
        if (mod && mod.renderMeasurements) mod.renderMeasurements();
        else console.error('renderMeasurements не найдена');
    } catch(e) { alert('Ошибка Замеры: ' + e.message); }
};


window.openWeatherScreen = async function() {
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    saveCurrentScreen('weather');
    window.setNavActive('weather');
    document.getElementById('app-content').innerHTML = '';
    try {
        const mod = await import('./screens/weather.js');
        if (mod && mod.renderWeatherScreen) mod.renderWeatherScreen();
        else console.error('renderWeatherScreen не найдена');
    } catch(e) { alert('Ошибка Погода: ' + e.message); }
};

window.openRatesScreen = async function() {
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    saveCurrentScreen('rates');
    window.setNavActive('rates');
    document.getElementById('app-content').innerHTML = '';
    try {
        const mod = await import('./screens/rates.js');
        if (mod && mod.renderRatesScreen) mod.renderRatesScreen();
        else console.error('renderRatesScreen не найдена');
    } catch(e) { alert('Ошибка Курсы: ' + e.message); }
};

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
    } catch(e) { alert('Ошибка Объекты: ' + e.message); }
};

window.openMenu = function() {  openMenu(); };
window.openNewTask = async function() { try { const mod = await import('./modals/task_create.js'); if (mod && mod.openNewTask) mod.openNewTask(); } catch(e) { alert('Ошибка формы задачи: ' + e.message); } };
window.openNewObject = async function() { try { const mod = await import('./modals/object_create.js'); if (mod && mod.openNewObject) mod.openNewObject(); } catch(e) { alert('Ошибка формы объекта: ' + e.message); } };
window.openDiaryCreate = async function() { try { const mod = await import('./modals/diary_create.js'); if (mod && mod.openDiaryCreate) mod.openDiaryCreate(); } catch(e) { alert('Ошибка формы дневника: ' + e.message); } };
window.openCameraModal = async function() { try { const mod = await import('./modals/camera_modal.js'); if (mod && mod.openCameraModal) mod.openCameraModal(); else if (mod && mod.default) mod.default(); } catch(e) { alert('Ошибка камеры: ' + e.message); } };
window.openAddMenu = function() { try { openAddMenu(); } catch(e) { alert('Ошибка меню плюс: ' + e.message); } };


window.openAccount = async function() {
    if (window.resetCurrentChat) window.resetCurrentChat();
    ['chat-menu-overlay','chat-item-menu','chat-list-menu'].forEach(id => document.getElementById(id)?.remove());
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка...</div>';
    try {
        const mod = await import('./screens/account/account.js');
        if (mod && mod.openAccount) {
            mod.openAccount();
        } else {
            container.innerHTML = '<div style="color: red; padding: 20px;">Ошибка: функция openAccount не найдена</div>';
        }
    } catch (e) {
        console.error('Ошибка при открытии личного кабинета:', e);
        container.innerHTML = '<div style="color: red; padding: 20px;">Ошибка: ' + e.message + '</div>';
    }
};

window.openAccountSection = async (id) => {
    if (window.resetCurrentChat) window.resetCurrentChat();
    ['chat-menu-overlay','chat-item-menu','chat-list-menu'].forEach(id => document.getElementById(id)?.remove());
    if (window.resetAppContentStyles) window.resetAppContentStyles(); try { const mod = await import('./screens/account/account.js'); if (mod && mod.openAccountSection) mod.openAccountSection(id); } catch (e) { console.error(e); } };

async function startApp() {
    // Проверка: переход по ссылке сброса пароля (только по URL, без флага)
    const _hash = window.location.hash || '';
    const _search = window.location.search || '';
    const _isRecovery = _hash.includes('type=recovery') || _search.includes('type=recovery') || sessionStorage.getItem('recovery_from_link') === '1';
    if (_isRecovery) {
        // Удаляем сессию recovery из localStorage (остаётся в памяти клиента) —
        // чтобы при закрытии приложения не пускать в него под этой сессией
        try {
            Object.keys(localStorage).filter(k => k.startsWith('sb-') && k.endsWith('-auth-token')).forEach(k => localStorage.removeItem(k));
        } catch (e) {}
    }
    if (_isRecovery) {
        // Скрываем всё лишнее (шапка, навигация, плавающее меню)
        const header = document.getElementById('app-header'); if (header) header.style.display = 'none';
        const navEl = document.querySelector('nav'); if (navEl) navEl.style.display = 'none';
        const floating = document.getElementById('floating-capsule-wrapper'); if (floating) floating.style.display = 'none';
        document.body.classList.add('login-mode');
        const _c = document.getElementById('app-content');
        if (_c) renderNewPasswordScreen(_c);
        window.hideSplash();
        return;
    }

    console.log('🔥 startApp() начал выполняться');
    
    // ЗАЩИТА ОТ ЗАВИСАНИЯ (если база не отвечает, запускаем через 5 сек)
    let user = null;
    try {
        user = await Promise.race([
            getCurrentUser(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Таймаут базы')), 5000))
        ]);
    } catch (e) {
        console.warn('База не ответила, принудительный запуск логина:', e.message);
    }

    if (!user) {
        const header = document.getElementById('app-header'); if (header) header.style.display = 'none';
        const navEl = document.querySelector('nav'); if (navEl) navEl.style.display = 'none';
        document.body.classList.add('login-mode');
        renderLogin(document.getElementById('app-content'));
        window.hideSplash();
        return;
    }

    const navEl = document.querySelector('nav'); if (navEl) navEl.style.display = 'flex';
    const header = document.getElementById('app-header'); if (header) header.style.display = 'flex';
    document.body.classList.remove('login-mode');

    try {
        const { data: prof } = await db.from('profiles').select('avatar_url').eq('id', user.id).single();
        const avatarDiv = document.getElementById('header-avatar') || document.querySelector('#app-header > div:last-child > div:last-child');
        if (avatarDiv) {
            avatarDiv.onclick = async () => { try { const mod = await import('./screens/account/account.js'); if (mod && mod.openAccount) mod.openAccount(); } catch (e) { console.error('Ошибка загрузки профиля:', e); } };
            if (prof && prof.avatar_url) avatarDiv.innerHTML = `<img src="${prof.avatar_url}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`; else avatarDiv.innerText = 'А';
        }
    } catch (e) { console.warn('Не удалось загрузить аватарку', e); }

    window.renderMainMenu();

    try { initPresence(); } catch (e) { console.error('Presence init error:', e); }
    try { initPush(); } catch (e) { console.error('Push init error:', e); }
    try { initNotifications(); } catch (e) { console.error('Notifications init error:', e); }

    setTimeout(() => {
        try { initFloatingMenu(); } catch(e) { console.error('Ошибка виджета:', e); }
    }, 100);

    try {
        if (typeof initAssistantCapsule === 'function') initAssistantCapsule();
    } catch(e) { console.error('Ошибка ассистента:', e); }

    try {
        if (typeof initAudioButton === 'function') initAudioButton();
    } catch(e) { console.error('Ошибка микрофона:', e); }

    onAuthStateChange((event) => { if (event === 'SIGNED_OUT') window.location.reload(); });
    
    window.hideSplash();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { startApp(); });
else { startApp(); }

// Глобальный перехватчик зависших запросов
const originalFetch = window.fetch;
window.fetch = function(...args) {
    return Promise.race([
        originalFetch.apply(this, args),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Таймаут сети")), 10000))
    ]);
};

// --- Справочники ---
window.openReferences = async function() {
    if (window.saveCurrentScreen) window.saveCurrentScreen('refs');
    if (window.setNavActive) window.setNavActive('refs');
    try {
        const mod = await import('./screens/references.js');
        if (mod && mod.renderReferences) mod.renderReferences();
    } catch(e) {
        alert('Ошибка загрузки справочников: ' + e.message);
    }
};

// --- Работы (Справочник) ---
window.openRefWorks = async function() {
    if (window.saveCurrentScreen) window.saveCurrentScreen('ref_works');
    if (window.setNavActive) window.setNavActive('refs');
    try {
        const mod = await import('./screens/ref_works.js');
        if (mod && mod.renderRefWorks) mod.renderRefWorks();
    } catch(e) {
        alert('Ошибка загрузки работ: ' + e.message);
    }
};


// --- Сметные работы (Справочник) ---
window.openRefEstimateWorks = async function() {
    if (window.saveCurrentScreen) window.saveCurrentScreen('ref_estimate_works');
    if (window.setNavActive) window.setNavActive('refs');
    try {
        const mod = await import('./screens/ref_estimate_works.js');
        if (mod && mod.renderRefEstimateWorks) mod.renderRefEstimateWorks();
    } catch(e) {
        alert('Ошибка загрузки сметных работ: ' + e.message);
    }
};


// Запуск часов при старте главной
const originalRenderMainMenu = window.renderMainMenu;
window.renderMainMenu = function() {
    if (originalRenderMainMenu) originalRenderMainMenu();
    initMainWidgets();
};


window.openRefMaterialConsumption = async function() {
    if (window.saveCurrentScreen) window.saveCurrentScreen('ref_material_consumption');
    if (window.setNavActive) window.setNavActive('refs');
    try {
        const mod = await import('./screens/ref_material_consumption.js');
        if (mod && mod.renderRefMaterialConsumption) mod.renderRefMaterialConsumption();
    } catch(e) { alert('Ошибка Расход материала: ' + e.message); }
};

// --- Этапы работ (Справочник) ---
window.openRefSubworks = async function() {
    if (window.saveCurrentScreen) window.saveCurrentScreen('ref_subworks');
    if (window.setNavActive) window.setNavActive('refs');
    try {
        const mod = await import('./screens/ref_subworks.js');
        if (mod && mod.renderRefSubworks) mod.renderRefSubworks();
    } catch(e) {
        alert('Ошибка загрузки этапов: ' + e.message);
    }
};

// Красивое модальное окно подтверждения
window.showConfirm = function(title, onConfirm, opts = {}) {    const overlay = document.createElement('div');    overlay.style = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.8); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px;';        overlay.innerHTML = `        <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:16px; width:100%; max-width:340px; padding:24px; text-align:center;">            <h3 style="margin-top:0; color:var(--fg); font-size:18px; margin-bottom:10px;">${title}</h3>            <p style="color:var(--fg-dim); font-size:14px; margin-bottom:20px;">${opts.message || "Это действие нельзя отменить."}</p>            <div style="display:flex; gap:10px;">                <button id="confirm-cancel" style="flex:1; padding:12px; background:var(--bg3); color:var(--fg); border:none; border-radius:10px; font-size:15px; cursor:pointer;">Отмена</button>                <button id="confirm-ok" style="flex:1; padding:12px; background:#ff453a; color:white; border:none; border-radius:10px; font-size:15px; font-weight:bold; cursor:pointer;">${opts.confirmText || "Удалить"}</button>            </div>        </div>    `;    document.body.appendChild(overlay);        overlay.querySelector('#confirm-cancel').onclick = () => overlay.remove();    overlay.querySelector('#confirm-ok').onclick = () => {        overlay.remove();        onConfirm();
    };
// Принудительная загрузка настроек для глобального доступа
// menu_settings.js импортирован статически в начале файла
};


// Тост (короткое сообщение внизу)
window.showToast = function(msg) {
    const t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed; bottom:90px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.85); color:#fff; padding:10px 16px; border-radius:10px; font-size:14px; z-index:99999; pointer-events:none; max-width:80vw; text-align:center;';
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity 0.3s'; setTimeout(() => t.remove(), 300); }, 2000);
};


// Сброс стилей #app-content (после чата — чтобы не ломать другие экраны)
window.resetAppContentStyles = function() {
    const c = document.getElementById('app-content');
    if (!c) return;
    c.style.padding = '';
    c.style.paddingBottom = '120px';
    c.style.overflow = 'auto';
    c.style.display = 'block';
    c.style.flexDirection = '';
    c.style.flexGrow = '';
    c.style.flexShrink = '';
    c.style.flexBasis = '';
    c.style.boxSizing = '';
    c.style.height = '';
    c.style.maxHeight = '';
};

// ===== Высота body = реальная видимая область (innerHeight/visualViewport) =====
function applyViewportHeight() {
    const h = (window.visualViewport && window.visualViewport.height) ? window.visualViewport.height : window.innerHeight;
    document.body.style.height = h + 'px';
    document.body.style.maxHeight = h + 'px';
    // fallback: dynamic viewport (клавиатура Android)
    if (window.CSS && CSS.supports && CSS.supports('height', '100dvh')) {
        document.body.style.height = '100dvh';
        document.body.style.maxHeight = '100dvh';
    }
}
window.addEventListener('resize', applyViewportHeight);
window.addEventListener('orientationchange', applyViewportHeight);
if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', applyViewportHeight);
}
applyViewportHeight();
