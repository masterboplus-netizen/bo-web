import { openAccountAssistant } from './assistant.js';
import { openAccountProfile } from './profile.js';
console.log('ACCOUNT.JS ЗАГРУЖЕН. openAccountProfile:', typeof openAccountProfile);

if (typeof openAccountProfile !== 'function') {
    alert('ОШИБКА: openAccountProfile не загрузился из profile.js!');
}
export const ACCOUNT_SECTIONS = [
    { id: 'profile',       icon: '', title: 'Профиль',              desc: 'Имя, фото, должность, контакты' },
    { id: 'menu',          icon: '', title: 'Настройки меню',       desc: 'Настройка кнопок навигации' },
    { id: 'assistant',      icon: '', title: 'Настройки ассистента', desc: 'Пол, тон, стиль, язык Бо' },
    { id: 'security',      icon: '', title: 'Безопасность',         desc: 'Пароль, 2FA, сессии' },
    { id: 'notifications', icon: '', title: 'Уведомления',          desc: 'Объекты, задачи, дневник, документы' },
    { id: 'messenger',     icon: '', title: 'Мессенджер',           desc: 'Статус, уведомления, видимость в поиске' },
    { id: 'help',          icon: '', title: 'Помощь и поддержка',   desc: 'FAQ, связь, версия' },
    { id: 'subscription',  icon: '', title: 'Подписка и данные',    desc: 'Тариф, оплата, экспорт, бэкап' },
    { id: 'logout',        icon: '', title: 'Выйти',               desc: 'Выйти из аккаунта' },
    { id: 'danger',        icon: '', title: 'Удаление аккаунта',    desc: 'Опасная зона' },
];

export function openAccount() {
    // Если открыт чат — выходим (отписка канала, удаление overlay, сброс стилей)
    // Отписываем realtime-канал чата (если открыт), но НЕ вызываем closeChat (он перерисовывает список чатов)
    if (window.__chatChannel && typeof window.__chatChannel.unsubscribe === 'function') {
        try { window.__chatChannel.unsubscribe(); } catch (e) {}
        window.__chatChannel = null;
    }
    ['chat-menu-overlay','chat-item-menu','chat-list-menu'].forEach(id => document.getElementById(id)?.remove());
    document.body.style.pointerEvents = '';
    const _ac = document.getElementById('app-content');
    if (_ac) {
        _ac.style.pointerEvents = '';
        _ac.style.padding = '';
        _ac.style.overflow = 'auto';
        _ac.style.display = 'block';
        _ac.style.flexDirection = '';
        _ac.style.flexGrow = '';
        _ac.style.flexShrink = '';
        _ac.style.flexBasis = '';
        _ac.style.boxSizing = '';
    }
    // 1. Сворачиваем капсулу через клик по язычку
    const toggleBtn = document.getElementById('toggle-capsule');
    if (toggleBtn) {
        const isExpanded = toggleBtn.querySelector('svg').style.transform !== 'rotate(180deg)';
        if (isExpanded) {
            toggleBtn.click();
            window._capsuleWasExpanded = true;
        } else {
            window._capsuleWasExpanded = false;
        }
    }

    // 2. Сворачиваем чат Бо, если он открыт (но не скрываем его через display)
    if (window.hideAssistant) {
        window.hideAssistant();
    }

    // 3. Рисуем карточки
    let cards = '';
    ACCOUNT_SECTIONS.forEach(s => {
        cards += `
            <div onclick="window.openAccountSection('${s.id}')" style="display:flex; align-items:center; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:14px; margin-bottom:10px; cursor:pointer;">
                <div style="flex:1;">
                    <div style="color:var(--fg); font-size:15px; font-weight:600;">${s.title}</div>
                    <div style="color:var(--fg-dim); font-size:12px;">${s.desc}</div>
                </div>
                <div style="color:var(--fg-dim);">›</div>
            </div>
        `;
    });

    // 4. Отрисовываем экран
    document.getElementById('app-content').innerHTML = `
        <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
            <button onclick="window.restoreCapsules(); window.renderMainMenu();" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад на главную
            </button>
            <h2 style="color:var(--fg); margin-bottom:20px;">Личный кабинет</h2>
            ${cards}
        </div>
    `;
}

export function openAccountSection(id) {
    const map = {
        assistant: () => { if (window.openAccountAssistant) window.openAccountAssistant(); },
        menu:          'window.openMenuSettings',
        profile:       openAccountProfile,
        profile:       openAccountProfile,
        security:      'window.openAccountSecurity',
        notifications: 'window.openAccountNotifications',
        messenger: async () => { const { openMessengerSettings } = await import('./messenger.js'); openMessengerSettings(); },
        subscription:  'window.openAccountSubscription',
        help:          'window.openAccountHelp',
        logout:             async () => { const { db } = await import('../../api/supabase.js'); await db.auth.signOut(); location.reload(); },
        danger:        'window.openAccountDanger',
    };
    const fn = map[id];
    if (typeof fn === 'function') {
        fn();
    } else if (fn && typeof window[fn.replace('window.','')] === 'function') {
        window[fn.replace('window.','')]();
    } else {
        console.warn('Раздел не найден:', id);
    }
}

export function restoreCapsules() {
    // Разворачиваем капсулу обратно, если она была развернута
    const toggleBtn = document.getElementById('toggle-capsule');
    if (toggleBtn && window._capsuleWasExpanded) {
        toggleBtn.click();
    }
    window._capsuleWasExpanded = false;
}


window.openAccountSection = openAccountSection;
window.restoreCapsules = restoreCapsules;

// Привязка для вызова из HTML
