// ===== ЭКРАН: КУРСЫ ВАЛЮТ =====
import { getRatesData, getRatesHistory } from '../api/rates.js';

function sparkline(values, color) {
  if (!values.length) return '';
  const w = 280, h = 60, pad = 6;
  const min = Math.min(...values), max = Math.max(...values);
  const range = (max - min) || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1 || 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / range) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg width="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="display:block;"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function renderRatesScreen() {
  const content = document.getElementById('app-content');
  if (!content) return;

  content.innerHTML = `
    <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
      <button onclick="window.renderMainMenu()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        Назад на главную
      </button>
      <h2 style="color:var(--fg); margin-bottom:15px;">Курсы валют</h2>
      <div id="rates-screen-body" style="color:var(--fg-dim);">Загрузка...</div>
    </div>
  `;

  const body = document.getElementById('rates-screen-body');

  Promise.all([getRatesData(), getRatesHistory(7)]).then(([current, history]) => {
    const usd = current.find(r => r.code === 'USD');
    const eur = current.find(r => r.code === 'EUR');

    const usdHist = history.map(h => h.USD);
    const eurHist = history.map(h => h.EUR);

    const arrow = (dir) => dir === 'up' ? '<span style="color:#43C98B;">↗</span>' :
                        dir === 'down' ? '<span style="color:#ff6b6b;">↘</span>' :
                        '<span style="color:var(--fg-dim);">→</span>';

    const rows = [...history].reverse().map(h => `
      <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--bg3); font-size:14px;">
        <div style="color:var(--fg-dim);">${h.date}</div>
        <div style="color:var(--fg);">USD ${h.USD.toFixed(2)}</div>
        <div style="color:var(--fg);">EUR ${h.EUR.toFixed(2)}</div>
      </div>
    `).join('');

    body.innerHTML = `
      <div style="display:flex; gap:12px; margin-bottom:16px;">
        <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:14px;">
          <div style="font-size:13px; color:var(--fg-dim); margin-bottom:4px;">🇺🇸 USD</div>
          <div style="font-size:22px; color:var(--fg); font-weight:700;">${usd ? usd.value : '—'} ${usd ? arrow(usd.dir) : ''}</div>
          <div style="margin-top:8px;">${sparkline(usdHist, '#43C98B')}</div>
        </div>
        <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:14px;">
          <div style="font-size:13px; color:var(--fg-dim); margin-bottom:4px;">🇪🇺 EUR</div>
          <div style="font-size:22px; color:var(--fg); font-weight:700;">${eur ? eur.value : '—'} ${eur ? arrow(eur.dir) : ''}</div>
          <div style="margin-top:8px;">${sparkline(eurHist, '#43C98B')}</div>
        </div>
      </div>

      <h3 style="color:var(--fg); font-size:15px; margin:0 0 8px;">История за 7 дней</h3>
      <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:4px 14px;">
        ${rows || '<div style="color:var(--fg-dim); padding:14px 0; text-align:center;">Нет данных</div>'}
      </div>
    `;
  }).catch(e => {
    console.error(e);
    body.textContent = 'Ошибка загрузки курсов';
  });
}
