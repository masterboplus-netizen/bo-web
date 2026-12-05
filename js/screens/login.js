import { signIn, signUp } from '../api/auth.js';
import { db } from '../api/supabase.js';

export function renderLogin(container) {
    container.innerHTML = `
        <div style="display: flex; flex-direction: column; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; background: var(--bg); box-sizing: border-box; position: relative;">
            
            <div style="text-align: center; margin-bottom: 15px;">
                <img src="icon-192.png" alt="Master&Boss" style="width: 120px; height: 120px; border-radius: 28px; box-shadow: 0 4px 20px rgba(0,122,255,0.4);">
            </div>
            <div style="text-align: center; margin-bottom: 30px;">
                <h2 style="color: var(--fg); margin: 0; font-size: 28px; letter-spacing: 1px;">Master&Boss</h2>
                <div style="color: var(--fg-dim); font-size: 13px; margin-top: 5px; letter-spacing: 0.5px;">Экосистема строительства</div>
            </div>
            
            <div style="width: 100%; max-width: 400px; background: var(--bg2); padding: 25px; border-radius: 16px; border: 1px solid var(--bg3); box-shadow: 0 4px 20px rgba(0,0,0,0.3);">
                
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
                // Проверяем, не зарегистрирован ли уже такой email
                const { data: existingUser, error: checkError } = await db.auth.signInWithPassword({ email, password: 'dummy_password_for_check' }).catch(() => ({ data: null, error: null }));
                
                // Если ошибка "Invalid login credentials", значит пользователь существует, но пароль неверный (или он не подтвержден)
                // Если ошибка "Email not confirmed", значит пользователь существует, но не подтвержден
                // Если ошибки нет (data.user есть), значит пароль случайно совпал (крайне маловероятно), но пользователь точно есть.
                
                if (checkError && !checkError.message.includes('Invalid login credentials') && !checkError.message.includes('Email not confirmed')) {
                    // Какая-то другая ошибка (например, нет сети), пропускаем проверку
                } else if (checkError || existingUser) {
                    // Пользователь, скорее всего, уже существует
                    
                    // Умный редирект: переключаем на вход и сохраняем email
                    isLoginMode = true;
                    
                    nameWrapper.style.display = 'none';
                    toggleText.textContent = 'Нет аккаунта?';
                    toggleLink.textContent = 'Зарегистрироваться';
                    submitBtn.textContent = 'Войти';
                    
                    // Показываем сообщение
                    errorDiv.style.color = '#ff453a';
                    errorDiv.innerHTML = 'Вы уже зарегистрированы. Введите пароль для входа.';
                    errorDiv.style.display = 'block';
                    
                    // Возвращаем кнопку в рабочее состояние
                    submitBtn.disabled = false;
                    submitBtn.style.opacity = '1';
                    return; // Выходим из функции, не выбрасывая ошибку

                }
                
                await signUp(email, password, name || email.split('@')[0]);
                errorDiv.style.color = '#32d74b';
                errorDiv.innerHTML = '✅ Успешно! Проверьте почту и нажмите «Подтвердить».';
                errorDiv.style.display = 'block';
                setTimeout(() => toggleLink.click(), 2500);
                submitBtn.disabled = false;
                submitBtn.style.opacity = '1';
                return;
            }
            // --- АНИМАЦИЯ ПРИБЛИЖЕНИЯ ПЕРЕД ПЕРЕЗАГРУЗКОЙ ---
            const splash = document.createElement('div');
            splash.id = 'login-transition-splash';
            splash.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: #0d1117; z-index: 999999; display: flex; justify-content: center; align-items: center; opacity: 0; transition: opacity 0.3s;';
            
            const logo = document.createElement('img');
            logo.src = 'icon-192.png';
            logo.style.cssText = 'width: 120px; height: 120px; border-radius: 28px; box-shadow: 0 4px 20px rgba(0,122,255,0.4); transform: scale(1); transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1);';
            
            splash.appendChild(logo);
            document.body.appendChild(splash);
            
            // Запускаем анимацию
            requestAnimationFrame(() => {
                splash.style.opacity = '1';
                logo.style.transform = 'scale(3)'; // Приближение (увеличение)
                logo.style.opacity = '0'; // Растворение при сильном увеличении
            });

            // Ждем завершения анимации и перезагружаем
            setTimeout(() => {
                window.location.reload();
            }, 600);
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
        } finally {
            if (isLoginMode) {
                submitBtn.disabled = false;
                submitBtn.style.opacity = '1';
            }
        }
    });
}
