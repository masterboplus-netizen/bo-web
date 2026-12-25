import { db } from '../api/supabase.js';

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

export async function renderConflicts(filter = 'open') {
  const root = document.getElementById('app-content') || document.body;
  root.innerHTML = `
    <div style="padding:16px;">
      <button onclick="window.renderMainMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;margin-bottom:15px;font-size:14px;display:flex;align-items:center;gap:8px;">← В меню</button>
      <h2 style="margin:0 0 12px;">Конфликты</h2>
      <button onclick="window.toggleConflictForm()" style="padding:8px 14px;border-radius:10px;border:none;background:var(--accent);color:#fff;margin-bottom:12px;cursor:pointer;">+ Создать конфликт</button>
      <div id="conflict-form" style="display:none;background:var(--bg2);border:1px solid var(--bg3);border-radius:12px;padding:12px;margin-bottom:12px;">
        <input id="cf-title" placeholder="Заголовок (напр. Мебельщики попадут в трубу)" style="width:100%;padding:8px;margin-bottom:8px;border-radius:8px;border:1px solid var(--bg3);background:var(--bg);color:var(--fg);">
        <textarea id="cf-desc" placeholder="Описание (опционально)" rows="2" style="width:100%;padding:8px;margin-bottom:8px;border-radius:8px;border:1px solid var(--bg3);background:var(--bg);color:var(--fg);"></textarea>
        <select id="cf-type" style="width:100%;padding:8px;margin-bottom:8px;border-radius:8px;border:1px solid var(--bg3);background:var(--bg);color:var(--fg);">
          <option value="hidden_utility">Скрытые коммуникации</option>
          <option value="dimension">Габариты / размер</option>
          <option value="transport">Транспорт / лифт</option>
          <option value="collision">Пересечение</option>
          <option value="other">Другое</option>
        </select>
        <select id="cf-severity" style="width:100%;padding:8px;margin-bottom:8px;border-radius:8px;border:1px solid var(--bg3);background:var(--bg);color:var(--fg);">
          <option value="medium">Средняя</option>
          <option value="high">Высокая</option>
          <option value="critical">Критично</option>
          <option value="low">Низкая</option>
        </select>
        <button onclick="window.createConflict()" style="padding:8px 14px;border-radius:10px;border:none;background:var(--accent);color:#fff;cursor:pointer;">Отправить</button>
      </div>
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
        ${c.status === 'open' ? `<div style="display:flex;gap:8px;margin-top:8px;">
          <button onclick="window.resolveConflict('${c.id}','resolved')" style="padding:6px 12px;border-radius:8px;border:none;background:var(--accent);color:#fff;">Решён</button>
          <button onclick="window.resolveConflict('${c.id}','ignored')" style="padding:6px 12px;border-radius:8px;border:1px solid var(--bg3);background:var(--bg2);color:var(--fg);">Игнорировать</button>
        </div>` : ''}
      </div>`).join('');
  } catch (e) {
    box.innerHTML = `<div style="color:#f66;">Ошибка: ${esc(e.message)}</div>`;
  }
}

window.openConflicts = (filter = 'open') => renderConflicts(filter);

window.toggleConflictForm = () => {
  const f = document.getElementById('conflict-form');
  if (f) f.style.display = f.style.display === 'none' ? 'block' : 'none';
};

window.createConflict = async () => {
  try {
    const me = (await db.auth.getUser())?.data?.user?.id;
    const title = document.getElementById('cf-title')?.value?.trim();
    const description = document.getElementById('cf-desc')?.value?.trim() || null;
    const conflict_type = document.getElementById('cf-type')?.value || 'other';
    const severity = document.getElementById('cf-severity')?.value || 'medium';
    if (!title) { alert('Укажи заголовок'); return; }
    const { error } = await db.from('conflicts').insert([{
      title, description, conflict_type, severity,
      status: 'open', created_by: me, payload: {}
    }]);
    if (error) throw error;
    document.getElementById('conflict-form').style.display = 'none';
    await loadConflicts('open');
  } catch (e) {
    alert('Ошибка: ' + e.message);
  }
};

window.resolveConflict = async (id, status) => {
  try {
    const me = (await db.auth.getUser())?.data?.user?.id;
    const { error } = await db.from('conflicts').update({
      status, resolved_by: me, resolved_at: new Date().toISOString()
    }).eq('id', id);
    if (error) throw error;
    await loadConflicts('open');
  } catch (e) {
    alert('Ошибка: ' + e.message);
  }
};

