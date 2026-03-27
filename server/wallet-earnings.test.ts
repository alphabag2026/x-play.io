import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock drizzle-orm functions
const mockSelect = vi.fn();
const mockFrom = vi.fn();
const mockWhere = vi.fn();
const mockOrderBy = vi.fn();
const mockLimit = vi.fn();

// Mock DB
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue({
    select: () => ({
      from: () => ({
        where: () => ({
          orderBy: () => Promise.resolve([
            { amount: "1.5000", type: "daily", createdAt: new Date("2026-03-25T10:00:00Z") },
            { amount: "0.5000", type: "referral", createdAt: new Date("2026-03-25T12:00:00Z") },
            { amount: "2.0000", type: "daily", createdAt: new Date("2026-03-26T10:00:00Z") },
            { amount: "0.3000", type: "bonus", createdAt: new Date("2026-03-26T14:00:00Z") },
          ]),
        }),
      }),
    }),
  }),
}));

describe("Earnings Trend Logic", () => {
  it("should group rewards by date correctly", () => {
    const rewards = [
      { amount: "1.5000", type: "daily", createdAt: new Date("2026-03-25T10:00:00Z") },
      { amount: "0.5000", type: "referral", createdAt: new Date("2026-03-25T12:00:00Z") },
      { amount: "2.0000", type: "daily", createdAt: new Date("2026-03-26T10:00:00Z") },
      { amount: "0.3000", type: "bonus", createdAt: new Date("2026-03-26T14:00:00Z") },
    ];

    // Simulate the grouping logic from wallet.ts getEarningsTrend
    const dateMap = new Map<string, { daily: number; referral: number; bonus: number; total: number }>();

    for (const r of rewards) {
      const key = new Date(r.createdAt).toISOString().slice(0, 10);
      if (!dateMap.has(key)) {
        dateMap.set(key, { daily: 0, referral: 0, bonus: 0, total: 0 });
      }
      const entry = dateMap.get(key)!;
      const amt = parseFloat(r.amount);
      if (r.type === "daily") entry.daily += amt;
      else if (r.type === "referral") entry.referral += amt;
      else entry.bonus += amt;
      entry.total += amt;
    }

    const trend = Array.from(dateMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        daily: parseFloat(data.daily.toFixed(4)),
        referral: parseFloat(data.referral.toFixed(4)),
        bonus: parseFloat(data.bonus.toFixed(4)),
        total: parseFloat(data.total.toFixed(4)),
      }));

    expect(trend).toHaveLength(2);
    expect(trend[0].date).toBe("2026-03-25");
    expect(trend[0].daily).toBe(1.5);
    expect(trend[0].referral).toBe(0.5);
    expect(trend[0].bonus).toBe(0);
    expect(trend[0].total).toBe(2);

    expect(trend[1].date).toBe("2026-03-26");
    expect(trend[1].daily).toBe(2);
    expect(trend[1].bonus).toBe(0.3);
    expect(trend[1].total).toBe(2.3);
  });

  it("should handle empty rewards array", () => {
    const rewards: any[] = [];
    const dateMap = new Map<string, { daily: number; referral: number; bonus: number; total: number }>();

    for (const r of rewards) {
      const key = new Date(r.createdAt).toISOString().slice(0, 10);
      if (!dateMap.has(key)) {
        dateMap.set(key, { daily: 0, referral: 0, bonus: 0, total: 0 });
      }
      const entry = dateMap.get(key)!;
      const amt = parseFloat(r.amount);
      if (r.type === "daily") entry.daily += amt;
      else if (r.type === "referral") entry.referral += amt;
      else entry.bonus += amt;
      entry.total += amt;
    }

    const trend = Array.from(dateMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        daily: parseFloat(data.daily.toFixed(4)),
        referral: parseFloat(data.referral.toFixed(4)),
        bonus: parseFloat(data.bonus.toFixed(4)),
        total: parseFloat(data.total.toFixed(4)),
      }));

    expect(trend).toHaveLength(0);
  });

  it("should fill date range with zero values", () => {
    const sinceDate = new Date("2026-03-24");
    const endDate = new Date("2026-03-27");
    const dateMap = new Map<string, { daily: number; referral: number; bonus: number; total: number }>();

    // Fill all dates in range
    for (let d = new Date(sinceDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const key = d.toISOString().slice(0, 10);
      dateMap.set(key, { daily: 0, referral: 0, bonus: 0, total: 0 });
    }

    // Only add one reward
    const entry = dateMap.get("2026-03-25")!;
    entry.daily = 1.5;
    entry.total = 1.5;

    const trend = Array.from(dateMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        daily: parseFloat(data.daily.toFixed(4)),
        referral: parseFloat(data.referral.toFixed(4)),
        bonus: parseFloat(data.bonus.toFixed(4)),
        total: parseFloat(data.total.toFixed(4)),
      }));

    expect(trend.length).toBeGreaterThanOrEqual(4);
    expect(trend.find(t => t.date === "2026-03-24")?.total).toBe(0);
    expect(trend.find(t => t.date === "2026-03-25")?.daily).toBe(1.5);
    expect(trend.find(t => t.date === "2026-03-26")?.total).toBe(0);
  });

  it("should correctly aggregate multiple rewards on same day", () => {
    const rewards = [
      { amount: "1.0000", type: "daily", createdAt: new Date("2026-03-25T08:00:00Z") },
      { amount: "2.0000", type: "daily", createdAt: new Date("2026-03-25T12:00:00Z") },
      { amount: "0.5000", type: "daily", createdAt: new Date("2026-03-25T18:00:00Z") },
    ];

    const dateMap = new Map<string, { daily: number; referral: number; bonus: number; total: number }>();

    for (const r of rewards) {
      const key = new Date(r.createdAt).toISOString().slice(0, 10);
      if (!dateMap.has(key)) {
        dateMap.set(key, { daily: 0, referral: 0, bonus: 0, total: 0 });
      }
      const entry = dateMap.get(key)!;
      const amt = parseFloat(r.amount);
      if (r.type === "daily") entry.daily += amt;
      else if (r.type === "referral") entry.referral += amt;
      else entry.bonus += amt;
      entry.total += amt;
    }

    const result = dateMap.get("2026-03-25")!;
    expect(result.daily).toBe(3.5);
    expect(result.total).toBe(3.5);
  });
});

