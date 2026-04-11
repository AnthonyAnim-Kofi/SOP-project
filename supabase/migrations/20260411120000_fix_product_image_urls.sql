-- source.unsplash.com is deprecated / unreliable in browsers; use stable picsum seed URLs.
UPDATE products
SET image = 'https://picsum.photos/seed/qp' || barcode || '/280/280'
WHERE barcode IS NOT NULL AND trim(barcode) <> '';

UPDATE products
SET image = 'https://picsum.photos/seed/qpid-' || id::text || '/280/280'
WHERE (barcode IS NULL OR trim(barcode) = '');
