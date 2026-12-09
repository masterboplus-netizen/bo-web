console.log('✅ ТЕСТОВЫЙ MAIN.JS ЗАГРУЖЕН');
document.addEventListener('DOMContentLoaded', () => {
    const splash = document.getElementById('splash-screen');
    if (splash) splash.style.display = 'none';
    document.getElementById('app-content').innerHTML = '<h2 style="color:white;text-align:center;margin-top:100px;">ТЕСТ: MAIN.JS РАБОТАЕТ!</h2>';
});
