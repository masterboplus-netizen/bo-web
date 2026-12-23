
import { db } from '../api/supabase.js';

export async function renderMaterials() {
  const c = document.getElementById('app-content');
  c.innerHTML = '<div style="text-align:center;padding:20px;color:var(--fg-dim);">Загрузка материалов...</div>';
  try {
    const { data: items } = await db.from('catalog_items').select('id,name,unit,price,category').eq('is_active',1).order('name').limit(200);
    let html = `<div style="padding:20px;max-width:600px;margin:0 auto;"><button onclick="window.backToMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;padding:10px 0;display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:15px;">← В меню</button>
<h2 style="color:var(--fg);margin-bottom:20px;">Материалы</h2>`;
    if(!items || !items.length) html += '<div style="color:var(--fg-dim);">Справочник пуст.</div>';
    (items||[]).forEach(m=>{
      html += `<div style="background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--bg3);margin-bottom:8px;color:var(--fg);">${m.name||'—'} <span style="color:var(--fg-dim);font-size:12px;">${m.unit||''} ${m.price?'• '+m.price+' ₽':''}</span></div>`;
    });
    html += `</div>`;
    c.innerHTML = html;
  } catch(e) { c.innerHTML = '<div style="color:red;padding:20px;">Ошибка: '+e.message+'</div>'; }
}
window.openMaterials = renderMaterials;