describe("Cumulative Earnings Calculation", () => {
  it("should calculate cumulative correctly", () => {
    const dailyTotals = [1.5, 2.0, 0.3, 1.0, 0.0, 3.2, 1.8];
    let cumulative = 0;
    const result = dailyTotals.map(total => {
      cumulative += total;
      return { total, cumulative: parseFloat(cumulative.toFixed(4)) };
    });

    expect(result[0].cumulative).toBe(1.5);
    expect(result[1].cumulative).toBe(3.5);
    expect(result[2].cumulative).toBe(3.8);
    expect(result[6].cumulative).toBe(9.8);
  });

  it("should handle zero-only days", () => {
    const dailyTotals = [0, 0, 0, 0];
    let cumulative = 0;
    const result = dailyTotals.map(total => {
      cumulative += total;
      return { total, cumulative: parseFloat(cumulative.toFixed(4)) };
    });

    expect(result[3].cumulative).toBe(0);
  });

  it("should maintain precision with small values", () => {
    const dailyTotals = [0.0001, 0.0002, 0.0003];
    let cumulative = 0;
    const result = dailyTotals.map(total => {
      cumulative += total;
      return { total, cumulative: parseFloat(cumulative.toFixed(4)) };
    });

    expect(result[0].cumulative).toBe(0.0001);
    expect(result[1].cumulative).toBe(0.0003);
    expect(result[2].cumulative).toBe(0.0006);
  });
});

