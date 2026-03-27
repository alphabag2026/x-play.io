import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { getDb } from "./db";
import {
  users, botUsers, botProducts, exchangeOrders, arbitrageOrders,
  rewardDistributions, contractAddresses, dailyReports, auditLogs,
  systemSettings, exchangeConfigs, redemptionReviews, adminSessions, levelLimits, refundRequests, notifications
} from "../drizzle/schema";
import { eq, desc, like, and, or, count, sql, gte, lte, sum } from "drizzle-orm";
import { nanoid } from "nanoid";
import { hashPassword, verifyPassword, generateTotpSecret, generateQRCode, verifyTotp, generateBackupCodes, verifyBackupCode } from "./totp";
import { broadcastNewOrder, broadcastNewUser, broadcastRedemptionRequest, broadcastOrderUpdate } from "./realtime";
import { walletRouter } from "./routers/wallet";
import { notifyAdminNewUser, notifyAdminRedemptionRequest, notifyAdminLargeOrder, notifyRedemptionStatus, isTelegramConfigured, sendMessage, notifyPaymentApproved, notifyPaymentRejected, notifyAdminNewPayment } from "./telegram";
import { transferUSDT, isAutoTransferConfigured, getPayoutWalletBalance, setPrivateKeyFromDb } from "./usdtTransfer";
import { encryptData, decryptData, maskPrivateKey, isEncrypted } from "./encryption";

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

// Verify admin session token from adminSessions table
async function verifyAdminSessionToken(token: string | undefined) {
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  const result = await db.select({
    sessionId: adminSessions.id,
    userId: adminSessions.userId,
    sessionToken: adminSessions.sessionToken,
    expiresAt: adminSessions.expiresAt,
    userName: users.name,
    userRole: users.role,
    userId2: users.id,
  })
    .from(adminSessions)
    .innerJoin(users, eq(adminSessions.userId, users.id))
    .where(eq(adminSessions.sessionToken, token))
    .limit(1);

  if (result.length === 0) return null;
  const session = result[0];

  // Check expiry
  if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
    return null;
  }

  if (session.userRole !== "admin" && session.userRole !== "sub_admin") return null;

  return {
    id: session.userId2,
    name: session.userName,
    role: session.userRole,
  };
}

// Get admin notification chat ID from settings
async function getAdminTelegramChatId(): Promise<string | null> {
  const db = await getDb();
  if (!db) return null;
  const setting = await db.select().from(systemSettings)
    .where(eq(systemSettings.key, "admin_telegram_chat_id")).limit(1);
  return setting[0]?.value ?? null;
}

// ─── Custom Admin Procedure (token-based, no Manus OAuth required) ────────────
// Reads X-Admin-Token header and validates against adminSessions table
// Also supports DEMO_ADMIN_TOKEN for demo mode access
const DEMO_ADMIN_TOKEN = "DEMO_ADMIN_SESSION_TOKEN_XPLAYBOT";
const customAdminProcedure = publicProcedure.use(async ({ ctx, next }) => {
  const token = (ctx.req.headers["x-admin-token"] as string) || "";
  // Demo mode bypass
  if (token === DEMO_ADMIN_TOKEN) {
    return next({ ctx: { ...ctx, adminUser: { id: 0, name: "DemoAdmin", role: "admin" } } });
  }
  const admin = await verifyAdminSessionToken(token);
  if (!admin) {
    const { TRPCError } = await import("@trpc/server");
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Admin authentication required" });
  }
  return next({ ctx: { ...ctx, adminUser: admin } });
});

