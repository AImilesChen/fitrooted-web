"""Synchronise the website's 24-term map with the final v10 book menu.

Online links are optional and are separate recipes, never a claim that a free
recipe is the exact paid-book recipe or a historical solar-term dish.
"""
import json
from pathlib import Path

path = Path(__file__).resolve().parents[1] / 'lib/solar-term-foodway-map.json'
rows = json.loads(path.read_text(encoding='utf-8'))
book_dishes = [
    'Vegetable spring pancakes', 'Chive and egg stir-fry', 'Ginger-steamed pear',
    'Spring greens and tofu soup', 'Qingtuan with red-bean filling',
    'Shiitake, bamboo-shoot and tofu noodles', 'Start of Summer-inspired mixed rice',
    'Warm tofu with chicory and sesame', 'Corn and edamame vegetable rice',
    'Cucumber sesame noodles', 'Lotus-root and pepper stir-fry',
    'Grass-jelly fruit bowl', 'Pepper, tomato and tofu rice',
    'Braised duck legs with cabbage and pear', 'Lotus root, tofu and mushrooms',
    'Autumn greens and tofu', 'Sesame-dressed greens',
    'White-radish and pork soup', 'Chaoshan-inspired chestnut and mushroom rice',
    'Cabbage, mushroom and tofu soup', 'Brothy beef and radish stew',
    'Pork and Napa-cabbage jiaozi', 'Nanjing-inspired greens rice',
    'Cabbage and shiitake rice-cake stir-fry',
]
related_online = {
    'lichun': 'spring-onion-egg-pancake',
    'jingzhe': 'steamed-pear',
    'chunfen': 'cabbage-tofu',
    'guyu': 'mushroom-noodles',
    'mangzhong': 'pea-rice',
    'xiazhi': 'sesame-cucumber-noodles',
    'qiufen': 'garlic-spinach',
    'shuangjiang': 'radish-pork-soup',
    'xiaoxue': 'cabbage-tofu',
    'daxue': 'radish-beef-pot',
    'dongzhi': 'pork-cabbage-dumplings',
}
assert len(rows) == len(book_dishes) == 24
for number, (row, title) in enumerate(zip(rows, book_dishes, strict=True), 1):
    row['bookDishCandidate'] = title
    row['bookState'] = 'published_v10'
    row['pdfChapter'] = number
    row['siteRecipeId'] = related_online.get(row['termId'])
    row['onlineRelation'] = 'related_variant' if row['siteRecipeId'] else 'no_matching_online_recipe'
path.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
