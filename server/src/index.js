import "dotenv/config";
import "dotenv/config";
import express from "express";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { User, Table, Category, MenuItem, Order, Bill, Payment, AuditLog, Branch } from "./models.js";
import { CURRENCIES, convertInrMinor, convertMinorToInr, currencyExponent, getInrRate, isSupportedCurrency } from "./currency.js";
const app = express(),
  server = http.createServer(app),
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || process.env.RENDER_EXTERNAL_URL || "http://localhost:5173",
      methods: ["GET", "POST", "PATCH"],
    },
  });
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));
    const user = jwt.verify(token, process.env.JWT_SECRET || "dev-only-change-me");
    const account = await User.findById(user.id).select("active").lean();
    if (!account?.active) return next(new Error("Account access has been removed"));
    socket.data.user = user;
    next();
  } catch { next(new Error("Invalid session")); }
});
app.use(cors({ origin: process.env.CLIENT_ORIGIN || process.env.RENDER_EXTERNAL_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
  req.io = io;
  next();
});
const tokenFor = (u) =>
  jwt.sign(
    { id: u._id, role: u.role, branchKey: u.branchKey || "blr" },
    process.env.JWT_SECRET || "dev-only-change-me",
    { expiresIn: "12h" },
  );
function auth(...roles) {
  return async (req, res, next) => {
    let d;
    try {
      let h = req.headers.authorization || "",
        token = h.startsWith("Bearer ") ? h.slice(7) : "";
      d = jwt.verify(token, process.env.JWT_SECRET || "dev-only-change-me");
    } catch {
      return res.status(401).json({ error: "Please sign in" });
    }
    try {
      const account = await User.findById(d.id).select("active").lean();
      if (!account?.active)
        return res.status(401).json({ error: "Your account access has been removed" });
      req.user = d;
      if (roles.length && !roles.includes(d.role))
        return res.status(403).json({ error: "Insufficient permission" });
      next();
    } catch {
      return res.status(401).json({ error: "Could not verify your account" });
    }
  };
}
const err = (res, e) =>
  res.status(e.status || 500).json({ error: e.message || "Server error" });
const asyncRoute = (f) => (req, res, next) =>
  Promise.resolve(f(req, res, next)).catch(next);
const defaultBranchKey = "blr";
const branchKeyFor = (req) =>
  req.user?.role === "admin"
    ? String(req.query.branchKey || req.body.branchKey || req.params.branchKey || defaultBranchKey).toLowerCase()
    : String(req.user?.branchKey || defaultBranchKey).toLowerCase();
async function branchByKey(key) {
  const branch = await Branch.findOne({ key: String(key || defaultBranchKey).toLowerCase(), active: true }).lean();
  if (!branch) { const error = new Error("Branch not found or inactive"); error.status = 404; throw error; }
  return branch;
}
async function branchCurrency(branch) {
  const fx = await getInrRate(branch.currency);
  return { ...fx, exponent: currencyExponent(branch.currency) };
}
function branchPrice(priceInrMinor, branch, fx) {
  return convertInrMinor(priceInrMinor, fx.rate, fx.exponent);
}
async function publicBranch(req) {
  const table = String(req.query.table || "").toUpperCase();
  const qr = String(req.query.qr || "");
  if (table && qr) {
    const tableDoc = await Table.findOne({ number: table, qrToken: qr, active: true }).lean();
    if (!tableDoc) { const error = new Error("This table QR code is not active"); error.status = 400; throw error; }
    return branchByKey(tableDoc.branchKey || defaultBranchKey);
  }
  return branchByKey(req.query.branchKey || defaultBranchKey);
}
const emitOrder = (req, o) => {
  req.io.emit("order:update", o);
  return o;
};
app.get("/api/health", (req, res) =>
  res.json({ ok: true, service: "saffron-table" }),
);
app.get("/api/config/public", asyncRoute(async (req, res) => {
  const branch = await publicBranch(req);
  const fx = await branchCurrency(branch);
  res.json({
    gstRate: Number(process.env.GST_RATE || 5),
    branchKey: branch.key,
    branchName: branch.name,
    countryCode: branch.countryCode,
    currency: branch.currency,
    exchangeRate: fx.rate,
    exchangeRateDate: fx.date,
    currencyExponent: fx.exponent,
    currencies: CURRENCIES,
  });
}));
app.get("/api/branches", auth("admin", "kitchen", "cashier"), asyncRoute(async (req, res) => {
  const branches = req.user.role === "admin"
    ? await Branch.find({ active: true }).sort({ name: 1 }).lean()
    : await Branch.find({ key: req.user.branchKey || defaultBranchKey, active: true }).lean();
  res.json(branches);
}));
app.post("/api/branches", auth("admin"), asyncRoute(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const countryCode = String(req.body.countryCode || "").toUpperCase();
  const currency = String(req.body.currency || "").toUpperCase();
  const key = String(req.body.key || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).toLowerCase();
  if (name.length < 2 || name.length > 80 || !/^[A-Z]{2}$/.test(countryCode) || !isSupportedCurrency(currency) || !/^[a-z0-9-]{2,32}$/.test(key)) {
    return res.status(400).json({ error: "Enter a branch name, valid country, and supported currency" });
  }
  await getInrRate(currency);
  const source = await Branch.findOne({ key: String(req.body.cloneFrom || defaultBranchKey).toLowerCase(), active: true }).lean();
  if (!source) return res.status(404).json({ error: "Choose an existing branch to copy its starting menu from" });
  const branch = await Branch.create({ key, name, countryCode, currency });
  const [categories, items, tables] = await Promise.all([
    Category.find({ branchKey: source.key }).lean(),
    MenuItem.find({ branchKey: source.key }).lean(),
    Table.find({ branchKey: source.key, active: true }).lean(),
  ]);
  try {
    if (categories.length) await Category.insertMany(categories.map(({ _id, ...item }) => ({ ...item, branchKey: key })));
    if (items.length) await MenuItem.insertMany(items.map(({ _id, ...item }) => ({ ...item, branchKey: key })));
    if (tables.length) await Table.insertMany(tables.map(({ _id, number, active }) => ({ number, active, branchKey: key, qrToken: randomBytes(16).toString("hex") })));
  } catch (error) {
    await Promise.all([Category.deleteMany({ branchKey: key }), MenuItem.deleteMany({ branchKey: key }), Table.deleteMany({ branchKey: key }), Branch.deleteOne({ _id: branch._id })]);
    throw error;
  }
  res.status(201).json(branch);
}));
app.patch("/api/branches/:key", auth("admin"), asyncRoute(async (req, res) => {
  const update = {};
  let requestedRate;
  if (req.body.currency !== undefined) {
    const currency = String(req.body.currency).toUpperCase();
    if (!isSupportedCurrency(currency)) return res.status(400).json({ error: "Choose a supported currency" });
    requestedRate = await getInrRate(currency);
    update.currency = currency;
  }
  if (req.body.countryCode !== undefined) {
    const countryCode = String(req.body.countryCode).toUpperCase();
    if (!/^[A-Z]{2}$/.test(countryCode)) return res.status(400).json({ error: "Choose a valid country" });
    update.countryCode = countryCode;
  }
  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (name.length < 2 || name.length > 80) return res.status(400).json({ error: "Branch name must be 2–80 characters" });
    update.name = name;
  }
  const branch = await Branch.findOneAndUpdate({ key: req.params.key }, { $set: update }, { new: true, runValidators: true });
  if (!branch) return res.status(404).json({ error: "Branch not found" });
  const fx = requestedRate ? { ...requestedRate, exponent: currencyExponent(branch.currency) } : await branchCurrency(branch);
  res.json({ ...branch.toObject(), exchangeRate: fx.rate, exchangeRateDate: fx.date, currencyExponent: fx.exponent });
}));
app.post(
  "/api/auth/login",
  asyncRoute(async (req, res) => {
    const email = String(req.body.email || "").toLowerCase(),
      u = await User.findOne({ email, active: true });
    if (
      !u ||
      !(await bcrypt.compare(String(req.body.password || ""), u.passwordHash))
    )
      return res.status(401).json({ error: "Invalid email or password" });
    res.json({
      token: tokenFor(u),
      user: { id: u._id, name: u.name, email: u.email, role: u.role, branchKey: u.branchKey || defaultBranchKey },
    });
  }),
);
app.get("/api/users", auth("admin"), asyncRoute(async (req, res) => res.json(await User.find({ branchKey: branchKeyFor(req) }, "name email role active branchKey").sort({ name: 1 }).lean())));
app.post("/api/users", auth("admin"), asyncRoute(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(String(email || "")) || String(password || "").length < 10 || !["admin", "kitchen", "cashier"].includes(role)) return res.status(400).json({ error: "Enter a name, valid email, role, and a password of at least 10 characters" });
  const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role, branchKey: branchKeyFor(req) });
  res.status(201).json({ _id: user._id, name: user.name, email: user.email, role: user.role, active: user.active });
}));
app.patch("/api/users/:id", auth("admin"), asyncRoute(async (req, res) => {
  if (typeof req.body.active !== "boolean")
    return res.status(400).json({ error: "Choose whether staff access should be active" });
  const branchKey = branchKeyFor(req);
  const user = await User.findOne({ _id: req.params.id, branchKey });
  if (!user) return res.status(404).json({ error: "Staff member not found for this branch" });
  if (!req.body.active && String(user._id) === String(req.user.id))
    return res.status(400).json({ error: "You cannot remove your own administrator access" });
  if (!req.body.active && user.role === "admin") {
    const activeAdmins = await User.countDocuments({ branchKey, role: "admin", active: true });
    if (activeAdmins <= 1)
      return res.status(409).json({ error: "Keep at least one active administrator for this branch" });
  }
  user.active = req.body.active;
  await user.save();
  if (!user.active) {
    for (const socket of io.sockets.sockets.values()) {
      if (String(socket.data.user?.id) === String(user._id)) socket.disconnect(true);
    }
  }
  res.json({ _id: user._id, name: user.name, email: user.email, role: user.role, active: user.active, branchKey: user.branchKey });
}));
app.get(
  "/api/menu",
  asyncRoute(async (req, res) =>
    {
      const branch = req.user ? await branchByKey(branchKeyFor(req)) : await publicBranch(req);
      const fx = await branchCurrency(branch);
      const items = await MenuItem.find({ branchKey: branch.key, available: true }).sort({ category: 1, name: 1 }).lean();
      res.json(items.map(item => ({ ...item, basePriceInr: item.price, price: branchPrice(item.price, branch, fx), currency: branch.currency })));
    },
  ),
);
app.get(
  "/api/menu/all",
  auth("admin"),
  asyncRoute(async (req, res) => {
    const branch = await branchByKey(branchKeyFor(req));
    const fx = await branchCurrency(branch);
    const items = await MenuItem.find({ branchKey: branch.key }).sort({ category: 1, name: 1 }).lean();
    res.json(items.map(item => ({ ...item, basePriceInr: item.price, price: branchPrice(item.price, branch, fx), currency: branch.currency })));
  }),
);
app.get("/api/categories", asyncRoute(async (req, res) => {
  const branch = req.user ? await branchByKey(branchKeyFor(req)) : await publicBranch(req);
  res.json(await Category.find({ branchKey: branch.key, active: true }).sort({ sort: 1, name: 1 }).lean());
}));
app.get("/api/categories/all", auth("admin"), asyncRoute(async (req, res) => {
  const branch = await branchByKey(branchKeyFor(req));
  res.json(await Category.find({ branchKey: branch.key }).sort({ sort: 1, name: 1 }).lean());
}));
app.post("/api/categories", auth("admin"), asyncRoute(async (req, res) => {
  const name = String(req.body.name || "").trim();
  if (!name || name.length > 40) return res.status(400).json({ error: "Category name must be 1–40 characters" });
  const branch = await branchByKey(branchKeyFor(req));
  res.status(201).json(await Category.create({ name, branchKey: branch.key }));
}));
app.patch("/api/categories/:id", auth("admin"), asyncRoute(async (req, res) => {
  const branch = await branchByKey(branchKeyFor(req));
  const category = await Category.findOneAndUpdate({ _id: req.params.id, branchKey: branch.key }, { active: Boolean(req.body.active) }, { new: true, runValidators: true });
  if (!category) return res.status(404).json({ error: "Category not found in this branch" });
  res.json(category);
}));
app.post(
  "/api/menu",
  auth("admin"),
  asyncRoute(async (req, res) => {
    const branch = await branchByKey(branchKeyFor(req));
    const fx = await branchCurrency(branch);
    const localMinor = Number(req.body.price);
    if (!Number.isSafeInteger(localMinor) || localMinor < 0) return res.status(400).json({ error: "Enter a valid price" });
    const item = await MenuItem.create({ ...req.body, branchKey: branch.key, price: convertMinorToInr(localMinor, fx.rate, fx.exponent) });
    res.status(201).json({ ...item.toObject(), basePriceInr: item.price, price: branchPrice(item.price, branch, fx), currency: branch.currency });
  }),
);
app.patch(
  "/api/menu/:id",
  auth("admin"),
  asyncRoute(async (req, res) => {
    const branch = await branchByKey(branchKeyFor(req));
    const fx = await branchCurrency(branch);
    const update = { ...req.body };
    if (update.price !== undefined) {
      const localMinor = Number(update.price);
      if (!Number.isSafeInteger(localMinor) || localMinor < 0) return res.status(400).json({ error: "Enter a valid price" });
      update.price = convertMinorToInr(localMinor, fx.rate, fx.exponent);
    }
    const item = await MenuItem.findOneAndUpdate({ _id: req.params.id, branchKey: branch.key }, update, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ error: "Menu item not found in this branch" });
    res.json({ ...item.toObject(), basePriceInr: item.price, price: branchPrice(item.price, branch, fx), currency: branch.currency });
  }),
);
app.delete(
  "/api/menu/:id",
  auth("admin"),
  asyncRoute(async (req, res) => {
    const branch = await branchByKey(branchKeyFor(req));
    await MenuItem.findOneAndDelete({ _id: req.params.id, branchKey: branch.key });
    res.status(204).end();
  }),
);
app.get("/api/tables/public", asyncRoute(async (req, res) => {
  const branch = await publicBranch(req);
  res.json(await Table.find({ branchKey: branch.key, active: true }, "number qrToken branchKey").sort({ number: 1 }).lean());
}));
app.get(
  "/api/tables",
  auth("admin"),
  asyncRoute(async (req, res) => {
    const branch = await branchByKey(branchKeyFor(req));
    res.json(await Table.find({ branchKey: branch.key }).sort({ number: 1 }).lean());
  }),
);
app.post(
  "/api/tables",
  auth("admin"),
  asyncRoute(async (req, res) => {
    const branch = await branchByKey(branchKeyFor(req));
    res.status(201).json(await Table.create({ number: String(req.body.number || "").trim().toUpperCase(), branchKey: branch.key }));
  }),
);
app.patch(
  "/api/tables/:id",
  auth("admin"),
  asyncRoute(async (req, res) => {
    const branch = await branchByKey(branchKeyFor(req));
    const table = await Table.findOneAndUpdate({ _id: req.params.id, branchKey: branch.key }, req.body, { new: true, runValidators: true });
    if (!table) return res.status(404).json({ error: "Table not found in this branch" });
    res.json(table);
  }),
);
app.get(
  "/api/orders",
  auth("admin", "kitchen", "cashier"),
  asyncRoute(async (req, res) => {
    let q = { branchKey: branchKeyFor(req) };
    if (req.query.status) q.status = req.query.status;
    if (req.query.table) q.table = req.query.table;
    if (req.query.from || req.query.to)
      q.createdAt = {
        $gte: new Date(req.query.from || 0),
        $lte: new Date(req.query.to || Date.now()),
      };
    res.json(await Order.find(q).sort({ createdAt: -1 }).limit(200).lean());
  }),
);
app.post(
  "/api/orders",
  asyncRoute(async (req, res) => {
    const { table, items, notes } = req.body;
    if (typeof table !== "string" || !/^T[A-Z0-9-]{1,9}$/i.test(table))
      return res
        .status(400)
        .json({ error: "A valid table number is required" });
    const tableDoc = await Table.findOne({ number: table.toUpperCase(), active: true, qrToken: String(req.body.qrToken || "") });
    if (!tableDoc)
      return res.status(400).json({ error: "This table QR code is not active" });
    const branch = await branchByKey(tableDoc.branchKey || defaultBranchKey);
    const fx = await branchCurrency(branch);
    if (!Array.isArray(items) || !items.length || items.length > 50)
      return res.status(400).json({ error: "Add at least one menu item" });
    const ids = [...new Set(items.map((x) => String(x.itemId || x._id || "")))],
      docs = await MenuItem.find({ _id: { $in: ids }, available: true }).lean();
    if (docs.length !== ids.length)
      return res
        .status(400)
        .json({ error: "One or more menu items are unavailable" });
    let lines = [];
    for (const row of items) {
      const d = docs.find(
          (x) => String(x._id) === String(row.itemId || row._id),
        ),
        q = Number(row.qty);
      if (!Number.isInteger(q) || q < 1 || q > 99)
        return res
          .status(400)
          .json({ error: "Item quantity must be between 1 and 99" });
      if (d.branchKey !== branch.key) return res.status(400).json({ error: "Menu item does not belong to this branch" });
      lines.push({ itemId: d._id, name: d.name, qty: q, price: branchPrice(d.price, branch, fx) });
    }
    const subtotal = lines.reduce((a, x) => a + x.qty * x.price, 0),
      tax = Math.round((subtotal * Number(process.env.GST_RATE || 5)) / 100),
      order = await Order.create({
        orderId: `ST-${randomBytes(4).toString("hex").toUpperCase()}`,
        branchKey: branch.key,
        currency: branch.currency,
        exchangeRate: fx.rate,
        exchangeRateDate: fx.date,
        currencyExponent: fx.exponent,
        table: table.toUpperCase(),
        tableId: tableDoc._id,
        diningSession: String(req.body.diningSession || "").slice(0, 80),
        items: lines,
        subtotal,
        tax,
        total: subtotal + tax,
        notes: String(notes || "").slice(0, 300),
      });
    try { await Bill.create({ billId: order.orderId, order: order._id, orders: [order._id], branchKey: order.branchKey, currency: order.currency, exchangeRate: order.exchangeRate, exchangeRateDate: order.exchangeRateDate, currencyExponent: order.currencyExponent, orderId: order.orderId, table: order.table, items: order.items, subtotal: order.subtotal, tax: order.tax, total: order.total }); }
    catch (e) { await Order.deleteOne({ _id: order._id }); throw e; }
    req.io.emit("order:new", order);
    res.status(201).json(order);
  }),
);
app.get("/api/orders/session/:sessionId", asyncRoute(async (req, res) => {
  const table = String(req.query.table || "").toUpperCase();
  const validTable = await Table.exists({ number: table, qrToken: String(req.query.qr || ""), active: true });
  if (!validTable || !/^[\w-]{12,80}$/.test(req.params.sessionId)) return res.status(400).json({ error: "Invalid dining session" });
  res.json(await Order.find({ table, diningSession: req.params.sessionId }).sort({ createdAt: -1 }).limit(30).lean());
}));
app.get(
  "/api/orders/:id",
  asyncRoute(async (req, res) => {
    const o = await Order.findOne({
      $or: [
        { orderId: req.params.id },
        { _id: mongoose.isValidObjectId(req.params.id) ? req.params.id : null },
      ],
    }).lean();
    if (!o) return res.status(404).json({ error: "Order not found" });
    res.json(o);
  }),
);
app.get("/api/bills", auth("admin", "cashier"), asyncRoute(async (req, res) => {
  const q = { branchKey: branchKeyFor(req) };
  if (req.query.status) q.paymentStatus = req.query.status;
  if (req.query.query) { const escaped = String(req.query.query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); q.$or = [{ orderId: new RegExp(escaped, "i") }, { table: new RegExp(escaped, "i") }]; }
  res.json(await Bill.find(q).sort({ createdAt: -1 }).limit(200).lean());
}));
app.patch(
  "/api/orders/:id/status",
  auth("admin", "kitchen"),
  asyncRoute(async (req, res) => {
    const allowed = ["New", "Preparing", "Ready", "Served", "Cancelled"];
    if (!allowed.includes(req.body.status))
      return res.status(400).json({ error: "Invalid order status" });
    const reason = String(req.body.reason || "").trim();
    if (req.body.status === "Cancelled" && reason.length < 3)
      return res.status(400).json({ error: "Add a short reason for cancelling this order" });
    const branchKey = branchKeyFor(req);
    const o = await Order.findOne({ _id: req.params.id, branchKey });
    if (!o) return res.status(404).json({ error: "Order not found" });
    if (o.paymentStatus === "Paid" && req.body.status === "Cancelled") return res.status(409).json({ error: "Paid orders cannot be cancelled" });
    const previousStatus = o.status;
    o.status = req.body.status;
    await o.save();
    await AuditLog.create({ user: req.user.id, action: req.body.status === "Cancelled" ? "order.cancelled" : "order.status_changed", entityType: "order", entityId: o.orderId, reason: req.body.status === "Cancelled" ? reason : undefined, details: { previousStatus, status: o.status } });
    res.json(emitOrder(req, o));
  }),
);
app.post(
  "/api/payments",
  auth("admin", "cashier"),
  asyncRoute(async (req, res) => {
    const { orderId, orderIds, method } = req.body;
    if (!["Cash", "Card", "UPI", "Other"].includes(method))
      return res.status(400).json({ error: "Choose a valid payment method" });
    const ids = [...new Set(Array.isArray(orderIds) ? orderIds : [orderId])];
    if (!ids.length || ids.some(id => !mongoose.isValidObjectId(id))) return res.status(400).json({ error: "Select valid orders" });
    const selected = await Order.find({ _id: { $in: ids } });
    if (selected.length !== ids.length) return res.status(404).json({ error: "One or more orders were not found" });
    const branchKey = branchKeyFor(req);
    if (selected.some(o => o.branchKey !== branchKey)) return res.status(403).json({ error: "These orders belong to a different branch" });
    if (selected.some(o => o.status !== "Served" || o.paymentStatus !== "Unpaid")) return res.status(409).json({ error: "Only served, unpaid orders can be settled" });
    if (selected.some(o => o.currency !== selected[0].currency)) return res.status(400).json({ error: "Orders with different currencies cannot be combined" });
    if (selected.length > 1 && (selected.some(o => o.table !== selected[0].table || !o.diningSession || o.diningSession !== selected[0].diningSession))) return res.status(400).json({ error: "Combine orders only from the same table session" });
    const ordered = [...selected].sort((a,b)=>String(a._id).localeCompare(String(b._id)));
    const lockedOrders = [];
    for (const candidate of ordered) {
      const locked = await Order.findOneAndUpdate({ _id: candidate._id, paymentStatus: "Unpaid" }, { $set: { paymentStatus: "Processing" } }, { new: true });
      if (!locked) { await Order.updateMany({ _id: { $in: lockedOrders }, paymentStatus: "Processing" }, { $set: { paymentStatus: "Unpaid" } }); return res.status(409).json({ error: "One of these orders is already being settled" }); }
      lockedOrders.push(candidate._id);
    }
    const anchor = ordered[0], allIds = ordered.map(o=>o._id), aggregate = selected.length > 1;
    const lockUpdate = aggregate ? {
      paymentStatus: "Processing", orders: allIds, orderId: selected.map(o=>o.orderId).join(", "),
      branchKey: anchor.branchKey, currency: anchor.currency, exchangeRate: anchor.exchangeRate, exchangeRateDate: anchor.exchangeRateDate, currencyExponent: anchor.currencyExponent,
      items: selected.flatMap(o=>o.items), subtotal: selected.reduce((s,o)=>s+o.subtotal,0),
      tax: selected.reduce((s,o)=>s+o.tax,0), total: selected.reduce((s,o)=>s+o.total,0),
    } : { paymentStatus: "Processing" };
    const bill = await Bill.findOneAndUpdate({ order: anchor._id, paymentStatus: "Unpaid" }, { $set: lockUpdate }, { new: true });
    if (!bill) { await Order.updateMany({ _id: { $in: lockedOrders }, paymentStatus: "Processing" }, { $set: { paymentStatus: "Unpaid" } }); return res.status(409).json({ error: "This bill is already being settled or has been paid" }); }
    const amount = selected.reduce((sum, o) => sum + o.total, 0);
    let payment;
    try { payment = await Payment.create({
      order: aggregate ? undefined : selected[0]._id,
      orders: selected.map(o => o._id),
      bill: bill._id,
      orderId: bill.billId,
      amount,
      branchKey: anchor.branchKey,
      currency: anchor.currency,
      exchangeRate: anchor.exchangeRate,
      exchangeRateDate: anchor.exchangeRateDate,
      currencyExponent: anchor.currencyExponent,
      method,
      collectedBy: req.user.id,
    }); } catch (e) { bill.paymentStatus = "Unpaid"; if(aggregate){const original=selected.find(o=>String(o._id)===String(anchor._id));bill.orders=[original._id];bill.orderId=original.orderId;bill.items=original.items;bill.subtotal=original.subtotal;bill.tax=original.tax;bill.total=original.total} await bill.save(); await Order.updateMany({ _id: { $in: lockedOrders }, paymentStatus: "Processing" }, { $set: { paymentStatus: "Unpaid" } }); throw e; }
    await Order.updateMany({ _id: { $in: selected.map(o => o._id) }, paymentStatus: "Processing" }, { $set: { paymentStatus: "Paid", paymentMethod: method, paidAt: new Date() } });
    await Bill.updateMany({ orders: { $in: selected.map(o => o._id) }, paymentStatus: { $in: ["Unpaid", "Processing"] } }, { $set: { paymentStatus: "Paid", paidAt: new Date() } });
    bill.paymentStatus = "Paid"; bill.paidAt = new Date(); await bill.save();
    await AuditLog.create({ user: req.user.id, action: "payment.collected", entityType: "payment", entityId: bill.billId, details: { amount: payment.amount, method: payment.method, orders: selected.map(o => o.orderId) } });
    const updated = await Order.find({ _id: { $in: selected.map(o => o._id) } });
    updated.forEach(o => req.io.emit("order:update", o));
    res.status(201).json({ payment, order: updated[0], orders: updated, bill });
  }),
);
app.get(
  "/api/payments",
  auth("admin", "cashier"),
  asyncRoute(async (req, res) =>
    res.json(await Payment.find({ branchKey: branchKeyFor(req) }).sort({ paidAt: -1 }).limit(200).lean()),
  ),
);
app.get(
  "/api/reports/summary",
  auth("admin"),
  asyncRoute(async (req, res) => {
    const start = req.query.from ? new Date(req.query.from) : new Date();
    if (!req.query.from) start.setHours(0, 0, 0, 0);
    const end = req.query.to ? new Date(req.query.to) : new Date();
    if (!req.query.to) end.setHours(23, 59, 59, 999);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) return res.status(400).json({ error: "Choose a valid date range" });
    const [branch, orderRows, paymentRows] = await Promise.all([
      branchByKey(branchKeyFor(req)),
      Order.find({ branchKey: branchKeyFor(req), createdAt: { $gte: start, $lte: end }, status: { $ne: "Cancelled" } }, "total currency exchangeRate currencyExponent").lean(),
      Payment.find({ branchKey: branchKeyFor(req), paidAt: { $gte: start, $lte: end } }, "amount currency exchangeRate currencyExponent").lean(),
    ]);
    const target = await branchCurrency(branch);
    const inTarget = (amount, row) => convertMinorBetweenCurrencies(
      amount,
      Number(row.exchangeRate || 1),
      Number(row.currencyExponent ?? currencyExponent(row.currency || "INR")),
      target.rate,
      target.exponent,
    );
    const sales = orderRows.reduce((sum, row) => sum + inTarget(row.total, row), 0);
    const collected = paymentRows.reduce((sum, row) => sum + inTarget(row.amount, row), 0);
    res.json({
      currency: branch.currency,
      orders: { count: orderRows.length, sales, average: orderRows.length ? sales / orderRows.length : 0 },
      payments: { count: paymentRows.length, collected },
    });
  }),
);
app.get("/api/reports/items", auth("admin"), asyncRoute(async (req, res) => {
  const start = req.query.from ? new Date(req.query.from) : new Date();
  if (!req.query.from) start.setHours(0, 0, 0, 0);
  const end = req.query.to ? new Date(req.query.to) : new Date();
  if (!req.query.to) end.setHours(23, 59, 59, 999);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) return res.status(400).json({ error: "Choose a valid date range" });
  const [branch, orders] = await Promise.all([
    branchByKey(branchKeyFor(req)),
    Order.find({ branchKey: branchKeyFor(req), createdAt: { $gte: start, $lte: end }, status: { $ne: "Cancelled" } }, "items currency exchangeRate currencyExponent").lean(),
  ]);
  const target = await branchCurrency(branch);
  const rows = new Map();
  for (const order of orders) for (const line of order.items) {
    const row = rows.get(line.name) || { _id: line.name, quantity: 0, sales: 0 };
    row.quantity += line.qty;
    row.sales += convertMinorBetweenCurrencies(
      line.qty * line.price,
      Number(order.exchangeRate || 1),
      Number(order.currencyExponent ?? currencyExponent(order.currency || "INR")),
      target.rate,
      target.exponent,
    );
    rows.set(line.name, row);
  }
  res.json([...rows.values()].sort((a, b) => b.sales - a.sales).slice(0, 50));
}));
const clientDist = fileURLToPath(new URL("../../client/dist/", import.meta.url));
app.use(express.static(clientDist));
app.get("*", (req, res, next) => {
  if (req.path === "/api" || req.path.startsWith("/api/")) return next();
  res.sendFile(fileURLToPath(new URL("../../client/dist/index.html", import.meta.url)), (error) => error && next(error));
});
app.use((e, req, res, next) => {
  console.error(e);
  if (e.code === 11000)
    return res.status(409).json({ error: "That record already exists" });
  if (e.name === "ValidationError" || e.name === "CastError")
    return res.status(400).json({ error: e.message });
  res.status(e.status || 500).json({ error: "Something went wrong" });
});
const port = Number(process.env.PORT || 4000);
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/saffron-table")
  .then(async () => {
    await Branch.updateOne(
      { key: defaultBranchKey },
      { $setOnInsert: { key: defaultBranchKey, name: "The Waterfall Restaurant", countryCode: "IN", currency: "INR", active: true } },
      { upsert: true },
    );
    await Branch.updateOne(
      { key: defaultBranchKey, name: "Bengaluru · The Saffron Room" },
      { $set: { name: "The Waterfall Restaurant" } },
    );
    await Promise.all([
      User.updateMany({ branchKey: { $exists: false } }, { $set: { branchKey: defaultBranchKey } }),
      Table.updateMany({ branchKey: { $exists: false } }, { $set: { branchKey: defaultBranchKey } }),
      Category.updateMany({ branchKey: { $exists: false } }, { $set: { branchKey: defaultBranchKey } }),
      MenuItem.updateMany({ branchKey: { $exists: false } }, { $set: { branchKey: defaultBranchKey } }),
      Order.updateMany({ branchKey: { $exists: false } }, { $set: { branchKey: defaultBranchKey, currency: "INR", exchangeRate: 1, currencyExponent: 2 } }),
      Bill.updateMany({ branchKey: { $exists: false } }, { $set: { branchKey: defaultBranchKey, currency: "INR", exchangeRate: 1, currencyExponent: 2 } }),
      Payment.updateMany({ branchKey: { $exists: false } }, { $set: { branchKey: defaultBranchKey, currency: "INR", exchangeRate: 1, currencyExponent: 2 } }),
    ]);
    await Promise.all([
      Table.collection.dropIndex("number_1").catch(() => {}),
      Category.collection.dropIndex("name_1").catch(() => {}),
    ]);
    server.listen(port, () => console.log(`Saffron Table API listening on ${port}`));
  })
  .catch((e) => {
    console.error("MongoDB connection failed:", e.message);
    process.exit(1);
  });
