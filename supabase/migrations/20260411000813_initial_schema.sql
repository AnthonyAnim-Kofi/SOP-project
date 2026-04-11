-- QuickPOS – Initial Schema + Default Users + Seed Data
-- ─────────────────────────────────────────────────────────────────────────────

-- ── PROFILES ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id             UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username       TEXT UNIQUE NOT NULL,
  full_name      TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'cashier' CHECK (role IN ('admin','manager','cashier')),
  plain_password TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── PRODUCTS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id       BIGSERIAL PRIMARY KEY,
  name     TEXT NOT NULL,
  category TEXT,
  barcode  TEXT,
  price    NUMERIC(12,2) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 0,
  supplier TEXT,
  image    TEXT
);
CREATE INDEX IF NOT EXISTS idx_products_barcode  ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- ── CUSTOMERS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id             BIGSERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  phone          TEXT,
  email          TEXT,
  address        TEXT,
  loyalty_points INTEGER DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── SALES ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sales (
  id             BIGSERIAL PRIMARY KEY,
  date           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id        UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_id    BIGINT REFERENCES customers(id) ON DELETE SET NULL,
  total          NUMERIC(12,2) NOT NULL DEFAULT 0,
  subtotal       NUMERIC(12,2) DEFAULT 0,
  tax            NUMERIC(12,2) DEFAULT 0,
  discount       NUMERIC(12,2) DEFAULT 0,
  payment_method TEXT,
  status         TEXT DEFAULT 'completed'
);
CREATE INDEX IF NOT EXISTS idx_sales_date    ON sales(date);
CREATE INDEX IF NOT EXISTS idx_sales_user_id ON sales(user_id);

-- ── SALE ITEMS ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sale_items (
  id         BIGSERIAL PRIMARY KEY,
  sale_id    BIGINT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
  quantity   INTEGER NOT NULL DEFAULT 1,
  price      NUMERIC(12,2) NOT NULL DEFAULT 0,
  subtotal   NUMERIC(12,2) NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);

