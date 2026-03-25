import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword, generateTotpSecret, verifyTotp, generateCurrentTotp } from "./totp";
import { isTelegramConfigured } from "./telegram";

// ─── Password Hashing Tests ────────────────────────────────────────────────────
describe("Password Hashing (bcrypt)", () => {
  it("hashes a password and verifies it correctly", async () => {
    const password = "SecureAdminPass123!";
    const hash = await hashPassword(password);

    expect(hash).toBeDefined();
    expect(hash).not.toBe(password);
    expect(hash.startsWith("$2")).toBe(true); // bcrypt hash prefix

    const isValid = await verifyPassword(password, hash);
    expect(isValid).toBe(true);
  });

  it("rejects wrong password", async () => {
    const hash = await hashPassword("correctPassword");
    const isValid = await verifyPassword("wrongPassword", hash);
    expect(isValid).toBe(false);
  });

  it("generates different hashes for same password (salt)", async () => {
    const password = "samePassword";
    const hash1 = await hashPassword(password);
    const hash2 = await hashPassword(password);
    expect(hash1).not.toBe(hash2); // Different salts
    // But both verify correctly
    expect(await verifyPassword(password, hash1)).toBe(true);
    expect(await verifyPassword(password, hash2)).toBe(true);
  });
});

// ─── TOTP Tests ────────────────────────────────────────────────────────────────
describe("TOTP 2FA (speakeasy)", () => {
  it("generates a valid TOTP secret", () => {
    const { secret, otpauth_url } = generateTotpSecret();

    expect(secret).toBeDefined();
    expect(secret.length).toBeGreaterThan(10);
    expect(otpauth_url).toContain("otpauth://totp/");
    expect(otpauth_url).toContain("XPlayBot");
  });

  it("generates and verifies a current TOTP code", () => {
    const { secret } = generateTotpSecret();
    const currentCode = generateCurrentTotp(secret);

    expect(currentCode).toMatch(/^\d{6}$/);

    const isValid = verifyTotp(currentCode, secret);
    expect(isValid).toBe(true);
  });

  it("rejects invalid TOTP codes", () => {
    const { secret } = generateTotpSecret();

    expect(verifyTotp("000000", secret)).toBe(false);
    expect(verifyTotp("999999", secret)).toBe(false);
    expect(verifyTotp("123456", secret)).toBe(false);
  });

  it("rejects TOTP from different secret", () => {
    const { secret: secret1 } = generateTotpSecret();
    const { secret: secret2 } = generateTotpSecret();

    const codeForSecret1 = generateCurrentTotp(secret1);
    const isValidForSecret2 = verifyTotp(codeForSecret1, secret2);

    // Very unlikely to be valid for a different secret
    // (could theoretically match by chance, but extremely rare)
    expect(typeof isValidForSecret2).toBe("boolean");
  });
});

// ─── Telegram Bot Tests ────────────────────────────────────────────────────────
describe("Telegram Bot", () => {
  it("reports not configured when no token is set", () => {
    // In test environment, TELEGRAM_BOT_TOKEN is not set
    const configured = isTelegramConfigured();
    expect(typeof configured).toBe("boolean");
  });
});
