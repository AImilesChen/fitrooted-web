PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS commerce_products (
 id TEXT PRIMARY KEY,
 slug TEXT NOT NULL UNIQUE,
 sku TEXT NOT NULL UNIQUE,
 title TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('legacy_guide','free_pack','kit','toolkit','bundle')),
 status TEXT NOT NULL CHECK(status IN ('legacy','published','content_ready','planned','withdrawn')),
 visibility TEXT NOT NULL CHECK(visibility IN ('public','preview','hidden')),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS commerce_product_versions (
 product_id TEXT NOT NULL REFERENCES commerce_products(id),
 version TEXT NOT NULL,
 amount_cents INTEGER NOT NULL CHECK(amount_cents>=0),
 currency TEXT NOT NULL,
 release_status TEXT NOT NULL CHECK(release_status IN ('legacy','published','content_ready','planned','withdrawn')),
 release_notes TEXT NOT NULL DEFAULT '',
 released_at TEXT,
 PRIMARY KEY(product_id,version)
);

CREATE TABLE IF NOT EXISTS commerce_product_files (
 id TEXT PRIMARY KEY,
 product_id TEXT NOT NULL,
 product_version TEXT NOT NULL,
 role TEXT NOT NULL,
 title TEXT NOT NULL,
 format TEXT NOT NULL,
 filename TEXT,
 pages TEXT,
 delivery_status TEXT NOT NULL CHECK(delivery_status IN ('ready','editorial_layout_pending','build_pending','withdrawn')),
 public_download INTEGER NOT NULL DEFAULT 0 CHECK(public_download IN (0,1)),
 sort_order INTEGER NOT NULL DEFAULT 0,
 sha256 TEXT,
 bytes INTEGER,
 FOREIGN KEY(product_id,product_version) REFERENCES commerce_product_versions(product_id,version)
);
CREATE INDEX IF NOT EXISTS commerce_files_product ON commerce_product_files(product_id,product_version,sort_order);

CREATE TABLE IF NOT EXISTS commerce_bundle_items (
 bundle_product_id TEXT NOT NULL,
 bundle_version TEXT NOT NULL,
 child_product_id TEXT NOT NULL,
 child_version TEXT NOT NULL,
 sort_order INTEGER NOT NULL,
 PRIMARY KEY(bundle_product_id,bundle_version,child_product_id,child_version),
 FOREIGN KEY(bundle_product_id,bundle_version) REFERENCES commerce_product_versions(product_id,version),
 FOREIGN KEY(child_product_id,child_version) REFERENCES commerce_product_versions(product_id,version)
);

CREATE TABLE IF NOT EXISTS commerce_kit_sections (
 product_id TEXT NOT NULL,
 product_version TEXT NOT NULL,
 section_id TEXT NOT NULL,
 title TEXT NOT NULL,
 purpose TEXT NOT NULL,
 sort_order INTEGER NOT NULL,
 PRIMARY KEY(product_id,product_version,section_id),
 FOREIGN KEY(product_id,product_version) REFERENCES commerce_product_versions(product_id,version)
);

CREATE TABLE IF NOT EXISTS commerce_content_links (
 product_id TEXT NOT NULL,
 product_version TEXT NOT NULL,
 section_id TEXT NOT NULL,
 link_type TEXT NOT NULL CHECK(link_type IN ('knowledge','source','tool')),
 link_id TEXT NOT NULL,
 sort_order INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(product_id,product_version,section_id,link_type,link_id),
 FOREIGN KEY(product_id,product_version,section_id) REFERENCES commerce_kit_sections(product_id,product_version,section_id)
);

CREATE TABLE IF NOT EXISTS commerce_order_items (
 order_id TEXT NOT NULL REFERENCES pdf_orders(id),
 line_number INTEGER NOT NULL,
 product_id TEXT NOT NULL,
 product_version TEXT NOT NULL,
 amount_cents INTEGER NOT NULL CHECK(amount_cents>=0),
 PRIMARY KEY(order_id,line_number),
 FOREIGN KEY(product_id,product_version) REFERENCES commerce_product_versions(product_id,version)
);