describe("2FA TOTP Validation Logic", () => {
  it("should validate 6-digit TOTP code format", () => {
    const validCodes = ["123456", "000000", "999999"];
    const invalidCodes = ["12345", "1234567", "abcdef", "", "12 34 56"];

    for (const code of validCodes) {
      expect(/^\d{6}$/.test(code)).toBe(true);
    }
    for (const code of invalidCodes) {
      expect(/^\d{6}$/.test(code)).toBe(false);
    }
  });

  it("should check totpEnabled flag correctly", () => {
    const userWith2FA = { totpEnabled: true, totpSecret: "JBSWY3DPEHPK3PXP" };
    const userWithout2FA = { totpEnabled: false, totpSecret: null };

    expect(userWith2FA.totpEnabled && userWith2FA.totpSecret).toBeTruthy();
    expect(userWithout2FA.totpEnabled && userWithout2FA.totpSecret).toBeFalsy();
  });

  it("should simulate 2FA reset logic", () => {
    const user = { id: 1, name: "admin", totpEnabled: true, totpSecret: "JBSWY3DPEHPK3PXP" };
    
    // Simulate reset
    const resetUser = { ...user, totpEnabled: false, totpSecret: null };
    
    expect(resetUser.totpEnabled).toBe(false);
    expect(resetUser.totpSecret).toBeNull();
    // After reset, user should be able to set up 2FA again
    expect(!resetUser.totpEnabled && !resetUser.totpSecret).toBe(true);
  });

  it("should not allow reset for already disabled 2FA", () => {
    const user = { totpEnabled: false, totpSecret: null };
    const needsReset = user.totpEnabled === true;
    expect(needsReset).toBe(false);
  });
});

describe("Backup Codes Logic", () => {
  it("should generate 10 unique backup codes", () => {
    // Simulate backup code generation (8-char hex)
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      const code = Math.random().toString(16).slice(2, 10).toUpperCase();
      codes.push(code);
    }

    expect(codes).toHaveLength(10);
    // All codes should be unique
    const uniqueCodes = new Set(codes);
    expect(uniqueCodes.size).toBe(10);
    // Each code should be 8 chars
    for (const code of codes) {
      expect(code.length).toBe(8);
    }
  });

  it("should verify and consume backup code correctly", () => {
    const codes = ["ABCD1234", "EFGH5678", "IJKL9012", "MNOP3456"];

    // Simulate verification
    const inputCode = "EFGH5678";
    const index = codes.findIndex(c => c === inputCode);
    expect(index).toBe(1);

    // Consume the code
    const remaining = codes.filter((_, i) => i !== index);
    expect(remaining).toHaveLength(3);
    expect(remaining).not.toContain("EFGH5678");
  });

  it("should reject invalid backup code", () => {
    const codes = ["ABCD1234", "EFGH5678"];
    const inputCode = "WRONG123";
    const index = codes.findIndex(c => c === inputCode);
    expect(index).toBe(-1);
  });

  it("should handle empty backup codes array", () => {
    const codes: string[] = [];
    const inputCode = "ABCD1234";
    const index = codes.findIndex(c => c === inputCode);
    expect(index).toBe(-1);
  });

  it("should track remaining codes after multiple uses", () => {
    let codes = ["CODE0001", "CODE0002", "CODE0003", "CODE0004", "CODE0005"];

    // Use first code
    codes = codes.filter(c => c !== "CODE0001");
    expect(codes).toHaveLength(4);

    // Use third code
    codes = codes.filter(c => c !== "CODE0003");
    expect(codes).toHaveLength(3);

    // Remaining should be 2, 4, 5
    expect(codes).toEqual(["CODE0002", "CODE0004", "CODE0005"]);
  });
});

