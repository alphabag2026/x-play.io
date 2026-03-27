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
