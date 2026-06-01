import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { getDb } from "./db";
import {
  users, botUsers, botProducts, exchangeOrders, arbitrageOrders,
  rewardDistributions, contractAddresses, dailyReports, auditLogs,
  systemSettings, exchangeConfigs, redemptionReviews, adminSessions, levelLimits, refundRequests, notifications,
  miningMachines, otcOrders, xpMiningRewards, adminRewards, signalFavorites, referralChangeRequests
} from "../drizzle/schema";
import { eq, desc, like, and, or, count, sql, gte, lte, sum } from "drizzle-orm";
import { nanoid } from "nanoid";
import { hashPassword, verifyPassword, generateTotpSecret, generateQRCode, verifyTotp, generateBackupCodes, verifyBackupCode } from "./totp";
import { broadcastNewOrder, broadcastNewUser, broadcastRedemptionRequest, broadcastOrderUpdate } from "./realtime";
import { walletRouter } from "./routers/wallet";
import { kycRouter, adminKycRouter } from "./routers/kyc";
import { miningRouter, otcRouter, earningsRouter, receiveAddressRouter } from "./routers/mining";
import { notifyAdminNewUser, notifyAdminRedemptionRequest, notifyAdminLargeOrder, notifyRedemptionStatus, isTelegramConfigured, sendMessage, notifyPaymentApproved, notifyPaymentRejected, notifyAdminNewPayment, notifyReferralFriendSubscribed } from "./telegram";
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
const customAdminProcedure = publicProcedure.use(async ({ ctx, next, type }) => {
  const token = (ctx.req.headers["x-admin-token"] as string) || "";
  // Demo mode bypass
  if (token === DEMO_ADMIN_TOKEN) {
    // Block ALL mutations in demo mode (except demoLogin which uses publicProcedure)
    if (type === 'mutation') {
      const { TRPCError } = await import("@trpc/server");
      throw new TRPCError({ code: "FORBIDDEN", message: "Demo mode: write operations are disabled (데모 모드: 쓰기 작업이 비활성화되었습니다)" });
    }
    return next({ ctx: { ...ctx, adminUser: { id: 0, name: "DemoAdmin", role: "admin" }, isAdminDemo: true } });
  }
  const admin = await verifyAdminSessionToken(token);
  if (!admin) {
    const { TRPCError } = await import("@trpc/server");
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Admin authentication required" });
  }
  return next({ ctx: { ...ctx, adminUser: admin, isAdminDemo: false } });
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
  listAdminUsers: customAdminProcedure.query(async ({ ctx }) => {
    if ((ctx as any).isAdminDemo) {
      return [
        { id: 1, name: "SuperAdmin", email: "admin@xplaybot.com", role: "admin" as const, totpEnabled: true, createdAt: new Date(Date.now() - 180 * 86400000), lastSignedIn: new Date(Date.now() - 3600000) },
        { id: 2, name: "SubAdmin", email: "sub@xplaybot.com", role: "sub_admin" as const, totpEnabled: false, createdAt: new Date(Date.now() - 90 * 86400000), lastSignedIn: new Date(Date.now() - 86400000) },
      ];
    }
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
  getDashboardStats: customAdminProcedure.query(async ({ ctx }) => {
    // Demo mode: return seed data
    if ((ctx as any).isAdminDemo) {
      return {
        totalUsers: 1247,
        totalOrders: 3891,
        activeOrders: 892,
        totalAmount: "2847500.00",
        totalRewards: "428350.75",
        pendingRewards: "12480.50",
        pendingRedemptions: 23,
      };
    }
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
    .query(async ({ input, ctx }) => {
    // Demo mode: return seed chart data
    if ((ctx as any).isAdminDemo) {
      const days = input?.days ?? 7;
      const result = [];
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        result.push({
          date: `${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')}`,
          users: Math.floor(15 + Math.random() * 35),
          orders: Math.floor(40 + Math.random() * 80),
          amount: Math.floor(25000 + Math.random() * 75000),
        });
      }
      return result;
    }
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
    .query(async ({ ctx }) => {
      // Demo mode: return seed pending payments
      if ((ctx as any).isAdminDemo) {
        return [
          { id: 1, orderId: "ORD-20260328-A1B2C3", userUid: "10482731", amount: "500.00", currency: "USDT", txHash: "0x7a3f...8e2d", status: "pending", createdAt: new Date(Date.now() - 2 * 3600000), productName: "Sprint Bot", productNameKo: "\uc2a4\ud504\ub9b0\ud2b8 \ubd07", cycleDays: 30, dailyRoi: "0.005", nickname: "CryptoKing", walletAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18" },
          { id: 2, orderId: "ORD-20260328-D4E5F6", userUid: "20395847", amount: "1000.00", currency: "USDT", txHash: "0x3b1c...9f4a", status: "pending", createdAt: new Date(Date.now() - 5 * 3600000), productName: "Velocity Bot", productNameKo: "\ubca8\ub85c\uc2dc\ud2f0 \ubd07", cycleDays: 45, dailyRoi: "0.008", nickname: "MoonTrader", walletAddress: "0x8Ba1f109551bD432803012645Ac136ddd64DBA72" },
          { id: 3, orderId: "ORD-20260327-G7H8I9", userUid: "30847261", amount: "2000.00", currency: "USDT", txHash: "0x9d2e...1c7b", status: "pending", createdAt: new Date(Date.now() - 18 * 3600000), productName: "Turbo Bot", productNameKo: "\ud130\ubcf4 \ubd07", cycleDays: 60, dailyRoi: "0.012", nickname: "WhaleBot", walletAddress: "0xdD2FD4581271e230360230F9337D5c0430Bf44C0" },
        ];
      }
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
    .mutation(async ({ input, ctx }) => {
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

      // 추천인에게 친구 구독 알림 발송 (비동기, 실패해도 무시)
      if (isTelegramConfigured()) {
        try {
          const subscriber = await db.select({ referrerUid: botUsers.referrerUid, nickname: botUsers.nickname, walletAddress: botUsers.walletAddress })
            .from(botUsers).where(eq(botUsers.uid, o.userUid)).limit(1);
          if (subscriber.length > 0 && subscriber[0].referrerUid) {
            const [referrer] = await db.select({ telegramChatId: botUsers.telegramChatId })
              .from(botUsers).where(eq(botUsers.uid, subscriber[0].referrerUid)).limit(1);
            if (referrer?.telegramChatId) {
              const productName = product.length > 0 ? (product[0].nameKo || product[0].name) : "Bot";
              const dailyRoi = product.length > 0 ? parseFloat(product[0].dailyRoi) : 1.0;
              const bonusRate = 10; // 기본 추천 보너스율 10%
              const estimatedBonus = ((parseFloat(String(o.amount)) * dailyRoi / 100) * bonusRate / 100).toFixed(4);
              notifyReferralFriendSubscribed(referrer.telegramChatId, {
                friendNickname: subscriber[0].nickname ?? undefined,
                friendWalletAddress: subscriber[0].walletAddress,
                productName,
                amount: String(o.amount),
                bonusRate,
                estimatedBonus,
              }).catch(() => {});
            }
          }
        } catch (_) { /* 알림 실패 무시 */ }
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
  getCronStatus: customAdminProcedure.query(async ({ ctx }) => {
    if ((ctx as any).isAdminDemo) {
      return {
        running: true,
        lastResult: {
          success: true,
          processedOrders: 892,
          totalDistributed: "4256.75",
          errors: 0,
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          expiredOrders: 3,
          levelUpgrades: 2,
        },
      };
    }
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
  exportUsers: customAdminProcedure.query(async ({ ctx }) => {
    if ((ctx as any).isAdminDemo) {
      return { csv: "uid,walletAddress,nickname,level,tag,isActive,createdAt\n10482731,0x742d***5f2bD18,CryptoKing,3,VIP,true,2026-02-26\n20395847,0x8Ba1***64DBA72,MoonTrader,2,,true,2026-03-03\n30847261,0xdD2F***Bf44C0,WhaleBot,5,WHALE,true,2026-02-11" };
    }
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

  exportOrders: customAdminProcedure.query(async ({ ctx }) => {
    if ((ctx as any).isAdminDemo) {
      return { csv: "orderId,userUid,amount,currency,status,dailyRoi,createdAt\nORD-A1B2C3,10482731,500.00,USDT,active,0.005,2026-03-25\nORD-D4E5F6,20395847,1000.00,USDT,active,0.008,2026-03-20\nORD-G7H8I9,30847261,2000.00,USDT,completed,0.012,2026-02-15" };
    }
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

  exportRewards: customAdminProcedure.query(async ({ ctx }) => {
    if ((ctx as any).isAdminDemo) {
      return { csv: "id,userUid,orderId,amount,type,status,createdAt\n1,10482731,ORD-A1B2C3,2.50,daily_roi,distributed,2026-03-27\n2,20395847,ORD-D4E5F6,8.00,daily_roi,distributed,2026-03-27\n3,10482731,,1.25,referral_bonus,distributed,2026-03-27" };
    }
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
    .query(async ({ input, ctx }) => {
      // Demo mode: return seed user data
      if ((ctx as any).isAdminDemo) {
        const demoUsers = [
          { id: 1, uid: "10482731", walletAddress: "0x742d***5f2bD18", nickname: "CryptoKing", level: 3, tag: "VIP", referrerUid: null, inviteCode: "XP7K2M", isReturned: false, pendingAmount: "125.50", threshold: "100", receiveAddress: "0x742d***5f2bD18", isPausedReward: false, isActive: true, userType: "normal" as const, country: "KR", createdAt: new Date(Date.now() - 30 * 86400000), telegramChatId: "123456" },
          { id: 2, uid: "20395847", walletAddress: "0x8Ba1***64DBA72", nickname: "MoonTrader", level: 2, tag: "", referrerUid: "10482731", inviteCode: "MT9X3P", isReturned: false, pendingAmount: "89.20", threshold: "100", receiveAddress: "0x8Ba1***64DBA72", isPausedReward: false, isActive: true, userType: "normal" as const, country: "US", createdAt: new Date(Date.now() - 25 * 86400000), telegramChatId: "234567" },
          { id: 3, uid: "30847261", walletAddress: "0xdD2F***Bf44C0", nickname: "WhaleBot", level: 5, tag: "WHALE", referrerUid: "10482731", inviteCode: "WB4L7N", isReturned: true, pendingAmount: "0", threshold: "500", receiveAddress: "0xdD2F***Bf44C0", isPausedReward: false, isActive: true, userType: "normal" as const, country: "JP", createdAt: new Date(Date.now() - 45 * 86400000), telegramChatId: "345678" },
          { id: 4, uid: "40192837", walletAddress: "0x1234***9AbCdE", nickname: "AlphaBot", level: 1, tag: "", referrerUid: "20395847", inviteCode: "AB2K8R", isReturned: false, pendingAmount: "45.80", threshold: "100", receiveAddress: null, isPausedReward: true, isActive: true, userType: "normal" as const, country: "CN", createdAt: new Date(Date.now() - 15 * 86400000), telegramChatId: null },
          { id: 5, uid: "50384726", walletAddress: "0x5678***3FgHiJ", nickname: "DeFiMaster", level: 4, tag: "PRO", referrerUid: null, inviteCode: "DM6P1Q", isReturned: false, pendingAmount: "320.00", threshold: "200", receiveAddress: "0x5678***3FgHiJ", isPausedReward: false, isActive: true, userType: "normal" as const, country: "SG", createdAt: new Date(Date.now() - 60 * 86400000), telegramChatId: "456789" },
          { id: 6, uid: "60473829", walletAddress: "0x9012***7KlMnO", nickname: "BotRunner", level: 2, tag: "", referrerUid: "50384726", inviteCode: "BR3W5T", isReturned: false, pendingAmount: "67.30", threshold: "100", receiveAddress: "0x9012***7KlMnO", isPausedReward: false, isActive: true, userType: "normal" as const, country: "VN", createdAt: new Date(Date.now() - 10 * 86400000), telegramChatId: "567890" },
          { id: 7, uid: "70582914", walletAddress: "0x3456***1PqRsT", nickname: "YieldFarmer", level: 6, tag: "WHALE", referrerUid: null, inviteCode: "YF8M2V", isReturned: true, pendingAmount: "0", threshold: "1000", receiveAddress: "0x3456***1PqRsT", isPausedReward: false, isActive: true, userType: "normal" as const, country: "TH", createdAt: new Date(Date.now() - 90 * 86400000), telegramChatId: "678901" },
          { id: 8, uid: "80694015", walletAddress: "0x7890***5UvWxY", nickname: "TestUser", level: 0, tag: "TEST", referrerUid: null, inviteCode: "TU1N4X", isReturned: false, pendingAmount: "0", threshold: "100", receiveAddress: null, isPausedReward: false, isActive: false, userType: "internal" as const, country: null, createdAt: new Date(Date.now() - 5 * 86400000), telegramChatId: null },
        ];
        return { data: demoUsers.slice((input.page - 1) * input.pageSize, input.page * input.pageSize), total: demoUsers.length };
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        return [
          { uid: "10482731", referrerUid: null, level: 3, walletAddress: "0x742d***5f2bD18", country: "KR", createdAt: new Date(Date.now() - 30 * 86400000) },
          { uid: "20395847", referrerUid: "10482731", level: 2, walletAddress: "0x8Ba1***64DBA72", country: "US", createdAt: new Date(Date.now() - 25 * 86400000) },
          { uid: "30847261", referrerUid: "10482731", level: 5, walletAddress: "0xdD2F***Bf44C0", country: "JP", createdAt: new Date(Date.now() - 45 * 86400000) },
          { uid: "40192837", referrerUid: "20395847", level: 1, walletAddress: "0x1234***9AbCdE", country: "CN", createdAt: new Date(Date.now() - 15 * 86400000) },
          { uid: "50384726", referrerUid: null, level: 4, walletAddress: "0x5678***3FgHiJ", country: "SG", createdAt: new Date(Date.now() - 60 * 86400000) },
        ];
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        return {
          user: { id: 1, uid: input.uid, walletAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18", nickname: "DemoUser", level: 3, tag: "VIP", referrerUid: null, inviteCode: "XP7K2M", isReturned: false, pendingAmount: "125.50", threshold: "100", receiveAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18", isPausedReward: false, isActive: true, userType: "normal" as const, createdAt: new Date(Date.now() - 30 * 86400000), telegramChatId: "123456" },
          orders: [],
          rewards: [],
          totalInvested: "1500.00",
          totalEarned: "225.75",
        };
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        const demoOrders = [
          { id: 1, orderId: "ORD-20260325-A1B2C3", userUid: "10482731", botProductId: 1, amount: "500.00", currency: "USDT", status: "active" as const, dailyRoi: "0.005", totalEarned: "37.50", txHash: "0x7a3f8e2d1b4c5a6f9d0e3b7c8a1f2d4e6b9c0a3d5f7e8b1c4a6d9f0e2b5c8a", startedAt: new Date(Date.now() - 15 * 86400000), expiresAt: new Date(Date.now() + 15 * 86400000), createdAt: new Date(Date.now() - 15 * 86400000), autoRenew: true },
          { id: 2, orderId: "ORD-20260320-D4E5F6", userUid: "20395847", botProductId: 2, amount: "1000.00", currency: "USDT", status: "active" as const, dailyRoi: "0.008", totalEarned: "64.00", txHash: "0x3b1c9f4a2e5d7b8c0a1f3e6d9b2c4a7f0e8d1b5c3a6f9e2d4b7c0a1f3e5d8b", startedAt: new Date(Date.now() - 8 * 86400000), expiresAt: new Date(Date.now() + 37 * 86400000), createdAt: new Date(Date.now() - 8 * 86400000), autoRenew: false },
          { id: 3, orderId: "ORD-20260215-G7H8I9", userUid: "30847261", botProductId: 3, amount: "2000.00", currency: "USDT", status: "completed" as const, dailyRoi: "0.012", totalEarned: "1440.00", txHash: "0x9d2e1c7b4a5f8d0e3b6c9a2f1d4e7b0c3a5f8e1d2b4c7a9f0e3d6b8c1a4f7e", startedAt: new Date(Date.now() - 60 * 86400000), expiresAt: new Date(Date.now() - 1 * 86400000), createdAt: new Date(Date.now() - 60 * 86400000), autoRenew: false },
          { id: 4, orderId: "ORD-20260327-J1K2L3", userUid: "50384726", botProductId: 1, amount: "750.00", currency: "USDT", status: "pending" as const, dailyRoi: "0.005", totalEarned: "0", txHash: "0x4e7b0c3a5f8e1d2b4c7a9f0e3d6b8c1a4f7e9d2e1c7b4a5f8d0e3b6c9a2f1d", startedAt: null, expiresAt: null, createdAt: new Date(Date.now() - 1 * 86400000), autoRenew: true },
        ];
        const filtered = demoOrders.filter(o => (!input.userUid || o.userUid === input.userUid) && (!input.status || o.status === input.status));
        return { data: filtered.slice((input.page - 1) * input.pageSize, input.page * input.pageSize), total: filtered.length };
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        const demoArb = [
          { id: 1, orderId: "ARB-20260326-X1Y2Z3", userUid: "10482731", fromExchange: "Binance", toExchange: "Bybit", pair: "BTC/USDT", amount: "0.5", profit: "12.50", status: "completed" as const, txHash: "0xabc123def456", executedAt: new Date(Date.now() - 2 * 86400000), createdAt: new Date(Date.now() - 2 * 86400000) },
          { id: 2, orderId: "ARB-20260328-A3B4C5", userUid: "50384726", fromExchange: "OKX", toExchange: "Binance", pair: "ETH/USDT", amount: "5.0", profit: "28.75", status: "running" as const, txHash: null, executedAt: null, createdAt: new Date(Date.now() - 3600000) },
        ];
        return { data: demoArb, total: demoArb.length };
      }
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

  listAll: customAdminProcedure.query(async ({ ctx }) => {
    if ((ctx as any).isAdminDemo) {
      return [
        { id: 1, name: "Sprint Bot", nameKo: "스프린트 봇", nameEn: "Sprint Bot", type: "sprint" as const, minAmount: "100", maxAmount: "1000", dailyRoi: "0.005", cycleDays: 30, totalRoi: "0.15", description: "30일 단기 투자", isActive: true, sortOrder: 1, createdAt: new Date(Date.now() - 90 * 86400000) },
        { id: 2, name: "Velocity Bot", nameKo: "벨로시티 봇", nameEn: "Velocity Bot", type: "velocity" as const, minAmount: "500", maxAmount: "5000", dailyRoi: "0.008", cycleDays: 45, totalRoi: "0.36", description: "45일 중기 투자", isActive: true, sortOrder: 2, createdAt: new Date(Date.now() - 90 * 86400000) },
        { id: 3, name: "Turbo Bot", nameKo: "터보 봇", nameEn: "Turbo Bot", type: "custom" as const, minAmount: "1000", maxAmount: "10000", dailyRoi: "0.012", cycleDays: 60, totalRoi: "0.72", description: "60일 장기 투자", isActive: true, sortOrder: 3, createdAt: new Date(Date.now() - 90 * 86400000) },
        { id: 4, name: "Quantum Bot", nameKo: "퀀텀 봇", nameEn: "Quantum Bot", type: "custom" as const, minAmount: "2000", maxAmount: "20000", dailyRoi: "0.015", cycleDays: 90, totalRoi: "1.35", description: "90일 프리미엄", isActive: false, sortOrder: 4, createdAt: new Date(Date.now() - 60 * 86400000) },
      ];
    }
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
    .query(async ({ ctx }) => {
      if ((ctx as any).isAdminDemo) {
        return [
          { id: 1, level: 0, maxInvestment: "500", maxSubscriptions: 1, referralBonusRate: "0", description: "Beginner" },
          { id: 2, level: 1, maxInvestment: "2000", maxSubscriptions: 3, referralBonusRate: "3", description: "Bronze" },
          { id: 3, level: 2, maxInvestment: "5000", maxSubscriptions: 5, referralBonusRate: "5", description: "Silver" },
          { id: 4, level: 3, maxInvestment: "10000", maxSubscriptions: 8, referralBonusRate: "7", description: "Gold" },
          { id: 5, level: 4, maxInvestment: "25000", maxSubscriptions: 12, referralBonusRate: "10", description: "Platinum" },
          { id: 6, level: 5, maxInvestment: "50000", maxSubscriptions: 20, referralBonusRate: "12", description: "Diamond" },
          { id: 7, level: 6, maxInvestment: "999999", maxSubscriptions: 999, referralBonusRate: "15", description: "Master" },
        ];
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        const products = [
          { id: 1, name: "Sprint Bot", dailyRoi: "0.005" },
          { id: 2, name: "Velocity Bot", dailyRoi: "0.008" },
          { id: 3, name: "Turbo Bot", dailyRoi: "0.012" },
        ];
        const heatmapData: any[] = [];
        for (let i = input.days - 1; i >= 0; i--) {
          const d = new Date(); d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          for (const p of products) {
            heatmapData.push({
              date: dateStr,
              botProductId: p.id,
              totalDistributed: parseFloat((Math.random() * 500 + 100).toFixed(2)),
              orderCount: Math.floor(Math.random() * 50 + 10),
              roiPercent: parseFloat((parseFloat(p.dailyRoi) * 100 * (0.8 + Math.random() * 0.4)).toFixed(4)),
            });
          }
        }
        return { products, heatmapData };
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        const demoRedemptions = [
          { id: 1, userUid: "30847261", orderId: "ORD-20260215-G7H8I9", amount: "2000.00", requestAmount: "2000.00", status: "approved" as const, requestedAt: new Date(Date.now() - 5 * 86400000), reviewedAt: new Date(Date.now() - 3 * 86400000), reviewedBy: 1, reviewNote: "Approved - principal returned", walletAddress: "0xdD2F***Bf44C0" },
          { id: 2, userUid: "10482731", orderId: "ORD-20260325-A1B2C3", amount: "500.00", requestAmount: "500.00", status: "pending" as const, requestedAt: new Date(Date.now() - 1 * 86400000), reviewedAt: null, reviewedBy: null, reviewNote: null, walletAddress: "0x742d***5f2bD18" },
        ];
        const filtered = demoRedemptions.filter(r => !input.status || r.status === input.status);
        return { data: filtered, total: filtered.length };
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        const demoRefunds = [
          { id: 1, userUid: "20395847", orderId: "ORD-20260320-D4E5F6", amount: "1000.00", reason: "Personal reasons", status: "pending" as const, walletAddress: "0x8Ba1***64DBA72", requestedAt: new Date(Date.now() - 2 * 86400000), reviewedAt: null, reviewedBy: null, reviewNote: null, txHash: null },
          { id: 2, userUid: "60473829", orderId: "ORD-20260310-M4N5O6", amount: "300.00", reason: "Changed investment plan", status: "approved" as const, walletAddress: "0x9012***7KlMnO", requestedAt: new Date(Date.now() - 10 * 86400000), reviewedAt: new Date(Date.now() - 8 * 86400000), reviewedBy: 1, reviewNote: "Approved", txHash: "0xabc123...def456" },
        ];
        const filtered = demoRefunds.filter(r => !input.status || r.status === input.status);
        return { data: filtered, total: filtered.length };
      }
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
    .query(async ({ ctx }) => {
      if ((ctx as any).isAdminDemo) {
        return { configured: true, balance: { usdtBalance: "15420.50", bnbBalance: "125.30", address: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18" } };
      }
      if (!isAutoTransferConfigured()) {
        return { configured: false, balance: null };
      }
      const balance = await getPayoutWalletBalance();
      return { configured: true, balance };
    }),

  // 자동 송금 설정 여부 확인
  getTransferConfig: customAdminProcedure
    .query(async ({ ctx }) => {
      if ((ctx as any).isAdminDemo) return { configured: true };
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
          description: "BSC (BNB Smart Chain) RPC endpoint URL",
          category: "security",
          updatedBy: ctx.adminUser?.id,
        }).onDuplicateKeyUpdate({
          set: { value: input.rpcUrl, updatedBy: ctx.adminUser?.id },
        });
      }

      // 런타임에 바로 적용
      setPrivateKeyFromDb(input.privateKey, input.rpcUrl || process.env.BSC_RPC_URL || process.env.POLYGON_RPC_URL || "");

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
    .query(async ({ ctx }) => {
      if ((ctx as any).isAdminDemo) return { configured: true, maskedKey: "0x7a3f...8e2d", source: "database" as const };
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
    .query(async ({ ctx }) => {
      if ((ctx as any).isAdminDemo) return { url: "https://bsc-dataseed.binance.org/", source: "database" };
      const db = await getDb();
      if (!db) return { url: process.env.BSC_RPC_URL || process.env.POLYGON_RPC_URL || "", source: "env" };

      const [dbRpc] = await db.select().from(systemSettings).where(eq(systemSettings.key, "polygon_rpc_url"));
      if (dbRpc?.value) {
        return { url: dbRpc.value, source: "database" };
      }
      return { url: process.env.BSC_RPC_URL || process.env.POLYGON_RPC_URL || "", source: "env" };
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        const forecastData = [];
        let cumulative = 0;
        for (let i = 0; i < input.days; i++) {
          const d = new Date(); d.setDate(d.getDate() + i);
          const daily = 4200 + Math.random() * 800;
          cumulative += daily;
          forecastData.push({ date: d.toISOString().split('T')[0], dailyRevenue: parseFloat(daily.toFixed(2)), cumulativeRevenue: parseFloat(cumulative.toFixed(2)), activeOrders: 892 - Math.floor(i * 2) });
        }
        return { forecast: forecastData, summary: { totalProjected: parseFloat(cumulative.toFixed(2)), avgDaily: parseFloat((cumulative / input.days).toFixed(2)), activeOrders: 892, totalInvestment: 2847500 } };
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        const demoContracts = [
          { id: 1, address: "0x55d398326f99059fF775485246999027B3197955", label: "USDT (BSC)", type: "exchange" as const, network: "bsc", balance: "125000.00", isActive: true, createdAt: new Date(Date.now() - 60 * 86400000) },
          { id: 2, address: "0x55d398326f99059fF775485246999027B3197955", label: "USDT (BSC BEP-20)", type: "exchange" as const, network: "bsc", balance: "89500.00", isActive: true, createdAt: new Date(Date.now() - 45 * 86400000) },
          { id: 3, address: "0x1234567890abcdef1234567890abcdef12345678", label: "Reward Pool", type: "reward" as const, network: "bsc", balance: "45200.00", isActive: true, createdAt: new Date(Date.now() - 30 * 86400000) },
        ];
        return demoContracts.filter(c => !input.type || c.type === input.type);
      }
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
    .query(async ({ input, ctx }) => {
      if ((ctx as any).isAdminDemo) {
        const demoLogs = [
          { id: 1, adminId: 1, adminName: "SuperAdmin", action: "APPROVE_PAYMENT", targetType: "exchange_order", targetId: "ORD-20260325-A1B2C3", description: "Approved payment for CryptoKing", oldValue: null, newValue: { status: "active" }, ipAddress: "203.0.113.1", createdAt: new Date(Date.now() - 3600000) },
          { id: 2, adminId: 1, adminName: "SuperAdmin", action: "SET_USER_LEVEL", targetType: "bot_user", targetId: "10482731", description: "Set user 10482731 level to 3", oldValue: null, newValue: { level: 3 }, ipAddress: "203.0.113.1", createdAt: new Date(Date.now() - 7200000) },
          { id: 3, adminId: 1, adminName: "SuperAdmin", action: "UPDATE_BOT_PRODUCT", targetType: "bot_product", targetId: "1", description: "Updated Sprint Bot dailyRoi", oldValue: null, newValue: { dailyRoi: "0.005" }, ipAddress: "203.0.113.1", createdAt: new Date(Date.now() - 86400000) },
          { id: 4, adminId: 2, adminName: "SubAdmin", action: "REFUND_APPROVED", targetType: "refund_request", targetId: "2", description: "Approved refund request #2", oldValue: null, newValue: { status: "approved" }, ipAddress: "198.51.100.2", createdAt: new Date(Date.now() - 2 * 86400000) },
          { id: 5, adminId: 1, adminName: "SuperAdmin", action: "BULK_UPDATE_ROI", targetType: null, targetId: null, description: "Bulk updated ROI for 3 products", oldValue: null, newValue: null, ipAddress: "203.0.113.1", createdAt: new Date(Date.now() - 3 * 86400000) },
        ];
        const filtered = demoLogs.filter(l => !input.action || l.action.includes(input.action));
        return { data: filtered.slice((input.page - 1) * input.pageSize, input.page * input.pageSize), total: filtered.length };
      }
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
  list: customAdminProcedure.query(async ({ ctx }) => {
    if ((ctx as any).isAdminDemo) {
      return [
        { id: 1, key: "deposit_address", value: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18", description: "USDT deposit address", category: "payment", updatedBy: 1, updatedAt: new Date(Date.now() - 30 * 86400000) },
        { id: 2, key: "deposit_network", value: "BSC (BEP-20)", description: "Deposit network", category: "payment", updatedBy: 1, updatedAt: new Date(Date.now() - 30 * 86400000) },
        { id: 3, key: "payment_notice", value: "Please send exact amount. Transactions are verified within 30 minutes.", description: "Payment notice message", category: "payment", updatedBy: 1, updatedAt: new Date(Date.now() - 30 * 86400000) },
        { id: 4, key: "site_name", value: "XPlayBot", description: "Site name", category: "general", updatedBy: 1, updatedAt: new Date(Date.now() - 90 * 86400000) },
        { id: 5, key: "maintenance_mode", value: "false", description: "Maintenance mode toggle", category: "general", updatedBy: 1, updatedAt: new Date(Date.now() - 90 * 86400000) },
      ];
    }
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

  listExchangeConfigs: customAdminProcedure.query(async ({ ctx }) => {
    if ((ctx as any).isAdminDemo) {
      return [
        { id: 1, name: "BTC-USDT Spot", fromCurrency: "BTC", toCurrency: "USDT", rate: "67250.00", minAmount: "0.001", maxAmount: "10", fee: "0.001", isActive: true, createdAt: new Date(Date.now() - 60 * 86400000) },
        { id: 2, name: "ETH-USDT Spot", fromCurrency: "ETH", toCurrency: "USDT", rate: "3450.00", minAmount: "0.01", maxAmount: "100", fee: "0.001", isActive: true, createdAt: new Date(Date.now() - 60 * 86400000) },
      ];
    }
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

  // ─── 채굴기 관리 ───────────────────────────────────────────────────────────
  getMiningMachines: customAdminProcedure
    .input(z.object({
      page: z.number().min(1).default(1),
      pageSize: z.number().min(1).max(100).default(15),
      walletAddress: z.string().optional(),
      machineType: z.enum(["solo", "combo"]).optional(),
      status: z.enum(["active", "inactive"]).optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { machines: [], total: 0, stats: { totalMachines: 0, totalXusd: "0", totalXpMined: "0", dailyXp: "0" } };

      const conditions: any[] = [];
      if (input.walletAddress) conditions.push(like(miningMachines.userWallet, `%${input.walletAddress}%`));
      if (input.machineType) conditions.push(eq(miningMachines.machineType, input.machineType));
      if (input.status) conditions.push(eq(miningMachines.status, input.status));

      const offset = (input.page - 1) * input.pageSize;
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [machines, totalResult, statsResult] = await Promise.all([
        db.select().from(miningMachines)
          .where(whereClause)
          .orderBy(desc(miningMachines.createdAt))
          .limit(input.pageSize)
          .offset(offset),
        db.select({ count: count() }).from(miningMachines).where(whereClause),
        db.select({
          totalXusd: sum(miningMachines.xusdAmount),
          totalXpMined: sum(miningMachines.totalXpMined),
        }).from(miningMachines).where(eq(miningMachines.status, "active")),
      ]);

      const activeMachines = await db.select().from(miningMachines).where(eq(miningMachines.status, "active"));
      const dailyXp = activeMachines.reduce((acc, m) => {
        const base = parseFloat(m.xusdAmount) + parseFloat(m.usdtAmount);
        return acc + base * parseFloat(m.dailyRate);
      }, 0);

      return {
        machines,
        total: totalResult[0]?.count ?? 0,
        stats: {
          totalMachines: activeMachines.length,
          totalXusd: statsResult[0]?.totalXusd ?? "0",
          totalXpMined: statsResult[0]?.totalXpMined ?? "0",
          dailyXp: dailyXp.toFixed(4),
        },
      };
    }),

  // ─── OTC 주문 관리 ───────────────────────────────────────────────────────────
  getOtcOrders: customAdminProcedure
    .input(z.object({
      page: z.number().min(1).default(1),
      pageSize: z.number().min(1).max(100).default(15),
      walletAddress: z.string().optional(),
      side: z.enum(["buy", "sell"]).optional(),
      status: z.enum(["pending", "filled", "cancelled"]).optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { orders: [], total: 0, stats: { pending: 0, filled: 0, totalBuyUsdt: "0", totalSellFee: "0" } };

      const conditions: any[] = [];
      if (input.walletAddress) conditions.push(like(otcOrders.userWallet, `%${input.walletAddress}%`));
      if (input.side) conditions.push(eq(otcOrders.side, input.side));
      if (input.status) conditions.push(eq(otcOrders.status, input.status));

      const offset = (input.page - 1) * input.pageSize;
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [orders, totalResult] = await Promise.all([
        db.select().from(otcOrders)
          .where(whereClause)
          .orderBy(desc(otcOrders.createdAt))
          .limit(input.pageSize)
          .offset(offset),
        db.select({ count: count() }).from(otcOrders).where(whereClause),
      ]);

      const [pendingResult, filledResult, buyResult, sellFeeResult] = await Promise.all([
        db.select({ count: count() }).from(otcOrders).where(eq(otcOrders.status, "pending")),
        db.select({ count: count() }).from(otcOrders).where(eq(otcOrders.status, "filled")),
        db.select({ total: sum(otcOrders.totalUsdt) }).from(otcOrders).where(and(eq(otcOrders.side, "buy"), eq(otcOrders.status, "filled"))),
        db.select({ total: sum(otcOrders.feeAmount) }).from(otcOrders).where(and(eq(otcOrders.side, "sell"), eq(otcOrders.status, "filled"))),
      ]);

      return {
        orders,
        total: totalResult[0]?.count ?? 0,
        stats: {
          pending: pendingResult[0]?.count ?? 0,
          filled: filledResult[0]?.count ?? 0,
          totalBuyUsdt: buyResult[0]?.total ?? "0",
          totalSellFee: sellFeeResult[0]?.total ?? "0",
        },
      };
    }),
});

// ─── Admin Earnings Management ──────────────────────────────────────────────
const adminEarningsRouter = router({
  // 전체 수익 내역 조회 (관리자용)
  list: customAdminProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(20),
      type: z.enum(["xusd", "usdt", "xp_mining", "all"]).default("all"),
      status: z.enum(["pending", "paid", "all"]).default("all"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const offset = (input.page - 1) * input.pageSize;
      const conditions: any[] = [];
      if (input.type !== "all") conditions.push(eq(adminRewards.rewardType, input.type as any));
      if (input.status !== "all") conditions.push(eq(adminRewards.status, input.status as any));
      const where = conditions.length > 0 ? and(...conditions) : undefined;
      const rows = await db.select().from(adminRewards)
        .where(where)
        .orderBy(desc(adminRewards.createdAt))
        .limit(input.pageSize).offset(offset);
      const totalResult = await db.select({ count: count() }).from(adminRewards).where(where);
      const pendingResult = await db.select({ count: count() }).from(adminRewards)
        .where(eq(adminRewards.status, "pending"));
      const paidResult = await db.select({ count: count() }).from(adminRewards)
        .where(eq(adminRewards.status, "paid"));

      // 각 행에 사용자 이름 + 수령 주소 포함
      const rowsWithUser = await Promise.all(rows.map(async (r) => {
        const userInfo = await db.select({ name: users.name, email: users.email })
          .from(users).where(eq(users.id, r.userId)).limit(1);
        // botUsers 테이블에서 수령 주소 조회 (userId 기준으로 매칭)
        const botUserInfo = await db.select({ receiveAddress: botUsers.receiveAddress, walletAddress: botUsers.walletAddress })
          .from(botUsers)
          .where(sql`${botUsers.uid} IN (SELECT uid FROM bot_users WHERE id = ${r.userId}) OR ${botUsers.id} = ${r.userId}`)
          .limit(1);
        return {
          ...r,
          userName: userInfo[0]?.name ?? null,
          userEmail: userInfo[0]?.email ?? null,
          receiveAddress: botUserInfo[0]?.receiveAddress ?? null,
          walletAddress: botUserInfo[0]?.walletAddress ?? null,
        };
      }));

      return {
        rows: rowsWithUser,
        total: totalResult[0]?.count ?? 0,
        stats: {
          pending: pendingResult[0]?.count ?? 0,
          paid: paidResult[0]?.count ?? 0,
        },
      };
    }),

  // 수익 직접 입력 (관리자)
  create: customAdminProcedure
    .input(z.object({
      userId: z.number(),
      rewardType: z.enum(["xusd", "usdt", "xp_mining"]),
      amount: z.string(),
      note: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const user = await db.select().from(users).where(eq(users.id, input.userId)).limit(1);
      if (!user[0]) throw new Error("User not found");
      await db.insert(adminRewards).values({
        userId: input.userId,
        rewardType: input.rewardType,
        amount: input.amount,
        status: "pending",
        note: input.note ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return { success: true };
    }),

  // 수익 승인 (pending → paid) - txHash 선택적 입력
  approve: customAdminProcedure
    .input(z.object({
      id: z.number(),
      txHash: z.string().optional(), // USDT 지급 시 트랜잭션 해시
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(adminRewards)
        .set({
          status: "paid",
          paidAt: new Date(),
          updatedAt: new Date(),
          note: input.txHash ? `TxHash: ${input.txHash}` : undefined,
        })
        .where(eq(adminRewards.id, input.id));
      return { success: true };
    }),

  // 수익 일괄 승인
  approveAll: customAdminProcedure
    .input(z.object({ type: z.enum(["xusd", "usdt", "xp_mining", "all"]).optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const condition = input.type && input.type !== "all"
        ? and(eq(adminRewards.status, "pending"), eq(adminRewards.rewardType, input.type as any))
        : eq(adminRewards.status, "pending");
      await db.update(adminRewards)
        .set({ status: "paid", paidAt: new Date(), updatedAt: new Date() })
        .where(condition);
      return { success: true };
    }),

  // 수익 삭제
  delete: customAdminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.delete(adminRewards).where(eq(adminRewards.id, input.id));
      return { success: true };
    }),

  // 자동 전송 실패 항목 재시도
  retryTransfer: customAdminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const reward = await db.select().from(adminRewards).where(eq(adminRewards.id, input.id)).limit(1);
      if (!reward[0]) throw new Error("Reward not found");
      if (reward[0].autoTransferStatus !== 'failed') throw new Error("Only failed transfers can be retried");
      if (reward[0].rewardType !== 'usdt') throw new Error("Only USDT rewards support auto transfer");
      // 수령 주소 조회
      const botUserInfo = await db.select({ receiveAddress: botUsers.receiveAddress })
        .from(botUsers)
        .where(eq(botUsers.id, reward[0].userId))
        .limit(1);
      const receiveAddress = botUserInfo[0]?.receiveAddress;
      if (!receiveAddress) throw new Error("No receive address registered for this user");
      // 전송 시도
      const result = await transferUSDT(receiveAddress, reward[0].amount);
      if (result.success && result.txHash) {
        const { getBscScanUrl } = await import('./usdtTransfer.js');
        await db.update(adminRewards).set({
          autoTransferStatus: 'sent',
          autoTxHash: result.txHash,
          transferError: null,
          updatedAt: new Date(),
        }).where(eq(adminRewards.id, input.id));
        return { success: true, txHash: result.txHash, explorerUrl: getBscScanUrl(result.txHash) };
      } else {
        await db.update(adminRewards).set({
          transferError: result.error ?? 'Unknown error',
          updatedAt: new Date(),
        }).where(eq(adminRewards.id, input.id));
        throw new Error(result.error ?? 'Transfer failed');
      }
    }),
  // 사용자 목록 (수익 입력 시 사용자 선택용)
  userList: customAdminProcedure
    .input(z.object({ search: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const rows = await db.select({
        id: users.id,
        name: users.name,
        email: users.email,
      }).from(users)
        .where(input.search ? like(users.name, `%${input.search}%`) : undefined)
        .limit(50);
      return rows;
    }),
});

// ─── AI Trade Chat ──────────────────────────────────────────────────────────
const aiTradeChatRouter = router({
  ask: publicProcedure
    .input(z.object({
      pair: z.string(),
      type: z.enum(["BUY", "SELL"]),
      confidence: z.number(),
      price: z.string(),
      question: z.string().max(500),
    }))
    .mutation(async ({ input }) => {
      const { pair, type, confidence, price, question } = input;
      const isBuy = type === "BUY";
      const systemPrompt = `당신은 전문 암호화폐 트레이딩 AI 분석가입니다. 현재 ${pair} ${isBuy ? "매수(BUY)" : "매도(SELL)"} 신호를 분석 중입니다.

현재 신호 정보:
- 페어: ${pair}
- 방향: ${isBuy ? "매수(BUY)" : "매도(SELL)"}
- 신뢰도: ${confidence}%
- 현재 가격: $${price}

다음 규칙을 따르세요:
1. 한국어로 답변하세요.
2. 200자 이내로 간결하게 답변하세요.
3. 구체적인 수치와 근거를 포함하세요.
4. 투자 조언이 아닌 분석 정보로 제공하세요.
5. 마크다운 볼드(**텍스트**)를 적절히 사용하세요.`;
      try {
        const { invokeLLM } = await import("./_core/llm");
        const response = await invokeLLM({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: question },
          ],
        });
        const content = response?.choices?.[0]?.message?.content;
        return { reply: typeof content === "string" ? content : "분석 결과를 가져오는 중 오류가 발생했습니다." };
      } catch {
        return { reply: "AI 분석 서비스에 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
      }
    }),
});
// ─── Admin Mining Management ──────────────────────────────────────────────
const adminMiningRouter = router({
  // 전체 채굴기 목록 조회 (관리자용)
  list: customAdminProcedure
    .input(z.object({
      page: z.number().default(1),
      pageSize: z.number().default(20),
      status: z.enum(["active", "inactive", "all"]).default("all"),
      search: z.string().optional(), // 지갑 주소 검색
    }))
    .query(async ({ ctx, input }) => {
      if (ctx.isAdminDemo) {
        const demoMachines = [
          { id: 1, userWallet: "0x742d...5f2bD18", machineType: "solo" as const, xusdAmount: "500.00", usdtAmount: "0.00", dailyRate: "0.0050", totalXpMined: "1250.50", status: "active" as const, purchasedAt: new Date(Date.now() - 10 * 86400000), createdAt: new Date(Date.now() - 10 * 86400000) },
          { id: 2, userWallet: "0x8Ba1...64DBA72", machineType: "combo" as const, xusdAmount: "300.00", usdtAmount: "200.00", dailyRate: "0.0100", totalXpMined: "3800.00", status: "active" as const, purchasedAt: new Date(Date.now() - 20 * 86400000), createdAt: new Date(Date.now() - 20 * 86400000) },
          { id: 3, userWallet: "0xdD2F...Bf44C0", machineType: "solo" as const, xusdAmount: "1000.00", usdtAmount: "0.00", dailyRate: "0.0050", totalXpMined: "8500.00", status: "inactive" as const, purchasedAt: new Date(Date.now() - 40 * 86400000), createdAt: new Date(Date.now() - 40 * 86400000) },
          { id: 4, userWallet: "0x1234...9AbCdE", machineType: "combo" as const, xusdAmount: "200.00", usdtAmount: "100.00", dailyRate: "0.0100", totalXpMined: "450.00", status: "active" as const, purchasedAt: new Date(Date.now() - 5 * 86400000), createdAt: new Date(Date.now() - 5 * 86400000) },
        ];
        const filtered = demoMachines.filter(m => {
          if (input.status !== "all" && m.status !== input.status) return false;
          if (input.search && !m.userWallet.toLowerCase().includes(input.search.toLowerCase())) return false;
          return true;
        });
        return {
          rows: filtered.slice((input.page - 1) * input.pageSize, input.page * input.pageSize),
          total: filtered.length,
          stats: { active: demoMachines.filter(m => m.status === "active").length, inactive: demoMachines.filter(m => m.status === "inactive").length },
        };
      }
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const conditions: any[] = [];
      if (input.status !== "all") conditions.push(eq(miningMachines.status, input.status as "active" | "inactive"));
      if (input.search) conditions.push(like(miningMachines.userWallet, `%${input.search}%`));
      const rows = await db.select().from(miningMachines)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(miningMachines.createdAt))
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize);
      const [totalRow] = await db.select({ count: count() }).from(miningMachines)
        .where(conditions.length > 0 ? and(...conditions) : undefined);
      const [activeRow] = await db.select({ count: count() }).from(miningMachines).where(eq(miningMachines.status, "active"));
      const [inactiveRow] = await db.select({ count: count() }).from(miningMachines).where(eq(miningMachines.status, "inactive"));
      return {
        rows,
        total: totalRow?.count ?? 0,
        stats: { active: activeRow?.count ?? 0, inactive: inactiveRow?.count ?? 0 },
      };
    }),

  // 채굴기 상태 변경 (active ↔ inactive)
  setStatus: customAdminProcedure
    .input(z.object({
      id: z.number(),
      status: z.enum(["active", "inactive"]),
      reason: z.string().optional(), // 비활성화 사유
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.update(miningMachines)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(miningMachines.id, input.id));
      return { success: true, status: input.status };
    }),

  // 채굴기 일괄 비활성화 (특정 지갑 주소의 모든 채굴기)
  setStatusByWallet: customAdminProcedure
    .input(z.object({
      userWallet: z.string(),
      status: z.enum(["active", "inactive"]),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const result = await db.update(miningMachines)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(miningMachines.userWallet, input.userWallet));
      return { success: true, status: input.status };
    }),
});

// ─── App Router ───────────────────────────────────────────────────────────────
// --- Signal Favorites Router
const signalFavoritesRouter = router({
  // 즐겨찾기 추가
  add: publicProcedure
    .input(z.object({
      walletAddress: z.string().min(10),
      pair: z.string(),
      type: z.enum(["BUY", "SELL"]),
      price: z.string(),
      confidence: z.number().int().min(0).max(100),
      note: z.string().max(300).optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      // 중복 체크 (같은 지갑 + 같은 pair + 같은 type)
      const existing = await db.select().from(signalFavorites)
        .where(and(
          eq(signalFavorites.walletAddress, input.walletAddress),
          eq(signalFavorites.pair, input.pair),
          eq(signalFavorites.type, input.type)
        ))
        .limit(1);
      if (existing.length > 0) {
        return { success: false, message: "이미 즐겨찾기에 추가된 신호입니다." };
      }
      await db.insert(signalFavorites).values({
        walletAddress: input.walletAddress,
        pair: input.pair,
        type: input.type,
        price: input.price,
        confidence: input.confidence,
        note: input.note,
      });
      return { success: true };
    }),
  // 즐겨찾기 삭제
  remove: publicProcedure
    .input(z.object({
      walletAddress: z.string(),
      pair: z.string(),
      type: z.enum(["BUY", "SELL"]),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db.delete(signalFavorites)
        .where(and(
          eq(signalFavorites.walletAddress, input.walletAddress),
          eq(signalFavorites.pair, input.pair),
          eq(signalFavorites.type, input.type)
        ));
      return { success: true };
    }),
  // 즐겨찾기 목록 조회
  list: publicProcedure
    .input(z.object({
      walletAddress: z.string(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const rows = await db.select().from(signalFavorites)
        .where(eq(signalFavorites.walletAddress, input.walletAddress))
        .orderBy(desc(signalFavorites.createdAt));
      return rows;
    }),
  // 즐겨찾기 여부 확인
  check: publicProcedure
    .input(z.object({
      walletAddress: z.string(),
      pair: z.string(),
      type: z.enum(["BUY", "SELL"]),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { isFavorite: false };
      const rows = await db.select().from(signalFavorites)
        .where(and(
          eq(signalFavorites.walletAddress, input.walletAddress),
          eq(signalFavorites.pair, input.pair),
          eq(signalFavorites.type, input.type)
        ))
        .limit(1);
            return { isFavorite: rows.length > 0 };
    }),
});

// ─── Admin Referral Change Requests ───────────────────────────────────────────────────────────────────────
const adminReferralRouter = router({
  // 추천인 변경 요청 목록 조회
  listReferralChangeRequests: customAdminProcedure
    .input(z.object({
      status: z.enum(["pending", "approved", "rejected", "all"]).default("pending"),
      limit: z.number().min(1).max(100).default(50),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const where = input.status === "all" ? undefined : eq(referralChangeRequests.status, input.status);
      const rows = await db.select()
        .from(referralChangeRequests)
        .where(where)
        .orderBy(desc(referralChangeRequests.createdAt))
        .limit(input.limit)
        .offset(input.offset);
      // 요청자 정보 연결
      const enriched = await Promise.all(rows.map(async (r) => {
        const [requester] = await db.select({ nickname: botUsers.nickname, walletAddress: botUsers.walletAddress })
          .from(botUsers).where(eq(botUsers.uid, r.requesterUid));
        const [currentRef] = r.currentReferrerUid
          ? await db.select({ nickname: botUsers.nickname, walletAddress: botUsers.walletAddress })
              .from(botUsers).where(eq(botUsers.uid, r.currentReferrerUid))
          : [null];
        const [newRef] = r.newReferrerUid
          ? await db.select({ nickname: botUsers.nickname, walletAddress: botUsers.walletAddress })
              .from(botUsers).where(eq(botUsers.uid, r.newReferrerUid))
          : [null];
        return {
          ...r,
          requesterNickname: requester?.nickname ?? requester?.walletAddress?.slice(0,8),
          requesterWallet: requester?.walletAddress,
          currentRefNickname: currentRef?.nickname ?? currentRef?.walletAddress?.slice(0,8) ?? null,
          newRefNickname: newRef?.nickname ?? newRef?.walletAddress?.slice(0,8) ?? null,
        };
      }));
      return { requests: enriched };
    }),

  // 추천인 변경 승인
  approveReferralChange: customAdminProcedure
    .input(z.object({ id: z.number(), adminNote: z.string().optional() }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [req] = await db.select()
        .from(referralChangeRequests)
        .where(and(eq(referralChangeRequests.id, input.id), eq(referralChangeRequests.status, "pending")));
      if (!req) throw new TRPCError({ code: "NOT_FOUND", message: "요청을 찾을 수 없습니다." });
      // botUsers.referrerUid 업데이트
      await db.update(botUsers)
        .set({ referrerUid: req.newReferrerUid ?? undefined })
        .where(eq(botUsers.uid, req.requesterUid));
      // 요청 상태 업데이트
      await db.update(referralChangeRequests)
        .set({ status: "approved", adminNote: input.adminNote })
        .where(eq(referralChangeRequests.id, input.id));
      return { success: true, message: "추천인 변경이 승인되었습니다." };
    }),

  // 추천인 변경 거절
  rejectReferralChange: customAdminProcedure
    .input(z.object({ id: z.number(), adminNote: z.string().optional() }))
    .mutation(async ({ input }) => {
      const { TRPCError } = await import("@trpc/server");
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const [req] = await db.select()
        .from(referralChangeRequests)
        .where(and(eq(referralChangeRequests.id, input.id), eq(referralChangeRequests.status, "pending")));
      if (!req) throw new TRPCError({ code: "NOT_FOUND", message: "요청을 찾을 수 없습니다." });
      await db.update(referralChangeRequests)
        .set({ status: "rejected", adminNote: input.adminNote })
        .where(eq(referralChangeRequests.id, input.id));
      return { success: true, message: "추천인 변경 요청이 거절되었습니다." };
    }),
});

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
  mining: miningRouter,
  otc: otcRouter,
  earnings: earningsRouter,
  receiveAddress: receiveAddressRouter,
  adminEarnings: adminEarningsRouter,
  adminMining: adminMiningRouter,
  aiTradeChat: aiTradeChatRouter,
  signalFavorites: signalFavoritesRouter,
  adminReferral: adminReferralRouter,
  kyc: kycRouter,
  adminKyc: adminKycRouter,
});

export type AppRouter = typeof appRouter;
