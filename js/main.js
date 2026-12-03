console.log('✅ ТЕСТОВЫЙ MAIN.JS ЗАГРУЖЕН');
window.hideSplash = () => {
    const splash = document.getElementById('splash-screen');
    if (splash) {
        splash.style.opacity = '0';
        setTimeout(() => splash.style.display = 'none', 600);
    }
};
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => window.hideSplash(), 300);
    document.getElementById('app-content').innerHTML = '<h2 style="color:white;text-align:center;margin-top:100px;">ТЕСТ: БАЗОВЫЙ MAIN.JS РАБОТАЕТ!</h2>';
});