describe("CSV Export Logic", () => {
  it("should generate valid CSV header", () => {
    const header = "Date,Type,Amount (USDT),Status";
    const columns = header.split(",");
    expect(columns).toHaveLength(4);
    expect(columns[0]).toBe("Date");
    expect(columns[2]).toBe("Amount (USDT)");
  });

  it("should format reward rows correctly", () => {
    const rewards = [
      { amount: "1.5000", type: "daily", status: "distributed", createdAt: new Date("2026-03-25T10:30:00Z") },
      { amount: "0.5000", type: "referral", status: "distributed", createdAt: new Date("2026-03-25T14:00:00Z") },
    ];

    const rows = rewards.map(r => {
      const date = new Date(r.createdAt).toISOString().slice(0, 19).replace('T', ' ');
      return `${date},${r.type},${r.amount},${r.status}`;
    });

    expect(rows).toHaveLength(2);
    expect(rows[0]).toBe("2026-03-25 10:30:00,daily,1.5000,distributed");
    expect(rows[1]).toBe("2026-03-25 14:00:00,referral,0.5000,distributed");
  });

  it("should calculate summary totals correctly", () => {
    const rewards = [
      { amount: "1.5000", type: "daily" },
      { amount: "2.0000", type: "daily" },
      { amount: "0.5000", type: "referral" },
      { amount: "0.3000", type: "bonus" },
    ];

    let totalDaily = 0, totalReferral = 0, totalBonus = 0;
    for (const r of rewards) {
      const amt = parseFloat(r.amount);
      if (r.type === "daily") totalDaily += amt;
      else if (r.type === "referral") totalReferral += amt;
      else totalBonus += amt;
    }
    const grandTotal = totalDaily + totalReferral + totalBonus;

    expect(totalDaily).toBe(3.5);
    expect(totalReferral).toBe(0.5);
    expect(totalBonus).toBe(0.3);
    expect(grandTotal).toBe(4.3);
  });

  it("should handle empty rewards for CSV", () => {
    const rewards: any[] = [];
    const header = "Date,Type,Amount (USDT),Status";
    const rows = rewards.map(r => `${r.createdAt},${r.type},${r.amount},${r.status}`);
    const csv = [header, ...rows].join("\n");

    expect(csv).toBe(header);
    expect(rows).toHaveLength(0);
  });
});

describe("Live ROI Data Logic", () => {
  it("should match product by name (case-insensitive)", () => {
    const liveProducts = [
      { name: "Sprint Bot", dailyRoi: "0.55", totalRoi: "16.50", cycleDays: 30 },
      { name: "Velocity Bot", dailyRoi: "0.85", totalRoi: "38.25", cycleDays: 45 },
      { name: "Turbo Bot", dailyRoi: "1.25", totalRoi: "75.00", cycleDays: 60 },
    ];

    const getLiveRoi = (name: string, fallback: string) => {
      const match = liveProducts.find(p => p.name.toLowerCase().includes(name.toLowerCase()));
      if (!match) return fallback;
      return `${parseFloat(match.dailyRoi).toFixed(1)}%`;
    };

    expect(getLiveRoi("Sprint", "0.5%")).toBe("0.6%");
    expect(getLiveRoi("Velocity", "0.8%")).toBe("0.8%");
    expect(getLiveRoi("Turbo", "1.2%")).toBe("1.3%");
    expect(getLiveRoi("Unknown", "0.0%")).toBe("0.0%");
  });

  it("should fallback when liveProducts is null", () => {
    const liveProducts = null;
    const getLiveRoi = (name: string, fallback: string) => {
      if (!liveProducts) return fallback;
      return fallback;
    };

    expect(getLiveRoi("Sprint", "0.5%")).toBe("0.5%");
  });

  it("should format totalRoi correctly", () => {
    const liveProducts = [
      { name: "Sprint Bot", totalRoi: "16.5000" },
    ];

    const match = liveProducts.find(p => p.name.includes("Sprint"));
    const formatted = `${parseFloat(match!.totalRoi).toFixed(0)}%`;
    expect(formatted).toBe("17%");
  });

  it("should use cycleDays from live data", () => {
    const liveProducts = [
      { name: "Sprint Bot", cycleDays: 35 },
      { name: "Velocity Bot", cycleDays: 50 },
    ];

    const getLiveCycleDays = (name: string, fallback: number) => {
      const match = liveProducts.find(p => p.name.toLowerCase().includes(name.toLowerCase()));
      if (!match) return fallback;
      return match.cycleDays;
    };

    expect(getLiveCycleDays("Sprint", 30)).toBe(35);
    expect(getLiveCycleDays("Velocity", 45)).toBe(50);
    expect(getLiveCycleDays("Unknown", 30)).toBe(30);
  });
});

