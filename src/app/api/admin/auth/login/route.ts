import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createAdminSessionToken,
  getAdminAuthConfig,
  verifyAdminCredentials,
} from "@/domain/auth/adminSession";

/**
 * POST /api/admin/auth/login
 * Memverifikasi email & password admin, lalu menyetel HttpOnly signed session cookie.
 */
export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const body =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";

  const config = getAdminAuthConfig();
  if (!config.isConfigured) {
    return NextResponse.json(
      { error: "Admin authentication is not configured on this server." },
      { status: 503 }
    );
  }

  if (!verifyAdminCredentials(email, password, config)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const token = await createAdminSessionToken(config.email, {
    secret: config.secret,
  });

  const response = NextResponse.json(
    { authenticated: true, email: config.email },
    { status: 200 }
  );

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });

  return response;
}
