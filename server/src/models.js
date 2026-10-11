import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
const { Schema, model } = mongoose;
export const Branch = model(
  "Branch",
  new Schema(
    {
      key: { type: String, required: true, unique: true, lowercase: true, match: /^[a-z0-9-]{2,32}$/ },
      name: { type: String, required: true, trim: true },
      countryCode: { type: String, required: true, uppercase: true, minlength: 2, maxlength: 2, default: "IN" },
      currency: { type: String, required: true, uppercase: true, minlength: 3, maxlength: 3, default: "INR" },
      active: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);
export const User = model(
  "User",
  new Schema(
    {
      name: { type: String, required: true },
      email: { type: String, required: true, unique: true, lowercase: true },
      passwordHash: { type: String, required: true },
      role: {
        type: String,
        enum: ["admin", "kitchen", "cashier"],
        default: "kitchen",
      },
      branchKey: { type: String, default: "blr", index: true },
      active: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);
export const Table = model(
  "DiningTable",
  new Schema(
    {
      number: { type: String, required: true },
      branchKey: { type: String, default: "blr", index: true },
      qrToken: { type: String, unique: true, sparse: true, default: () => randomBytes(16).toString("hex") },
      active: { type: Boolean, default: true },
    },
    { timestamps: true, autoIndex: true },
  ),
);
Table.schema.index({ branchKey: 1, number: 1 }, { unique: true });
export const Category = model(
  "Category",
  new Schema({
    name: { type: String, required: true },
    branchKey: { type: String, default: "blr", index: true },
    sort: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  }),
);
Category.schema.index({ branchKey: 1, name: 1 }, { unique: true });
export const MenuItem = model(
  "MenuItem",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      branchKey: { type: String, default: "blr", index: true },
      description: { type: String, default: "" },
      category: { type: String, required: true },
      price: { type: Number, required: true, min: 0 },
      veg: { type: Boolean, default: true },
      available: { type: Boolean, default: true },
      imageUrl: String,
    },
    { timestamps: true },
  ),
);
const OrderLine = new Schema(
  {
    itemId: { type: Schema.Types.ObjectId, ref: "MenuItem" },
    name: { type: String, required: true },
    qty: { type: Number, required: true, min: 1, max: 99 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);
export const Order = model(
  "Order",
  new Schema(
    {
      orderId: { type: String, unique: true, index: true },
      branchKey: { type: String, default: "blr", index: true },
      currency: { type: String, default: "INR", uppercase: true },
      exchangeRate: { type: Number, default: 1 },
      exchangeRateDate: String,
      currencyExponent: { type: Number, default: 2 },
      table: { type: String, required: true, index: true },
      tableId: { type: Schema.Types.ObjectId, ref: "DiningTable", index: true },
      diningSession: { type: String, index: true },
      items: { type: [OrderLine], required: true },
      subtotal: { type: Number, required: true, min: 0 },
      tax: { type: Number, required: true, min: 0 },
      total: { type: Number, required: true, min: 0 },
      status: {
        type: String,
        enum: ["New", "Preparing", "Ready", "Served", "Cancelled"],
        default: "New",
        index: true,
      },
      paymentStatus: {
        type: String,
        enum: ["Unpaid", "Processing", "Paid"],
        default: "Unpaid",
        index: true,
      },
      paymentMethod: { type: String, enum: ["Cash", "Card", "UPI", "Other"] },
      paidAt: Date,
      notes: { type: String, default: "" },
    },
    { timestamps: true },
  ),
);
export const Bill = model(
  "Bill",
  new Schema(
    {
      billId: { type: String, required: true, unique: true, index: true },
      branchKey: { type: String, default: "blr", index: true },
      currency: { type: String, default: "INR", uppercase: true },
      exchangeRate: { type: Number, default: 1 },
      exchangeRateDate: String,
      currencyExponent: { type: Number, default: 2 },
      order: { type: Schema.Types.ObjectId, ref: "Order", sparse: true, unique: true },
      orders: [{ type: Schema.Types.ObjectId, ref: "Order" }],
      orderId: { type: String, required: true, index: true },
      table: { type: String, required: true, index: true },
      items: { type: [OrderLine], required: true },
      subtotal: { type: Number, required: true, min: 0 },
      tax: { type: Number, required: true, min: 0 },
      total: { type: Number, required: true, min: 0 },
      paymentStatus: { type: String, enum: ["Unpaid", "Processing", "Paid"], default: "Unpaid", index: true },
      paidAt: Date,
    },
    { timestamps: true },
  ),
);
export const Payment = model(
  "Payment",
  new Schema(
    {
      order: { type: Schema.Types.ObjectId, ref: "Order" },
      orders: [{ type: Schema.Types.ObjectId, ref: "Order" }],
      bill: { type: Schema.Types.ObjectId, ref: "Bill", unique: true, sparse: true },
      orderId: { type: String, required: true },
      branchKey: { type: String, default: "blr", index: true },
      currency: { type: String, default: "INR", uppercase: true },
      exchangeRate: { type: Number, default: 1 },
      exchangeRateDate: String,
      currencyExponent: { type: Number, default: 2 },
      amount: { type: Number, required: true, min: 0 },
      method: {
        type: String,
        enum: ["Cash", "Card", "UPI", "Other"],
        required: true,
      },
      collectedBy: { type: Schema.Types.ObjectId, ref: "User" },
      paidAt: { type: Date, default: Date.now },
    },
    { timestamps: true },
  ),
);
export const AuditLog = model(
  "AuditLog",
  new Schema({ user: { type: Schema.Types.ObjectId, ref: "User" }, action: { type: String, required: true }, entityType: { type: String, required: true }, entityId: { type: String, required: true, index: true }, reason: String, details: Schema.Types.Mixed }, { timestamps: true }),
);
