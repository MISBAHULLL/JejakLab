import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE } from "@/domain/auth/adminSession";

/**
 * POST /api/admin/auth/logout
 * Menghapus cookie sesi admin dari browser.
 */
export async function POST() {
  const response = NextResponse.json({ authenticated: false }, { status: 200 });

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
