console.log('Загрузка main.js началась');

// Просто меняем текст на экране, без всяких импортов
setTimeout(() => {
    const content = document.getElementById('app-content');
    if (content) {
        content.innerHTML = '<h1 style="color: green; text-align: center; margin-top: 50px;">ТЕСТ ПРОЙДЕН!</h1><p style="text-align: center;">main.js работает.</p>';
    }
}, 1000);
