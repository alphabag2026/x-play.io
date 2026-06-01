import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { kycProfiles, spinTickets, botUsers, miningMachines } from "../../drizzle/schema";
import { eq, desc, and } from "drizzle-orm";
import { storagePut } from "../storage";

// ─── 돌림판 상품 정의 ──────────────────────────────────────────────────────────
export const SPIN_PRIZES = [
  { id: 1, label: "XUSD 10",    rewardType: "xusd"           as const, rewardAmount: 10,   probability: 28, color: "#6366f1" },
  { id: 2, label: "XUSD 50",    rewardType: "xusd"           as const, rewardAmount: 50,   probability: 14, color: "#8b5cf6" },
  { id: 3, label: "XUSD 100",   rewardType: "xusd"           as const, rewardAmount: 100,  probability: 5,  color: "#a855f7" },
  { id: 4, label: "USDT 5",     rewardType: "usdt"           as const, rewardAmount: 5,    probability: 20, color: "#10b981" },
  { id: 5, label: "USDT 20",    rewardType: "usdt"           as const, rewardAmount: 20,   probability: 8,  color: "#059669" },
  { id: 6, label: "채굴기 1개", rewardType: "mining_machine" as const, rewardAmount: 10,   probability: 10, color: "#f59e0b" },
  { id: 7, label: "추가 스핀",  rewardType: "spin_bonus"     as const, rewardAmount: 1,    probability: 10, color: "#3b82f6" },
  { id: 8, label: "꽝",         rewardType: "none"           as const, rewardAmount: 0,    probability: 5,  color: "#374151" },
];

function pickPrize() {
  const total = SPIN_PRIZES.reduce((s, p) => s + p.probability, 0);
  let rand = Math.random() * total;
  for (const prize of SPIN_PRIZES) {
    rand -= prize.probability;
    if (rand <= 0) return prize;
  }
  return SPIN_PRIZES[SPIN_PRIZES.length - 1];
}

