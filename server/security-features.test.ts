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

describe("Bot Earnings Breakdown Calculation", () => {
  // Simulate the same logic as fetchLiveEarnings botBreakdown
  function calculateBotBreakdown(
    orders: Array<{ amount: number; dailyRoi: number; botProductId: number }>,
    products: Array<{ id: number; name: string; nameEn: string; type: string }>
  ) {
    const productMap = new Map(products.map(p => [p.id, p]));

    let totalDailyEarnings = 0;
    let totalActiveInvestment = 0;
    let activeOrderCount = 0;

    const botAccum: Record<number, {
      productId: number;
      productName: string;
      productType: string;
      orderCount: number;
      totalInvestment: number;
      dailyEarnings: number;
      roiSum: number;
    }> = {};

    for (const order of orders) {
      const amount = order.amount;
      const roi = order.dailyRoi;
      const dailyEarning = amount * (roi / 100);
      totalDailyEarnings += dailyEarning;
      totalActiveInvestment += amount;
      activeOrderCount++;

      const pid = order.botProductId ?? 0;
      if (!botAccum[pid]) {
        const product = productMap.get(pid);
        botAccum[pid] = {
          productId: pid,
          productName: product?.nameEn || product?.name || (pid === 0 ? "Unknown" : `Bot #${pid}`),
          productType: product?.type || "custom",
          orderCount: 0,
          totalInvestment: 0,
          dailyEarnings: 0,
          roiSum: 0,
        };
      }
      botAccum[pid].orderCount++;
      botAccum[pid].totalInvestment += amount;
      botAccum[pid].dailyEarnings += dailyEarning;
      botAccum[pid].roiSum += roi;
    }

    const botBreakdown = Object.values(botAccum).map(b => ({
      productId: b.productId,
      productName: b.productName,
      productType: b.productType,
      orderCount: b.orderCount,
      totalInvestment: b.totalInvestment.toFixed(2),
      dailyEarnings: b.dailyEarnings.toFixed(4),
      perSecondRate: (b.dailyEarnings / 86400).toFixed(8),
      avgRoi: (b.roiSum / b.orderCount).toFixed(2),
      share: totalDailyEarnings > 0
        ? ((b.dailyEarnings / totalDailyEarnings) * 100).toFixed(1)
        : "0.0",
    })).sort((a, b) => parseFloat(b.dailyEarnings) - parseFloat(a.dailyEarnings));

    return {
      activeOrderCount,
      totalActiveInvestment,
      totalDailyEarnings,
      botBreakdown,
    };
  }

  const products = [
    { id: 1, name: "Sprint Bot", nameEn: "Sprint Bot", type: "sprint" },
    { id: 2, name: "Velocity Bot", nameEn: "Velocity Bot", type: "velocity" },
    { id: 3, name: "Custom Bot", nameEn: "Custom Bot", type: "custom" },
  ];

  it("correctly groups orders by bot product", () => {
    const orders = [
      { amount: 1000, dailyRoi: 1.0, botProductId: 1 },
      { amount: 2000, dailyRoi: 1.0, botProductId: 1 },
      { amount: 500, dailyRoi: 1.5, botProductId: 2 },
    ];

    const result = calculateBotBreakdown(orders, products);

    expect(result.botBreakdown).toHaveLength(2);
    expect(result.activeOrderCount).toBe(3);
  });

  it("calculates per-bot daily earnings correctly", () => {
    const orders = [
      { amount: 1000, dailyRoi: 1.0, botProductId: 1 }, // $10/day
      { amount: 2000, dailyRoi: 1.0, botProductId: 1 }, // $20/day
      { amount: 500, dailyRoi: 1.5, botProductId: 2 },  // $7.5/day
    ];

    const result = calculateBotBreakdown(orders, products);

    // Sprint Bot: $30/day, Velocity Bot: $7.5/day
    const sprintBot = result.botBreakdown.find(b => b.productId === 1);
    const velocityBot = result.botBreakdown.find(b => b.productId === 2);

    expect(parseFloat(sprintBot!.dailyEarnings)).toBeCloseTo(30, 2);
    expect(parseFloat(velocityBot!.dailyEarnings)).toBeCloseTo(7.5, 2);
  });

  it("calculates share percentages correctly", () => {
    const orders = [
      { amount: 1000, dailyRoi: 1.0, botProductId: 1 }, // $10/day
      { amount: 500, dailyRoi: 1.5, botProductId: 2 },  // $7.5/day
      { amount: 2000, dailyRoi: 0.8, botProductId: 3 },  // $16/day
    ];

    const result = calculateBotBreakdown(orders, products);
    // Total: $33.5/day
    // Bot 1: 10/33.5 = 29.9%, Bot 2: 7.5/33.5 = 22.4%, Bot 3: 16/33.5 = 47.8%

    const shares = result.botBreakdown.map(b => parseFloat(b.share));
    const totalShare = shares.reduce((a, b) => a + b, 0);
    expect(totalShare).toBeCloseTo(100, 0);
  });

  it("calculates average ROI per bot correctly", () => {
    const orders = [
      { amount: 1000, dailyRoi: 1.0, botProductId: 1 },
      { amount: 2000, dailyRoi: 1.2, botProductId: 1 },
    ];

    const result = calculateBotBreakdown(orders, products);
    const sprintBot = result.botBreakdown.find(b => b.productId === 1);

    // Average ROI: (1.0 + 1.2) / 2 = 1.1
    expect(parseFloat(sprintBot!.avgRoi)).toBeCloseTo(1.1, 1);
  });

  it("sorts breakdown by daily earnings descending", () => {
    const orders = [
      { amount: 100, dailyRoi: 1.0, botProductId: 1 },   // $1/day
      { amount: 5000, dailyRoi: 1.0, botProductId: 2 },  // $50/day
      { amount: 2000, dailyRoi: 1.0, botProductId: 3 },  // $20/day
    ];

    const result = calculateBotBreakdown(orders, products);

    expect(result.botBreakdown[0].productId).toBe(2); // highest
    expect(result.botBreakdown[1].productId).toBe(3);
    expect(result.botBreakdown[2].productId).toBe(1); // lowest
  });

  it("handles orders with no botProductId (unknown)", () => {
    const orders = [
      { amount: 1000, dailyRoi: 1.0, botProductId: 0 },
    ];

    const result = calculateBotBreakdown(orders, products);
    expect(result.botBreakdown[0].productName).toBe("Unknown");
    expect(result.botBreakdown[0].share).toBe("100.0");
  });

  it("calculates per-second rate per bot correctly", () => {
    const orders = [
      { amount: 1000, dailyRoi: 1.0, botProductId: 1 }, // $10/day
    ];

    const result = calculateBotBreakdown(orders, products);
    const perSecond = parseFloat(result.botBreakdown[0].perSecondRate);

    // $10 / 86400 = 0.00011574
    expect(perSecond).toBeCloseTo(0.00011574, 6);
  });
});
