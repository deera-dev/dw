import { dateKey, now } from './sample-time'

export const mealTables = {
  recipes: [
    {
      id: 'r1',
      name: 'Soto ayam',
      ingredients: 'Ayam kampung\nKunyit\nSerai\nDaun jeruk',
      instructions: 'Rebus ayam sampai empuk.\nTumis bumbu, masukkan ke kuah.',
      is_favorite: true,
    },
    { id: 'r2', name: 'Tempe goreng', ingredients: 'Tempe, bawang putih' },
    { id: 'r3', name: 'Sayur asem', ingredients: 'Kacang panjang, jagung, asam' },
    { id: 'r4', name: 'Rendang', ingredients: 'Daging sapi 1 kg, santan' },
  ],
  meal_plans: [
    {
      id: 'p1',
      meal_date: dateKey(0),
      meal_type: 'siang',
      menu_description: 'Soto ayam',
      recipe_id: 'r1',
    },
    {
      id: 'p2',
      meal_date: dateKey(0),
      meal_type: 'malam',
      menu_description: 'Sayur asem, tempe goreng',
    },
    {
      id: 'p3',
      meal_date: dateKey(-1),
      meal_type: 'malam',
      menu_description: 'Rendang',
      recipe_id: 'r4',
      filled_by_dw_at: now.toISOString(),
    },
    {
      id: 'p4',
      meal_date: dateKey(-2),
      meal_type: 'malam',
      menu_description: 'Tempe goreng',
      recipe_id: 'r2',
      filled_by_dw_at: now.toISOString(),
    },
  ],
}