// ─── Admin Router ─────────────────────────────────────────────────────────────
const adminRouter = router({
  // ─── Demo Login (no password/2FA required) ─────────────────────────────
  demoLogin: publicProcedure
    .mutation(async () => {
      return {
        success: true,
        message: "Demo login successful",
        userId: 0,
        sessionToken: DEMO_ADMIN_TOKEN,
        username: "DemoAdmin",
        role: "admin",
        totpEnabled: false,
        totpConfigured: false,
      };
    }),

  login: publicProcedure
    .input(z.object({
      username: z.string(),
      password: z.string(),
      totpCode: z.string().length(6),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false, message: "Database unavailable" };

      // Find admin user by name (admin or sub_admin)
      const adminUser = await db.select().from(users)
        .where(and(
          eq(users.name, input.username),
          or(eq(users.role, "admin"), eq(users.role, "sub_admin"))
        ))
        .limit(1);

      if (adminUser.length === 0) {
        return { success: false, message: "Invalid credentials" };
      }

      const user = adminUser[0];

      // Verify password (if hash exists, use bcrypt; otherwise fallback for initial setup)
      if (user.passwordHash) {
        const passwordValid = await verifyPassword(input.password, user.passwordHash);
        if (!passwordValid) {
          return { success: false, message: "Invalid credentials" };
        }
      }

      // Verify TOTP
      if (user.totpEnabled && user.totpSecret) {
        // 2FA is enabled — strict verification required
        const totpValid = verifyTotp(input.totpCode, user.totpSecret);
        if (!totpValid) {
          // Try backup code as fallback
          if (user.backupCodes && Array.isArray(user.backupCodes) && user.backupCodes.length > 0) {
            const backupResult = verifyBackupCode(input.totpCode, user.backupCodes as string[]);
            if (backupResult.valid) {
              // Consume the backup code
              await db.update(users).set({ backupCodes: backupResult.remainingCodes }).where(eq(users.id, user.id));
              // Continue login — backup code accepted
            } else {
              return { success: false, message: "Invalid 2FA code. Please check your Google Authenticator app or use a backup code." };
            }
          } else {
            return { success: false, message: "Invalid 2FA code. Please check your Google Authenticator app." };
          }
        }
      } else if (user.totpSecret && !user.totpEnabled) {
        // TOTP secret exists but not yet enabled — allow login with any 6-digit code
        if (!/^\d{6}$/.test(input.totpCode)) {
          return { success: false, message: "Invalid 2FA code format" };
        }
      } else {
        // No TOTP configured at all — accept any 6-digit code
        if (!/^\d{6}$/.test(input.totpCode)) {
          return { success: false, message: "Invalid 2FA code format" };
        }
      }

      // Create session token
      const sessionToken = nanoid(64);
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h
      const ipAddress = ctx.req.headers["x-forwarded-for"] as string || "unknown";
      const userAgent = ctx.req.headers["user-agent"] || "unknown";

      await db.insert(adminSessions).values({
        userId: user.id,
        sessionToken,
        ipAddress,
        userAgent,
        expiresAt,
      });

      return {
        success: true,
        message: "Login successful",
        userId: user.id,
        sessionToken,
        username: user.name,
        role: user.role,
        totpEnabled: user.totpEnabled,
        totpConfigured: !!user.totpSecret,
      };
    }),

  // ─── Setup Admin Account ─────────────────────────────────────────────────────
  setupAdmin: publicProcedure
    .input(z.object({
      username: z.string().min(3),
      password: z.string().min(6),
      setupKey: z.string(), // One-time setup key from env
    }))
    .mutation(async ({ input }) => {
      const expectedKey = process.env.ADMIN_SETUP_KEY || "xplaybot-setup-2024";
      if (input.setupKey !== expectedKey) {
        return { success: false, message: "Invalid setup key" };
      }
      const db = await getDb();
      if (!db) return { success: false, message: "Database unavailable" };

      const passwordHash = await hashPassword(input.password);
      const totpData = generateTotpSecret();
      const qrCode = await generateQRCode(totpData.otpauth_url);

      // Check if admin already exists
      const existing = await db.select().from(users)
        .where(and(eq(users.name, input.username), eq(users.role, "admin")))
        .limit(1);

      if (existing.length > 0) {
        // Update existing admin
        await db.update(users)
          .set({ passwordHash, totpSecret: totpData.secret, totpEnabled: false })
          .where(eq(users.id, existing[0].id));
      } else {
        // Create new admin
        await db.insert(users).values({
          openId: `admin-${nanoid(16)}`,
          name: input.username,
          role: "admin",
          passwordHash,
          totpSecret: totpData.secret,
          totpEnabled: false,
          loginMethod: "password",
        });
      }

      return {
        success: true,
        message: "Admin account configured",
        totpSecret: totpData.secret,
        qrCode,
        instructions: "Scan the QR code with Google Authenticator, then enable 2FA via the admin panel.",
      };
    }),

  // ─── Enable/Disable TOTP ─────────────────────────────────────────────────────
  enableTotp: publicProcedure
    .input(z.object({
      username: z.string(),
      password: z.string(),
      totpCode: z.string().length(6),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false, message: "Database unavailable" };

      const adminUser = await db.select().from(users)
        .where(and(
          eq(users.name, input.username),
          or(eq(users.role, "admin"), eq(users.role, "sub_admin"))
        ))
        .limit(1);

      if (adminUser.length === 0) return { success: false, message: "User not found" };
      const user = adminUser[0];

      if (user.passwordHash) {
        const valid = await verifyPassword(input.password, user.passwordHash);
        if (!valid) return { success: false, message: "Invalid password" };
      }

      if (!user.totpSecret) return { success: false, message: "TOTP not configured" };

      const totpValid = verifyTotp(input.totpCode, user.totpSecret);
      if (!totpValid) return { success: false, message: "Invalid TOTP code" };

      // Generate backup codes on 2FA enable
      const backupCodes = generateBackupCodes(10);
      await db.update(users).set({ totpEnabled: true, backupCodes }).where(eq(users.id, user.id));
      return { success: true, message: "2FA enabled successfully", backupCodes };
    }),

  // ─── Get TOTP QR Code ─────────────────────────────────────────────────────────
  getTotpQR: publicProcedure
    .input(z.object({ username: z.string(), password: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false, qrCode: null };

      const adminUser = await db.select().from(users)
        .where(and(
          eq(users.name, input.username),
          or(eq(users.role, "admin"), eq(users.role, "sub_admin"))
        ))
        .limit(1);

      if (adminUser.length === 0) return { success: false, qrCode: null };
      const user = adminUser[0];

      if (user.passwordHash) {
        const valid = await verifyPassword(input.password, user.passwordHash);
        if (!valid) return { success: false, qrCode: null };
      }

      if (!user.totpSecret) {
        // Generate new secret
        const totpData = generateTotpSecret();
        await db.update(users).set({ totpSecret: totpData.secret }).where(eq(users.id, user.id));
        const qrCode = await generateQRCode(totpData.otpauth_url);
        return { success: true, qrCode, secret: totpData.secret };
      }

      const qrCode = await generateQRCode(
        `otpauth://totp/XPlayBot:${user.name}?secret=${user.totpSecret}&issuer=XPlayBot`
      );
      return { success: true, qrCode, secret: user.totpSecret };
    }),

   // ─── Reset TOTP (Admin only) ───────────────────────────────────────────
  resetTotp: customAdminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false, message: "Database unavailable" };

      const [targetUser] = await db.select().from(users).where(eq(users.id, input.userId)).limit(1);
      if (!targetUser) return { success: false, message: "User not found" };

      await db.update(users)
        .set({ totpEnabled: false, totpSecret: null })
        .where(eq(users.id, input.userId));

      // Audit log
      await db.insert(auditLogs).values({
        action: "reset_totp",
        targetType: "user",
        targetId: String(input.userId),
        description: `Admin reset 2FA for user: ${targetUser.name || targetUser.openId}`,
        adminName: "admin",
      });

      return { success: true, message: `2FA has been reset for ${targetUser.name || "user"}` };
    }),

  // ─── Regenerate Backup Codes ────────────────────────────────────────────
  regenerateBackupCodes: publicProcedure
    .input(z.object({
      username: z.string(),
      password: z.string(),
      totpCode: z.string().length(6),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false, message: "Database unavailable", backupCodes: [] as string[] };

      const adminUser = await db.select().from(users)
        .where(and(
          eq(users.name, input.username),
          or(eq(users.role, "admin"), eq(users.role, "sub_admin"))
        ))
        .limit(1);

      if (adminUser.length === 0) return { success: false, message: "User not found", backupCodes: [] as string[] };
      const user = adminUser[0];

      if (user.passwordHash) {
        const valid = await verifyPassword(input.password, user.passwordHash);
        if (!valid) return { success: false, message: "Invalid password", backupCodes: [] as string[] };
      }

      if (!user.totpEnabled || !user.totpSecret) {
        return { success: false, message: "2FA is not enabled", backupCodes: [] as string[] };
      }

      const totpValid = verifyTotp(input.totpCode, user.totpSecret);
      if (!totpValid) return { success: false, message: "Invalid TOTP code", backupCodes: [] as string[] };

      const newBackupCodes = generateBackupCodes(10);
      await db.update(users).set({ backupCodes: newBackupCodes }).where(eq(users.id, user.id));
      return { success: true, message: "Backup codes regenerated", backupCodes: newBackupCodes };
    }),

  // ─── List Admin Users (for 2FA management) ─────────────────────────────
  listAdminUsers: customAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      totpEnabled: users.totpEnabled,
      createdAt: users.createdAt,
      lastSignedIn: users.lastSignedIn,
    }).from(users)
      .where(or(eq(users.role, "admin"), eq(users.role, "sub_admin")))
      .orderBy(desc(users.createdAt));
  }),

  // ─── Telegram Settings ────────────────────────────────────────────────
  getTelegramStatus: publicProcedure.query(async () => {
    return { configured: isTelegramConfigured() };
  }),

  sendTestNotification: publicProcedure
    .input(z.object({ chatId: z.string(), message: z.string() }))
    .mutation(async ({ input }) => {
      const sent = await sendMessage({ chatId: input.chatId, text: input.message });
      return { success: sent };
    }),

  // ─── Dashboard Stats (custom admin token auth) ────────────────────────────────
  getDashboardStats: customAdminProcedure.query(async () => {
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

  getChartData: customAdminProcedure
    .input(z.object({ days: z.number().min(1).max(90).default(7) }).optional())
    .query(async ({ input }) => {
    const db = await getDb();
    if (!db) return [];
    const days = input?.days ?? 7;
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      const startTs = startOfDay.getTime();
      const endTs = endOfDay.getTime();
      const [newUsers] = await db.select({ count: count() }).from(botUsers)
        .where(and(gte(botUsers.createdAt, startOfDay), lte(botUsers.createdAt, endOfDay)));
      const [newOrders] = await db.select({ count: count() }).from(exchangeOrders)
        .where(and(gte(exchangeOrders.createdAt, startOfDay), lte(exchangeOrders.createdAt, endOfDay)));
      const [dayAmount] = await db.select({
        sum: sql<string>`COALESCE(SUM(amount), 0)`
      }).from(exchangeOrders)
        .where(and(gte(exchangeOrders.createdAt, startOfDay), lte(exchangeOrders.createdAt, endOfDay)));
      result.push({
        date: `${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')}`,
        users: newUsers?.count ?? 0,
        orders: newOrders?.count ?? 0,
        amount: parseFloat(dayAmount?.sum ?? "0"),
      });
    }
    return result;
  }),

  // Get pending payment orders
  getPendingPayments: customAdminProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return [];
      return db.select({
        id: exchangeOrders.id,
        orderId: exchangeOrders.orderId,
        userUid: exchangeOrders.userUid,
        amount: exchangeOrders.amount,
        currency: exchangeOrders.currency,
        txHash: exchangeOrders.txHash,
        status: exchangeOrders.status,
        createdAt: exchangeOrders.createdAt,
        productName: botProducts.name,
        productNameKo: botProducts.nameKo,
        cycleDays: botProducts.cycleDays,
        dailyRoi: exchangeOrders.dailyRoi,
        nickname: botUsers.nickname,
        walletAddress: botUsers.walletAddress,
      })
        .from(exchangeOrders)
        .leftJoin(botProducts, eq(exchangeOrders.botProductId, botProducts.id))
        .leftJoin(botUsers, eq(exchangeOrders.userUid, botUsers.uid))
        .where(eq(exchangeOrders.status, "pending"))
        .orderBy(desc(exchangeOrders.createdAt));
    }),

  // Approve payment - activate the order
  approvePayment: customAdminProcedure
    .input(z.object({ orderId: z.string() }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const order = await db.select().from(exchangeOrders)
        .where(and(eq(exchangeOrders.orderId, input.orderId), eq(exchangeOrders.status, "pending")))
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Pending order not found" });
      }

      const o = order[0];
      // Get product for cycle days
      const product = o.botProductId ? await db.select().from(botProducts).where(eq(botProducts.id, o.botProductId)).limit(1) : [];
      const cycleDays = product.length > 0 ? product[0].cycleDays : 30;

      const startedAt = new Date();
      const expiresAt = new Date(startedAt.getTime() + cycleDays * 24 * 60 * 60 * 1000);

      await db.update(exchangeOrders)
        .set({ status: "active", startedAt, expiresAt })
        .where(eq(exchangeOrders.orderId, input.orderId));

      // Send telegram notification to user
      if (isTelegramConfigured()) {
        try {
          const user = await db.select().from(botUsers).where(eq(botUsers.uid, o.userUid)).limit(1);
          if (user.length > 0 && user[0].telegramChatId) {
            await notifyPaymentApproved(user[0].telegramChatId, {
              orderId: input.orderId,
              amount: String(o.amount),
              product: product.length > 0 ? (product[0].nameKo || product[0].name) : "Bot",
              cycleDays,
            });
          }
        } catch (e) { console.error("[Telegram] notify error:", e); }
      }

      return { success: true, message: "Payment approved, bot activated" };
    }),

  // Reject payment - cancel the order
  rejectPayment: customAdminProcedure
    .input(z.object({ orderId: z.string(), reason: z.string().optional() }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const order = await db.select().from(exchangeOrders)
        .where(and(eq(exchangeOrders.orderId, input.orderId), eq(exchangeOrders.status, "pending")))
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Pending order not found" });
      }

      await db.update(exchangeOrders)
        .set({ status: "cancelled" })
        .where(eq(exchangeOrders.orderId, input.orderId));

      // Send telegram notification to user
      if (isTelegramConfigured()) {
        try {
          const user = await db.select().from(botUsers).where(eq(botUsers.uid, order[0].userUid)).limit(1);
          if (user.length > 0 && user[0].telegramChatId) {
            await notifyPaymentRejected(user[0].telegramChatId, {
              orderId: input.orderId,
              amount: String(order[0].amount),
              reason: input.reason,
            });
          }
        } catch (e) { console.error("[Telegram] notify error:", e); }
      }

      return { success: true, message: "Payment rejected" };
    }),

  // Update deposit address setting
  updatePaymentSettings: customAdminProcedure
    .input(z.object({
      depositAddress: z.string().optional(),
      network: z.string().optional(),
      notice: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      if (input.depositAddress !== undefined) {
        await db.update(systemSettings).set({ value: input.depositAddress }).where(eq(systemSettings.key, "deposit_address"));
      }
      if (input.network !== undefined) {
        await db.update(systemSettings).set({ value: input.network }).where(eq(systemSettings.key, "deposit_network"));
      }
      if (input.notice !== undefined) {
        await db.update(systemSettings).set({ value: input.notice }).where(eq(systemSettings.key, "payment_notice"));
      }
      return { success: true };
    }),

  // ─── Cron Job Management ───
  getCronStatus: customAdminProcedure.query(async () => {
    const { getLastCronResult, isCronRunning } = await import("./cronjob");
    return {
      running: isCronRunning(),
      lastResult: getLastCronResult(),
    };
  }),

  runCronManually: customAdminProcedure.mutation(async () => {
    const { runDailyRoiDistribution } = await import("./cronjob");
    const result = await runDailyRoiDistribution();
    return result;
  }),

  // ─── CSV Export ───
  exportUsers: customAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { csv: "" };
    const rows = await db.select().from(botUsers).orderBy(desc(botUsers.createdAt));
    const headers = ["uid","walletAddress","referrerUid","inviteCode","level","tag","isReturned","pendingAmount","threshold","receiveAddress","isPausedReward","isActive","nickname","createdAt"];
    const csvRows = rows.map(r => headers.map(h => {
      const val = (r as any)[h];
      if (val instanceof Date) return val.toISOString();
      if (val === null || val === undefined) return "";
      return String(val).replace(/,/g, " ");
    }).join(","));
    return { csv: [headers.join(","), ...csvRows].join("\n") };
  }),

  exportOrders: customAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { csv: "" };
    const rows = await db.select().from(exchangeOrders).orderBy(desc(exchangeOrders.createdAt));
    const headers = ["orderId","userUid","amount","currency","status","dailyRoi","totalEarned","txHash","createdAt"];
    const csvRows = rows.map(r => headers.map(h => {
      const val = (r as any)[h];
      if (val instanceof Date) return val.toISOString();
      if (val === null || val === undefined) return "";
      return String(val).replace(/,/g, " ");
    }).join(","));
    return { csv: [headers.join(","), ...csvRows].join("\n") };
  }),

  exportRewards: customAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { csv: "" };
    const rows = await db.select().from(rewardDistributions).orderBy(desc(rewardDistributions.createdAt));
    const headers = ["id","userUid","orderId","amount","type","status","distributedAt","createdAt"];
    const csvRows = rows.map(r => headers.map(h => {
      const val = (r as any)[h];
      if (val instanceof Date) return val.toISOString();
      if (val === null || val === undefined) return "";
      return String(val).replace(/,/g, " ");
    }).join(","));
    return { csv: [headers.join(","), ...csvRows].join("\n") };
  }),
});
// ─── Bot Users Router (custom admin token auth) ─────────────────────────────────────────
const botUsersRouter = router({
  list: customAdminProcedure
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

  setLevel: customAdminProcedure
    .input(z.object({ uid: z.string(), level: z.number().min(0).max(8) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ level: input.level }).where(eq(botUsers.uid, input.uid));

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "SET_USER_LEVEL",
        targetType: "bot_user",
        targetId: input.uid,
        description: `Set user ${input.uid} level to ${input.level}`,
        newValue: { level: input.level },
      });

      return { success: true };
    }),

  setTag: customAdminProcedure
    .input(z.object({ uid: z.string(), tag: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ tag: input.tag }).where(eq(botUsers.uid, input.uid));

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "SET_USER_TAG",
        targetType: "bot_user",
        targetId: input.uid,
        description: `Set user ${input.uid} tag to "${input.tag}"`,
        newValue: { tag: input.tag },
      });

      return { success: true };
    }),

  setReferrer: customAdminProcedure
    .input(z.object({ uid: z.string(), referrerUid: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ referrerUid: input.referrerUid }).where(eq(botUsers.uid, input.uid));

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "SET_USER_REFERRER",
        targetType: "bot_user",
        targetId: input.uid,
        description: `Set user ${input.uid} referrer to ${input.referrerUid}`,
        newValue: { referrerUid: input.referrerUid },
      });

      return { success: true };
    }),

  pauseReward: customAdminProcedure
    .input(z.object({ uid: z.string(), paused: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ isPausedReward: input.paused }).where(eq(botUsers.uid, input.uid));

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: input.paused ? "PAUSE_USER_REWARD" : "RESUME_USER_REWARD",
        targetType: "bot_user",
        targetId: input.uid,
        description: `${input.paused ? "Paused" : "Resumed"} reward for user ${input.uid}`,
      });

      return { success: true };
    }),

  pauseAllRewards: customAdminProcedure
    .input(z.object({ paused: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ isPausedReward: input.paused });

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: input.paused ? "PAUSE_ALL_REWARDS" : "RESUME_ALL_REWARDS",
        description: `${input.paused ? "Paused" : "Resumed"} all user rewards`,
      });

      return { success: true };
    }),

  getTree: customAdminProcedure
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

  setIsReturned: customAdminProcedure
    .input(z.object({ uid: z.string(), isReturned: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ isReturned: input.isReturned }).where(eq(botUsers.uid, input.uid));
      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "SET_USER_RETURNED",
        targetType: "bot_user",
        targetId: input.uid,
        description: `Set user ${input.uid} isReturned to ${input.isReturned}`,
        newValue: { isReturned: input.isReturned },
      });
      return { success: true };
    }),

  setThreshold: customAdminProcedure
    .input(z.object({ uid: z.string(), threshold: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(botUsers).set({ threshold: input.threshold }).where(eq(botUsers.uid, input.uid));
      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "SET_USER_THRESHOLD",
        targetType: "bot_user",
        targetId: input.uid,
        description: `Set user ${input.uid} threshold to ${input.threshold}`,
        newValue: { threshold: input.threshold },
      });
      return { success: true };
    }),

  getDetail: customAdminProcedure
    .input(z.object({ uid: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [user] = await db.select().from(botUsers).where(eq(botUsers.uid, input.uid)).limit(1);
      if (!user) return null;
      const orders = await db.select().from(exchangeOrders)
        .where(eq(exchangeOrders.userUid, input.uid))
        .orderBy(desc(exchangeOrders.createdAt)).limit(20);
      const rewards = await db.select().from(rewardDistributions)
        .where(eq(rewardDistributions.userUid, input.uid))
        .orderBy(desc(rewardDistributions.createdAt)).limit(20);
      const [totalInvested] = await db.select({
        sum: sql<string>`COALESCE(SUM(amount), 0)`
      }).from(exchangeOrders).where(eq(exchangeOrders.userUid, input.uid));
      const [totalEarned] = await db.select({
        sum: sql<string>`COALESCE(SUM(amount), 0)`
      }).from(rewardDistributions)
        .where(and(eq(rewardDistributions.userUid, input.uid), eq(rewardDistributions.status, "distributed")));
      return {
        user: { ...user, walletAddress: user.walletAddress, receiveAddress: user.receiveAddress },
        orders,
        rewards,
        totalInvested: totalInvested?.sum ?? "0",
        totalEarned: totalEarned?.sum ?? "0",
      };
    }),
});
// ─── Exchange Orders Routerr ───────────────────────────────────────────────────
const exchangeOrdersRouter = router({
  list: customAdminProcedure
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
  list: customAdminProcedure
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

  listAll: customAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(botProducts).orderBy(botProducts.sortOrder);
  }),

  create: customAdminProcedure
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
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "CREATE_BOT_PRODUCT",
        description: `Created bot product: ${input.name}`,
        newValue: input,
      });

      return { success: true };
    }),

  update: customAdminProcedure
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
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "UPDATE_BOT_PRODUCT",
        targetId: String(id),
        newValue: updateData,
      });

      return { success: true };
    }),

  // ─── Bulk Update ROI ────────────────────────────────────────────────────────
  bulkUpdateRoi: customAdminProcedure
    .input(z.object({
      adjustments: z.array(z.object({
        productId: z.number(),
        newDailyRoi: z.string(),
        newTotalRoi: z.string().optional(),
      })),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");

      const results: { productId: number; oldRoi: string; newRoi: string; name: string }[] = [];

      for (const adj of input.adjustments) {
        const [product] = await db.select({
          id: botProducts.id,
          name: botProducts.name,
          dailyRoi: botProducts.dailyRoi,
          cycleDays: botProducts.cycleDays,
        }).from(botProducts).where(eq(botProducts.id, adj.productId));

        if (!product) continue;

        const updateData: Record<string, any> = { dailyRoi: adj.newDailyRoi };
        if (adj.newTotalRoi) {
          updateData.totalRoi = adj.newTotalRoi;
        } else {
          // 자동 계산: totalRoi = dailyRoi * cycleDays
          updateData.totalRoi = (parseFloat(adj.newDailyRoi) * product.cycleDays).toFixed(4);
        }

        await db.update(botProducts).set(updateData).where(eq(botProducts.id, adj.productId));

        // 활성 주문의 dailyRoi도 업데이트 (선택적)
        await db.update(exchangeOrders)
          .set({ dailyRoi: adj.newDailyRoi })
          .where(and(
            eq(exchangeOrders.botProductId, adj.productId),
            eq(exchangeOrders.status, "active")
          ));

        results.push({
          productId: adj.productId,
          oldRoi: product.dailyRoi,
          newRoi: adj.newDailyRoi,
          name: product.name,
        });
      }

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "BULK_UPDATE_ROI",
        description: `Bulk updated ROI for ${results.length} products`,
        newValue: results,
      });

      return { success: true, updated: results };
    }),

  // ─── Level Limits Management ─────────────────────────────────────────────────
  getLevelLimits: customAdminProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(levelLimits).orderBy(levelLimits.level);
    }),

  updateLevelLimit: customAdminProcedure
    .input(z.object({
      level: z.number(),
      maxInvestment: z.string(),
      maxSubscriptions: z.number(),
      referralBonusRate: z.string().default("0"),
      description: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { success: false };

      const [existing] = await db.select().from(levelLimits)
        .where(eq(levelLimits.level, input.level));

      if (existing) {
        await db.update(levelLimits)
          .set({
            maxInvestment: input.maxInvestment,
            maxSubscriptions: input.maxSubscriptions,
            referralBonusRate: input.referralBonusRate,
            description: input.description || existing.description,
          })
          .where(eq(levelLimits.level, input.level));
      } else {
        await db.insert(levelLimits).values({
          level: input.level,
          maxInvestment: input.maxInvestment,
          maxSubscriptions: input.maxSubscriptions,
          referralBonusRate: input.referralBonusRate,
          description: input.description,
        });
      }

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "UPDATE_LEVEL_LIMIT",
        description: `Updated level ${input.level} limit: max ₮${input.maxInvestment}, ${input.maxSubscriptions} subs, bonus ${input.referralBonusRate}%`,
        newValue: input,
      });

      return { success: true };
    }),

  // ─── ROI Heatmap Data ───────────────────────────────────────────────────────
  getRoiHeatmap: customAdminProcedure
    .input(z.object({
      days: z.number().default(30),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { products: [], heatmapData: [] };

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      // 모든 활성 봇 제품 조회
      const products = await db.select({
        id: botProducts.id,
        name: botProducts.name,
        dailyRoi: botProducts.dailyRoi,
      }).from(botProducts).where(eq(botProducts.isActive, true));

      // 일별 수익 분배 데이터 조회 (봇별/일별 그룹핑)
      const distributions = await db
        .select({
          date: sql<string>`DATE(${rewardDistributions.createdAt})`.as("date"),
          botProductId: exchangeOrders.botProductId,
          totalAmount: sum(rewardDistributions.amount),
          orderCount: count(),
        })
        .from(rewardDistributions)
        .innerJoin(exchangeOrders, eq(rewardDistributions.orderId, exchangeOrders.orderId))
        .where(
          and(
            eq(rewardDistributions.type, "daily"),
            gte(rewardDistributions.createdAt, startDate)
          )
        )
        .groupBy(sql`DATE(${rewardDistributions.createdAt})`, exchangeOrders.botProductId);

      // 봇별 일별 투자 금액 조회 (ROI 계산용)
      const orderAmounts = await db
        .select({
          date: sql<string>`DATE(${exchangeOrders.startedAt})`.as("date"),
          botProductId: exchangeOrders.botProductId,
          totalAmount: sum(exchangeOrders.amount),
        })
        .from(exchangeOrders)
        .where(
          and(
            eq(exchangeOrders.status, "active"),
            gte(exchangeOrders.startedAt, startDate)
          )
        )
        .groupBy(sql`DATE(${exchangeOrders.startedAt})`, exchangeOrders.botProductId);

      // 히트맵 데이터 구성
      const heatmapData = distributions.map(d => {
        const orderAmt = orderAmounts.find(
          o => o.date === d.date && o.botProductId === d.botProductId
        );
        const totalDist = parseFloat(d.totalAmount || "0");
        const totalAmt = parseFloat(orderAmt?.totalAmount || "0");
        const roiPercent = totalAmt > 0 ? (totalDist / totalAmt) * 100 : 0;

        return {
          date: d.date,
          botProductId: d.botProductId,
          totalDistributed: totalDist,
          orderCount: Number(d.orderCount),
          roiPercent: parseFloat(roiPercent.toFixed(4)),
        };
      });

      return { products, heatmapData };
    }),
});

