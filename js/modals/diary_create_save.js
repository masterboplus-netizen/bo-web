// js/modals/diary_create_save.js — логика сохранения дневниковой записи (идемпотентность, RPC, дочерние, partial/needs_review/conflict, финализация).
import {
    uuidv4, toFiniteOrNull, normalizeText, normalizeWorkId, canonicalJson,
    readOp, writePending, cleanupIfOwn, setStatus,
    writeSteps, markElement, recalcAggregate, OP_VERSION
} from '../api/idempotency.js';

function normalizeDiaryPayload(p) {
    return {
        object_id: p.object_id ? String(p.object_id) : null,
        text: normalizeText(p.text),
        hours: toFiniteOrNull(p.hours),
        subwork_id: (p.subwork_id === '' || p.subwork_id === null || p.subwork_id === undefined) ? null : String(p.subwork_id),
        start_time: p.start_time ? String(p.start_time) : null,
        end_time: p.end_time ? String(p.end_time) : null
    };
}
function serializeParentPayload(p) { return canonicalJson(normalizeDiaryPayload(p)); }

function normalizeWorks(works) {
    const result = [];
    for (const w of (works || [])) {
        const workId = normalizeWorkId(w.work_id);
        if (workId === null) continue;
        result.push({
            work_id: workId,
            name: w.name ? String(w.name) : 'Задача по работе',
            qty: toFiniteOrNull(w.qty),
            unit: (w.unit === '' || w.unit === null || w.unit === undefined) ? null : String(w.unit)
        });
    }
    return result;
}
function normalizeIncidents(list) {
    return (list || []).map(i => ({ description: normalizeText(i.description) }));
}
function normalizeNeeds(list) {
    return (list || []).map(n => ({
        catalog_item_id: (n.catalog_item_id === '' || n.catalog_item_id === null || n.catalog_item_id === undefined) ? null : String(n.catalog_item_id),
        quantity: toFiniteOrNull(n.quantity)
    }));
}
function normalizeBlocks(list) {
    return (list || []).map(b => ({ description: normalizeText(b.description) }));
}
function normalizeWorkersList(list) {
    return (list || []).map(w => String(w)).sort();
}
function normalizePhotosMeta(files) {
    return (files || []).map(f => ({
        name: String(f.name),
        size: Number.isFinite(Number(f.size)) ? Number(f.size) : 0,
        type: String(f.type || ''),
        lastModified: Number.isFinite(Number(f.lastModified)) ? Number(f.lastModified) : 0
    }));
}
function serializeOperation(parentPayload, nWorks, nIncidents, nNeeds, nBlocks, nWorkers, nPhotos) {
    return canonicalJson({
        parent: normalizeDiaryPayload(parentPayload),
        works: nWorks,
        incidents: nIncidents,
        needs: nNeeds,
        blocks: nBlocks,
        workers: nWorkers,
        photos: nPhotos
    });
}

function _journalMark(DIARY_OP_KEY, requestId, group, idx, field, value) {
    const cur = readOp(DIARY_OP_KEY, { allowLegacy: false });
    if (!cur.op || cur.op.request_id !== requestId) {
        throw new Error('journalMark: журнал операции не найден/сменился (' + group + '.' + field + ')');
    }
    return markElement(DIARY_OP_KEY, cur.op, group, idx, field, value);
}

function _journalWrite(DIARY_OP_KEY, requestId, mutate) {
    const cur = readOp(DIARY_OP_KEY, { allowLegacy: false });
    if (!cur.op || cur.op.request_id !== requestId) {
        throw new Error('journalWrite: журнал операции не найден/сменился');
    }
    const next = JSON.parse(JSON.stringify(cur.op));
    mutate(next);
    return writeSteps(DIARY_OP_KEY, next);
}

