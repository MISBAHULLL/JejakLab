import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import {
  listAllProductsAdmin,
  listRecentOrdersAdmin,
} from "@/db/repositories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Studio — JejakLab",
  description: "Manage JejakLab footwear catalog and customer orders.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const [products, orders] = await Promise.all([
    listAllProductsAdmin(),
    listRecentOrdersAdmin(),
  ]);

  return (
    <AdminDashboardClient initialProducts={products} initialOrders={orders} />
  );
}