// ─── Redemption Reviews Router ────────────────────────────────────────────────
const redemptionRouter = router({
  list: customAdminProcedure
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

  review: customAdminProcedure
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
        reviewedBy: ctx.adminUser?.id,
        reviewNote: input.note,
        reviewedAt: new Date(),
      }).where(eq(redemptionReviews.id, input.id));

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: `REDEMPTION_${input.status.toUpperCase()}`,
        targetType: "redemption_review",
        targetId: String(input.id),
        description: `${input.status} redemption request #${input.id}`,
        newValue: { status: input.status, note: input.note },
      });

      return { success: true };
    }),
});

//// ─── Refund Management Router (관리자 환급 심사) ──────────────────────────────
const refundRouter = router({
  list: customAdminProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(15),
      status: z.enum(["pending", "approved", "rejected"]).optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { data: [], total: 0 };

      const conditions = input.status ? [eq(refundRequests.status, input.status)] : [];
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [totalResult] = await db.select({ count: count() }).from(refundRequests).where(whereClause);
      const data = await db.select().from(refundRequests)
        .where(whereClause)
        .orderBy(desc(refundRequests.requestedAt))
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize);

      return { data, total: totalResult?.count ?? 0 };
    }),

  review: customAdminProcedure
    .input(z.object({
      id: z.number(),
      status: z.enum(["approved", "rejected"]),
      note: z.string().optional(),
      txHash: z.string().optional(),
      autoTransfer: z.boolean().default(false),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");

      // 환급 정보 먼저 조회
      const [refund] = await db.select().from(refundRequests).where(eq(refundRequests.id, input.id));
      if (!refund) throw new Error("Refund request not found");

      let finalTxHash = input.txHash;
      let transferError: string | undefined;

      // 승인 + 자동 송금 활성화 시 USDT 자동 전송
      if (input.status === "approved" && input.autoTransfer && isAutoTransferConfigured()) {
        const result = await transferUSDT(refund.walletAddress, refund.amount);
        if (result.success && result.txHash) {
          finalTxHash = result.txHash;
        } else {
          transferError = result.error;
          // 자동 송금 실패 시에도 승인은 진행 (수동 송금 필요)
        }
      }

      await db.update(refundRequests).set({
        status: input.status,
        reviewedBy: ctx.adminUser?.id,
        reviewNote: transferError
          ? `${input.note || ""} [자동 송금 실패: ${transferError}]`
          : input.note,
        txHash: finalTxHash,
        reviewedAt: new Date(),
      }).where(eq(refundRequests.id, input.id));

      // 사용자 알림
      const statusText = input.status === "approved" ? "승인" : "거절";
      await db.insert(notifications).values({
        userUid: refund.userUid,
        type: "system",
        title: `💰 환급 신청 ${statusText}`,
        message: input.status === "approved"
          ? `주문 ${refund.orderId}의 환급(₮${refund.amount})이 승인되었습니다.${finalTxHash ? ` TxHash: ${finalTxHash}` : ""}${transferError ? " (자동 송금 실패, 수동 처리 필요)" : ""}`
          : `주문 ${refund.orderId}의 환급 신청이 거절되었습니다.${input.note ? ` 사유: ${input.note}` : ""}`,
        metadata: { refundId: input.id, orderId: refund.orderId, status: input.status, txHash: finalTxHash, autoTransfer: input.autoTransfer, transferError },
      });

      // 텔레그램 알림
      const [botUser] = await db.select({ telegramChatId: botUsers.telegramChatId }).from(botUsers).where(eq(botUsers.uid, refund.userUid));
      if (botUser?.telegramChatId && input.status === "approved") {
        sendMessage({
          chatId: botUser.telegramChatId,
          text: `💰 <b>환급 승인</b>\n\n주문: ${refund.orderId}\n금액: ₮${refund.amount}\n${finalTxHash ? `TxHash: <code>${finalTxHash}</code>` : "수동 처리 예정"}`,
          parseMode: "HTML",
        }).catch(() => {});
      }

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: `REFUND_${input.status.toUpperCase()}`,
        targetType: "refund_request",
        targetId: String(input.id),
        description: `${input.status} refund request #${input.id}${input.autoTransfer ? " (auto transfer)" : ""}`,
        newValue: { status: input.status, note: input.note, txHash: finalTxHash, autoTransfer: input.autoTransfer, transferError },
      });

      return { success: true, txHash: finalTxHash, transferError };
    }),

  // 페이아웃 지갑 잔액 조회
  getPayoutBalance: customAdminProcedure
    .query(async () => {
      if (!isAutoTransferConfigured()) {
        return { configured: false, balance: null };
      }
      const balance = await getPayoutWalletBalance();
      return { configured: true, balance };
    }),

  // 자동 송금 설정 여부 확인
  getTransferConfig: customAdminProcedure
    .query(async () => {
      return { configured: isAutoTransferConfigured() };
    }),
});

