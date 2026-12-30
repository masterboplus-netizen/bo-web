// js/modals/diary_create_form.js
// HTML-шаблон формы новой дневниковой записи. Чистая функция рендера.

export function renderDiaryCreateHtml({ getTodayDateString, getCurrentTimeString, objectOptions, workOptions, subworkOptions, materialOptions, workersHtml, renderWorksBlock, renderIncidentsBlock, renderNeedsBlock, renderBlocksBlock, renderPhotosBlock }) {
    return `
        <div style="padding: 15px 15px 100px 15px; max-width: 600px; margin: 0 auto;">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:15px;">
                <button onclick="window.openDiary()" style="background:none; border:none; color:var(--fg-dim); font-size:20px; cursor:pointer; padding:0;">←</button>
                <h2 style="margin:0; font-size:20px; color:var(--fg);">Новая запись</h2>
            </div>

            <div style="background:var(--bg2); border-radius:12px; padding:15px; border:1px solid var(--bg3);">
                
                <div style="display:flex; gap:10px; margin-bottom:12px;">
                    <div style="flex:1;" onclick="window.openDateModal(document.getElementById('d-date').value, (val) => { document.getElementById('d-date').value = val; document.getElementById('date-btn').innerText = val; })">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Дата</label>
                        <input type="hidden" id="d-date" value="${getTodayDateString()}">
                        <div id="date-btn" onclick="window.openDateModal(document.getElementById('d-date').value, (val) => { document.getElementById('d-date').value = val; document.getElementById('date-btn').innerText = val; })" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; cursor:pointer; box-sizing:border-box;">${getTodayDateString()}</div>
                    </div>
                    <div style="flex:1;" onclick="window.openTimeModal(document.getElementById('d-time').value, (val) => { document.getElementById('d-time').value = val; document.getElementById('time-btn').innerText = val; })">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Время</label>
                        <input type="hidden" id="d-time" value="${getCurrentTimeString()}">
                        <div id="time-btn" onclick="window.openTimeModal(document.getElementById('d-time').value, (val) => { document.getElementById('d-time').value = val; document.getElementById('time-btn').innerText = val; })" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; cursor:pointer; box-sizing:border-box;">${getCurrentTimeString()}</div>
                    </div>
                </div>

                <div style="margin-bottom:12px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Этап работы</label>
                    <select id="d-subwork" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px;">${subworkOptions}</select>
                </div>

                <div style="margin-bottom:12px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Объект</label>
                    <select id="d-object" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; -webkit-appearance:none; appearance:none; font-family: inherit;">${objectOptions}</select>
                </div>

                

                <div style="display:flex; gap:10px; margin-bottom:12px;">
                    <div style="flex:1;">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Начало работ</label>
                        <div id="start-btn" onclick="window.openTimeModal(document.getElementById('d-start-time').value || '09:00', (val) => { document.getElementById('d-start-time').value = val; this.innerText = val; })" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; cursor:pointer; box-sizing:border-box;">09:00</div>
                        <input type="hidden" id="d-start-time" value="09:00">
                    </div>
                    <div style="flex:1;">
                        <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Окончание работ</label>
                        <div id="end-btn" onclick="window.openTimeModal(document.getElementById('d-end-time').value || '18:00', (val) => { document.getElementById('d-end-time').value = val; this.innerText = val; })" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; cursor:pointer; box-sizing:border-box;">18:00</div>
                        <input type="hidden" id="d-end-time" value="18:00">
                    </div>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Часы (если не считаете по времени)</label>
                    <input id="d-hours" type="number" step="0.5" placeholder="0" style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; box-sizing:border-box;">
                </div>

                ${renderWorksBlock(workOptions)}
                ${renderIncidentsBlock()}
                ${renderNeedsBlock()}
                ${renderBlocksBlock()}
                ${renderPhotosBlock()}

                <div style="margin-bottom:20px;">
                </div>

                <div style="margin-bottom:15px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Комментарий (необязательно)</label>
                    <input id="d-comment" type="text" placeholder="Например: Стена была кривая..." style="width:100%; padding:12px; border-radius:8px; border:1px solid var(--bg3); background:var(--bg3); color:var(--fg); font-size:15px; box-sizing:border-box;">
                </div>
                
                <div style="margin-bottom:20px;">
                    <label style="font-size:13px; color:var(--fg-dim); margin-bottom:5px; display:block;">Кто выполнял</label>
                    <div style="background:var(--bg3); padding:12px; border-radius:8px; max-height:120px; overflow-y:auto;">${workersHtml}</div>
                </div>
                
                <button id="d-save-btn" style="width:100%; padding:16px; background:var(--accent); color:white; border:none; border-radius:10px; font-size:16px; font-weight:600; cursor:pointer;">Сохранить</button>
            </div>
        </div>
    `;
}