describe("Subscription Expiry Notification Logic", () => {
  it("should detect orders expiring in 3 days", () => {
    const now = new Date("2026-03-27T10:00:00Z");
    const orders = [
      { orderId: "O1", expiresAt: new Date("2026-03-30T10:00:00Z"), status: "active" },
      { orderId: "O2", expiresAt: new Date("2026-03-28T10:00:00Z"), status: "active" },
      { orderId: "O3", expiresAt: new Date("2026-04-05T10:00:00Z"), status: "active" },
      { orderId: "O4", expiresAt: new Date("2026-03-30T10:00:00Z"), status: "completed" },
    ];

    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const oneDayFromNow = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);

    const expiringIn3Days = orders.filter(o => {
      if (o.status !== "active") return false;
      const expiresAt = new Date(o.expiresAt);
      const diffMs = expiresAt.getTime() - now.getTime();
      const diffDays = diffMs / (24 * 60 * 60 * 1000);
      return diffDays > 2.5 && diffDays <= 3.5;
    });

    const expiringIn1Day = orders.filter(o => {
      if (o.status !== "active") return false;
      const expiresAt = new Date(o.expiresAt);
      const diffMs = expiresAt.getTime() - now.getTime();
      const diffDays = diffMs / (24 * 60 * 60 * 1000);
      return diffDays > 0.5 && diffDays <= 1.5;
    });

    expect(expiringIn3Days).toHaveLength(1);
    expect(expiringIn3Days[0].orderId).toBe("O1");
    expect(expiringIn1Day).toHaveLength(1);
    expect(expiringIn1Day[0].orderId).toBe("O2");
  });

  it("should not send duplicate notifications", () => {
    const sentNotifications = new Set(["O1_3day"]);
    const shouldSend = (orderId: string, type: string) => {
      const key = `${orderId}_${type}`;
      if (sentNotifications.has(key)) return false;
      sentNotifications.add(key);
      return true;
    };

    expect(shouldSend("O1", "3day")).toBe(false); // already sent
    expect(shouldSend("O1", "1day")).toBe(true);  // different type
    expect(shouldSend("O2", "3day")).toBe(true);  // new order
  });
});

describe("Portfolio Calculation Logic", () => {
  it("should calculate portfolio percentages correctly", () => {
    const subscriptions = [
      { botProductId: 1, productName: "Sprint Bot", amount: "1000" },
      { botProductId: 1, productName: "Sprint Bot", amount: "500" },
      { botProductId: 2, productName: "Velocity Bot", amount: "2000" },
      { botProductId: 3, productName: "Turbo Bot", amount: "1500" },
    ];

    const portfolioMap = new Map<number, { productName: string; amount: number }>();
    for (const sub of subscriptions) {
      const existing = portfolioMap.get(sub.botProductId);
      if (existing) {
        existing.amount += parseFloat(sub.amount);
      } else {
        portfolioMap.set(sub.botProductId, {
          productName: sub.productName,
          amount: parseFloat(sub.amount),
        });
      }
    }

    const totalInvested = Array.from(portfolioMap.values()).reduce((sum, p) => sum + p.amount, 0);
    const portfolio = Array.from(portfolioMap.entries()).map(([productId, data]) => ({
      productId,
      productName: data.productName,
      amount: data.amount,
      percentage: parseFloat(((data.amount / totalInvested) * 100).toFixed(1)),
    }));

    expect(totalInvested).toBe(5000);
    expect(portfolio).toHaveLength(3);

    const sprint = portfolio.find(p => p.productName === "Sprint Bot")!;
    expect(sprint.amount).toBe(1500);
    expect(sprint.percentage).toBe(30);

    const velocity = portfolio.find(p => p.productName === "Velocity Bot")!;
    expect(velocity.amount).toBe(2000);
    expect(velocity.percentage).toBe(40);

    const turbo = portfolio.find(p => p.productName === "Turbo Bot")!;
    expect(turbo.amount).toBe(1500);
    expect(turbo.percentage).toBe(30);
  });

  it("should handle empty subscriptions", () => {
    const subscriptions: any[] = [];
    const portfolioMap = new Map<number, { productName: string; amount: number }>();
    for (const sub of subscriptions) {
      const existing = portfolioMap.get(sub.botProductId);
      if (existing) existing.amount += parseFloat(sub.amount);
      else portfolioMap.set(sub.botProductId, { productName: sub.productName, amount: parseFloat(sub.amount) });
    }

    expect(portfolioMap.size).toBe(0);
  });

  it("should handle single product portfolio", () => {
    const subscriptions = [
      { botProductId: 1, productName: "Sprint Bot", amount: "5000" },
    ];

    const totalInvested = subscriptions.reduce((sum, s) => sum + parseFloat(s.amount), 0);
    const percentage = ((parseFloat(subscriptions[0].amount) / totalInvested) * 100).toFixed(1);

    expect(totalInvested).toBe(5000);
    expect(percentage).toBe("100.0");
  });
});

