// ===== КУРСЫ ВАЛЮТ (ЦБ РФ) =====
export async function getRatesData() {
  const res = await fetch('https://www.cbr-xml-daily.ru/daily_json.js');
  const data = await res.json();

  const formatRate = (code) => {
    const v = data.Valute?.[code];
    if (!v) return null;
    const diff = v.Value - v.Previous;
    let dir = 'flat';
    if (diff > 0.005) dir = 'up';
    else if (diff < -0.005) dir = 'down';
    return { code, value: v.Value.toFixed(2), dir };
  };

  return [formatRate('USD'), formatRate('EUR')].filter(Boolean);
}

// ===== ИСТОРИЯ КУРСОВ =====
const RATES_HISTORY_KEY = 'rates_history_v1';
const HISTORY_DAYS = 7;

function loadHistory() {
  try {
    const raw = localStorage.getItem(RATES_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function saveHistory(arr) {
  localStorage.setItem(RATES_HISTORY_KEY, JSON.stringify(arr.slice(-60)));
}

async function fetchCbrForDate(dateObj) {
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const yyyy = dateObj.getFullYear();
  const url = `https://www.cbr-xml-daily.ru/archive/${yyyy}/${mm}/${dd}/daily_json.js`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const usd = data.Valute?.USD?.Value;
    const eur = data.Valute?.EUR?.Value;
    if (usd == null || eur == null) return null;
    return {
      date: `${yyyy}-${mm}-${dd}`,
      USD: Number(usd.toFixed(2)),
      EUR: Number(eur.toFixed(2)),
    };
  } catch (e) { return null; }
}

export async function getRatesHistory(days = HISTORY_DAYS) {
  let history = loadHistory();
  const today = new Date();
  const haveDates = new Set(history.map(h => h.date));

  const missing = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    if (!haveDates.has(key)) missing.push(d);
  }

  if (missing.length) {
    const fetched = [];
    for (const d of missing) {
      const item = await fetchCbrForDate(d);
      if (item) fetched.push(item);
    }
    if (fetched.length) {
      history = [...history, ...fetched];
      const uniq = {};
      history.forEach(h => { uniq[h.date] = h; });
      history = Object.values(uniq).sort((a, b) => a.date.localeCompare(b.date));
      saveHistory(history);
    }
  }

  const cutoff = new Date(today);
  cutoff.setDate(today.getDate() - (days - 1));
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth()+1).padStart(2,'0')}-${String(cutoff.getDate()).padStart(2,'0')}`;
  return history.filter(h => h.date >= cutoffStr).sort((a, b) => a.date.localeCompare(b.date));
}
