import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DB_PATH = join(__dirname, 'pos.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read/write performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/* ── Create Tables ── */
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    plainPassword TEXT,
    fullName TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'cashier',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT,
    barcode TEXT,
    price REAL NOT NULL DEFAULT 0,
    quantity INTEGER NOT NULL DEFAULT 0,
    supplier TEXT,
    image TEXT
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    loyaltyPoints INTEGER DEFAULT 0,
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    userId INTEGER,
    customerId INTEGER,
    total REAL NOT NULL DEFAULT 0,
    subtotal REAL DEFAULT 0,
    tax REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    paymentMethod TEXT,
    status TEXT DEFAULT 'completed',
    FOREIGN KEY (userId) REFERENCES users(id),
    FOREIGN KEY (customerId) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    saleId INTEGER NOT NULL,
    productId INTEGER,
    quantity INTEGER NOT NULL DEFAULT 1,
    price REAL NOT NULL DEFAULT 0,
    subtotal REAL NOT NULL DEFAULT 0,
    FOREIGN KEY (saleId) REFERENCES sales(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    productId INTEGER,
    adjustment INTEGER NOT NULL,
    reason TEXT,
    date TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (productId) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    saleId INTEGER NOT NULL,
    method TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    change REAL DEFAULT 0,
    date TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (saleId) REFERENCES sales(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(date);
  CREATE INDEX IF NOT EXISTS idx_sales_userId ON sales(userId);
  CREATE INDEX IF NOT EXISTS idx_sale_items_saleId ON sale_items(saleId);
  CREATE INDEX IF NOT EXISTS idx_payments_saleId ON payments(saleId);
  CREATE INDEX IF NOT EXISTS idx_inventory_productId ON inventory(productId);
`);

/* ── Seed Default Data ── */
export function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount === 0) {
    const defaultHash = bcrypt.hashSync('admin123', 10);
    const insertUser = db.prepare('INSERT INTO users (username, password, plainPassword, fullName, role) VALUES (?, ?, ?, ?, ?)');
    insertUser.run('admin', defaultHash, 'admin123', 'System Administrator', 'admin');
    insertUser.run('manager', defaultHash, 'admin123', 'Store Manager', 'manager');
    insertUser.run('cashier', defaultHash, 'admin123', 'Default Cashier', 'cashier');
    console.log('  ✅ Default users seeded');
  }

  const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  if (productCount === 0) {
    const insertProduct = db.prepare('INSERT INTO products (name, category, barcode, price, quantity, supplier, image) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const products = [
      ['Coca-Cola 500ml', 'Beverages', '5449000000996', 8.00, 100, 'Coca-Cola Co.', 'https://picsum.photos/seed/cocacola/300/300'],
      ['Pepsi 500ml', 'Beverages', '0123456789012', 7.50, 80, 'PepsiCo', 'https://picsum.photos/seed/pepsi500/300/300'],
      ['Mineral Water 1.5L', 'Beverages', '9012345678901', 5.00, 120, 'Voltic', 'https://picsum.photos/seed/water15/300/300'],
      ['Orange Juice 1L', 'Beverages', '1100220033004', 14.00, 45, 'Tropicana', 'https://picsum.photos/seed/orangejuice/300/300'],
      ['Energy Drink 250ml', 'Beverages', '1100220033005', 12.00, 60, 'Rush Energy', 'https://picsum.photos/seed/energydrink/300/300'],
      ['Malt Drink 330ml', 'Beverages', '1100220033006', 6.50, 90, 'Guinness', 'https://picsum.photos/seed/maltdrink/300/300'],
      ['Bread Loaf', 'Bakery', '1234567890123', 12.00, 50, 'Local Bakery', 'https://picsum.photos/seed/breadloaf/300/300'],
      ['Butter Croissant', 'Bakery', '1100220033007', 8.00, 35, 'Local Bakery', 'https://picsum.photos/seed/croissant/300/300'],
      ['Meat Pie', 'Bakery', '1100220033008', 10.00, 40, 'Local Bakery', 'https://picsum.photos/seed/meatpie/300/300'],
      ['Doughnut (6pk)', 'Bakery', '1100220033040', 15.00, 30, 'Local Bakery', 'https://picsum.photos/seed/doughnut6/300/300'],
      ['Milk 1L', 'Dairy', '2345678901234', 18.00, 60, 'Farm Fresh', 'https://picsum.photos/seed/milk1l/300/300'],
      ['Eggs (12 pack)', 'Dairy', '6789012345678', 22.00, 30, 'Farm Fresh', 'https://picsum.photos/seed/eggs12/300/300'],
      ['Yoghurt 500ml', 'Dairy', '1100220033009', 15.00, 50, 'FanMilk', 'https://picsum.photos/seed/yoghurt5/300/300'],
      ['Cheese Block 250g', 'Dairy', '1100220033010', 28.00, 25, 'Farm Fresh', 'https://picsum.photos/seed/cheeseblk/300/300'],
      ['Butter 250g', 'Dairy', '1100220033011', 20.00, 40, 'Farm Fresh', 'https://picsum.photos/seed/butter250/300/300'],
      ['Rice 5kg', 'Grains', '3456789012345', 85.00, 40, 'Rice World', 'https://picsum.photos/seed/rice5kg/300/300'],
      ['Spaghetti 500g', 'Grains', '1100220033012', 10.00, 75, 'Golden Penny', 'https://picsum.photos/seed/spaghetti5/300/300'],
      ['Instant Noodles (5pk)', 'Grains', '1100220033013', 12.00, 100, 'Indomie', 'https://picsum.photos/seed/noodles5pk/300/300'],
      ['Flour 2kg', 'Grains', '1100220033041', 25.00, 55, 'Golden Penny', 'https://picsum.photos/seed/flour2kg/300/300'],
      ['Sugar 1kg', 'Groceries', '4567890123456', 15.00, 70, 'Sweet Plus', 'https://picsum.photos/seed/sugar1kg/300/300'],
      ['Cooking Oil 1L', 'Groceries', '5678901234567', 35.00, 45, 'Oil Corp', 'https://picsum.photos/seed/cookoil1l/300/300'],
      ['Tomato Paste 400g', 'Groceries', '1100220033014', 8.00, 80, 'Gino', 'https://picsum.photos/seed/tomatopaste/300/300'],
      ['Salt 1kg', 'Groceries', '1100220033015', 4.00, 100, 'Dangote', 'https://picsum.photos/seed/salt1kg/300/300'],
      ['Tea Bags (25pk)', 'Groceries', '1100220033016', 18.00, 55, 'Lipton', 'https://picsum.photos/seed/teabags25/300/300'],
      ['Coffee 200g', 'Groceries', '1100220033042', 32.00, 35, 'Nescafe', 'https://picsum.photos/seed/coffee200/300/300'],
      ['Tomatoes 1kg', 'Fruits & Vegetables', '7890123456789', 10.00, 55, 'Local Farm', 'https://picsum.photos/seed/tomatoes1/300/300'],
      ['Onions 1kg', 'Fruits & Vegetables', '1100220033017', 8.00, 65, 'Local Farm', 'https://picsum.photos/seed/onions1kg/300/300'],
      ['Bananas (Bunch)', 'Fruits & Vegetables', '1100220033018', 6.00, 40, 'Local Farm', 'https://picsum.photos/seed/bananabunch/300/300'],
      ['Apples (6pk)', 'Fruits & Vegetables', '1100220033043', 24.00, 30, 'Import Fruits', 'https://picsum.photos/seed/apples6pk/300/300'],
      ['Chicken Breast 1kg', 'Meat', '8901234567890', 55.00, 25, 'Butchery Plus', 'https://picsum.photos/seed/chicken1k/300/300'],
      ['Beef Mince 500g', 'Meat', '1100220033019', 45.00, 20, 'Butchery Plus', 'https://picsum.photos/seed/beefmince/300/300'],
      ['Sardines Tin 155g', 'Meat', '1100220033020', 12.00, 70, 'Titus', 'https://picsum.photos/seed/sardines1/300/300'],
      ['Sausages 500g', 'Meat', '1100220033044', 30.00, 35, 'Butchery Plus', 'https://picsum.photos/seed/sausages5/300/300'],
      ['Soap Bar', 'Toiletries', '1122334455667', 8.50, 90, 'Clean Corp', 'https://picsum.photos/seed/soapbar1/300/300'],
      ['Toothpaste 100ml', 'Toiletries', '1100220033021', 10.00, 65, 'Colgate', 'https://picsum.photos/seed/toothpaste/300/300'],
      ['Tissue Roll (4pk)', 'Toiletries', '1100220033022', 16.00, 50, 'Softcare', 'https://picsum.photos/seed/tissue4pk/300/300'],
      ['Shampoo 400ml', 'Toiletries', '1100220033045', 22.00, 40, 'Head & Shoulders', 'https://picsum.photos/seed/shampoo4/300/300'],
      ['Deodorant Spray', 'Toiletries', '1100220033046', 18.00, 55, 'Nivea', 'https://picsum.photos/seed/deodorant/300/300'],
      ['Chocolate Bar', 'Snacks', '1100220033023', 6.00, 80, 'Cadbury', 'https://picsum.photos/seed/chocobar/300/300'],
      ['Potato Chips 150g', 'Snacks', '1100220033024', 9.00, 60, 'Pringles', 'https://picsum.photos/seed/potchips/300/300'],
      ['Biscuits Pack', 'Snacks', '1100220033025', 5.00, 110, 'McVities', 'https://picsum.photos/seed/biscuits1/300/300'],
      ['Popcorn 100g', 'Snacks', '1100220033047', 4.00, 75, 'PopMaster', 'https://picsum.photos/seed/popcorn1/300/300'],
      ['Detergent 1kg', 'Household', '1100220033026', 22.00, 45, 'Omo', 'https://picsum.photos/seed/detergent/300/300'],
      ['Dishwashing Liquid', 'Household', '1100220033027', 14.00, 55, 'Morning Fresh', 'https://picsum.photos/seed/dishwash/300/300'],
      ['Bleach 1L', 'Household', '1100220033048', 10.00, 40, 'Hypo', 'https://picsum.photos/seed/bleach1l/300/300'],
      ['Trash Bags (20pk)', 'Household', '1100220033049', 12.00, 60, 'Clean Corp', 'https://picsum.photos/seed/trashbags/300/300'],
      ['Wireless Earbuds', 'Electronics', '2200330044001', 120.00, 15, 'TechZone', 'https://picsum.photos/seed/earbuds1/300/300'],
      ['Bluetooth Speaker', 'Electronics', '2200330044002', 180.00, 10, 'TechZone', 'https://picsum.photos/seed/btspeaker/300/300'],
      ['USB-C Cable 1m', 'Electronics', '2200330044003', 25.00, 50, 'TechZone', 'https://picsum.photos/seed/usbcable/300/300'],
      ['Power Bank 10000mAh', 'Electronics', '2200330044004', 150.00, 20, 'Anker', 'https://picsum.photos/seed/powerbank/300/300'],
      ['LED Desk Lamp', 'Electronics', '2200330044005', 95.00, 12, 'LightCo', 'https://picsum.photos/seed/desklamp/300/300'],
      ['Wall Charger 20W', 'Electronics', '2200330044006', 45.00, 35, 'Anker', 'https://picsum.photos/seed/wallcharger/300/300'],
      ['HDMI Cable 2m', 'Electronics', '2200330044007', 35.00, 30, 'TechZone', 'https://picsum.photos/seed/hdmicable/300/300'],
      ['Wireless Mouse', 'Electronics', '2200330044008', 65.00, 25, 'Logitech', 'https://picsum.photos/seed/wiremouse/300/300'],
      ['Phone Case (Universal)', 'Accessories', '3300440055001', 30.00, 40, 'CaseMate', 'https://picsum.photos/seed/phonecase/300/300'],
      ['Screen Protector', 'Accessories', '3300440055002', 15.00, 60, 'CaseMate', 'https://picsum.photos/seed/screenpro/300/300'],
      ['Sunglasses', 'Accessories', '3300440055003', 55.00, 20, 'FashionHub', 'https://picsum.photos/seed/sunglass1/300/300'],
      ['Wristwatch', 'Accessories', '3300440055004', 250.00, 8, 'TimeCo', 'https://picsum.photos/seed/wristwatch/300/300'],
      ['Leather Wallet', 'Accessories', '3300440055005', 75.00, 18, 'FashionHub', 'https://picsum.photos/seed/wallet1/300/300'],
      ['Tote Bag', 'Accessories', '3300440055006', 45.00, 22, 'FashionHub', 'https://picsum.photos/seed/totebag1/300/300'],
      ['Plain T-Shirt (M)', 'Clothing', '4400550066001', 40.00, 30, 'TextilePro', 'https://picsum.photos/seed/tshirtm/300/300'],
      ['Baseball Cap', 'Clothing', '4400550066002', 25.00, 35, 'TextilePro', 'https://picsum.photos/seed/basecap/300/300'],
      ['Cotton Socks (3pk)', 'Clothing', '4400550066003', 18.00, 50, 'TextilePro', 'https://picsum.photos/seed/socks3pk/300/300'],
      ['Denim Jeans (32)', 'Clothing', '4400550066004', 120.00, 15, 'FashionHub', 'https://picsum.photos/seed/jeans32/300/300'],
      ['Hoodie (L)', 'Clothing', '4400550066005', 85.00, 20, 'TextilePro', 'https://picsum.photos/seed/hoodiel/300/300'],
      ['Notebook A5', 'Stationery', '5500660077001', 8.00, 70, 'PaperPlus', 'https://picsum.photos/seed/notebooka5/300/300'],
      ['Ballpoint Pen (5pk)', 'Stationery', '5500660077002', 6.00, 100, 'Bic', 'https://picsum.photos/seed/pens5pk/300/300'],
      ['Sticky Notes (Pack)', 'Stationery', '5500660077003', 5.00, 80, 'PaperPlus', 'https://picsum.photos/seed/stickynote/300/300'],
      ['A4 Paper Ream', 'Stationery', '5500660077004', 35.00, 25, 'PaperPlus', 'https://picsum.photos/seed/a4paper/300/300'],
      ['Stapler', 'Stationery', '5500660077005', 15.00, 30, 'PaperPlus', 'https://picsum.photos/seed/stapler1/300/300'],
      ['Highlighters (4pk)', 'Stationery', '5500660077006', 10.00, 45, 'PaperPlus', 'https://picsum.photos/seed/highlight4/300/300'],
    ];

    const insertMany = db.transaction((items) => {
      for (const p of items) {
        insertProduct.run(...p);
      }
    });
    insertMany(products);
    console.log(`  ✅ ${products.length} products seeded`);
  }
}

export default db;
