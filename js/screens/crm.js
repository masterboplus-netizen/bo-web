
import { db } from '../api/supabase.js';

export async function renderCrm() {
  const c = document.getElementById('app-content');
  c.innerHTML = '<div style="text-align:center;padding:20px;color:var(--fg-dim);">Загрузка CRM...</div>';
  try {
    const [{ data: deals }, { data: clients }, { data: acts }] = await Promise.all([
      db.from('crm_deals').select('*').order('created_at',{ascending:false}).limit(50),
      db.from('clients').select('*').limit(50),
      db.from('crm_activities').select('*').order('created_at',{ascending:false}).limit(50)
    ]);
    let html = `<div style="padding:20px;max-width:600px;margin:0 auto;">
      <button onclick="window.backToMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;padding:10px 0;display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:15px;">← В меню</button>
<h2 style="color:var(--fg);margin-bottom:20px;">CRM</h2>
      <h3 style="color:var(--fg-dim);font-size:14px;">Сделки (${(deals||[]).length})</h3>
      <div style="margin-bottom:20px;">`;
    (deals||[]).forEach(d=>{ html += `<div style="background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--bg3);margin-bottom:8px;color:var(--fg);">${d.title||d.name||'Сделка'} — ${d.status||''}</div>`; });
    html += `</div><h3 style="color:var(--fg-dim);font-size:14px;">Клиенты (${(clients||[]).length})</h3><div style="margin-bottom:20px;">`;
    (clients||[]).forEach(cl=>{ html += `<div style="background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--bg3);margin-bottom:8px;color:var(--fg);">${cl.name||cl.title||'Клиент'} ${cl.phone?'— '+cl.phone:''}</div>`; });
    html += `</div><h3 style="color:var(--fg-dim);font-size:14px;">Активности (${(acts||[]).length})</h3><div>`;
    (acts||[]).forEach(a=>{ html += `<div style="background:var(--bg2);padding:10px;border-radius:8px;border:1px solid var(--bg3);margin-bottom:6px;color:var(--fg-dim);font-size:13px;">${a.description||a.type||''}</div>`; });
    html += `</div></div>`;
    c.innerHTML = html;
  } catch(e) { c.innerHTML = '<div style="color:red;padding:20px;">Ошибка: '+e.message+'</div>'; }
}
window.openCrm = renderCrm;
