import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { User, Table, Category, MenuItem, Branch } from "./models.js";
await mongoose.connect(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/saffron-table",
);
const menu = [
  [
    "Smoky Paneer Tikka",
    "Charred cottage cheese, mint chutney, pickled onion",
    "Starters",
    36500,
    true,
    0,
  ],
  [
    "Butter Chicken",
    "Tandoor chicken in a slow-simmered tomato gravy",
    "Mains",
    42500,
    false,
    1,
  ],
  [
    "Saffron Dum Biryani",
    "Fragrant basmati, crisp onions, house raita",
    "Mains",
    38500,
    true,
    5,
  ],
  [
    "Dal Makhani",
    "Black lentils, finished overnight with cultured butter",
    "Mains",
    32500,
    true,
    2,
  ],
  [
    "Garlic Naan",
    "Tandoor-baked, brushed with garlic butter",
    "Breads",
    9500,
    true,
    6,
  ],
  [
    "Masala Chai",
    "House-blended tea, warming spices, steamed milk",
    "Beverages",
    8500,
    true,
    4,
  ],
  [
    "Gulab Jamun",
    "Warm khoya dumplings, rose syrup, pistachio",
    "Desserts",
    12500,
    true,
    7,
  ],
  [
    "Crispy Corn Chaat",
    "Sweet corn, lime, coriander and chaat masala",
    "Starters",
    19500,
    true,
    3,
  ],
];
await Branch.updateOne(
  { key: "blr" },
  { $setOnInsert: { key: "blr", name: "Bengaluru · The Saffron Room", countryCode: "IN", currency: "INR", active: true } },
  { upsert: true },
);
for (const name of ["Starters", "Mains", "Breads", "Beverages", "Desserts"])
  await Category.updateOne(
    { name, branchKey: "blr" },
    { $setOnInsert: { name, branchKey: "blr" } },
    { upsert: true },
  );
for (const [name, description, category, price, veg, image] of menu)
  await MenuItem.updateOne(
    { name, branchKey: "blr" },
    {
      $setOnInsert: {
        name,
        branchKey: "blr",
        description,
        category,
        price,
        veg,
        available: true,
        imageUrl: `https://images.unsplash.com/${["photo-1599487488170-d11ec9c172f0", "photo-1565557623262-b51c2513a641", "photo-1631452180519-c014fe946bc7", "photo-1567188040759-fb8a883dc6d8", "photo-1567188040759-fb8a883dc6d8", "photo-1603894584373-5ac82b2ae398", "photo-1589302168068-964664d93dc0", "photo-1601050690597-df0568f70950"][image]}?auto=format&fit=crop&w=680&q=85`,
      },
    },
    { upsert: true },
  );
for (let i = 1; i <= 8; i++) {
  const number = `T${String(i).padStart(2, "0")}`;
  const existing = await Table.findOne({ number, branchKey: "blr" });
  if (!existing) await Table.create({ number, branchKey: "blr", active: true, qrToken: randomBytes(16).toString("hex") });
  else if (!existing.qrToken) { existing.qrToken = randomBytes(16).toString("hex"); await existing.save(); }
}
const hash = await bcrypt.hash("Hotel123!", 12);
for (const [name, email, role] of [
  ["Arjun Kumar", "admin@saffrontable.test", "admin"],
  ["Meera Rao", "meera@saffrontable.test", "kitchen"],
  ["Vikram Nair", "vikram@saffrontable.test", "cashier"],
])
  await User.updateOne(
    { email },
    { $setOnInsert: { name, email, role, branchKey: "blr", passwordHash: hash, active: true } },
    { upsert: true },
  );
console.log("Sample categories, menu, tables, and staff accounts are ready.");
await mongoose.disconnect();
