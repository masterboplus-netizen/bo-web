// js/social/index.js
import { renderUI } from './ui.js';

export function renderSocialScreen() {
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    const container = document.getElementById('app-content');
    if (container) {
        renderUI(container);
    } else {
        console.error('[Social] Контейнер #content не найден');
    }
}

if (typeof window !== 'undefined') window.renderSocialScreen = renderSocialScreen;


// Открыть профиль пользователя (отдельный экран, шапка/навигация остаются)
window.openUserProfile = async function(userId) {
    if (window.resetCurrentChat) window.resetCurrentChat();
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    const container = document.getElementById('app-content');
    if (!container) return;
    container.innerHTML = '';
    try {
        const mod = await import('./user_profile.js');
        if (mod && mod.renderUserProfile) {
            mod.renderUserProfile(container, userId, { onBack: () => window.renderSocialScreen() });
        }
    } catch (e) {
        container.innerHTML = `<div style="padding:20px; color:#ff453a;">Ошибка профиля: ${e.message}</div>`;
    }
};
