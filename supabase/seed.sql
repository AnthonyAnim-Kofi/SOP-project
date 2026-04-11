-- QuickPOS Seed Data
-- Run AFTER migrations (`supabase db push`).
-- Default users: see SUPABASE_SETUP.md (`npm run setup:users`).
-- This file seeds the products table.

INSERT INTO products (name, category, barcode, price, quantity, supplier, image) VALUES
-- Beverages
('Coca-Cola 500ml',    'Beverages', '5449000000996', 8.00,  100, 'Coca-Cola Co.',   'https://picsum.photos/seed/qp5449000000996/280/280'),
('Pepsi 500ml',        'Beverages', '0123456789012', 7.50,   80, 'PepsiCo',         'https://picsum.photos/seed/qp0123456789012/280/280'),
('Mineral Water 1.5L', 'Beverages', '9012345678901', 5.00,  120, 'Voltic',          'https://picsum.photos/seed/qp9012345678901/280/280'),
('Orange Juice 1L',    'Beverages', '1100220033004', 14.00,  45, 'Tropicana',       'https://picsum.photos/seed/qp1100220033004/280/280'),
('Energy Drink 250ml', 'Beverages', '1100220033005', 12.00,  60, 'Rush Energy',     'https://picsum.photos/seed/qp1100220033005/280/280'),
('Malt Drink 330ml',   'Beverages', '1100220033006', 6.50,   90, 'Guinness',        'https://picsum.photos/seed/qp1100220033006/280/280'),
-- Bakery
('Bread Loaf',         'Bakery',    '1234567890123', 12.00,  50, 'Local Bakery',    'https://picsum.photos/seed/qp1234567890123/280/280'),
('Butter Croissant',   'Bakery',    '1100220033007', 8.00,   35, 'Local Bakery',    'https://picsum.photos/seed/qp1100220033007/280/280'),
('Meat Pie',           'Bakery',    '1100220033008', 10.00,  40, 'Local Bakery',    'https://picsum.photos/seed/qp1100220033008/280/280'),
('Doughnut (6pk)',     'Bakery',    '1100220033040', 15.00,  30, 'Local Bakery',    'https://picsum.photos/seed/qp1100220033040/280/280'),
-- Dairy
('Milk 1L',            'Dairy',     '2345678901234', 18.00,  60, 'Farm Fresh',      'https://picsum.photos/seed/qp2345678901234/280/280'),
('Eggs (12 pack)',     'Dairy',     '6789012345678', 22.00,  30, 'Farm Fresh',      'https://picsum.photos/seed/qp6789012345678/280/280'),
('Yoghurt 500ml',      'Dairy',     '1100220033009', 15.00,  50, 'FanMilk',         'https://picsum.photos/seed/qp1100220033009/280/280'),
('Cheese Block 250g',  'Dairy',     '1100220033010', 28.00,  25, 'Farm Fresh',      'https://picsum.photos/seed/qp1100220033010/280/280'),
('Butter 250g',        'Dairy',     '1100220033011', 20.00,  40, 'Farm Fresh',      'https://picsum.photos/seed/qp1100220033011/280/280'),
-- Grains
('Rice 5kg',           'Grains',    '3456789012345', 85.00,  40, 'Rice World',      'https://picsum.photos/seed/qp3456789012345/280/280'),
('Spaghetti 500g',     'Grains',    '1100220033012', 10.00,  75, 'Golden Penny',    'https://picsum.photos/seed/qp1100220033012/280/280'),
('Instant Noodles (5pk)','Grains',  '1100220033013', 12.00, 100, 'Indomie',         'https://picsum.photos/seed/qp1100220033013/280/280'),
('Flour 2kg',          'Grains',    '1100220033041', 25.00,  55, 'Golden Penny',    'https://picsum.photos/seed/qp1100220033041/280/280'),
-- Groceries
('Sugar 1kg',          'Groceries', '4567890123456', 15.00,  70, 'Sweet Plus',      'https://picsum.photos/seed/qp4567890123456/280/280'),
('Cooking Oil 1L',     'Groceries', '5678901234567', 35.00,  45, 'Oil Corp',        'https://picsum.photos/seed/qp5678901234567/280/280'),
('Tomato Paste 400g',  'Groceries', '1100220033014', 8.00,   80, 'Gino',            'https://picsum.photos/seed/qp1100220033014/280/280'),
('Salt 1kg',           'Groceries', '1100220033015', 4.00,  100, 'Dangote',         'https://picsum.photos/seed/qp1100220033015/280/280'),
('Tea Bags (25pk)',     'Groceries', '1100220033016', 18.00,  55, 'Lipton',          'https://picsum.photos/seed/qp1100220033016/280/280'),
('Coffee 200g',        'Groceries', '1100220033042', 32.00,  35, 'Nescafe',         'https://picsum.photos/seed/qp1100220033042/280/280'),
-- Fruits & Vegetables
('Tomatoes 1kg',       'Fruits & Vegetables','7890123456789', 10.00, 55, 'Local Farm','https://picsum.photos/seed/qp7890123456789/280/280'),
('Onions 1kg',         'Fruits & Vegetables','1100220033017', 8.00,  65, 'Local Farm','https://picsum.photos/seed/qp1100220033017/280/280'),
('Bananas (Bunch)',    'Fruits & Vegetables','1100220033018', 6.00,  40, 'Local Farm','https://picsum.photos/seed/qp1100220033018/280/280'),
('Apples (6pk)',       'Fruits & Vegetables','1100220033043', 24.00, 30, 'Import Fruits','https://picsum.photos/seed/qp1100220033043/280/280'),
-- Meat
('Chicken Breast 1kg', 'Meat',      '8901234567890', 55.00,  25, 'Butchery Plus',   'https://picsum.photos/seed/qp8901234567890/280/280'),
('Beef Mince 500g',    'Meat',      '1100220033019', 45.00,  20, 'Butchery Plus',   'https://picsum.photos/seed/qp1100220033019/280/280'),
('Sardines Tin 155g',  'Meat',      '1100220033020', 12.00,  70, 'Titus',           'https://picsum.photos/seed/qp1100220033020/280/280'),
('Sausages 500g',      'Meat',      '1100220033044', 30.00,  35, 'Butchery Plus',   'https://picsum.photos/seed/qp1100220033044/280/280'),
-- Toiletries
('Soap Bar',           'Toiletries','1122334455667',  8.50,  90, 'Clean Corp',      'https://picsum.photos/seed/qp1122334455667/280/280'),
('Toothpaste 100ml',   'Toiletries','1100220033021', 10.00,  65, 'Colgate',         'https://picsum.photos/seed/qp1100220033021/280/280'),
('Tissue Roll (4pk)',  'Toiletries','1100220033022', 16.00,  50, 'Softcare',         'https://picsum.photos/seed/qp1100220033022/280/280'),
('Shampoo 400ml',      'Toiletries','1100220033045', 22.00,  40, 'Head & Shoulders','https://picsum.photos/seed/qp1100220033045/280/280'),
('Deodorant Spray',    'Toiletries','1100220033046', 18.00,  55, 'Nivea',           'https://picsum.photos/seed/qp1100220033046/280/280'),
-- Snacks
('Chocolate Bar',      'Snacks',    '1100220033023',  6.00,  80, 'Cadbury',         'https://picsum.photos/seed/qp1100220033023/280/280'),
('Potato Chips 150g',  'Snacks',    '1100220033024',  9.00,  60, 'Pringles',        'https://picsum.photos/seed/qp1100220033024/280/280'),
('Biscuits Pack',      'Snacks',    '1100220033025',  5.00, 110, 'McVities',        'https://picsum.photos/seed/qp1100220033025/280/280'),
('Popcorn 100g',       'Snacks',    '1100220033047',  4.00,  75, 'PopMaster',       'https://picsum.photos/seed/qp1100220033047/280/280'),
-- Household
('Detergent 1kg',      'Household', '1100220033026', 22.00,  45, 'Omo',             'https://picsum.photos/seed/qp1100220033026/280/280'),
('Dishwashing Liquid', 'Household', '1100220033027', 14.00,  55, 'Morning Fresh',   'https://picsum.photos/seed/qp1100220033027/280/280'),
('Bleach 1L',          'Household', '1100220033048', 10.00,  40, 'Hypo',            'https://picsum.photos/seed/qp1100220033048/280/280'),
('Trash Bags (20pk)',  'Household', '1100220033049', 12.00,  60, 'Clean Corp',      'https://picsum.photos/seed/qp1100220033049/280/280'),
-- Electronics
('Wireless Earbuds',   'Electronics','2200330044001',120.00, 15, 'TechZone',        'https://picsum.photos/seed/qp2200330044001/280/280'),
('Bluetooth Speaker',  'Electronics','2200330044002',180.00, 10, 'TechZone',        'https://picsum.photos/seed/qp2200330044002/280/280'),
('USB-C Cable 1m',     'Electronics','2200330044003', 25.00, 50, 'TechZone',        'https://picsum.photos/seed/qp2200330044003/280/280'),
('Power Bank 10000mAh','Electronics','2200330044004',150.00, 20, 'Anker',           'https://picsum.photos/seed/qp2200330044004/280/280'),
('LED Desk Lamp',      'Electronics','2200330044005', 95.00, 12, 'LightCo',         'https://picsum.photos/seed/qp2200330044005/280/280'),
('Wall Charger 20W',   'Electronics','2200330044006', 45.00, 35, 'Anker',           'https://picsum.photos/seed/qp2200330044006/280/280'),
('HDMI Cable 2m',      'Electronics','2200330044007', 35.00, 30, 'TechZone',        'https://picsum.photos/seed/qp2200330044007/280/280'),
('Wireless Mouse',     'Electronics','2200330044008', 65.00, 25, 'Logitech',        'https://picsum.photos/seed/qp2200330044008/280/280'),
-- Accessories
('Phone Case (Universal)','Accessories','3300440055001', 30.00, 40, 'CaseMate',     'https://picsum.photos/seed/qp3300440055001/280/280'),
('Screen Protector',   'Accessories','3300440055002', 15.00,  60, 'CaseMate',       'https://picsum.photos/seed/qp3300440055002/280/280'),
('Sunglasses',         'Accessories','3300440055003', 55.00,  20, 'FashionHub',     'https://picsum.photos/seed/qp3300440055003/280/280'),
('Wristwatch',         'Accessories','3300440055004',250.00,   8, 'TimeCo',         'https://picsum.photos/seed/qp3300440055004/280/280'),
('Leather Wallet',     'Accessories','3300440055005', 75.00,  18, 'FashionHub',     'https://picsum.photos/seed/qp3300440055005/280/280'),
('Tote Bag',           'Accessories','3300440055006', 45.00,  22, 'FashionHub',     'https://picsum.photos/seed/qp3300440055006/280/280'),
-- Clothing
('Plain T-Shirt (M)',  'Clothing',  '4400550066001', 40.00,  30, 'TextilePro',      'https://picsum.photos/seed/qp4400550066001/280/280'),
('Baseball Cap',       'Clothing',  '4400550066002', 25.00,  35, 'TextilePro',      'https://picsum.photos/seed/qp4400550066002/280/280'),
('Cotton Socks (3pk)', 'Clothing',  '4400550066003', 18.00,  50, 'TextilePro',      'https://picsum.photos/seed/qp4400550066003/280/280'),
('Denim Jeans (32)',   'Clothing',  '4400550066004',120.00,  15, 'FashionHub',      'https://picsum.photos/seed/qp4400550066004/280/280'),
('Hoodie (L)',         'Clothing',  '4400550066005', 85.00,  20, 'TextilePro',      'https://picsum.photos/seed/qp4400550066005/280/280'),
-- Stationery
('Notebook A5',        'Stationery','5500660077001',  8.00,  70, 'PaperPlus',       'https://picsum.photos/seed/qp5500660077001/280/280'),
('Ballpoint Pen (5pk)','Stationery','5500660077002',  6.00, 100, 'Bic',             'https://picsum.photos/seed/qp5500660077002/280/280'),
('Sticky Notes (Pack)','Stationery','5500660077003',  5.00,  80, 'PaperPlus',       'https://picsum.photos/seed/qp5500660077003/280/280'),
('A4 Paper Ream',      'Stationery','5500660077004', 35.00,  25, 'PaperPlus',       'https://picsum.photos/seed/qp5500660077004/280/280'),
('Stapler',            'Stationery','5500660077005', 15.00,  30, 'PaperPlus',       'https://picsum.photos/seed/qp5500660077005/280/280'),
('Highlighters (4pk)', 'Stationery','5500660077006', 10.00,  45, 'PaperPlus',       'https://picsum.photos/seed/qp5500660077006/280/280')
ON CONFLICT (barcode) DO UPDATE SET image = EXCLUDED.image;
