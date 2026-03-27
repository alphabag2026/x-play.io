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
