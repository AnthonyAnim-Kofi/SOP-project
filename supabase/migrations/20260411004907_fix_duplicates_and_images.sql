-- ─────────────────────────────────────────────────────────────────────────────
-- Fix: Remove duplicate products (keep lowest id per name) +
--      Add unique constraint on barcode +
--      Update product images to category-appropriate photos
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Delete duplicates — keep only the row with the smallest id per name
DELETE FROM products
WHERE id NOT IN (
  SELECT MIN(id) FROM products GROUP BY name
);

-- 2. Add unique constraint on barcode so seeds never duplicate again
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_barcode
  ON products (barcode)
  WHERE barcode IS NOT NULL;

-- 3. Update product images to real, category-appropriate photos
UPDATE products SET image =
  CASE name
    -- Beverages
    WHEN 'Coca-Cola 500ml'       THEN 'https://source.unsplash.com/300x300/?coca-cola,soda,can&sig=101'
    WHEN 'Pepsi 500ml'           THEN 'https://source.unsplash.com/300x300/?pepsi,cola,can&sig=102'
    WHEN 'Mineral Water 1.5L'    THEN 'https://source.unsplash.com/300x300/?water,bottle,drink&sig=103'
    WHEN 'Orange Juice 1L'       THEN 'https://source.unsplash.com/300x300/?orange-juice,fresh,drink&sig=104'
    WHEN 'Energy Drink 250ml'    THEN 'https://source.unsplash.com/300x300/?energy-drink,can,red&sig=105'
    WHEN 'Malt Drink 330ml'      THEN 'https://source.unsplash.com/300x300/?malt,beer,can&sig=106'
    -- Bakery
    WHEN 'Bread Loaf'            THEN 'https://source.unsplash.com/300x300/?bread,loaf,bakery&sig=201'
    WHEN 'Butter Croissant'      THEN 'https://source.unsplash.com/300x300/?croissant,pastry,bakery&sig=202'
    WHEN 'Meat Pie'              THEN 'https://source.unsplash.com/300x300/?meat-pie,pastry,baked&sig=203'
    WHEN 'Doughnut (6pk)'        THEN 'https://source.unsplash.com/300x300/?doughnut,donut,sweet&sig=204'
    -- Dairy
    WHEN 'Milk 1L'               THEN 'https://source.unsplash.com/300x300/?milk,dairy,white&sig=301'
    WHEN 'Eggs (12 pack)'        THEN 'https://source.unsplash.com/300x300/?eggs,dozen,fresh&sig=302'
    WHEN 'Yoghurt 500ml'         THEN 'https://source.unsplash.com/300x300/?yogurt,dairy,fruit&sig=303'
    WHEN 'Cheese Block 250g'     THEN 'https://source.unsplash.com/300x300/?cheese,block,dairy&sig=304'
    WHEN 'Butter 250g'           THEN 'https://source.unsplash.com/300x300/?butter,dairy,spread&sig=305'
    -- Grains
    WHEN 'Rice 5kg'              THEN 'https://source.unsplash.com/300x300/?rice,grain,white&sig=401'
    WHEN 'Spaghetti 500g'        THEN 'https://source.unsplash.com/300x300/?spaghetti,pasta,food&sig=402'
    WHEN 'Instant Noodles (5pk)' THEN 'https://source.unsplash.com/300x300/?noodles,instant,bowl&sig=403'
    WHEN 'Flour 2kg'             THEN 'https://source.unsplash.com/300x300/?flour,baking,white&sig=404'
    -- Groceries
    WHEN 'Sugar 1kg'             THEN 'https://source.unsplash.com/300x300/?sugar,sweet,spoon&sig=501'
    WHEN 'Cooking Oil 1L'        THEN 'https://source.unsplash.com/300x300/?cooking-oil,bottle,golden&sig=502'
    WHEN 'Tomato Paste 400g'     THEN 'https://source.unsplash.com/300x300/?tomato,sauce,paste&sig=503'
    WHEN 'Salt 1kg'              THEN 'https://source.unsplash.com/300x300/?salt,seasoning,kitchen&sig=504'
    WHEN 'Tea Bags (25pk)'       THEN 'https://source.unsplash.com/300x300/?tea,cup,hot&sig=505'
    WHEN 'Coffee 200g'           THEN 'https://source.unsplash.com/300x300/?coffee,beans,espresso&sig=506'
    -- Fruits & Vegetables
    WHEN 'Tomatoes 1kg'          THEN 'https://source.unsplash.com/300x300/?tomatoes,fresh,red&sig=601'
    WHEN 'Onions 1kg'            THEN 'https://source.unsplash.com/300x300/?onions,vegetable,market&sig=602'
    WHEN 'Bananas (Bunch)'       THEN 'https://source.unsplash.com/300x300/?bananas,fruit,yellow&sig=603'
    WHEN 'Apples (6pk)'          THEN 'https://source.unsplash.com/300x300/?apples,fruit,fresh&sig=604'
    -- Meat
    WHEN 'Chicken Breast 1kg'    THEN 'https://source.unsplash.com/300x300/?chicken,meat,grilled&sig=701'
    WHEN 'Beef Mince 500g'       THEN 'https://source.unsplash.com/300x300/?beef,mince,meat&sig=702'
    WHEN 'Sardines Tin 155g'     THEN 'https://source.unsplash.com/300x300/?sardines,fish,tin&sig=703'
    WHEN 'Sausages 500g'         THEN 'https://source.unsplash.com/300x300/?sausages,grilled,meat&sig=704'
    -- Toiletries
    WHEN 'Soap Bar'              THEN 'https://source.unsplash.com/300x300/?soap,bar,bath&sig=801'
    WHEN 'Toothpaste 100ml'      THEN 'https://source.unsplash.com/300x300/?toothpaste,dental,teeth&sig=802'
    WHEN 'Tissue Roll (4pk)'     THEN 'https://source.unsplash.com/300x300/?toilet-paper,tissue,roll&sig=803'
    WHEN 'Shampoo 400ml'         THEN 'https://source.unsplash.com/300x300/?shampoo,hair,bottle&sig=804'
    WHEN 'Deodorant Spray'       THEN 'https://source.unsplash.com/300x300/?deodorant,spray,hygiene&sig=805'
    -- Snacks
    WHEN 'Chocolate Bar'         THEN 'https://source.unsplash.com/300x300/?chocolate,bar,candy&sig=901'
    WHEN 'Potato Chips 150g'     THEN 'https://source.unsplash.com/300x300/?chips,crisps,snack&sig=902'
    WHEN 'Biscuits Pack'         THEN 'https://source.unsplash.com/300x300/?biscuits,cookies,snack&sig=903'
    WHEN 'Popcorn 100g'          THEN 'https://source.unsplash.com/300x300/?popcorn,snack,bowl&sig=904'
    -- Household
    WHEN 'Detergent 1kg'         THEN 'https://source.unsplash.com/300x300/?detergent,laundry,clean&sig=1001'
    WHEN 'Dishwashing Liquid'    THEN 'https://source.unsplash.com/300x300/?dish-soap,wash,clean&sig=1002'
    WHEN 'Bleach 1L'             THEN 'https://source.unsplash.com/300x300/?bleach,cleaning,bottle&sig=1003'
    WHEN 'Trash Bags (20pk)'     THEN 'https://source.unsplash.com/300x300/?trash-bag,garbage,bag&sig=1004'
    -- Electronics
    WHEN 'Wireless Earbuds'      THEN 'https://source.unsplash.com/300x300/?earbuds,wireless,headphones&sig=1101'
    WHEN 'Bluetooth Speaker'     THEN 'https://source.unsplash.com/300x300/?bluetooth-speaker,audio&sig=1102'
    WHEN 'USB-C Cable 1m'        THEN 'https://source.unsplash.com/300x300/?usb,cable,charging&sig=1103'
    WHEN 'Power Bank 10000mAh'   THEN 'https://source.unsplash.com/300x300/?power-bank,battery,portable&sig=1104'
    WHEN 'LED Desk Lamp'         THEN 'https://source.unsplash.com/300x300/?desk-lamp,light,office&sig=1105'
    WHEN 'Wall Charger 20W'      THEN 'https://source.unsplash.com/300x300/?charger,plug,adapter&sig=1106'
    WHEN 'HDMI Cable 2m'         THEN 'https://source.unsplash.com/300x300/?cable,hdmi,technology&sig=1107'
    WHEN 'Wireless Mouse'        THEN 'https://source.unsplash.com/300x300/?mouse,computer,wireless&sig=1108'
    -- Accessories
    WHEN 'Phone Case (Universal)' THEN 'https://source.unsplash.com/300x300/?phone-case,smartphone,cover&sig=1201'
    WHEN 'Screen Protector'      THEN 'https://source.unsplash.com/300x300/?screen,phone,glass&sig=1202'
    WHEN 'Sunglasses'            THEN 'https://source.unsplash.com/300x300/?sunglasses,fashion,sun&sig=1203'
    WHEN 'Wristwatch'            THEN 'https://source.unsplash.com/300x300/?watch,wristwatch,luxury&sig=1204'
    WHEN 'Leather Wallet'        THEN 'https://source.unsplash.com/300x300/?wallet,leather,brown&sig=1205'
    WHEN 'Tote Bag'              THEN 'https://source.unsplash.com/300x300/?tote-bag,bag,fashion&sig=1206'
    -- Clothing
    WHEN 'Plain T-Shirt (M)'     THEN 'https://source.unsplash.com/300x300/?tshirt,clothing,white&sig=1301'
    WHEN 'Baseball Cap'          THEN 'https://source.unsplash.com/300x300/?cap,hat,baseball&sig=1302'
    WHEN 'Cotton Socks (3pk)'    THEN 'https://source.unsplash.com/300x300/?socks,cotton,pair&sig=1303'
    WHEN 'Denim Jeans (32)'      THEN 'https://source.unsplash.com/300x300/?jeans,denim,fashion&sig=1304'
    WHEN 'Hoodie (L)'            THEN 'https://source.unsplash.com/300x300/?hoodie,sweatshirt,casual&sig=1305'
    -- Stationery
    WHEN 'Notebook A5'           THEN 'https://source.unsplash.com/300x300/?notebook,journal,writing&sig=1401'
    WHEN 'Ballpoint Pen (5pk)'   THEN 'https://source.unsplash.com/300x300/?pen,writing,stationery&sig=1402'
    WHEN 'Sticky Notes (Pack)'   THEN 'https://source.unsplash.com/300x300/?sticky-notes,colorful,paper&sig=1403'
    WHEN 'A4 Paper Ream'         THEN 'https://source.unsplash.com/300x300/?paper,white,office&sig=1404'
    WHEN 'Stapler'               THEN 'https://source.unsplash.com/300x300/?stapler,office,desk&sig=1405'
    WHEN 'Highlighters (4pk)'    THEN 'https://source.unsplash.com/300x300/?highlighter,marker,colorful&sig=1406'
    ELSE image
  END;