// ─── KYC + Spin Router ────────────────────────────────────────────────────────
export const kycRouter = router({
  // 내 KYC 상태 조회
  getMyKyc: publicProcedure
    .input(z.object({ walletAddress: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [kyc] = await db.select()
        .from(kycProfiles)
        .where(eq(kycProfiles.walletAddress, input.walletAddress.toLowerCase()));
      return kyc ?? null;
    }),

  // KYC 제출 (필수: 이름/전화번호, 선택: 카카오ID/텔레그램ID/여권)
  submitKyc: publicProcedure
    .input(z.object({
      walletAddress: z.string(),
      fullName: z.string().min(2),
      phoneNumber: z.string().min(7),
      kakaoId: z.string().optional(),
      telegramId: z.string().optional(),
      passportBase64: z.string().optional(), // base64 data URL
      passportMimeType: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const wallet = input.walletAddress.toLowerCase();

      // 이미 제출한 경우 확인
      const [existing] = await db.select().from(kycProfiles).where(eq(kycProfiles.walletAddress, wallet));
      if (existing && existing.status === "approved") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "이미 KYC 인증이 완료되었습니다." });
      }

      // 여권 이미지 S3 업로드
      let passportUrl: string | undefined;
      if (input.passportBase64 && input.passportMimeType) {
        const base64Data = input.passportBase64.replace(/^data:[^;]+;base64,/, "");
        const buffer = Buffer.from(base64Data, "base64");
        const ext = input.passportMimeType.includes("png") ? "png" : "jpg";
        const key = `kyc-passports/${wallet}-${Date.now()}.${ext}`;
        const { url } = await storagePut(key, buffer, input.passportMimeType);
        passportUrl = url;
      }

      if (existing) {
        // 재제출 (거절된 경우)
        await db.update(kycProfiles)
          .set({
            fullName: input.fullName,
            phoneNumber: input.phoneNumber,
            kakaoId: input.kakaoId,
            telegramId: input.telegramId,
            passportUrl: passportUrl ?? existing.passportUrl,
            status: "pending",
            reviewNote: null,
            submittedAt: new Date(),
          })
          .where(eq(kycProfiles.walletAddress, wallet));
      } else {
        // 신규 제출
        await db.insert(kycProfiles).values({
          walletAddress: wallet,
          fullName: input.fullName,
          phoneNumber: input.phoneNumber,
          kakaoId: input.kakaoId,
          telegramId: input.telegramId,
          passportUrl,
          status: "pending",
        });
      }

      return { success: true, message: "KYC 신청이 제출되었습니다. 심사 후 결과를 알려드립니다." };
    }),

  // 내 스핀 티켓 수 조회
  getMySpinTickets: publicProcedure
    .input(z.object({ walletAddress: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { available: 0, history: [] };
      const wallet = input.walletAddress.toLowerCase();
      const tickets = await db.select()
        .from(spinTickets)
        .where(eq(spinTickets.walletAddress, wallet))
        .orderBy(desc(spinTickets.createdAt));
      const available = tickets.filter(t => !t.isUsed).length;
      return { available, history: tickets };
    }),

  // 돌림판 스핀 실행
  spinWheel: publicProcedure
    .input(z.object({ walletAddress: z.string() }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const wallet = input.walletAddress.toLowerCase();

      // 사용 가능한 티켓 확인
      const [ticket] = await db.select()
        .from(spinTickets)
        .where(and(eq(spinTickets.walletAddress, wallet), eq(spinTickets.isUsed, false)))
        .orderBy(spinTickets.createdAt)
        .limit(1);

      if (!ticket) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "사용 가능한 돌림판 티켓이 없습니다." });
      }

      // 상품 추첨
      const prize = pickPrize();

      // 티켓 사용 처리
      await db.update(spinTickets)
        .set({
          isUsed: true,
          reward: prize.label,
          rewardType: prize.rewardType,
          rewardAmount: prize.rewardAmount > 0 ? prize.rewardAmount.toString() : null,
          usedAt: new Date(),
        })
        .where(eq(spinTickets.id, ticket.id));

      // 보상 지급 처리
      if (prize.rewardType === "xusd" && prize.rewardAmount > 0) {
        const [user] = await db.select().from(botUsers).where(eq(botUsers.walletAddress, wallet));
        if (user) {
          const current = parseFloat(user.xusdPoints ?? "0");
          await db.update(botUsers)
            .set({ xusdPoints: (current + prize.rewardAmount).toFixed(8) })
            .where(eq(botUsers.walletAddress, wallet));
        }
      } else if (prize.rewardType === "mining_machine") {
        // 10U 상당 채굴기 1개 지급
        await db.insert(miningMachines).values({
          userWallet: wallet,
          machineType: "solo",
          xusdAmount: "10",
          usdtAmount: "0",
          dailyRate: "0.0050",
          status: "active",
        });
      } else if (prize.rewardType === "spin_bonus") {
        // 추가 스핀 티켓 지급
        await db.insert(spinTickets).values({
          walletAddress: wallet,
          source: "spin_bonus",
          sourceRef: ticket.id.toString(),
          isUsed: false,
        });
      }

      return {
        success: true,
        prize: {
          label: prize.label,
          rewardType: prize.rewardType,
          rewardAmount: prize.rewardAmount,
          color: prize.color,
        },
      };
    }),

  // 스핀 상품 목록 (돌림판 UI용)
  getSpinPrizes: publicProcedure.query(() => SPIN_PRIZES),
});

