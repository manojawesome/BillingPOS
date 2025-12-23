import { 
  customers, products, invoices, invoiceItems, chargeSheets, chargeSheetItems, settings,
  type Customer, type InsertCustomer,
  type Product, type InsertProduct,
  type Invoice, type InsertInvoice, type CreateInvoiceRequest, type InvoiceWithCustomer, type InvoiceDetail,
  type ChargeSheet, type InsertChargeSheet, type CreateChargeSheetRequest, type ChargeSheetWithCustomer, type ChargeSheetDetail,
  type Settings, type InsertSettings,
  type InvoiceItem
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer>;

  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;

  // Invoices
  getInvoices(): Promise<InvoiceWithCustomer[]>;
  getInvoice(id: number): Promise<InvoiceDetail | undefined>;
  createInvoice(invoice: CreateInvoiceRequest): Promise<InvoiceDetail>;
  updateInvoiceStatus(id: number, status: string): Promise<Invoice>;

  // Charge Sheets
  getChargeSheets(): Promise<ChargeSheetWithCustomer[]>;
  getChargeSheet(id: number): Promise<ChargeSheetDetail | undefined>;
  createChargeSheet(chargeSheet: CreateChargeSheetRequest): Promise<ChargeSheetDetail>;
  updateChargeSheetStatus(id: number, status: string): Promise<ChargeSheet>;

  // Settings
  getSettings(): Promise<Settings>;
  updateSettings(settings: InsertSettings): Promise<Settings>;
}

export class DatabaseStorage implements IStorage {
  // Customers
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async updateCustomer(id: number, updates: Partial<InsertCustomer>): Promise<Customer> {
    const [updated] = await db.update(customers).set(updates).where(eq(customers.id, id)).returning();
    return updated;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.active, true)).orderBy(products.name);
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: number, updates: Partial<InsertProduct>): Promise<Product> {
    const [updated] = await db.update(products).set(updates).where(eq(products.id, id)).returning();
    return updated;
  }

  // Invoices
  async getInvoices(): Promise<InvoiceWithCustomer[]> {
    return await db.query.invoices.findMany({
      with: {
        customer: true,
      },
      orderBy: desc(invoices.date),
    });
  }

  async getInvoice(id: number): Promise<InvoiceDetail | undefined> {
    return await db.query.invoices.findFirst({
      where: eq(invoices.id, id),
      with: {
        customer: true,
        items: true,
      },
    });
  }

  async createInvoice(invoiceData: CreateInvoiceRequest): Promise<InvoiceDetail> {
    const { items, ...invoiceFields } = invoiceData;
    
    return await db.transaction(async (tx) => {
      const [newInvoice] = await tx.insert(invoices).values(invoiceFields).returning();
      
      if (items && items.length > 0) {
        await tx.insert(invoiceItems).values(
          items.map(item => ({ ...item, invoiceId: newInvoice.id }))
        );
      }

      const created = await tx.query.invoices.findFirst({
        where: eq(invoices.id, newInvoice.id),
        with: {
          customer: true,
          items: true,
        },
      });

      if (!created) throw new Error("Failed to create invoice");
      return created;
    });
  }

  async updateInvoiceStatus(id: number, status: string): Promise<Invoice> {
    const [updated] = await db.update(invoices).set({ status }).where(eq(invoices.id, id)).returning();
    return updated;
  }

  // Charge Sheets
  async getChargeSheets(): Promise<ChargeSheetWithCustomer[]> {
    return await db.query.chargeSheets.findMany({
      with: {
        customer: true,
      },
      orderBy: desc(chargeSheets.date),
    });
  }

  async getChargeSheet(id: number): Promise<ChargeSheetDetail | undefined> {
    return await db.query.chargeSheets.findFirst({
      where: eq(chargeSheets.id, id),
      with: {
        customer: true,
        items: true,
      },
    });
  }

  async createChargeSheet(chargeSheetData: CreateChargeSheetRequest): Promise<ChargeSheetDetail> {
    const { items, ...chargeSheetFields } = chargeSheetData;
    
    return await db.transaction(async (tx) => {
      const [newChargeSheet] = await tx.insert(chargeSheets).values(chargeSheetFields).returning();
      
      if (items && items.length > 0) {
        await tx.insert(chargeSheetItems).values(
          items.map(item => ({ ...item, chargeSheetId: newChargeSheet.id }))
        );
      }

      const created = await tx.query.chargeSheets.findFirst({
        where: eq(chargeSheets.id, newChargeSheet.id),
        with: {
          customer: true,
          items: true,
        },
      });

      if (!created) throw new Error("Failed to create charge sheet");
      return created;
    });
  }

  async updateChargeSheetStatus(id: number, status: string): Promise<ChargeSheet> {
    const [updated] = await db.update(chargeSheets).set({ status }).where(eq(chargeSheets.id, id)).returning();
    return updated;
  }

  // Settings
  async getSettings(): Promise<Settings> {
    const [setting] = await db.select().from(settings).limit(1);
    if (!setting) {
      const [newSetting] = await db.insert(settings).values({}).returning();
      return newSetting;
    }
    return setting;
  }

  async updateSettings(newSettings: InsertSettings): Promise<Settings> {
    const existing = await this.getSettings();
    const [updated] = await db.update(settings)
      .set(newSettings)
      .where(eq(settings.id, existing.id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