-- ── INVENTORY ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventory (
  id         BIGSERIAL PRIMARY KEY,
  product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
  adjustment INTEGER NOT NULL,
  reason     TEXT,
  date       TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inventory_product_id ON inventory(product_id);

-- ── PAYMENTS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id      BIGSERIAL PRIMARY KEY,
  sale_id BIGINT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  method  TEXT NOT NULL,
  amount  NUMERIC(12,2) NOT NULL DEFAULT 0,
  change  NUMERIC(12,2) DEFAULT 0,
  date    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_sale_id ON payments(sale_id);

-- ── HELPER: get caller's role ─────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$;

-- ── RPC: adjust_inventory ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION adjust_inventory(
  p_product_id BIGINT,
  p_adjustment INTEGER,
  p_reason     TEXT DEFAULT 'Manual adjustment'
)
RETURNS products LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE updated_product products%ROWTYPE;
BEGIN
  IF get_my_role() NOT IN ('admin','manager') THEN
    RAISE EXCEPTION 'Insufficient permissions';
  END IF;
  UPDATE products SET quantity = GREATEST(0, quantity + p_adjustment)
  WHERE id = p_product_id RETURNING * INTO updated_product;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
  INSERT INTO inventory (product_id, adjustment, reason)
  VALUES (p_product_id, p_adjustment, p_reason);
  RETURN updated_product;
END;
$$;

-- ── RPC: create_sale ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION create_sale(
  p_items          JSONB,
  p_splits         JSONB    DEFAULT '[]',
  p_customer_id    BIGINT   DEFAULT NULL,
  p_subtotal       NUMERIC  DEFAULT 0,
  p_tax            NUMERIC  DEFAULT 0,
  p_discount       NUMERIC  DEFAULT 0,
  p_total          NUMERIC  DEFAULT 0,
  p_payment_method TEXT     DEFAULT 'cash'
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_sale_id BIGINT;
  v_item    JSONB;
  v_split   JSONB;
  v_change  NUMERIC;
  v_sale    JSONB;
BEGIN
  INSERT INTO sales (user_id, customer_id, total, subtotal, tax, discount, payment_method, status)
  VALUES (auth.uid(), p_customer_id, p_total, p_subtotal, p_tax, p_discount, p_payment_method, 'completed')
  RETURNING id INTO v_sale_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    INSERT INTO sale_items (sale_id, product_id, quantity, price, subtotal)
    VALUES (v_sale_id, (v_item->>'productId')::BIGINT, (v_item->>'quantity')::INTEGER,
            (v_item->>'price')::NUMERIC, (v_item->>'subtotal')::NUMERIC);
    UPDATE products SET quantity = GREATEST(0, quantity - (v_item->>'quantity')::INTEGER)
    WHERE id = (v_item->>'productId')::BIGINT;
  END LOOP;

  FOR v_split IN SELECT * FROM jsonb_array_elements(p_splits) LOOP
    v_change := CASE WHEN v_split->>'method' = 'cash'
      THEN GREATEST(0, (v_split->>'amount')::NUMERIC - p_total) ELSE 0 END;
    INSERT INTO payments (sale_id, method, amount, change)
    VALUES (v_sale_id, v_split->>'method', (v_split->>'amount')::NUMERIC, v_change);
  END LOOP;

  IF p_customer_id IS NOT NULL THEN
    UPDATE customers SET loyalty_points = loyalty_points + FLOOR(p_total)::INTEGER
    WHERE id = p_customer_id;
  END IF;

  SELECT jsonb_build_object(
    'id', s.id, 'date', s.date, 'userId', s.user_id, 'customerId', s.customer_id,
    'total', s.total, 'subtotal', s.subtotal, 'tax', s.tax, 'discount', s.discount,
    'paymentMethod', s.payment_method, 'status', s.status,
    'items', (SELECT jsonb_agg(jsonb_build_object(
        'id', si.id, 'saleId', si.sale_id, 'productId', si.product_id,
        'quantity', si.quantity, 'price', si.price, 'subtotal', si.subtotal))
      FROM sale_items si WHERE si.sale_id = v_sale_id),
    'payments', (SELECT jsonb_agg(jsonb_build_object(
        'id', p.id, 'saleId', p.sale_id, 'method', p.method,
        'amount', p.amount, 'change', p.change, 'date', p.date))
      FROM payments p WHERE p.sale_id = v_sale_id)
  ) INTO v_sale FROM sales s WHERE s.id = v_sale_id;

  RETURN v_sale;
END;
$$;

-- ── TRIGGER: auto-create profile on new auth user ─────────────────────────────
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  BEGIN
    INSERT INTO public.profiles (id, username, full_name, role, plain_password)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email,'@',1)),
      COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)),
      COALESCE(NEW.raw_user_meta_data->>'role', 'cashier'),
      NEW.raw_user_meta_data->>'plain_password'
    )
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user: could not insert profile for %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ── ROW LEVEL SECURITY ────────────────────────────────────────────────────────
ALTER TABLE profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE products   ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers  ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales      ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory  ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth read profiles"   ON profiles   FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin insert profile" ON profiles   FOR INSERT TO authenticated WITH CHECK (get_my_role()='admin');
CREATE POLICY "admin update profile" ON profiles   FOR UPDATE TO authenticated USING (get_my_role()='admin');
CREATE POLICY "admin delete profile" ON profiles   FOR DELETE TO authenticated USING (get_my_role()='admin');

CREATE POLICY "auth read products"   ON products   FOR SELECT TO authenticated USING (true);
CREATE POLICY "mgr insert product"   ON products   FOR INSERT TO authenticated WITH CHECK (get_my_role() IN ('admin','manager'));
CREATE POLICY "mgr update product"   ON products   FOR UPDATE TO authenticated USING (get_my_role() IN ('admin','manager'));
CREATE POLICY "mgr delete product"   ON products   FOR DELETE TO authenticated USING (get_my_role() IN ('admin','manager'));

CREATE POLICY "auth read customers"  ON customers  FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert customer" ON customers  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update customer" ON customers  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth delete customer" ON customers  FOR DELETE TO authenticated USING (true);

CREATE POLICY "auth read sales"      ON sales      FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert sale"     ON sales      FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth read sale_items" ON sale_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert sale_item"ON sale_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth read inventory"  ON inventory  FOR SELECT TO authenticated USING (true);
CREATE POLICY "mgr insert inventory" ON inventory  FOR INSERT TO authenticated WITH CHECK (get_my_role() IN ('admin','manager'));
CREATE POLICY "auth read payments"   ON payments   FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert payment"  ON payments   FOR INSERT TO authenticated WITH CHECK (true);