CREATE TABLE IF NOT EXISTS commerce_entitlements (
 id TEXT PRIMARY KEY,
 user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 product_id TEXT NOT NULL,
 product_version TEXT NOT NULL,
 source_order_id TEXT REFERENCES pdf_orders(id) ON DELETE SET NULL,
 status TEXT NOT NULL CHECK(status IN ('active','revoked')),
 granted_at TEXT NOT NULL,
 revoked_at TEXT,
 UNIQUE(user_id,product_id,product_version,source_order_id),
 FOREIGN KEY(product_id,product_version) REFERENCES commerce_product_versions(product_id,version)
);
CREATE INDEX IF NOT EXISTS commerce_entitlement_owner ON commerce_entitlements(user_id,status,granted_at);

INSERT OR IGNORE INTO commerce_products VALUES
 ('fat-loss-strength-starter-guide','fat-loss-strength-starter','starter-v1','Fat Loss & Strength Starter Guide','legacy_guide','legacy','hidden','2026-09-07T00:00:00.000Z','2026-09-07T00:00:00.000Z'),
 ('free-fat-loss-starter-pack','free-fat-loss-starter-pack','free-fat-loss-starter-pack-v1','Free Fat Loss Starter Pack','free_pack','published','public','2026-09-21T00:00:00.000Z','2026-09-21T00:00:00.000Z'),
 ('fat-loss-starter-kit','fat-loss-starter-kit','fat-loss-starter-kit-v1','Fat Loss Starter Kit','kit','content_ready','preview','2026-09-21T00:00:00.000Z','2026-09-21T00:00:00.000Z'),
 ('beginner-strength-kit','beginner-strength-kit','beginner-strength-kit-v1','Beginner Strength Kit','kit','planned','hidden','2026-09-21T00:00:00.000Z','2026-09-21T00:00:00.000Z'),
 ('consistency-restart-kit','consistency-restart-kit','consistency-restart-kit-v1','Consistency & Restart Kit','kit','planned','hidden','2026-09-21T00:00:00.000Z','2026-09-21T00:00:00.000Z'),
 ('planning-progress-kit','planning-progress-kit','planning-progress-kit-v1','12-Week Planning & Progress Kit','toolkit','planned','hidden','2026-09-21T00:00:00.000Z','2026-09-21T00:00:00.000Z'),
 ('complete-starter-bundle','complete-starter-bundle','complete-starter-bundle-v1','Complete Starter Bundle','bundle','planned','hidden','2026-09-21T00:00:00.000Z','2026-09-21T00:00:00.000Z');

INSERT OR IGNORE INTO commerce_product_versions(product_id,version,amount_cents,currency,release_status,release_notes,released_at) VALUES
 ('fat-loss-strength-starter-guide','1.0',900,'usd','legacy','Original 16-page guide retained for existing owners.','2026-09-07T00:00:00.000Z'),
 ('free-fat-loss-starter-pack','1.0',0,'usd','published','Eight-page public starter pack.','2026-09-21T00:00:00.000Z'),
 ('fat-loss-starter-kit','1.0',1400,'usd','content_ready','Eight refined paid files complete and verified; private delivery and checkout activation remain separate release steps.',NULL),
 ('beginner-strength-kit','1.0',1200,'usd','planned','Not for sale.',NULL),
 ('consistency-restart-kit','1.0',900,'usd','planned','Not for sale.',NULL),
 ('planning-progress-kit','1.0',700,'usd','planned','Not for sale.',NULL),
 ('complete-starter-bundle','1.0',2700,'usd','planned','Cannot publish until every included product is independently deliverable.',NULL);

