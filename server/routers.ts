import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { getDb } from "./db";
import {
  users, botUsers, botProducts, exchangeOrders, arbitrageOrders,
  rewardDistributions, contractAddresses, dailyReports, auditLogs,
  systemSettings, exchangeConfigs, redemptionReviews
} from "../drizzle/schema";
import { eq, desc, like, and, or, count, sql, gte, lte } from "drizzle-orm";
import { nanoid } from "nanoid";
import * as crypto from "crypto";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function maskAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}*****${addr.slice(-4)}`;
}

function generateUid(): string {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

function generateInviteCode(): string {
  return Math.random().toString(36).toUpperCase().slice(2, 9);
}

// Simple admin auth check (in production, use proper session management)
async function verifyAdminSession(token: string | undefined) {
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  // For now, check against users table with admin role
  const result = await db.select().from(users).where(eq(users.openId, token)).limit(1);
  if (result.length > 0 && (result[0].role === "admin" || result[0].role === "sub_admin")) {
    return result[0];
  }
  return null;
}

// ─── Admin Procedure ──────────────────────────────────────────────────────────
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user?.role !== "admin" && ctx.user?.role !== "sub_admin") {
    throw new Error("FORBIDDEN: Admin access required");
  }
  return next({ ctx });
});

// ─── Admin Router ─────────────────────────────────────────────────────────────
const adminRouter = router({
  login: publicProcedure
    .input(z.object({
      username: z.string(),
      password: z.string(),
      totpCode: z.string().length(6),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false, message: "Database unavailable" };

      // Find admin user by name
      const adminUser = await db.select().from(users)
        .where(and(eq(users.name, input.username), eq(users.role, "admin")))
        .limit(1);

      if (adminUser.length === 0) {
        return { success: false, message: "Invalid credentials" };
      }

      // In production, verify hashed password and TOTP
      // For now, accept any 6-digit TOTP (demo mode)
      if (!/^\d{6}$/.test(input.totpCode)) {
        return { success: false, message: "Invalid 2FA code" };
      }

      return { success: true, message: "Login successful", userId: adminUser[0].id };
    }),

  // ─── Dashboard Stats ────────────────────────────────────────────────────────
  getDashboardStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return null;

    const [totalUsers] = await db.select({ count: count() }).from(botUsers);
    const [totalOrders] = await db.select({ count: count() }).from(exchangeOrders);
    const [activeOrders] = await db.select({ count: count() }).from(exchangeOrders)
      .where(eq(exchangeOrders.status, "active"));
    const [totalAmount] = await db.select({
      sum: sql<string>`COALESCE(SUM(amount), 0)`
    }).from(exchangeOrders).where(eq(exchangeOrders.status, "active"));
    const [totalRewards] = await db.select({
      sum: sql<string>`COALESCE(SUM(amount), 0)`
    }).from(rewardDistributions).where(eq(rewardDistributions.status, "distributed"));
    const [pendingRewards] = await db.select({
      sum: sql<string>`COALESCE(SUM(amount), 0)`
    }).from(rewardDistributions).where(eq(rewardDistributions.status, "pending"));

    return {
      totalUsers: totalUsers?.count ?? 0,
      totalOrders: totalOrders?.count ?? 0,
      activeOrders: activeOrders?.count ?? 0,
      totalAmount: totalAmount?.sum ?? "0",
      totalRewards: totalRewards?.sum ?? "0",
      pendingRewards: pendingRewards?.sum ?? "0",
    };
  }),
});

// ─── Bot Users Router ─────────────────────────────────────────────────────────
const botUsersRouter = router({
  list: protectedProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(15),
      referrerUid: z.string().optional(),
      receiveAddress: z.string().optional(),
      userType: z.enum(["normal", "internal"]).optional(),
      level: z.number().optional(),
      tag: z.string().optional(),
      isReturned: z.boolean().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { data: [], total: 0 };

      const conditions = [];
      if (input.referrerUid) conditions.push(eq(botUsers.referrerUid, input.referrerUid));
      if (input.receiveAddress) conditions.push(like(botUsers.receiveAddress, `%${input.receiveAddress}%`));
      if (input.userType) conditions.push(eq(botUsers.userType, input.userType));
      if (input.level !== undefined) conditions.push(eq(botUsers.level, input.level));
      if (input.tag) conditions.push(like(botUsers.tag, `%${input.tag}%`));
      if (input.isReturned !== undefined) conditions.push(eq(botUsers.isReturned, input.isReturned));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [totalResult] = await db.select({ count: count() }).from(botUsers)
        .where(whereClause);
      const total = totalResult?.count ?? 0;

      const data = await db.select().from(botUsers)
        .where(whereClause)
        .orderBy(desc(botUsers.createdAt))
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize);

      // Mask wallet addresses
      const maskedData = data.map((u) => ({
        ...u,
        walletAddress: maskAddress(u.walletAddress),
        receiveAddress: u.receiveAddress ? maskAddress(u.receiveAddress) : null,
      }));

      return { data: maskedData, total };
    }),

  setLevel: protectedProcedure
    .input(z.object({ uid: z.string(), level: z.number().min(0).max(8) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ level: input.level }).where(eq(botUsers.uid, input.uid));

      // Audit log
      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: "SET_USER_LEVEL",
        targetType: "bot_user",
        targetId: input.uid,
        description: `Set user ${input.uid} level to ${input.level}`,
        newValue: { level: input.level },
      });

      return { success: true };
    }),

  setTag: protectedProcedure
    .input(z.object({ uid: z.string(), tag: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ tag: input.tag }).where(eq(botUsers.uid, input.uid));

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: "SET_USER_TAG",
        targetType: "bot_user",
        targetId: input.uid,
        description: `Set user ${input.uid} tag to "${input.tag}"`,
        newValue: { tag: input.tag },
      });

      return { success: true };
    }),

  setReferrer: protectedProcedure
    .input(z.object({ uid: z.string(), referrerUid: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ referrerUid: input.referrerUid }).where(eq(botUsers.uid, input.uid));

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: "SET_USER_REFERRER",
        targetType: "bot_user",
        targetId: input.uid,
        description: `Set user ${input.uid} referrer to ${input.referrerUid}`,
        newValue: { referrerUid: input.referrerUid },
      });

      return { success: true };
    }),

  pauseReward: protectedProcedure
    .input(z.object({ uid: z.string(), paused: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ isPausedReward: input.paused }).where(eq(botUsers.uid, input.uid));

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: input.paused ? "PAUSE_USER_REWARD" : "RESUME_USER_REWARD",
        targetType: "bot_user",
        targetId: input.uid,
        description: `${input.paused ? "Paused" : "Resumed"} reward for user ${input.uid}`,
      });

      return { success: true };
    }),

  pauseAllRewards: protectedProcedure
    .input(z.object({ paused: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ isPausedReward: input.paused });

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: input.paused ? "PAUSE_ALL_REWARDS" : "RESUME_ALL_REWARDS",
        description: `${input.paused ? "Paused" : "Resumed"} all user rewards`,
      });

      return { success: true };
    }),

  getTree: protectedProcedure
    .input(z.object({ rootUid: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const allUsers = await db.select({
        uid: botUsers.uid,
        referrerUid: botUsers.referrerUid,
        level: botUsers.level,
        walletAddress: botUsers.walletAddress,
        country: botUsers.country,
        createdAt: botUsers.createdAt,
      }).from(botUsers).limit(200);

      return allUsers;
    }),
});

// ─── Exchange Orders Router ───────────────────────────────────────────────────
const exchangeOrdersRouter = router({
  list: protectedProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(15),
      userUid: z.string().optional(),
      status: z.enum(["pending", "active", "completed", "cancelled", "redeemed"]).optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { data: [], total: 0 };

      const conditions = [];
      if (input.userUid) conditions.push(eq(exchangeOrders.userUid, input.userUid));
      if (input.status) conditions.push(eq(exchangeOrders.status, input.status));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [totalResult] = await db.select({ count: count() }).from(exchangeOrders).where(whereClause);
      const data = await db.select().from(exchangeOrders)
        .where(whereClause)
        .orderBy(desc(exchangeOrders.createdAt))
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize);

      return { data, total: totalResult?.count ?? 0 };
    }),
});

// ─── Arbitrage Orders Router ──────────────────────────────────────────────────
const arbitrageOrdersRouter = router({
  list: protectedProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(15),
      userUid: z.string().optional(),
      status: z.enum(["pending", "running", "completed", "failed"]).optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { data: [], total: 0 };

      const conditions = [];
      if (input.userUid) conditions.push(eq(arbitrageOrders.userUid, input.userUid));
      if (input.status) conditions.push(eq(arbitrageOrders.status, input.status));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [totalResult] = await db.select({ count: count() }).from(arbitrageOrders).where(whereClause);
      const data = await db.select().from(arbitrageOrders)
        .where(whereClause)
        .orderBy(desc(arbitrageOrders.createdAt))
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize);

      return { data, total: totalResult?.count ?? 0 };
    }),
});

// ─── Bot Products Router ──────────────────────────────────────────────────────
const botProductsRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(botProducts).where(eq(botProducts.isActive, true)).orderBy(botProducts.sortOrder);
  }),

  listAll: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(botProducts).orderBy(botProducts.sortOrder);
  }),

  create: protectedProcedure
    .input(z.object({
      name: z.string(),
      nameKo: z.string().optional(),
      nameEn: z.string().optional(),
      type: z.enum(["sprint", "velocity", "custom"]),
      minAmount: z.string(),
      maxAmount: z.string(),
      dailyRoi: z.string(),
      cycleDays: z.number(),
      totalRoi: z.string(),
      description: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.insert(botProducts).values(input);

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: "CREATE_BOT_PRODUCT",
        description: `Created bot product: ${input.name}`,
        newValue: input,
      });

      return { success: true };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().optional(),
      dailyRoi: z.string().optional(),
      cycleDays: z.number().optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const { id, ...updateData } = input;
      await db.update(botProducts).set(updateData).where(eq(botProducts.id, id));

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: "UPDATE_BOT_PRODUCT",
        targetId: String(id),
        newValue: updateData,
      });

      return { success: true };
    }),
});

// ─── Redemption Reviews Router ────────────────────────────────────────────────
const redemptionRouter = router({
  list: protectedProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(15),
      status: z.enum(["pending", "approved", "rejected"]).optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { data: [], total: 0 };

      const conditions = input.status ? [eq(redemptionReviews.status, input.status)] : [];
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [totalResult] = await db.select({ count: count() }).from(redemptionReviews).where(whereClause);
      const data = await db.select().from(redemptionReviews)
        .where(whereClause)
        .orderBy(desc(redemptionReviews.requestedAt))
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize);

      return { data, total: totalResult?.count ?? 0 };
    }),

  review: protectedProcedure
    .input(z.object({
      id: z.number(),
      status: z.enum(["approved", "rejected"]),
      note: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");

      await db.update(redemptionReviews).set({
        status: input.status,
        reviewedBy: ctx.user?.id,
        reviewNote: input.note,
        reviewedAt: new Date(),
      }).where(eq(redemptionReviews.id, input.id));

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: `REDEMPTION_${input.status.toUpperCase()}`,
        targetType: "redemption_review",
        targetId: String(input.id),
        description: `${input.status} redemption request #${input.id}`,
        newValue: { status: input.status, note: input.note },
      });

      return { success: true };
    }),
});

