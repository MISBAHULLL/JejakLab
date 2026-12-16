import type { Metadata } from "next";
import { OrderTrackerClient } from "@/components/orders/OrderTrackerClient";
import { findOrderByCode } from "@/db/repositories";
import { normalizeOrderCode } from "@/domain/checkout/checkoutService";

export const metadata: Metadata = {
  title: "Track Order — JejakLab",
  description:
    "Track your JejakLab footwear order status and shipment details.",
  robots: {
    index: false,
    follow: false,
  },
};

interface OrdersPageProps {
  readonly searchParams: Promise<{ readonly code?: string | string[] }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const resolved = await searchParams;
  const rawCode = Array.isArray(resolved.code)
    ? resolved.code[0]
    : resolved.code;
  const initialCode = rawCode ? normalizeOrderCode(rawCode) : "";

  const initialOrder = initialCode
    ? ((await findOrderByCode(initialCode)) ?? null)
    : null;

  return (
    <OrderTrackerClient
      initialCode={initialCode}
      initialOrder={initialOrder}
      initialNotFound={Boolean(initialCode) && !initialOrder}
    />
  );
}