-- ── DEFAULT STAFF USERS ───────────────────────────────────────────────────────
DO $$
DECLARE v_id UUID;
BEGIN
  -- Admin
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@quickpos.internal') THEN
    v_id := gen_random_uuid();
    INSERT INTO auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,
      raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,is_super_admin)
    VALUES ('00000000-0000-0000-0000-000000000000',v_id,'authenticated','authenticated',
      'admin@quickpos.internal',crypt('admin123',gen_salt('bf')),NOW(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"admin","full_name":"System Administrator","role":"admin","plain_password":"admin123"}'::jsonb,
      NOW(),NOW(),'','',false);
    INSERT INTO auth.identities (id,user_id,provider_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
    VALUES (gen_random_uuid(),v_id,'admin@quickpos.internal',
      jsonb_build_object('sub',v_id::text,'email','admin@quickpos.internal'),'email',NOW(),NOW(),NOW());
    INSERT INTO public.profiles (id,username,full_name,role,plain_password)
    VALUES (v_id,'admin','System Administrator','admin','admin123') ON CONFLICT (id) DO NOTHING;
  END IF;

  -- Manager
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'manager@quickpos.internal') THEN
    v_id := gen_random_uuid();
    INSERT INTO auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,
      raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,is_super_admin)
    VALUES ('00000000-0000-0000-0000-000000000000',v_id,'authenticated','authenticated',
      'manager@quickpos.internal',crypt('admin123',gen_salt('bf')),NOW(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"manager","full_name":"Store Manager","role":"manager","plain_password":"admin123"}'::jsonb,
      NOW(),NOW(),'','',false);
    INSERT INTO auth.identities (id,user_id,provider_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
    VALUES (gen_random_uuid(),v_id,'manager@quickpos.internal',
      jsonb_build_object('sub',v_id::text,'email','manager@quickpos.internal'),'email',NOW(),NOW(),NOW());
    INSERT INTO public.profiles (id,username,full_name,role,plain_password)
    VALUES (v_id,'manager','Store Manager','manager','admin123') ON CONFLICT (id) DO NOTHING;
  END IF;

  -- Cashier
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'cashier@quickpos.internal') THEN
    v_id := gen_random_uuid();
    INSERT INTO auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,
      raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,is_super_admin)
    VALUES ('00000000-0000-0000-0000-000000000000',v_id,'authenticated','authenticated',
      'cashier@quickpos.internal',crypt('admin123',gen_salt('bf')),NOW(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"cashier","full_name":"Default Cashier","role":"cashier","plain_password":"admin123"}'::jsonb,
      NOW(),NOW(),'','',false);
    INSERT INTO auth.identities (id,user_id,provider_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
    VALUES (gen_random_uuid(),v_id,'cashier@quickpos.internal',
      jsonb_build_object('sub',v_id::text,'email','cashier@quickpos.internal'),'email',NOW(),NOW(),NOW());
    INSERT INTO public.profiles (id,username,full_name,role,plain_password)
    VALUES (v_id,'cashier','Default Cashier','cashier','admin123') ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

-- ── PRODUCT SEED DATA ─────────────────────────────────────────────────────────
INSERT INTO products (name,category,barcode,price,quantity,supplier,image) VALUES
('Coca-Cola 500ml','Beverages','5449000000996',8.00,100,'Coca-Cola Co.','https://picsum.photos/seed/cocacola/300/300'),
('Pepsi 500ml','Beverages','0123456789012',7.50,80,'PepsiCo','https://picsum.photos/seed/pepsi500/300/300'),
('Mineral Water 1.5L','Beverages','9012345678901',5.00,120,'Voltic','https://picsum.photos/seed/water15/300/300'),
('Orange Juice 1L','Beverages','1100220033004',14.00,45,'Tropicana','https://picsum.photos/seed/orangejuice/300/300'),
('Energy Drink 250ml','Beverages','1100220033005',12.00,60,'Rush Energy','https://picsum.photos/seed/energydrink/300/300'),
('Malt Drink 330ml','Beverages','1100220033006',6.50,90,'Guinness','https://picsum.photos/seed/maltdrink/300/300'),
('Bread Loaf','Bakery','1234567890123',12.00,50,'Local Bakery','https://picsum.photos/seed/breadloaf/300/300'),
('Butter Croissant','Bakery','1100220033007',8.00,35,'Local Bakery','https://picsum.photos/seed/croissant/300/300'),
('Meat Pie','Bakery','1100220033008',10.00,40,'Local Bakery','https://picsum.photos/seed/meatpie/300/300'),
('Doughnut (6pk)','Bakery','1100220033040',15.00,30,'Local Bakery','https://picsum.photos/seed/doughnut6/300/300'),
('Milk 1L','Dairy','2345678901234',18.00,60,'Farm Fresh','https://picsum.photos/seed/milk1l/300/300'),
('Eggs (12 pack)','Dairy','6789012345678',22.00,30,'Farm Fresh','https://picsum.photos/seed/eggs12/300/300'),
('Yoghurt 500ml','Dairy','1100220033009',15.00,50,'FanMilk','https://picsum.photos/seed/yoghurt5/300/300'),
('Cheese Block 250g','Dairy','1100220033010',28.00,25,'Farm Fresh','https://picsum.photos/seed/cheeseblk/300/300'),
('Butter 250g','Dairy','1100220033011',20.00,40,'Farm Fresh','https://picsum.photos/seed/butter250/300/300'),
('Rice 5kg','Grains','3456789012345',85.00,40,'Rice World','https://picsum.photos/seed/rice5kg/300/300'),
('Spaghetti 500g','Grains','1100220033012',10.00,75,'Golden Penny','https://picsum.photos/seed/spaghetti5/300/300'),
('Instant Noodles (5pk)','Grains','1100220033013',12.00,100,'Indomie','https://picsum.photos/seed/noodles5pk/300/300'),
('Flour 2kg','Grains','1100220033041',25.00,55,'Golden Penny','https://picsum.photos/seed/flour2kg/300/300'),
('Sugar 1kg','Groceries','4567890123456',15.00,70,'Sweet Plus','https://picsum.photos/seed/sugar1kg/300/300'),
('Cooking Oil 1L','Groceries','5678901234567',35.00,45,'Oil Corp','https://picsum.photos/seed/cookoil1l/300/300'),
('Tomato Paste 400g','Groceries','1100220033014',8.00,80,'Gino','https://picsum.photos/seed/tomatopaste/300/300'),
('Salt 1kg','Groceries','1100220033015',4.00,100,'Dangote','https://picsum.photos/seed/salt1kg/300/300'),
('Tea Bags (25pk)','Groceries','1100220033016',18.00,55,'Lipton','https://picsum.photos/seed/teabags25/300/300'),
('Coffee 200g','Groceries','1100220033042',32.00,35,'Nescafe','https://picsum.photos/seed/coffee200/300/300'),
('Tomatoes 1kg','Fruits & Vegetables','7890123456789',10.00,55,'Local Farm','https://picsum.photos/seed/tomatoes1/300/300'),
('Onions 1kg','Fruits & Vegetables','1100220033017',8.00,65,'Local Farm','https://picsum.photos/seed/onions1kg/300/300'),
('Bananas (Bunch)','Fruits & Vegetables','1100220033018',6.00,40,'Local Farm','https://picsum.photos/seed/bananabunch/300/300'),
('Apples (6pk)','Fruits & Vegetables','1100220033043',24.00,30,'Import Fruits','https://picsum.photos/seed/apples6pk/300/300'),
('Chicken Breast 1kg','Meat','8901234567890',55.00,25,'Butchery Plus','https://picsum.photos/seed/chicken1k/300/300'),
('Beef Mince 500g','Meat','1100220033019',45.00,20,'Butchery Plus','https://picsum.photos/seed/beefmince/300/300'),
('Sardines Tin 155g','Meat','1100220033020',12.00,70,'Titus','https://picsum.photos/seed/sardines1/300/300'),
('Sausages 500g','Meat','1100220033044',30.00,35,'Butchery Plus','https://picsum.photos/seed/sausages5/300/300'),
('Soap Bar','Toiletries','1122334455667',8.50,90,'Clean Corp','https://picsum.photos/seed/soapbar1/300/300'),
('Toothpaste 100ml','Toiletries','1100220033021',10.00,65,'Colgate','https://picsum.photos/seed/toothpaste/300/300'),
('Tissue Roll (4pk)','Toiletries','1100220033022',16.00,50,'Softcare','https://picsum.photos/seed/tissue4pk/300/300'),
('Shampoo 400ml','Toiletries','1100220033045',22.00,40,'Head & Shoulders','https://picsum.photos/seed/shampoo4/300/300'),
('Deodorant Spray','Toiletries','1100220033046',18.00,55,'Nivea','https://picsum.photos/seed/deodorant/300/300'),
('Chocolate Bar','Snacks','1100220033023',6.00,80,'Cadbury','https://picsum.photos/seed/chocobar/300/300'),
('Potato Chips 150g','Snacks','1100220033024',9.00,60,'Pringles','https://picsum.photos/seed/potchips/300/300'),
('Biscuits Pack','Snacks','1100220033025',5.00,110,'McVities','https://picsum.photos/seed/biscuits1/300/300'),
('Popcorn 100g','Snacks','1100220033047',4.00,75,'PopMaster','https://picsum.photos/seed/popcorn1/300/300'),
('Detergent 1kg','Household','1100220033026',22.00,45,'Omo','https://picsum.photos/seed/detergent/300/300'),
('Dishwashing Liquid','Household','1100220033027',14.00,55,'Morning Fresh','https://picsum.photos/seed/dishwash/300/300'),
('Bleach 1L','Household','1100220033048',10.00,40,'Hypo','https://picsum.photos/seed/bleach1l/300/300'),
('Trash Bags (20pk)','Household','1100220033049',12.00,60,'Clean Corp','https://picsum.photos/seed/trashbags/300/300'),
('Wireless Earbuds','Electronics','2200330044001',120.00,15,'TechZone','https://picsum.photos/seed/earbuds1/300/300'),
('Bluetooth Speaker','Electronics','2200330044002',180.00,10,'TechZone','https://picsum.photos/seed/btspeaker/300/300'),
('USB-C Cable 1m','Electronics','2200330044003',25.00,50,'TechZone','https://picsum.photos/seed/usbcable/300/300'),
('Power Bank 10000mAh','Electronics','2200330044004',150.00,20,'Anker','https://picsum.photos/seed/powerbank/300/300'),
('LED Desk Lamp','Electronics','2200330044005',95.00,12,'LightCo','https://picsum.photos/seed/desklamp/300/300'),
('Wall Charger 20W','Electronics','2200330044006',45.00,35,'Anker','https://picsum.photos/seed/wallcharger/300/300'),
('HDMI Cable 2m','Electronics','2200330044007',35.00,30,'TechZone','https://picsum.photos/seed/hdmicable/300/300'),
('Wireless Mouse','Electronics','2200330044008',65.00,25,'Logitech','https://picsum.photos/seed/wiremouse/300/300'),
('Phone Case (Universal)','Accessories','3300440055001',30.00,40,'CaseMate','https://picsum.photos/seed/phonecase/300/300'),
('Screen Protector','Accessories','3300440055002',15.00,60,'CaseMate','https://picsum.photos/seed/screenpro/300/300'),
('Sunglasses','Accessories','3300440055003',55.00,20,'FashionHub','https://picsum.photos/seed/sunglass1/300/300'),
('Wristwatch','Accessories','3300440055004',250.00,8,'TimeCo','https://picsum.photos/seed/wristwatch/300/300'),
('Leather Wallet','Accessories','3300440055005',75.00,18,'FashionHub','https://picsum.photos/seed/wallet1/300/300'),
('Tote Bag','Accessories','3300440055006',45.00,22,'FashionHub','https://picsum.photos/seed/totebag1/300/300'),
('Plain T-Shirt (M)','Clothing','4400550066001',40.00,30,'TextilePro','https://picsum.photos/seed/tshirtm/300/300'),
('Baseball Cap','Clothing','4400550066002',25.00,35,'TextilePro','https://picsum.photos/seed/basecap/300/300'),
('Cotton Socks (3pk)','Clothing','4400550066003',18.00,50,'TextilePro','https://picsum.photos/seed/socks3pk/300/300'),
('Denim Jeans (32)','Clothing','4400550066004',120.00,15,'FashionHub','https://picsum.photos/seed/jeans32/300/300'),
('Hoodie (L)','Clothing','4400550066005',85.00,20,'TextilePro','https://picsum.photos/seed/hoodiel/300/300'),
('Notebook A5','Stationery','5500660077001',8.00,70,'PaperPlus','https://picsum.photos/seed/notebooka5/300/300'),
('Ballpoint Pen (5pk)','Stationery','5500660077002',6.00,100,'Bic','https://picsum.photos/seed/pens5pk/300/300'),
('Sticky Notes (Pack)','Stationery','5500660077003',5.00,80,'PaperPlus','https://picsum.photos/seed/stickynote/300/300'),
('A4 Paper Ream','Stationery','5500660077004',35.00,25,'PaperPlus','https://picsum.photos/seed/a4paper/300/300'),
('Stapler','Stationery','5500660077005',15.00,30,'PaperPlus','https://picsum.photos/seed/stapler1/300/300'),
('Highlighters (4pk)','Stationery','5500660077006',10.00,45,'PaperPlus','https://picsum.photos/seed/highlight4/300/300')
ON CONFLICT DO NOTHING;
