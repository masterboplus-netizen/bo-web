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

const _TASK_ID_OK = (v) => {
    if (typeof v === 'number') return Number.isSafeInteger(v) && v > 0;
    if (typeof v === 'string') {
        if (!/^[0-9]+$/.test(v)) return false;
        const n = Number(v);
        return Number.isSafeInteger(n) && n > 0;
    }
    return false;
};

const _PHASE_OK = (v) => v === 'search' || v === 'create' || v === 'done';

const _FIELD_VALUES = {
    status:        (v) => ELEMENT_STATUSES.includes(v),
    upload_status: (v) => ELEMENT_STATUSES.includes(v),
    row_status:    (v) => ELEMENT_STATUSES.includes(v),
    phase:         (v) => _PHASE_OK(v),
    task_id:       (v) => _TASK_ID_OK(v)
};

const _MARK_GROUPS = {
    tasks: ['status', 'phase', 'task_id'],
    diary_tasks: ['status'],
    task_progress: ['status'],
    workers: ['status'],
    events: ['status'],
    photos: ['upload_status', 'row_status']
};

const _STEP_KEYS = ['parent','tasks','diary_tasks','task_progress','workers','events','photos_upload','photos_rows'];

function buildOperationPayloadFromSnapshot(payloadStr, snap) {
    if (!snap || typeof snap !== 'object') throw new Error('buildOperationPayloadFromSnapshot: snap невалиден');
    let parent = (snap.parent !== undefined) ? snap.parent : null;
    if (parent === null) {
        try { parent = JSON.parse(payloadStr); } catch (e) { throw new Error('buildOperationPayloadFromSnapshot: payload_str не JSON'); }
    }
    return canonicalJson({
        parent,
        works: snap.works,
        incidents: snap.incidents,
        needs: snap.needs,
        blocks: snap.blocks,
        workers: snap.workers,
        photos: snap.photos
    });
}

