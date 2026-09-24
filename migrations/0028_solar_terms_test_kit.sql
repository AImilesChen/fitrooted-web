PRAGMA foreign_keys = ON;

-- This is a one-time Stripe Test product. The four full files live in a private
-- R2 bucket and are released only by the authenticated, signed download route.
INSERT OR IGNORE INTO commerce_products(id,slug,sku,title,kind,status,visibility,created_at,updated_at)
VALUES('24-solar-terms-kit','24-solar-terms-kit','24-solar-terms-kit-v1','A Year with the 24 Solar Terms','kit','content_ready','preview','2026-09-24T00:00:00.000Z','2026-09-24T00:00:00.000Z');

INSERT OR IGNORE INTO commerce_product_versions(product_id,version,amount_cents,currency,release_status,release_notes,released_at)
VALUES('24-solar-terms-kit','1.0',1400,'usd','content_ready','Four versioned PDFs: print and mobile books, observation booklet, verified 2026 calendar. Stripe Test only.',NULL);

INSERT OR IGNORE INTO commerce_product_files(id,product_id,product_version,role,title,format,filename,pages,delivery_status,public_download,sort_order,sha256,bytes) VALUES
('solar-main-print','24-solar-terms-kit','1.0','guide','Main Book · Print Edition','PDF','FitRooted-24-Solar-Terms-main-book-print-v10.pdf',77,'ready',0,1,'60e9bd3c116a5a04b9c0ba67d2144103f8aa83160a8410cd0ce6a62eb73f0766',17857972),
('solar-main-mobile','24-solar-terms-kit','1.0','mobile_edition','Main Book · Mobile Edition','PDF','FitRooted-24-Solar-Terms-main-book-mobile-v10.pdf',147,'ready',0,2,'2e0e3a935f8670aeae31225d4292bc7d597e6c195206fd76299bead4f698baf4',17917435),
('solar-observation','24-solar-terms-kit','1.0','workbook','24-Term Observation Booklet','PDF','FitRooted-24-Solar-Terms-observation-booklet-v8.pdf',26,'ready',0,3,'e03feb3977b40be064487c8e48bc654619e12e6053d583c87384dbab67d53350',134163),
('solar-calendar-2026','24-solar-terms-kit','1.0','calendar','Verified 2026 Calendar','PDF','FitRooted-24-Solar-Terms-2026-calendar-supplement.pdf',1,'ready',0,4,'06f77eadd23e1e0dd936915cdfde433425edc8a65cd93b2f60d68b2e510a262f',87727);
