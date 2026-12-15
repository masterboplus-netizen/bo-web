// ===== ВИДЖЕТЫ ГЛАВНОЙ: ПОГОДА И КУРСЫ =====
import { getWeatherData, getRatesData, setWeatherCity } from '../api/weather_rates.js';

function ensureContainers() {
  const content = document.getElementById('app-content');
  if (!content) return null;

  // Если главная уже отрисована — ищем контейнеры
  let weatherEl = document.getElementById('main-weather');
  let ratesEl = document.getElementById('main-rates');

  if (!weatherEl) {
    weatherEl = document.createElement('div');
    weatherEl.id = 'main-weather';
    weatherEl.style.cssText = 'margin-top:20px; color:var(--fg-dim); font-size:15px;';
    weatherEl.textContent = 'Загрузка погоды...';
    content.appendChild(weatherEl);
  }
  if (!ratesEl) {
    ratesEl = document.createElement('div');
    ratesEl.id = 'main-rates';
    ratesEl.style.cssText = 'margin-top:10px; color:var(--fg-dim); font-size:15px;';
    ratesEl.textContent = 'Загрузка курсов...';
    content.appendChild(ratesEl);
  }
  return { weatherEl, ratesEl };
}

async function loadWeatherWidget(weatherEl) {
  try {
    const w = await getWeatherData();
    if (!w) {
      weatherEl.textContent = 'Погода: не удалось загрузить';
      return;
    }
    const feels = w.feels != null ? ` (ощущается ${w.feels}°C)` : '';
    weatherEl.innerHTML = `${w.icon} ${w.cityName}: ${w.temp}°C${feels}, ${w.text} ` +
      `<button id="change-city-btn" style="background:none;border:none;color:var(--fg-dim);cursor:pointer;font-size:13px;text-decoration:underline;padding:0;">сменить</button>`;
    const btn = document.getElementById('change-city-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        const current = localStorage.getItem('weather_city') || 'Москва';
        const newCity = prompt('Введите город:', current);
        if (newCity && newCity.trim()) {
          setWeatherCity(newCity);
          loadWeatherWidget(weatherEl);
        }
      });
    }
  } catch (e) {
    console.error('WEATHER ERROR:', e);
    weatherEl.textContent = 'Погода: ошибка загрузки';
  }
}

async function loadRatesWidget(ratesEl) {
  try {
    const rates = await getRatesData();
    if (!rates.length) {
      ratesEl.textContent = 'Курсы: недоступны';
      return;
    }
    ratesEl.innerHTML = rates.map(r => `${r.code} ${r.value} ${r.arrow}`).join('  |  ') + ' ₽';
  } catch (e) {
    console.error('RATES ERROR:', e);
    ratesEl.textContent = 'Курсы: ошибка загрузки';
  }
}

export function initMainWidgets() {
  // Ждём, пока renderMainMenu отрисует контент
  setTimeout(() => {
    const els = ensureContainers();
    if (!els) return;
    loadWeatherWidget(els.weatherEl);
    loadRatesWidget(els.ratesEl);
  }, 150);
}
