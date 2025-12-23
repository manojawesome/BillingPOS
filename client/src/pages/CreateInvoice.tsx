import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCustomers } from "@/hooks/use-customers";
import { useProducts } from "@/hooks/use-products";
import { useCreateInvoice } from "@/hooks/use-invoices";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Plus, Trash2, Save, ArrowLeft } from "lucide-react";
import { useState, useEffect } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { createInvoiceWithItemsSchema } from "@shared/schema";

// Helper for schema validation since date comes as string from form but needs to be Date for schema
const formSchema = createInvoiceWithItemsSchema.extend({
  date: z.string(),
  dueDate: z.string(),
});

type FormData = z.infer<typeof formSchema>;

export default function CreateInvoice() {
  const { data: customers } = useCustomers();
  const { data: products } = useProducts();
  const createInvoice = useCreateInvoice();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { control, register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      invoiceNumber: `INV-${Math.floor(Math.random() * 10000)}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      status: "draft",
      notes: "Thank you for your business.",
      items: [{ description: "", quantity: 1, unitPrice: "0", amount: "0" }],
      subtotal: "0",
      taxTotal: "0",
      total: "0"
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items"
  });

  const items = watch("items");

  // Calculate totals whenever items change
  useEffect(() => {
    const subtotal = items.reduce((acc, item) => acc + (parseFloat(item.amount) || 0), 0);
    const taxRate = 0.1; // 10% tax for example
    const taxTotal = subtotal * taxRate;
    const total = subtotal + taxTotal;

    setValue("subtotal", subtotal.toFixed(2));
    setValue("taxTotal", taxTotal.toFixed(2));
    setValue("total", total.toFixed(2));
  }, [items, setValue]);

  const handleProductSelect = (index: number, productId: string) => {
    const product = products?.find((p: any) => p.id.toString() === productId);
    if (product) {
      setValue(`items.${index}.productId`, product.id);
      setValue(`items.${index}.description`, product.name);
      setValue(`items.${index}.unitPrice`, product.price);
      
      const qty = items[index].quantity || 1;
      const amount = (parseFloat(product.price) * qty).toFixed(2);
      setValue(`items.${index}.amount`, amount);
    }
  };

  const handleQuantityChange = (index: number, qty: number) => {
    setValue(`items.${index}.quantity`, qty);
    const price = parseFloat(items[index].unitPrice) || 0;
    setValue(`items.${index}.amount`, (price * qty).toFixed(2));
  };

  const onSubmit = (data: FormData) => {
    createInvoice.mutate({
      ...data,
      customerId: parseInt(data.customerId as unknown as string),
      date: new Date(data.date),
      dueDate: new Date(data.dueDate),
    }, {
      onSuccess: () => {
        toast({ title: "Success", description: "Invoice created successfully" });
        setLocation("/invoices");
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => setLocation("/invoices")} type="button">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
            <h1 className="text-3xl font-display font-bold">New Invoice</h1>
          </div>
          <Button type="submit" disabled={createInvoice.isPending} className="gap-2 shadow-lg shadow-primary/25">
            <Save className="h-4 w-4" />
            {createInvoice.isPending ? "Saving..." : "Save Invoice"}
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border shadow-sm">
            <CardContent className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Customer</label>
                <Controller
                  control={control}
                  name="customerId"
                  render={({ field }) => (
                    <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value?.toString()}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers?.map((c: any) => (
                          <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.customerId && <p className="text-sm text-destructive">Customer is required</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Invoice Number</label>
                <Input {...register("invoiceNumber")} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Invoice Date</label>
                  <Input type="date" {...register("date")} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Due Date</label>
                  <Input type="date" {...register("dueDate")} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="sent">Sent</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-border shadow-sm overflow-hidden">
          <div className="p-0">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[300px]">Item</TableHead>
                  <TableHead className="w-[100px] text-right">Qty</TableHead>
                  <TableHead className="w-[150px] text-right">Price</TableHead>
                  <TableHead className="w-[150px] text-right">Total</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fields.map((field, index) => (
                  <TableRow key={field.id}>
                    <TableCell>
                      <div className="space-y-2">
                        <Select onValueChange={(val) => handleProductSelect(index, val)}>
                          <SelectTrigger className="h-8 text-xs border-dashed">
                            <SelectValue placeholder="Select Product (Optional)" />
                          </SelectTrigger>
                          <SelectContent>
                            {products?.map((p: any) => (
                              <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input 
                          {...register(`items.${index}.description`)} 
                          placeholder="Description" 
                          className="h-9"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        {...register(`items.${index}.quantity`, { valueAsNumber: true })} 
                        onChange={(e) => handleQuantityChange(index, parseInt(e.target.value))}
                        className="text-right h-9"
                      />
                    </TableCell>
                    <TableCell>
                      <Input 
                        {...register(`items.${index}.unitPrice`)} 
                        className="text-right h-9"
                        readOnly
                      />
                    </TableCell>
                    <TableCell>
                      <Input 
                        {...register(`items.${index}.amount`)} 
                        className="text-right h-9 bg-muted/30"
                        readOnly
                      />
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => remove(index)} className="h-8 w-8 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="p-4 border-t border-border bg-muted/20">
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                onClick={() => append({ description: "", quantity: 1, unitPrice: "0", amount: "0" })}
                className="gap-2"
              >
                <Plus className="h-3 w-3" /> Add Line Item
              </Button>
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <div className="w-80 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">${watch("subtotal")}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax (10%)</span>
              <span className="font-medium">${watch("taxTotal")}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-3">
              <span className="font-bold text-lg">Total</span>
              <span className="font-bold text-lg text-primary">${watch("total")}</span>
            </div>
          </div>
        </div>
      </form>
    </Layout>
  );
}
