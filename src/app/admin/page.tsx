import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import {
  listAllProductsAdmin,
  listRecentOrdersAdmin,
  listReviews,
  listShorts,
} from "@/db/repositories";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "@/domain/auth/adminSession";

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
  // Layer 2 (Defense in Depth): verifikasi sesi langsung di Server Component sebelum query DB
  const cookieStore = await cookies();
  const session = await verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value
  );

  if (!session) {
    redirect("/admin/login");
  }

  const [products, shorts, reviews, orders] = await Promise.all([
    listAllProductsAdmin(),
    listShorts(),
    listReviews(),
    listRecentOrdersAdmin(),
  ]);

  return (
    <AdminDashboardClient
      adminEmail={session.email}
      initialProducts={products}
      initialShorts={shorts}
      initialReviews={reviews}
      initialOrders={orders}
    />
  );
}
