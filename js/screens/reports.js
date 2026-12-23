
import { db } from '../api/supabase.js';

export async function renderReports() {
  const c = document.getElementById('app-content');
  c.innerHTML = '<div style="text-align:center;padding:20px;color:var(--fg-dim);">Загрузка отчётов...</div>';
  try {
    const [{ data: objs }, { data: fin }] = await Promise.all([
      db.from('objects').select('id,name'),
      db.from('finance').select('object_id,amount,type')
    ]);
    const byObj = {};
    (fin||[]).forEach(f=>{
      if(!f.object_id) return;
      byObj[f.object_id] = byObj[f.object_id] || {income:0,expense:0};
      if(f.type==='income') byObj[f.object_id].income += Number(f.amount)||0;
      else byObj[f.object_id].expense += Number(f.amount)||0;
    });
    let html = `<div style="padding:20px;max-width:600px;margin:0 auto;"><h2 style="color:var(--fg);margin-bottom:20px;">Отчёты по объектам</h2>`;
    (objs||[]).forEach(o=>{
      const b = byObj[o.id] || {income:0,expense:0};
      html += `<div style="background:var(--bg2);padding:14px;border-radius:12px;border:1px solid var(--bg3);margin-bottom:10px;">
        <div style="color:var(--fg);font-weight:bold;margin-bottom:6px;">${o.name||'Объект'}</div>
        <div style="color:var(--fg-dim);font-size:13px;">Доход: ${b.income} ₽ | Расход: ${b.expense} ₽ | Итого: ${b.income-b.expense} ₽</div>
      </div>`;
    });
    html += `<button onclick="window.openMenu()" style="margin-top:20px;width:100%;padding:14px;background:var(--bg3);color:var(--fg);border:none;border-radius:10px;cursor:pointer;">В меню</button></div>`;
    c.innerHTML = html;
  } catch(e) { c.innerHTML = '<div style="color:red;padding:20px;">Ошибка: '+e.message+'</div>'; }
}
window.openReports = renderReports;