function buildInitialJournal(requestId, parentPayload, parentPayloadStr, operationPayloadStr,
                             nWorks, nIncidents, nNeeds, nBlocks, nWorkers, nPhotos) {
    const works = nWorks.map((w, i) => ({
        work_idx: i, work_id: w.work_id, phase: 'search', status: 'pending', task_id: null
    }));
    const task_progress = nWorks.map((w, i) => ({
        progress_id: uuidv4(), work_idx: i, task_id: null, status: 'pending'
    }));
    const workers = nWorkers.map((wId, i) => ({ idx: i, worker_id: wId, status: 'pending' }));
    const events = [];
    nIncidents.forEach((x, i) => events.push({ event_id: uuidv4(), kind: 'incident', idx: i, status: 'pending' }));
    nNeeds.forEach((x, i) => events.push({ event_id: uuidv4(), kind: 'need', idx: i, status: 'pending' }));
    nBlocks.forEach((x, i) => events.push({ event_id: uuidv4(), kind: 'block', idx: i, status: 'pending' }));
    const photos = nPhotos.map((f, i) => ({
        photo_id: uuidv4(), file_idx: i, name: f.name, upload_status: 'pending', row_status: 'pending', storage_path: null
    }));
    const steps_meta = { tasks: works, diary_tasks: [], task_progress, workers, events, photos };
    const stable_ids = {
        events: events.map(e => e.event_id),
        photos: photos.map(p => p.photo_id),
        progress: task_progress.map(p => p.progress_id)
    };
    const normalized_snapshot = {
        parent: normalizeDiaryPayload(parentPayload),
        works: nWorks, incidents: nIncidents, needs: nNeeds, blocks: nBlocks, workers: nWorkers, photos: nPhotos
    };
    const agg = recalcAggregate(steps_meta);
    return {
        version: OP_VERSION, request_id: requestId, payload_str: parentPayloadStr,
        operation_payload_str: operationPayloadStr, status: 'pending',
        created_at: new Date().toISOString(), entry_id: null,
        stable_ids, normalized_snapshot, steps_meta,
        steps: { parent: 'pending', ...agg }
    };
}