INSERT OR IGNORE INTO commerce_product_files(id,product_id,product_version,role,title,format,filename,pages,delivery_status,public_download,sort_order) VALUES
 ('legacy-starter-pdf','fat-loss-strength-starter-guide','1.0','guide','Original Starter Guide','PDF','fitrooted-fat-loss-strength-starter-v1.pdf','16','ready',0,1),
 ('free-starter-pack-pdf','free-fat-loss-starter-pack','1.0','starter_pack','Free Fat Loss Starter Pack','PDF','free-fat-loss-starter-pack-v1.pdf','8','ready',1,1),
 ('fat-loss-start-here','fat-loss-starter-kit','1.0','start_here','Start Here','PDF','fat-loss-starter-kit-start-here-v1.pdf','6','ready',0,1),
 ('fat-loss-core-guide','fat-loss-starter-kit','1.0','guide','Core Guide','PDF','fat-loss-starter-kit-core-guide-v1.pdf','24','ready',0,2),
 ('fat-loss-workbook','fat-loss-starter-kit','1.0','workbook','Starter Workbook','PDF','fat-loss-starter-kit-workbook-v1.pdf','13','ready',0,3),
 ('fat-loss-weekly-planner','fat-loss-starter-kit','1.0','planner','Weekly Planner','PDF','fat-loss-starter-kit-weekly-planner-v1.pdf','4','ready',0,4),
 ('fat-loss-progress-tracker','fat-loss-starter-kit','1.0','tracker','12-Week Progress Tracker','PDF','fat-loss-starter-kit-12-week-tracker-v1.pdf','17','ready',0,5),
 ('fat-loss-quick-cards','fat-loss-starter-kit','1.0','reference_cards','Six Quick Reference Cards','PDF','fat-loss-starter-kit-quick-cards-v1.pdf','3','ready',0,6),
 ('fat-loss-digital-tracker','fat-loss-starter-kit','1.0','spreadsheet','Digital Tracker','XLSX','fat-loss-starter-kit-12-week-tracker-v1.xlsx',NULL,'ready',0,7),
 ('fat-loss-knowledge-map','fat-loss-starter-kit','1.0','knowledge_map','30 Questions to Understand Fat Loss','PDF','fat-loss-starter-kit-knowledge-map-v1.pdf','6','ready',0,8);

UPDATE commerce_product_files SET sha256='dc971550da68580fbd9edd2e9751c95ad1b0b56f460c8f2bbc787a164bc00803',bytes=17428 WHERE id='free-starter-pack-pdf';
UPDATE commerce_product_files SET sha256='5b4335cfa9ea741f5861f948ffd5696db244eb83a792e072891affa01cd4b550',bytes=12666 WHERE id='fat-loss-start-here';
UPDATE commerce_product_files SET sha256='19fdf2827860b0227e65435170b4dab4445a5cf0c1f53fd68124a8cbca890457',bytes=75155 WHERE id='fat-loss-core-guide';
UPDATE commerce_product_files SET sha256='9333c5705e8cd7d935c4bb51d5f9f71da0150b9b575ba609b60c6ec44e373c99',bytes=23779 WHERE id='fat-loss-workbook';
UPDATE commerce_product_files SET sha256='fbabea4cb9d37b069b4cceeef61f5b3cac9d15c54e6237b0495ecf3a26c20e1f',bytes=8002 WHERE id='fat-loss-weekly-planner';
UPDATE commerce_product_files SET sha256='5ad8adf1c490192d8dd5859a7db9d76dd271ba383369cdcefaa6f0d00c1058ad',bytes=23228 WHERE id='fat-loss-progress-tracker';
UPDATE commerce_product_files SET sha256='593cf5858a3f34add8f61bdcf299bd9b4af766434ea74184a35c6cffe67421b6',bytes=8296 WHERE id='fat-loss-quick-cards';
UPDATE commerce_product_files SET sha256='71238eb8f0055eaada6b86de68d28dc7cdf7efdefea986376d8263943cafb5da',bytes=19106 WHERE id='fat-loss-digital-tracker';
UPDATE commerce_product_files SET sha256='d77d5897c6ebc51d1dd73efd341031a7ca902756240121af02d0c60699dee5c0',bytes=19968 WHERE id='fat-loss-knowledge-map';

INSERT OR IGNORE INTO commerce_kit_sections(product_id,product_version,section_id,title,purpose,sort_order) VALUES
 ('fat-loss-starter-kit','1.0','understand-fat-loss','Understand fat loss','Separate changes in body weight from claims about body fat, and organise realistic questions before choosing an action.',1),
 ('fat-loss-starter-kit','1.0','strength-foundations','Strength foundations','Understand major muscle groups, beginner learning routes, equipment choices and gradual progression without prescribing an individual programme.',2),
 ('fat-loss-starter-kit','1.0','cardio-and-activity','Cardio and everyday activity','Compare aerobic activity, walking and strength work, then identify realistic opportunities in the week.',3),
 ('fat-loss-starter-kit','1.0','everyday-food','Everyday food structure','Use familiar meals, food groups and labels to organise shopping without calorie prescriptions or guaranteed outcomes.',4),
 ('fat-loss-starter-kit','1.0','common-questions','Common questions','Answer frequent starting questions and link every explanation back to the free FitRooted knowledge library.',5),
 ('fat-loss-starter-kit','1.0','build-your-structure','Build your starting structure','Turn what the reader has learned into a main option, a lower-effort backup and one review question.',6),
 ('free-fat-loss-starter-pack','1.0','five-questions','Five common starting questions','Short, bounded explanations with links to complete answers.',1),
 ('free-fat-loss-starter-pack','1.0','weekly-sheet','One-week starting sheet','A printable main option, backup option and review prompt.',2),
 ('free-fat-loss-starter-pack','1.0','starter-checklist','Starter checklist','A short check before turning information into an activity plan.',3);

