// js/api/idempotency.js
// Общий модуль идемпотентности (C1): журнал v2, allowLegacy (dictaphone), entry_id.
// Проверки журнала/полноты — в idempotency_journal.js.

export function uuidv4() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    if (typeof crypto === 'undefined' || typeof crypto.getRandomValues !== 'function') {
        throw new Error('crypto.getRandomValues недоступен — невозможно сгенерировать request_id');
    }
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}

export function isValidUuid(s) {
    return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

export function isValidStatus(s) {
    return s === 'pending' || s === 'needs_review' || s === 'partial' || s === 'conflict';
}

export const OP_VERSION = 2;
export const ELEMENT_STATUSES = ['pending', 'done', 'error', 'unknown'];

export function _invalid() {
    return { op: null, corrupted: false, invalid: true, unsupported: false, blocked: false, blockReason: null };
}

export function lsGetStrict(key) {
    let raw;
    try { raw = localStorage.getItem(key); }
    catch (e) { throw new Error('localStorage недоступен (чтение): ' + e.message); }
    if (raw === null) return { exists: false, value: null };
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch (e) { return { exists: true, corrupted: true, raw }; }
    return { exists: true, value: parsed };
}

export function lsSetStrict(key, value) {
    const raw = JSON.stringify(value);
    try { localStorage.setItem(key, raw); }
    catch (e) { throw new Error('localStorage недоступен (запись): ' + e.message); }
    let check;
    try { check = localStorage.getItem(key); }
    catch (e) { throw new Error('localStorage недоступен (проверка): ' + e.message); }
    if (check !== raw) throw new Error('localStorage: операция не сохранилась (проверка не совпала)');
}

export function lsRemoveStrict(key) {
    try { localStorage.removeItem(key); }
    catch (e) { throw new Error('localStorage недоступен (удаление): ' + e.message); }
}

export function canonicalJson(obj) {
    if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
    if (Array.isArray(obj)) return '[' + obj.map(canonicalJson).join(',') + ']';
    const keys = Object.keys(obj).sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson(obj[k])).join(',') + '}';
}

