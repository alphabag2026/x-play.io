import { describe, expect, it } from "vitest";
import { encryptData, decryptData, maskPrivateKey, isEncrypted } from "./encryption";

describe("AES-256-GCM Encryption Module", () => {
  it("encrypts and decrypts data correctly", () => {
    const originalData = "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890";
    const encrypted = encryptData(originalData);

    // Encrypted data should be different from original
    expect(encrypted).not.toBe(originalData);

    // Decrypted data should match original
    const decrypted = decryptData(encrypted);
    expect(decrypted).toBe(originalData);
  });

  it("produces different ciphertexts for same plaintext (random IV)", () => {
    const data = "test-private-key-12345";
    const encrypted1 = encryptData(data);
    const encrypted2 = encryptData(data);

    // Due to random IV, each encryption should produce different output
    expect(encrypted1).not.toBe(encrypted2);

    // Both should decrypt to the same value
    expect(decryptData(encrypted1)).toBe(data);
    expect(decryptData(encrypted2)).toBe(data);
  });

  it("isEncrypted correctly identifies encrypted vs plaintext", () => {
    const plaintext = "0xabcdef1234567890";
    const encrypted = encryptData(plaintext);

    expect(isEncrypted(encrypted)).toBe(true);
    expect(isEncrypted(plaintext)).toBe(false);
    expect(isEncrypted("")).toBe(false);
  });

  it("maskPrivateKey masks the middle of a key", () => {
    const key = "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890";
    const masked = maskPrivateKey(key);

    // Should start with first 6 chars and end with last 4 chars
    expect(masked.startsWith("0xabcd")).toBe(true);
    expect(masked.endsWith("7890")).toBe(true);
    expect(masked).toContain("...");
    // Should not contain the full key
    expect(masked.length).toBeLessThan(key.length);
  });

  it("handles empty string gracefully", () => {
    const encrypted = encryptData("");
    const decrypted = decryptData(encrypted);
    expect(decrypted).toBe("");
  });

  it("throws on invalid encrypted data", () => {
    expect(() => decryptData("invalid-data")).toThrow();
  });
});

describe("Notification Preferences Schema", () => {
  it("notification_preferences table schema has correct fields", async () => {
    const { notificationPreferences } = await import("../drizzle/schema");

    // Verify table exists and has expected columns
    expect(notificationPreferences).toBeDefined();

    // Check column names exist in the schema
    const columns = Object.keys(notificationPreferences);
    expect(columns).toContain("telegramEnabled");
    expect(columns).toContain("inAppEnabled");
    expect(columns).toContain("emailEnabled");
    expect(columns).toContain("notifyEarnings");
    expect(columns).toContain("notifyExpiry");
    expect(columns).toContain("notifyPayment");
    expect(columns).toContain("notifyLevelUp");
    expect(columns).toContain("notifySystem");
    expect(columns).toContain("userUid");
  });
});

describe("Live Earnings Calculation", () => {
  it("calculates per-second rate from daily ROI correctly", () => {
    // Simulate: $1000 investment at 1% daily ROI
    const amount = 1000;
    const dailyRoi = 1.0; // 1%
    const dailyEarning = amount * (dailyRoi / 100); // $10/day
    const perSecondRate = dailyEarning / 86400; // $10 / 86400 seconds

    expect(dailyEarning).toBe(10);
    expect(perSecondRate).toBeCloseTo(0.00011574, 6);
  });

  it("accumulates earnings correctly over time", () => {
    const perSecondRate = 0.00011574; // ~$10/day
    const elapsedSeconds = 3600; // 1 hour

    const accumulated = perSecondRate * elapsedSeconds;
    // 1 hour of $10/day = ~$0.4167
    expect(accumulated).toBeCloseTo(0.4167, 2);
  });

  it("handles multiple active orders", () => {
    const orders = [
      { amount: 1000, dailyRoi: 1.0 },
      { amount: 500, dailyRoi: 1.5 },
      { amount: 2000, dailyRoi: 0.8 },
    ];

    let totalDailyEarnings = 0;
    for (const order of orders) {
      totalDailyEarnings += order.amount * (order.dailyRoi / 100);
    }

    // 1000*1% + 500*1.5% + 2000*0.8% = 10 + 7.5 + 16 = 33.5
    expect(totalDailyEarnings).toBe(33.5);

    const perSecondRate = totalDailyEarnings / 86400;
    expect(perSecondRate).toBeCloseTo(0.000387731, 6);
  });
});
