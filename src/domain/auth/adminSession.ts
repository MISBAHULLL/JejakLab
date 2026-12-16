export const ADMIN_SESSION_COOKIE = "jejaklab_admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 jam

export interface AdminSessionPayload {
  readonly email: string;
  readonly iat: number;
  readonly exp: number;
}

export interface AdminAuthConfig {
  readonly email: string;
  readonly password: string;
  readonly secret: string;
  readonly isConfigured: boolean;
}

const DEV_FALLBACK_EMAIL = "admin@jejaklab.dev";
const DEV_FALLBACK_PASSWORD = "jejaklab-admin";
const DEV_FALLBACK_SECRET = "jejaklab-local-dev-only-secret-change-in-prod";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/**
 * Mengambil konfigurasi credential & secret dari environment variable.
 * - Di development lokal: menyediakan fallback agar langsung bisa diuji tanpa crash.
 * - Di production: fail-closed jika env secret/password belum diset.
 */
export function getAdminAuthConfig(
  env: Record<string, string | undefined> = process.env
): AdminAuthConfig {
  const isProd = env.NODE_ENV === "production";
  const email = env.ADMIN_EMAIL?.trim() || (isProd ? "" : DEV_FALLBACK_EMAIL);
  const password = env.ADMIN_PASSWORD || (isProd ? "" : DEV_FALLBACK_PASSWORD);
  const secret =
    env.ADMIN_SESSION_SECRET || (isProd ? "" : DEV_FALLBACK_SECRET);

  const isConfigured =
    email.length > 0 && password.length > 0 && secret.length >= 16;

  return { email, password, secret, isConfigured };
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(input.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Perbandingan byte berwaktu konstan (mencegah timing side-channel attack).
 */
function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

async function computeSignature(
  encodedPayload: string,
  secret: string
): Promise<Uint8Array> {
  const key = await importHmacKey(secret);
  const rawSig = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(encodedPayload)
  );
  return new Uint8Array(rawSig);
}

/**
 * Memverifikasi kecocokan email & password admin secara constant-time.
 */
export function verifyAdminCredentials(
  inputEmail: string,
  inputPassword: string,
  config: AdminAuthConfig = getAdminAuthConfig()
): boolean {
  if (!config.isConfigured) {
    return false;
  }

  const emailMatch = timingSafeEqualBytes(
    encoder.encode(inputEmail.trim().toLowerCase()),
    encoder.encode(config.email.trim().toLowerCase())
  );
  const passwordMatch = timingSafeEqualBytes(
    encoder.encode(inputPassword),
    encoder.encode(config.password)
  );

  return emailMatch && passwordMatch;
}

/**
 * Membuat session token bertanda tangan HMAC-SHA256: `<base64url(payload)>.<base64url(sig)>`
 */
export async function createAdminSessionToken(
  email: string,
  options?: {
    readonly secret?: string;
    readonly nowSeconds?: number;
    readonly ttlSeconds?: number;
  }
): Promise<string> {
  const secret = options?.secret ?? getAdminAuthConfig().secret;
  if (secret.length < 16) {
    throw new Error("ADMIN_SESSION_SECRET must be at least 16 characters.");
  }

  const iat = options?.nowSeconds ?? Math.floor(Date.now() / 1000);
  const exp = iat + (options?.ttlSeconds ?? ADMIN_SESSION_MAX_AGE_SECONDS);
  const payload: AdminSessionPayload = {
    email: email.trim().toLowerCase(),
    iat,
    exp,
  };

  const encodedPayload = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await computeSignature(encodedPayload, secret);

  return `${encodedPayload}.${toBase64Url(signature)}`;
}

/**
 * Memverifikasi keaslian tanda tangan HMAC-SHA256 & masa berlaku session token.
 * Mengembalikan payload jika valid, atau null jika palsu / rusak / kadaluwarsa.
 */
export async function verifyAdminSessionToken(
  token: string | undefined | null,
  options?: { readonly secret?: string; readonly nowSeconds?: number }
): Promise<AdminSessionPayload | null> {
  if (!token) {
    return null;
  }

  const secret = options?.secret ?? getAdminAuthConfig().secret;
  if (secret.length < 16) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, encodedSig] = parts;
  const providedSig = fromBase64Url(encodedSig);
  const payloadBytes = fromBase64Url(encodedPayload);
  if (!providedSig || !payloadBytes) {
    return null;
  }

  const expectedSig = await computeSignature(encodedPayload, secret);
  if (!timingSafeEqualBytes(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(decoder.decode(payloadBytes));
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }

    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.email !== "string" ||
      typeof candidate.iat !== "number" ||
      typeof candidate.exp !== "number"
    ) {
      return null;
    }

    const now = options?.nowSeconds ?? Math.floor(Date.now() / 1000);
    if (candidate.exp <= now) {
      return null;
    }

    return {
      email: candidate.email,
      iat: candidate.iat,
      exp: candidate.exp,
    };
  } catch {
    return null;
  }
}
