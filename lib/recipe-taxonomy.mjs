// Editorial mapping checked against all 19 existing breakfast recipes and their steps.
// Retrieval metadata only: never changes IDs, portions, ingredients or saved snapshots.
export const breakfastTypes = {
  'egg-congee': ['Porridge'], 'chicken-ginger-congee': ['Porridge'],
  'pumpkin-rice-breakfast': ['Porridge'], 'banana-oats': ['Porridge'], 'apple-oats': ['Porridge'],
  'pork-spinach-wontons': ['Soups'],
  'tomato-egg-noodle-soup': ['Rice & noodles', 'Soups'],
  'corn-egg-noodle-breakfast': ['Rice & noodles', 'Soups'],
  'pea-oat-breakfast-soup': ['Soups'],
  'scallion-flatbread': ['Pancakes & flatbreads'], 'potato-egg-pancakes': ['Pancakes & flatbreads'],
  'radish-egg-pancakes': ['Pancakes & flatbreads'], 'spring-onion-egg-pancake': ['Pancakes & flatbreads'],
  'banana-oat-pancakes': ['Pancakes & flatbreads'], 'carrot-oat-fritters': ['Pancakes & flatbreads'],
  'apple-oat-bake': ['Baked grains'], 'steamed-egg-breakfast': ['Hot dishes'],
  'tofu-breakfast-scramble': ['Hot dishes'], 'spinach-omelette-rice': ['Hot dishes'],
};
export const dishTypes = ['Hot dishes','Cold dishes','Soups','Rice & noodles','Vegetable sides','Desserts & snacks','Porridge','Pancakes & flatbreads','Baked grains'];
export function typesFor(recipe) { return recipe.dishTypes || breakfastTypes[recipe.id] || [recipe.category]; }
export function mealsFor(recipe) { return recipe.kind === 'breakfast' ? ['breakfast'] : []; }

// Known components of catalogue compound ingredients; package-specific ingredients can differ.
export const compoundIngredients = {noodles:['egg','flour'], 'soy-sauce':['flour']};
export function excludesIngredient(recipe, exclusions) {
  return recipe.items.some(([id]) => exclusions.includes(id) || compoundIngredients[id]?.some(key => exclusions.includes(key)));
}
