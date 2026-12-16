import type { Metadata } from "next";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const metadata: Metadata = {
  title: "Admin Sign In — JejakLab",
  robots: {
    index: false,
    follow: false,
  },
};

interface AdminLoginPageProps {
  readonly searchParams: Promise<{ readonly next?: string | string[] }>;
}

function resolveSafeNextPath(raw: string | string[] | undefined): string {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  // Tolak Open Redirect (misal https://evil.com atau //evil.com)
  if (candidate && candidate.startsWith("/") && !candidate.startsWith("//")) {
    return candidate;
  }
  return "/admin";
}

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const resolved = await searchParams;
  const safeNext = resolveSafeNextPath(resolved.next);

  return (
    <AdminLoginClient
      nextPath={safeNext}
      isDevelopment={process.env.NODE_ENV !== "production"}
    />
  );
}
