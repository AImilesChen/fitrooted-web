// Suggestions supplement the visible catalogue without removing any catalogue entries.
export function recipeInspiration(recipes, visibleIds, offset = 0) {
  const visible = new Set(visibleIds);
  const candidates = recipes.filter(recipe => recipe.cuisine === 'chinese' && !visible.has(recipe.id));
  return ['Hot dishes', 'Vegetable sides', 'Soups'].flatMap(category => {
    const group = candidates.filter(recipe => recipe.category === category);
    return group.length ? [group[offset % group.length]] : [];
  });
}
