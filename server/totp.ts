import speakeasy from "speakeasy";
import QRCode from "qrcode";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const TOTP_ISSUER = "XPlayBot";
const BCRYPT_ROUNDS = 12;

// ─── Password Hashing ──────────────────────────────────────────────────────────
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ─── TOTP Generation ───────────────────────────────────────────────────────────
export function generateTotpSecret(): { secret: string; otpauth_url: string } {
  const secret = speakeasy.generateSecret({
    name: TOTP_ISSUER,
    length: 32,
  });
  return {
    secret: secret.base32,
    otpauth_url: secret.otpauth_url || "",
  };
}

export async function generateQRCode(otpauth_url: string): Promise<string> {
  return QRCode.toDataURL(otpauth_url);
}

// ─── TOTP Verification ─────────────────────────────────────────────────────────
export function verifyTotp(token: string, secret: string): boolean {
  return speakeasy.totp.verify({
    secret,
    encoding: "base32",
    token,
    window: 1, // Allow 30s clock drift
  });
}

// ─── Generate current TOTP (for testing/setup) ────────────────────────────────
export function generateCurrentTotp(secret: string): string {
  return speakeasy.totp({
    secret,
    encoding: "base32",
  });
}

// ─── Backup Codes ─────────────────────────────────────────────────────────────

export function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    // Generate 8-character hex codes (e.g., "a3f7b2c1")
    codes.push(crypto.randomBytes(4).toString("hex"));
  }
  return codes;
}

export function verifyBackupCode(code: string, storedCodes: string[]): { valid: boolean; remainingCodes: string[] } {
  const normalizedCode = code.trim().toLowerCase();
  const index = storedCodes.findIndex(c => c === normalizedCode);
  if (index === -1) {
    return { valid: false, remainingCodes: storedCodes };
  }
  // Remove used code
  const remainingCodes = [...storedCodes];
  remainingCodes.splice(index, 1);
  return { valid: true, remainingCodes };
}
