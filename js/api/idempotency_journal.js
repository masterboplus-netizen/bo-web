// js/api/idempotency_journal.js
// C1: проверка полноты операции (isOperationComplete) — для reuse/восстановления (C5).
import { isValidUuid, recalcAggregate } from './idempotency.js';

export function isOperationComplete(op) {
    if (!op || !op.steps || !op.steps_meta) return false;
    if (op.steps.parent !== 'done') return false;
    if (!isValidUuid(op.entry_id)) return false;
    const sm = op.steps_meta;
    const allTasks = sm.tasks.every(x => x.status === 'done');
    const allDt = sm.diary_tasks.every(x => x.status === 'done');
    const allTp = sm.task_progress.every(x => x.status === 'done');
    const allW = sm.workers.every(x => x.status === 'done');
    const allEv = sm.events.every(x => x.status === 'done');
    const allPh = sm.photos.every(x => x.upload_status === 'done' && x.row_status === 'done');
    if (!(allTasks && allDt && allTp && allW && allEv && allPh)) return false;
    const anyUnknown =
        sm.tasks.some(x => x.status === 'unknown') || sm.diary_tasks.some(x => x.status === 'unknown') ||
        sm.task_progress.some(x => x.status === 'unknown') || sm.workers.some(x => x.status === 'unknown') ||
        sm.events.some(x => x.status === 'unknown') || sm.photos.some(x => x.upload_status === 'unknown' || x.row_status === 'unknown');
    const anyError =
        sm.tasks.some(x => x.status === 'error') || sm.diary_tasks.some(x => x.status === 'error') ||
        sm.task_progress.some(x => x.status === 'error') || sm.workers.some(x => x.status === 'error') ||
        sm.events.some(x => x.status === 'error') || sm.photos.some(x => x.upload_status === 'error' || x.row_status === 'error');
    if (anyUnknown || anyError) return false;
    const agg = recalcAggregate(sm);
    for (const k of ['tasks','diary_tasks','task_progress','workers','events','photos_upload','photos_rows']) {
        if (op.steps[k] !== agg[k]) return false;
    }
    return true;
}