export async function saveDiaryCreate(ctx) {
    const { supabase, getCurrentUser, works, incidents, needs, blocks, selectedFiles,
            objectId, text, hours, subworkId, startTime, endTime, createdAt, btn } = ctx;

        if (!text && works.length === 0 && incidents.length === 0 && needs.length === 0 && blocks.length === 0) {
            return alert('Заполните хотя бы одно поле');
        }

        let _entry = null;
        let _requestId = null;
        let _parentPayloadStr = '';
        let _operationPayloadStr = '';
        let _rpcDone = false;
        let _childrenStarted = false;
        let _childrenDone = false;
        let _replayed = false;

        btn.disabled = true; btn.textContent = 'Сохранение...';

        try {
            const user = await getCurrentUser();
            if (!user) throw new Error('Вы не авторизованы');

            const DIARY_OP_KEY = 'bo:diary_create:op';
            const normalizedHours = toFiniteOrNull(hours);
            const parentPayload = normalizeDiaryPayload({
                object_id: objectId || null,
                text: text,
                hours: normalizedHours,
                subwork_id: subworkId || null,
                start_time: startTime || null,
                end_time: endTime || null
            });
            const parentPayloadStr = serializeParentPayload(parentPayload);

            const selectedWorkersList = Array.from(document.querySelectorAll('.worker-checkbox:checked')).map(cb => cb.value);
            const normalizedWorks = normalizeWorks(works);
            const normalizedIncidents = normalizeIncidents(incidents);
            const normalizedNeeds = normalizeNeeds(needs);
            const normalizedBlocks = normalizeBlocks(blocks);
            const normalizedWorkers = normalizeWorkersList(selectedWorkersList);
            alert('[dbg] start w=' + normalizedWorkers.length + ' p=' + (Array.isArray(selectedFiles) ? selectedFiles.length : 'n/a') + ' wk=' + normalizedWorks.length);

            const normalizedPhotos = normalizePhotosMeta(selectedFiles);

            const operationPayloadStr = serializeOperation(
                parentPayload, normalizedWorks, normalizedIncidents, normalizedNeeds,
                normalizedBlocks, normalizedWorkers, normalizedPhotos
            );
            _parentPayloadStr = parentPayloadStr;
            _operationPayloadStr = operationPayloadStr;

            const ro = readOp(DIARY_OP_KEY);
            if (ro.corrupted) throw new Error('Сохранённая операция повреждена. Отправка остановлена.');
            if (ro.invalid) throw new Error('Сохранённая операция имеет неверный формат. Отправка остановлена.');
            let op = ro.op;

            if (op && (op.status === 'partial' || op.status === 'needs_review' || op.status === 'conflict')) {
                const isReview = op.status === 'needs_review';
                const isConflict = op.status === 'conflict';
                const okAbandon = confirm(
                    (isConflict
                        ? 'Сервер уже знает этот request_id с другими данными (конфликт идемпотентности).\n'
                        : isReview
                            ? 'Предыдущая запись уже создана ранее (повтор). Наличие связанных данных не подтверждено.\n'
                            : 'Предыдущая запись создана, но связанные данные сохранены не полностью.\n') +
                    'Обычное повторное сохранение недоступно.\n' +
                    'OK — явно отказаться от незавершённой операции и начать новую (возможно дублирование).\n' +
                    'Отмена — оставить как есть (без отправки).'
                );
                if (!okAbandon) throw new Error('Отправка отменена: незавершённая операция требует решения (повторное сохранение заблокировано).');
                const curAb = readOp(DIARY_OP_KEY);
                if (curAb.op && curAb.op.request_id === op.request_id) cleanupIfOwn(DIARY_OP_KEY, op.request_id);
                op = null;
            }

            let requestId;
            let opAction;
            if (op && op.operation_payload_str === operationPayloadStr && op.payload_str === parentPayloadStr) {
                requestId = op.request_id; opAction = 'reuse';
            } else if (op && (op.operation_payload_str !== operationPayloadStr || op.payload_str !== parentPayloadStr)) {
                const ok = confirm(
                    'Есть незавершённая операция с ДРУГИМИ данными (возможно, она уже создала запись на сервере).\n' +
                    'OK — явно отказаться от старой операции и начать новую.\n' +
                    'Отмена — вернуться к прежним данным (без отправки).'
                );
                if (!ok) throw new Error('Отправка отменена: есть незавершённая операция с другими данными.');
                const curCh = readOp(DIARY_OP_KEY);
                if (curCh.op && curCh.op.request_id === op.request_id) cleanupIfOwn(DIARY_OP_KEY, op.request_id);
                op = null; opAction = 'new';
            } else {
                opAction = 'new';
            }

            if (opAction === 'new') {
                requestId = uuidv4();
                const initialOp = buildInitialJournal(
                    requestId, parentPayload, parentPayloadStr, operationPayloadStr,
                    normalizedWorks, normalizedIncidents, normalizedNeeds, normalizedBlocks,
                    normalizedWorkers, normalizedPhotos
                );
                try {
                    writeSteps(DIARY_OP_KEY, initialOp, { initial: true });
                    alert('[dbg] initial ok');
                } catch (eInit) {
                    alert('[dbg] initial FAIL: ' + (eInit && eInit.message ? eInit.message : eInit));
                    throw eInit;
                }
            }
            _requestId = requestId;

            const beforeRpc = readOp(DIARY_OP_KEY);
            if (!beforeRpc.op ||
                beforeRpc.op.request_id !== requestId ||
                beforeRpc.op.payload_str !== parentPayloadStr ||
                beforeRpc.op.operation_payload_str !== operationPayloadStr) {
                throw new Error('Операция изменена другой вкладкой. Отправка остановлена.');
            }

            const { data: rpcData, error: entryError } = await supabase
                .rpc('create_diary_entry', {
                    p_object_id: parentPayload.object_id,
                    p_text: parentPayload.text,
                    p_hours: parentPayload.hours,
                    p_subwork_id: parentPayload.subwork_id,
                    p_start_time: parentPayload.start_time,
                    p_end_time: parentPayload.end_time,
                    p_request_id: requestId
                });

            if (entryError) {
                if (entryError.code === 'P0001' && /idempotency conflict/i.test(entryError.message || '')) {
                    setStatus(DIARY_OP_KEY, requestId, parentPayloadStr, operationPayloadStr, 'conflict', entryError.message || entryError);
                    throw new Error('Конфликт идемпотентности: этот request_id уже связан с другими данными на сервере. Обычный повтор заблокирован; требуется явное решение.');
                }
                throw entryError;
            }
            if (!rpcData || typeof rpcData !== 'object' || !('replayed' in rpcData) || typeof rpcData.replayed !== 'boolean') {
                throw new Error('create_diary_entry: некорректный формат ответа (replayed не boolean)');
            }
            const entry = rpcData.entry;
            const replayed = rpcData.replayed;
            if (!entry || typeof entry !== 'object' || !entry.id) {
                throw new Error('create_diary_entry: пустой/некорректный entry в ответе');
            }

            _entry = entry;
            _rpcDone = true;
            _replayed = replayed;
            alert('[dbg] rpc ok replayed=' + replayed + ' entry=' + (entry && entry.id ? 'yes' : 'no'));

            const curAfterRpc = readOp(DIARY_OP_KEY, { allowLegacy: false });
            if (curAfterRpc.op && curAfterRpc.op.request_id === requestId) {
                const opAfterRpc = JSON.parse(JSON.stringify(curAfterRpc.op));
                opAfterRpc.steps = { ...opAfterRpc.steps, parent: 'done' };
                if (!replayed) opAfterRpc.entry_id = entry.id;
                try {
                    writeSteps(DIARY_OP_KEY, opAfterRpc);
                    alert('[dbg] parent done ok');
                } catch (ePar) {
                    alert('[dbg] parent FAIL: ' + (ePar && ePar.message ? ePar.message : ePar));
                    throw ePar;
                }
            }

            if (replayed) {
                const statusSaved = setStatus(DIARY_OP_KEY, requestId, parentPayloadStr, operationPayloadStr, 'needs_review', null);
                alert(statusSaved
                    ? 'Запись уже была создана ранее (повтор). Связанные данные этим повтором не создавались и требуют проверки.'
                    : 'Запись уже была создана ранее (повтор). Внимание: не удалось сохранить локальный статус (needs_review). Не закрывайте вкладку; при следующем сохранении повторится проверка.');
                try {
                    if (typeof window.renderDiary === 'function') window.renderDiary();
                    else if (typeof window.openDiary === 'function') window.openDiary();
                } catch (eRender) { console.error(eRender); }
                return;
            }

            alert('[dbg] branches: works=' + normalizedWorks.length + ' workers=' + normalizedWorkers.length + ' events=' + (normalizedIncidents.length + normalizedNeeds.length + normalizedBlocks.length) + ' photos=' + selectedFiles.length);
            if (normalizedWorks.length > 0) {
                for (const w of normalizedWorks) {
                    _childrenStarted = true;
                    const workId = w.work_id;
                    let { data: existingTask, error: existingErr } = await supabase.from('tasks')
                        .select('id')
                        .eq('work_id', workId)
                        .eq('object_id', objectId)
                        .limit(1)
                        .maybeSingle();
                    if (existingErr) throw existingErr;
                    let taskId = existingTask?.id;
                    if (!taskId) {
                        const { data: createdTask, error: taskInsertErr } = await supabase.from('tasks').insert([{
                            object_id: objectId || null,
                            work_id: workId,
                            title: w.name,
                            status: 'new',
                            domain: 'work',
                            source: 'diary'
                        }]).select().single();
                        if (taskInsertErr) throw taskInsertErr;
                        if (!createdTask || !createdTask.id) throw new Error('tasks.insert: пустой id созданной задачи');
                        taskId = createdTask.id;
                    }
                    if (taskId) {
                        const _wIdx = normalizedWorks.indexOf(w);
                        // атомарно: task_id + status done + phase done одним writeSteps
                        if (_wIdx >= 0) {
                            _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                                const _t = next.steps_meta.tasks.find(t => t.work_idx === _wIdx);
                                if (_t) {
                                    _t.task_id = Number(taskId);
                                    _t.status = 'done';
                                    _t.phase = 'done';
                                }
                            });
                        }
                        const { data: dtData, error: dtErr } = await supabase.from('diary_tasks')
                            .insert([{ diary_id: entry.id, task_id: taskId }]).select().single();
                        if (dtErr) throw dtErr;
                        _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                            if (!Array.isArray(next.steps_meta.diary_tasks)) next.steps_meta.diary_tasks = [];
                            const _i = next.steps_meta.diary_tasks.length;
                            next.steps_meta.diary_tasks.push({
                                diary_task_key: _i,
                                diary_task_id: (dtData && dtData.id) ? dtData.id : null,
                                task_id: Number(taskId),
                                status: 'done'
                            });
                        });
                        // task_progress: передаём стабильный progress_id из журнала
                        const _curTp = readOp(DIARY_OP_KEY, { allowLegacy: false });
                        let _progressId = null;
                        if (_curTp.op && _wIdx >= 0) {
                            const _tp = _curTp.op.steps_meta.task_progress.find(p => p.work_idx === _wIdx);
                            if (_tp && _tp.progress_id) _progressId = _tp.progress_id;
                        }
                        const { error: tpErr } = await supabase.from('task_progress').insert([{
                            ...(_progressId ? { progress_id: _progressId } : {}),
                            task_id: taskId,
                            user_id: user.id,
                            work_date: createdAt,
                            hours: normalizedHours,
                            qty: w.qty,
                            unit: w.unit ?? null,
                            description: parentPayload.text || null,
                            raw_text: parentPayload.text || null,
                            source: 'diary'
                        }]);
                        if (tpErr) throw tpErr;
                        if (_wIdx >= 0) {
                            _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                                const _tp = next.steps_meta.task_progress.find(p => p.work_idx === _wIdx);
                                if (_tp && _tp.task_id == null) _tp.task_id = Number(taskId);
                                if (_tp) _tp.status = 'done';
                            });
                        }
                    }
                }
            }

            if (normalizedWorkers.length > 0) {
                _childrenStarted = true;
                for (const wId of normalizedWorkers) {
                    const { error: wErr } = await supabase.from('diary_workers')
                        .insert([{ diary_id: entry.id, worker_id: wId }]);
                    if (wErr) {
                        // фиксируем unknown по конкретному worker_id
                        _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                            const _w = next.steps_meta.workers.find(x => String(x.worker_id) === String(wId));
                            if (_w) _w.status = 'unknown';
                        });
                        throw wErr;
                    }
                    _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                        const _w = next.steps_meta.workers.find(x => String(x.worker_id) === String(wId));
                        if (_w) _w.status = 'done';
                    });
                }
            }

            const events = [];
            const _curEv = readOp(DIARY_OP_KEY, { allowLegacy: false });
            const _evStable = (_curEv.op && _curEv.op.steps_meta && Array.isArray(_curEv.op.steps_meta.events))
                ? _curEv.op.steps_meta.events : [];
            let _evPos = 0;
            normalizedIncidents.forEach(i => {
                const _id = _evStable[_evPos] && _evStable[_evPos].event_id;
                _evPos++;
                events.push({ diary_id: entry.id, event_type: 'incident', description: i.description, ...(_id ? { event_id: _id } : {}) });
            });
            normalizedNeeds.forEach(n => {
                const _id = _evStable[_evPos] && _evStable[_evPos].event_id;
                _evPos++;
                events.push({ diary_id: entry.id, event_type: 'need', entity_type: 'catalog_item', entity_id: n.catalog_item_id, quantity: n.quantity, ...(_id ? { event_id: _id } : {}) });
            });
            normalizedBlocks.forEach(b => {
                const _id = _evStable[_evPos] && _evStable[_evPos].event_id;
                _evPos++;
                events.push({ diary_id: entry.id, event_type: 'block', description: b.description, ...(_id ? { event_id: _id } : {}) });
            });

            if (events.length > 0) {
                _childrenStarted = true;
                for (const ev of events) {
                    const { error: evErr } = await supabase.from('diary_events').insert([ev]);
                    if (evErr) {
                        const _evId = ev.event_id;
                        _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                            const _e = next.steps_meta.events.find(x => _evId ? x.event_id === _evId : false);
                            if (_e) _e.status = 'unknown';
                            else {
                                // fallback: помечаем unknown первый pending
                                const _p = next.steps_meta.events.find(x => x.status === 'pending');
                                if (_p) _p.status = 'unknown';
                            }
                        });
                        throw evErr;
                    }
                    const _evId = ev.event_id;
                    _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                        const _e = next.steps_meta.events.find(x => _evId ? x.event_id === _evId : false);
                        if (_e) _e.status = 'done';
                        else {
                            const _p = next.steps_meta.events.find(x => x.status === 'pending');
                            if (_p) _p.status = 'done';
                        }
                    });
                }
            }

            if (selectedFiles.length > 0) {
                _childrenStarted = true;
                const _curPh = readOp(DIARY_OP_KEY, { allowLegacy: false });
                const _phStable = (_curPh.op && _curPh.op.steps_meta && Array.isArray(_curPh.op.steps_meta.photos))
                    ? _curPh.op.steps_meta.photos : [];
                let _phIdx = 0;
                for (const file of selectedFiles) {
                    const _pid = _phStable[_phIdx] && _phStable[_phIdx].photo_id;
                    // стабильное имя на основе photo_id (повтор не плодит сирот)
                    const _safeName = file.name.replace(/\s/g, '_');
                    const fileName = _pid ? `diary_${entry.id}_${_pid}_${_safeName}` : `diary_${entry.id}_${Date.now()}_${_safeName}`;
                    // фиксируем storage_path ДО upload (безопасный повтор)
                    _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                        const _p = next.steps_meta.photos[_phIdx];
                        if (_p && (_p.storage_path === null || _p.storage_path === undefined)) _p.storage_path = fileName;
                    });
                    // без upsert: проверяем существующий объект перед повторной загрузкой
                    let _exists = false;
                    let _listCheckFailed = false;
                    try {
                        const _list = await supabase.storage.from('photos').list('', { search: fileName, limit: 1 });
                        if (!_list || _list.error || !Array.isArray(_list.data)) {
                            _listCheckFailed = true;
                        } else if (_list.data.some(x => x && x.name === fileName)) {
                            _exists = true;
                        }
                    } catch (eList) {
                        _listCheckFailed = true;
                        console.error('storage list failed', eList);
                    }
                    if (_listCheckFailed) {
                        // достоверно проверить наличие нельзя: не загружаем повторно, фиксируем unknown и останавливаемся
                        _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                            const _p = next.steps_meta.photos[_phIdx];
                            if (_p) _p.upload_status = 'unknown';
                        });
                        throw new Error('Storage: не удалось проверить наличие объекта — повторная загрузка остановлена');
                    }
                    if (_exists) {
                        // объект уже есть: фиксируем наличие до перехода к diary_photos
                        _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                            const _p = next.steps_meta.photos[_phIdx];
                            if (_p) _p.upload_status = 'done';
                        });
                    } else {
                        const { error: uploadError } = await supabase.storage.from('photos').upload(fileName, file);
                        if (uploadError) {
                            _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                                const _p = next.steps_meta.photos[_phIdx];
                                if (_p) _p.upload_status = 'unknown';
                            });
                            throw uploadError;
                        }
                        // upload подтверждён — фиксируем done сразу, до getPublicUrl
                        _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                            const _p = next.steps_meta.photos[_phIdx];
                            if (_p) _p.upload_status = 'done';
                        });
                    }
                    const { data: urlData, error: urlErr } = supabase.storage.from('photos').getPublicUrl(fileName);
                    if (urlErr || !urlData || !urlData.publicUrl) {
                        _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                            const _p = next.steps_meta.photos[_phIdx];
                            if (_p) _p.row_status = 'unknown';
                        });
                        throw new Error('getPublicUrl: пустой результат');
                    }
                    const { error: phErr } = await supabase.from('diary_photos').insert([{
                        diary_id: entry.id,
                        photo_url: urlData.publicUrl,
                        ...(_pid ? { photo_id: _pid } : {})
                    }]);
                    if (phErr) {
                        _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                            const _p = next.steps_meta.photos[_phIdx];
                            if (_p) { _p.row_status = 'unknown'; }
                        });
                        throw phErr;
                    }
                    _journalWrite(DIARY_OP_KEY, requestId, (next) => {
                        const _p = next.steps_meta.photos[_phIdx];
                        if (_p) { _p.row_status = 'done'; }
                    });
                    _phIdx++;
                }
            }
            _childrenDone = true;

            cleanupIfOwn(DIARY_OP_KEY, _requestId);
            try {
                if (typeof window.renderDiary === 'function') window.renderDiary();
                else if (typeof window.openDiary === 'function') window.openDiary();
            } catch (eRender) { console.error(eRender); }

        } catch (err) {
            console.error(err);
            alert('[dbg] catch: ' + (err && err.message ? err.message : err));
            if (!_rpcDone) {
                alert('Ошибка: ' + err.message);
                return;
            }
            if (_rpcDone && !_replayed && _childrenStarted && !_childrenDone) {
                setStatus(DIARY_OP_KEY, _requestId, _parentPayloadStr, _operationPayloadStr, 'partial', err.message || err);
                alert('Запись создана, но связанные данные сохранены не полностью. Автоматическое восстановление будет реализовано отдельным этапом (2Б.5).');
                try {
                    if (typeof window.renderDiary === 'function') window.renderDiary();
                    else if (typeof window.openDiary === 'function') window.openDiary();
                } catch (eRender) { console.error(eRender); }
                return;
            }
            alert('Ошибка: ' + err.message);
        } finally {
            btn.disabled = false; btn.textContent = 'Сохранить';
        }
}
