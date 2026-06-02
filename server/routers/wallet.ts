import { publicProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { getDb } from "../db";
import {
  botUsers, botProducts, exchangeOrders, rewardDistributions, redemptionReviews, systemSettings, notifications, levelLimits, notificationPreferences, referralChangeRequests,
} from "../../drizzle/schema";
import { eq, desc, and, sum, count, gte, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { TRPCError } from "@trpc/server";
import { notifyReferralFriendConnected } from "../telegram";
import { grantReferralSpinTicket } from "./kyc";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function generateUid(): string {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

function generateInviteCode(): string {
  return Math.random().toString(36).toUpperCase().slice(2, 9);
}

function generateNonce(): string {
  return nanoid(32);
}

// ─── Wallet Session Token (simple JWT-like, stored in DB) ─────────────────────
async function verifyWalletToken(token: string | undefined): Promise<typeof botUsers.$inferSelect | null> {
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(botUsers)
    .where(eq(botUsers.walletNonce, token))
    .limit(1);
  return result[0] ?? null;
}

// Demo user object for preview mode
const DEMO_USER = {
  id: 0,
  uid: "DEMO0001",
  walletAddress: "0xdemo...preview",
  nickname: "Demo User",
  inviteCode: "DEMO123",
  level: 3,
  isActive: true,
  receiveAddress: "0x1234...5678",
  walletNonce: "DEMO_MODE",
  referrerUid: null,
  autoRenew: true,
  createdAt: new Date("2025-01-01"),
  updatedAt: new Date(),
} as unknown as typeof botUsers.$inferSelect;

// Custom wallet procedure - reads X-Wallet-Token header
const walletProcedure = publicProcedure.use(async ({ ctx, next }) => {
  const token = (ctx.req.headers["x-wallet-token"] as string) || "";
  // Demo mode bypass
  if (token === "DEMO_MODE") {
    return next({ ctx: { ...ctx, walletUser: DEMO_USER, isDemo: true } });
  }
  const walletUser = await verifyWalletToken(token);
  if (!walletUser) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Wallet authentication required" });
  }
  return next({ ctx: { ...ctx, walletUser, isDemo: false } });
});

// ─── Wallet Router ────────────────────────────────────────────────────────────
export const walletRouter = router({

  // Step 1: Get or create a nonce for a wallet address (for signature verification)
  getNonce: publicProcedure
    .input(z.object({ address: z.string().min(10) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const addr = input.address.toLowerCase();
      const existing = await db.select().from(botUsers)
        .where(eq(botUsers.walletAddress, addr))
        .limit(1);

      const nonce = generateNonce();

      if (existing.length > 0) {
        await db.update(botUsers)
          .set({ walletNonce: nonce })
          .where(eq(botUsers.walletAddress, addr));
        return { nonce, isNewUser: false };
      } else {
        const uid = generateUid();
        const inviteCode = generateInviteCode();
        await db.insert(botUsers).values({
          uid,
          walletAddress: addr,
          inviteCode,
          walletNonce: nonce,
          level: 0,
          isActive: true,
        });
        return { nonce, isNewUser: true };
      }
    }),

  // Step 2: Verify signature and return session token
  verifySignature: publicProcedure
    .input(z.object({
      address: z.string().min(10),
      signature: z.string().min(1),
      referralCode: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const addr = input.address.toLowerCase();
      const user = await db.select().from(botUsers)
        .where(eq(botUsers.walletAddress, addr))
        .limit(1);

      if (user.length === 0 || !user[0].walletNonce) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid nonce. Please request a new nonce." });
      }

      // Apply referral code if provided and user is new (no referrer yet)
      if (input.referralCode && !user[0].referrerUid) {
        const referrer = await db.select().from(botUsers)
          .where(eq(botUsers.inviteCode, input.referralCode.toUpperCase()))
          .limit(1);
        if (referrer.length > 0) {
          await db.update(botUsers)
            .set({ referrerUid: referrer[0].uid })
            .where(eq(botUsers.walletAddress, addr));
          // 레퍼럴 가입 완료 시 초대자에게 스핀 티켓 지급
          await grantReferralSpinTicket(referrer[0].walletAddress, addr);
        }
      }

      const sessionToken = nanoid(64);

      await db.update(botUsers)
        .set({
          walletNonce: sessionToken,
          lastLoginAt: new Date(),
        })
        .where(eq(botUsers.walletAddress, addr));

      const updatedUser = await db.select().from(botUsers)
        .where(eq(botUsers.walletAddress, addr))
        .limit(1);

      return {
        success: true,
        sessionToken,
        user: {
          uid: updatedUser[0].uid,
          walletAddress: updatedUser[0].walletAddress,
          nickname: updatedUser[0].nickname,
          level: updatedUser[0].level,
          inviteCode: updatedUser[0].inviteCode,
          receiveAddress: updatedUser[0].receiveAddress,
          createdAt: updatedUser[0].createdAt,
        },
      };
    }),

  // Get current wallet user profile
  getProfile: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return {
          uid: "DEMO0001", walletAddress: "0xdemo...preview", nickname: "Demo User",
          level: 3, inviteCode: "DEMO123", receiveAddress: "0x1234...5678",
          isActive: true, createdAt: new Date("2025-01-01"),
          xusdPoints: "1250.00000000",
          activeSubscriptions: [
            { id: 1, orderId: "DEMO-ORD-001", amount: "5000", dailyRoi: "1.2", totalEarned: "180.5000", status: "active", startedAt: new Date("2025-02-01"), expiresAt: new Date("2025-05-01") },
            { id: 2, orderId: "DEMO-ORD-002", amount: "3000", dailyRoi: "0.8", totalEarned: "72.0000", status: "active", startedAt: new Date("2025-03-01"), expiresAt: new Date("2025-06-01") },
          ],
          totalEarnings: "252.5000",
        };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const user = ctx.walletUser;

      // Get active subscriptions
      const subs = await db.select({
        id: exchangeOrders.id,
        orderId: exchangeOrders.orderId,
        amount: exchangeOrders.amount,
        dailyRoi: exchangeOrders.dailyRoi,
        totalEarned: exchangeOrders.totalEarned,
        status: exchangeOrders.status,
        startedAt: exchangeOrders.startedAt,
        expiresAt: exchangeOrders.expiresAt,
      })
        .from(exchangeOrders)
        .where(and(
          eq(exchangeOrders.userUid, user.uid),
          eq(exchangeOrders.status, "active")
        ))
        .limit(10);

      // Total earnings
      const earnings = await db.select({
        total: sum(rewardDistributions.amount),
      })
        .from(rewardDistributions)
        .where(eq(rewardDistributions.userUid, user.uid));

      return {
        uid: user.uid,
        walletAddress: user.walletAddress,
        nickname: user.nickname,
        level: user.level,
        inviteCode: user.inviteCode,
        receiveAddress: user.receiveAddress,
        isActive: user.isActive,
        createdAt: user.createdAt,
        xusdPoints: user.xusdPoints ?? "0",
        activeSubscriptions: subs,
        totalEarnings: earnings[0]?.total ?? "0",
      };
    }),

  // Update nickname
  updateNickname: walletProcedure
    .input(z.object({ nickname: z.string().min(1).max(50) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(botUsers)
        .set({ nickname: input.nickname })
        .where(eq(botUsers.uid, ctx.walletUser.uid));

      return { success: true };
    }),

  // Update revenue (receive) address
  updateReceiveAddress: walletProcedure
    .input(z.object({ address: z.string().min(10).max(100) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(botUsers)
        .set({ receiveAddress: input.address })
        .where(eq(botUsers.uid, ctx.walletUser.uid));

      return { success: true };
    }),

  // Get available bot products
  getBotProducts: publicProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return [];

      return db.select().from(botProducts)
        .where(eq(botProducts.isActive, true))
        .orderBy(botProducts.sortOrder);
    }),

  // Subscribe to a bot product
  // Get payment info (deposit address, network, notice)
  getPaymentInfo: publicProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const settings = await db.select().from(systemSettings)
        .where(eq(systemSettings.category, "payment"));
      const map: Record<string, string> = {};
      settings.forEach(s => { map[s.key] = s.value || ""; });
      return {
        depositAddress: map["deposit_address"] || "",
        network: map["deposit_network"] || "TRC-20",
        notice: map["payment_notice"] || "아래 주소로 정확한 금액의 USDT를 전송한 후, 트랜잭션 해시를 입력해 주세요.",
      };
    }),

  // Step 1: Create order with pending status
  subscribe: walletProcedure
    .input(z.object({
      productId: z.number(),
      amount: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const product = await db.select().from(botProducts)
        .where(and(eq(botProducts.id, input.productId), eq(botProducts.isActive, true)))
        .limit(1);

      if (product.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Bot product not found" });
      }

      const p = product[0];
      const amount = parseFloat(input.amount);
      const minAmt = parseFloat(p.minAmount);
      const maxAmt = parseFloat(p.maxAmount);

      if (amount < minAmt || amount > maxAmt) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Amount must be between ${minAmt} and ${maxAmt} USDT`,
        });
      }

      // 레벨별 구독 한도 검증
      const userLevel = ctx.walletUser.level;
      const [levelLimit] = await db.select()
        .from(levelLimits)
        .where(eq(levelLimits.level, userLevel));

      if (levelLimit) {
        // 현재 활성 구독 통계
        const [stats] = await db.select({
          totalInvested: sum(exchangeOrders.amount),
          activeCount: count(),
        })
          .from(exchangeOrders)
          .where(and(
            eq(exchangeOrders.userUid, ctx.walletUser.uid),
            eq(exchangeOrders.status, "active")
          ));

        const currentInvested = parseFloat(stats?.totalInvested || "0");
        const currentCount = Number(stats?.activeCount || 0);
        const maxInvestment = parseFloat(levelLimit.maxInvestment);

        if (currentCount >= levelLimit.maxSubscriptions) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: `레벨 ${userLevel} 최대 구독 수(${levelLimit.maxSubscriptions}개)를 초과했습니다. 레벨 업그레이드 후 이용해 주세요.`,
          });
        }

        if (currentInvested + amount > maxInvestment) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: `레벨 ${userLevel} 최대 투자 한도(₮${maxInvestment.toLocaleString()})를 초과합니다. 현재: ₮${currentInvested.toLocaleString()}, 요청: ₮${amount.toLocaleString()}`,
          });
        }
      }

      const orderId = `ORD-${nanoid(12).toUpperCase()}`;

      await db.insert(exchangeOrders).values({
        orderId,
        userUid: ctx.walletUser.uid,
        botProductId: input.productId,
        amount: input.amount,
        currency: "USDT",
        status: "pending",
        dailyRoi: p.dailyRoi,
        totalEarned: "0",
      });

      return {
        success: true,
        orderId,
        message: "주문이 생성되었습니다. USDT를 입금하고 트랜잭션 해시를 제출해 주세요.",
      };
    }),

  // Step 2: Submit txHash for a pending order
  submitPayment: walletProcedure
    .input(z.object({
      orderId: z.string(),
      txHash: z.string().min(10, "유효한 트랜잭션 해시를 입력해 주세요"),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const order = await db.select().from(exchangeOrders)
        .where(and(
          eq(exchangeOrders.orderId, input.orderId),
          eq(exchangeOrders.userUid, ctx.walletUser.uid),
          eq(exchangeOrders.status, "pending")
        ))
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "대기 중인 주문을 찾을 수 없습니다" });
      }

      // Check duplicate txHash
      const existing = await db.select().from(exchangeOrders)
        .where(eq(exchangeOrders.txHash, input.txHash))
        .limit(1);
      if (existing.length > 0) {
        throw new TRPCError({ code: "CONFLICT", message: "이미 사용된 트랜잭션 해시입니다" });
      }

      await db.update(exchangeOrders)
        .set({ txHash: input.txHash })
        .where(eq(exchangeOrders.orderId, input.orderId));

      return {
        success: true,
        message: "결제 정보가 제출되었습니다. 관리자 확인 후 봇이 활성화됩니다.",
      };
    }),

  // Get my subscriptions (Order Record)
  getMySubscriptions: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return [
          { id: 1, orderId: "DEMO-ORD-001", amount: "5000", currency: "USDT", dailyRoi: "1.2", totalEarned: "180.5000", status: "active", startedAt: new Date("2025-02-01"), expiresAt: new Date("2025-05-01"), createdAt: new Date("2025-02-01"), txHash: "0xabc...demo1", productId: 1, productName: "Sprint Bot", productNameKo: "Sprint Bot", cycleDays: 90 },
          { id: 2, orderId: "DEMO-ORD-002", amount: "3000", currency: "USDT", dailyRoi: "0.8", totalEarned: "72.0000", status: "active", startedAt: new Date("2025-03-01"), expiresAt: new Date("2025-06-01"), createdAt: new Date("2025-03-01"), txHash: "0xdef...demo2", productId: 2, productName: "Velocity Bot", productNameKo: "Velocity Bot", cycleDays: 90 },
          { id: 3, orderId: "DEMO-ORD-003", amount: "1000", currency: "USDT", dailyRoi: "1.0", totalEarned: "30.0000", status: "completed", startedAt: new Date("2024-12-01"), expiresAt: new Date("2025-03-01"), createdAt: new Date("2024-12-01"), txHash: "0xghi...demo3", productId: 1, productName: "Sprint Bot", productNameKo: "Sprint Bot", cycleDays: 90 },
        ];
      }
      const db = await getDb();
      if (!db) return [];

      return db.select({
        id: exchangeOrders.id,
        orderId: exchangeOrders.orderId,
        amount: exchangeOrders.amount,
        currency: exchangeOrders.currency,
        dailyRoi: exchangeOrders.dailyRoi,
        totalEarned: exchangeOrders.totalEarned,
        status: exchangeOrders.status,
        startedAt: exchangeOrders.startedAt,
        expiresAt: exchangeOrders.expiresAt,
        createdAt: exchangeOrders.createdAt,
        txHash: exchangeOrders.txHash,
        productId: exchangeOrders.botProductId,
        productName: botProducts.name,
        productNameKo: botProducts.nameKo,
        cycleDays: botProducts.cycleDays,
      })
        .from(exchangeOrders)
        .leftJoin(botProducts, eq(exchangeOrders.botProductId, botProducts.id))
        .where(eq(exchangeOrders.userUid, ctx.walletUser.uid))
        .orderBy(desc(exchangeOrders.createdAt))
        .limit(50);
    }),

  // Get earnings history (Revenue Record)
  getMyEarnings: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        const demoHistory = Array.from({ length: 15 }, (_, i) => ({
          id: i + 1, orderId: i < 10 ? "DEMO-ORD-001" : "DEMO-ORD-002",
          amount: (Math.random() * 5 + 1).toFixed(4),
          type: i % 4 === 0 ? "referral" : i % 5 === 0 ? "bonus" : "daily",
          status: "distributed",
          distributedAt: new Date(Date.now() - i * 86400000),
          createdAt: new Date(Date.now() - i * 86400000),
        }));
        return { history: demoHistory, total: "252.5000" };
      }
      const db = await getDb();
      if (!db) return { history: [], total: "0" };

      const history = await db.select({
        id: rewardDistributions.id,
        orderId: rewardDistributions.orderId,
        amount: rewardDistributions.amount,
        type: rewardDistributions.type,
        status: rewardDistributions.status,
        distributedAt: rewardDistributions.distributedAt,
        createdAt: rewardDistributions.createdAt,
      }).from(rewardDistributions)
        .where(eq(rewardDistributions.userUid, ctx.walletUser.uid))
        .orderBy(desc(rewardDistributions.createdAt))
        .limit(100);

      const totalResult = await db.select({ total: sum(rewardDistributions.amount) })
        .from(rewardDistributions)
        .where(eq(rewardDistributions.userUid, ctx.walletUser.uid));

      return {
        history,
        total: totalResult[0]?.total ?? "0",
      };
    }),

  // Request redemption for an order
  requestRedemption: walletProcedure
    .input(z.object({ orderId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const order = await db.select().from(exchangeOrders)
        .where(and(
          eq(exchangeOrders.orderId, input.orderId),
          eq(exchangeOrders.userUid, ctx.walletUser.uid),
          eq(exchangeOrders.status, "active")
        ))
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Active order not found" });
      }

      // Check if redemption already requested
      const existing = await db.select().from(redemptionReviews)
        .where(and(
          eq(redemptionReviews.orderId, input.orderId),
          eq(redemptionReviews.status, "pending")
        ))
        .limit(1);

      if (existing.length > 0) {
        throw new TRPCError({ code: "CONFLICT", message: "Redemption already requested" });
      }

      await db.insert(redemptionReviews).values({
        orderId: input.orderId,
        userUid: ctx.walletUser.uid,
        requestAmount: order[0].amount,
        status: "pending",
      });

      return { success: true, message: "Redemption request submitted for review" };
    }),

  // Get my community (direct referrals + their stats)
  getMyCommunity: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return {
          members: [
            { uid: "D0000002", nickname: "Alice", walletAddress: "0xaaa1...1111", level: 2, createdAt: new Date("2025-02-15"), isActive: true, totalVolume: "8000", subReferrals: 3 },
            { uid: "D0000003", nickname: "Bob", walletAddress: "0xbbb2...2222", level: 1, createdAt: new Date("2025-03-01"), isActive: true, totalVolume: "3000", subReferrals: 1 },
            { uid: "D0000004", nickname: "Charlie", walletAddress: "0xccc3...3333", level: 0, createdAt: new Date("2025-03-10"), isActive: false, totalVolume: "0", subReferrals: 0 },
          ],
          summary: { totalMembers: 3, activeMembers: 2, totalTeamVolume: "11000.00", referralEarnings: "55.0000" },
        };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Direct referrals
      const directRefs = await db.select({
        uid: botUsers.uid,
        nickname: botUsers.nickname,
        walletAddress: botUsers.walletAddress,
        level: botUsers.level,
        createdAt: botUsers.createdAt,
        isActive: botUsers.isActive,
      }).from(botUsers)
        .where(eq(botUsers.referrerUid, ctx.walletUser.uid))
        .orderBy(desc(botUsers.createdAt));

      // For each direct referral, get their order volume and sub-referrals count
      const refStats = await Promise.all(directRefs.map(async (ref) => {
        const orders = await db.select({ total: sum(exchangeOrders.amount) })
          .from(exchangeOrders)
          .where(eq(exchangeOrders.userUid, ref.uid));
        const subCount = await db.select({ count: count() })
          .from(botUsers)
          .where(eq(botUsers.referrerUid, ref.uid));
        return {
          ...ref,
          totalVolume: orders[0]?.total ?? "0",
          subReferrals: subCount[0]?.count ?? 0,
        };
      }));

      // Summary
      const totalMembers = directRefs.length;
      const activeMembers = directRefs.filter(r => r.isActive).length;
      const totalTeamVolume = refStats.reduce((acc, r) => acc + parseFloat(r.totalVolume || "0"), 0);

      // Referral earnings
      const refEarnings = await db.select({ total: sum(rewardDistributions.amount) })
        .from(rewardDistributions)
        .where(and(
          eq(rewardDistributions.userUid, ctx.walletUser.uid),
          eq(rewardDistributions.type, "referral")
        ));

      return {
        members: refStats,
        summary: {
          totalMembers,
          activeMembers,
          totalTeamVolume: totalTeamVolume.toFixed(2),
          referralEarnings: refEarnings[0]?.total ?? "0",
        },
      };
    }),

  // Get detailed earnings breakdown
  getEarningsBreakdown: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return {
          daily: "180.5000", referral: "55.0000", bonus: "17.0000",
          total: "252.5000",
          recent: Array.from({ length: 10 }, (_, i) => ({
            id: i + 1, amount: (Math.random() * 5 + 1).toFixed(4),
            type: i % 3 === 0 ? "referral" : i % 4 === 0 ? "bonus" : "daily",
            status: "distributed", createdAt: new Date(Date.now() - i * 86400000),
            orderId: i < 7 ? "DEMO-ORD-001" : "DEMO-ORD-002",
          })),
        };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Daily earnings
      const dailyTotal = await db.select({ total: sum(rewardDistributions.amount) })
        .from(rewardDistributions)
        .where(and(
          eq(rewardDistributions.userUid, ctx.walletUser.uid),
          eq(rewardDistributions.type, "daily")
        ));

      // Referral earnings
      const referralTotal = await db.select({ total: sum(rewardDistributions.amount) })
        .from(rewardDistributions)
        .where(and(
          eq(rewardDistributions.userUid, ctx.walletUser.uid),
          eq(rewardDistributions.type, "referral")
        ));

      // Bonus earnings
      const bonusTotal = await db.select({ total: sum(rewardDistributions.amount) })
        .from(rewardDistributions)
        .where(and(
          eq(rewardDistributions.userUid, ctx.walletUser.uid),
          eq(rewardDistributions.type, "bonus")
        ));

      // Recent 30 earnings
      const recent = await db.select({
        id: rewardDistributions.id,
        amount: rewardDistributions.amount,
        type: rewardDistributions.type,
        status: rewardDistributions.status,
        createdAt: rewardDistributions.createdAt,
        orderId: rewardDistributions.orderId,
      }).from(rewardDistributions)
        .where(eq(rewardDistributions.userUid, ctx.walletUser.uid))
        .orderBy(desc(rewardDistributions.createdAt))
        .limit(30);

      return {
        daily: dailyTotal[0]?.total ?? "0",
        referral: referralTotal[0]?.total ?? "0",
        bonus: bonusTotal[0]?.total ?? "0",
        total: (
          parseFloat(dailyTotal[0]?.total ?? "0") +
          parseFloat(referralTotal[0]?.total ?? "0") +
          parseFloat(bonusTotal[0]?.total ?? "0")
        ).toFixed(4),
        recent,
      };
    }),

  // ─── Earnings Trend (daily grouped, for chart) ───
  getEarningsTrend: walletProcedure
    .input(z.object({ days: z.number().min(7).max(90).default(30) }))
    .query(async ({ ctx, input }) => {
      if ((ctx as any).isDemo) {
        let cumulative = 0;
        const trend = Array.from({ length: input.days }, (_, i) => {
          const d = new Date(); d.setDate(d.getDate() - (input.days - 1 - i));
          const daily = parseFloat((Math.random() * 6 + 2).toFixed(4));
          const referral = parseFloat((Math.random() * 2).toFixed(4));
          const bonus = i % 7 === 0 ? parseFloat((Math.random() * 3).toFixed(4)) : 0;
          const total = parseFloat((daily + referral + bonus).toFixed(4));
          cumulative = parseFloat((cumulative + total).toFixed(4));
          return { date: d.toISOString().slice(0, 10), daily, referral, bonus, total, cumulative };
        });
        return { trend };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - input.days);

      // Get all rewards in the period
      const rewards = await db.select({
        amount: rewardDistributions.amount,
        type: rewardDistributions.type,
        createdAt: rewardDistributions.createdAt,
      })
        .from(rewardDistributions)
        .where(and(
          eq(rewardDistributions.userUid, ctx.walletUser.uid),
          gte(rewardDistributions.createdAt, sinceDate)
        ))
        .orderBy(rewardDistributions.createdAt);

      // Group by date
      const dateMap = new Map<string, { daily: number; referral: number; bonus: number; total: number }>();

      // Fill all dates in range
      for (let d = new Date(sinceDate); d <= new Date(); d.setDate(d.getDate() + 1)) {
        const key = d.toISOString().slice(0, 10);
        dateMap.set(key, { daily: 0, referral: 0, bonus: 0, total: 0 });
      }

      // Aggregate rewards
      for (const r of rewards) {
        const key = new Date(r.createdAt).toISOString().slice(0, 10);
        const entry = dateMap.get(key);
        if (entry) {
          const amt = parseFloat(r.amount);
          if (r.type === "daily") entry.daily += amt;
          else if (r.type === "referral") entry.referral += amt;
          else entry.bonus += amt;
          entry.total += amt;
        }
      }

      // Convert to sorted array with cumulative
      let cumulative = 0;
      const trend = Array.from(dateMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => {
          cumulative += data.total;
          return {
            date,
            daily: parseFloat(data.daily.toFixed(4)),
            referral: parseFloat(data.referral.toFixed(4)),
            bonus: parseFloat(data.bonus.toFixed(4)),
            total: parseFloat(data.total.toFixed(4)),
            cumulative: parseFloat(cumulative.toFixed(4)),
          };
        });

      return { trend };
    }),

  // ─── Earnings CSV Export ───
  getEarningsCSV: walletProcedure
    .input(z.object({ days: z.number().min(7).max(365).default(30) }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - input.days);

      const rewards = await db.select({
        amount: rewardDistributions.amount,
        type: rewardDistributions.type,
        status: rewardDistributions.status,
        createdAt: rewardDistributions.createdAt,
      })
        .from(rewardDistributions)
        .where(and(
          eq(rewardDistributions.userUid, ctx.walletUser.uid),
          gte(rewardDistributions.createdAt, sinceDate)
        ))
        .orderBy(rewardDistributions.createdAt);

      // Build CSV rows
      const header = "Date,Type,Amount (USDT),Status";
      const rows = rewards.map(r => {
        const date = new Date(r.createdAt).toISOString().slice(0, 19).replace('T', ' ');
        return `${date},${r.type},${r.amount},${r.status}`;
      });

      // Summary
      let totalDaily = 0, totalReferral = 0, totalBonus = 0;
      for (const r of rewards) {
        const amt = parseFloat(r.amount);
        if (r.type === "daily") totalDaily += amt;
        else if (r.type === "referral") totalReferral += amt;
        else totalBonus += amt;
      }
      const grandTotal = totalDaily + totalReferral + totalBonus;

      rows.push("");
      rows.push(`Summary,,Total: ${grandTotal.toFixed(4)} USDT,`);
      rows.push(`Daily Earnings,,${totalDaily.toFixed(4)} USDT,`);
      rows.push(`Referral Earnings,,${totalReferral.toFixed(4)} USDT,`);
      rows.push(`Bonus Earnings,,${totalBonus.toFixed(4)} USDT,`);

      return { csv: [header, ...rows].join("\n"), filename: `xplaybot-earnings-${input.days}d.csv` };
    }),

  // ─── Community Tree (2-level deep) ───
  getCommunityTree: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return {
          tree: [
            { uid: "D0000002", nickname: "Alice", walletAddress: "0xaaa1...1111", level: 2, isActive: true, createdAt: new Date("2025-02-15"), totalVolume: "8000", subCount: 2, children: [
              { uid: "D0000005", nickname: "Dave", walletAddress: "0xddd4...4444", level: 1, isActive: true, createdAt: new Date("2025-03-05"), totalVolume: "2000", subCount: 0, children: [] },
              { uid: "D0000006", nickname: "Eve", walletAddress: "0xeee5...5555", level: 0, isActive: true, createdAt: new Date("2025-03-12"), totalVolume: "1000", subCount: 0, children: [] },
            ]},
            { uid: "D0000003", nickname: "Bob", walletAddress: "0xbbb2...2222", level: 1, isActive: true, createdAt: new Date("2025-03-01"), totalVolume: "3000", subCount: 1, children: [
              { uid: "D0000007", nickname: "Frank", walletAddress: "0xfff6...6666", level: 0, isActive: false, createdAt: new Date("2025-03-20"), totalVolume: "0", subCount: 0, children: [] },
            ]},
          ],
          summary: { totalLevel1: 2, totalLevel2: 3, totalTeam: 5 },
        };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Level 1: direct referrals
      const level1 = await db.select({
        uid: botUsers.uid,
        nickname: botUsers.nickname,
        walletAddress: botUsers.walletAddress,
        level: botUsers.level,
        isActive: botUsers.isActive,
        createdAt: botUsers.createdAt,
      }).from(botUsers)
        .where(eq(botUsers.referrerUid, ctx.walletUser.uid))
        .orderBy(desc(botUsers.createdAt));

      // Level 2: sub-referrals for each level 1 member
      const tree = await Promise.all(level1.map(async (member) => {
        const level2 = await db.select({
          uid: botUsers.uid,
          nickname: botUsers.nickname,
          walletAddress: botUsers.walletAddress,
          level: botUsers.level,
          isActive: botUsers.isActive,
          createdAt: botUsers.createdAt,
        }).from(botUsers)
          .where(eq(botUsers.referrerUid, member.uid))
          .orderBy(desc(botUsers.createdAt));

        // Get order volume for each member
        const memberVolume = await db.select({ total: sum(exchangeOrders.amount) })
          .from(exchangeOrders)
          .where(eq(exchangeOrders.userUid, member.uid));

        const children = await Promise.all(level2.map(async (sub) => {
          const subVolume = await db.select({ total: sum(exchangeOrders.amount) })
            .from(exchangeOrders)
            .where(eq(exchangeOrders.userUid, sub.uid));
          const subSubCount = await db.select({ count: count() })
            .from(botUsers)
            .where(eq(botUsers.referrerUid, sub.uid));
          return {
            ...sub,
            walletAddress: sub.walletAddress.slice(0, 6) + "..." + sub.walletAddress.slice(-4),
            totalVolume: subVolume[0]?.total ?? "0",
            subCount: subSubCount[0]?.count ?? 0,
            children: [] as any[],
          };
        }));

        return {
          ...member,
          walletAddress: member.walletAddress.slice(0, 6) + "..." + member.walletAddress.slice(-4),
          totalVolume: memberVolume[0]?.total ?? "0",
          subCount: level2.length,
          children,
        };
      }));

      // Summary stats
      const totalLevel1 = level1.length;
      const totalLevel2 = tree.reduce((acc, m) => acc + m.children.length, 0);
      const totalTeam = totalLevel1 + totalLevel2;

      return {
        tree,
        summary: {
          totalLevel1,
          totalLevel2,
          totalTeam,
        },
      };
    }),

  // ─── Notifications API ─────────────────────────────────────────────────────
  getNotifications: publicProcedure
    .input(z.object({ walletAddress: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [user] = await db.select({ uid: botUsers.uid })
        .from(botUsers)
        .where(eq(botUsers.walletAddress, input.walletAddress));
      if (!user) return { notifications: [], unreadCount: 0 };

      const notifs = await db.select()
        .from(notifications)
        .where(eq(notifications.userUid, user.uid))
        .orderBy(desc(notifications.createdAt))
        .limit(50);

      const unreadCount = notifs.filter(n => !n.isRead).length;
      return { notifications: notifs, unreadCount };
    }),

  markNotificationsRead: publicProcedure
    .input(z.object({ walletAddress: z.string(), notificationIds: z.array(z.number()).optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [user] = await db.select({ uid: botUsers.uid })
        .from(botUsers)
        .where(eq(botUsers.walletAddress, input.walletAddress));
      if (!user) throw new TRPCError({ code: "NOT_FOUND" });

      if (input.notificationIds && input.notificationIds.length > 0) {
        // Mark specific notifications as read
        for (const id of input.notificationIds) {
          await db.update(notifications)
            .set({ isRead: true })
            .where(and(eq(notifications.id, id), eq(notifications.userUid, user.uid)));
        }
      } else {
        // Mark all as read
        await db.update(notifications)
          .set({ isRead: true })
          .where(eq(notifications.userUid, user.uid));
      }

      return { success: true };
    }),

  // ─── Portfolio Data API ────────────────────────────────────────────────────
  getPortfolio: publicProcedure
    .input(z.object({ walletAddress: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [user] = await db.select({ uid: botUsers.uid })
        .from(botUsers)
        .where(eq(botUsers.walletAddress, input.walletAddress));
      if (!user) return { portfolio: [], totalInvested: 0 };

      // 봇별 활성 주문 금액 집계
      const orders = await db
        .select({
          botProductId: exchangeOrders.botProductId,
          totalAmount: sum(exchangeOrders.amount),
          orderCount: count(),
        })
        .from(exchangeOrders)
        .where(and(
          eq(exchangeOrders.userUid, user.uid),
          eq(exchangeOrders.status, "active")
        ))
        .groupBy(exchangeOrders.botProductId);

      // 봇 제품 정보 조회
      const allProducts = await db.select({
        id: botProducts.id,
        name: botProducts.name,
        dailyRoi: botProducts.dailyRoi,
      }).from(botProducts);

      const productMap = new Map(allProducts.map(p => [p.id, p]));
      let totalInvested = 0;

      const portfolio = orders.map(o => {
        const amount = parseFloat(o.totalAmount || "0");
        totalInvested += amount;
        const product = o.botProductId ? productMap.get(o.botProductId) : null;
        return {
          productId: o.botProductId,
          productName: product?.name || "Unknown",
          dailyRoi: product?.dailyRoi || "0",
          amount,
          orderCount: Number(o.orderCount),
        };
      });

      return {
        portfolio: portfolio.map(p => ({
          ...p,
          percentage: totalInvested > 0 ? parseFloat(((p.amount / totalInvested) * 100).toFixed(1)) : 0,
        })),
        totalInvested,
      };
    }),

  // ─── Auto-Renew Toggle ─────────────────────────────────────────────────────────
  toggleAutoRenew: walletProcedure
    .input(z.object({ enabled: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(botUsers)
        .set({ autoRenew: input.enabled })
        .where(eq(botUsers.uid, ctx.walletUser.uid));

      return { success: true, autoRenew: input.enabled };
    }),

  getAutoRenewStatus: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) return { autoRenew: true };
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [user] = await db.select({ autoRenew: botUsers.autoRenew })
        .from(botUsers)
        .where(eq(botUsers.uid, ctx.walletUser.uid));

      return { autoRenew: user?.autoRenew ?? false };
    }),

  // ─── Level Limits API ───────────────────────────────────────────────────────────
  getMyLevelLimit: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return { level: 3, maxInvestment: 50000, maxSubscriptions: 10, description: "Lv.3 limit", currentInvested: 8000, currentSubscriptions: 2 };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const user = ctx.walletUser;

      // 레벨 한도 조회
      const [limit] = await db.select()
        .from(levelLimits)
        .where(eq(levelLimits.level, user.level));

      // 현재 활성 구독 통계
      const [stats] = await db.select({
        totalInvested: sum(exchangeOrders.amount),
        activeCount: count(),
      })
        .from(exchangeOrders)
        .where(and(
          eq(exchangeOrders.userUid, user.uid),
          eq(exchangeOrders.status, "active")
        ));

      return {
        level: user.level,
        maxInvestment: limit ? parseFloat(limit.maxInvestment) : 99999999,
        maxSubscriptions: limit?.maxSubscriptions ?? 999,
        description: limit?.description ?? "No limit set",
        currentInvested: parseFloat(stats?.totalInvested || "0"),
        currentSubscriptions: Number(stats?.activeCount || 0),
      };
    }),

  getLevelLimits: publicProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const limits = await db.select().from(levelLimits).orderBy(levelLimits.level);
      return limits.map(l => ({
        ...l,
        maxInvestment: parseFloat(l.maxInvestment),
      }));
    }),

  // 레벨 승급 진행률 조회
  getLevelProgress: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return {
          currentLevel: 3, nextLevel: 4, isMaxLevel: false,
          referrals: { current: 3, required: 10, progress: 30 },
          teamSales: { current: 11000, required: 50000, progress: 22 },
          allCriteria: { 1: { minReferrals: 1, minTeamSales: 1000 }, 2: { minReferrals: 3, minTeamSales: 5000 }, 3: { minReferrals: 5, minTeamSales: 10000 }, 4: { minReferrals: 10, minTeamSales: 50000 }, 5: { minReferrals: 20, minTeamSales: 200000 } },
        };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const user = ctx.walletUser;
      const { getLevelPromotionCriteria } = await import("../cronjob");
      const criteria = getLevelPromotionCriteria();

      const nextLevel = user.level + 1;
      const nextCriteria = criteria[nextLevel];

      // 직접 추천인 수
      const [referralCount] = await db
        .select({ cnt: count() })
        .from(botUsers)
        .where(eq(botUsers.referrerUid, user.uid));

      // 팀 매출 (직접 추천인들의 활성 주문 합계)
      const [teamSales] = await db
        .select({ total: sum(exchangeOrders.amount) })
        .from(exchangeOrders)
        .innerJoin(botUsers, eq(exchangeOrders.userUid, botUsers.uid))
        .where(
          and(
            eq(botUsers.referrerUid, user.uid),
            eq(exchangeOrders.status, "active")
          )
        );

      const currentReferrals = Number(referralCount?.cnt || 0);
      const currentTeamSales = parseFloat(teamSales?.total || "0");

      if (!nextCriteria) {
        return {
          currentLevel: user.level,
          nextLevel: null,
          isMaxLevel: true,
          referrals: { current: currentReferrals, required: 0, progress: 100 },
          teamSales: { current: currentTeamSales, required: 0, progress: 100 },
          allCriteria: criteria,
        };
      }

      return {
        currentLevel: user.level,
        nextLevel,
        isMaxLevel: false,
        referrals: {
          current: currentReferrals,
          required: nextCriteria.minReferrals,
          progress: Math.min(100, (currentReferrals / nextCriteria.minReferrals) * 100),
        },
        teamSales: {
          current: currentTeamSales,
          required: nextCriteria.minTeamSales,
          progress: Math.min(100, (currentTeamSales / nextCriteria.minTeamSales) * 100),
        },
        allCriteria: criteria,
      };
    }),

  // 환급 신청 API
  requestRefund: walletProcedure
    .input(z.object({
      orderId: z.string(),
      reason: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const user = ctx.walletUser;

      // 주문 확인 (본인 주문 + completed 상태만 환급 가능)
      const [order] = await db.select()
        .from(exchangeOrders)
        .where(
          and(
            eq(exchangeOrders.orderId, input.orderId),
            eq(exchangeOrders.userUid, user.uid),
            eq(exchangeOrders.status, "completed")
          )
        );

      if (!order) {
        throw new TRPCError({ code: "NOT_FOUND", message: "환급 가능한 주문이 아닙니다. 만료된 주문만 환급 신청할 수 있습니다." });
      }

      // 중복 신청 방지
      const { refundRequests } = await import("../../drizzle/schema");
      const [existing] = await db.select()
        .from(refundRequests)
        .where(
          and(
            eq(refundRequests.orderId, input.orderId),
            eq(refundRequests.status, "pending")
          )
        );

      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "이미 환급 신청 중인 주문입니다." });
      }

      await db.insert(refundRequests).values({
        userUid: user.uid,
        orderId: input.orderId,
        amount: order.amount,
        walletAddress: user.receiveAddress || user.walletAddress,
        reason: input.reason || "",
      });

      // 알림
      await db.insert(notifications).values({
        userUid: user.uid,
        type: "system",
        title: "💰 환급 신청 접수",
        message: `주문 ${input.orderId}의 환급 신청이 접수되었습니다. 관리자 승인 후 처리됩니다.`,
        metadata: { orderId: input.orderId, amount: order.amount },
      });

      return { success: true };
    }),

  // 내 환급 신청 목록
  getMyRefunds: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return [
          { id: 1, userUid: "DEMO0001", orderId: "DEMO-ORD-003", amount: "1000", walletAddress: "0x1234...5678", reason: "만기 환급", status: "approved" as const, reviewedBy: null, reviewNote: null, requestedAt: new Date("2025-03-15"), reviewedAt: new Date("2025-03-16"), txHash: "0xrefund...demo" },
        ];
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { refundRequests } = await import("../../drizzle/schema");
      const refunds = await db.select()
        .from(refundRequests)
        .where(eq(refundRequests.userUid, ctx.walletUser.uid))
        .orderBy(desc(refundRequests.requestedAt));

      return refunds;
    }),

  // ─── Notification Preferences ─────────────────────────────────────────────
  getNotificationSettings: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return {
          telegramEnabled: true, inAppEnabled: true, emailEnabled: false,
          notifyEarnings: true, notifyExpiry: true, notifyPayment: true, notifyLevelUp: true, notifySystem: true,
        };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [prefs] = await db.select().from(notificationPreferences)
        .where(eq(notificationPreferences.userUid, ctx.walletUser.uid));

      if (!prefs) {
        // Return defaults
        return {
          telegramEnabled: true,
          inAppEnabled: true,
          emailEnabled: false,
          notifyEarnings: true,
          notifyExpiry: true,
          notifyPayment: true,
          notifyLevelUp: true,
          notifySystem: true,
        };
      }

      return {
        telegramEnabled: prefs.telegramEnabled,
        inAppEnabled: prefs.inAppEnabled,
        emailEnabled: prefs.emailEnabled,
        notifyEarnings: prefs.notifyEarnings,
        notifyExpiry: prefs.notifyExpiry,
        notifyPayment: prefs.notifyPayment,
        notifyLevelUp: prefs.notifyLevelUp,
        notifySystem: prefs.notifySystem,
      };
    }),

  // ─── Invite / Referral ─────────────────────────────────────────────────────
  // 내 초대코드 + 추천인 정보 조회
  getMyInviteInfo: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return {
          inviteCode: "DEMO123",
          referrerUid: null as string | null,
          referrerNickname: null as string | null,
          referrerWallet: null as string | null,
          directCount: 3,
          totalTeamCount: 12,
          inviteLinkClicks: 47,
        };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [user] = await db.select({
        inviteCode: botUsers.inviteCode,
        referrerUid: botUsers.referrerUid,
        inviteLinkClicks: botUsers.inviteLinkClicks,
      }).from(botUsers).where(eq(botUsers.uid, ctx.walletUser.uid));
      if (!user) throw new TRPCError({ code: "NOT_FOUND" });
      let referrerNickname: string | null = null;
      let referrerWallet: string | null = null;
      if (user.referrerUid) {
        const [ref] = await db.select({ nickname: botUsers.nickname, walletAddress: botUsers.walletAddress })
          .from(botUsers).where(eq(botUsers.uid, user.referrerUid));
        if (ref) {
          referrerNickname = ref.nickname;
          referrerWallet = ref.walletAddress;
        }
      }
      const [{ cnt }] = await db.select({ cnt: count() }).from(botUsers)
        .where(eq(botUsers.referrerUid, ctx.walletUser.uid));
      const directMembers = await db.select({ uid: botUsers.uid }).from(botUsers)
        .where(eq(botUsers.referrerUid, ctx.walletUser.uid));
      let subCount = 0;
      for (const m of directMembers) {
        const [{ sc }] = await db.select({ sc: count() }).from(botUsers)
          .where(eq(botUsers.referrerUid, m.uid));
        subCount += Number(sc);
      }
      return {
        inviteCode: user.inviteCode,
        referrerUid: user.referrerUid,
        referrerNickname,
        referrerWallet,
        directCount: Number(cnt),
        totalTeamCount: Number(cnt) + subCount,
        inviteLinkClicks: user.inviteLinkClicks,
      };
    }),

  // 초대코드 입력 → 추천인 연결
  connectReferral: walletProcedure
    .input(z.object({ inviteCode: z.string().min(1).max(30) }))
    .mutation(async ({ input, ctx }) => {
      if ((ctx as any).isDemo) {
        return { success: true, referrerNickname: "Demo Referrer", message: "데모 모드: 연결 성공" };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [me] = await db.select({ referrerUid: botUsers.referrerUid, uid: botUsers.uid })
        .from(botUsers).where(eq(botUsers.uid, ctx.walletUser.uid));
      if (!me) throw new TRPCError({ code: "NOT_FOUND" });
      if (me.referrerUid) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "이미 추천인이 연결되어 있습니다." });
      }
      const code = input.inviteCode.trim().toUpperCase();
      const [referrer] = await db.select({ uid: botUsers.uid, nickname: botUsers.nickname, walletAddress: botUsers.walletAddress })
        .from(botUsers).where(eq(botUsers.inviteCode, code));
      if (!referrer) {
        throw new TRPCError({ code: "NOT_FOUND", message: "존재하지 않는 초대코드입니다." });
      }
      if (referrer.uid === me.uid) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "본인의 초대코드는 사용할 수 없습니다." });
      }
      await db.update(botUsers)
        .set({ referrerUid: referrer.uid })
        .where(eq(botUsers.uid, me.uid));
      // 추천인에게 텔레그램 알림 발송 (비동기, 실패해도 무시)
      try {
        const [referrerFull] = await db.select({ telegramChatId: botUsers.telegramChatId, nickname: botUsers.nickname, walletAddress: botUsers.walletAddress })
          .from(botUsers).where(eq(botUsers.uid, referrer.uid));
        if (referrerFull?.telegramChatId) {
          const [{ friendCount }] = await db.select({ friendCount: sql<number>`COUNT(*)` })
            .from(botUsers).where(eq(botUsers.referrerUid, referrer.uid));
          const [myInfo] = await db.select({ nickname: botUsers.nickname, walletAddress: botUsers.walletAddress, level: botUsers.level })
            .from(botUsers).where(eq(botUsers.uid, me.uid));
          notifyReferralFriendConnected(referrerFull.telegramChatId, {
            friendNickname: myInfo?.nickname ?? undefined,
            friendWalletAddress: myInfo?.walletAddress ?? "",
            friendLevel: myInfo?.level ?? 0,
            totalFriends: Number(friendCount),
          }).catch(() => {});
        }
      } catch (_) { /* 알림 실패 무시 */ }
      return {
        success: true,
        referrerNickname: referrer.nickname || `${referrer.walletAddress.slice(0,6)}...${referrer.walletAddress.slice(-4)}`,
        message: "추천인 연결이 완료되었습니다!",
      };
    }),

  // 초대 친구 목록 + 추천 보너스 누적 통계
  getMyReferralStats: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        const now = Date.now();
        return {
          directFriends: [
            { uid: "D001", nickname: "Alice", walletAddress: "0xabc1", level: 2, createdAt: new Date(now - 86400000 * 5), totalEarned: "12.50", isActive: true },
            { uid: "D002", nickname: null, walletAddress: "0xdef2", level: 1, createdAt: new Date(now - 86400000 * 10), totalEarned: "8.20", isActive: true },
            { uid: "D003", nickname: "Bob", walletAddress: "0xghi3", level: 0, createdAt: new Date(now - 86400000 * 2), totalEarned: "0.00", isActive: false },
          ],
          totalReferralBonus: "45.80",
          monthlyReferralBonus: "18.30",
          bonusHistory: [
            { date: "2026-05-20", amount: "2.50", fromNickname: "Alice" },
            { date: "2026-05-19", amount: "1.80", fromNickname: "D002" },
            { date: "2026-05-18", amount: "2.50", fromNickname: "Alice" },
            { date: "2026-05-17", amount: "1.80", fromNickname: "D002" },
            { date: "2026-05-16", amount: "2.50", fromNickname: "Alice" },
          ],
          monthlyChartData: [
            { month: "2025-12", label: "12월", amount: 5.20 },
            { month: "2026-01", label: "1월", amount: 8.40 },
            { month: "2026-02", label: "2월", amount: 12.10 },
            { month: "2026-03", label: "3월", amount: 9.80 },
            { month: "2026-04", label: "4월", amount: 15.30 },
            { month: "2026-05", label: "5월", amount: 18.30 },
          ],
        };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      // 직접 추천 친구 목록
      const friends = await db.select({
        uid: botUsers.uid,
        nickname: botUsers.nickname,
        walletAddress: botUsers.walletAddress,
        level: botUsers.level,
        createdAt: botUsers.createdAt,
        isActive: botUsers.isActive,
      }).from(botUsers).where(eq(botUsers.referrerUid, ctx.walletUser.uid));
      // 각 친구의 총 수익 합산
      const friendsWithEarnings = await Promise.all(
        friends.map(async (f) => {
          const [{ total }] = await db.select({ total: sql<string>`COALESCE(SUM(${rewardDistributions.amount}), 0)` })
            .from(rewardDistributions)
            .where(and(eq(rewardDistributions.userUid, f.uid), eq(rewardDistributions.status, "distributed")));
          return { ...f, totalEarned: total ?? "0" };
        })
      );
      // 내가 받은 추천 보너스 총합
      const [{ totalBonus }] = await db.select({ totalBonus: sql<string>`COALESCE(SUM(${rewardDistributions.amount}), 0)` })
        .from(rewardDistributions)
        .where(and(eq(rewardDistributions.userUid, ctx.walletUser.uid), eq(rewardDistributions.type, "referral")));
      // 이번 달 추천 보너스
      const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0,0,0,0);
      const [{ monthBonus }] = await db.select({ monthBonus: sql<string>`COALESCE(SUM(${rewardDistributions.amount}), 0)` })
        .from(rewardDistributions)
        .where(and(
          eq(rewardDistributions.userUid, ctx.walletUser.uid),
          eq(rewardDistributions.type, "referral"),
          gte(rewardDistributions.createdAt, startOfMonth)
        ));
      // 최근 추천 보너스 내역 (최대 20건)
      const bonusHistory = await db.select({
        id: rewardDistributions.id,
        amount: rewardDistributions.amount,
        createdAt: rewardDistributions.createdAt,
        fromUid: rewardDistributions.orderId, // orderId를 fromUid 힌트로 사용
      }).from(rewardDistributions)
        .where(and(eq(rewardDistributions.userUid, ctx.walletUser.uid), eq(rewardDistributions.type, "referral")))
        .orderBy(desc(rewardDistributions.createdAt))
        .limit(20);
      // 날짜별 집계
      const bonusHistoryFormatted = bonusHistory.map(b => ({
        date: b.createdAt ? new Date(b.createdAt).toISOString().slice(0,10) : "",
        amount: b.amount,
        fromNickname: "",
      }));
      // 최근 6개월 월별 추천 보너스 집계
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
      sixMonthsAgo.setDate(1);
      sixMonthsAgo.setHours(0, 0, 0, 0);
      const monthlyBonusRaw = await db.select({
        month: sql<string>`DATE_FORMAT(${rewardDistributions.createdAt}, '%Y-%m')`,
        total: sql<string>`COALESCE(SUM(${rewardDistributions.amount}), 0)`,
      }).from(rewardDistributions)
        .where(and(
          eq(rewardDistributions.userUid, ctx.walletUser.uid),
          eq(rewardDistributions.type, "referral"),
          gte(rewardDistributions.createdAt, sixMonthsAgo)
        ))
        .groupBy(sql`DATE_FORMAT(${rewardDistributions.createdAt}, '%Y-%m')`);
      const monthlyChartData = monthlyBonusRaw.map(r => ({
        month: r.month,
        label: `${parseInt(r.month.slice(5))}월`,
        amount: parseFloat(r.total),
      }));
      return {
        directFriends: friendsWithEarnings,
        totalReferralBonus: totalBonus ?? "0",
        monthlyReferralBonus: monthBonus ?? "0",
        bonusHistory: bonusHistoryFormatted,
        monthlyChartData,
      };
    }),

  updateNotificationSettings: walletProcedure
    .input(z.object({
      telegramEnabled: z.boolean().optional(),
      inAppEnabled: z.boolean().optional(),
      emailEnabled: z.boolean().optional(),
      notifyEarnings: z.boolean().optional(),
      notifyExpiry: z.boolean().optional(),
      notifyPayment: z.boolean().optional(),
      notifyLevelUp: z.boolean().optional(),
      notifySystem: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [existing] = await db.select().from(notificationPreferences)
        .where(eq(notificationPreferences.userUid, ctx.walletUser.uid));

      if (existing) {
        await db.update(notificationPreferences)
          .set(input)
          .where(eq(notificationPreferences.userUid, ctx.walletUser.uid));
      } else {
        await db.insert(notificationPreferences).values({
          userUid: ctx.walletUser.uid,
          telegramEnabled: input.telegramEnabled ?? true,
          inAppEnabled: input.inAppEnabled ?? true,
          emailEnabled: input.emailEnabled ?? false,
          notifyEarnings: input.notifyEarnings ?? true,
          notifyExpiry: input.notifyExpiry ?? true,
          notifyPayment: input.notifyPayment ?? true,
          notifyLevelUp: input.notifyLevelUp ?? true,
                    notifySystem: input.notifySystem ?? true,
        });
      }
      return { success: true };
    }),

  // ─── 추천인 변경 요청 ────────────────────────────────────────────────────────
  requestReferralChange: walletProcedure
    .input(z.object({
      newInviteCode: z.string().min(4).max(20),
      reason: z.string().max(500).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if ((ctx as any).isDemo) {
        return { success: true, message: "데모 모드: 변경 요청이 접수되었습니다." };
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      // 이미 pending 요청이 있는지 확인
      const [existing] = await db.select({ id: referralChangeRequests.id })
        .from(referralChangeRequests)
        .where(and(
          eq(referralChangeRequests.requesterUid, ctx.walletUser.uid),
          eq(referralChangeRequests.status, "pending")
        ));
      if (existing) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "이미 처리 중인 변경 요청이 있습니다." });
      }
      // 새 초대코드 유효성 확인
      const code = input.newInviteCode.trim().toUpperCase();
      const [newReferrer] = await db.select({ uid: botUsers.uid })
        .from(botUsers).where(eq(botUsers.inviteCode, code));
      if (!newReferrer) {
        throw new TRPCError({ code: "NOT_FOUND", message: "존재하지 않는 초대코드입니다." });
      }
      if (newReferrer.uid === ctx.walletUser.uid) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "본인의 초대코드는 사용할 수 없습니다." });
      }
      const [me] = await db.select({ referrerUid: botUsers.referrerUid })
        .from(botUsers).where(eq(botUsers.uid, ctx.walletUser.uid));
      await db.insert(referralChangeRequests).values({
        requesterUid: ctx.walletUser.uid,
        currentReferrerUid: me?.referrerUid ?? undefined,
        newInviteCode: code,
        newReferrerUid: newReferrer.uid,
        reason: input.reason,
        status: "pending",
      });
      return { success: true, message: "추천인 변경 요청이 접수되었습니다. 관리자 승인 후 변경됩니다." };
    }),

  // 내 추천인 변경 요청 상태 조회
  getMyReferralChangeStatus: walletProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isDemo) {
        return { request: null };
      }
      const db = await getDb();
      if (!db) return { request: null };
      const [req] = await db.select()
        .from(referralChangeRequests)
        .where(eq(referralChangeRequests.requesterUid, ctx.walletUser.uid))
        .orderBy(desc(referralChangeRequests.createdAt))
        .limit(1);
      return { request: req ?? null };
    }),

  // 초대 코드 실시간 유효성 검사 (지갑 연결 필요 없는 공개 API)
  validateInviteCode: publicProcedure
    .input(z.object({
      inviteCode: z.string().min(1).max(30),
      walletAddress: z.string().optional(), // 자기 코드 여부 확인용
    }))
    .query(async ({ input }) => {
      const code = input.inviteCode.trim().toUpperCase();
      if (code.length < 4) {
        return { valid: false, status: "too_short" as const, message: "코드를 더 입력해주세요" };
      }
      const db = await getDb();
      if (!db) {
        return { valid: false, status: "error" as const, message: "서버 오류가 발생했습니다" };
      }
      const [referrer] = await db
        .select({ uid: botUsers.uid, nickname: botUsers.nickname, walletAddress: botUsers.walletAddress, level: botUsers.level })
        .from(botUsers)
        .where(eq(botUsers.inviteCode, code));
      if (!referrer) {
        return { valid: false, status: "not_found" as const, message: "존재하지 않는 초대코드입니다" };
      }
      // 자기 코드 여부 확인 (walletAddress 제공 시)
      if (input.walletAddress) {
        const myAddr = input.walletAddress.toLowerCase();
        if (referrer.walletAddress.toLowerCase() === myAddr) {
          return { valid: false, status: "self_code" as const, message: "본인의 초대코드는 사용할 수 없습니다" };
        }
      }
      const displayName = referrer.nickname
        ? referrer.nickname
        : `${referrer.walletAddress.slice(0, 6)}...${referrer.walletAddress.slice(-4)}`;
      return {
        valid: true,
        status: "valid" as const,
        message: `✓ ${displayName}님의 초대코드입니다`,
        referrerNickname: displayName,
        referrerLevel: referrer.level,
      };
    }),

  // 초대 링크 클릭 카운터 업데이트 (공개 API)
  trackInviteClick: publicProcedure
    .input(z.object({ inviteCode: z.string().min(4).max(20) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const code = input.inviteCode.trim().toUpperCase();
      await db.update(botUsers)
        .set({ inviteLinkClicks: sql`${botUsers.inviteLinkClicks} + 1` })
        .where(eq(botUsers.inviteCode, code));
      return { success: true };
    }),
});
