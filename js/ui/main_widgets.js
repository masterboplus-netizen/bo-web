// ===== ВИДЖЕТЫ ГЛАВНОЙ: ПРИВЕТСТВИЕ, ДАТА/ВРЕМЯ, ПОГОДА, КУРСЫ =====
import { renderNotificationsWidget } from '../notifications/ui.js';
import { getWeatherData, setWeatherCity } from '../api/weather.js';
import { getRatesData } from '../api/rates.js';

const MONTHS_RU = [
  'января','февраля','марта','апреля','мая','июня',
  'июля','августа','сентября','октября','ноября','декабря'
];
const WEEKDAYS_RU = [
  'Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'
];

function formatNow() {
  const d = new Date();
  const dateStr = `${d.getDate()} ${MONTHS_RU[d.getMonth()]} ${d.getFullYear()} г.`;
  const weekday = WEEKDAYS_RU[d.getDay()];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return { dateStr, weekday, timeStr: `${hh}:${mm}` };
}

let clockTimer = null;

function startHeaderClock() {
  const dateEl = document.getElementById('main-date-text');
  const weekdayEl = document.getElementById('main-weekday-text');
  const timeEl = document.getElementById('main-time-text');
  if (!dateEl || !weekdayEl || !timeEl) return;

  const tick = () => {
    const { dateStr, weekday, timeStr } = formatNow();
    dateEl.textContent = dateStr;
    weekdayEl.textContent = weekday;
    timeEl.textContent = timeStr;
  };
  tick();
  if (clockTimer) clearInterval(clockTimer);
  clockTimer = setInterval(tick, 30 * 1000); // каждые 30 сек — достаточно для минут
}

function buildMainInfoHtml() {
  return `
    <div class="mb-home-head">
      <h3 class="mb-home-title">Добро пожаловать в Master&amp;Boss!</h3>

      <div class="mb-datetime">
        <div class="mb-datetime-left">
          <div id="main-date-text" class="mb-date">Загрузка...</div>
          <div id="main-weekday-text" class="mb-weekday">—</div>
        </div>
        <div class="mb-datetime-right">
          <div id="main-time-text" class="mb-time">--:--</div>
        </div>
      </div>

      <div id="main-weather-card" class="mb-weather-card" style="cursor:pointer;" onclick="if(!event.target.closest('#change-city-btn')) window.openWeatherScreen()">
        <div class="mb-weather-top">
          <div class="mb-weather-city-wrap">
            <svg class="mb-pin-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span id="main-weather-city" class="mb-weather-city">Загрузка...</span>
          </div>
          <button id="change-city-btn" class="mb-weather-change">Изменить город</button>
        </div>
        <div class="mb-weather-bottom">
          <div class="mb-weather-left">
            <div class="mb-weather-temp-row">
              <span id="main-weather-temp" class="mb-weather-temp">--</span>
              <span id="main-weather-text" class="mb-weather-text">…</span>
            </div>
            <div id="main-weather-feels" class="mb-weather-feels">…</div>
          </div>
          <span id="main-weather-icon" class="mb-weather-icon">🌡️</span>
        </div>
      </div>

      <div id="main-rates-card" class="mb-card mb-rates" style="cursor:pointer;" onclick="window.openRatesScreen()">
        <div class="mb-rates-loading">Загрузка курсов...</div>
      </div>
        <div id="notifications-widget" style="margin-top: 12px;"></div>
    </div>
  `;
}

function renderWeather(w) {
  const card = document.getElementById('main-weather-card');
  if (!card) return;

  if (!w) {
    document.getElementById('main-weather-city').textContent = 'Погода недоступна';
    document.getElementById('main-weather-temp').textContent = '--';
    document.getElementById('main-weather-text').textContent = '';
    document.getElementById('main-weather-feels').textContent = '';
    return;
  }

  document.getElementById('main-weather-city').textContent = w.cityName;
  document.getElementById('main-weather-temp').textContent = `${w.temp}°`;
  document.getElementById('main-weather-text').textContent = w.text;
  document.getElementById('main-weather-feels').textContent =
    w.feels != null ? `Ощущается как ${w.feels}°` : '';
  document.getElementById('main-weather-icon').textContent = w.icon;

  const btn = document.getElementById('change-city-btn');
  if (btn) {
    btn.onclick = () => {
      const current = localStorage.getItem('weather_city') || 'Москва';
      const newCity = prompt('Введите город:', current);
      if (newCity && newCity.trim()) {
        setWeatherCity(newCity);
        loadWeatherWidget();
      }
    };
  }
}

function renderRates(rates) {
  const card = document.getElementById('main-rates-card');
  if (!card) return;

  if (!rates || !rates.length) {
    card.innerHTML = `<div class="mb-rates-loading">Курсы недоступны</div>`;
    return;
  }

  const flagByCode = { USD: '🇺🇸', EUR: '🇪🇺' };
  const arrowByDir = { up: '↗', down: '↘', flat: '→' };
  const arrowClassByDir = { up: 'mb-rate-arrow-up', down: 'mb-rate-arrow-down', flat: 'mb-rate-arrow-flat' };

  const itemsHtml = rates.map((r) => {
    const flag = flagByCode[r.code] || '';
    const arrow = arrowByDir[r.dir] || '→';
    const arrowClass = arrowClassByDir[r.dir] || 'mb-rate-arrow-flat';
    return `
      <div class="mb-rate-item">
        <span class="mb-rate-flag">${flag}</span>
        <span class="mb-rate-code">${r.code}</span>
        <span class="mb-rate-value">${r.value}</span>
        <span class="mb-rate-arrow ${arrowClass}">${arrow}</span>
      </div>
    `;
  }).join('<div class="mb-rate-divider"></div>');

  card.innerHTML = itemsHtml;
}

async function loadWeatherWidget() {
  try {
    const w = await getWeatherData();
    renderWeather(w);
  } catch (e) {
    console.error('WEATHER ERROR:', e);
    renderWeather(null);
  }
}

async function loadRatesWidget() {
  try {
    const rates = await getRatesData();
    renderRates(rates);
  } catch (e) {
    console.error('RATES ERROR:', e);
    renderRates(null);
  }
}

export function initMainWidgets() {
  const content = document.getElementById('app-content');
  if (!content) return;

  // Заменяем старое содержимое главной на новое (только для main-экрана)
  content.innerHTML = buildMainInfoHtml();
    renderNotificationsWidget();

  startHeaderClock();
  loadWeatherWidget();
  loadRatesWidget();
}
