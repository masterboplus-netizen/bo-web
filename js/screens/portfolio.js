
import { db } from '../api/supabase.js';

export async function renderPortfolio() {
  const c = document.getElementById('app-content');
  c.innerHTML = '<div style="text-align:center;padding:20px;color:var(--fg-dim);">Загрузка портфолио...</div>';
  try {
    const { data: profiles } = await db.from('worker_profile').select('id,display_name,rating_avg,rating_count').limit(100);
    let html = `<div style="padding:20px;max-width:600px;margin:0 auto;"><button onclick="window.backToMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;padding:10px 0;display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:15px;">← В меню</button>
<h2 style="color:var(--fg);margin-bottom:20px;">Портфолио</h2>`;
    if(!profiles || !profiles.length) html += '<div style="color:var(--fg-dim);">Пока нет профилей мастеров.</div>';
    (profiles||[]).forEach(p=>{
      html += `<div style="background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--bg3);margin-bottom:8px;color:var(--fg);">${p.display_name||'Мастер'} <span style="color:var(--fg-dim);font-size:12px;">★ ${p.rating_avg||0} (${p.rating_count||0})</span></div>`;
    });
    html += `</div>`;
    c.innerHTML = html;
  } catch(e) { c.innerHTML = '<div style="color:red;padding:20px;">Ошибка: '+e.message+'</div>'; }
}
window.openPortfolio = renderPortfolio;