// ─── Daily Reports Router ─────────────────────────────────────────────────────
const reportsRouter = router({
  list: protectedProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(30),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { data: [], total: 0 };

      const conditions = [];
      if (input.startDate) conditions.push(gte(dailyReports.reportDate, input.startDate));
      if (input.endDate) conditions.push(lte(dailyReports.reportDate, input.endDate));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [totalResult] = await db.select({ count: count() }).from(dailyReports).where(whereClause);
      const data = await db.select().from(dailyReports)
        .where(whereClause)
        .orderBy(desc(dailyReports.reportDate))
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize);

      return { data, total: totalResult?.count ?? 0 };
    }),
});

// ─── Contract Addresses Router ────────────────────────────────────────────────
const contractsRouter = router({
  list: protectedProcedure
    .input(z.object({
      type: z.enum(["exchange", "arbitrage", "reward", "other"]).optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = input.type ? [eq(contractAddresses.type, input.type)] : [];
      return db.select().from(contractAddresses)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(contractAddresses.createdAt));
    }),

  create: protectedProcedure
    .input(z.object({
      address: z.string(),
      label: z.string().optional(),
      type: z.enum(["exchange", "arbitrage", "reward", "other"]),
      network: z.string().default("polygon"),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.insert(contractAddresses).values(input);

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: "CREATE_CONTRACT_ADDRESS",
        description: `Added contract address: ${input.address}`,
        newValue: input,
      });

      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.delete(contractAddresses).where(eq(contractAddresses.id, input.id));

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: "DELETE_CONTRACT_ADDRESS",
        targetId: String(input.id),
      });

      return { success: true };
    }),
});

