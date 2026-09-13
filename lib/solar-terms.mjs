// Names/order: Hong Kong Observatory, The 24 Solar Terms. Months are approximate.
// Meal associations below are original editorial ideas, not historical food prescriptions.
export const solarTerms=[
 ['lichun','立春','Spring begins','February','spring','A beginning is an invitation to notice change.','Choose one leafy vegetable available at your local shop.'],
 ['yushui','雨水','Rain water','February','spring','The name evokes the seasonal return of rain.','Prepare a warm bowl and a short shopping list for a wet day.'],
 ['jingzhe','惊蛰','Insects awaken','March','spring','The name connects the calendar with awakening insects.','Notice a new vegetable at the market and learn one way to cook it.'],
 ['chunfen','春分','Spring equinox','March','spring','An equinox is an astronomical turning point in the year.','Choose a meal with a grain, vegetables and egg or tofu.'],
 ['qingming','清明','Clear and bright','April','spring','A name associated with clarity and brightness in the seasonal cycle.','Keep a simple cooked meal ready to prepare after a day outdoors.'],
 ['guyu','谷雨','Grain rain','April','spring','The name links rain and grain in the agricultural calendar.','Try a savoury grain bowl with vegetables you can buy locally.'],
 ['lixia','立夏','Summer begins','May','summer','This marks the start of summer in the traditional sequence.','Choose a shorter cooking session that fits your day.'],
 ['xiaoman','小满','Grain buds','May','summer','The name points to growth before full maturity.','Buy only the vegetables you expect to use this week.'],
 ['mangzhong','芒种','Grain in ear','June','summer','An agricultural name referring to awned grains.','Explore rice or noodles as a base for a practical meal.'],
 ['xiazhi','夏至','Summer solstice','June','summer','The June solstice is a northern-hemisphere seasonal marker.','Plan preparation at a convenient time; keep chilled food chilled.'],
 ['xiaoshu','小暑','Minor heat','July','summer','Heat is part of the traditional name, not a local forecast.','Choose a quick one-pan vegetable accompaniment.'],
 ['dashu','大暑','Major heat','July','summer','The sequence moves to a stronger expression of summer heat.','Cook only what you need, or cool and store leftovers promptly.'],
 ['liqiu','立秋','Autumn begins','August','autumn','Autumn begins in the calendar even where the weather stays warm.','Review what is available locally before choosing your week.'],
 ['chushu','处暑','End of heat','August','autumn','The name evokes a transition out of heat.','Keep a quick alternative for evenings when plans change.'],
 ['bailu','白露','White dew','September','autumn','Dew gives this term its visual identity.','Try a warm breakfast if that suits your preference.'],
 ['qiufen','秋分','Autumn equinox','September','autumn','The September equinox marks another astronomical turning point.','Review which meals you enjoyed and save them for another week.'],
 ['hanlu','寒露','Cold dew','October','autumn','The calendar name evokes cooler dew.','Explore mushrooms and a vegetable you already know how to cook.'],
 ['shuangjiang','霜降','Frost descends','October','autumn','Frost is a seasonal image; local conditions may differ.','Make a shopping list before buying ingredients for warm bowls.'],
 ['lidong','立冬','Winter begins','November','winter','The traditional sequence turns toward winter.','Choose a familiar recipe and prepare ingredients before cooking.'],
 ['xiaoxue','小雪','Minor snow','November','winter','Snow appears as a calendar image, not a weather guarantee.','Use accessible produce, including suitable frozen vegetables.'],
 ['daxue','大雪','Major snow','December','winter','The name deepens the winter imagery of the sequence.','Pick a pantry grain and combine it with vegetables and tofu or egg.'],
 ['dongzhi','冬至','Winter solstice','December','winter','The December solstice is a northern-hemisphere seasonal marker.','Share a freshly cooked meal or scale the quantities for one person.'],
 ['xiaohan','小寒','Minor cold','January','winter','Cold gives this term its traditional name.','A warm porridge can be a cooking preference for the morning.'],
 ['dahan','大寒','Major cold','January','winter','The last term leads back toward the next spring beginning.','Review your saved menu and keep the meals that were easy to make.'],
].map(([id,chinese,title,month,season,meaning,prompt])=>({id,chinese,title,month,season,meaning,prompt}));

export const termDishes=[
 ['garlic-spinach','scallion-flatbread','tomato-egg-soup'],['radish-pork-soup','steamed-pork-patty','egg-congee'],['stir-fried-beansprouts','celery-tofu-stir-fry','spring-onion-egg-pancake'],['sesame-spinach-salad','pork-cabbage-dumplings','fish-tofu-soup'],['pork-spinach-wontons','scallion-tofu','garlic-broccoli'],['chicken-sweetcorn-soup','scallion-beef','hand-torn-cabbage'],
 ['cucumber-vinegar-salad','shrimp-tofu-pot','corn-egg-noodle-breakfast'],['steamed-garlic-aubergine','tomato-egg','mung-bean-soup'],['scallion-oil-noodles','stir-fried-beansprouts','ginger-steamed-fish'],['sesame-cucumber-noodles','scallion-tofu','tomato-egg-soup'],['pork-egg-stir-fry','garlic-broccoli','chicken-sweetcorn-soup'],['mung-bean-soup','cucumber-vinegar-salad','steamed-tofu-mushrooms'],
 ['mushroom-steamed-chicken','ginger-steamed-pumpkin','steamed-pear'],['celery-tofu-stir-fry','vinegar-potato-shreds','fish-tofu-soup'],['pumpkin-rice-breakfast','steamed-pork-patty','hand-torn-cabbage'],['pumpkin-milk-soup','chicken-potato-braise','garlic-spinach'],['steamed-radish-meatballs','mushroom-steamed-chicken','sesame-sweet-potato-cakes'],['radish-beef-pot','ginger-sweet-potato-soup','steamed-tofu-mushrooms'],
 ['radish-pork-soup','potato-egg-pancakes','garlic-broccoli'],['chicken-potato-braise','ginger-steamed-pumpkin','steamed-milk-egg'],['radish-beef-pot','pork-cabbage-dumplings','hand-torn-cabbage'],['pork-spinach-wontons','steamed-radish-meatballs','ginger-sweet-potato-soup'],['tomato-potato-beef','cabbage-tofu','radish-egg-pancakes'],['chicken-ginger-congee','steamed-pork-patty','sesame-sweet-potato-cakes']
];
