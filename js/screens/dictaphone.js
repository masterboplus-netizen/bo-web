
import { db } from '../api/supabase.js';
import { uuidv4, readOp, writePending, cleanupIfOwn, setStatus, canonicalJson } from '../api/idempotency.js';

export async function renderDictaphone() {
  const c = document.getElementById('app-content');
  c.innerHTML = `<div style="padding:20px;max-width:600px;margin:0 auto;">
    <button onclick="window.backToMenu()" style="background:transparent;border:none;color:var(--fg-dim);cursor:pointer;padding:10px 0;display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:15px;">← В меню</button>
<h2 style="color:var(--fg);margin-bottom:20px;">Диктофон</h2>
    <div id="dict-status" style="color:var(--fg-dim);margin-bottom:10px;">Нажмите «Записать»</div>
    <textarea id="dict-text" rows="6" placeholder="Текст записи (расшифровка)..." style="width:100%;padding:12px;border-radius:10px;border:1px solid var(--bg3);background:var(--bg2);color:var(--fg);box-sizing:border-box;"></textarea>
    <div style="display:flex;gap:10px;margin-top:10px;">
      <button id="dict-start" style="flex:1;padding:14px;background:var(--accent);color:#fff;border:none;border-radius:10px;cursor:pointer;">Записать</button>
      <button id="dict-save" style="flex:1;padding:14px;background:var(--bg3);color:var(--fg);border:none;border-radius:10px;cursor:pointer;">Сохранить</button>
    </div>
    
  </div>`;
  const status = document.getElementById('dict-status');
  const textEl = document.getElementById('dict-text');
  let rec = null, chunks = [];
  document.getElementById('dict-start').onclick = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      rec = new MediaRecorder(stream); chunks = [];
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = () => { status.textContent = 'Запись остановлена'; };
      rec.start(); status.textContent = 'Идёт запись...';
    } catch(e) { status.textContent = 'Ошибка записи: '+e.message; }
  };
  document.getElementById('dict-save').onclick = async () => {
    const btn = document.getElementById('dict-save');
    const DICT_OP_KEY = 'bo:dictaphone:op';
    const txt = textEl.value.trim();
    if (!txt) return alert('Введите текст');
    btn.disabled = true; btn.textContent = 'Сохранение...';
    try {
      const payload = { text: String(textEl.value ?? '').trim() };
      if (!payload.text) { alert('Введите текст'); return; }
      const payloadStr = canonicalJson(payload);

      const ro = readOp(DICT_OP_KEY);
      if (ro.corrupted) throw new Error('Сохранённая операция повреждена. Отправка остановлена.');
      if (ro.invalid) throw new Error('Сохранённая операция имеет неверный формат. Отправка остановлена.');
      let op = ro.op;

      if (op && (op.status === 'partial' || op.status === 'needs_review' || op.status === 'conflict')) {
        const isConflict = op.status === 'conflict';
        const okAbandon = confirm(
          (isConflict ? 'Сервер уже знает этот request_id с другими данными (конфликт идемпотентности).\n' : 'Незавершённая операция требует решения.\n') +
          'OK — явно отказаться и начать новую (возможно дублирование).\n' +
          'Отмена — оставить как есть (без отправки).'
        );
        if (!okAbandon) throw new Error('Отправка отменена: незавершённая операция требует решения.');
        const curAb = readOp(DICT_OP_KEY);
        if (curAb.op && curAb.op.request_id === op.request_id) cleanupIfOwn(DICT_OP_KEY, op.request_id);
        op = null;
      }

      let requestId, opAction;
      if (op && op.payload_str === payloadStr) {
        requestId = op.request_id; opAction = 'reuse';
      } else if (op && op.payload_str !== payloadStr) {
        const ok = confirm(
          'Есть незавершённая операция с ДРУГИМ текстом (возможно, она уже создала запись на сервере).\n' +
          'OK — отказаться от старой операции и начать новую.\n' +
          'Отмена — вернуться к прежнему тексту (без отправки).'
        );
        if (!ok) throw new Error('Отправка отменена: есть незавершённая операция с другим текстом.');
        const curCh = readOp(DICT_OP_KEY);
        if (curCh.op && curCh.op.request_id === op.request_id) cleanupIfOwn(DICT_OP_KEY, op.request_id);
        op = null; opAction = 'new';
      } else {
        opAction = 'new';
      }

      if (opAction === 'new') {
        requestId = uuidv4();
        writePending(DICT_OP_KEY, requestId, payloadStr);
      }

      const beforeRpc = readOp(DICT_OP_KEY);
      if (!beforeRpc.op || beforeRpc.op.request_id !== requestId || beforeRpc.op.payload_str !== payloadStr) {
        throw new Error('Операция изменена другой вкладкой. Отправка остановлена.');
      }

      const { data: rpcData, error: entryError } = await db.rpc('create_diary_entry', {
        p_object_id: null, p_text: payload.text, p_hours: null,
        p_subwork_id: null, p_start_time: null, p_end_time: null,
        p_request_id: requestId
      });

      if (entryError) {
        if (entryError.code === 'P0001' && /idempotency conflict/i.test(entryError.message || '')) {
          setStatus(DICT_OP_KEY, requestId, payloadStr, null, 'conflict', entryError.message || entryError);
          throw new Error('Конфликт идемпотентности: этот request_id уже связан с другими данными на сервере. Обычный повтор заблокирован; требуется явное решение.');
        }
        throw entryError;
      }
      if (!rpcData || typeof rpcData !== 'object' || !('replayed' in rpcData) || typeof rpcData.replayed !== 'boolean') {
        throw new Error('create_diary_entry: некорректный формат ответа (replayed не boolean)');
      }
      const entry = rpcData.entry;
      const replayed = rpcData.replayed;
      if (!entry || typeof entry !== 'object' || !entry.id) throw new Error('create_diary_entry: пустой/некорректный entry в ответе');

      if (replayed) {
        cleanupIfOwn(DICT_OP_KEY, requestId);
        alert('Запись уже была создана ранее (повтор). Новая запись не создавалась.');
        return;
      }

      cleanupIfOwn(DICT_OP_KEY, requestId);
      alert('Сохранено');
    } catch(e) { alert('Ошибка: '+e.message); }
    finally { btn.disabled = false; btn.textContent = 'Сохранить'; }
  };
}
window.openDictaphone = renderDictaphone;