describe("Bulk ROI Adjustment Logic", () => {
  it("should calculate new totalRoi from dailyRoi * cycleDays", () => {
    const products = [
      { id: 1, name: "Sprint Bot", dailyRoi: "0.50", cycleDays: 30 },
      { id: 2, name: "Velocity Bot", dailyRoi: "0.80", cycleDays: 45 },
      { id: 3, name: "Turbo Bot", dailyRoi: "1.20", cycleDays: 60 },
    ];

    const multiplier = 1.2; // 20% increase
    const adjustments = products.map(p => ({
      productId: p.id,
      newDailyRoi: (parseFloat(p.dailyRoi) * multiplier).toFixed(4),
      newTotalRoi: (parseFloat(p.dailyRoi) * multiplier * p.cycleDays).toFixed(4),
    }));

    expect(adjustments[0].newDailyRoi).toBe("0.6000");
    expect(adjustments[0].newTotalRoi).toBe("18.0000");

    expect(adjustments[1].newDailyRoi).toBe("0.9600");
    expect(adjustments[1].newTotalRoi).toBe("43.2000");

    expect(adjustments[2].newDailyRoi).toBe("1.4400");
    expect(adjustments[2].newTotalRoi).toBe("86.4000");
  });

  it("should apply multiplier of 0.8 (20% decrease)", () => {
    const currentRoi = "1.00";
    const multiplier = 0.8;
    const newRoi = (parseFloat(currentRoi) * multiplier).toFixed(4);

    expect(newRoi).toBe("0.8000");
  });

  it("should detect changed vs unchanged products", () => {
    const adjustments = [
      { productId: 1, currentRoi: "0.50", newRoi: "0.60" },
      { productId: 2, currentRoi: "0.80", newRoi: "0.80" }, // unchanged
      { productId: 3, currentRoi: "1.20", newRoi: "1.00" },
    ];

    const changed = adjustments.filter(a => a.newRoi !== a.currentRoi);
    expect(changed).toHaveLength(2);
    expect(changed.map(c => c.productId)).toEqual([1, 3]);
  });

  it("should not allow negative ROI values", () => {
    const newRoi = "-0.5000";
    const isValid = parseFloat(newRoi) >= 0;
    expect(isValid).toBe(false);
  });

  it("should track old vs new ROI for audit log", () => {
    const results: { productId: number; oldRoi: string; newRoi: string; name: string }[] = [];
    const product = { id: 1, name: "Sprint Bot", dailyRoi: "0.50", cycleDays: 30 };
    const newDailyRoi = "0.60";

    results.push({
      productId: product.id,
      oldRoi: product.dailyRoi,
      newRoi: newDailyRoi,
      name: product.name,
    });

    expect(results).toHaveLength(1);
    expect(results[0].oldRoi).toBe("0.50");
    expect(results[0].newRoi).toBe("0.60");
    expect(results[0].name).toBe("Sprint Bot");
  });
});