// ─── Admin KYC Router ─────────────────────────────────────────────────────────
export const adminKycRouter = router({
  // KYC 목록 조회
  listKyc: publicProcedure
    .input(z.object({
      status: z.enum(["all", "pending", "approved", "rejected"]).default("all"),
      page: z.number().default(1),
      pageSize: z.number().default(20),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { items: [], total: 0 };
      const offset = (input.page - 1) * input.pageSize;
      let query = db.select().from(kycProfiles);
      if (input.status !== "all") {
        query = query.where(eq(kycProfiles.status, input.status)) as typeof query;
      }
      const items = await query.orderBy(desc(kycProfiles.submittedAt)).limit(input.pageSize).offset(offset);
      const [{ total }] = await db.select({ total: eq(kycProfiles.id, kycProfiles.id) ? db.$count(kycProfiles) : db.$count(kycProfiles) }).from(kycProfiles);
      return { items, total: Number(total) };
    }),

  // KYC 승인
  approveKyc: publicProcedure
    .input(z.object({ walletAddress: z.string(), reviewNote: z.string().optional() }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const wallet = input.walletAddress.toLowerCase();
      const [kyc] = await db.select().from(kycProfiles).where(eq(kycProfiles.walletAddress, wallet));
      if (!kyc) throw new TRPCError({ code: "NOT_FOUND" });

      await db.update(kycProfiles)
        .set({ status: "approved", reviewNote: input.reviewNote, reviewedAt: new Date() })
        .where(eq(kycProfiles.walletAddress, wallet));

      // KYC 완료 돌림판 티켓 지급 (아직 지급 안 된 경우)
      const existingKycTicket = await db.select().from(spinTickets)
        .where(and(eq(spinTickets.walletAddress, wallet), eq(spinTickets.source, "kyc_complete")));
      if (existingKycTicket.length === 0) {
        await db.insert(spinTickets).values({
          walletAddress: wallet,
          source: "kyc_complete",
          isUsed: false,
        });
      }

      // 여권 제출 시 추가 보너스 (10U 채굴기 + 여권 스핀 티켓)
      if (kyc.passportUrl && !kyc.passportBonusGranted) {
        // 10U 채굴기 보너스
        await db.insert(miningMachines).values({
          userWallet: wallet,
          machineType: "solo",
          xusdAmount: "10",
          usdtAmount: "0",
          dailyRate: "0.0050",
          status: "active",
        });
        // 여권 스핀 티켓
        const existingPassportTicket = await db.select().from(spinTickets)
          .where(and(eq(spinTickets.walletAddress, wallet), eq(spinTickets.source, "kyc_passport")));
        if (existingPassportTicket.length === 0) {
          await db.insert(spinTickets).values({
            walletAddress: wallet,
            source: "kyc_passport",
            isUsed: false,
          });
        }
        await db.update(kycProfiles)
          .set({ passportBonusGranted: true })
          .where(eq(kycProfiles.walletAddress, wallet));
      }

      return { success: true, message: "KYC 승인 완료. 돌림판 티켓이 지급되었습니다." };
    }),

  // KYC 거절
  rejectKyc: publicProcedure
    .input(z.object({ walletAddress: z.string(), reviewNote: z.string() }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(kycProfiles)
        .set({ status: "rejected", reviewNote: input.reviewNote, reviewedAt: new Date() })
        .where(eq(kycProfiles.walletAddress, input.walletAddress.toLowerCase()));

      return { success: true, message: "KYC 거절 처리되었습니다." };
    }),

  // 관리자 스핀 티켓 수동 지급
  grantSpinTicket: publicProcedure
    .input(z.object({ walletAddress: z.string(), count: z.number().min(1).max(10) }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const wallet = input.walletAddress.toLowerCase();
      for (let i = 0; i < input.count; i++) {
        await db.insert(spinTickets).values({
          walletAddress: wallet,
          source: "admin_grant",
          isUsed: false,
        });
      }
      return { success: true, message: `돌림판 티켓 ${input.count}개가 지급되었습니다.` };
    }),
});

// ─── 레퍼럴 가입 시 스핀 티켓 지급 헬퍼 ──────────────────────────────────────
export async function grantReferralSpinTicket(inviterWallet: string, inviteeWallet: string) {
  const db = await getDb();
  if (!db) return;
  // 이미 지급된 경우 중복 방지
  const existing = await db.select().from(spinTickets)
    .where(and(
      eq(spinTickets.walletAddress, inviterWallet.toLowerCase()),
      eq(spinTickets.source, "referral_join"),
      eq(spinTickets.sourceRef, inviteeWallet.toLowerCase()),
    ));
  if (existing.length > 0) return;
  await db.insert(spinTickets).values({
    walletAddress: inviterWallet.toLowerCase(),
    source: "referral_join",
    sourceRef: inviteeWallet.toLowerCase(),
    isUsed: false,
  });
}
