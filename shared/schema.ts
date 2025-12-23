import { pgTable, text, serial, integer, boolean, timestamp, numeric, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  address: text("address"),
  vatNumber: text("vat_number"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  price: numeric("price").notNull(),
  sku: text("sku"),
  active: boolean("active").default(true),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  invoiceNumber: text("invoice_number").notNull(),
  date: timestamp("date").notNull(),
  dueDate: timestamp("due_date").notNull(),
  status: text("status").notNull().default("draft"), // draft, sent, paid, overdue, void
  subtotal: numeric("subtotal").notNull(),
  taxTotal: numeric("tax_total").notNull(),
  total: numeric("total").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").notNull().references(() => invoices.id),
  productId: integer("product_id").references(() => products.id),
  description: text("description").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price").notNull(),
  amount: numeric("amount").notNull(),
});

export const chargeSheets = pgTable("charge_sheets", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").notNull().references(() => invoices.id),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  chargeSheetNumber: text("charge_sheet_number").notNull(),
  date: timestamp("date").notNull(),
  period: text("period"), // e.g., "Jan 2024", "Week 1-5"
  status: text("status").notNull().default("draft"), // draft, submitted, approved, billed
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chargeSheetItems = pgTable("charge_sheet_items", {
  id: serial("id").primaryKey(),
  chargeSheetId: integer("charge_sheet_id").notNull().references(() => chargeSheets.id),
  date: timestamp("date").notNull(),
  description: text("description").notNull(),
  quantity: numeric("quantity").notNull(), // hours, units, etc.
  unitPrice: numeric("unit_price").notNull(),
  amount: numeric("amount").notNull(),
  category: text("category"), // e.g., "Development", "QA", "Design"
  notes: text("notes"),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull().default("My Company"),
  companyEmail: text("company_email"),
  companyAddress: text("company_address"),
  companyPhone: text("company_phone"),
  currency: text("currency").default("USD"),
  taxRate: numeric("tax_rate").default("0"),
});

// === RELATIONS ===

export const customersRelations = relations(customers, ({ many }) => ({
  invoices: many(invoices),
  chargeSheets: many(chargeSheets),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  customer: one(customers, {
    fields: [invoices.customerId],
    references: [customers.id],
  }),
  items: many(invoiceItems),
  chargeSheets: many(chargeSheets),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
  product: one(products, {
    fields: [invoiceItems.productId],
    references: [products.id],
  }),
}));

export const chargeSheetsRelations = relations(chargeSheets, ({ one, many }) => ({
  invoice: one(invoices, {
    fields: [chargeSheets.invoiceId],
    references: [invoices.id],
  }),
  customer: one(customers, {
    fields: [chargeSheets.customerId],
    references: [customers.id],
  }),
  items: many(chargeSheetItems),
}));

export const chargeSheetItemsRelations = relations(chargeSheetItems, ({ one }) => ({
  chargeSheet: one(chargeSheets, {
    fields: [chargeSheetItems.chargeSheetId],
    references: [chargeSheets.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, createdAt: true });
export const insertInvoiceItemSchema = createInsertSchema(invoiceItems).omit({ id: true });
export const insertChargeSheetSchema = createInsertSchema(chargeSheets).omit({ id: true, createdAt: true });
export const insertChargeSheetItemSchema = createInsertSchema(chargeSheetItems).omit({ id: true });
export const insertSettingsSchema = createInsertSchema(settings).omit({ id: true });

// === EXPLICIT API CONTRACT TYPES ===

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;

export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type InsertInvoiceItem = z.infer<typeof insertInvoiceItemSchema>;

export type ChargeSheet = typeof chargeSheets.$inferSelect;
export type InsertChargeSheet = z.infer<typeof insertChargeSheetSchema>;

export type ChargeSheetItem = typeof chargeSheetItems.$inferSelect;
export type InsertChargeSheetItem = z.infer<typeof insertChargeSheetItemSchema>;

export type Settings = typeof settings.$inferSelect;
export type InsertSettings = z.infer<typeof insertSettingsSchema>;

// Complex types for invoice creation with items
export const createInvoiceWithItemsSchema = insertInvoiceSchema.extend({
  items: z.array(insertInvoiceItemSchema.omit({ invoiceId: true })),
});

export type CreateInvoiceRequest = z.infer<typeof createInvoiceWithItemsSchema>;

// Complex types for charge sheet creation with items
export const createChargeSheetWithItemsSchema = insertChargeSheetSchema.extend({
  items: z.array(insertChargeSheetItemSchema.omit({ chargeSheetId: true })),
});

export type CreateChargeSheetRequest = z.infer<typeof createChargeSheetWithItemsSchema>;

export type InvoiceWithCustomer = Invoice & { customer: Customer };
export type InvoiceDetail = Invoice & { customer: Customer; items: InvoiceItem[] };

export type ChargeSheetWithCustomer = ChargeSheet & { customer: Customer };
export type ChargeSheetDetail = ChargeSheet & { customer: Customer; items: ChargeSheetItem[] };
