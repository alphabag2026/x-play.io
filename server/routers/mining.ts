import { router, publicProcedure } from "../_core/trpc";
import { notifyOwner } from "../_core/notification";
import { z } from "zod";
import { getDb } from "../db";
import {
  miningMachines,
  otcOrders,
  xpMiningRewards,
  rewardDistributions,
  botUsers,
} from "../../drizzle/schema";
import { eq, desc, and, sum, sql } from "drizzle-orm";
import { nanoid } from "nanoid";

// ─── Mining Router ─────────────────────────────────────────────────────────────
export const miningRouter = router({
  // 내 채굴기 목록 조회
  getMyMachines: publicProcedure
    .input(z.object({ walletAddress: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { machines: [], totalXusd: "0", totalXpMined: "0", dailyXp: "0" };

      const machines = await db
        .select()
        .from(miningMachines)
        .where(
          and(
            eq(miningMachines.userWallet, input.walletAddress),
            eq(miningMachines.status, "active")
          )
        )
        .orderBy(desc(miningMachines.createdAt));

      const totalXusd = machines.reduce((acc, m) => acc + parseFloat(m.xusdAmount), 0);
      const totalXpMined = machines.reduce((acc, m) => acc + parseFloat(m.totalXpMined), 0);
      const dailyXp = machines.reduce((acc, m) => {
        const base = parseFloat(m.xusdAmount) + parseFloat(m.usdtAmount);
        return acc + base * parseFloat(m.dailyRate);
      }, 0);

      return {
        machines,
        totalXusd: totalXusd.toFixed(2),
        totalXpMined: totalXpMined.toFixed(4),
        dailyXp: dailyXp.toFixed(4),
      };
    }),

  // 채굴기 구매
  purchaseMachine: publicProcedure
    .input(
      z.object({
        walletAddress: z.string().min(10),
        machineType: z.enum(["solo", "combo"]),
        xusdAmount: z.number().positive(),
        usdtAmount: z.number().min(0).default(0),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB 연결 실패");

      const dailyRate = input.machineType === "solo" ? 0.005 : 0.01;

      await db.insert(miningMachines).values({
        userWallet: input.walletAddress,
        machineType: input.machineType,
        xusdAmount: input.xusdAmount.toString(),
        usdtAmount: input.usdtAmount.toString(),
        dailyRate: dailyRate.toString(),
        totalXpMined: "0",
        status: "active",
      });

      // 관리자 실시간 알림
      const machineLabel = input.machineType === "solo" ? "단독 채굴기" : "합성 채굴기";
      const walletShort = `${input.walletAddress.slice(0, 8)}...${input.walletAddress.slice(-6)}`;
      await notifyOwner({
        title: `[XPlayBot] 채굴기 구매 알림`,
        content: `새 채굴기 구매가 등록되었습니다.\n\n` +
          `• 유형: ${machineLabel}\n` +
          `• XUSD 투입: $${input.xusdAmount.toFixed(2)}\n` +
          (input.usdtAmount > 0 ? `• USDT 투입: $${input.usdtAmount.toFixed(2)}\n` : "") +
          `• 일일 수익률: ${(dailyRate * 100).toFixed(1)}%\n` +
          `• 지갑: ${walletShort}`,
      }).catch(() => {}); // 알림 실패해도 구매는 성공 처리

      return { success: true, dailyRate };
    }),

  // XP 채굴 수익 내역 조회
  getMiningRewards: publicProcedure
    .input(
      z.object({
        walletAddress: z.string(),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { rewards: [], total: 0 };

      const rewards = await db
        .select()
        .from(xpMiningRewards)
        .where(eq(xpMiningRewards.userWallet, input.walletAddress))
        .orderBy(desc(xpMiningRewards.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const totalResult = await db
        .select({ total: sum(xpMiningRewards.xpAmount) })
        .from(xpMiningRewards)
        .where(eq(xpMiningRewards.userWallet, input.walletAddress));

      return {
        rewards,
        total: parseFloat(totalResult[0]?.total ?? "0"),
      };
    }),
});

// ─── OTC Router ────────────────────────────────────────────────────────────────
export const otcRouter = router({
  // 내 미체결 주문 조회
  getMyOrders: publicProcedure
    .input(
      z.object({
        walletAddress: z.string(),
        status: z.enum(["pending", "filled", "cancelled"]).optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { orders: [] };

      const conditions = [eq(otcOrders.userWallet, input.walletAddress)];
      if (input.status) {
        conditions.push(eq(otcOrders.status, input.status));
      }

      const orders = await db
        .select()
        .from(otcOrders)
        .where(and(...conditions))
        .orderBy(desc(otcOrders.createdAt))
        .limit(50);

      return { orders };
    }),

  // OTC 주문 등록
  placeOrder: publicProcedure
    .input(
      z.object({
        walletAddress: z.string().min(10),
        side: z.enum(["buy", "sell"]),
        xpAmount: z.number().positive(),
        pricePerXp: z.number().positive(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB 연결 실패");

      const feeRate = input.side === "buy" ? 0.015 : 0.30;
      const totalUsdt = input.xpAmount * input.pricePerXp;
      const feeAmount = totalUsdt * feeRate;
      const orderId = `OTC-${nanoid(10).toUpperCase()}`;

      await db.insert(otcOrders).values({
        orderId,
        userWallet: input.walletAddress,
        side: input.side,
        xpAmount: input.xpAmount.toString(),
        pricePerXp: input.pricePerXp.toString(),
        totalUsdt: totalUsdt.toString(),
        feeRate: feeRate.toString(),
        feeAmount: feeAmount.toString(),
        status: "pending",
      });

      // ─── 부분 체결 자동 매칭 로직 (FIFO) ──────────────────────────────────────────
      const counterSide = input.side === "buy" ? "sell" : "buy";

      // 상대방 미체결(pending/partial) 주문 중 가격 일치하는 것들 FIFO 순으로 조회
      const matchingOrders = await db
        .select()
        .from(otcOrders)
        .where(
          and(
            eq(otcOrders.side, counterSide),
            eq(otcOrders.pricePerXp, input.pricePerXp.toString()),
            sql`${otcOrders.status} IN ('pending', 'partial')`
          )
        )
        .orderBy(otcOrders.createdAt); // FIFO

      let remainingToFill = input.xpAmount; // 내 주문에서 아직 체결 안 된 수량
      let totalFilledAmount = 0;
      const now = new Date();

      for (const counterOrder of matchingOrders) {
        if (remainingToFill <= 0) break;

        const counterRemaining = parseFloat(counterOrder.remainingAmount ?? counterOrder.xpAmount);
        const fillAmount = Math.min(remainingToFill, counterRemaining);

        // 상대방 주문 업데이트
        const counterNewFilled = parseFloat(counterOrder.filledAmount ?? "0") + fillAmount;
        const counterNewRemaining = counterRemaining - fillAmount;
        const counterNewStatus = counterNewRemaining <= 0 ? "filled" : "partial";

        await db.update(otcOrders)
          .set({
            filledAmount: counterNewFilled.toFixed(8),
            remainingAmount: counterNewRemaining.toFixed(8),
            status: counterNewStatus,
            filledAt: counterNewStatus === "filled" ? now : counterOrder.filledAt,
          })
          .where(eq(otcOrders.orderId, counterOrder.orderId));

        remainingToFill -= fillAmount;
        totalFilledAmount += fillAmount;
      }

      // 내 주문 상태 업데이트
      const myFilledAmount = input.xpAmount - remainingToFill;
      const myNewStatus = remainingToFill <= 0 ? "filled" : myFilledAmount > 0 ? "partial" : "pending";

      await db.update(otcOrders)
        .set({
          filledAmount: myFilledAmount.toFixed(8),
          remainingAmount: remainingToFill.toFixed(8),
          status: myNewStatus,
          filledAt: myNewStatus === "filled" ? now : null,
        })
        .where(eq(otcOrders.orderId, orderId));

      return {
        success: true,
        orderId,
        feeAmount,
        totalUsdt,
        matched: myFilledAmount > 0,
        filledAmount: myFilledAmount,
        remainingAmount: remainingToFill,
        status: myNewStatus,
      };
    }),

  // OTC 주문 취소
  cancelOrder: publicProcedure
    .input(
      z.object({
        orderId: z.string(),
        walletAddress: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB 연결 실패");

      await db
        .update(otcOrders)
        .set({ status: "cancelled", cancelledAt: new Date() })
        .where(
          and(
            eq(otcOrders.orderId, input.orderId),
            eq(otcOrders.userWallet, input.walletAddress),
            eq(otcOrders.status, "pending")
          )
        );

      return { success: true };
    }),
});

// ─── Earnings Router ───────────────────────────────────────────────────────────
export const earningsRouter = router({
  // 수익 내역 조회 (XUSD 자동 / USDT 수동 / XP 채굴)
  getEarnings: publicProcedure
    .input(
      z.object({
        walletAddress: z.string(),
        type: z.enum(["xusd", "usdt", "xp"]).default("xusd"),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { items: [], totalAmount: "0" };

      if (input.type === "xp") {
        // XP 채굴 수익
        const items = await db
          .select()
          .from(xpMiningRewards)
          .where(eq(xpMiningRewards.userWallet, input.walletAddress))
          .orderBy(desc(xpMiningRewards.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        const totalResult = await db
          .select({ total: sum(xpMiningRewards.xpAmount) })
          .from(xpMiningRewards)
          .where(eq(xpMiningRewards.userWallet, input.walletAddress));

        return {
          items: items.map((r) => ({
            id: r.id,
            amount: r.xpAmount,
            currency: "XP",
            type: "xp_mining",
            date: r.rewardDate,
            createdAt: r.createdAt,
          })),
          totalAmount: totalResult[0]?.total ?? "0",
        };
      }

      // XUSD / USDT 수익 - rewardDistributions 테이블에서 조회
      // type: xusd → daily_xusd, usdt → daily_usdt
      const rewardType = input.type === "xusd" ? "daily" : "manual";

      // botUser uid 조회
      const botUser = await db
        .select({ uid: botUsers.uid })
        .from(botUsers)
        .where(eq(botUsers.walletAddress, input.walletAddress))
        .limit(1);

      if (botUser.length === 0) return { items: [], totalAmount: "0" };
      const userUid = botUser[0].uid;

      const items = await db
        .select()
        .from(rewardDistributions)
        .where(
          and(
            eq(rewardDistributions.userUid, userUid),
            eq(rewardDistributions.type, rewardType)
          )
        )
        .orderBy(desc(rewardDistributions.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const totalResult = await db
        .select({ total: sum(rewardDistributions.amount) })
        .from(rewardDistributions)
        .where(
          and(
            eq(rewardDistributions.userUid, userUid),
            eq(rewardDistributions.type, rewardType)
          )
        );

      return {
        items: items.map((r) => ({
          id: r.id,
          amount: r.amount,
          currency: input.type === "xusd" ? "XUSD" : "USDT",
          type: r.type,
          status: r.status,
          date: r.distributedAt
            ? new Date(r.distributedAt).toISOString().slice(0, 10)
            : new Date(r.createdAt).toISOString().slice(0, 10),
          createdAt: r.createdAt,
        })),
        totalAmount: totalResult[0]?.total ?? "0",
      };
    }),
});

// ─── Receive Address Router ────────────────────────────────────────────────────
export const receiveAddressRouter = router({
  // 수령 주소 조회
  get: publicProcedure
    .input(z.object({ walletAddress: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { receiveAddress: null };

      const result = await db
        .select({ receiveAddress: botUsers.receiveAddress })
        .from(botUsers)
        .where(eq(botUsers.walletAddress, input.walletAddress))
        .limit(1);

      return { receiveAddress: result[0]?.receiveAddress ?? null };
    }),

  // 수령 주소 저장/업데이트
  save: publicProcedure
    .input(
      z.object({
        walletAddress: z.string().min(10),
        receiveAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "유효한 BSC 주소를 입력하세요"),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB 연결 실패");

      // botUser 존재 여부 확인
      const existing = await db
        .select({ uid: botUsers.uid })
        .from(botUsers)
        .where(eq(botUsers.walletAddress, input.walletAddress))
        .limit(1);

      if (existing.length === 0) {
        // botUser가 없으면 새로 생성
        const uid = Math.floor(10000000 + Math.random() * 90000000).toString();
        const inviteCode = Math.random().toString(36).toUpperCase().slice(2, 9);
        await db.insert(botUsers).values({
          uid,
          walletAddress: input.walletAddress,
          inviteCode,
          receiveAddress: input.receiveAddress,
        });
      } else {
        await db
          .update(botUsers)
          .set({ receiveAddress: input.receiveAddress })
          .where(eq(botUsers.walletAddress, input.walletAddress));
      }

      return { success: true };
    }),

  // 수령 주소 삭제
  remove: publicProcedure
    .input(z.object({ walletAddress: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB 연결 실패");

      await db
        .update(botUsers)
        .set({ receiveAddress: null })
        .where(eq(botUsers.walletAddress, input.walletAddress));

      return { success: true };
    }),
});