export function _validateV2Journal(o) {
    if (!o || typeof o !== 'object') return false;
    if (!isValidUuid(o.request_id)) return false;
    if (o.version !== OP_VERSION) return false;
    if (typeof o.created_at !== 'string' || Number.isNaN(Date.parse(o.created_at))) return false;
    if (typeof o.payload_str !== 'string') return false;
    if (typeof o.operation_payload_str !== 'string' || o.operation_payload_str.length === 0) return false;
    if (!o.steps || typeof o.steps !== 'object') return false;
    if (!o.steps_meta || typeof o.steps_meta !== 'object') return false;
    if (!o.stable_ids || typeof o.stable_ids !== 'object') return false;
    if (!o.normalized_snapshot || typeof o.normalized_snapshot !== 'object') return false;
    const snap = o.normalized_snapshot;
    const sm = o.steps_meta;
    const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
    if (!Array.isArray(snap.works) || !Array.isArray(snap.photos) || !Array.isArray(snap.workers) ||
        !Array.isArray(snap.incidents) || !Array.isArray(snap.needs) || !Array.isArray(snap.blocks)) return false;
    if (!Array.isArray(sm.tasks) || !Array.isArray(sm.diary_tasks) || !Array.isArray(sm.task_progress) ||
        !Array.isArray(sm.workers) || !Array.isArray(sm.events) || !Array.isArray(sm.photos)) return false;
    if (!sm.tasks.every(isObj) || !sm.diary_tasks.every(isObj) || !sm.task_progress.every(isObj) ||
        !sm.workers.every(isObj) || !sm.events.every(isObj) || !sm.photos.every(isObj)) return false;
    for (const g of ['events', 'photos', 'progress']) {
        const arr = o.stable_ids[g];
        if (!Array.isArray(arr) || arr.some(x => !isValidUuid(x)) || new Set(arr).size !== arr.length) return false;
    }
    for (const k of _STEP_KEYS) { if (!ELEMENT_STATUSES.includes(o.steps[k])) return false; }
    if (o.steps.parent === 'pending') {
        for (const k of _STEP_KEYS) { if (k !== 'parent' && o.steps[k] !== 'pending') return false; }
    }
    if (o.steps.parent === 'done') {
        if (!isValidUuid(o.entry_id)) return false;
    } else if (o.entry_id !== undefined && o.entry_id !== null && !isValidUuid(o.entry_id)) return false;

    // events
    if (sm.events.length !== o.stable_ids.events.length) return false;
    for (let i = 0; i < sm.events.length; i++) {
        if (sm.events[i].event_id !== o.stable_ids.events[i]) return false;
        if (!isValidUuid(sm.events[i].event_id)) return false;
    }
    if (new Set(sm.events.map(e => e.event_id)).size !== sm.events.length) return false;
    const kindCounts = { incident: snap.incidents.length, need: snap.needs.length, block: snap.blocks.length };
    const kindSeen = { incident: new Set(), need: new Set(), block: new Set() };
    for (const e of sm.events) {
        if (!['incident','need','block'].includes(e.kind)) return false;
        if (!Number.isInteger(e.idx) || e.idx < 0 || e.idx >= kindCounts[e.kind]) return false;
        if (!ELEMENT_STATUSES.includes(e.status)) return false;
        if (kindSeen[e.kind].has(e.idx)) return false;
        kindSeen[e.kind].add(e.idx);
    }
    for (const k of ['incident','need','block']) { if (kindSeen[k].size !== kindCounts[k]) return false; }

    // photos
    if (sm.photos.length !== o.stable_ids.photos.length) return false;
    if (sm.photos.length !== snap.photos.length) return false;
    for (let i = 0; i < sm.photos.length; i++) {
        if (sm.photos[i].photo_id !== o.stable_ids.photos[i]) return false;
        if (!isValidUuid(sm.photos[i].photo_id)) return false;
        if (sm.photos[i].file_idx !== i) return false;
        const snapPh = snap.photos[i];
        if (!snapPh || sm.photos[i].name !== snapPh.name) return false;
        if (!ELEMENT_STATUSES.includes(sm.photos[i].upload_status) || !ELEMENT_STATUSES.includes(sm.photos[i].row_status)) return false;
        if (sm.photos[i].storage_path !== null && sm.photos[i].storage_path !== undefined && typeof sm.photos[i].storage_path !== 'string') return false;
        if (typeof sm.photos[i].storage_path === 'string' && sm.photos[i].storage_path.length === 0) return false;
    }
    if (new Set(sm.photos.map(p => p.photo_id)).size !== sm.photos.length) return false;

    // task_progress (структурно: task_id может отсутствовать)
    if (sm.task_progress.length !== o.stable_ids.progress.length) return false;
    for (let i = 0; i < sm.task_progress.length; i++) {
        if (sm.task_progress[i].progress_id !== o.stable_ids.progress[i]) return false;
        if (!isValidUuid(sm.task_progress[i].progress_id)) return false;
    }
    if (new Set(sm.task_progress.map(p => p.progress_id)).size !== sm.task_progress.length) return false;
    const workSeen = new Set();
    for (const p of sm.task_progress) {
        if (!Number.isInteger(p.work_idx) || p.work_idx < 0 || p.work_idx >= snap.works.length) return false;
        if (workSeen.has(p.work_idx)) return false;
        workSeen.add(p.work_idx);
        if (!ELEMENT_STATUSES.includes(p.status)) return false;
        if (p.task_id !== null && p.task_id !== undefined) {
            if (!Number.isSafeInteger(p.task_id) || p.task_id <= 0) return false;
        }
    }
    for (let i = 0; i < snap.works.length; i++) {
        const tp = sm.task_progress.find(p => p.work_idx === i);
        const t = sm.tasks.find(x => x.work_idx === i);
        if (!tp || !t) return false;
        const tpHas = tp.task_id !== null && tp.task_id !== undefined;
        const tHas = t.task_id !== null && t.task_id !== undefined;
        if (tpHas && tHas && tp.task_id !== t.task_id) return false;
    }

    // workers
    if (sm.workers.length !== snap.workers.length) return false;
    if (new Set(sm.workers.map(w => w.worker_id)).size !== sm.workers.length) return false;
    const wIdxSeen = new Set();
    for (const w of sm.workers) {
        if (!isValidUuid(w.worker_id)) return false;
        if (!Number.isInteger(w.idx) || w.idx < 0 || w.idx >= snap.workers.length) return false;
        if (wIdxSeen.has(w.idx)) return false;
        wIdxSeen.add(w.idx);
        if (String(w.worker_id) !== String(snap.workers[w.idx])) return false;
        if (!ELEMENT_STATUSES.includes(w.status)) return false;
    }

    // tasks
    const tWorkSeen = new Set();
    for (const t of sm.tasks) {
        if (!Number.isInteger(t.work_idx) || t.work_idx < 0 || t.work_idx >= snap.works.length) return false;
        if (tWorkSeen.has(t.work_idx)) return false;
        tWorkSeen.add(t.work_idx);
        if (String(t.work_id) !== String(snap.works[t.work_idx].work_id)) return false;
        const noTaskId = (t.task_id === null || t.task_id === undefined);
        const validTaskId = (!noTaskId && Number.isSafeInteger(t.task_id) && t.task_id > 0);
        const ok =
            (t.phase === 'search' && ['pending','unknown','error'].includes(t.status) && noTaskId) ||
            (t.phase === 'create' && ['pending','unknown','error'].includes(t.status) && (noTaskId || validTaskId)) ||
            (t.phase === 'done' && t.status === 'done' && validTaskId);
        if (!ok) return false;
    }

    // diary_tasks (структурно: может быть неполным; diary_task_key === index)
    if (sm.diary_tasks.length > sm.tasks.length) return false;
    const dtTaskSeen = new Set();
    for (let i = 0; i < sm.diary_tasks.length; i++) {
        const d = sm.diary_tasks[i];
        if (d.diary_task_key !== i) return false;
        if (!ELEMENT_STATUSES.includes(d.status)) return false;
        if (d.task_id !== null && d.task_id !== undefined) {
            if (!Number.isSafeInteger(d.task_id) || d.task_id <= 0) return false;
            if (dtTaskSeen.has(d.task_id)) return false;
            dtTaskSeen.add(d.task_id);
            if (!sm.tasks.some(t => t.task_id === d.task_id)) return false;
            const t = sm.tasks[i];
            if (!t || t.task_id === null || t.task_id === undefined) return false;
            if (d.task_id !== t.task_id) return false;
        }
    }

    const agg = recalcAggregate(sm);
    for (const k of _STEP_KEYS) { if (k === 'parent') continue; if (o.steps[k] !== agg[k]) return false; }
    let rebuilt;
    try { rebuilt = buildOperationPayloadFromSnapshot(o.payload_str, snap); }
    catch (e) { return false; }
    if (rebuilt !== o.operation_payload_str) return false;
    return true;
}

