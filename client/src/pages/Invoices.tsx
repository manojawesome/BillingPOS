import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useInvoices, useUpdateInvoiceStatus } from "@/hooks/use-invoices";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Search, MoreHorizontal, FileText, CheckCircle, Send, XCircle } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useState } from "react";

export default function Invoices() {
  const { data: invoices, isLoading } = useInvoices();
  const updateStatus = useUpdateInvoiceStatus();
  const [search, setSearch] = useState("");

  const filteredInvoices = invoices?.filter((invoice: any) => 
    invoice.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    invoice.customer?.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleStatusUpdate = (id: number, status: string) => {
    updateStatus.mutate({ id, status });
  };

  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Invoices</h1>
            <p className="text-muted-foreground mt-1">Manage and track your invoices.</p>
          </div>
          <Link href="/invoices/new">
            <Button className="gap-2 shadow-lg shadow-primary/25">
              <Plus className="h-4 w-4" /> New Invoice
            </Button>
          </Link>
        </div>

        <div className="bg-card rounded-xl border border-border shadow-sm">
          <div className="p-4 border-b border-border flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search invoices..." 
                className="pl-9 bg-muted/30 border-transparent focus:bg-background focus:border-primary transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[120px]">Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-center w-[100px]">Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Loading invoices...
                  </TableCell>
                </TableRow>
              ) : filteredInvoices?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No invoices found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredInvoices?.map((invoice: any) => (
                  <TableRow key={invoice.id} className="group cursor-pointer hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium font-mono text-xs">{invoice.invoiceNumber}</TableCell>
                    <TableCell className="font-medium">{invoice.customer?.name}</TableCell>
                    <TableCell className="text-muted-foreground">{format(new Date(invoice.date), 'MMM dd, yyyy')}</TableCell>
                    <TableCell className="text-muted-foreground">{format(new Date(invoice.dueDate), 'MMM dd, yyyy')}</TableCell>
                    <TableCell className="text-right font-bold text-foreground">${parseFloat(invoice.total).toFixed(2)}</TableCell>
                    <TableCell className="text-center">
                      <StatusBadge status={invoice.status} />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleStatusUpdate(invoice.id, 'sent')}>
                            <Send className="mr-2 h-4 w-4" /> Mark as Sent
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleStatusUpdate(invoice.id, 'paid')}>
                            <CheckCircle className="mr-2 h-4 w-4" /> Mark as Paid
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleStatusUpdate(invoice.id, 'void')} className="text-destructive focus:text-destructive">
                            <XCircle className="mr-2 h-4 w-4" /> Mark as Void
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}
