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
