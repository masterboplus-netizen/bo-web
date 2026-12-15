// ===== ЭКРАН: ПОГОДА =====
import { getWeatherForecast, setWeatherCity } from '../api/weather.js';

function dayLabel(iso) {
  const d = new Date(iso);
  const days = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
  return days[d.getDay()];
}

export function renderWeatherScreen() {
  const content = document.getElementById('app-content');
  if (!content) return;

  content.innerHTML = `
    <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
      <button onclick="window.renderMainMenu()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        Назад на главную
      </button>
      <h2 style="color:var(--fg); margin-bottom:15px;">Погода</h2>
      <div id="weather-screen-body" style="color:var(--fg-dim);">Загрузка...</div>
    </div>
  `;

  const body = document.getElementById('weather-screen-body');
  getWeatherForecast().then(data => {
    if (!data) { body.textContent = 'Не удалось загрузить погоду'; return; }

    const cur = data.current;
    const hourlyHtml = data.hourly.map(h => `
      <div style="display:flex; flex-direction:column; align-items:center; gap:4px; min-width:52px;">
        <div style="font-size:11px; color:var(--fg-dim);">${String(new Date(h.time).getHours()).padStart(2,'0')}:00</div>
        <div style="font-size:20px;">${h.icon}</div>
        <div style="font-size:14px; color:var(--fg); font-weight:600;">${h.temp}°</div>
      </div>
    `).join('');

    const dailyHtml = data.daily.map((d, i) => `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 0; border-bottom:1px solid var(--bg3);">
        <div style="width:72px; flex-shrink:0; color:var(--fg); font-weight:600; font-size:13px; white-space:nowrap;">${i === 0 ? 'Сегодня' : dayLabel(d.date)}</div>
        <div style="font-size:20px; margin:0 10px; flex-shrink:0;">${d.icon}</div>
        <div style="flex:1; color:var(--fg-dim); font-size:13px; margin-left:10px;">${d.text}</div>
        <div style="color:var(--fg); font-weight:600;">${d.max}° <span style="color:var(--fg-dim);">/ ${d.min}°</span></div>
      </div>
    `).join('');

    body.innerHTML = `
      <div class="mb-weather-card" style="margin-bottom:16px;">
        <div class="mb-weather-top">
          <div class="mb-weather-city-wrap">
            <svg class="mb-pin-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span class="mb-weather-city">${data.cityName}</span>
          </div>
          <button id="weather-change-city" class="mb-weather-change">Изменить город</button>
        </div>
        <div class="mb-weather-bottom">
          <div class="mb-weather-left">
            <div class="mb-weather-temp-row">
              <span class="mb-weather-temp">${cur.temp}°</span>
              <span class="mb-weather-text">${cur.text}</span>
            </div>
            <div class="mb-weather-feels">${cur.feels != null ? 'Ощущается как ' + cur.feels + '°' : ''}</div>
          </div>
          <span class="mb-weather-icon" style="font-size:48px;">${cur.icon}</span>
        </div>
      </div>

      <div style="display:flex; gap:12px; margin-bottom:16px;">
        <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:10px; text-align:center;">
          <div style="font-size:12px; color:var(--fg-dim);">Ветер</div>
          <div style="font-size:16px; color:var(--fg); font-weight:600;">${cur.wind ?? '—'} км/ч</div>
        </div>
        <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:10px; text-align:center;">
          <div style="font-size:12px; color:var(--fg-dim);">Влажность</div>
          <div style="font-size:16px; color:var(--fg); font-weight:600;">${cur.humidity ?? '—'}%</div>
        </div>
        <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:10px; text-align:center;">
          <div style="font-size:12px; color:var(--fg-dim);">Давление</div>
          <div style="font-size:16px; color:var(--fg); font-weight:600;">${cur.pressure ?? '—'} гПа</div>
        </div>
      </div>

      <h3 style="color:var(--fg); font-size:15px; margin:0 0 8px;">Почасовой прогноз</h3>
      <div style="display:flex; gap:12px; overflow-x:auto; padding-bottom:8px; margin-bottom:16px; -webkit-overflow-scrolling:touch;">
        ${hourlyHtml}
      </div>

      <h3 style="color:var(--fg); font-size:15px; margin:0 0 8px;">Прогноз на 7 дней</h3>
      <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:4px 14px;">
        ${dailyHtml}
      </div>
    `;

    document.getElementById('weather-change-city')?.addEventListener('click', async () => {
      const { openCityPicker } = await import('../modals/city_picker.js');
      const current = localStorage.getItem('weather_city') || 'Москва';
      const chosen = await openCityPicker(current);
      if (chosen && chosen.trim()) {
        setWeatherCity(chosen.trim());
        renderWeatherScreen();
      }
    });
  });
}
