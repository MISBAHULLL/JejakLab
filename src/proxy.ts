import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "@/domain/auth/adminSession";

/**
 * Next.js 16 Proxy (pengganti middleware.ts):
 * Layer 1 proteksi seluruh rute /admin dan /api/admin/* sebelum dirender.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Izinkan endpoint login & logout diakses tanpa sesi
  if (pathname.startsWith("/api/admin/auth/")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const session = await verifyAdminSessionToken(token);

  // Jika membuka /admin/login saat sudah login, langsung arahkan ke /admin
  if (pathname === "/admin/login") {
    if (session) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.next();
  }

  // Tolak seluruh API Admin tanpa sesi valid dengan HTTP 401
  if (pathname.startsWith("/api/admin/")) {
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized. Admin sign-in required." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // Arahkan halaman /admin tanpa sesi valid ke /admin/login
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!session) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
