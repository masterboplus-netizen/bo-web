// js/screens/login_tagline.js
// Анимация слогана на экране входа:
// фраза проявляется «пикселями» по всей строке → висит 3 с → «испаряется»
// (увеличение + разлёт + растворение пикселей). Без внешних библиотек.

const LOGIN_TAGLINE_PHRASES = [
    'Первое в мире приложение',
    'Созданное строителем',
    'Для профессионалов ремонта и строительства',
    'Создавай. Развивайся. Зарабатывай',
    'Просто скажи, что нужно сделать',
    'Все остальное сделает ассистент'
];

const STYLE_ID = 'login-tagline-style';

function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      #login-tagline { position: relative; min-height: 72px; }
      #login-tagline .tagline-line {
        display: inline-block; position: relative;
        font-size: 12px; line-height: 1.35; letter-spacing: 0.5px;
        text-align: center; width: 100%;
      }
      #login-tagline .tagline-char {
        display: inline-block; opacity: 0;
        transform: translate3d(0,0,0) scale(1);
        filter: blur(4px);
        will-change: transform, opacity, filter;
      }
      #login-tagline .tagline-char.appear {
        animation: taglineAppear 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
      }
      #login-tagline .tagline-char.evaporate {
        animation: taglineEvaporate 0.85s cubic-bezier(0.4, 0.0, 0.2, 1) forwards;
      }
      @keyframes taglineAppear {
        0%   { opacity: 0; filter: blur(6px); transform: translate3d(0, 0, 0) scale(0.85); }
        60%  { opacity: 1; filter: blur(0);   transform: translate3d(0, 0, 0) scale(1.02); }
        100% { opacity: 1; filter: blur(0);   transform: translate3d(0, 0, 0) scale(1); }
      }
      @keyframes taglineEvaporate {
        0%   { opacity: 1; filter: blur(0);   transform: translate3d(0, 0, 0) scale(1); }
        100% { opacity: 0; filter: blur(8px); transform: translate3d(0, -18px, 120px) scale(1.6); }
      }
      @media (prefers-reduced-motion: reduce) {
        #login-tagline .tagline-char { animation: none !important; opacity: 1 !important; filter: none !important; transform: none !important; }
      }
    `;
    document.head.appendChild(st);
}

let taglineTimer = null;
let taglineRunning = false;

export function startLoginTagline() {
    const el = document.getElementById('login-tagline');
    if (!el) return;
    ensureStyle();
    if (taglineRunning) return;
    taglineRunning = true;

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pi = 0;

    function clear() {
        if (taglineTimer) { clearTimeout(taglineTimer); taglineTimer = null; }
    }

    function renderPhrase(text) {
        el.innerHTML = '';
        const line = document.createElement('div');
        line.className = 'tagline-line';
        const chars = Array.from(text);
        const spans = [];
        chars.forEach((ch) => {
            const sp = document.createElement('span');
            sp.className = 'tagline-char';
            sp.textContent = ch === ' ' ? '\u00A0' : ch;
            line.appendChild(sp);
            spans.push(sp);
        });
        el.appendChild(line);
        return spans;
    }

    function showNext() {
        if (!taglineRunning) return;
        const text = LOGIN_TAGLINE_PHRASES[pi % LOGIN_TAGLINE_PHRASES.length];
        pi++;
        const spans = renderPhrase(text);

        if (reduced) {
            spans.forEach(sp => { sp.style.opacity = '1'; sp.style.filter = 'none'; sp.style.transform = 'none'; });
            taglineTimer = setTimeout(showNext, 3000);
            return;
        }

        // «Пиксельное» появление: случайные задержки по всей строке
        spans.forEach((sp, idx) => {
            const delay = Math.random() * 700;
            sp.style.animationDelay = delay + 'ms';
            sp.classList.add('appear');
        });

        // Пауза 3 с после появления → испарение
        taglineTimer = setTimeout(() => {
            spans.forEach((sp) => {
                const delay = Math.random() * 250;
                sp.style.animationDelay = delay + 'ms';
                sp.classList.remove('appear');
                sp.classList.add('evaporate');
            });
            // после испарения — следующая фраза
            taglineTimer = setTimeout(showNext, 1000);
        }, 3000 + 700);
    }

    clear();
    showNext();
}

export function stopLoginTagline() {
    taglineRunning = false;
    if (taglineTimer) { clearTimeout(taglineTimer); taglineTimer = null; }
}