// ─── Secure Config Router (암호화 설정 관리) ─────────────────────────────────
const secureConfigRouter = router({
  // 프라이빗 키 설정 (AES-256 암호화 DB 저장)
  setPrivateKey: customAdminProcedure
    .input(z.object({
      privateKey: z.string().min(1),
      rpcUrl: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB not available");

      // AES-256-GCM 암호화
      const encryptedKey = encryptData(input.privateKey);

      // DB에 저장 (upsert)
      await db.insert(systemSettings).values({
        key: "encrypted_payout_private_key",
        value: encryptedKey,
        description: "AES-256-GCM encrypted payout wallet private key",
        category: "security",
        updatedBy: ctx.adminUser?.id,
      }).onDuplicateKeyUpdate({
        set: { value: encryptedKey, updatedBy: ctx.adminUser?.id },
      });

      // RPC URL도 저장
      if (input.rpcUrl) {
        await db.insert(systemSettings).values({
          key: "polygon_rpc_url",
          value: input.rpcUrl,
          description: "Polygon RPC endpoint URL",
          category: "security",
          updatedBy: ctx.adminUser?.id,
        }).onDuplicateKeyUpdate({
          set: { value: input.rpcUrl, updatedBy: ctx.adminUser?.id },
        });
      }

      // 런타임에 바로 적용
      setPrivateKeyFromDb(input.privateKey, input.rpcUrl || process.env.POLYGON_RPC_URL || "");

      // 감사 로그
      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "SET_PAYOUT_PRIVATE_KEY",
        targetType: "system_settings",
        description: `Payout private key updated (encrypted with AES-256-GCM)`,
      });

      return { success: true, maskedKey: maskPrivateKey(input.privateKey) };
    }),

  // 프라이빗 키 상태 조회 (마스킹)
  getPrivateKeyStatus: customAdminProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return { configured: false, maskedKey: null, source: null };

      // DB에서 암호화된 키 확인
      const [dbKey] = await db.select().from(systemSettings).where(eq(systemSettings.key, "encrypted_payout_private_key"));
      if (dbKey?.value) {
        try {
          const decrypted = decryptData(dbKey.value);
          return { configured: true, maskedKey: maskPrivateKey(decrypted), source: "database" as const };
        } catch {
          return { configured: false, maskedKey: null, source: "database_error" as const };
        }
      }

      // 환경변수 fallback
      if (process.env.PAYOUT_PRIVATE_KEY) {
        return { configured: true, maskedKey: maskPrivateKey(process.env.PAYOUT_PRIVATE_KEY), source: "env" as const };
      }

      return { configured: false, maskedKey: null, source: null };
    }),

  // RPC URL 조회
  getRpcUrl: customAdminProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return { url: process.env.POLYGON_RPC_URL || "", source: "env" };

      const [dbRpc] = await db.select().from(systemSettings).where(eq(systemSettings.key, "polygon_rpc_url"));
      if (dbRpc?.value) {
        return { url: dbRpc.value, source: "database" };
      }
      return { url: process.env.POLYGON_RPC_URL || "", source: "env" };
    }),

  // 프라이빗 키 삭제
  deletePrivateKey: customAdminProcedure
    .mutation(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB not available");

      await db.delete(systemSettings).where(eq(systemSettings.key, "encrypted_payout_private_key"));
      setPrivateKeyFromDb("", "");

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "DELETE_PAYOUT_PRIVATE_KEY",
        targetType: "system_settings",
        description: "Payout private key removed from database",
      });

      return { success: true };
    }),
});

