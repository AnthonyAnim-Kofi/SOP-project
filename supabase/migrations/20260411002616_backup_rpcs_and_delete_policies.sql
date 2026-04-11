-- Backup RPCs + admin DELETE policies (no Express server required)

-- ── DELETE policies (admin only) ─────────────────────────────────────────────
CREATE POLICY "admin delete sale"      ON sales      FOR DELETE TO authenticated USING (get_my_role() = 'admin');
CREATE POLICY "admin delete sale_item" ON sale_items FOR DELETE TO authenticated USING (get_my_role() = 'admin');
CREATE POLICY "admin delete payment"   ON payments   FOR DELETE TO authenticated USING (get_my_role() = 'admin');
CREATE POLICY "admin delete inventory" ON inventory  FOR DELETE TO authenticated USING (get_my_role() = 'admin');
CREATE POLICY "admin delete product"   ON products   FOR DELETE TO authenticated USING (get_my_role() IN ('admin','manager'));
CREATE POLICY "admin delete customer"  ON customers  FOR DELETE TO authenticated USING (get_my_role() = 'admin');

-- ── RPC: backup_reset ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION backup_reset()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF get_my_role() != 'admin' THEN RAISE EXCEPTION 'Admin required'; END IF;

  DELETE FROM payments;
  DELETE FROM sale_items;
  DELETE FROM inventory;
  DELETE FROM sales;
  DELETE FROM customers;
  DELETE FROM products;

  INSERT INTO products (name,category,barcode,price,quantity,supplier,image) VALUES
  ('Coca-Cola 500ml','Beverages','5449000000996',8.00,100,'Coca-Cola Co.','https://picsum.photos/seed/cocacola/300/300'),
  ('Bread Loaf','Bakery','1234567890123',12.00,50,'Local Bakery','https://picsum.photos/seed/breadloaf/300/300'),
  ('Milk 1L','Dairy','2345678901234',18.00,60,'Farm Fresh','https://picsum.photos/seed/milk1l/300/300'),
  ('Rice 5kg','Grains','3456789012345',85.00,40,'Rice World','https://picsum.photos/seed/rice5kg/300/300'),
  ('Sugar 1kg','Groceries','4567890123456',15.00,70,'Sweet Plus','https://picsum.photos/seed/sugar1kg/300/300');

  RETURN jsonb_build_object('success', true, 'message', 'Database reset and re-seeded');
END;
$$;

-- ── RPC: backup_import ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION backup_import(p_data JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  rec JSONB;
BEGIN
  IF get_my_role() != 'admin' THEN RAISE EXCEPTION 'Admin required'; END IF;

  DELETE FROM payments;
  DELETE FROM sale_items;
  DELETE FROM inventory;
  DELETE FROM sales;
  DELETE FROM customers;
  DELETE FROM products;

  IF p_data ? 'products' THEN
    FOR rec IN SELECT * FROM jsonb_array_elements(p_data->'products') LOOP
      INSERT INTO products (id,name,category,barcode,price,quantity,supplier,image)
      VALUES ((rec->>'id')::BIGINT, rec->>'name', rec->>'category', rec->>'barcode',
              (rec->>'price')::NUMERIC, (rec->>'quantity')::INTEGER, rec->>'supplier', rec->>'image')
      ON CONFLICT (id) DO NOTHING;
    END LOOP;
  END IF;

  IF p_data ? 'customers' THEN
    FOR rec IN SELECT * FROM jsonb_array_elements(p_data->'customers') LOOP
      INSERT INTO customers (id,name,phone,email,address,loyalty_points,created_at)
      VALUES ((rec->>'id')::BIGINT, rec->>'name', rec->>'phone', rec->>'email',
              rec->>'address', COALESCE((rec->>'loyalty_points')::INTEGER,(rec->>'loyaltyPoints')::INTEGER,0),
              COALESCE((rec->>'created_at')::TIMESTAMPTZ,(rec->>'createdAt')::TIMESTAMPTZ,NOW()))
      ON CONFLICT (id) DO NOTHING;
    END LOOP;
  END IF;

  IF p_data ? 'sales' THEN
    FOR rec IN SELECT * FROM jsonb_array_elements(p_data->'sales') LOOP
      INSERT INTO sales (id,date,user_id,customer_id,total,subtotal,tax,discount,payment_method,status)
      VALUES ((rec->>'id')::BIGINT, COALESCE((rec->>'date')::TIMESTAMPTZ,NOW()),
              (rec->>'user_id')::UUID, (rec->>'customer_id')::BIGINT,
              (rec->>'total')::NUMERIC, COALESCE((rec->>'subtotal')::NUMERIC,0),
              COALESCE((rec->>'tax')::NUMERIC,0), COALESCE((rec->>'discount')::NUMERIC,0),
              rec->>'payment_method', COALESCE(rec->>'status','completed'))
      ON CONFLICT (id) DO NOTHING;
    END LOOP;
  END IF;

  IF p_data ? 'saleItems' THEN
    FOR rec IN SELECT * FROM jsonb_array_elements(p_data->'saleItems') LOOP
      INSERT INTO sale_items (id,sale_id,product_id,quantity,price,subtotal)
      VALUES ((rec->>'id')::BIGINT,(rec->>'sale_id')::BIGINT,(rec->>'product_id')::BIGINT,
              (rec->>'quantity')::INTEGER,(rec->>'price')::NUMERIC,(rec->>'subtotal')::NUMERIC)
      ON CONFLICT (id) DO NOTHING;
    END LOOP;
  END IF;

  IF p_data ? 'inventory' THEN
    FOR rec IN SELECT * FROM jsonb_array_elements(p_data->'inventory') LOOP
      INSERT INTO inventory (id,product_id,adjustment,reason,date)
      VALUES ((rec->>'id')::BIGINT,(rec->>'product_id')::BIGINT,(rec->>'adjustment')::INTEGER,
              rec->>'reason', COALESCE((rec->>'date')::TIMESTAMPTZ,NOW()))
      ON CONFLICT (id) DO NOTHING;
    END LOOP;
  END IF;

  IF p_data ? 'payments' THEN
    FOR rec IN SELECT * FROM jsonb_array_elements(p_data->'payments') LOOP
      INSERT INTO payments (id,sale_id,method,amount,change,date)
      VALUES ((rec->>'id')::BIGINT,(rec->>'sale_id')::BIGINT,rec->>'method',
              (rec->>'amount')::NUMERIC, COALESCE((rec->>'change')::NUMERIC,0),
              COALESCE((rec->>'date')::TIMESTAMPTZ,NOW()))
      ON CONFLICT (id) DO NOTHING;
    END LOOP;
  END IF;

  RETURN jsonb_build_object('success', true, 'message', 'Data restored successfully');
END;
$$;
