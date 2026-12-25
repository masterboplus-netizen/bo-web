import { db } from '../api/supabase.js';

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

export async function renderConflicts(filter = 'open') {
  const root = document.getElementById('app-content') || document.body;
  root.innerHTML = `
    <div style="padding:16px;">
      <button onclick="window.renderMainMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;margin-bottom:15px;font-size:14px;display:flex;align-items:center;gap:8px;">← В меню</button>
      <h2 style="margin:0 0 12px;">Конфликты</h2>
      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <button onclick="window.openConflicts('open')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='open'?'var(--accent)':'var(--bg2)'};color:${filter==='open'?'#fff':'var(--fg)'};">Открытые</button>
        <button onclick="window.openConflicts('resolved')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='resolved'?'var(--accent)':'var(--bg2)'};color:${filter==='resolved'?'#fff':'var(--fg)'};">Решённые</button>
        <button onclick="window.openConflicts('all')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='all'?'var(--accent)':'var(--bg2)'};color:${filter==='all'?'#fff':'var(--fg)'};">Все</button>
      </div>
      <div id="conflicts-list">Загрузка…</div>
    </div>`;
  await loadConflicts(filter);
}

async function loadConflicts(filter) {
  const box = document.getElementById('conflicts-list');
  if (!box) return;
  try {
    let q = db.from('conflicts').select('*').order('created_at', { ascending: false }).limit(50);
    if (filter === 'open') q = q.eq('status', 'open');
    if (filter === 'resolved') q = q.eq('status', 'resolved');
    const { data, error } = await q;
    if (error) throw error;
    if (!data || data.length === 0) { box.innerHTML = '<div style="opacity:.7;">Пока нет конфликтов</div>'; return; }
    box.innerHTML = data.map(c => `
      <div style="background:var(--bg2);border:1px solid var(--bg3);border-radius:12px;padding:12px;margin-bottom:10px;">
        <div style="font-weight:600;">${esc(c.title)}</div>
        <div style="font-size:12px;opacity:.7;margin:4px 0;">${esc(c.conflict_type)} · ${esc(c.severity)} · статус: <b>${esc(c.status)}</b></div>
        ${c.description ? `<div style="font-size:13px;margin:6px 0;">${esc(c.description)}</div>` : ''}
      </div>`).join('');
  } catch (e) {
    box.innerHTML = `<div style="color:#f66;">Ошибка: ${esc(e.message)}</div>`;
  }
}

window.openConflicts = (filter = 'open') => renderConflicts(filter);
