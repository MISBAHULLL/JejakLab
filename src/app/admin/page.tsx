import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import {
  listAllProductsAdmin,
  listRecentOrdersAdmin,
  listReviews,
  listShorts,
} from "@/db/repositories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Studio — JejakLab",
  description:
    "Full CMS studio for JejakLab products, multi-angle media, shorts, reviews, and orders.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const [products, shorts, reviews, orders] = await Promise.all([
    listAllProductsAdmin(),
    listShorts(),
    listReviews(),
    listRecentOrdersAdmin(),
  ]);

  return (
    <AdminDashboardClient
      initialProducts={products}
      initialShorts={shorts}
      initialReviews={reviews}
      initialOrders={orders}
    />
  );
}