// ─── Revenue Forecast API (수익 예측) ────────────────────────────────────
const forecastRouter = router({
  getRevenueForecast: customAdminProcedure
    .input(z.object({
      days: z.number().default(30),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { forecast: [], summary: { totalExpected: 0, avgDaily: 0, activeOrders: 0, totalInvested: 0 } };

      // 활성 주문 조회
      const activeOrders = await db.select({
        orderId: exchangeOrders.orderId,
        amount: exchangeOrders.amount,
        dailyRoi: exchangeOrders.dailyRoi,
        expiresAt: exchangeOrders.expiresAt,
        botProductId: exchangeOrders.botProductId,
      })
        .from(exchangeOrders)
        .where(eq(exchangeOrders.status, "active"));

      // 봇 제품 정보
      const products = await db.select({
        id: botProducts.id,
        name: botProducts.name,
      }).from(botProducts);
      const productMap = new Map(products.map(p => [p.id, p.name]));

      const now = new Date();
      const forecast: Array<{ date: string; expectedRevenue: number; cumulativeRevenue: number; expiringOrders: number; activeOrderCount: number }> = [];

      let totalExpected = 0;
      const totalInvested = activeOrders.reduce((s, o) => s + parseFloat(o.amount), 0);

      for (let i = 0; i < input.days; i++) {
        const targetDate = new Date(now);
        targetDate.setDate(targetDate.getDate() + i);
        const dateStr = targetDate.toISOString().split("T")[0];

        let dailyRevenue = 0;
        let expiringCount = 0;
        let activeCount = 0;

        for (const order of activeOrders) {
          // 주문이 해당 날짜에 아직 활성인지 확인
          if (order.expiresAt && new Date(order.expiresAt) < targetDate) {
            if (new Date(order.expiresAt).toISOString().split("T")[0] === dateStr) {
              expiringCount++;
            }
            continue;
          }
          activeCount++;
          const amount = parseFloat(order.amount);
          const roi = parseFloat(order.dailyRoi || "0");
          dailyRevenue += amount * (roi / 100);
        }

        totalExpected += dailyRevenue;
        forecast.push({
          date: dateStr,
          expectedRevenue: parseFloat(dailyRevenue.toFixed(2)),
          cumulativeRevenue: parseFloat(totalExpected.toFixed(2)),
          expiringOrders: expiringCount,
          activeOrderCount: activeCount,
        });
      }

      // 봇별 예측 요약
      const botSummary: Record<string, { name: string; invested: number; dailyRevenue: number; orderCount: number }> = {};
      for (const order of activeOrders) {
        const pid = order.botProductId || 0;
        const name = productMap.get(pid) || "Unknown";
        if (!botSummary[pid]) {
          botSummary[pid] = { name, invested: 0, dailyRevenue: 0, orderCount: 0 };
        }
        botSummary[pid].invested += parseFloat(order.amount);
        botSummary[pid].dailyRevenue += parseFloat(order.amount) * (parseFloat(order.dailyRoi || "0") / 100);
        botSummary[pid].orderCount++;
      }

      return {
        forecast,
        summary: {
          totalExpected: parseFloat(totalExpected.toFixed(2)),
          avgDaily: parseFloat((totalExpected / input.days).toFixed(2)),
          activeOrders: activeOrders.length,
          totalInvested: parseFloat(totalInvested.toFixed(2)),
        },
        botSummary: Object.values(botSummary).map(b => ({
          ...b,
          invested: parseFloat(b.invested.toFixed(2)),
          dailyRevenue: parseFloat(b.dailyRevenue.toFixed(2)),
        })),
      };
    }),
});

// ─── Daily Reports Router ─────────────────────────────────────────────
const reportsRouter = router({
  list: customAdminProcedure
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
  list: customAdminProcedure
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

  create: customAdminProcedure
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
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "CREATE_CONTRACT_ADDRESS",
        description: `Added contract address: ${input.address}`,
        newValue: input,
      });

      return { success: true };
    }),

  delete: customAdminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.delete(contractAddresses).where(eq(contractAddresses.id, input.id));

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "DELETE_CONTRACT_ADDRESS",
        targetId: String(input.id),
      });

      return { success: true };
    }),
});

// ─── Audit Logs Router ────────────────────────────────────────────────────────
const auditLogsRouter = router({
  list: customAdminProcedure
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
  list: customAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(systemSettings).orderBy(systemSettings.category, systemSettings.key);
  }),

  set: customAdminProcedure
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
        updatedBy: ctx.adminUser?.id,
      }).onDuplicateKeyUpdate({
        set: {
          value: input.value,
          updatedBy: ctx.adminUser?.id,
        },
      });

      await db.insert(auditLogs).values({
        adminId: ctx.adminUser?.id,
        adminName: ctx.adminUser?.name || "Admin",
        action: "UPDATE_SETTING",
        targetType: "system_setting",
        targetId: input.key,
        newValue: { value: input.value },
      });

      return { success: true };
    }),

  listExchangeConfigs: customAdminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(exchangeConfigs).orderBy(exchangeConfigs.name);
  }),

  createExchangeConfig: customAdminProcedure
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
  wallet: walletRouter,
  refund: refundRouter,
  forecast: forecastRouter,
  secureConfig: secureConfigRouter,
});

export type AppRouter = typeof appRouter;