export function toFiniteOrNull(v) {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

export function normalizeText(v) {
    return String(v ?? '').trim();
}

export function normalizeWorkId(v) {
    if (v === '' || v === null || v === undefined) return null;
    const n = typeof v === 'number' ? v : parseInt(String(v), 10);
    if (!Number.isSafeInteger(n) || n <= 0) return null;
    return n;
}

export function _aggList(list, field = 'status') {
    if (!list.length) return 'pending';
    if (list.some(x => x[field] === 'unknown')) return 'unknown';
    if (list.some(x => x[field] === 'error')) return 'error';
    if (list.every(x => x[field] === 'done')) return 'done';
    return 'pending';
}

export function recalcAggregate(stepsMeta) {
    return {
        tasks: _aggList(stepsMeta.tasks),
        diary_tasks: _aggList(stepsMeta.diary_tasks),
        task_progress: _aggList(stepsMeta.task_progress),
        workers: _aggList(stepsMeta.workers),
        events: _aggList(stepsMeta.events),
        photos_upload: _aggList(stepsMeta.photos, 'upload_status'),
        photos_rows: _aggList(stepsMeta.photos, 'row_status')
    };
}

export function readOp(key, opts) {
    const allowLegacy = !(opts && opts.allowLegacy === false);
    const r = lsGetStrict(key);
    if (!r.exists) return { op: null, corrupted: false, invalid: false, unsupported: false, blocked: false, blockReason: null };
    if (r.corrupted) return { op: null, corrupted: true, invalid: false, unsupported: false, blocked: false, blockReason: null };
    const o = r.value;
    if (!o || typeof o !== 'object') return _invalid();
    if (!isValidUuid(o.request_id) || typeof o.payload_str !== 'string' || !isValidStatus(o.status)) return _invalid();

    if (o.version === undefined) {
        if (!allowLegacy) return { op: null, corrupted: false, invalid: false, unsupported: true, blocked: false, blockReason: null };
        return { op: o, corrupted: false, invalid: false, unsupported: false, blocked: false, blockReason: null, legacy: true };
    }
    if (o.version !== OP_VERSION) return { op: null, corrupted: false, invalid: false, unsupported: true, blocked: false, blockReason: null };

    try {
    if (typeof o.created_at !== 'string' || Number.isNaN(Date.parse(o.created_at))) return _invalid();
    if (typeof o.operation_payload_str !== 'string' || o.operation_payload_str.length === 0) return _invalid();
    if (!o.steps || typeof o.steps !== 'object' || !o.steps_meta || typeof o.steps_meta !== 'object' ||
        !o.stable_ids || typeof o.stable_ids !== 'object' || !o.normalized_snapshot || typeof o.normalized_snapshot !== 'object') {
        return _invalid();
    }
    const snap = o.normalized_snapshot;
    const sm = o.steps_meta;
    if (!Array.isArray(snap.works) || !Array.isArray(snap.photos) || !Array.isArray(snap.workers)) return _invalid();
    if (!Array.isArray(snap.incidents) || !Array.isArray(snap.needs) || !Array.isArray(snap.blocks)) return _invalid();
    const _isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
    if (!Array.isArray(sm.tasks) || !Array.isArray(sm.diary_tasks) || !Array.isArray(sm.task_progress) ||
        !Array.isArray(sm.workers) || !Array.isArray(sm.events) || !Array.isArray(sm.photos)) return _invalid();
    if (!sm.tasks.every(_isObj) || !sm.diary_tasks.every(_isObj) || !sm.task_progress.every(_isObj) ||
        !sm.workers.every(_isObj) || !sm.events.every(_isObj) || !sm.photos.every(_isObj)) return _invalid();

    for (const g of ['events', 'photos', 'progress']) {
        const arr = o.stable_ids[g];
        if (!Array.isArray(arr) || arr.some(x => !isValidUuid(x))) return _invalid();
        if (new Set(arr).size !== arr.length) return _invalid();
    }

    const stepKeys = ['parent','tasks','diary_tasks','task_progress','workers','events','photos_upload','photos_rows'];
    for (const k of stepKeys) { if (!ELEMENT_STATUSES.includes(o.steps[k])) return _invalid(); }
    if (o.steps.parent === 'pending') {
        for (const k of stepKeys) { if (k !== 'parent' && o.steps[k] !== 'pending') return _invalid(); }
    }
    if (o.steps.parent === 'done') {
        if (!isValidUuid(o.entry_id)) return _invalid();
    } else {
        if (o.entry_id !== undefined && o.entry_id !== null && !isValidUuid(o.entry_id)) return _invalid();
    }

    if (!Array.isArray(sm.events) || sm.events.length !== o.stable_ids.events.length) return _invalid();
    for (let i = 0; i < sm.events.length; i++) { if (sm.events[i].event_id !== o.stable_ids.events[i]) return _invalid(); }
    const evIds = sm.events.map(e => e.event_id);
    if (evIds.some(x => !isValidUuid(x)) || new Set(evIds).size !== evIds.length) return _invalid();
    const kindCounts = { incident: snap.incidents.length, need: snap.needs.length, block: snap.blocks.length };
    const kindSeen = { incident: new Set(), need: new Set(), block: new Set() };
    for (const e of sm.events) {
        if (!['incident','need','block'].includes(e.kind)) return _invalid();
        if (!Number.isInteger(e.idx) || e.idx < 0 || e.idx >= kindCounts[e.kind]) return _invalid();
        if (!ELEMENT_STATUSES.includes(e.status)) return _invalid();
        if (kindSeen[e.kind].has(e.idx)) return _invalid();
        kindSeen[e.kind].add(e.idx);
    }
    for (const k of ['incident','need','block']) { if (kindSeen[k].size !== kindCounts[k]) return _invalid(); }

    if (!Array.isArray(sm.photos) || sm.photos.length !== o.stable_ids.photos.length) return _invalid();
    if (sm.photos.length !== snap.photos.length) return _invalid();
    for (let i = 0; i < sm.photos.length; i++) {
        if (sm.photos[i].photo_id !== o.stable_ids.photos[i]) return _invalid();
        if (sm.photos[i].file_idx !== i) return _invalid();
    }
    const phIds = sm.photos.map(p => p.photo_id);
    if (phIds.some(x => !isValidUuid(x)) || new Set(phIds).size !== phIds.length) return _invalid();
    const fileSeen = new Set();
    for (const p of sm.photos) {
        if (!Number.isInteger(p.file_idx) || p.file_idx < 0 || p.file_idx >= snap.photos.length) return _invalid();
        if (fileSeen.has(p.file_idx)) return _invalid();
        fileSeen.add(p.file_idx);
        const snapPh = snap.photos[p.file_idx];
        if (!snapPh || p.name !== snapPh.name) return _invalid();
        if (!ELEMENT_STATUSES.includes(p.upload_status) || !ELEMENT_STATUSES.includes(p.row_status)) return _invalid();
        if (p.storage_path !== null && p.storage_path !== undefined && typeof p.storage_path !== 'string') return _invalid();
        if (typeof p.storage_path === 'string' && p.storage_path.length === 0) return _invalid();
    }
    if (fileSeen.size !== snap.photos.length) return _invalid();

    if (!Array.isArray(sm.task_progress) || sm.task_progress.length !== o.stable_ids.progress.length) return _invalid();
    for (let i = 0; i < sm.task_progress.length; i++) { if (sm.task_progress[i].progress_id !== o.stable_ids.progress[i]) return _invalid(); }
    const prIds = sm.task_progress.map(p => p.progress_id);
    if (prIds.some(x => !isValidUuid(x)) || new Set(prIds).size !== prIds.length) return _invalid();
    const workSeen = new Set();
    for (const p of sm.task_progress) {
        if (!Number.isInteger(p.work_idx) || p.work_idx < 0 || p.work_idx >= snap.works.length) return _invalid();
        if (workSeen.has(p.work_idx)) return _invalid();
        workSeen.add(p.work_idx);
        if (!ELEMENT_STATUSES.includes(p.status)) return _invalid();
    }
    for (let i = 0; i < snap.works.length; i++) {
        const tp = sm.task_progress.find(p => p.work_idx === i);
        const t = sm.tasks.find(x => x.work_idx === i);
        if (!tp || !t) return _invalid();
        if (tp.task_id !== null && tp.task_id !== undefined && t.task_id !== null && tp.task_id !== t.task_id) return _invalid();
    }

    if (!Array.isArray(sm.workers) || sm.workers.length !== snap.workers.length) return _invalid();
    const wIds = sm.workers.map(w => w.worker_id);
    if (wIds.some(x => !isValidUuid(x)) || new Set(wIds).size !== wIds.length) return _invalid();
    const wIdxSeen = new Set();
    for (const w of sm.workers) {
        if (!Number.isInteger(w.idx) || w.idx < 0 || w.idx >= snap.workers.length) return _invalid();
        if (wIdxSeen.has(w.idx)) return _invalid();
        wIdxSeen.add(w.idx);
        if (String(w.worker_id) !== String(snap.workers[w.idx])) return _invalid();
        if (!ELEMENT_STATUSES.includes(w.status)) return _invalid();
    }

    if (!Array.isArray(sm.tasks)) return _invalid();
    const tWorkSeen = new Set();
    for (const t of sm.tasks) {
        if (!Number.isInteger(t.work_idx) || t.work_idx < 0 || t.work_idx >= snap.works.length) return _invalid();
        if (tWorkSeen.has(t.work_idx)) return _invalid();
        tWorkSeen.add(t.work_idx);
        if (String(t.work_id) !== String(snap.works[t.work_idx].work_id)) return _invalid();
        const ok =
            (t.phase === 'search' && ['pending','unknown','error'].includes(t.status) && (t.task_id === null || t.task_id === undefined)) ||
            (t.phase === 'create' && ['pending','unknown','error'].includes(t.status) && (t.task_id === null || t.task_id === undefined)) ||
            (t.phase === 'done' && t.status === 'done' && t.task_id !== null && t.task_id !== undefined);
        if (!ok) return _invalid();
    }

    if (!Array.isArray(sm.diary_tasks)) return _invalid();
    const dtKeys = new Set();
    for (const d of sm.diary_tasks) {
        if (!Number.isInteger(d.diary_task_key) || dtKeys.has(d.diary_task_key)) return _invalid();
        dtKeys.add(d.diary_task_key);
        if (!ELEMENT_STATUSES.includes(d.status)) return _invalid();
        if (d.task_id === null || d.task_id === undefined) return _invalid();
        if (!sm.tasks.find(x => x.task_id === d.task_id)) return _invalid();
    }

    const agg = recalcAggregate(sm);
    for (const k of stepKeys) { if (k === 'parent') continue; if (o.steps[k] !== agg[k]) return _invalid(); }

    let rebuilt;
    try { rebuilt = buildOperationPayloadFromSnapshot(o.payload_str, snap); }
    catch (e) { return _invalid(); }
    if (rebuilt !== o.operation_payload_str) return _invalid();

    let anyUnknown = false;
    if (sm.tasks.some(t => t.status === 'unknown')) anyUnknown = true;
    if (sm.diary_tasks.some(d => d.status === 'unknown')) anyUnknown = true;
    if (sm.task_progress.some(p => p.status === 'unknown')) anyUnknown = true;
    if (sm.workers.some(w => w.status === 'unknown')) anyUnknown = true;
    if (sm.events.some(e => e.status === 'unknown')) anyUnknown = true;
    if (sm.photos.some(p => p.upload_status === 'unknown' || p.row_status === 'unknown')) anyUnknown = true;
    if (!anyUnknown && ['tasks','diary_tasks','task_progress','workers','events','photos_upload','photos_rows'].some(k => o.steps[k] === 'unknown')) anyUnknown = true;
    if (anyUnknown) return { op: o, corrupted: false, invalid: false, unsupported: false, blocked: true, blockReason: 'unknown_element' };

    return { op: o, corrupted: false, invalid: false, unsupported: false, blocked: false, blockReason: null };
    } catch (e) {
        return _invalid();
    }
}

export function writeSteps(key, op) {
    if (!op || typeof op !== 'object' || !op.steps_meta || typeof op.steps_meta !== 'object') {
        throw new Error('writeSteps: op/steps_meta — неверный формат');
    }
    const _sm = op.steps_meta;
    if (!Array.isArray(_sm.tasks) || !Array.isArray(_sm.diary_tasks) || !Array.isArray(_sm.task_progress) ||
        !Array.isArray(_sm.workers) || !Array.isArray(_sm.events) || !Array.isArray(_sm.photos)) {
        throw new Error('writeSteps: steps_meta — неверная структура массивов');
    }
    const _cur = lsGetStrict(key);
    if (_cur.exists && !_cur.corrupted && _cur.value && typeof _cur.value === 'object') {
        if (_cur.value.request_id && _cur.value.request_id !== op.request_id) {
            throw new Error('writeSteps: запись принадлежит другой операции (request_id не совпадает)');
        }
    }
    let agg;
    try { agg = recalcAggregate(op.steps_meta); }
    catch (e) { throw new Error('writeSteps: recalcAggregate — ошибка структуры'); }
    const next = {
        ...op,
        steps: { parent: (op.steps && op.steps.parent) ? op.steps.parent : 'pending', ...agg }
    };
    lsSetStrict(key, next);
    const chk = lsGetStrict(key);
    if (!chk.exists || chk.corrupted || !chk.value) throw new Error('writeSteps: запись не подтверждена (чтение)');
    if (chk.value.request_id !== next.request_id || chk.value.version !== next.version) {
        throw new Error('writeSteps: запись не подтверждена (request_id/version)');
    }
    if (canonicalJson(chk.value.steps) !== canonicalJson(next.steps) ||
        canonicalJson(chk.value.steps_meta) !== canonicalJson(next.steps_meta) ||
        canonicalJson(chk.value.stable_ids) !== canonicalJson(next.stable_ids)) {
        throw new Error('writeSteps: запись не подтверждена (steps/steps_meta/stable_ids)');
    }
    if ((chk.value.entry_id || null) !== (next.entry_id || null)) {
        throw new Error('writeSteps: запись не подтверждена (entry_id)');
    }
    return next;
}

const _MARK_GROUPS = {
    tasks: ['status', 'phase', 'task_id'],
    diary_tasks: ['status'],
    task_progress: ['status'],
    workers: ['status'],
    events: ['status'],
    photos: ['upload_status', 'row_status']
};

export function markElement(key, op, group, idx, field, status) {
    if (!_MARK_GROUPS[group]) throw new Error('markElement: недопустимая группа ' + group);
    if (!_MARK_GROUPS[group].includes(field)) throw new Error('markElement: недопустимое поле ' + field);
    if (!ELEMENT_STATUSES.includes(status)) throw new Error('markElement: недопустимый статус ' + status);
    if (!Number.isInteger(idx) || idx < 0) throw new Error('markElement: недопустимый индекс');
    const next = JSON.parse(JSON.stringify(op));
    const list = next.steps_meta && next.steps_meta[group];
    if (!Array.isArray(list) || !list[idx] || typeof list[idx] !== 'object') throw new Error('markElement: element not found');
    list[idx][field] = status;
    return writeSteps(key, next);
}

export function writePending(key, requestId, payloadStr, operationPayloadStr) {
    lsSetStrict(key, {
        request_id: requestId,
        payload_str: payloadStr,
        ...(operationPayloadStr != null ? { operation_payload_str: operationPayloadStr } : {}),
        status: 'pending',
        created_at: new Date().toISOString()
    });
    const chk = lsGetStrict(key);
    if (!chk.exists || chk.corrupted || !chk.value || chk.value.request_id !== requestId) {
        throw new Error('Не удалось безопасно сохранить request_id. Отправка остановлена.');
    }
}

export function cleanupIfOwn(key, requestId) {
    try {
        const cur = lsGetStrict(key);
        if (cur.exists && cur.value && cur.value.request_id === requestId) lsRemoveStrict(key);
    } catch (e) { console.error('op cleanup failed', e); }
}

export function setStatus(key, requestId, payloadStr, operationPayloadStr, status, errorText) {
    try {
        const cur = lsGetStrict(key);
        if (cur.exists && cur.value && cur.value.request_id === requestId) {
            const next = {
                ...cur.value,
                status: status,
                ...(errorText ? { error: String(errorText) } : {})
            };
            lsSetStrict(key, next);
            return true;
        }
    } catch (e) { console.error('status save failed (' + status + ')', e); }
    return false;
}
