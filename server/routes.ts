import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // --- Customers ---
  app.get(api.customers.list.path, async (req, res) => {
    const customers = await storage.getCustomers();
    res.json(customers);
  });

  app.get(api.customers.get.path, async (req, res) => {
    const customer = await storage.getCustomer(Number(req.params.id));
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  });

  app.post(api.customers.create.path, async (req, res) => {
    try {
      const input = api.customers.create.input.parse(req.body);
      const customer = await storage.createCustomer(input);
      res.status(201).json(customer);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.put(api.customers.update.path, async (req, res) => {
    try {
      const input = api.customers.update.input.parse(req.body);
      const customer = await storage.updateCustomer(Number(req.params.id), input);
      if (!customer) return res.status(404).json({ message: "Customer not found" });
      res.json(customer);
    } catch (err) {
       if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // --- Products ---
  app.get(api.products.list.path, async (req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.get(api.products.get.path, async (req, res) => {
    const product = await storage.getProduct(Number(req.params.id));
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  });

  app.post(api.products.create.path, async (req, res) => {
    try {
      const input = api.products.create.input.parse(req.body);
      const product = await storage.createProduct(input);
      res.status(201).json(product);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.put(api.products.update.path, async (req, res) => {
    try {
      const input = api.products.update.input.parse(req.body);
      const product = await storage.updateProduct(Number(req.params.id), input);
      if (!product) return res.status(404).json({ message: "Product not found" });
      res.json(product);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // --- Invoices ---
  app.get(api.invoices.list.path, async (req, res) => {
    const invoices = await storage.getInvoices();
    res.json(invoices);
  });

  app.get(api.invoices.get.path, async (req, res) => {
    const invoice = await storage.getInvoice(Number(req.params.id));
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  });

  app.post(api.invoices.create.path, async (req, res) => {
    try {
      const input = api.invoices.create.input.parse(req.body);
      const invoice = await storage.createInvoice(input);
      res.status(201).json(invoice);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.invoices.updateStatus.path, async (req, res) => {
    try {
      const input = api.invoices.updateStatus.input.parse(req.body);
      const invoice = await storage.updateInvoiceStatus(Number(req.params.id), input.status);
      if (!invoice) return res.status(404).json({ message: "Invoice not found" });
      res.json(invoice);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // --- Charge Sheets ---
  app.get(api.chargeSheets.list.path, async (req, res) => {
    const sheets = await storage.getChargeSheets();
    res.json(sheets);
  });

  app.get(api.chargeSheets.get.path, async (req, res) => {
    const sheet = await storage.getChargeSheet(Number(req.params.id));
    if (!sheet) return res.status(404).json({ message: "Charge sheet not found" });
    res.json(sheet);
  });

  app.post(api.chargeSheets.create.path, async (req, res) => {
    try {
      const input = api.chargeSheets.create.input.parse(req.body);
      const sheet = await storage.createChargeSheet(input);
      res.status(201).json(sheet);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.chargeSheets.updateStatus.path, async (req, res) => {
    try {
      const input = api.chargeSheets.updateStatus.input.parse(req.body);
      const sheet = await storage.updateChargeSheetStatus(Number(req.params.id), input.status);
      if (!sheet) return res.status(404).json({ message: "Charge sheet not found" });
      res.json(sheet);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // --- Settings ---
  app.get(api.settings.get.path, async (req, res) => {
    const settings = await storage.getSettings();
    res.json(settings);
  });

  app.post(api.settings.update.path, async (req, res) => {
    try {
      const input = api.settings.update.input.parse(req.body);
      const settings = await storage.updateSettings(input);
      res.json(settings);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // Seed data on startup
  seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existingProducts = await storage.getProducts();
  if (existingProducts.length === 0) {
    console.log("Seeding database...");
    
    // Create Customers
    const c1 = await storage.createCustomer({
      name: "Acme Corp",
      email: "billing@acme.com",
      phone: "555-0123",
      address: "123 Business Rd, Tech City",
      vatNumber: "US123456789"
    });
    
    const c2 = await storage.createCustomer({
      name: "Globex Inc",
      email: "contact@globex.com",
      phone: "555-9876",
      address: "42 Enterprise Blvd, Innovation Park",
      vatNumber: "EU987654321"
    });

    // Create Products
    const p1 = await storage.createProduct({
      name: "Web Development",
      description: "Full stack web development services (hourly)",
      price: "150.00",
      sku: "SVC-WEB-001"
    });

    const p2 = await storage.createProduct({
      name: "Hosting - Pro",
      description: "Monthly professional hosting plan",
      price: "29.99",
      sku: "SUB-HOST-PRO"
    });

    const p3 = await storage.createProduct({
      name: "Consultation",
      description: "Technical consultation session",
      price: "200.00",
      sku: "SVC-CONSULT"
    });

    // Create Invoices
    const inv1 = await storage.createInvoice({
      customerId: c1.id,
      invoiceNumber: "INV-2024-001",
      date: new Date(),
      dueDate: new Date(new Date().setDate(new Date().getDate() + 30)),
      status: "sent",
      subtotal: "450.00",
      taxTotal: "0.00",
      total: "450.00",
      notes: "Thanks for your business!",
      items: [
        {
          productId: p1.id,
          description: "Web Development - Initial Phase",
          quantity: 3,
          unitPrice: "150.00",
          amount: "450.00"
        }
      ]
    });

    // Create Charge Sheets
    await storage.createChargeSheet({
      customerId: c1.id,
      invoiceId: inv1.id,
      chargeSheetNumber: "CS-2024-001",
      date: new Date(),
      period: "January 2024",
      status: "submitted",
      description: "Monthly charges for web development services",
      items: [
        {
          date: new Date(),
          description: "Frontend Development - Dashboard UI",
          quantity: "8",
          unitPrice: "150.00",
          amount: "1200.00",
          category: "Development"
        },
        {
          date: new Date(),
          description: "Backend API Development",
          quantity: "10",
          unitPrice: "150.00",
          amount: "1500.00",
          category: "Development"
        },
        {
          date: new Date(),
          description: "Code Review & Testing",
          quantity: "5",
          unitPrice: "150.00",
          amount: "750.00",
          category: "QA"
        }
      ]
    });

    console.log("Database seeded successfully!");
  }
}
