
import { db } from '../api/supabase.js';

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
    const txt = textEl.value.trim();
    if(!txt) return alert('Введите текст');
    try {
      const { data: entryData, error: entryError } = await db.rpc('create_diary_entry', { p_object_id: null, p_text: txt }); if (entryError) throw entryError;
      alert('Сохранено');
    } catch(e) { alert('Ошибка: '+e.message); }
  };
}
window.openDictaphone = renderDictaphone;
