PRAGMA foreign_keys = ON;

-- These products are available through the explicitly labelled Stripe Test checkout.
-- Live payment remains disabled; files are delivered only after verified test payment.
UPDATE commerce_products
SET status='content_ready', visibility='preview', updated_at='2026-09-21T00:00:00.000Z'
WHERE id IN ('beginner-strength-kit','consistency-restart-kit','planning-progress-kit');

UPDATE commerce_product_versions
SET release_status='content_ready',
    release_notes='Complete verified private files with Stripe Test checkout, entitlement and private delivery.'
WHERE product_id IN ('beginner-strength-kit','consistency-restart-kit','planning-progress-kit')
  AND version='1.0';
