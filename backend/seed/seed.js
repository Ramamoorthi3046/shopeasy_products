import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { sequelize, User, Brand, Category, Product } from '../models/index.js';
import { generateSku } from '../models/Product.js';
import { createPlaceholderPng } from './pngPlaceholder.js';

const imageFolder = fileURLToPath(new URL('../uploads/images/', import.meta.url));

const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

const brandNames = ['Nike', 'Apple', 'Samsung', 'Sony'];
const categoryNames = ['Shoes', 'Phones', 'Audio', 'Wearables'];

const products = [
  { name: 'Air Max 90', brand: 'Nike', category: 'Shoes', price: 10995, stock: 24, description: 'Classic cushioned sneaker with a visible Air unit and durable leather overlays.' },
  { name: 'Pegasus Trail Runner', brand: 'Nike', category: 'Shoes', price: 8495, stock: 3, description: 'Lightweight trail runner with an aggressive outsole for loose and wet terrain.' },
  { name: 'iPhone 15 128GB', brand: 'Apple', category: 'Phones', price: 79900, stock: 12, description: 'A16-class performance, 48 MP main camera and a bright OLED display.' },
  { name: 'Apple Watch SE', brand: 'Apple', category: 'Wearables', price: 29900, stock: 0, description: 'Everyday smartwatch with fitness tracking, crash detection and a retina display.' },
  { name: 'Galaxy S24', brand: 'Samsung', category: 'Phones', price: 74999, stock: 18, description: 'Compact flagship with a 120 Hz AMOLED screen and an AI-assisted camera.' },
  { name: 'Galaxy Buds2 Pro', brand: 'Samsung', category: 'Audio', price: 14999, stock: 40, description: 'In-ear wireless earbuds with active noise cancellation and 24-bit audio.' },
  { name: 'WH-1000XM5 Headphones', brand: 'Sony', category: 'Audio', price: 29990, stock: 5, description: 'Industry-leading noise cancelling over-ear headphones with 30-hour battery life.' },
  { name: 'LinkBuds S', brand: 'Sony', category: 'Audio', price: 16990, stock: 22, description: 'Small, comfortable earbuds that balance ambient sound and noise cancelling.' },
  { name: 'Galaxy Watch6', brand: 'Samsung', category: 'Wearables', price: 27999, stock: 9, description: 'Sleep coaching, body composition analysis and a rotating bezel-free design.' },
  { name: 'Revolution 6 Next Nature', brand: 'Nike', category: 'Shoes', price: 3995, stock: 0, description: 'Budget-friendly daily trainer made with at least 20% recycled content.', is_active: false },
];

const seed = async () => {
  await sequelize.authenticate();
  await sequelize.sync();
  await mkdir(imageFolder, { recursive: true });

  // Running the seed twice is safe: rows that already exist are left alone
  const [admin] = await User.findOrCreate({
    where: { email: 'admin@shopeasy.com' },
    defaults: { name: 'Admin', password: ADMIN_PASSWORD, role: 'admin' },
  });

  const brands = {};
  for (const name of brandNames) [brands[name]] = await Brand.findOrCreate({ where: { name } });

  const categories = {};
  for (const name of categoryNames) [categories[name]] = await Category.findOrCreate({ where: { name } });

  let created = 0;
  for (const item of products) {
    const exists = await Product.findOne({ where: { name: item.name, brand_id: brands[item.brand].id } });
    if (exists) continue;

    // A generated picture for each product, saved in uploads/images
    const fileName = `seed-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    await writeFile(`${imageFolder}${fileName}`, createPlaceholderPng(item.name));

    await Product.create({
      name: item.name,
      description: item.description,
      price: item.price,
      stock: item.stock,
      is_active: item.is_active ?? true,
      sku: generateSku(item.brand, item.category, item.name),
      image: `/uploads/images/${fileName}`,
      brand_id: brands[item.brand].id,
      category_id: categories[item.category].id,
      created_by: admin.id,
    });
    created += 1;
  }

  console.log(`Seed complete: ${created} new product(s).`);
  console.log(`Admin login: admin@shopeasy.com / ${ADMIN_PASSWORD}`);
};

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