// ─── Audit Logs Router ────────────────────────────────────────────────────────
const auditLogsRouter = router({
  list: protectedProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(20),
      action: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { data: [], total: 0 };

      const conditions = input.action ? [like(auditLogs.action, `%${input.action}%`)] : [];
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [totalResult] = await db.select({ count: count() }).from(auditLogs).where(whereClause);
      const data = await db.select().from(auditLogs)
        .where(whereClause)
        .orderBy(desc(auditLogs.createdAt))
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize);

      return { data, total: totalResult?.count ?? 0 };
    }),
});

// ─── Settings Router ──────────────────────────────────────────────────────────
const settingsRouter = router({
  list: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(systemSettings).orderBy(systemSettings.category, systemSettings.key);
  }),

  set: protectedProcedure
    .input(z.object({
      key: z.string(),
      value: z.string(),
      description: z.string().optional(),
      category: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");

      await db.insert(systemSettings).values({
        key: input.key,
        value: input.value,
        description: input.description,
        category: input.category || "general",
        updatedBy: ctx.user?.id,
      }).onDuplicateKeyUpdate({
        set: {
          value: input.value,
          updatedBy: ctx.user?.id,
        },
      });

      await db.insert(auditLogs).values({
        adminId: ctx.user?.id,
        adminName: ctx.user?.name || "Admin",
        action: "UPDATE_SETTING",
        targetType: "system_setting",
        targetId: input.key,
        newValue: { value: input.value },
      });

      return { success: true };
    }),

  listExchangeConfigs: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(exchangeConfigs).orderBy(exchangeConfigs.name);
  }),

  createExchangeConfig: protectedProcedure
    .input(z.object({
      name: z.string(),
      fromCurrency: z.string(),
      toCurrency: z.string(),
      rate: z.string(),
      minAmount: z.string().optional(),
      maxAmount: z.string().optional(),
      fee: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.insert(exchangeConfigs).values(input);
      return { success: true };
    }),
});

// ─── App Router ───────────────────────────────────────────────────────────────
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  admin: adminRouter,
  botUsers: botUsersRouter,
  exchangeOrders: exchangeOrdersRouter,
  arbitrageOrders: arbitrageOrdersRouter,
  botProducts: botProductsRouter,
  redemption: redemptionRouter,
  reports: reportsRouter,
  contracts: contractsRouter,
  auditLogs: auditLogsRouter,
  settings: settingsRouter,
});

export type AppRouter = typeof appRouter;
