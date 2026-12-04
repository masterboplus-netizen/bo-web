import { signIn, signUp } from '../api/auth.js';
import { db } from '../api/supabase.js';

export function renderLogin(container) {
    container.innerHTML = `
        <div id="login-container" style="display: flex; flex-direction: column; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; background: var(--bg); box-sizing: border-box; position: relative;">

            <div style="text-align: center; margin-bottom: 15px; position: relative;">
                <!-- Добавили id для анимации полета -->
                <img id="login-logo" src="icon-192.png" alt="Master&Boss" style="width: 120px; height: 120px; border-radius: 28px; box-shadow: 0 4px 20px rgba(0,122,255,0.4); transition: all 0.8s cubic-bezier(0.4, 0, 0.2, 1); z-index: 1000; position: relative;">
            </div>
            <h2 style="color: var(--fg); margin-bottom: 30px; font-size: 28px; letter-spacing: 1px;">Master&Boss</h2>

            <div id="login-form" style="width: 100%; max-width: 400px; background: var(--bg2); padding: 25px; border-radius: 16px; border: 1px solid var(--bg3); box-shadow: 0 4px 20px rgba(0,0,0,0.3); transition: opacity 0.3s;">

                <input id="login-email" type="email" placeholder="Email" style="width: 100%; padding: 14px; margin-bottom: 12px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">
                <input id="login-password" type="password" placeholder="Пароль" style="width: 100%; padding: 14px; margin-bottom: 12px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">

                <div id="login-name-wrapper" style="display: none;">
                    <input id="login-name" type="text" placeholder="Ваше имя" style="width: 100%; padding: 14px; margin-bottom: 12px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">
                </div>

                <div id="login-error" style="color: #ff453a; font-size: 14px; margin-bottom: 15px; text-align: center; display: none; line-height: 1.4;"></div>

                <button id="login-submit" style="width: 100%; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: 600; cursor: pointer; margin-bottom: 15px; transition: opacity 0.2s;">Войти</button>

                <p style="text-align: center; color: var(--fg-dim); font-size: 14px; margin: 0;">
                    <span id="login-toggle-text">Нет аккаунта?</span> 
                    <a href="#" id="login-toggle-link" style="color: var(--accent); text-decoration: none; font-weight: 500;">Зарегистрироваться</a>
                </p>
            </div>

            <div style="position: absolute; bottom: 20px; left: 0; width: 100%; text-align: center; font-size: 12px; color: var(--fg-dim); opacity: 0.6;">
                © 2026 Master&Boss. Created by Andrey Sorokin
            </div>
        </div>
    `;

    let isLoginMode = true;
    const nameWrapper = document.getElementById('login-name-wrapper');
    const toggleText = document.getElementById('login-toggle-text');
    const toggleLink = document.getElementById('login-toggle-link');
    const submitBtn = document.getElementById('login-submit');
    const errorDiv = document.getElementById('login-error');

    toggleLink.addEventListener('click', (e) => {
        e.preventDefault();
        isLoginMode = !isLoginMode;

        nameWrapper.style.display = isLoginMode ? 'none' : 'block';
        toggleText.textContent = isLoginMode ? 'Нет аккаунта?' : 'Уже есть аккаунт?';
        toggleLink.textContent = isLoginMode ? 'Зарегистрироваться' : 'Войти';
        submitBtn.textContent = isLoginMode ? 'Войти' : 'Зарегистрироваться';
        errorDiv.style.display = 'none';
    });

    submitBtn.addEventListener('click', async () => {
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const name = document.getElementById('login-name')?.value.trim();

        if (!email || !password) {
            errorDiv.textContent = 'Заполните email и пароль';
            errorDiv.style.display = 'block';
            return;
        }

        submitBtn.disabled = true;
        submitBtn.style.opacity = '0.7';
        errorDiv.style.display = 'none';

        try {
            if (isLoginMode) {
                await signIn(email, password);
            } else {
                await signUp(email, password, name || email.split('@')[0]);
                errorDiv.style.color = '#32d74b';
                errorDiv.innerHTML = '✅ Успешно! Проверьте почту и нажмите «Подтвердить».';
                errorDiv.style.display = 'block';
                setTimeout(() => toggleLink.click(), 2500);
                submitBtn.disabled = false;
                submitBtn.style.opacity = '1';
                return;
            }
            
            // --- ВМЕСТО RELOAD ЗАПУСКАЕМ АНИМАЦИЮ ---
            const logo = document.getElementById('login-logo');
            const form = document.getElementById('login-form');
            const title = document.querySelector('h2');
            
            // Скрываем форму и заголовок
            if (form) { form.style.opacity = '0'; }
            if (title) { title.style.opacity = '0'; }
            
            // Логотип уменьшается, летит в правый верхний угол, получает тень как в шапке
            if (logo) {
                logo.style.transform = 'translate(calc(50vw - 80px), calc(-50vh + 50px)) scale(0.3)';
                logo.style.boxShadow = 'none';
                logo.style.borderRadius = '8px';
            }

            // Ждем завершения анимации (0.8 сек) и перерисовываем приложение
            setTimeout(() => {
                if (window.startAppAfterLogin) {
                    window.startAppAfterLogin();
                } else {
                    window.location.reload(); // Fallback, если startAppAfterLogin не найден
                }
            }, 800);

        } catch (err) {
            errorDiv.style.color = '#ff453a';

            if (err.message === 'Email not confirmed') {
                errorDiv.innerHTML = `📧 Подтвердите почту. Проверьте письмо. <br><a href="#" id="resend-email" style="color: var(--accent); text-decoration: underline; margin-top: 5px; display: inline-block;">Отправить письмо ещё раз</a>`;
                errorDiv.style.display = 'block';

                document.getElementById('resend-email')?.addEventListener('click', async (e) => {
                    e.preventDefault();
                    const { error } = await db.auth.resend({ type: 'signup', email });
                    if (error) {
                        errorDiv.innerHTML = '❌ Не удалось отправить: ' + error.message;
                    } else {
                        errorDiv.innerHTML = '✅ Письмо отправлено! Проверьте почту.';
                    }
                });
            } else if (err.message.includes('Invalid login credentials')) {
                errorDiv.textContent = 'Неверный email или пароль';
            } else if (err.message.includes('User already registered')) {
                errorDiv.textContent = 'Этот email уже зарегистрирован. Попробуйте войти.';
            } else if (err.message.includes('Password should be at least')) {
                errorDiv.textContent = 'Пароль должен быть не менее 6 символов';
            } else {
                errorDiv.textContent = err.message || 'Ошибка авторизации';
            }
            errorDiv.style.display = 'block';
            
            // Возвращаем кнопку в исходное состояние при ошибке
            submitBtn.disabled = false;
            submitBtn.style.opacity = '1';
        }
    });
}
