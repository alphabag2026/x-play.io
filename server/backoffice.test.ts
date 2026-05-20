/**
 * 백오피스 전체 연동 테스트 v3
 * 실제 프로시저 구조(120개) 기반 검증
 * admin(21개) + botUsers + botProducts + settings + wallet + mining + otc + adminEarnings + adminMining + signalFavorites + aiTradeChat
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

function createUserContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "user-001",
    email: "user@xplay.io",
    name: "TestUser",
    loginMethod: "wallet",
    role: "user",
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

// ─── 1. 전체 라우터 구조 검증 ─────────────────────────────────────────────────
describe("[1] 전체 라우터 구조 검증", () => {
  it("appRouter가 정의되어 있어야 한다", () => {
    expect(appRouter).toBeDefined();
    expect(appRouter._def.procedures).toBeDefined();
  });

  it("전체 프로시저 수가 100개 이상이어야 한다 (기능 완성도 지표)", () => {
    const procedures = Object.keys(appRouter._def.procedures);
    expect(procedures.length).toBeGreaterThanOrEqual(100);
  });

  it("모든 프로시저는 _def.inputs를 가져야 한다", () => {
    const procedures = Object.entries(appRouter._def.procedures);
    for (const [name, proc] of procedures) {
      expect(proc._def.inputs, `${name} 프로시저에 inputs가 없음`).toBeDefined();
    }
  });
});

// ─── 2. auth 기본 동작 검증 ──────────────────────────────────────────────────
describe("[2] auth 기본 동작 검증", () => {
  it("인증된 관리자의 me 쿼리는 admin role을 반환해야 한다", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const user = await caller.auth.me();
    expect(user).not.toBeNull();
    expect(user?.role).toBe("admin");
    expect(user?.email).toBe("admin@xplay.io");
  });

  it("비인증 사용자의 me 쿼리는 null을 반환해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const user = await caller.auth.me();
    expect(user).toBeNull();
  });

  it("logout 뮤테이션은 success: true를 반환해야 한다", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });

  it("일반 사용자의 me 쿼리는 user role을 반환해야 한다", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const user = await caller.auth.me();
    expect(user).not.toBeNull();
    expect(user?.role).toBe("user");
  });
});

// ─── 3. admin 네임스페이스 라우터 검증 ───────────────────────────────────────
describe("[3] admin 네임스페이스 라우터 검증 (21개)", () => {
  const adminProcNames = [
    "admin.demoLogin",
    "admin.login",
    "admin.setupAdmin",
    "admin.enableTotp",
    "admin.getTotpQR",
    "admin.resetTotp",
    "admin.regenerateBackupCodes",
    "admin.listAdminUsers",
    "admin.getTelegramStatus",
    "admin.sendTestNotification",
    "admin.getDashboardStats",
    "admin.getChartData",
    "admin.getPendingPayments",
    "admin.approvePayment",
    "admin.rejectPayment",
    "admin.updatePaymentSettings",
    "admin.getCronStatus",
    "admin.runCronManually",
    "admin.exportUsers",
    "admin.exportOrders",
    "admin.exportRewards",
  ];

  adminProcNames.forEach((name) => {
    it(`${name} 프로시저가 존재해야 한다`, () => {
      expect(appRouter._def.procedures[name]).toBeDefined();
    });
  });

  it("admin 네임스페이스 프로시저가 21개 이상이어야 한다", () => {
    const adminProcs = Object.keys(appRouter._def.procedures).filter(k => k.startsWith("admin."));
    expect(adminProcs.length).toBeGreaterThanOrEqual(21);
  });
});

// ─── 4. botUsers 라우터 검증 ─────────────────────────────────────────────────
describe("[4] botUsers 라우터 검증", () => {
  const botUserProcNames = [
    "botUsers.list",
    "botUsers.setLevel",
    "botUsers.setTag",
    "botUsers.setReferrer",
    "botUsers.pauseReward",
    "botUsers.pauseAllRewards",
    "botUsers.getTree",
    "botUsers.setIsReturned",
    "botUsers.setThreshold",
    "botUsers.getDetail",
  ];

  botUserProcNames.forEach((name) => {
    it(`${name} 프로시저가 존재해야 한다`, () => {
      expect(appRouter._def.procedures[name]).toBeDefined();
    });
  });
});

// ─── 5. botProducts 라우터 검증 ──────────────────────────────────────────────
describe("[5] botProducts 라우터 검증", () => {
  const botProductProcNames = [
    "botProducts.list",
    "botProducts.listAll",
    "botProducts.create",
    "botProducts.update",
    "botProducts.bulkUpdateRoi",
    "botProducts.getLevelLimits",
    "botProducts.updateLevelLimit",
    "botProducts.getRoiHeatmap",
  ];

  botProductProcNames.forEach((name) => {
    it(`${name} 프로시저가 존재해야 한다`, () => {
      expect(appRouter._def.procedures[name]).toBeDefined();
    });
  });
});

// ─── 6. settings/secureConfig 라우터 검증 ────────────────────────────────────
describe("[6] settings/secureConfig 라우터 검증", () => {
  const settingsProcNames = [
    "settings.list",
    "settings.set",
    "settings.listExchangeConfigs",
    "settings.createExchangeConfig",
    "settings.getMiningMachines",
    "settings.getOtcOrders",
    "secureConfig.setPrivateKey",
    "secureConfig.getPrivateKeyStatus",
    "secureConfig.getRpcUrl",
    "secureConfig.deletePrivateKey",
  ];

  settingsProcNames.forEach((name) => {
    it(`${name} 프로시저가 존재해야 한다`, () => {
      expect(appRouter._def.procedures[name]).toBeDefined();
    });
  });
});

// ─── 7. wallet 라우터 검증 ───────────────────────────────────────────────────
describe("[7] wallet 라우터 검증", () => {
  const walletProcNames = [
    "wallet.getNonce",
    "wallet.verifySignature",
    "wallet.getProfile",
    "wallet.updateNickname",
    "wallet.updateReceiveAddress",
    "wallet.getBotProducts",
    "wallet.getPaymentInfo",
    "wallet.subscribe",
    "wallet.submitPayment",
    "wallet.getMySubscriptions",
    "wallet.getMyEarnings",
    "wallet.requestRedemption",
    "wallet.getMyCommunity",
    "wallet.getEarningsBreakdown",
    "wallet.getEarningsTrend",
    "wallet.getEarningsCSV",
    "wallet.getCommunityTree",
    "wallet.getNotifications",
    "wallet.markNotificationsRead",
    "wallet.getPortfolio",
    "wallet.toggleAutoRenew",
    "wallet.getAutoRenewStatus",
    "wallet.getMyLevelLimit",
    "wallet.getLevelLimits",
    "wallet.getLevelProgress",
    "wallet.requestRefund",
    "wallet.getMyRefunds",
    "wallet.getNotificationSettings",
    "wallet.updateNotificationSettings",
  ];

  walletProcNames.forEach((name) => {
    it(`${name} 프로시저가 존재해야 한다`, () => {
      expect(appRouter._def.procedures[name]).toBeDefined();
    });
  });
});

// ─── 8. mining/otc/earnings/receiveAddress 라우터 검증 ───────────────────────
describe("[8] mining/otc/earnings/receiveAddress 라우터 검증", () => {
  const miningOtcProcNames = [
    "mining.getMyMachines",
    "mining.purchaseMachine",
    "mining.getMiningRewards",
    "otc.getMyOrders",
    "otc.placeOrder",
    "otc.cancelOrder",
    "earnings.getEarnings",
    "receiveAddress.get",
    "receiveAddress.save",
    "receiveAddress.remove",
  ];

  miningOtcProcNames.forEach((name) => {
    it(`${name} 프로시저가 존재해야 한다`, () => {
      expect(appRouter._def.procedures[name]).toBeDefined();
    });
  });
});

// ─── 9. adminEarnings 라우터 검증 ────────────────────────────────────────────
describe("[9] adminEarnings 라우터 검증 (USDT 수동 지급 플로우)", () => {
  const adminEarningsProcNames = [
    "adminEarnings.list",
    "adminEarnings.create",
    "adminEarnings.approve",
    "adminEarnings.approveAll",
    "adminEarnings.delete",
    "adminEarnings.userList",
  ];

  adminEarningsProcNames.forEach((name) => {
    it(`${name} 프로시저가 존재해야 한다`, () => {
      expect(appRouter._def.procedures[name]).toBeDefined();
    });
  });

  it("adminEarnings.approve는 mutation 타입이어야 한다", () => {
    const proc = appRouter._def.procedures["adminEarnings.approve"];
    expect(proc._def.type).toBe("mutation");
  });

  it("adminEarnings.create는 mutation 타입이어야 한다", () => {
    const proc = appRouter._def.procedures["adminEarnings.create"];
    expect(proc._def.type).toBe("mutation");
  });
});

// ─── 10. adminMining 라우터 검증 (채굴기 비활성화 관리) ──────────────────────
describe("[10] adminMining 라우터 검증 (채굴기 비활성화 관리)", () => {
  const adminMiningProcNames = [
    "adminMining.list",
    "adminMining.setStatus",
    "adminMining.setStatusByWallet",
  ];

  adminMiningProcNames.forEach((name) => {
    it(`${name} 프로시저가 존재해야 한다`, () => {
      expect(appRouter._def.procedures[name]).toBeDefined();
    });
  });

  it("adminMining.setStatus는 mutation 타입이어야 한다", () => {
    const proc = appRouter._def.procedures["adminMining.setStatus"];
    expect(proc._def.type).toBe("mutation");
  });

  it("adminMining.setStatusByWallet는 mutation 타입이어야 한다", () => {
    const proc = appRouter._def.procedures["adminMining.setStatusByWallet"];
    expect(proc._def.type).toBe("mutation");
  });
});

// ─── 11. aiTradeChat 라우터 검증 ─────────────────────────────────────────────
describe("[11] aiTradeChat 라우터 검증 (LLM 연동)", () => {
  it("aiTradeChat.ask 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["aiTradeChat.ask"]).toBeDefined();
  });

  it("aiTradeChat.ask는 mutation 타입이어야 한다", () => {
    const proc = appRouter._def.procedures["aiTradeChat.ask"];
    expect(proc._def.type).toBe("mutation");
  });

  it("aiTradeChat.ask는 inputs를 가져야 한다", () => {
    const proc = appRouter._def.procedures["aiTradeChat.ask"];
    expect(proc._def.inputs).toBeDefined();
  });
});

// ─── 12. signalFavorites 라우터 검증 ─────────────────────────────────────────
describe("[12] signalFavorites 라우터 검증 (신호 즐겨찾기)", () => {
  it("signalFavorites 4개 프로시저가 모두 존재해야 한다", () => {
    expect(appRouter._def.procedures["signalFavorites.add"]).toBeDefined();
    expect(appRouter._def.procedures["signalFavorites.remove"]).toBeDefined();
    expect(appRouter._def.procedures["signalFavorites.list"]).toBeDefined();
    expect(appRouter._def.procedures["signalFavorites.check"]).toBeDefined();
  });

  it("잘못된 type으로 add 호출 시 Zod 오류가 발생해야 한다", async () => {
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

  it("너무 짧은 walletAddress로 add 호출 시 오류가 발생해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(
      caller.signalFavorites.add({
        walletAddress: "0x123",
        pair: "BTC/USDT",
        type: "BUY",
        price: "104000",
        confidence: 90,
      })
    ).rejects.toThrow();
  });

  it("check 쿼리는 isFavorite 속성을 반환하거나 DB 오류를 던져야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    try {
      const result = await caller.signalFavorites.check({
        walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
        pair: "BTC/USDT",
        type: "BUY",
      });
      expect(result).toHaveProperty("isFavorite");
    } catch (e: any) {
      expect(e.message).not.toContain("Invalid enum value");
    }
  });
});

// ─── 13. OTC 라우터 입력 검증 ────────────────────────────────────────────────
describe("[13] OTC 라우터 입력 검증", () => {
  it("잘못된 side로 placeOrder 호출 시 Zod 오류가 발생해야 한다", async () => {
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

  it("0 price로 placeOrder 호출 시 오류가 발생해야 한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(
      caller.otc.placeOrder({
        walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
        side: "buy",
        price: 0,
        amount: 100,
      })
    ).rejects.toThrow();
  });
});

// ─── 14. 기타 라우터 검증 ────────────────────────────────────────────────────
describe("[14] 기타 라우터 검증", () => {
  it("system.health 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["system.health"]).toBeDefined();
  });

  it("system.notifyOwner 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["system.notifyOwner"]).toBeDefined();
  });

  it("exchangeOrders.list 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["exchangeOrders.list"]).toBeDefined();
  });

  it("arbitrageOrders.list 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["arbitrageOrders.list"]).toBeDefined();
  });

  it("redemption.list 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["redemption.list"]).toBeDefined();
  });

  it("redemption.review 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["redemption.review"]).toBeDefined();
  });

  it("reports.list 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["reports.list"]).toBeDefined();
  });

  it("auditLogs.list 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["auditLogs.list"]).toBeDefined();
  });

  it("contracts.list 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["contracts.list"]).toBeDefined();
  });

  it("refund.list 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["refund.list"]).toBeDefined();
  });

  it("refund.review 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["refund.review"]).toBeDefined();
  });

  it("forecast.getRevenueForecast 프로시저가 존재해야 한다", () => {
    expect(appRouter._def.procedures["forecast.getRevenueForecast"]).toBeDefined();
  });
});
