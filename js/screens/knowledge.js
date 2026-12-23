
import { db } from '../api/supabase.js';

export async function renderKnowledge() {
  const c = document.getElementById('app-content');
  c.innerHTML = '<div style="text-align:center;padding:20px;color:var(--fg-dim);">Загрузка базы знаний...</div>';
  try {
    const { data } = await db.from('diary_entries').select('id,text,created_at').order('created_at',{ascending:false}).limit(100);
    let html = `<div style="padding:20px;max-width:600px;margin:0 auto;"><h2 style="color:var(--fg);margin-bottom:20px;">База знаний</h2>`;
    if(!data || !data.length) html += '<div style="color:var(--fg-dim);">Пока нет заметок.</div>';
    (data||[]).forEach(d=>{
      html += `<div style="background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--bg3);margin-bottom:8px;color:var(--fg);">${d.text||''}</div>`;
    });
    html += `<button onclick="window.openMenu()" style="margin-top:20px;width:100%;padding:14px;background:var(--bg3);color:var(--fg);border:none;border-radius:10px;cursor:pointer;">В меню</button></div>`;
    c.innerHTML = html;
  } catch(e) { c.innerHTML = '<div style="color:red;padding:20px;">Ошибка: '+e.message+'</div>'; }
}
window.openKnowledge = renderKnowledge;
