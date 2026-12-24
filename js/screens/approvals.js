import { db } from '../api/supabase.js';

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

export async function renderApprovals(filter = 'me') {
  const root = document.getElementById('app-content') || document.body;
  root.innerHTML = `
    <div style="padding:16px;">
      <button onclick="window.renderMainMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;margin-bottom:15px;font-size:14px;display:flex;align-items:center;gap:8px;">← В меню</button>
      <h2 style="margin:0 0 12px;">Согласование</h2>
      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <button onclick="window.openApprovals('me')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='me'?'var(--accent)':'var(--bg2)'};color:${filter==='me'?'#fff':'var(--fg)'};">Ждут меня</button>
        <button onclick="window.openApprovals('mine')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='mine'?'var(--accent)':'var(--bg2)'};color:${filter==='mine'?'#fff':'var(--fg)'};">Ждут других</button>
        <button onclick="window.openApprovals('all')" style="padding:8px 12px;border-radius:10px;border:1px solid var(--bg3);background:${filter==='all'?'var(--accent)':'var(--bg2)'};color:${filter==='all'?'#fff':'var(--fg)'};">Все</button>
      </div>
      <div id="approvals-list">Загрузка…</div>
    </div>`;
  await loadApprovals(filter);
}

async function loadApprovals(filter) {
  const box = document.getElementById('approvals-list');
  if (!box) return;
  try {
    const me = (await db.auth.getUser())?.data?.user?.id;
    let q = db.from('approval_requests').select('*').order('created_at', { ascending: false }).limit(50);
    if (filter === 'me') q = q.eq('approver_id', me).eq('status', 'pending');
    if (filter === 'mine') q = q.eq('requested_by', me);
    const { data, error } = await q;
    if (error) throw error;
    if (!data || data.length === 0) { box.innerHTML = '<div style="opacity:.7;">Пока нет согласований</div>'; return; }
    box.innerHTML = data.map(r => `
      <div style="background:var(--bg2);border:1px solid var(--bg3);border-radius:12px;padding:12px;margin-bottom:10px;">
        <div style="font-weight:600;">${esc(r.title)}</div>
        <div style="font-size:12px;opacity:.7;margin:4px 0;">
          ${esc(r.entity_type)} · статус: <b>${esc(r.status)}</b>
        </div>
        ${r.description ? `<div style="font-size:13px;margin:6px 0;">${esc(r.description)}</div>` : ''}
        <div style="display:flex;gap:8px;margin-top:8px;">
          <button onclick="window.approveRequest('${r.id}','approved')" style="padding:6px 12px;border-radius:8px;border:none;background:var(--accent);color:#fff;">Согласовать</button>
          <button onclick="window.approveRequest('${r.id}','rejected')" style="padding:6px 12px;border-radius:8px;border:1px solid var(--bg3);background:var(--bg2);color:var(--fg);">Отклонить</button>
        </div>
      </div>`).join('');
  } catch (e) {
    box.innerHTML = `<div style="color:#f66;">Ошибка: ${esc(e.message)}</div>`;
  }
}

window.openApprovals = (filter = 'me') => renderApprovals(filter);

window.approveRequest = async (id, status) => {
  try {
    const comment = status === 'rejected' ? prompt('Комментарий (необязательно):') || '' : '';
    const me = (await db.auth.getUser())?.data?.user?.id;
    const { error } = await db.from('approval_requests')
      .update({ status, decided_by: me, decided_at: new Date().toISOString(), decision_comment: comment })
      .eq('id', id);
    if (error) throw error;
    await db.from('approval_history').insert([{ approval_id: id, action: status, actor_id: me, comment }]);
    await loadApprovals('me');
  } catch (e) {
    alert('Ошибка: ' + e.message);
  }
};
