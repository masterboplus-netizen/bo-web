
import { db } from '../api/supabase.js';

export async function renderKpi() {
  const c = document.getElementById('app-content');
  c.innerHTML = '<div style="text-align:center;padding:20px;color:var(--fg-dim);">Загрузка KPI...</div>';
  try {
    const [{ data: tasks }, { data: progress }, { data: workers }] = await Promise.all([
      db.from('tasks').select('id,status,title'),
      db.from('task_progress').select('hours'),
      db.from('worker_profile').select('rating_avg,rating_count')
    ]);
    const total = tasks?.length || 0;
    const done = (tasks||[]).filter(t=>t.status==='done').length;
    const active = (tasks||[]).filter(t=>t.status!=='done').length;
    const hours = (progress||[]).reduce((s,r)=>s+(Number(r.hours)||0),0);
    const ratings = (workers||[]).map(w=>Number(w.rating_avg)||0).filter(Boolean);
    const avgRating = ratings.length ? (ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(2) : '—';
    c.innerHTML = `<div style="padding:20px;max-width:600px;margin:0 auto;">
      <button onclick="window.backToMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;padding:10px 0;display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:15px;">← В меню</button>
<h2 style="color:var(--fg);margin-bottom:20px;">KPI</h2>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <div style="background:var(--bg2);padding:16px;border-radius:12px;border:1px solid var(--bg3);"><div style="color:var(--fg-dim);font-size:12px;">Всего задач</div><div style="color:var(--fg);font-size:24px;font-weight:bold;">${total}</div></div>
        <div style="background:var(--bg2);padding:16px;border-radius:12px;border:1px solid var(--bg3);"><div style="color:var(--fg-dim);font-size:12px;">Выполнено</div><div style="color:var(--fg);font-size:24px;font-weight:bold;">${done}</div></div>
        <div style="background:var(--bg2);padding:16px;border-radius:12px;border:1px solid var(--bg3);"><div style="color:var(--fg-dim);font-size:12px;">В работе</div><div style="color:var(--fg);font-size:24px;font-weight:bold;">${active}</div></div>
        <div style="background:var(--bg2);padding:16px;border-radius:12px;border:1px solid var(--bg3);"><div style="color:var(--fg-dim);font-size:12px;">Часов</div><div style="color:var(--fg);font-size:24px;font-weight:bold;">${hours}</div></div>
        <div style="background:var(--bg2);padding:16px;border-radius:12px;border:1px solid var(--bg3);grid-column:1/3;"><div style="color:var(--fg-dim);font-size:12px;">Средний рейтинг мастеров</div><div style="color:var(--fg);font-size:24px;font-weight:bold;">${avgRating}</div></div>
      </div>
      
    </div>`;
  } catch(e) { c.innerHTML = '<div style="color:red;padding:20px;">Ошибка: '+e.message+'</div>'; }
}
window.openKpi = renderKpi;
