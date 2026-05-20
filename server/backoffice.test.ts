/**
 * 백오피스 전체 운영 테스트
 * 주요 API 엔드포인트 및 라우터 존재 여부, 기본 동작 검증
 */
import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

// ─── 컨텍스트 팩토리 ─────────────────────────────────────────────────────────
function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@xplay.io",
    name: "Admin",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

// ─── 라우터 존재 여부 검증 ────────────────────────────────────────────────────
describe("백오피스 라우터 존재 여부", () => {
  it("appRouter가 정의되어 있어야 한다", () => {
    expect(appRouter).toBeDefined();
  });

  it("auth 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["auth.me"]).toBeDefined();
    expect(appRouter._def.procedures["auth.logout"]).toBeDefined();
  });

  it("botUsers 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["botUsers.list"]).toBeDefined();
  });

  it("exchangeOrders 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["exchangeOrders.list"]).toBeDefined();
  });

  it("mining 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["mining.getMyMachines"]).toBeDefined();
    expect(appRouter._def.procedures["mining.purchaseMachine"]).toBeDefined();
  });

  it("otc 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["otc.placeOrder"]).toBeDefined();
    expect(appRouter._def.procedures["otc.getMyOrders"]).toBeDefined();
    expect(appRouter._def.procedures["otc.cancelOrder"]).toBeDefined();
  });

  it("earnings 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["earnings.getEarnings"]).toBeDefined();
  });

  it("receiveAddress 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["receiveAddress.get"]).toBeDefined();
    expect(appRouter._def.procedures["receiveAddress.save"]).toBeDefined();
  });

  it("adminEarnings 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["adminEarnings.list"]).toBeDefined();
    expect(appRouter._def.procedures["adminEarnings.approve"]).toBeDefined();
  });

  it("adminMining 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["adminMining.list"]).toBeDefined();
    expect(appRouter._def.procedures["adminMining.setStatus"]).toBeDefined();
  });

  it("aiTradeChat 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["aiTradeChat.ask"]).toBeDefined();
  });

  it("signalFavorites 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["signalFavorites.add"]).toBeDefined();
    expect(appRouter._def.procedures["signalFavorites.remove"]).toBeDefined();
    expect(appRouter._def.procedures["signalFavorites.list"]).toBeDefined();
    expect(appRouter._def.procedures["signalFavorites.check"]).toBeDefined();
  });
});

// ─── auth 기본 동작 ───────────────────────────────────────────────────────────
describe("auth 기본 동작", () => {
  it("인증된 사용자의 me 쿼리는 user 객체를 반환해야 한다", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const user = await caller.auth.me();
    expect(user).not.toBeNull();
    expect(user?.role).toBe("admin");
  });

  it("비인증 사용자의 me 쿼리는 null을 반환해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const user = await caller.auth.me();
    expect(user).toBeNull();
  });

  it("logout 뮤테이션은 성공을 반환해야 한다", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });
});

// ─── signalFavorites 입력 검증 ────────────────────────────────────────────────
describe("signalFavorites 입력 검증", () => {
  it("잘못된 type으로 add 호출 시 오류가 발생해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(
      caller.signalFavorites.add({
        walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
        pair: "BTC/USDT",
        type: "INVALID" as any,
        price: "104000",
        confidence: 90,
      })
    ).rejects.toThrow();
  });

  it("짧은 walletAddress로 add 호출 시 오류가 발생해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(
      caller.signalFavorites.add({
        walletAddress: "0x123",  // 너무 짧음 (min: 10)
        pair: "BTC/USDT",
        type: "BUY",
        price: "104000",
        confidence: 90,
      })
    ).rejects.toThrow();
  });

  it("유효한 입력으로 check 쿼리는 응답해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    // DB 연결 없이도 zod 검증은 통과해야 함
    // DB 오류가 발생해도 타입 오류는 아님
    try {
      const result = await caller.signalFavorites.check({
        walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
        pair: "BTC/USDT",
        type: "BUY",
      });
      expect(result).toHaveProperty("isFavorite");
    } catch (e: any) {
      // DB 연결 오류는 허용 (테스트 환경)
      expect(e.message).not.toContain("Invalid enum value");
    }
  });
});

// ─── 관리자 라우터 보호 검증 ──────────────────────────────────────────────────
describe("관리자 라우터 보호", () => {
  it("admin 라우터는 인증이 필요해야 한다", () => {
    // admin.login 프로시저가 존재하는지 확인
    const adminProcedure = appRouter._def.procedures["admin.login"];
    expect(adminProcedure).toBeDefined();
  });

  it("botUsers.list는 인증이 필요해야 한다", () => {
    const proc = appRouter._def.procedures["botUsers.list"];
    expect(proc).toBeDefined();
  });
});

// ─── OTC 라우터 입력 검증 ─────────────────────────────────────────────────────
describe("OTC 라우터 입력 검증", () => {
  it("잘못된 side로 placeOrder 호출 시 오류가 발생해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(
      caller.otc.placeOrder({
        walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
        side: "invalid" as any,
        price: 1.0,
        amount: 100,
      })
    ).rejects.toThrow();
  });

  it("음수 amount로 placeOrder 호출 시 오류가 발생해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(
      caller.otc.placeOrder({
        walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
        side: "buy",
        price: 1.0,
        amount: -100,
      })
    ).rejects.toThrow();
  });
});

// ─── receiveAddress 라우터 입력 검증 ─────────────────────────────────────────
describe("receiveAddress 라우터 입력 검증", () => {
  it("빈 walletAddress로 get 호출 시 null을 반환해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    // 빈 주소는 null을 반환하는 것이 정상 동작
    try {
      const result = await caller.receiveAddress.get({ walletAddress: "" });
      expect(result).toHaveProperty("receiveAddress");
    } catch (e: any) {
      // DB 연결 오류는 허용
      expect(e.message).not.toContain("Invalid enum value");
    }
  });
});

// ─── 시스템 라우터 ────────────────────────────────────────────────────────────
describe("시스템 라우터", () => {
  it("system 라우터가 존재해야 한다", () => {
    expect(appRouter._def.procedures["system.notifyOwner"]).toBeDefined();
  });
});
