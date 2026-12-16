import { describe, expect, it } from "vitest";
import {
  createAdminSessionToken,
  getAdminAuthConfig,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from "../src/domain/auth/adminSession";

const TEST_SECRET = "super-secret-signing-key-for-vitest-32chars";

describe("getAdminAuthConfig & verifyAdminCredentials", () => {
  it("fails closed in production when secrets are not provided", () => {
    const prodConfig = getAdminAuthConfig({ NODE_ENV: "production" });
    expect(prodConfig.isConfigured).toBe(false);
    expect(
      verifyAdminCredentials("admin@jejaklab.dev", "jejaklab-admin", prodConfig)
    ).toBe(false);
  });

  it("verifies matching credentials case-insensitively on email and strictly on password", () => {
    const config = getAdminAuthConfig({
      NODE_ENV: "production",
      ADMIN_EMAIL: "owner@jejaklab.com",
      ADMIN_PASSWORD: "MyStrongPassword!2026",
      ADMIN_SESSION_SECRET: TEST_SECRET,
    });

    expect(config.isConfigured).toBe(true);
    expect(
      verifyAdminCredentials(
        "  OWNER@jejaklab.com ",
        "MyStrongPassword!2026",
        config
      )
    ).toBe(true);
    expect(
      verifyAdminCredentials("owner@jejaklab.com", "wrong-password", config)
    ).toBe(false);
  });
});

describe("createAdminSessionToken & verifyAdminSessionToken", () => {
  it("signs and verifies a valid HMAC-SHA256 session token", async () => {
    const token = await createAdminSessionToken("Admin@JejakLab.dev", {
      secret: TEST_SECRET,
      nowSeconds: 1000,
      ttlSeconds: 3600,
    });

    const verified = await verifyAdminSessionToken(token, {
      secret: TEST_SECRET,
      nowSeconds: 2000,
    });

    expect(verified).toEqual({
      email: "admin@jejaklab.dev",
      iat: 1000,
      exp: 4600,
    });
  });

  it("rejects tampered payloads, wrong secrets, and expired tokens", async () => {
    const token = await createAdminSessionToken("admin@jejaklab.dev", {
      secret: TEST_SECRET,
      nowSeconds: 1000,
      ttlSeconds: 60,
    });

    // 1. Expired token
    expect(
      await verifyAdminSessionToken(token, {
        secret: TEST_SECRET,
        nowSeconds: 1061,
      })
    ).toBeNull();

    // 2. Wrong signing secret
    expect(
      await verifyAdminSessionToken(token, {
        secret: "another-completely-different-secret-key",
        nowSeconds: 1010,
      })
    ).toBeNull();

    // 3. Tampered payload (attacker tries modifying email/exp without secret)
    const [, sig] = token.split(".");
    const forgedPayload = btoa(
      JSON.stringify({ email: "hacker@evil.com", iat: 1000, exp: 9999999 })
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    expect(
      await verifyAdminSessionToken(`${forgedPayload}.${sig}`, {
        secret: TEST_SECRET,
        nowSeconds: 1010,
      })
    ).toBeNull();
  });
});