INSERT OR IGNORE INTO commerce_content_links(product_id,product_version,section_id,link_type,link_id,sort_order) VALUES
 ('fat-loss-starter-kit','1.0','understand-fat-loss','knowledge','fat-loss-expectations',1),
 ('fat-loss-starter-kit','1.0','understand-fat-loss','knowledge','strength-and-cardio',2),
 ('fat-loss-starter-kit','1.0','understand-fat-loss','source','hhs-guidelines',3),
 ('fat-loss-starter-kit','1.0','strength-foundations','knowledge','strength-and-cardio',1),
 ('fat-loss-starter-kit','1.0','strength-foundations','knowledge','home-equipment',2),
 ('fat-loss-starter-kit','1.0','strength-foundations','knowledge','two-days-a-week',3),
 ('fat-loss-starter-kit','1.0','strength-foundations','source','cdc-activity',4),
 ('fat-loss-starter-kit','1.0','strength-foundations','source','hhs-guidelines',5),
 ('fat-loss-starter-kit','1.0','cardio-and-activity','knowledge','strength-and-cardio',1),
 ('fat-loss-starter-kit','1.0','cardio-and-activity','knowledge','two-days-a-week',2),
 ('fat-loss-starter-kit','1.0','cardio-and-activity','source','cdc-activity',3),
 ('fat-loss-starter-kit','1.0','cardio-and-activity','source','hhs-questions',4),
 ('fat-loss-starter-kit','1.0','everyday-food','knowledge','balanced-meals',1),
 ('fat-loss-starter-kit','1.0','everyday-food','source','nhs-eatwell',2),
 ('fat-loss-starter-kit','1.0','common-questions','knowledge','fat-loss-expectations',1),
 ('fat-loss-starter-kit','1.0','common-questions','knowledge','staying-consistent',2),
 ('fat-loss-starter-kit','1.0','common-questions','source','niddk-start',3),
 ('fat-loss-starter-kit','1.0','build-your-structure','knowledge','staying-consistent',1),
 ('fat-loss-starter-kit','1.0','build-your-structure','source','hhs-questions',2),
 ('fat-loss-starter-kit','1.0','build-your-structure','source','niddk-start',3),
 ('free-fat-loss-starter-pack','1.0','five-questions','knowledge','strength-and-cardio',1),
 ('free-fat-loss-starter-pack','1.0','five-questions','knowledge','two-days-a-week',2),
 ('free-fat-loss-starter-pack','1.0','five-questions','knowledge','home-equipment',3),
 ('free-fat-loss-starter-pack','1.0','five-questions','knowledge','staying-consistent',4),
 ('free-fat-loss-starter-pack','1.0','weekly-sheet','tool','weekly-starting-sheet',1),
 ('free-fat-loss-starter-pack','1.0','starter-checklist','tool','starter-checklist',1);

INSERT OR IGNORE INTO commerce_bundle_items VALUES
 ('complete-starter-bundle','1.0','fat-loss-starter-kit','1.0',1),
 ('complete-starter-bundle','1.0','beginner-strength-kit','1.0',2),
 ('complete-starter-bundle','1.0','consistency-restart-kit','1.0',3),
 ('complete-starter-bundle','1.0','planning-progress-kit','1.0',4);

INSERT OR IGNORE INTO commerce_order_items(order_id,line_number,product_id,product_version,amount_cents)
 SELECT id,1,'fat-loss-strength-starter-guide',product_version,amount_cents FROM pdf_orders WHERE sku='starter-v1';

INSERT OR IGNORE INTO commerce_entitlements(id,user_id,product_id,product_version,source_order_id,status,granted_at,revoked_at)
 SELECT 'legacy-' || id,user_id,'fat-loss-strength-starter-guide',product_version,id,
 CASE WHEN status='paid' THEN 'active' ELSE 'revoked' END,
 created_at,CASE WHEN status='paid' THEN NULL ELSE updated_at END
 FROM pdf_orders WHERE sku='starter-v1' AND status IN ('paid','refunded');
