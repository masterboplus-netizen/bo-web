import { db } from '../../api/supabase.js';

function getVisualTwins(str) {
  const map = { 'а':'a','е':'e','о':'o','р':'p','с':'c','у':'y','х':'x','А':'A','Е':'E','О':'O','Р':'P','С':'C','У':'Y','Х':'X' };
  let twin = '';
  for (let i = 0; i < str.length; i++) { twin += map[str[i]] || str[i]; }
  return twin;
}

export async function executeActions(plan, context) {
  const results = [];
  const tenant_id = context.tenant_id || 1;
  const user_id = context.user_id || null;

  for (const action of plan.actions) {
    try {
      if (!action || !action.payload) continue;
      const tool = action.tool;

      if (tool === 'clarify') {
        results.push({ status: 'ok', message: action.payload.question || 'Уточните данные' });
      }
      else if (tool === 'chat') {
        results.push({ status: 'ok', message: action.payload.reply || 'Я вас слушаю!' });
      } 
      else if (tool === 'navigate') {
        const screen = action.payload.screen;
        const navMsg = (msg) => results.push({ status: 'ok', message: msg, is_navigation: true });
        if (window.hideAssistant) window.hideAssistant();
        if (screen === 'tasks' && window.openTasks) { window.openTasks(); navMsg('Открываю задачи'); }
        else if (screen === 'objects' && window.openObjects) { window.openObjects(); navMsg('Открываю объекты'); }
        else if (screen === 'finance' && window.openFinance) { window.openFinance(); navMsg('Открываю финансы'); }
        else if (screen === 'diary' && window.openDiary) { window.openDiary(); navMsg('Открываю дневник'); }
        else if (screen === 'calendar' && window.openCalendar) { window.openCalendar(); navMsg('Открываю календарь'); }
        else if (screen === 'photos' && window.openPhotos) { window.openPhotos(); navMsg('Открываю галерею'); }
        else if (screen === 'menu' && window.openMenu) { window.openMenu(); navMsg('Открываю меню'); }
        else { results.push({ status: 'ok', message: 'Пока не умею открывать этот экран' }); }
      }
      else if (tool === 'list_objects') {
        const { data: objects, error } = await db.from('objects').select('name').limit(10);
        if (error) throw error;
        if (!objects || objects.length === 0) { results.push({ status: 'ok', message: 'У вас пока нет объектов.' }); }
        else { results.push({ status: 'ok', message: `Ваши объекты: ${objects.map(o => o.name).join(', ')}` }); }
      }
      else if (tool === 'add_task') {
        const title = action.payload.title || 'Без названия';
        let object_id = action.payload.object_id || null;
        let objectName = action.payload.object_name || null;
        let objectConfidence = 1.0;

        // 1) Поиск по object_name в БД
        if (!object_id && action.payload.object_name) {
          const { data: obj } = await db.from('objects').select('id,name').eq('name', action.payload.object_name).limit(1);
          if (obj && obj.length > 0) { object_id = obj[0].id; objectName = obj[0].name; }
        }

        // 2) Если объекта ещё нет — пробуем ObjectContext (текст задачи + текущий контекст)
        if (!object_id && window.ObjectContext) {
          const resolved = await window.ObjectContext.resolveFromText(title);
          if (resolved && resolved.match) {
            object_id = resolved.match.id;
            objectName = resolved.match.name;
            objectConfidence = resolved.confidence;
          }
        }
        if (!object_id && window.ObjectContext) {
          const cur = window.ObjectContext.getCurrent();
          if (cur) { object_id = cur.id; objectName = cur.name; objectConfidence = 0.6; }
        }
        // Контекст: материалы и инструменты по работе (work_id)
        let materials = [];
        let tools = [];
        if (action.payload.work_id) {
          try {
            const { data: mats } = await db.from('work_materials')
              .select('catalog_items(name)')
              .eq('work_id', action.payload.work_id);
            materials = (mats || []).map(m => m.catalog_items?.name).filter(Boolean);
            const { data: tls } = await db.from('work_tools')
              .select('ref_tools(name)')
              .eq('work_id', action.payload.work_id);
            tools = (tls || []).map(t => t.ref_tools?.name).filter(Boolean);
          } catch(e) { console.warn('context load error', e); }
        }
        // Если объект не найден — возвращаем clarify_object (выбор объекта или "без объекта")
        if (!object_id && !action.payload.confirm) {
          const ctx = [];
          if (materials.length) ctx.push('материалы: ' + materials.join(', '));
          if (tools.length) ctx.push('инструменты: ' + tools.join(', '));
          const ctxStr = ctx.length ? ' (' + ctx.join('; ') + ')' : '';
          const available = window.ObjectContext ? await window.ObjectContext.getAvailable() : [];
          results.push({
            status: 'pending',
            type: 'clarify_object',
            original_tool: 'add_task',
            title,
            materials,
            tools,
            options: available.slice(0, 5),
            message: `К какому объекту привязать задачу «${title}»${ctxStr}?`
          });
          continue;
        }
        const { data: inserted, error } = await db.from('tasks').insert([{
          title: title,
          status: 'open',
          priority: action.payload.priority || 'medium',
          tenant_id: tenant_id,
          object_id: object_id,
          stage_id: action.payload.stage_id || null,
          work_id: action.payload.work_id || null,
          domain: action.payload.domain || null,
          action_type: action.payload.action_type || null
        }]).select().single();
        if (error) throw error;
        results.push({ status: 'ok', message: `Задача создана: ${title}${objectName ? ' (объект: ' + objectName + ')' : ''}` });
      } 
      else if (tool === 'add_expense') {
        let object_id = null;
        if (action.payload.object_name) {
          const { data: obj } = await db.from('objects').select('id').eq('name', action.payload.object_name).limit(1);
          if (obj && obj.length > 0) object_id = obj[0].id;
        }
        await db.from('finance').insert([{ amount: action.payload.amount || 0, category: action.payload.category || 'Прочее', type: 'expense', date: new Date().toISOString(), tenant_id: tenant_id, object_id: object_id }]);
        results.push({ status: 'ok', message: `Расход добавлен: ${action.payload.amount}` });
      }
      else if (tool === 'delete_object') {
        // Игнорируем любой входящий ID, ищем ТОЛЬКО по названию
        const name = (action.payload.name || action.payload.object_name || '').trim();
        // Игнорируем любые ID, пришедшие от нейросети (например, '1')
        delete action.payload.id;
        delete action.payload.object_id;
        if (!name) {
          results.push({ status: 'error', message: 'Не указано название объекта для удаления' });
        } else {
          let existing = [];
          const { data: exactMatch, error: err1 } = await db.from('objects').select('id, name').eq('created_by', user_id).ilike('name', name).limit(1);
          if (err1) throw err1;
          existing = exactMatch || [];
          
          if (existing.length === 0) {
            const twin = getVisualTwins(name);
            if (twin !== name) {
              const { data: twinMatch, error: err2 } = await db.from('objects').select('id, name').eq('created_by', user_id).ilike('name', twin).limit(1);
              if (err2) throw err2;
              existing = twinMatch || [];
            }
          }

          if (existing && existing.length > 0) {
            if (!action.payload.confirm) {
              results.push({ status: 'pending', type: 'delete_object', name: existing[0].name, message: 'Требуется подтверждение' });
              continue;
            }
            const obj = existing[0];
            const { error: delErr } = await db.from('objects').delete().eq('id', obj.id);
            if (delErr) throw delErr;
            results.push({ status: 'ok', message: `Объект "${obj.name}" удален.` });
          } else {
            results.push({ status: 'error', message: `Объект "${name}" не найден.` });
          }
        }
      }
      else if (tool === 'create_object') {
        const name = (action.payload.name || 'Новый объект').trim();
        let existing = [];
        const { data: exactMatch, error: err1 } = await db.from('objects').select('id, name').eq('created_by', user_id).ilike('name', name).limit(1);
        if (err1) throw err1;
        existing = exactMatch || [];
        
        if (existing.length === 0) {
          const twin = getVisualTwins(name);
          if (twin !== name) {
            const { data: twinMatch, error: err2 } = await db.from('objects').select('id, name').eq('created_by', user_id).ilike('name', twin).limit(1);
            if (err2) throw err2;
            existing = twinMatch || [];
          }
        }

        if (existing && existing.length > 0) {
          results.push({ status: 'ok', message: `Объект "${existing[0].name}" уже есть. Выбери вариант ниже или напиши другое название.`, duplicate: true, original_name: existing[0].name });
        } else {
          const { error: insErr } = await db.from('objects').insert([{ name: name, tenant_id, created_by: user_id }]);
          if (insErr) throw insErr;
          results.push({ status: 'ok', message: `Объект создан: ${name}` });
        }
      }
      else if (tool === 'queue') {
        const q = JSON.parse(localStorage.getItem('bo_offline_queue') || '[]');
        q.push({ text: action.payload.text || '', ts: Date.now(), context });
        localStorage.setItem('bo_offline_queue', JSON.stringify(q));
        results.push({ status: 'ok', message: 'Нет связи. Действие сохранено в очередь (' + q.length + '). Будет выполнено, когда появится интернет.' });
      }
      else { results.push({ status: 'error', message: `Инструмент ${tool} пока не подключен` }); }
    } catch (error) { results.push({ status: 'error', message: error.message }); }
  }

  return { status: 'completed', results };
}
