import Dexie from 'dexie';
import bcrypt from 'bcryptjs';

const db = new Dexie('POSDatabase');

db.version(1).stores({
  users: '++id, username, role',
  products: '++id, name, category, barcode, price, quantity',
  customers: '++id, name, phone, email',
  sales: '++id, date, userId, customerId, total, paymentMethod, status',
  saleItems: '++id, saleId, productId, quantity, price, subtotal',
  inventory: '++id, productId, adjustment, reason, date',
  payments: '++id, saleId, method, amount, change, date',
});

// Seed default admin user
export async function seedDatabase() {
  const userCount = await db.users.count();
  if (userCount === 0) {
    const defaultHash = bcrypt.hashSync('admin123', 10);
    await db.users.add({ username: 'admin', password: defaultHash, plainPassword: 'admin123', fullName: 'System Administrator', role: 'admin', createdAt: new Date().toISOString() });
    await db.users.add({ username: 'manager', password: defaultHash, plainPassword: 'admin123', fullName: 'Store Manager', role: 'manager', createdAt: new Date().toISOString() });
    await db.users.add({ username: 'cashier', password: defaultHash, plainPassword: 'admin123', fullName: 'Default Cashier', role: 'cashier', createdAt: new Date().toISOString() });
  }

  const productCount = await db.products.count();
  if (productCount === 0) {
    const sampleProducts = [
      /* ── Beverages ── */
      { name: 'Coca-Cola 500ml', category: 'Beverages', barcode: '5449000000996', price: 8.00, quantity: 100, supplier: 'Coca-Cola Co.', image: 'https://picsum.photos/seed/cocacola/300/300' },
      { name: 'Pepsi 500ml', category: 'Beverages', barcode: '0123456789012', price: 7.50, quantity: 80, supplier: 'PepsiCo', image: 'https://picsum.photos/seed/pepsi500/300/300' },
      { name: 'Mineral Water 1.5L', category: 'Beverages', barcode: '9012345678901', price: 5.00, quantity: 120, supplier: 'Voltic', image: 'https://picsum.photos/seed/water15/300/300' },
      { name: 'Orange Juice 1L', category: 'Beverages', barcode: '1100220033004', price: 14.00, quantity: 45, supplier: 'Tropicana', image: 'https://picsum.photos/seed/orangejuice/300/300' },
      { name: 'Energy Drink 250ml', category: 'Beverages', barcode: '1100220033005', price: 12.00, quantity: 60, supplier: 'Rush Energy', image: 'https://picsum.photos/seed/energydrink/300/300' },
      { name: 'Malt Drink 330ml', category: 'Beverages', barcode: '1100220033006', price: 6.50, quantity: 90, supplier: 'Guinness', image: 'https://picsum.photos/seed/maltdrink/300/300' },

      /* ── Bakery ── */
      { name: 'Bread Loaf', category: 'Bakery', barcode: '1234567890123', price: 12.00, quantity: 50, supplier: 'Local Bakery', image: 'https://picsum.photos/seed/breadloaf/300/300' },
      { name: 'Butter Croissant', category: 'Bakery', barcode: '1100220033007', price: 8.00, quantity: 35, supplier: 'Local Bakery', image: 'https://picsum.photos/seed/croissant/300/300' },
      { name: 'Meat Pie', category: 'Bakery', barcode: '1100220033008', price: 10.00, quantity: 40, supplier: 'Local Bakery', image: 'https://picsum.photos/seed/meatpie/300/300' },
      { name: 'Doughnut (6pk)', category: 'Bakery', barcode: '1100220033040', price: 15.00, quantity: 30, supplier: 'Local Bakery', image: 'https://picsum.photos/seed/doughnut6/300/300' },

      /* ── Dairy ── */
      { name: 'Milk 1L', category: 'Dairy', barcode: '2345678901234', price: 18.00, quantity: 60, supplier: 'Farm Fresh', image: 'https://picsum.photos/seed/milk1l/300/300' },
      { name: 'Eggs (12 pack)', category: 'Dairy', barcode: '6789012345678', price: 22.00, quantity: 30, supplier: 'Farm Fresh', image: 'https://picsum.photos/seed/eggs12/300/300' },
      { name: 'Yoghurt 500ml', category: 'Dairy', barcode: '1100220033009', price: 15.00, quantity: 50, supplier: 'FanMilk', image: 'https://picsum.photos/seed/yoghurt5/300/300' },
      { name: 'Cheese Block 250g', category: 'Dairy', barcode: '1100220033010', price: 28.00, quantity: 25, supplier: 'Farm Fresh', image: 'https://picsum.photos/seed/cheeseblk/300/300' },
      { name: 'Butter 250g', category: 'Dairy', barcode: '1100220033011', price: 20.00, quantity: 40, supplier: 'Farm Fresh', image: 'https://picsum.photos/seed/butter250/300/300' },

      /* ── Grains & Staples ── */
      { name: 'Rice 5kg', category: 'Grains', barcode: '3456789012345', price: 85.00, quantity: 40, supplier: 'Rice World', image: 'https://picsum.photos/seed/rice5kg/300/300' },
      { name: 'Spaghetti 500g', category: 'Grains', barcode: '1100220033012', price: 10.00, quantity: 75, supplier: 'Golden Penny', image: 'https://picsum.photos/seed/spaghetti5/300/300' },
      { name: 'Instant Noodles (5pk)', category: 'Grains', barcode: '1100220033013', price: 12.00, quantity: 100, supplier: 'Indomie', image: 'https://picsum.photos/seed/noodles5pk/300/300' },
      { name: 'Flour 2kg', category: 'Grains', barcode: '1100220033041', price: 25.00, quantity: 55, supplier: 'Golden Penny', image: 'https://picsum.photos/seed/flour2kg/300/300' },

      /* ── Groceries ── */
      { name: 'Sugar 1kg', category: 'Groceries', barcode: '4567890123456', price: 15.00, quantity: 70, supplier: 'Sweet Plus', image: 'https://picsum.photos/seed/sugar1kg/300/300' },
      { name: 'Cooking Oil 1L', category: 'Groceries', barcode: '5678901234567', price: 35.00, quantity: 45, supplier: 'Oil Corp', image: 'https://picsum.photos/seed/cookoil1l/300/300' },
      { name: 'Tomato Paste 400g', category: 'Groceries', barcode: '1100220033014', price: 8.00, quantity: 80, supplier: 'Gino', image: 'https://picsum.photos/seed/tomatopaste/300/300' },
      { name: 'Salt 1kg', category: 'Groceries', barcode: '1100220033015', price: 4.00, quantity: 100, supplier: 'Dangote', image: 'https://picsum.photos/seed/salt1kg/300/300' },
      { name: 'Tea Bags (25pk)', category: 'Groceries', barcode: '1100220033016', price: 18.00, quantity: 55, supplier: 'Lipton', image: 'https://picsum.photos/seed/teabags25/300/300' },
      { name: 'Coffee 200g', category: 'Groceries', barcode: '1100220033042', price: 32.00, quantity: 35, supplier: 'Nescafe', image: 'https://picsum.photos/seed/coffee200/300/300' },

      /* ── Fruits & Vegetables ── */
      { name: 'Tomatoes 1kg', category: 'Fruits & Vegetables', barcode: '7890123456789', price: 10.00, quantity: 55, supplier: 'Local Farm', image: 'https://picsum.photos/seed/tomatoes1/300/300' },
      { name: 'Onions 1kg', category: 'Fruits & Vegetables', barcode: '1100220033017', price: 8.00, quantity: 65, supplier: 'Local Farm', image: 'https://picsum.photos/seed/onions1kg/300/300' },
      { name: 'Bananas (Bunch)', category: 'Fruits & Vegetables', barcode: '1100220033018', price: 6.00, quantity: 40, supplier: 'Local Farm', image: 'https://picsum.photos/seed/bananabunch/300/300' },
      { name: 'Apples (6pk)', category: 'Fruits & Vegetables', barcode: '1100220033043', price: 24.00, quantity: 30, supplier: 'Import Fruits', image: 'https://picsum.photos/seed/apples6pk/300/300' },

      /* ── Meat & Protein ── */
      { name: 'Chicken Breast 1kg', category: 'Meat', barcode: '8901234567890', price: 55.00, quantity: 25, supplier: 'Butchery Plus', image: 'https://picsum.photos/seed/chicken1k/300/300' },
      { name: 'Beef Mince 500g', category: 'Meat', barcode: '1100220033019', price: 45.00, quantity: 20, supplier: 'Butchery Plus', image: 'https://picsum.photos/seed/beefmince/300/300' },
      { name: 'Sardines Tin 155g', category: 'Meat', barcode: '1100220033020', price: 12.00, quantity: 70, supplier: 'Titus', image: 'https://picsum.photos/seed/sardines1/300/300' },
      { name: 'Sausages 500g', category: 'Meat', barcode: '1100220033044', price: 30.00, quantity: 35, supplier: 'Butchery Plus', image: 'https://picsum.photos/seed/sausages5/300/300' },

      /* ── Toiletries ── */
      { name: 'Soap Bar', category: 'Toiletries', barcode: '1122334455667', price: 8.50, quantity: 90, supplier: 'Clean Corp', image: 'https://picsum.photos/seed/soapbar1/300/300' },
      { name: 'Toothpaste 100ml', category: 'Toiletries', barcode: '1100220033021', price: 10.00, quantity: 65, supplier: 'Colgate', image: 'https://picsum.photos/seed/toothpaste/300/300' },
      { name: 'Tissue Roll (4pk)', category: 'Toiletries', barcode: '1100220033022', price: 16.00, quantity: 50, supplier: 'Softcare', image: 'https://picsum.photos/seed/tissue4pk/300/300' },
      { name: 'Shampoo 400ml', category: 'Toiletries', barcode: '1100220033045', price: 22.00, quantity: 40, supplier: 'Head & Shoulders', image: 'https://picsum.photos/seed/shampoo4/300/300' },
      { name: 'Deodorant Spray', category: 'Toiletries', barcode: '1100220033046', price: 18.00, quantity: 55, supplier: 'Nivea', image: 'https://picsum.photos/seed/deodorant/300/300' },

      /* ── Snacks ── */
      { name: 'Chocolate Bar', category: 'Snacks', barcode: '1100220033023', price: 6.00, quantity: 80, supplier: 'Cadbury', image: 'https://picsum.photos/seed/chocobar/300/300' },
      { name: 'Potato Chips 150g', category: 'Snacks', barcode: '1100220033024', price: 9.00, quantity: 60, supplier: 'Pringles', image: 'https://picsum.photos/seed/potchips/300/300' },
      { name: 'Biscuits Pack', category: 'Snacks', barcode: '1100220033025', price: 5.00, quantity: 110, supplier: 'McVities', image: 'https://picsum.photos/seed/biscuits1/300/300' },
      { name: 'Popcorn 100g', category: 'Snacks', barcode: '1100220033047', price: 4.00, quantity: 75, supplier: 'PopMaster', image: 'https://picsum.photos/seed/popcorn1/300/300' },

      /* ── Household ── */
      { name: 'Detergent 1kg', category: 'Household', barcode: '1100220033026', price: 22.00, quantity: 45, supplier: 'Omo', image: 'https://picsum.photos/seed/detergent/300/300' },
      { name: 'Dishwashing Liquid', category: 'Household', barcode: '1100220033027', price: 14.00, quantity: 55, supplier: 'Morning Fresh', image: 'https://picsum.photos/seed/dishwash/300/300' },
      { name: 'Bleach 1L', category: 'Household', barcode: '1100220033048', price: 10.00, quantity: 40, supplier: 'Hypo', image: 'https://picsum.photos/seed/bleach1l/300/300' },
      { name: 'Trash Bags (20pk)', category: 'Household', barcode: '1100220033049', price: 12.00, quantity: 60, supplier: 'Clean Corp', image: 'https://picsum.photos/seed/trashbags/300/300' },

      /* ── Electronics ── */
      { name: 'Wireless Earbuds', category: 'Electronics', barcode: '2200330044001', price: 120.00, quantity: 15, supplier: 'TechZone', image: 'https://picsum.photos/seed/earbuds1/300/300' },
      { name: 'Bluetooth Speaker', category: 'Electronics', barcode: '2200330044002', price: 180.00, quantity: 10, supplier: 'TechZone', image: 'https://picsum.photos/seed/btspeaker/300/300' },
      { name: 'USB-C Cable 1m', category: 'Electronics', barcode: '2200330044003', price: 25.00, quantity: 50, supplier: 'TechZone', image: 'https://picsum.photos/seed/usbcable/300/300' },
      { name: 'Power Bank 10000mAh', category: 'Electronics', barcode: '2200330044004', price: 150.00, quantity: 20, supplier: 'Anker', image: 'https://picsum.photos/seed/powerbank/300/300' },
      { name: 'LED Desk Lamp', category: 'Electronics', barcode: '2200330044005', price: 95.00, quantity: 12, supplier: 'LightCo', image: 'https://picsum.photos/seed/desklamp/300/300' },
      { name: 'Wall Charger 20W', category: 'Electronics', barcode: '2200330044006', price: 45.00, quantity: 35, supplier: 'Anker', image: 'https://picsum.photos/seed/wallcharger/300/300' },
      { name: 'HDMI Cable 2m', category: 'Electronics', barcode: '2200330044007', price: 35.00, quantity: 30, supplier: 'TechZone', image: 'https://picsum.photos/seed/hdmicable/300/300' },
      { name: 'Wireless Mouse', category: 'Electronics', barcode: '2200330044008', price: 65.00, quantity: 25, supplier: 'Logitech', image: 'https://picsum.photos/seed/wiremouse/300/300' },

      /* ── Accessories ── */
      { name: 'Phone Case (Universal)', category: 'Accessories', barcode: '3300440055001', price: 30.00, quantity: 40, supplier: 'CaseMate', image: 'https://picsum.photos/seed/phonecase/300/300' },
      { name: 'Screen Protector', category: 'Accessories', barcode: '3300440055002', price: 15.00, quantity: 60, supplier: 'CaseMate', image: 'https://picsum.photos/seed/screenpro/300/300' },
      { name: 'Sunglasses', category: 'Accessories', barcode: '3300440055003', price: 55.00, quantity: 20, supplier: 'FashionHub', image: 'https://picsum.photos/seed/sunglass1/300/300' },
      { name: 'Wristwatch', category: 'Accessories', barcode: '3300440055004', price: 250.00, quantity: 8, supplier: 'TimeCo', image: 'https://picsum.photos/seed/wristwatch/300/300' },
      { name: 'Leather Wallet', category: 'Accessories', barcode: '3300440055005', price: 75.00, quantity: 18, supplier: 'FashionHub', image: 'https://picsum.photos/seed/wallet1/300/300' },
      { name: 'Tote Bag', category: 'Accessories', barcode: '3300440055006', price: 45.00, quantity: 22, supplier: 'FashionHub', image: 'https://picsum.photos/seed/totebag1/300/300' },

      /* ── Clothing ── */
      { name: 'Plain T-Shirt (M)', category: 'Clothing', barcode: '4400550066001', price: 40.00, quantity: 30, supplier: 'TextilePro', image: 'https://picsum.photos/seed/tshirtm/300/300' },
      { name: 'Baseball Cap', category: 'Clothing', barcode: '4400550066002', price: 25.00, quantity: 35, supplier: 'TextilePro', image: 'https://picsum.photos/seed/basecap/300/300' },
      { name: 'Cotton Socks (3pk)', category: 'Clothing', barcode: '4400550066003', price: 18.00, quantity: 50, supplier: 'TextilePro', image: 'https://picsum.photos/seed/socks3pk/300/300' },
      { name: 'Denim Jeans (32)', category: 'Clothing', barcode: '4400550066004', price: 120.00, quantity: 15, supplier: 'FashionHub', image: 'https://picsum.photos/seed/jeans32/300/300' },
      { name: 'Hoodie (L)', category: 'Clothing', barcode: '4400550066005', price: 85.00, quantity: 20, supplier: 'TextilePro', image: 'https://picsum.photos/seed/hoodiel/300/300' },

      /* ── Stationery ── */
      { name: 'Notebook A5', category: 'Stationery', barcode: '5500660077001', price: 8.00, quantity: 70, supplier: 'PaperPlus', image: 'https://picsum.photos/seed/notebooka5/300/300' },
      { name: 'Ballpoint Pen (5pk)', category: 'Stationery', barcode: '5500660077002', price: 6.00, quantity: 100, supplier: 'Bic', image: 'https://picsum.photos/seed/pens5pk/300/300' },
      { name: 'Sticky Notes (Pack)', category: 'Stationery', barcode: '5500660077003', price: 5.00, quantity: 80, supplier: 'PaperPlus', image: 'https://picsum.photos/seed/stickynote/300/300' },
      { name: 'A4 Paper Ream', category: 'Stationery', barcode: '5500660077004', price: 35.00, quantity: 25, supplier: 'PaperPlus', image: 'https://picsum.photos/seed/a4paper/300/300' },
      { name: 'Stapler', category: 'Stationery', barcode: '5500660077005', price: 15.00, quantity: 30, supplier: 'PaperPlus', image: 'https://picsum.photos/seed/stapler1/300/300' },
      { name: 'Highlighters (4pk)', category: 'Stationery', barcode: '5500660077006', price: 10.00, quantity: 45, supplier: 'PaperPlus', image: 'https://picsum.photos/seed/highlight4/300/300' },
    ];
    await db.products.bulkAdd(sampleProducts);
  }
}

export default db;
