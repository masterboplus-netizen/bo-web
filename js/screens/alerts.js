import { db } from '../api/supabase.js';

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

export async function renderAlerts(filter = 'active') {
  const root = document.getElementById('app-content') || document.body;
  root.innerHTML = `
    <div style="padding:16px;">
      <button onclick="window.renderMainMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;margin-bottom:15px;font-size:14px;display:flex;align-items:center;gap:8px;">← В меню</button>
      <h2 style="margin:0 0 12px;">Оповещения</h2>
      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <button onclick="window.openAlerts('active')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='active'?'var(--accent)':'var(--bg2)'};color:${filter==='active'?'#fff':'var(--fg)'};">Активные</button>
        <button onclick="window.openAlerts('archived')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='archived'?'var(--accent)':'var(--bg2)'};color:${filter==='archived'?'#fff':'var(--fg)'};">Архив</button>
        <button onclick="window.openAlerts('all')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='all'?'var(--accent)':'var(--bg2)'};color:${filter==='all'?'#fff':'var(--fg)'};">Все</button>
      </div>
      <div id="alerts-list">Загрузка…</div>
    </div>`;
  await loadAlerts(filter);
}

async function loadAlerts(filter) {
  const box = document.getElementById('alerts-list');
  if (!box) return;
  try {
    let q = db.from('object_alerts').select('*').order('created_at', { ascending: false }).limit(50);
    if (filter === 'active') q = q.eq('status', 'active');
    if (filter === 'archived') q = q.eq('status', 'archived');
    const { data, error } = await q;
    if (error) throw error;
    if (!data || data.length === 0) { box.innerHTML = '<div style="opacity:.7;">Пока нет оповещений</div>'; return; }
    box.innerHTML = data.map(a => `
      <div style="background:var(--bg2);border:1px solid var(--bg3);border-radius:12px;padding:12px;margin-bottom:10px;">
        <div style="font-weight:600;">${esc(a.title)}</div>
        <div style="font-size:12px;opacity:.7;margin:4px 0;">${esc(a.alert_type)} · ${esc(a.severity)} · статус: <b>${esc(a.status)}</b></div>
        ${a.body ? `<div style="font-size:13px;margin:6px 0;">${esc(a.body)}</div>` : ''}
      </div>`).join('');
  } catch (e) {
    box.innerHTML = `<div style="color:#f66;">Ошибка: ${esc(e.message)}</div>`;
  }
}

window.openAlerts = (filter = 'active') => renderAlerts(filter);
