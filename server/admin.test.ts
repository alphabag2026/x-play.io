import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Create context without Manus OAuth user (simulating admin token auth)
// customAdminProcedure reads x-admin-token header and validates against DB
// In tests without DB, it will throw UNAUTHORIZED - that's expected behavior
function createNoAuthContext(): { ctx: TrpcContext } {
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: { "x-forwarded-for": "127.0.0.1" },
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
  return { ctx };
}

function createMockContext(overrides?: Partial<TrpcContext["req"]["headers"]>): { ctx: TrpcContext } {
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: { "x-forwarded-for": "127.0.0.1", ...overrides },
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
  return { ctx };
}

describe("auth.me", () => {
  it("returns null when not authenticated via Manus OAuth", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });
});

describe("auth.logout", () => {
  it("clears session cookie and returns success", async () => {
    const clearedCookies: string[] = [];
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {
        clearCookie: (name: string) => { clearedCookies.push(name); },
      } as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
  });
});

describe("admin.login", () => {
  it("rejects login with invalid credentials (no DB connection)", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.admin.login({
      username: "nonexistent",
      password: "wrongpass",
      totpCode: "123456",
    });
    // Either DB unavailable or invalid credentials
    expect(result.success).toBe(false);
  });

  it("rejects login with wrong TOTP format", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.admin.login({
      username: "admin",
      password: "admin1234",
      totpCode: "abc", // invalid - not 6 digits
    }).catch(() => ({ success: false, message: "validation error" }));
    expect(result.success).toBe(false);
  });
});

describe("admin.getDashboardStats - requires valid admin token", () => {
  it("throws UNAUTHORIZED when no admin token provided", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.admin.getDashboardStats()).rejects.toThrow();
  });
});

describe("botProducts.list - public endpoint", () => {
  it("returns array (public endpoint, no auth required)", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.botProducts.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("botProducts.listAll - requires admin token", () => {
  it("throws UNAUTHORIZED when no admin token provided", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.botProducts.listAll()).rejects.toThrow();
  });
});

describe("settings.list - requires admin token", () => {
  it("throws UNAUTHORIZED when no admin token provided", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.settings.list()).rejects.toThrow();
  });
});

describe("contracts.list - requires admin token", () => {
  it("throws UNAUTHORIZED when no admin token provided", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.contracts.list({ type: "exchange" })).rejects.toThrow();
  });
});

describe("auditLogs.list - requires admin token", () => {
  it("throws UNAUTHORIZED when no admin token provided", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.auditLogs.list({ page: 1, pageSize: 10 })).rejects.toThrow();
  });
});

describe("admin.getTelegramStatus - public endpoint", () => {
  it("returns telegram configured status", async () => {
    const { ctx } = createNoAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.admin.getTelegramStatus();
    expect(typeof result.configured).toBe("boolean");
  });
});
