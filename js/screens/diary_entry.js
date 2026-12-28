import { supabase } from '../api/supabase.js';

function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, function(m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
  });
}

function formatDateTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}

function formatTime(t) {
  if (!t) return '';
  return String(t).slice(0, 5);
}

function displayName(p) {
  if (!p) return 'Без имени';
  const n = [p.first_name, p.last_name].filter(Boolean).join(' ');
  return n || p.username || 'Без имени';
}

function isValidUrl(u) {
  if (!u) return false;
  try { const url = new URL(u); return url.protocol === 'http:' || url.protocol === 'https:'; } catch (e) { return false; }
}

function openPhotoFullscreen(url) {
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.9);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;cursor:pointer;';
  overlay.innerHTML = `<img src="${escapeHtml(url)}" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;">`;
  overlay.onclick = () => overlay.remove();
  document.body.appendChild(overlay);
}
window.openPhotoFullscreen = openPhotoFullscreen;

export async function openDiaryEntryDetail(id) {
  const container = document.getElementById('app-content');
  if (!container) return;
  container.innerHTML = '<div style="text-align:center; padding:50px; color:var(--fg-dim);">Загрузка...</div>';

  try {
    const { data: entry, error } = await supabase
      .from('diary_entries')
      .select(`
        id, report_number, text, hours, created_at, start_time, end_time,
        objects ( id, name ),
        ref_subworks ( id, name ),
        profiles!diary_entries_created_by_fkey ( id, first_name, last_name, username, avatar_url )
      `)
      .eq('id', id)
      .single();
    if (error) throw error;
    if (!entry) throw new Error('Запись не найдена');

    const [tasksRes, workersRes, eventsRes, photosRes] = await Promise.all([
      supabase.from('diary_tasks').select('task_id, tasks ( id, title, status )').eq('diary_id', id),
      supabase.from('diary_workers').select('worker_id, profiles ( id, first_name, last_name, username, avatar_url )').eq('diary_id', id),
      supabase.from('diary_events').select('*').eq('diary_id', id),
      supabase.from('diary_photos').select('*').eq('diary_id', id)
    ]);

    const errors = [];
    if (tasksRes.error) errors.push('задачи: ' + tasksRes.error.message);
    if (workersRes.error) errors.push('работники: ' + workersRes.error.message);
    if (eventsRes.error) errors.push('события: ' + eventsRes.error.message);
    if (photosRes.error) errors.push('фото: ' + photosRes.error.message);

    const tasks = tasksRes.data || [];
    const workers = workersRes.data || [];
    const events = eventsRes.data || [];
    const photos = photosRes.data || [];

    let catalogNames = {};
    const needIds = events.filter(e => e.event_type === 'need' && e.entity_type === 'catalog_item' && e.entity_id).map(e => e.entity_id);
    if (needIds.length) {
      const { data: items, error: itemsErr } = await supabase.from('catalog_items').select('id, name, unit').in('id', needIds);
      if (itemsErr) errors.push('материалы: ' + itemsErr.message);
      (items || []).forEach(it => { catalogNames[it.id] = it; });
    }

    const dateStr = formatDateTime(entry.created_at);
    const timeRange = (entry.start_time || entry.end_time)
      ? `${formatTime(entry.start_time) || '—'} – ${formatTime(entry.end_time) || '—'}`
      : '';

    let html = `
      <div style="max-width:600px; margin:0 auto; padding:0 15px 100px 15px;">
        <div style="position:sticky; top:0; background:var(--bg); z-index:100; padding:10px 0; display:flex; align-items:center; border-bottom:1px solid var(--border); margin-bottom:15px;">
          <button onclick="window.renderDiary()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; padding:10px 15px; display:flex; align-items:center; gap:8px;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
            <span>Назад</span>
          </button>
        </div>

        ${errors.length ? `<div style="background:#3a1a1a; border:1px solid #ff453a; border-radius:8px; padding:10px; margin-bottom:15px; color:#ff9a94; font-size:12px;">Не удалось загрузить часть данных: ${escapeHtml(errors.join('; '))}</div>` : ''}

        <h2 style="color:var(--fg); margin:0 0 5px 0; font-size:22px;">${escapeHtml(dateStr)}</h2>
        ${entry.report_number ? `<div style="color:var(--accent); font-size:13px; font-weight:600; margin-bottom:15px;">№ ${escapeHtml(String(entry.report_number))}</div>` : ''}

        ${entry.text ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
          <div style="color:var(--fg-dim); font-size:12px; margin-bottom:5px;">Что сделано</div>
          <div style="color:var(--fg); font-size:15px; line-height:1.4; white-space:pre-wrap;">${escapeHtml(entry.text)}</div>
        </div>` : ''}

        <div style="display:flex; gap:15px; margin-bottom:15px; flex-wrap:wrap;">
          ${entry.hours ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); flex:1; min-width:120px;">
            <div style="color:var(--fg-dim); font-size:12px; margin-bottom:5px;">Часы</div>
            <div style="color:var(--accent); font-size:18px; font-weight:bold;">${escapeHtml(String(entry.hours))} ч.</div>
          </div>` : ''}
          ${timeRange ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); flex:1; min-width:120px;">
            <div style="color:var(--fg-dim); font-size:12px; margin-bottom:5px;">Время работ</div>
            <div style="color:var(--fg); font-size:18px; font-weight:bold;">${escapeHtml(timeRange)}</div>
          </div>` : ''}
        </div>

        ${entry.objects ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
          <div style="color:var(--fg-dim); font-size:12px; margin-bottom:5px;">Объект</div>
          <div style="color:var(--accent); font-size:15px; font-weight:bold;">${escapeHtml(entry.objects.name)}</div>
        </div>` : ''}

        ${entry.ref_subworks ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
          <div style="color:var(--fg-dim); font-size:12px; margin-bottom:5px;">Этап работ</div>
          <div style="color:var(--fg); font-size:15px;">${escapeHtml(entry.ref_subworks.name)}</div>
        </div>` : ''}

        ${entry.profiles ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
          <div style="color:var(--fg-dim); font-size:12px; margin-bottom:5px;">Автор записи</div>
          <div style="color:var(--fg); font-size:15px;">${escapeHtml(displayName(entry.profiles))}</div>
        </div>` : ''}

        ${workers.length ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
          <div style="color:var(--fg-dim); font-size:12px; margin-bottom:8px;">Кто выполнял</div>
          ${workers.map(w => `<div style="color:var(--fg); font-size:14px; padding:4px 0;">${escapeHtml(displayName(w.profiles))}</div>`).join('')}
        </div>` : ''}

        ${tasks.length ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
          <div style="color:var(--fg-dim); font-size:12px; margin-bottom:8px;">Связанные задачи</div>
          ${tasks.map(t => {
            const tk = t.tasks || {};
            const tid = Number(t.task_id || tk.id);
            const title = tk.title || (tid ? 'Задача #' + tid : 'Задача');
            const clickable = tid ? `cursor:pointer;" onclick="window.openTaskDetail(${tid})` : '';
            return `<div style="color:var(--accent); font-size:14px; font-weight:600; padding:6px 0; ${clickable}">${escapeHtml(title)}</div>`;
          }).join('')}
        </div>` : ''}

        ${events.length ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
          <div style="color:var(--fg-dim); font-size:12px; margin-bottom:8px;">События</div>
          ${events.map(ev => {
            let typeLabel = ev.event_type || '';
            if (ev.event_type === 'incident') typeLabel = 'Инцидент';
            else if (ev.event_type === 'need') typeLabel = 'Потребность';
            else if (ev.event_type === 'block') typeLabel = 'Блок';
            let extra = '';
            if (ev.event_type === 'need' && ev.entity_type === 'catalog_item' && catalogNames[ev.entity_id]) {
              const it = catalogNames[ev.entity_id];
              extra = `${it.name}${ev.quantity ? ' — ' + ev.quantity + (it.unit ? ' ' + it.unit : '') : ''}`;
            } else if (ev.quantity) {
              extra = String(ev.quantity);
            }
            const desc = [ev.description, extra].filter(Boolean).join(' — ');
            return `<div style="color:var(--fg); font-size:14px; padding:6px 0; border-bottom:1px solid var(--bg3);">
              <span style="color:var(--fg-dim); font-size:12px;">${escapeHtml(typeLabel)}</span>
              ${desc ? ' ' + escapeHtml(desc) : ''}
            </div>`;
          }).join('')}
        </div>` : ''}

        ${photos.length ? `<div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3); margin-bottom:15px;">
          <div style="color:var(--fg-dim); font-size:12px; margin-bottom:8px;">Фото (${photos.length})</div>
          <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px;">
            ${photos.map(ph => {
              if (!isValidUrl(ph.photo_url)) return `<div style="aspect-ratio:1; background:var(--bg3); border-radius:8px; display:flex; align-items:center; justify-content:center; color:var(--fg-dim); font-size:12px;">нет фото</div>`;
              return `<img src="${escapeHtml(ph.photo_url)}" style="width:100%; aspect-ratio:1; object-fit:cover; border-radius:8px; cursor:pointer;" onclick="window.openPhotoFullscreen('${escapeHtml(ph.photo_url)}')" onerror="this.style.opacity=0.3">`;
            }).join('')}
          </div>
        </div>` : ''}
      </div>
    `;

    container.innerHTML = html;
  } catch (err) {
    console.error('Ошибка загрузки записи журнала:', err);
    container.innerHTML = `<div style="color:red; padding:20px;">Ошибка: ${escapeHtml(err.message || 'не удалось загрузить запись')}</div>`;
  }
}

