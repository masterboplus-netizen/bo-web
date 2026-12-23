
import { db } from '../api/supabase.js';

export async function renderPersonnel() {
  const c = document.getElementById('app-content');
  c.innerHTML = '<div style="text-align:center;padding:20px;color:var(--fg-dim);">Загрузка персонала...</div>';
  try {
    const { data } = await db.from('profiles').select('id,first_name,last_name').limit(200);
    let html = `<div style="padding:20px;max-width:600px;margin:0 auto;"><h2 style="color:var(--fg);margin-bottom:20px;">Персонал</h2>`;
    if(!data || !data.length) html += '<div style="color:var(--fg-dim);">Пока нет сотрудников.</div>';
    (data||[]).forEach(p=>{
      const name = [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Мастер';
      html += `<div style="background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--bg3);margin-bottom:8px;color:var(--fg);">${name}</div>`;
    });
    html += `<button onclick="window.openMenu()" style="margin-top:20px;width:100%;padding:14px;background:var(--bg3);color:var(--fg);border:none;border-radius:10px;cursor:pointer;">В меню</button></div>`;
    c.innerHTML = html;
  } catch(e) { c.innerHTML = '<div style="color:red;padding:20px;">Ошибка: '+e.message+'</div>'; }
}
window.openPersonnel = renderPersonnel;
