// ===== ВИДЖЕТЫ ГЛАВНОЙ: ПРИВЕТСТВИЕ, ДАТА/ВРЕМЯ, ПОГОДА, КУРСЫ =====
import { getWeatherData, getRatesData, setWeatherCity } from '../api/weather_rates.js';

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

      <div id="main-weather-card" class="mb-card mb-weather">
        <div class="mb-weather-main">
          <span id="main-weather-icon" class="mb-weather-icon">🌡️</span>
          <span id="main-weather-city" class="mb-weather-city">Загрузка...</span>
        </div>
        <div id="main-weather-sub" class="mb-weather-sub">…</div>
        <button id="change-city-btn" class="mb-weather-change">сменить</button>
      </div>

      <div id="main-rates-card" class="mb-card mb-rates">
        <div class="mb-rates-loading">Загрузка курсов...</div>
      </div>
    </div>
  `;
}

function renderWeather(w) {
  const card = document.getElementById('main-weather-card');
  if (!card) return;

  if (!w) {
    document.getElementById('main-weather-city').textContent = 'Погода недоступна';
    document.getElementById('main-weather-sub').textContent = '';
    return;
  }

  document.getElementById('main-weather-icon').textContent = w.icon;
  document.getElementById('main-weather-city').textContent =
    `${w.cityName} · ${w.temp} °C`;
  document.getElementById('main-weather-sub').textContent =
    `${w.text}${w.feels != null ? ` · Ощущается ${w.feels} °C` : ''}`;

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

  startHeaderClock();
  loadWeatherWidget();
  loadRatesWidget();
}