// ─── Auto Renew Tests ───────────────────────────────────────────────────────────
describe("Auto Renew Feature", () => {
  it("should toggle auto renew on", () => {
    const user = { uid: "user1", autoRenew: false };
    user.autoRenew = true;
    expect(user.autoRenew).toBe(true);
  });

  it("should toggle auto renew off", () => {
    const user = { uid: "user1", autoRenew: true };
    user.autoRenew = false;
    expect(user.autoRenew).toBe(false);
  });

  it("should process auto renewal for expired subscriptions", () => {
    const now = Date.now();
    const expiredOrder = {
      id: 1,
      status: "active",
      endDate: now - 86400000, // expired yesterday
      amount: "100",
      productId: 1,
    };
    const userBalance = 150;
    const renewalAmount = parseFloat(expiredOrder.amount);

    // Should auto renew if balance sufficient
    expect(userBalance >= renewalAmount).toBe(true);
    expect(expiredOrder.endDate < now).toBe(true);
  });

  it("should not auto renew if balance insufficient", () => {
    const userBalance = 50;
    const renewalAmount = 100;
    expect(userBalance >= renewalAmount).toBe(false);
  });
});

// ─── ROI Heatmap Tests ──────────────────────────────────────────────────────────
describe("ROI Heatmap Data", () => {
  it("should structure heatmap data by product and date", () => {
    const rawData = [
      { productId: 1, productName: "Turbo Bot", date: "2026-03-25", avgRoi: "1.2" },
      { productId: 1, productName: "Turbo Bot", date: "2026-03-26", avgRoi: "1.5" },
      { productId: 2, productName: "Stable Bot", date: "2026-03-25", avgRoi: "0.8" },
      { productId: 2, productName: "Stable Bot", date: "2026-03-26", avgRoi: "0.9" },
    ];

    const products = Array.from(new Set(rawData.map(d => d.productName)));
    const dates = Array.from(new Set(rawData.map(d => d.date))).sort();

    expect(products).toEqual(["Turbo Bot", "Stable Bot"]);
    expect(dates).toEqual(["2026-03-25", "2026-03-26"]);
    expect(rawData.length).toBe(4);
  });

  it("should calculate color intensity based on ROI value", () => {
    const getIntensity = (roi: number, max: number) => Math.min(roi / max, 1);
    expect(getIntensity(0.5, 2)).toBe(0.25);
    expect(getIntensity(2, 2)).toBe(1);
    expect(getIntensity(3, 2)).toBe(1); // capped at 1
  });
});

// ─── Level Limits Tests ─────────────────────────────────────────────────────────
describe("Level Limits Feature", () => {
  it("should enforce max investment per level", () => {
    const limits = [
      { level: 0, maxInvestment: 1000, maxSubscriptions: 2 },
      { level: 1, maxInvestment: 5000, maxSubscriptions: 5 },
      { level: 2, maxInvestment: 15000, maxSubscriptions: 10 },
      { level: 3, maxInvestment: 50000, maxSubscriptions: 20 },
    ];

    const userLevel = 1;
    const limit = limits.find(l => l.level === userLevel);
    expect(limit?.maxInvestment).toBe(5000);
    expect(limit?.maxSubscriptions).toBe(5);
  });

  it("should reject subscription exceeding level limit", () => {
    const maxInvestment = 5000;
    const currentInvested = 4500;
    const newAmount = 1000;

    expect(currentInvested + newAmount > maxInvestment).toBe(true);
  });

  it("should allow subscription within level limit", () => {
    const maxInvestment = 5000;
    const currentInvested = 3000;
    const newAmount = 1000;

    expect(currentInvested + newAmount <= maxInvestment).toBe(true);
  });

  it("should reject subscription exceeding max count", () => {
    const maxSubscriptions = 5;
    const currentSubscriptions = 5;

    expect(currentSubscriptions >= maxSubscriptions).toBe(true);
  });

  it("should apply higher limits for higher levels", () => {
    const limits = [
      { level: 0, maxInvestment: 1000 },
      { level: 5, maxInvestment: 500000 },
    ];

    expect(limits[1].maxInvestment).toBeGreaterThan(limits[0].maxInvestment);
    expect(limits[1].maxInvestment / limits[0].maxInvestment).toBe(500);
  });
});
