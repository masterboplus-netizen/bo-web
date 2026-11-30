console.log('[DEBUG] 1. Скрипт debug.js загружен');

window.addEventListener('error', (e) => {
    console.error('[DEBUG] ГЛОБАЛЬНАЯ ОШИБКА:', e.message, 'в', e.filename, ':', e.lineno);
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('[DEBUG] PROMISE ОШИБКА:', e.reason);
});

setTimeout(() => {
    const loader = document.getElementById('app-content');
    if (loader && loader.innerHTML.includes('Загрузка')) {
        loader.innerHTML = `
            <div style="color: red; padding: 20px; text-align: center;">
                <b>⚠️ Приложение зависло на загрузке</b><br><br>
                <button onclick="localStorage.clear(); location.reload();" style="padding: 10px; background: blue; color: white; border: none; border-radius: 5px;">Сбросить кэш и обновить</button>
            </div>
        `;
        console.error('[DEBUG] Приложение зависло на загрузке. Кнопка сброса показана.');
    }
}, 5000);
