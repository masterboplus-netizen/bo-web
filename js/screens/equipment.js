
import { db } from '../api/supabase.js';

export async function renderEquipment() {
  const c = document.getElementById('app-content');
  c.innerHTML = '<div style="text-align:center;padding:20px;color:var(--fg-dim);">Загрузка...</div>';
  try {
    const { data } = await db.from('tasks').select('id,title,status,description').eq('domain','supply').order('created_at',{ascending:false}).limit(100);
    let html = `<div style="padding:20px;max-width:600px;margin:0 auto;"><button onclick="window.backToMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;padding:10px 0;display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:15px;">← В меню</button>
<h2 style="color:var(--fg);margin-bottom:20px;">Комплектация</h2>`;
    if(!data || !data.length) html += '<div style="color:var(--fg-dim);">Пока нет закупок.</div>';
    (data||[]).forEach(t=>{
      html += `<div style="background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--bg3);margin-bottom:8px;color:var(--fg);">${t.title||'Закупка'} <span style="color:var(--fg-dim);font-size:12px;">${t.status||''}</span></div>`;
    });
    html += `</div>`;
    c.innerHTML = html;
  } catch(e) { c.innerHTML = '<div style="color:red;padding:20px;">Ошибка: '+e.message+'</div>'; }
}
window.openEquipment = renderEquipment;
