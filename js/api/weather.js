// ===== ПОГОДА (данные) =====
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

export function setWeatherCity(city) {
  localStorage.setItem(WEATHER_CITY_KEY, city.trim());
}

// ===== РАСШИРЕННЫЙ ПРОГНОЗ (для экрана Погода) =====
export async function getWeatherForecast(cityNameArg) {
  let coords = null;
  let cityName = cityNameArg || localStorage.getItem(WEATHER_CITY_KEY);

  if (cityName) coords = await geocodeCity(cityName);
  if (!coords) {
    coords = await detectByGeolocation();
    if (coords && coords.name) {
      cityName = coords.name;
      localStorage.setItem(WEATHER_CITY_KEY, cityName);
    }
  }
  if (!coords) {
    cityName = 'Москва';
    coords = await geocodeCity('Москва');
    localStorage.setItem(WEATHER_CITY_KEY, cityName);
  }
  if (!coords) return null;

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
    `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,pressure_msl` +
    `&hourly=temperature_2m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto&forecast_days=7`;
  const res = await fetch(url);
  const data = await res.json();

  const cur = data.current || {};
  const curCode = WEATHER_CODES[cur.weather_code] || { text: '', icon: '🌡️' };

  const now = new Date();
  const hourly = [];
  if (data.hourly && data.hourly.time) {
    const idxNow = data.hourly.time.findIndex(t => new Date(t) >= now);
    const start = idxNow >= 0 ? idxNow : 0;
    for (let i = start; i < Math.min(start + 24, data.hourly.time.length); i++) {
      const c = WEATHER_CODES[data.hourly.weather_code?.[i]] || { text: '', icon: '🌡️' };
      hourly.push({
        time: data.hourly.time[i],
        temp: Math.round(data.hourly.temperature_2m[i]),
        icon: c.icon,
      });
    }
  }

  const daily = [];
  if (data.daily && data.daily.time) {
    for (let i = 0; i < data.daily.time.length; i++) {
      const c = WEATHER_CODES[data.daily.weather_code?.[i]] || { text: '', icon: '🌡️' };
      daily.push({
        date: data.daily.time[i],
        min: Math.round(data.daily.temperature_2m_min[i]),
        max: Math.round(data.daily.temperature_2m_max[i]),
        icon: c.icon,
        text: c.text,
      });
    }
  }

  return {
    cityName,
    current: {
      temp: Math.round(cur.temperature_2m),
      feels: cur.apparent_temperature != null ? Math.round(cur.apparent_temperature) : null,
      text: curCode.text,
      icon: curCode.icon,
      wind: cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) : null,
      humidity: cur.relative_humidity_2m != null ? Math.round(cur.relative_humidity_2m) : null,
      pressure: cur.pressure_msl != null ? Math.round(cur.pressure_msl) : null,
    },
    hourly,
    daily,
  };
}
