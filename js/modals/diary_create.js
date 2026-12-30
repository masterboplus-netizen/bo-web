import { openDateModal } from './diary_blocks/date_modal.js';
import { openTimeModal } from './diary_blocks/time_modal.js';
import { getTodayDateString, getCurrentTimeString } from '../api/datetime_utils.js';
import { supabase } from '../api/supabase.js';
import { getCurrentUser } from '../api/auth.js';

// Импортируем наши новые блоки
import { renderWorksBlock, initWorksBlock, collectWorks } from './diary_blocks/works.js';
import { renderIncidentsBlock, initIncidentsBlock, collectIncidents } from './diary_blocks/incidents.js';
import { renderNeedsBlock, initNeedsBlock, collectNeeds } from './diary_blocks/needs.js';
import { renderBlocksBlock, initBlocksBlock, collectBlocks } from './diary_blocks/blocks.js';
import { renderPhotosBlock, initPhotosBlock } from './diary_blocks/photos.js';
import { renderDiaryCreateHtml } from './diary_create_form.js';
import { saveDiaryCreate } from './diary_create_save.js';


export async function openDiaryCreate() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--fg-dim);">Загрузка формы...</div>';

    // Загружаем все справочники
    const { data: objects } = await supabase.from('objects').select('id, name, code');
    const { data: works } = await supabase.from('ref_works').select('id, name, unit').order('name');
    const { data: profiles } = await supabase.from('profiles').select('id, first_name, last_name');
    const { data: materials } = await supabase.from('catalog_items').select('id, name, unit').eq('is_active', 1).order('name');
    const { data: subworks } = await supabase.from('ref_subworks').select('id, name').order('sort_order');

    // Формируем HTML для опций
    let objectOptions = '<option value="">Выберите объект...</option>';
    if (objects) objects.forEach(o => objectOptions += `<option value="${o.id}">${o.name}</option>`);

    let workOptions = '<option value="">Выберите работу...</option>';
    if (works) works.forEach(w => workOptions += `<option value="${w.id}">${w.name} (${w.unit})</option>`);

    let subworkOptions = '<option value="">Выберите этап...</option>';
    if (subworks) subworks.forEach(s => subworkOptions += `<option value="${s.id}">${s.name}</option>`);

    let materialOptions = '<option value="">Выберите материал...</option>';
    if (materials) materials.forEach(m => materialOptions += `<option value="${m.id}" data-unit="${m.unit}">${m.name}</option>`);

    let workersHtml = '';
    const currentUserId = (await getCurrentUser())?.id;
    if (profiles) profiles.forEach(p => { const name = [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Мастер'; const isCurrent = p.id === currentUserId; workersHtml += `<label style="display:flex; align-items:center; gap:8px; padding:6px 0; font-size:14px; color:var(--fg);"><input type="checkbox" class="worker-checkbox" value="${p.id}" ${isCurrent ? 'checked disabled' : ''} style="width:16px; height:16px; accent-color:var(--accent);">${name} ${isCurrent ? '(Вы)' : ''}</label>`; });

    // Собираем форму из блоков
    container.innerHTML = renderDiaryCreateHtml({
        getTodayDateString,
        getCurrentTimeString,
        objectOptions,
        workOptions,
        subworkOptions,
        materialOptions,
        workersHtml,
        renderWorksBlock,
        renderIncidentsBlock,
        renderNeedsBlock,
        renderBlocksBlock,
        renderPhotosBlock
    });

    // Инициализируем логику блоков
    initWorksBlock(workOptions);
    initIncidentsBlock();
    initNeedsBlock(materialOptions);
    initBlocksBlock();
    const selectedFiles = initPhotosBlock();

    // Логика сохранения
    document.getElementById('d-save-btn').onclick = async () => {
        const btn = document.getElementById('d-save-btn');
        const objectId = document.getElementById('d-object').value;
        const subworkId = document.getElementById('d-subwork').value;
        const startTime = document.getElementById('d-start-time').value;
        const endTime = document.getElementById('d-end-time').value;
        const createdAt = new Date().toISOString();
        const text = document.getElementById('d-comment').value.trim();
        const hours = parseFloat(document.getElementById('d-hours').value) || 0;
        const works = collectWorks();
        const incidents = collectIncidents();
        const needs = collectNeeds();
        const blocks = collectBlocks();
        if (!text && works.length === 0 && incidents.length === 0 && needs.length === 0 && blocks.length === 0) {
            return alert('Заполните хотя бы одно поле');
        }
        await saveDiaryCreate({
            supabase, getCurrentUser, works, incidents, needs, blocks, selectedFiles,
            objectId, text, hours, subworkId, startTime, endTime, createdAt, btn
        });
    };
}
window.openDiaryCreate = openDiaryCreate;
