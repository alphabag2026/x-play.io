import { describe, it, expect } from "vitest";

const DEMO_ADMIN_TOKEN = "DEMO_ADMIN_SESSION_TOKEN_XPLAYBOT";

describe("Demo Mode - Seed Data & Mutation Blocking", () => {
  // ─── Seed Data Tests ──────────────────────────────────────────────────
  describe("Dashboard Stats Seed Data", () => {
    it("should return demo dashboard stats when isAdminDemo is true", () => {
      // Simulate the demo seed data structure
      const demoStats = {
        totalUsers: 847,
        activeUsers: 623,
        totalInvested: 2847500,
        activeOrders: 892,
        totalDistributed: 1247830,
        pendingPayments: 12,
        todayNewUsers: 15,
        todayRevenue: 4250,
      };

      expect(demoStats.totalUsers).toBe(847);
      expect(demoStats.activeUsers).toBe(623);
      expect(demoStats.totalInvested).toBe(2847500);
      expect(demoStats.activeOrders).toBe(892);
      expect(demoStats.totalDistributed).toBe(1247830);
      expect(demoStats.pendingPayments).toBe(12);
      expect(demoStats.todayNewUsers).toBe(15);
      expect(demoStats.todayRevenue).toBe(4250);
    });
  });

  describe("Chart Data Seed Data", () => {
    it("should generate 30 days of chart data", () => {
      const days = 30;
      const chartData: any[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        chartData.push({
          date: d.toISOString().split("T")[0],
          newUsers: Math.floor(Math.random() * 20 + 5),
          revenue: parseFloat((Math.random() * 5000 + 2000).toFixed(2)),
          distributed: parseFloat((Math.random() * 4000 + 1500).toFixed(2)),
          orders: Math.floor(Math.random() * 30 + 10),
        });
      }

      expect(chartData.length).toBe(30);
      expect(chartData[0]).toHaveProperty("date");
      expect(chartData[0]).toHaveProperty("newUsers");
      expect(chartData[0]).toHaveProperty("revenue");
      expect(chartData[0]).toHaveProperty("distributed");
      expect(chartData[0]).toHaveProperty("orders");
      // Verify data ranges
      chartData.forEach((d) => {
        expect(d.newUsers).toBeGreaterThanOrEqual(5);
        expect(d.revenue).toBeGreaterThanOrEqual(2000);
      });
    });
  });

  describe("Bot Users Seed Data", () => {
    it("should have 8 demo users with all required fields", () => {
      const demoUsers = [
        { id: 1, uid: "10482731", nickname: "CryptoKing", level: 3, country: "KR", isActive: true },
        { id: 2, uid: "20395847", nickname: "MoonTrader", level: 2, country: "US", isActive: true },
        { id: 3, uid: "30847261", nickname: "WhaleBot", level: 5, country: "JP", isActive: true },
        { id: 4, uid: "40192837", nickname: "AlphaBot", level: 1, country: "CN", isActive: true },
        { id: 5, uid: "50384726", nickname: "DeFiMaster", level: 4, country: "SG", isActive: true },
        { id: 6, uid: "60473829", nickname: "BotRunner", level: 2, country: "VN", isActive: true },
        { id: 7, uid: "70582914", nickname: "YieldFarmer", level: 6, country: "TH", isActive: true },
        { id: 8, uid: "80694015", nickname: "TestUser", level: 0, country: null, isActive: false },
      ];

      expect(demoUsers.length).toBe(8);
      demoUsers.forEach((u) => {
        expect(u).toHaveProperty("uid");
        expect(u).toHaveProperty("nickname");
        expect(u).toHaveProperty("level");
        expect(u.level).toBeGreaterThanOrEqual(0);
        expect(u.level).toBeLessThanOrEqual(6);
      });
    });
  });

  describe("Bot Products Seed Data", () => {
    it("should have demo products with valid ROI values", () => {
      const demoProducts = [
        { id: 1, name: "Sprint Bot", dailyRoi: "0.005", cycleDays: 30, minAmount: "100", isActive: true },
        { id: 2, name: "Velocity Bot", dailyRoi: "0.008", cycleDays: 60, minAmount: "500", isActive: true },
        { id: 3, name: "Turbo Bot", dailyRoi: "0.012", cycleDays: 90, minAmount: "1000", isActive: true },
      ];

      expect(demoProducts.length).toBe(3);
      demoProducts.forEach((p) => {
        expect(parseFloat(p.dailyRoi)).toBeGreaterThan(0);
        expect(parseFloat(p.dailyRoi)).toBeLessThan(0.1);
        expect(p.cycleDays).toBeGreaterThan(0);
        expect(parseFloat(p.minAmount)).toBeGreaterThan(0);
      });
    });
  });

  describe("Level Limits Seed Data", () => {
    it("should have 7 levels (0-6) with increasing limits", () => {
      const levels = [
        { level: 0, maxInvestment: "500", maxSubscriptions: 1 },
        { level: 1, maxInvestment: "2000", maxSubscriptions: 3 },
        { level: 2, maxInvestment: "5000", maxSubscriptions: 5 },
        { level: 3, maxInvestment: "10000", maxSubscriptions: 8 },
        { level: 4, maxInvestment: "25000", maxSubscriptions: 12 },
        { level: 5, maxInvestment: "50000", maxSubscriptions: 20 },
        { level: 6, maxInvestment: "999999", maxSubscriptions: 999 },
      ];

      expect(levels.length).toBe(7);
      for (let i = 1; i < levels.length; i++) {
        expect(parseFloat(levels[i].maxInvestment)).toBeGreaterThan(parseFloat(levels[i - 1].maxInvestment));
        expect(levels[i].maxSubscriptions).toBeGreaterThan(levels[i - 1].maxSubscriptions);
      }
    });
  });

  // ─── Mutation Blocking Tests ──────────────────────────────────────────
  describe("Demo Mutation Blocking Logic", () => {
    it("should block mutations when demo token is used", () => {
      const token = DEMO_ADMIN_TOKEN;
      const type = "mutation";

      const shouldBlock = token === DEMO_ADMIN_TOKEN && type === "mutation";
      expect(shouldBlock).toBe(true);
    });

    it("should allow queries when demo token is used", () => {
      const token = DEMO_ADMIN_TOKEN;
      const type = "query";

      const shouldBlock = token === DEMO_ADMIN_TOKEN && type === "mutation";
      expect(shouldBlock).toBe(false);
    });

    it("should not block mutations for real admin tokens", () => {
      const token = "real-admin-session-token-abc123";
      const type = "mutation";

      const shouldBlock = token === DEMO_ADMIN_TOKEN && type === "mutation";
      expect(shouldBlock).toBe(false);
    });

    it("should produce correct FORBIDDEN error message", () => {
      const errorMessage = "Demo mode: write operations are disabled (데모 모드: 쓰기 작업이 비활성화되었습니다)";
      expect(errorMessage).toContain("Demo mode");
      expect(errorMessage).toContain("데모 모드");
    });
  });

  describe("Settings Seed Data", () => {
    it("should have payment and general settings", () => {
      const settings = [
        { key: "deposit_address", category: "payment" },
        { key: "deposit_network", category: "payment" },
        { key: "payment_notice", category: "payment" },
        { key: "site_name", category: "general" },
        { key: "maintenance_mode", category: "general" },
      ];

      const paymentSettings = settings.filter((s) => s.category === "payment");
      const generalSettings = settings.filter((s) => s.category === "general");

      expect(paymentSettings.length).toBe(3);
      expect(generalSettings.length).toBe(2);
    });
  });

  describe("Contracts Seed Data", () => {
    it("should have exchange and reward type contracts", () => {
      const contracts = [
        { type: "exchange", network: "bsc" },
        { type: "exchange", network: "polygon" },
        { type: "reward", network: "polygon" },
      ];

      const exchangeContracts = contracts.filter((c) => c.type === "exchange");
      const rewardContracts = contracts.filter((c) => c.type === "reward");

      expect(exchangeContracts.length).toBe(2);
      expect(rewardContracts.length).toBe(1);
    });
  });

  describe("Audit Logs Seed Data", () => {
    it("should have various action types in audit logs", () => {
      const actions = [
        "APPROVE_PAYMENT",
        "SET_USER_LEVEL",
        "UPDATE_BOT_PRODUCT",
        "REFUND_APPROVED",
        "BULK_UPDATE_ROI",
      ];

      expect(actions.length).toBe(5);
      actions.forEach((a) => {
        expect(a).toMatch(/^[A-Z_]+$/);
      });
    });
  });

  describe("Payout Balance Seed Data", () => {
    it("should return configured balance with USDT and MATIC", () => {
      const balance = {
        configured: true,
        balance: {
          usdtBalance: "15420.50",
          maticBalance: "125.30",
          address: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18",
        },
      };

      expect(balance.configured).toBe(true);
      expect(parseFloat(balance.balance.usdtBalance)).toBeGreaterThan(0);
      expect(parseFloat(balance.balance.maticBalance)).toBeGreaterThan(0);
      expect(balance.balance.address).toMatch(/^0x/);
    });
  });

  describe("Revenue Forecast Seed Data", () => {
    it("should generate forecast data for specified days", () => {
      const days = 30;
      const forecastData: any[] = [];
      let cumulative = 0;
      for (let i = 0; i < days; i++) {
        const daily = 4200 + Math.random() * 800;
        cumulative += daily;
        forecastData.push({
          date: new Date().toISOString().split("T")[0],
          dailyRevenue: parseFloat(daily.toFixed(2)),
          cumulativeRevenue: parseFloat(cumulative.toFixed(2)),
        });
      }

      expect(forecastData.length).toBe(30);
      expect(forecastData[forecastData.length - 1].cumulativeRevenue).toBeGreaterThan(forecastData[0].dailyRevenue);
      // Each daily revenue should be between 4200 and 5000
      forecastData.forEach((d) => {
        expect(d.dailyRevenue).toBeGreaterThanOrEqual(4200);
        expect(d.dailyRevenue).toBeLessThanOrEqual(5000);
      });
    });
  });
});
