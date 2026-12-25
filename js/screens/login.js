import { signIn, signUp } from '../api/auth.js';
import { db } from '../api/supabase.js';

export function renderLogin(container) {
    container.innerHTML = `
        <div id="login-container" style="display: flex; flex-direction: column; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; background: var(--bg); box-sizing: border-box; position: relative;">

            <div style="text-align: center; margin-bottom: 15px;">
                <img src="icon-192.png" alt="Master&Boss" style="width: 120px; height: 120px; border-radius: 28px; box-shadow: 0 4px 20px rgba(0,122,255,0.4);">
            </div>
            <div style="text-align: center; margin-bottom: 30px;">
                <h2 style="color: var(--fg); margin: 0; font-size: 28px; letter-spacing: 1px;">Master&Boss</h2>
                <div id="login-tagline" style="color: var(--fg-dim); font-size: 13px; margin-top: 5px; letter-spacing: 0.5px; min-height: 60px; text-align: center; line-height: 1.4;"></div>
            </div>

            <div style="width: 100%; max-width: 400px; background: var(--bg2); padding: 25px; border-radius: 16px; border: 1px solid var(--bg3); box-shadow: 0 4px 20px rgba(0,0,0,0.3);">

                <div id="login-mode-title" style="text-align:center; font-size:18px; font-weight:700; color:var(--fg); margin-bottom:16px;">Вход</div>
                    <input id="login-email" type="email" placeholder="Email" style="width: 100%; padding: 14px; margin-bottom: 12px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">
                <div style="position: relative; margin-bottom: 12px;">
                <input id="login-password" type="password" placeholder="Пароль" style="width: 100%; padding: 14px 44px 14px 14px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">
                <button type="button" id="login-toggle-password" aria-label="Показать пароль" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--fg-dim); cursor: pointer; padding: 6px; display: flex; align-items: center; justify-content: center;">
                    <svg id="pwd-eye-open" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none;">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>
                    </svg>
                    <svg id="pwd-eye-closed" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path>
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>
                        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                </button>
            </div>

                    <div id="login-password-confirm-wrapper" style="display: none; margin-bottom: 12px;">
                        <input id="login-password-confirm" type="password" placeholder="Повторите пароль" style="width: 100%; padding: 14px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">
                    </div>
                <div id="login-name-wrapper" style="display: none;">
                    <input id="login-name" type="text" placeholder="Ваше имя" style="width: 100%; padding: 14px; margin-bottom: 12px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">
                </div>

                <div id="login-error" style="color: #ff453a; font-size: 14px; margin-bottom: 15px; text-align: center; display: none; line-height: 1.4;"></div>

                <button id="login-submit" style="width: 100%; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: 600; cursor: pointer; margin-bottom: 15px; transition: opacity 0.2s;">Войти</button>

                    <div style="display: flex; justify-content: center; align-items: center; gap: 8px; font-size: 14px; margin: 0;">
                        <a href="#" id="login-forgot-link" style="color: var(--fg-dim); text-decoration: none; font-size: 13px;">Забыли пароль?</a>
                        <span style="color: var(--fg-dim); opacity: 0.5;">·</span>
                        <a href="#" id="login-toggle-link" style="color: var(--accent); text-decoration: none; font-weight: 500;">Зарегистрироваться</a>
                    </div>
            </div>

            <div style="position: absolute; bottom: 20px; left: 0; width: 100%; text-align: center; font-size: 12px; color: var(--fg-dim); opacity: 0.6;">
                © 2026 Master&Boss. Created by Andrey Sorokin
            </div>
        </div>
    `;
  startLoginTagline();

    let isLoginMode = true;
    const nameWrapper = document.getElementById('login-name-wrapper');
    const toggleText = document.getElementById('login-toggle-text');
    const toggleLink = document.getElementById('login-toggle-link');
    const pwdInput = document.getElementById('login-password');
    const togglePwdBtn = document.getElementById('login-toggle-password');
    if (pwdInput && togglePwdBtn) {
        const eyeOpen = document.getElementById('pwd-eye-open');
        const eyeClosed = document.getElementById('pwd-eye-closed');
        togglePwdBtn.onclick = () => {
            const isPwd = pwdInput.type === 'password';
            pwdInput.type = isPwd ? 'text' : 'password';
            if (eyeOpen && eyeClosed) {
                eyeOpen.style.display = isPwd ? 'block' : 'none';
                eyeClosed.style.display = isPwd ? 'none' : 'block';
            }
            togglePwdBtn.setAttribute('aria-label', isPwd ? 'Скрыть пароль' : 'Показать пароль');
        };
    }
    const submitBtn = document.getElementById('login-submit');
    const errorDiv = document.getElementById('login-error');

    const forgotLink = document.getElementById('login-forgot-link');
    if (forgotLink) {
        forgotLink.addEventListener('click', (e) => {
            e.preventDefault();
            // Префилл email из формы входа
            const prefEmail = document.getElementById('login-email')?.value?.trim() || '';

            // Модалка
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed; left:0; right:0; top:0; height:100dvh; background:rgba(0,0,0,0.7); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px; padding-bottom:calc(20px + env(safe-area-inset-bottom, 0px)); box-sizing:border-box; overflow-y:auto;';
            overlay.innerHTML = `
                <div style="width:100%; max-width:400px; max-height:calc(100dvh - 40px); overflow-y:auto; background:var(--bg2); border-radius:16px; padding:20px; box-sizing:border-box; border:1px solid var(--bg3);">
                    <div style="font-size:17px; font-weight:700; color:var(--fg); margin-bottom:12px;">Восстановление пароля</div>
                    <div style="font-size:13px; color:var(--fg-dim); margin-bottom:14px; line-height:1.4;">Введите email, на который зарегистрирован аккаунт. Мы отправим ссылку для сброса пароля.</div>
                    <input id="forgot-email" type="email" placeholder="Email" value="${prefEmail.replace(/"/g, '&quot;')}" style="width:100%; padding:12px 14px; margin-bottom:12px; border-radius:10px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); box-sizing:border-box; font-size:15px; outline:none;">
                    <div id="forgot-error" style="color:#ff453a; font-size:13px; margin-bottom:12px; display:none; line-height:1.4;"></div>
                    <div style="display:flex; gap:10px;">
                        <button id="forgot-cancel" type="button" style="flex:1; padding:12px; border-radius:10px; background:var(--bg3); color:var(--fg); border:none; font-size:15px; cursor:pointer;">Отмена</button>
                        <button id="forgot-submit" type="button" style="flex:1; padding:12px; border-radius:10px; background:var(--accent); color:#fff; border:none; font-size:15px; font-weight:600; cursor:pointer;">Отправить</button>
                    </div>
                    <div id="login-password-confirm-wrapper" style="display: none; margin-bottom: 12px;">
                        <input id="login-password-confirm" type="password" placeholder="Повторите пароль" style="width: 100%; padding: 14px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);
            if (window.visualViewport) {
                const vv = window.visualViewport;
                const sync = () => {
                    overlay.style.height = vv.height + 'px';
                    overlay.style.top = vv.offsetTop + 'px';
                };
                vv.addEventListener('resize', sync);
                vv.addEventListener('scroll', sync);
                overlay._vvCleanup = () => {
                    vv.removeEventListener('resize', sync);
                    vv.removeEventListener('scroll', sync);
                };
                sync();
            }

            const close = () => { if (overlay._vvCleanup) overlay._vvCleanup(); overlay.remove(); };
            overlay.addEventListener('click', (ev) => { if (ev.target === overlay) close(); });
            overlay.querySelector('#forgot-cancel').onclick = close;

            const input = overlay.querySelector('#forgot-email');
            const errDiv = overlay.querySelector('#forgot-error');
            const submitBtn = overlay.querySelector('#forgot-submit');

            submitBtn.onclick = async () => {
                const email = input.value.trim();
                if (!email) {
                    errDiv.style.display = 'block';
                    errDiv.textContent = 'Введите email';
                    return;
                }
                submitBtn.disabled = true;
                submitBtn.textContent = 'Отправка...';
                errDiv.style.display = 'none';
                try {
                    const { error } = await db.auth.resetPasswordForEmail(email, {
                        redirectTo: window.location.origin + window.location.pathname
                    });
                    if (error) throw error;
                    close();
                    if (errorDiv) {
                        errorDiv.style.display = 'block';
                        errorDiv.style.color = '#2ecc71';
                        errorDiv.textContent = 'Письмо отправлено на ' + email + '. Проверьте почту.';
                        if (!isLoginMode) toggleLink.click();
                    }
                } catch (err) {
                    errDiv.style.display = 'block';
                    errDiv.textContent = 'Ошибка: ' + (err.message || err);
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Отправить';
                }
            };

            input.focus();
            input.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter') submitBtn.click();
            });
        });
    }

    toggleLink.addEventListener('click', (e) => {
        e.preventDefault();
        isLoginMode = !isLoginMode;

        nameWrapper.style.display = isLoginMode ? 'none' : 'block';
        const confirmWrapper = document.getElementById('login-password-confirm-wrapper');
        if (confirmWrapper) confirmWrapper.style.display = isLoginMode ? 'none' : 'block';
        toggleText.textContent = '';
        toggleLink.textContent = isLoginMode ? 'Зарегистрироваться' : 'Войти';
        submitBtn.textContent = isLoginMode ? 'Войти' : 'Зарегистрироваться';
        const modeTitle = document.getElementById('login-mode-title');
        if (modeTitle) modeTitle.textContent = isLoginMode ? 'Вход' : 'Регистрация';
        errorDiv.style.display = 'none';
    });

    submitBtn.addEventListener('click', async () => {
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
            const passwordConfirm = document.getElementById('login-password-confirm')?.value || '';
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
                if (password !== passwordConfirm) {
                    errorDiv.textContent = 'Пароли не совпадают';
                    errorDiv.style.color = '#ff453a';
                    errorDiv.style.display = 'block';
                    submitBtn.disabled = false;
                    submitBtn.style.opacity = '1';
                    return;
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
            window.location.reload();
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
            submitBtn.disabled = false;
            submitBtn.style.opacity = '1';
        }
    });
}

// ===== ЭКРАН "НОВЫЙ ПАРОЛЬ" (после перехода по ссылке из письма) =====
export function renderNewPasswordScreen(container) {
    container.innerHTML = `
        <div id="login-container" style="display: flex; flex-direction: column; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; background: var(--bg); box-sizing: border-box; position: relative;">

            <div style="text-align: center; margin-bottom: 15px;">
                <img src="icon-192.png" alt="Master&Boss" style="width: 120px; height: 120px; border-radius: 28px; box-shadow: 0 4px 20px rgba(0,122,255,0.4);">
            </div>
            <div style="text-align: center; margin-bottom: 30px;">
                <h2 style="color: var(--fg); margin: 0; font-size: 28px; letter-spacing: 1px;">Master&Boss</h2>
                <div id="login-tagline-2" style="color: var(--fg-dim); font-size: 13px; margin-top: 5px; letter-spacing: 0.5px; min-height: 60px; text-align: center; line-height: 1.4;"></div>
            </div>

            <div style="width: 100%; max-width: 400px; background: var(--bg2); padding: 25px; border-radius: 16px; border: 1px solid var(--bg3); box-shadow: 0 4px 20px rgba(0,0,0,0.3);">

                <div style="text-align:center; font-size:18px; font-weight:700; color:var(--fg); margin-bottom:16px;">Новый пароль</div>

                <input id="new-password" type="password" placeholder="Новый пароль" style="width: 100%; padding: 14px; margin-bottom: 12px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">

                <input id="new-password-confirm" type="password" placeholder="Повторите пароль" style="width: 100%; padding: 14px; margin-bottom: 12px; border-radius: 10px; border: 1px solid var(--bg3); background: var(--bg3); color: var(--fg); box-sizing: border-box; font-size: 16px; outline: none;">

                <div id="new-password-error" style="color: #ff453a; font-size: 14px; margin-bottom: 15px; text-align: center; display: none; line-height: 1.4;"></div>

                <button id="new-password-submit" style="width: 100%; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: 600; cursor: pointer; margin-bottom: 15px;">Сохранить</button>

                <div style="display: flex; justify-content: center; align-items: center; gap: 8px; font-size: 14px; margin: 0;">
                    <a href="#" id="new-password-cancel" style="color: var(--fg-dim); text-decoration: none; font-size: 13px;">Отмена</a>
                </div>
            </div>

            <div style="position: absolute; bottom: 20px; left: 0; width: 100%; text-align: center; font-size: 12px; color: var(--fg-dim); opacity: 0.6;">
                © 2026 Master&Boss. Created by Andrey Sorokin
            </div>
        </div>
    `;

    const pwd = document.getElementById('new-password');
    const confirm = document.getElementById('new-password-confirm');
    const errDiv = document.getElementById('new-password-error');
    const submitBtn = document.getElementById('new-password-submit');
    const cancelLink = document.getElementById('new-password-cancel');

    // При закрытии/уходе со страницы без смены пароля — удаляем сессию recovery из localStorage,
    // чтобы при следующем открытии не пускать в приложение под этой сессией
    let passwordChanged = false;
    const clearRecoverySession = () => {
        if (passwordChanged) return;
        try {
            Object.keys(localStorage).filter(k => k.startsWith('sb-') && k.endsWith('-auth-token')).forEach(k => localStorage.removeItem(k));
        } catch (e) {}
    };
    window.addEventListener('pagehide', clearRecoverySession);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') clearRecoverySession(); });
    window.addEventListener('beforeunload', clearRecoverySession);


    if (cancelLink) {
        cancelLink.onclick = async (e) => {
            e.preventDefault();
            history.replaceState(null, '', window.location.pathname);
            localStorage.removeItem('recovery_pending'); sessionStorage.removeItem('recovery_from_link');
            try { await db.auth.signOut(); } catch (err) {}
            renderLogin(container);
        };
    }

    submitBtn.onclick = async () => {
        const password = pwd.value;
        const confirmPassword = confirm.value;
        if (!password || password.length < 6) {
            errDiv.style.display = 'block';
            errDiv.textContent = 'Пароль должен быть не менее 6 символов';
            return;
        }
        if (password !== confirmPassword) {
            errDiv.style.display = 'block';
            errDiv.textContent = 'Пароли не совпадают';
            return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = 'Сохранение...';
        errDiv.style.display = 'none';
        try {
            passwordChanged = true;
            const { error } = await db.auth.updateUser({ password });
            if (error) throw error;
            history.replaceState(null, '', window.location.pathname);
            localStorage.removeItem('recovery_pending'); sessionStorage.removeItem('recovery_from_link');
            try { await db.auth.signOut(); } catch (e) {}
            renderLogin(container);
            const errorDiv = document.getElementById('login-error');
            if (errorDiv) {
                errorDiv.style.display = 'block';
                errorDiv.style.color = '#2ecc71';
                errorDiv.textContent = 'Пароль изменён. Войдите с новым паролем.';
            }
        } catch (err) {
            errDiv.style.display = 'block';
            errDiv.textContent = 'Ошибка: ' + (err.message || err);
            submitBtn.disabled = false;
            submitBtn.textContent = 'Сохранить';
        }
    };
}

// --- Слоган-бегущая строка (вариант Б: печатает и накапливает) ---
const LOGIN_TAGLINE_PHRASES = [
  'Первое в мире приложение',
  'для профессионалов строительства и ремонта',
  'с ИИ-ассистентом «Бо»',
  'цифровой двойник объекта',
  'освобождает от рутины контроля задач и отчётов',
  'человек делает руками — Бо автоматизирует остальное'
];

function startLoginTagline() {
  const el = document.getElementById('login-tagline');
  if (!el) return;
  el.innerHTML = '';
  let pi = 0, ci = 0;
  const SPEED = 40, PAUSE = 1200;

  function tick() {
    if (pi >= LOGIN_TAGLINE_PHRASES.length) return;
    const phrase = LOGIN_TAGLINE_PHRASES[pi];
    ci++;
    const done = LOGIN_TAGLINE_PHRASES.slice(0, pi);
    el.innerHTML = done.map(p => `<div>${p}</div>`).join('') +
      `<div>${phrase.slice(0, ci)}<span style="opacity:.5">|</span></div>`;
    if (ci >= phrase.length) {
      pi++; ci = 0;
      setTimeout(tick, PAUSE);
      return;
    }
    setTimeout(tick, SPEED);
  }
  tick();
}

