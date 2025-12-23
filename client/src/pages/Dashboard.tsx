import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useInvoices } from "@/hooks/use-invoices";
import { useCustomers } from "@/hooks/use-customers";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2, Plus, ArrowUpRight, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { StatusBadge } from "@/components/StatusBadge";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: invoices, isLoading: isLoadingInvoices } = useInvoices();
  const { data: customers, isLoading: isLoadingCustomers } = useCustomers();

  const totalRevenue = invoices
    ?.filter((i: any) => i.status === "paid")
    .reduce((acc: number, curr: any) => acc + parseFloat(curr.total), 0) || 0;

  const outstanding = invoices
    ?.filter((i: any) => i.status === "sent" || i.status === "overdue")
    .reduce((acc: number, curr: any) => acc + parseFloat(curr.total), 0) || 0;

  const chartData = [
    { name: "Mon", total: 400 },
    { name: "Tue", total: 300 },
    { name: "Wed", total: 550 },
    { name: "Thu", total: 450 },
    { name: "Fri", total: 600 },
    { name: "Sat", total: 200 },
    { name: "Sun", total: 100 },
  ];

  if (isLoadingInvoices || isLoadingCustomers) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Overview of your business performance.</p>
          </div>
          <Link href="/invoices/new">
            <Button className="gap-2 shadow-lg shadow-primary/25">
              <Plus className="h-4 w-4" /> Create Invoice
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
              <ArrowUpRight className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">${totalRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">+20.1% from last month</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Outstanding</CardTitle>
              <div className="h-4 w-4 rounded-full bg-amber-500/20" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">${outstanding.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">{invoices?.filter((i: any) => i.status === "overdue").length || 0} invoices overdue</p>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Customers</CardTitle>
              <UsersIcon className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{customers?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">Active clients</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4 shadow-sm">
            <CardHeader>
              <CardTitle>Revenue Overview</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis 
                      dataKey="name" 
                      stroke="#888888" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <YAxis 
                      stroke="#888888" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      tickFormatter={(value) => `$${value}`} 
                    />
                    <Tooltip 
                      cursor={{fill: 'transparent'}}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar 
                      dataKey="total" 
                      fill="hsl(var(--primary))" 
                      radius={[4, 4, 0, 0]} 
                      maxBarSize={50}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <Card className="col-span-3 shadow-sm flex flex-col">
            <CardHeader>
              <CardTitle>Recent Invoices</CardTitle>
            </CardHeader>
            <CardContent className="flex-1">
              <div className="space-y-4">
                {invoices?.slice(0, 5).map((invoice: any) => (
                  <div key={invoice.id} className="flex items-center justify-between border-b border-border/40 pb-4 last:border-0 last:pb-0">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{invoice.customer?.name}</p>
                      <p className="text-xs text-muted-foreground">{invoice.invoiceNumber}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-bold">${parseFloat(invoice.total).toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">{format(new Date(invoice.date), 'MMM dd')}</p>
                      </div>
                      <StatusBadge status={invoice.status} />
                    </div>
                  </div>
                ))}
                {(!invoices || invoices.length === 0) && (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-8">
                    <p>No invoices yet.</p>
                  </div>
                )}
              </div>
            </CardContent>
            <div className="p-4 border-t border-border mt-auto">
              <Link href="/invoices" className="flex items-center justify-center text-sm font-medium text-primary hover:underline">
                View all invoices <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

function UsersIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