function _sameCritical(existing, op) {
    const cj = (x) => canonicalJson(x);
    if (existing.request_id !== op.request_id) return false;
    if ((existing.payload_str || '') !== (op.payload_str || '')) return false;
    if ((existing.operation_payload_str || '') !== (op.operation_payload_str || '')) return false;
    const eEid = existing.entry_id || null;
    const nEid = op.entry_id || null;
    if (eEid !== nEid) {
        // разрешено только первичное присвоение: null -> валидный UUID при parent=done
        const firstAssign = (eEid === null && nEid !== null && isValidUuid(nEid) &&
                             existing.steps && existing.steps.parent !== 'done' &&
                             op.steps && op.steps.parent === 'done');
        if (!firstAssign) return false;
    }
    if (cj(existing.stable_ids) !== cj(op.stable_ids)) return false;
    if (cj(existing.normalized_snapshot) !== cj(op.normalized_snapshot)) return false;

    const e = existing.steps_meta, n = op.steps_meta;
    if (!e || !n) return false;
    const fixedKeys = ['tasks','task_progress','workers','events','photos'];
    for (const k of fixedKeys) {
        if (!Array.isArray(e[k]) || !Array.isArray(n[k])) return false;
        if (e[k].length !== n[k].length) return false;
    }
    // diary_tasks: разрешён рост (добавление новых связей в конец), запрещены усечение/перестановка
    if (!Array.isArray(e.diary_tasks) || !Array.isArray(n.diary_tasks)) return false;
    if (n.diary_tasks.length < e.diary_tasks.length) return false;
    const _dtLen = Math.min(e.diary_tasks.length, n.diary_tasks.length);
    for (let i = 0; i < _dtLen; i++) {
        if (e.diary_tasks[i].diary_task_key !== n.diary_tasks[i].diary_task_key) return false;
        if (e.diary_tasks[i].task_id !== n.diary_tasks[i].task_id) return false;
    }
    for (let i = 0; i < e.workers.length; i++) {
        if (e.workers[i].worker_id !== n.workers[i].worker_id) return false;
        if (e.workers[i].idx !== n.workers[i].idx) return false;
    }
    for (let i = 0; i < e.events.length; i++) {
        if (e.events[i].event_id !== n.events[i].event_id) return false;
        if (e.events[i].kind !== n.events[i].kind) return false;
        if (e.events[i].idx !== n.events[i].idx) return false;
    }
    for (let i = 0; i < e.photos.length; i++) {
        if (e.photos[i].photo_id !== n.photos[i].photo_id) return false;
        if (e.photos[i].file_idx !== n.photos[i].file_idx) return false;
        if (e.photos[i].name !== n.photos[i].name) return false;
        const ep = e.photos[i].storage_path;
        const np = n.photos[i].storage_path;
        if (ep !== null && ep !== undefined && ep !== np) return false;
    }
    for (let i = 0; i < e.task_progress.length; i++) {
        if (e.task_progress[i].progress_id !== n.task_progress[i].progress_id) return false;
        if (e.task_progress[i].work_idx !== n.task_progress[i].work_idx) return false;
        if (e.task_progress[i].task_id != null && n.task_progress[i].task_id !== e.task_progress[i].task_id) return false;
    }
    for (let i = 0; i < e.tasks.length; i++) {
        if (e.tasks[i].work_idx !== n.tasks[i].work_idx) return false;
        if (String(e.tasks[i].work_id) !== String(n.tasks[i].work_id)) return false;
        if (e.tasks[i].task_id != null && n.tasks[i].task_id !== e.tasks[i].task_id) return false;
    }
    for (let i = 0; i < e.diary_tasks.length; i++) {
        if (e.diary_tasks[i].diary_task_key !== n.diary_tasks[i].diary_task_key) return false;
        if (e.diary_tasks[i].task_id != null && n.diary_tasks[i].task_id !== e.diary_tasks[i].task_id) return false;
    }
    return true;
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
        if (!_validateV2Journal(o)) return _invalid();
        let anyUnknown = false;
        const sm = o.steps_meta;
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

export function writeSteps(key, op, opts) {
    const initial = !!(opts && opts.initial === true);
    if (op && typeof op === 'object' && op.steps_meta && typeof op.steps_meta === 'object') {
        try {
            const _preAgg = recalcAggregate(op.steps_meta);
            op = { ...op, steps: { parent: (op.steps && op.steps.parent) ? op.steps.parent : 'pending', ..._preAgg } };
        } catch (ePre) { /* структура невалидна — пусть валидатор отклонит */ }
    }
    if (!op || typeof op !== 'object') throw new Error('writeSteps: op — неверный формат');
    if (!op.request_id || !isValidUuid(op.request_id)) throw new Error('writeSteps: op.request_id — невалиден');
    if (!op.steps_meta || typeof op.steps_meta !== 'object') throw new Error('writeSteps: op/steps_meta — неверный формат');
    const _sm = op.steps_meta;
    if (!Array.isArray(_sm.tasks) || !Array.isArray(_sm.diary_tasks) || !Array.isArray(_sm.task_progress) ||
        !Array.isArray(_sm.workers) || !Array.isArray(_sm.events) || !Array.isArray(_sm.photos)) {
        throw new Error('writeSteps: steps_meta — неверная структура массивов');
    }
    const _cur = lsGetStrict(key);
    if (!initial) {
        if (!_cur.exists) throw new Error('writeSteps: запись отсутствует — обновление запрещено (нужен initial)');
        if (_cur.corrupted) throw new Error('writeSteps: существующая запись повреждена — запись запрещена');
        if (!_cur.value || typeof _cur.value !== 'object') throw new Error('writeSteps: существующая запись невалидна — запись запрещена');
        const _chk = readOp(key, { allowLegacy: false });
        if (_chk.invalid || _chk.unsupported || _chk.corrupted || _chk.op === null) {
            throw new Error('writeSteps: существующий журнал структурно невалиден (v2) — запись запрещена');
        }
        if (!_sameCritical(_chk.op, op)) {
            throw new Error('writeSteps: критическое содержимое op не совпадает с существующей записью');
        }
        if (!_validateV2Journal(op)) {
            try {
                const _sm = op.steps_meta || {};
                const _agg = recalcAggregate(_sm);
                const _slice = {
                    tasks0: _sm.tasks && _sm.tasks[0],
                    tp0: _sm.task_progress && _sm.task_progress[0],
                    dtLen: _sm.diary_tasks ? _sm.diary_tasks.length : null,
                    wLen: _sm.workers ? _sm.workers.length : null,
                    eLen: _sm.events ? _sm.events.length : null,
                    p0: _sm.photos && _sm.photos[0],
                    agg: _agg,
                    steps: op.steps
                };
                alert('[v2slice] ' + JSON.stringify(_slice));
            } catch (eSlice) { alert('[v2slice] err ' + (eSlice && eSlice.message ? eSlice.message : eSlice)); }
            throw new Error('writeSteps: переданный op структурно невалиден (v2)');
        }
    } else {
        if (_cur.exists) throw new Error('writeSteps: initial — запись уже существует (отказ)');
        if (!_validateV2Journal(op)) throw new Error('writeSteps: initial — переданный op структурно невалиден (v2)');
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

export function markElement(key, op, group, idx, field, status) {
    if (!_MARK_GROUPS[group]) throw new Error('markElement: недопустимая группа ' + group);
    if (!_MARK_GROUPS[group].includes(field)) throw new Error('markElement: недопустимое поле ' + field);
    const validator = _FIELD_VALUES[field];
    if (!validator) throw new Error('markElement: нет валидатора для поля ' + field);
    if (!validator(status)) throw new Error('markElement: недопустимое значение для поля ' + field);
    if (!Number.isInteger(idx) || idx < 0) throw new Error('markElement: недопустимый индекс');
    const next = JSON.parse(JSON.stringify(op));
    const list = next.steps_meta && next.steps_meta[group];
    if (!Array.isArray(list) || !list[idx] || typeof list[idx] !== 'object') throw new Error('markElement: element not found');
    let val = status;
    if (field === 'task_id' && typeof val === 'string') val = Number(val);
    list[idx][field] = val;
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
