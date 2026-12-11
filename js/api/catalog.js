import { db } from './supabase.js';

export async function fetchCatalogItems() {
    const { data, error } = await db
        .from('catalog_items')
        .select('id, name, unit')
        .eq('is_active', 1)
        .order('name', { ascending: true });
    if (error) throw error;
    return data;
}

export async function createMaterialTask(objectId, item, quantity, unit) {
    const { data, error } = await db.from('tasks').insert([{
        object_id: objectId,
        title: `Закупка: ${item.name}`,
        description: `Материал закончился. Требуется докупить: ${item.name} (${quantity} ${unit}).`,
        type: 'purchase',
        problem_type: 'Нет материала',
        catalog_item_id: item.id,
        quantity: quantity,
        planned_unit: unit,
        status: 'new',
        source: 'diary'
    }]).select();
    if (error) throw error;
    return data[0];
}
