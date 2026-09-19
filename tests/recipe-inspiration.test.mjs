import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogRecipes} from '../lib/wellness-meals.mjs';
import {recipeInspiration} from '../lib/recipe-inspiration.mjs';

test('inspiration stays outside every loaded catalogue page without changing the catalogue', () => {
  const original = catalogRecipes.map(recipe => recipe.id);
  for (let loaded = 9; loaded < original.length + 9; loaded += 9) {
    const visible = original.slice(0, loaded);
    for (const offset of [0, 1, 20]) {
      const suggestions = recipeInspiration(catalogRecipes, visible, offset);
      assert.ok(suggestions.every(recipe => !visible.includes(recipe.id)));
      assert.equal(new Set(suggestions.map(recipe => recipe.id)).size, suggestions.length);
    }
  }
  assert.deepEqual(recipeInspiration(catalogRecipes, original), []);
  assert.deepEqual(catalogRecipes.map(recipe => recipe.id), original);
});
