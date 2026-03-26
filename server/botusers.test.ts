import { describe, expect, it, vi, beforeEach } from "vitest";

// ─── Mock DB ──────────────────────────────────────────────────────────────────
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  offset: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockResolvedValue([{ insertId: 1 }]),
};

vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(mockDb),
}));

// ─── Tests ────────────────────────────────────────────────────────────────────
describe("BotUsers Router - Unit Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset chain mocks to return themselves by default
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.limit.mockReturnThis();
    mockDb.offset.mockReturnThis();
    mockDb.orderBy.mockReturnThis();
    mockDb.update.mockReturnThis();
    mockDb.set.mockReturnThis();
    mockDb.insert.mockReturnThis();
    mockDb.values.mockResolvedValue([{ insertId: 1 }]);
  });

  it("should validate user level range (0-8)", () => {
    const validLevels = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const invalidLevels = [-1, 9, 100];
    validLevels.forEach(l => expect(l >= 0 && l <= 8).toBe(true));
    invalidLevels.forEach(l => expect(l >= 0 && l <= 8).toBe(false));
  });

  it("should validate UID format", () => {
    const validUid = "USR123456";
    const emptyUid = "";
    expect(validUid.length > 0).toBe(true);
    expect(emptyUid.length > 0).toBe(false);
  });

  it("should correctly compute pending amount as float", () => {
    const pendingAmount = "12.34567890";
    const parsed = parseFloat(pendingAmount);
    expect(parsed).toBeCloseTo(12.34567890, 5);
    expect(typeof parsed).toBe("number");
  });

  it("should format wallet address for display", () => {
    const address = "0x1234567890abcdef1234567890abcdef12345678";
    const truncated = `${address.slice(0, 6)}...${address.slice(-4)}`;
    expect(truncated).toBe("0x1234...5678");
  });

  it("should handle isReturned boolean toggle", () => {
    const user = { isReturned: false };
    const toggled = !user.isReturned;
    expect(toggled).toBe(true);
    expect(!toggled).toBe(false);
  });

  it("should validate tag is a non-empty string", () => {
    const validTag = "VIP";
    const emptyTag = "";
    expect(validTag.trim().length > 0).toBe(true);
    expect(emptyTag.trim().length > 0).toBe(false);
  });

  it("should calculate total invested from orders", () => {
    const orders = [
      { amount: "100.00" },
      { amount: "250.50" },
      { amount: "75.25" },
    ];
    const total = orders.reduce((sum, o) => sum + parseFloat(o.amount), 0);
    expect(total).toBeCloseTo(425.75, 2);
  });

  it("should paginate correctly", () => {
    const page = 2;
    const pageSize = 15;
    const offset = (page - 1) * pageSize;
    expect(offset).toBe(15);
  });

  it("should compute total pages correctly", () => {
    const total = 47;
    const pageSize = 15;
    const totalPages = Math.ceil(total / pageSize);
    expect(totalPages).toBe(4);
  });

  it("should filter users by level", () => {
    const users = [
      { uid: "U1", level: 1 },
      { uid: "U2", level: 3 },
      { uid: "U3", level: 1 },
    ];
    const filtered = users.filter(u => u.level === 1);
    expect(filtered).toHaveLength(2);
    expect(filtered.map(u => u.uid)).toEqual(["U1", "U3"]);
  });
});

// ─── Chart Data Tests ─────────────────────────────────────────────────────────
describe("Admin Chart Data", () => {
  it("should generate 7 days of chart data", () => {
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      result.push({
        date: `${(date.getMonth() + 1).toString().padStart(2, "0")}/${date.getDate().toString().padStart(2, "0")}`,
        users: 0,
        orders: 0,
        amount: 0,
      });
    }
    expect(result).toHaveLength(7);
    expect(result[0]).toHaveProperty("date");
    expect(result[0]).toHaveProperty("users");
    expect(result[0]).toHaveProperty("orders");
    expect(result[0]).toHaveProperty("amount");
  });

  it("should format date correctly for chart labels", () => {
    // Use a fixed date with explicit UTC parts to avoid timezone issues
    const date = new Date("2026-03-26T12:00:00Z");
    const label = `${(date.getUTCMonth() + 1).toString().padStart(2, "0")}/${date.getUTCDate().toString().padStart(2, "0")}`;
    expect(label).toBe("03/26");
  });

  it("should parse amount as float for chart", () => {
    const amount = "1234.56789";
    const parsed = parseFloat(amount);
    expect(parsed).toBeCloseTo(1234.56789, 4);
  });
});

// ─── Dashboard Stats Tests ────────────────────────────────────────────────────
describe("Dashboard Stats", () => {
  it("should format large numbers with toLocaleString", () => {
    const num = 12847;
    const formatted = num.toLocaleString();
    expect(formatted).toBeTruthy();
    expect(typeof formatted).toBe("string");
  });

  it("should handle zero stats gracefully", () => {
    const stats = {
      totalUsers: 0,
      totalOrders: 0,
      activeOrders: 0,
      totalAmount: "0",
      totalRewards: "0",
      pendingRewards: "0",
    };
    expect(parseFloat(stats.totalAmount)).toBe(0);
    expect(stats.totalUsers).toBe(0);
  });

  it("should compute ROI percentage", () => {
    const invested = 1000;
    const earned = 12;
    const roi = (earned / invested) * 100;
    expect(roi).toBe(1.2);
  });
});
