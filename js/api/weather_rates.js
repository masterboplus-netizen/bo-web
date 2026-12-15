// ===== ПОГОДА И КУРСЫ ВАЛЮТ (данные) =====
const WEATHER_CITY_KEY = 'weather_city';

const WEATHER_CODES = {
  0: { text: 'Ясно', icon: '☀️' },
  1: { text: 'Малооблачно', icon: '🌤️' },
  2: { text: 'Облачно', icon: '⛅' },
  3: { text: 'Пасмурно', icon: '☁️' },
  45: { text: 'Туман', icon: '🌫️' },
  48: { text: 'Туман', icon: '🌫️' },
  51: { text: 'Морось', icon: '🌦️' },
  53: { text: 'Морось', icon: '🌦️' },
  55: { text: 'Морось', icon: '🌦️' },
  61: { text: 'Дождь', icon: '🌧️' },
  63: { text: 'Дождь', icon: '🌧️' },
  65: { text: 'Сильный дождь', icon: '🌧️' },
  71: { text: 'Снег', icon: '🌨️' },
  73: { text: 'Снег', icon: '🌨️' },
  75: { text: 'Сильный снег', icon: '❄️' },
  80: { text: 'Ливень', icon: '🌦️' },
  81: { text: 'Ливень', icon: '🌦️' },
  82: { text: 'Сильный ливень', icon: '⛈️' },
  95: { text: 'Гроза', icon: '⛈️' },
  96: { text: 'Гроза с градом', icon: '⛈️' },
  99: { text: 'Гроза с градом', icon: '⛈️' },
};

async function geocodeCity(cityName) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=ru&format=json`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.results || !data.results.length) return null;
  const r = data.results[0];
  return { lat: r.latitude, lon: r.longitude, name: r.name };
}

async function reverseGeocode(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=ru`;
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    const data = await res.json();
    const a = data.address || {};
    return a.city || a.town || a.village || a.municipality || a.state || null;
  } catch (e) {
    return null;
  }
}

function detectByGeolocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    const timer = setTimeout(() => resolve(null), 6000);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        clearTimeout(timer);
        const { latitude, longitude } = pos.coords;
        const name = await reverseGeocode(latitude, longitude);
        resolve({ lat: latitude, lon: longitude, name });
      },
      () => { clearTimeout(timer); resolve(null); },
      { timeout: 5000, maximumAge: 600000 }
    );
  });
}

async function fetchWeather(coords) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,apparent_temperature,weather_code&timezone=auto`;
  const res = await fetch(url);
  const data = await res.json();
  return data.current;
}

export async function getWeatherData() {
  let coords = null;
  let cityName = localStorage.getItem(WEATHER_CITY_KEY);

  if (cityName) coords = await geocodeCity(cityName);

  if (!coords) {
    coords = await detectByGeolocation();
    if (coords) {
      cityName = coords.name || 'Мой город';
      localStorage.setItem(WEATHER_CITY_KEY, cityName);
    }
  }

  if (!coords) {
    cityName = 'Москва';
    coords = await geocodeCity('Москва');
    localStorage.setItem(WEATHER_CITY_KEY, cityName);
  }

  if (!coords) return null;

  const cur = await fetchWeather(coords);
  if (!cur || cur.temperature_2m == null) return null;

  const code = WEATHER_CODES[cur.weather_code] || { text: '', icon: '🌡️' };
  return {
    cityName,
    temp: Math.round(cur.temperature_2m),
    feels: cur.apparent_temperature != null ? Math.round(cur.apparent_temperature) : null,
    text: code.text,
    icon: code.icon,
  };
}

export async function getRatesData() {
  const res = await fetch('https://www.cbr-xml-daily.ru/daily_json.js');
  const data = await res.json();

  const formatRate = (code) => {
    const v = data.Valute?.[code];
    if (!v) return null;
    const diff = v.Value - v.Previous;
    // направление: 'up' | 'down' | 'flat'
    let dir = 'flat';
    if (diff > 0.005) dir = 'up';
    else if (diff < -0.005) dir = 'down';
    return { code, value: v.Value.toFixed(2), dir };
  };

  return [formatRate('USD'), formatRate('EUR')].filter(Boolean);
}

export function setWeatherCity(city) {
  localStorage.setItem(WEATHER_CITY_KEY, city.trim());
}
