/**
 * Daily ROI Distribution Cron Job
 * 매일 자정(UTC) 활성 주문에 대해 일일 수익을 자동 계산·배분
 * - USDT 봇: pendingAmount >= threshold 시 receiveAddress로 자동 USDT 전송
 * - XUSD 봇: dailyEarning을 xusdPoints로 자동 충전
 */
import { getDb } from "./db";
import { exchangeOrders, rewardDistributions, botUsers, botProducts, miningMachines, xpMiningRewards } from "../drizzle/schema";
import { eq, and, sql, isNotNull, count, sum } from "drizzle-orm";
import { notifyRewardDistributed, notifySubscriptionExpiring, sendMessage, notifyAdminLowPayoutBalance } from "./telegram";
import { broadcastRewardDistributed, broadcastCronJobComplete, broadcastSubscriptionExpiring } from "./realtime";
import { notifications, levelLimits } from "../drizzle/schema";
import { transferUSDT, isAutoTransferConfigured, getPayoutWalletBalance } from "./usdtTransfer";

// 추천인 보너스 비율 폴백 (레벨별) - DB에 데이터 없을 때 사용
const REFERRAL_BONUS_RATES_FALLBACK: Record<number, number> = {
  0: 0, 1: 0.05, 2: 0.08, 3: 0.10, 4: 0.12, 5: 0.15, 6: 0.18, 7: 0.20, 8: 0.25,
};

// DB에서 레벨별 보너스 비율 로드
async function loadReferralBonusRates(): Promise<Record<number, number>> {
  try {
    const db = await getDb();
    if (!db) return REFERRAL_BONUS_RATES_FALLBACK;
    const limits = await db.select({ level: levelLimits.level, referralBonusRate: levelLimits.referralBonusRate }).from(levelLimits);
    if (limits.length === 0) return REFERRAL_BONUS_RATES_FALLBACK;
    const rates: Record<number, number> = {};
    for (const l of limits) {
      rates[l.level] = parseFloat(l.referralBonusRate) / 100; // DB에는 %단위(5=5%), 코드에서는 0.05
    }
    return rates;
  } catch {
    return REFERRAL_BONUS_RATES_FALLBACK;
  }
}

interface CronJobResult {
  success: boolean;
  processedOrders: number;
  totalDistributed: string;
  referralBonuses: number;
  usdtAutoSent: number;
  xusdPointsAdded: number;
  errors: string[];
  executedAt: Date;
}

let lastCronResult: CronJobResult | null = null;
let cronRunning = false;

export function getLastCronResult(): CronJobResult | null {
  return lastCronResult;
}

export function isCronRunning(): boolean {
  return cronRunning;
}

export async function runDailyRoiDistribution(): Promise<CronJobResult> {
  if (cronRunning) {
    return {
      success: false,
      processedOrders: 0,
      totalDistributed: "0",
      referralBonuses: 0,
      usdtAutoSent: 0,
      xusdPointsAdded: 0,
      errors: ["Cron job is already running"],
      executedAt: new Date(),
    };
  }

  cronRunning = true;
  const errors: string[] = [];
  let processedOrders = 0;
  let totalDistributed = 0;
  let referralBonuses = 0;
  let usdtAutoSent = 0;
  let xusdPointsAdded = 0;

  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 0. DB에서 레벨별 추천 보너스 비율 로드
    const referralBonusRates = await loadReferralBonusRates();

    // 자동 USDT 전송 설정 여부 확인
    const autoTransferEnabled = isAutoTransferConfigured();

    // 1. 활성 주문 조회 (status = 'active', isPausedReward = false)
    const activeOrders = await db
      .select({
        orderId: exchangeOrders.orderId,
        userUid: exchangeOrders.userUid,
        amount: exchangeOrders.amount,
        dailyRoi: exchangeOrders.dailyRoi,
        botProductId: exchangeOrders.botProductId,
        currency: exchangeOrders.currency,
        totalEarned: exchangeOrders.totalEarned,
      })
      .from(exchangeOrders)
      .where(eq(exchangeOrders.status, "active"));

    // 2. 각 주문에 대해 일일 수익 계산
    for (const order of activeOrders) {
      try {
        // 사용자 확인 (일시 중지 여부)
        const [user] = await db
          .select({
            uid: botUsers.uid,
            isPausedReward: botUsers.isPausedReward,
            isReturned: botUsers.isReturned,
            referrerUid: botUsers.referrerUid,
            level: botUsers.level,
            pendingAmount: botUsers.pendingAmount,
            threshold: botUsers.threshold,
            receiveAddress: botUsers.receiveAddress,
            xusdPoints: botUsers.xusdPoints,
            telegramChatId: botUsers.telegramChatId,
          })
          .from(botUsers)
          .where(eq(botUsers.uid, order.userUid));

        if (!user || user.isPausedReward) {
          continue; // 일시 중지된 사용자 건너뛰기
        }

        // 일일 ROI 계산
        let dailyRoiRate = parseFloat(order.dailyRoi || "0");
        if (dailyRoiRate === 0 && order.botProductId) {
          // 봇 제품에서 ROI 가져오기
          const [product] = await db
            .select({ dailyRoi: botProducts.dailyRoi })
            .from(botProducts)
            .where(eq(botProducts.id, order.botProductId));
          if (product) {
            dailyRoiRate = parseFloat(product.dailyRoi);
          }
        }

        if (dailyRoiRate <= 0) continue;

        const orderAmount = parseFloat(order.amount);
        const dailyEarning = orderAmount * (dailyRoiRate / 100);

        // ─── 통화 분기: XUSD vs USDT ─────────────────────────────────────────
        const orderCurrency = (order.currency || "USDT").toUpperCase();
        const isXusd = orderCurrency === "XUSD";

        if (isXusd) {
          // ── XUSD 경로: 포인트(xusdPoints)로 자동 충전 ──────────────────────
          const currentPoints = parseFloat(user.xusdPoints || "0");
          const newPoints = currentPoints + dailyEarning;

          // rewardDistributions 기록 (XUSD)
          await db.insert(rewardDistributions).values({
            userUid: order.userUid,
            orderId: order.orderId,
            amount: dailyEarning.toFixed(8),
            type: "daily",
            rewardCurrency: "XUSD",
            status: "distributed",
            autoTransferStatus: "points_added",
            distributedAt: new Date(),
          });

          // xusdPoints 업데이트
          await db.update(botUsers)
            .set({ xusdPoints: newPoints.toFixed(8) })
            .where(eq(botUsers.uid, order.userUid));

          // 인앱 알림
          await db.insert(notifications).values({
            userUid: order.userUid,
            type: "reward",
            title: "✅ XUSD 포인트 충전",
            message: `${dailyEarning.toFixed(4)} XUSD가 포인트 지갑에 자동 충전되었습니다. (누적: ${newPoints.toFixed(4)} XUSD)`,
            metadata: { amount: dailyEarning.toFixed(8), currency: "XUSD", orderId: order.orderId },
          });

          xusdPointsAdded++;
          totalDistributed += dailyEarning;
          processedOrders++;

          // 실시간 알림
          broadcastRewardDistributed(order.userUid, {
            amount: dailyEarning.toFixed(8),
            type: "daily",
            orderId: order.orderId,
            currency: "XUSD",
          });

          // 텔레그램 알림
          if (user.telegramChatId) {
            notifyRewardDistributed(user.telegramChatId, {
              amount: dailyEarning.toFixed(8),
              currency: "XUSD",
              type: "daily",
            }).catch(() => {});
          }

        } else {
          // ── USDT 경로: pendingAmount 누적 후 임계값 초과 시 자동 전송 ────────
          const newPending = parseFloat(user.pendingAmount || "0") + dailyEarning;
          const userThreshold = parseFloat(user.threshold || "5");
          const shouldAutoTransfer = newPending >= userThreshold;

          let autoTransferStatus: "none" | "sent" | "failed" | "points_added" = "none";
          let autoTxHash: string | undefined;
          let transferError: string | undefined;

          // 임계값 초과 + receiveAddress 있음 + 자동 전송 설정됨 → USDT 자동 전송
          if (shouldAutoTransfer && user.receiveAddress && autoTransferEnabled) {
            console.log(`[CronJob] Auto-transferring ${newPending.toFixed(4)} USDT to ${user.receiveAddress} for user ${order.userUid}`);
            const transferResult = await transferUSDT(user.receiveAddress, newPending.toFixed(6));

            if (transferResult.success && transferResult.txHash) {
              autoTransferStatus = "sent";
              autoTxHash = transferResult.txHash;

              // pendingAmount 리셋
              await db.update(botUsers)
                .set({ pendingAmount: "0" })
                .where(eq(botUsers.uid, order.userUid));

              // 성공 인앱 알림
              await db.insert(notifications).values({
                userUid: order.userUid,
                type: "reward",
                title: "💸 USDT 자동 출금 완료",
                message: `${newPending.toFixed(4)} USDT가 ${user.receiveAddress.slice(0, 8)}...${user.receiveAddress.slice(-6)}으로 자동 출금되었습니다.`,
                metadata: { amount: newPending.toFixed(8), txHash: autoTxHash, address: user.receiveAddress },
              });

              // 텔레그램 알림
              if (user.telegramChatId) {
                sendMessage({
                  chatId: user.telegramChatId,
                  text: `💸 <b>USDT 자동 출금 완료</b>\n\n금액: ${newPending.toFixed(4)} USDT\n주소: ${user.receiveAddress.slice(0, 10)}...\nTx: <a href="https://bscscan.com/tx/${autoTxHash}">${autoTxHash.slice(0, 16)}...</a>`,
                  parseMode: "HTML",
                }).catch(() => {});
              }

              usdtAutoSent++;
            } else {
              // 전송 실패 → pendingAmount 유지, 실패 기록
              autoTransferStatus = "failed";
              transferError = transferResult.error;

              // 실패 시 pendingAmount는 그대로 유지 (다음 날 재시도)
              await db.update(botUsers)
                .set({ pendingAmount: newPending.toFixed(8) })
                .where(eq(botUsers.uid, order.userUid));

              // 실패 인앱 알림
              await db.insert(notifications).values({
                userUid: order.userUid,
                type: "system",
                title: "⚠️ USDT 자동 출금 실패",
                message: `${newPending.toFixed(4)} USDT 자동 출금에 실패했습니다. 수동 출금을 요청해 주세요.`,
                metadata: { amount: newPending.toFixed(8), error: transferError },
              });

              errors.push(`Auto-transfer failed for ${order.userUid}: ${transferError}`);
            }
          } else if (shouldAutoTransfer) {
            // 임계값 초과이지만 자동 전송 미설정 → distributed 상태로 기록
            autoTransferStatus = "none";
            await db.update(botUsers)
              .set({ pendingAmount: "0" })
              .where(eq(botUsers.uid, order.userUid));
          } else {
            // 임계값 미달 → pending 누적
            await db.update(botUsers)
              .set({ pendingAmount: newPending.toFixed(8) })
              .where(eq(botUsers.uid, order.userUid));
          }

          const rewardStatus = shouldAutoTransfer ? "distributed" : "pending";

          // rewardDistributions 기록 (USDT)
          await db.insert(rewardDistributions).values({
            userUid: order.userUid,
            orderId: order.orderId,
            amount: dailyEarning.toFixed(8),
            type: "daily",
            rewardCurrency: "USDT",
            status: rewardStatus,
            autoTransferStatus,
            autoTxHash: autoTxHash || null,
            transferError: transferError || null,
            distributedAt: rewardStatus === "distributed" ? new Date() : null,
          });

          totalDistributed += dailyEarning;
          processedOrders++;

          // 실시간 알림
          broadcastRewardDistributed(order.userUid, {
            amount: dailyEarning.toFixed(8),
            type: "daily",
            orderId: order.orderId,
            currency: "USDT",
          });

          // 텔레그램 알림 (자동 전송 미설정 시만 - 전송 성공/실패는 위에서 이미 발송)
          if (!shouldAutoTransfer && user.telegramChatId) {
            notifyRewardDistributed(user.telegramChatId, {
              amount: dailyEarning.toFixed(8),
              currency: "USDT",
              type: "daily",
            }).catch(() => {});
          }
        }

        // 5. 주문 totalEarned 업데이트
        const newTotalEarned = parseFloat(order.totalEarned || "0") + dailyEarning;
        await db.update(exchangeOrders)
          .set({ totalEarned: newTotalEarned.toFixed(8) })
          .where(eq(exchangeOrders.orderId, order.orderId));

        // 6. 추천인 보너스 계산 (통화 무관하게 적용)
        if (user.referrerUid) {
          try {
            const [referrer] = await db
              .select({
                uid: botUsers.uid,
                level: botUsers.level,
                isPausedReward: botUsers.isPausedReward,
              })
              .from(botUsers)
              .where(eq(botUsers.uid, user.referrerUid));

            if (referrer && !referrer.isPausedReward) {
              const bonusRate = referralBonusRates[referrer.level] ?? 0;
              if (bonusRate > 0) {
                const referralBonus = dailyEarning * bonusRate;

                await db.insert(rewardDistributions).values({
                  userUid: referrer.uid,
                  orderId: order.orderId,
                  amount: referralBonus.toFixed(8),
                  type: "referral",
                  rewardCurrency: isXusd ? "XUSD" : "USDT",
                  status: "distributed",
                  autoTransferStatus: "none",
                  distributedAt: new Date(),
                });

                totalDistributed += referralBonus;
                referralBonuses++;
              }
            }
          } catch (refErr: any) {
            errors.push(`Referral bonus error for ${order.orderId}: ${refErr.message}`);
          }
        }
      } catch (orderErr: any) {
        errors.push(`Order ${order.orderId}: ${orderErr.message}`);
      }
    }

    const result: CronJobResult = {
      success: true,
      processedOrders,
      totalDistributed: totalDistributed.toFixed(8),
      referralBonuses,
      usdtAutoSent,
      xusdPointsAdded,
      errors,
      executedAt: new Date(),
    };

    lastCronResult = result;
    console.log(`[CronJob] Daily ROI distribution completed: ${processedOrders} orders, $${totalDistributed.toFixed(4)} distributed, ${referralBonuses} referral bonuses, ${usdtAutoSent} USDT auto-sent, ${xusdPointsAdded} XUSD points added`);

    // 관리자에게 크론잡 완료 알림
    broadcastCronJobComplete({
      processedOrders,
      totalDistributed: totalDistributed.toFixed(8),
      referralBonuses,
      usdtAutoSent,
      xusdPointsAdded,
    });

    return result;
  } catch (err: any) {
    const result: CronJobResult = {
      success: false,
      processedOrders,
      totalDistributed: totalDistributed.toFixed(8),
      referralBonuses,
      usdtAutoSent,
      xusdPointsAdded,
      errors: [err.message, ...errors],
      executedAt: new Date(),
    };
    lastCronResult = result;
    console.error(`[CronJob] Daily ROI distribution failed:`, err);
    return result;
  } finally {
    cronRunning = false;
  }
}

// ─── Subscription Expiry Check ──────────────────────────────────────────────────────
export async function checkSubscriptionExpiry(): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    const now = new Date();
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const oneDayLater = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);

    // 활성 주문 중 만료일이 3일 이내인 것들 조회
    const expiringOrders = await db
      .select({
        orderId: exchangeOrders.orderId,
        userUid: exchangeOrders.userUid,
        amount: exchangeOrders.amount,
        botProductId: exchangeOrders.botProductId,
        expiresAt: exchangeOrders.expiresAt,
      })
      .from(exchangeOrders)
      .where(
        and(
          eq(exchangeOrders.status, "active"),
          sql`${exchangeOrders.expiresAt} IS NOT NULL`,
          sql`${exchangeOrders.expiresAt} <= ${threeDaysLater}`,
          sql`${exchangeOrders.expiresAt} > ${now}`
        )
      );

    for (const order of expiringOrders) {
      if (!order.expiresAt) continue;
      const msLeft = order.expiresAt.getTime() - now.getTime();
      const daysLeft = Math.ceil(msLeft / (24 * 60 * 60 * 1000));

      // 3일 또는 1일 전에만 알림 (중복 방지: 오늘 이미 알림 보냈는지 확인)
      if (daysLeft !== 3 && daysLeft !== 1) continue;

      const today = now.toISOString().slice(0, 10);
      const existingNotif = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.userUid, order.userUid),
            eq(notifications.type, "expiry_warning"),
            sql`JSON_EXTRACT(metadata, '$.orderId') = ${order.orderId}`,
            sql`JSON_EXTRACT(metadata, '$.daysLeft') = ${daysLeft}`,
            sql`DATE(${notifications.createdAt}) = ${today}`
          )
        );

      if (existingNotif.length > 0) continue;

      // 봇 제품명 조회
      let productName = "Bot";
      if (order.botProductId) {
        const [product] = await db
          .select({ name: botProducts.name })
          .from(botProducts)
          .where(eq(botProducts.id, order.botProductId));
        if (product) productName = product.name;
      }

      const expiresAtStr = order.expiresAt.toISOString().slice(0, 10);

      // 인앱 알림 생성
      await db.insert(notifications).values({
        userUid: order.userUid,
        type: "expiry_warning",
        title: daysLeft <= 1 ? "🚨 구독 내일 만료" : "⏰ 구독 만료 임박",
        message: `${productName} 구독이 ${daysLeft}일 후 만료됩니다. 재구독하여 수익을 계속 받으세요.`,
        metadata: { orderId: order.orderId, daysLeft, productName, expiresAt: expiresAtStr },
      });

      // 소켓 알림
      broadcastSubscriptionExpiring(order.userUid, {
        orderId: order.orderId,
        productName,
        daysLeft,
        expiresAt: expiresAtStr,
      });

      // 텔레그램 알림
      const [user] = await db
        .select({ telegramChatId: botUsers.telegramChatId })
        .from(botUsers)
        .where(eq(botUsers.uid, order.userUid));
      if (user?.telegramChatId) {
        notifySubscriptionExpiring(user.telegramChatId, {
          orderId: order.orderId,
          productName,
          daysLeft,
          expiresAt: expiresAtStr,
        }).catch(() => {});
      }
    }

    console.log(`[CronJob] Subscription expiry check completed: ${expiringOrders.length} orders checked`);
  } catch (err) {
    console.error("[CronJob] Subscription expiry check failed:", err);
  }
}

// ─── Auto-Renewal Check ────────────────────────────────────────────────────────────
export async function checkAutoRenewal(): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    const now = new Date();

    // 만료된 활성 주문 중 autoRenew 사용자 조회
    const expiredOrders = await db
      .select({
        orderId: exchangeOrders.orderId,
        userUid: exchangeOrders.userUid,
        amount: exchangeOrders.amount,
        botProductId: exchangeOrders.botProductId,
        dailyRoi: exchangeOrders.dailyRoi,
      })
      .from(exchangeOrders)
      .where(
        and(
          eq(exchangeOrders.status, "active"),
          sql`${exchangeOrders.expiresAt} IS NOT NULL`,
          sql`${exchangeOrders.expiresAt} <= ${now}`
        )
      );

    let renewed = 0;
    let completed = 0;

    for (const order of expiredOrders) {
      // 사용자 autoRenew 설정 확인
      const [user] = await db
        .select({
          uid: botUsers.uid,
          autoRenew: botUsers.autoRenew,
          pendingAmount: botUsers.pendingAmount,
          level: botUsers.level,
        })
        .from(botUsers)
        .where(eq(botUsers.uid, order.userUid));

      if (!user || !user.autoRenew) {
        // 자동 갱신 비활성화 → 주문 완료 처리
        await db.update(exchangeOrders)
          .set({ status: "completed" })
          .where(eq(exchangeOrders.orderId, order.orderId));
        completed++;
        continue;
      }

      // 봇 제품 확인
      if (!order.botProductId) {
        await db.update(exchangeOrders)
          .set({ status: "completed" })
          .where(eq(exchangeOrders.orderId, order.orderId));
        completed++;
        continue;
      }

      const [product] = await db
        .select()
        .from(botProducts)
        .where(and(eq(botProducts.id, order.botProductId), eq(botProducts.isActive, true)));

      if (!product) {
        await db.update(exchangeOrders)
          .set({ status: "completed" })
          .where(eq(exchangeOrders.orderId, order.orderId));
        completed++;
        continue;
      }

      const orderAmount = parseFloat(order.amount);
      const minAmount = parseFloat(product.minAmount);
      const pendingAmount = parseFloat(user.pendingAmount || "0");

      // 잔여 수익이 최소 구독 금액 이상인지 확인
      const renewAmount = Math.min(orderAmount, pendingAmount);
      if (renewAmount < minAmount) {
        // 잔여 수익 부족 → 주문 완료 + 알림
        await db.update(exchangeOrders)
          .set({ status: "completed" })
          .where(eq(exchangeOrders.orderId, order.orderId));

        await db.insert(notifications).values({
          userUid: order.userUid,
          type: "system",
          title: "❌ 자동 갱신 실패",
          message: `${product.name} 구독의 잔여 수익(₮${pendingAmount.toFixed(2)})이 최소 구독 금액(₮${minAmount.toFixed(2)})보다 적어 자동 갱신이 실패했습니다.`,
          metadata: { orderId: order.orderId, productName: product.name, pendingAmount, minAmount },
        });

        completed++;
        continue;
      }

      // 자동 갱신 실행: 기존 주문 완료 + 새 주문 생성
      await db.update(exchangeOrders)
        .set({ status: "completed" })
        .where(eq(exchangeOrders.orderId, order.orderId));

      const newOrderId = `ORD-${Date.now().toString(36).toUpperCase()}-AR`;
      const startDate = new Date();
      const expiresDate = new Date(startDate.getTime() + product.cycleDays * 24 * 60 * 60 * 1000);

      await db.insert(exchangeOrders).values({
        orderId: newOrderId,
        userUid: order.userUid,
        botProductId: order.botProductId,
        amount: renewAmount.toFixed(8),
        currency: "USDT",
        status: "active",
        dailyRoi: product.dailyRoi,
        totalEarned: "0",
        startedAt: startDate,
        expiresAt: expiresDate,
      });

      // pendingAmount 차감
      const newPending = Math.max(0, pendingAmount - renewAmount);
      await db.update(botUsers)
        .set({ pendingAmount: newPending.toFixed(8) })
        .where(eq(botUsers.uid, order.userUid));

      // 성공 알림
      await db.insert(notifications).values({
        userUid: order.userUid,
        type: "system",
        title: "✅ 자동 갱신 완료",
        message: `${product.name} 구독이 ₮${renewAmount.toFixed(2)}로 자동 갱신되었습니다. 새 주문: ${newOrderId}`,
        metadata: { orderId: newOrderId, oldOrderId: order.orderId, productName: product.name, amount: renewAmount },
      });

      renewed++;
    }

    console.log(`[CronJob] Auto-renewal check: ${renewed} renewed, ${completed} completed out of ${expiredOrders.length} expired orders`);
  } catch (err) {
    console.error("[CronJob] Auto-renewal check failed:", err);
  }
}

// ─── Level Auto-Promotion ────────────────────────────────────────────────────
// 레벨 승급 조건: 직접 추천인 수 + 팀 총 매출(직접 추천인들의 활성 주문 합계)
const LEVEL_PROMOTION_CRITERIA: Record<number, { minReferrals: number; minTeamSales: number }> = {
  1: { minReferrals: 3, minTeamSales: 500 },
  2: { minReferrals: 5, minTeamSales: 2000 },
  3: { minReferrals: 10, minTeamSales: 5000 },
  4: { minReferrals: 20, minTeamSales: 15000 },
  5: { minReferrals: 50, minTeamSales: 50000 },
  6: { minReferrals: 100, minTeamSales: 150000 },
  7: { minReferrals: 200, minTeamSales: 500000 },
  8: { minReferrals: 500, minTeamSales: 1500000 },
};

export function getLevelPromotionCriteria() {
  return LEVEL_PROMOTION_CRITERIA;
}

export async function checkLevelPromotion(): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    // 모든 활성 사용자 조회
    const allUsers = await db
      .select({
        uid: botUsers.uid,
        level: botUsers.level,
        walletAddress: botUsers.walletAddress,
        telegramChatId: botUsers.telegramChatId,
      })
      .from(botUsers)
      .where(eq(botUsers.isActive, true));

    let promoted = 0;

    for (const user of allUsers) {
      const currentLevel = user.level;
      const nextLevel = currentLevel + 1;
      const criteria = LEVEL_PROMOTION_CRITERIA[nextLevel];
      if (!criteria) continue; // 이미 최고 레벨

      // 직접 추천인 수 조회
      const [referralCount] = await db
        .select({ cnt: count() })
        .from(botUsers)
        .where(eq(botUsers.referrerUid, user.uid));

      if (Number(referralCount.cnt) < criteria.minReferrals) continue;

      // 팀 매출 조회 (직접 추천인들의 활성 주문 합계)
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

      const totalTeamSales = parseFloat(teamSales?.total || "0");
      if (totalTeamSales < criteria.minTeamSales) continue;

      // 승급 실행
      await db.update(botUsers)
        .set({ level: nextLevel })
        .where(eq(botUsers.uid, user.uid));

      // 인앱 알림
      await db.insert(notifications).values({
        userUid: user.uid,
        type: "system",
        title: `🎉 레벨 ${nextLevel} 승급!`,
        message: `축하합니다! 추천인 ${Number(referralCount.cnt)}명, 팀 매출 ₮${totalTeamSales.toFixed(2)}으로 레벨 ${nextLevel}로 승급되었습니다.`,
        metadata: { oldLevel: currentLevel, newLevel: nextLevel, referrals: Number(referralCount.cnt), teamSales: totalTeamSales },
      });

      // 텔레그램 알림
      if (user.telegramChatId) {
        sendMessage({
          chatId: user.telegramChatId,
          text: `🎉 <b>레벨 승급 알림</b>\n\n레벨 ${currentLevel} → ${nextLevel}\n추천인: ${Number(referralCount.cnt)}명\n팀 매출: ₮${totalTeamSales.toFixed(2)}\n\n새로운 혜택이 적용됩니다!`,
          parseMode: "HTML",
        }).catch(() => {});
      }

      promoted++;
    }

    console.log(`[CronJob] Level promotion check: ${promoted} users promoted out of ${allUsers.length}`);
  } catch (err) {
    console.error("[CronJob] Level promotion check failed:", err);
  }
}

// ─── Daily XP Mining Distribution ─────────────────────────────────────────────
export async function runDailyXpMining(): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

    // 활성 채굴기 조회
    const activeMachines = await db
      .select()
      .from(miningMachines)
      .where(eq(miningMachines.status, "active"));

    let totalXpDistributed = 0;
    let processedMachines = 0;

    for (const machine of activeMachines) {
      try {
        // 오늘 이미 지급했는지 확인 (중복 방지)
        const existing = await db
          .select({ id: xpMiningRewards.id })
          .from(xpMiningRewards)
          .where(
            and(
              eq(xpMiningRewards.machineId, machine.id),
              eq(xpMiningRewards.rewardDate, today)
            )
          );

        if (existing.length > 0) continue; // 이미 지급됨

        // 일일 XP 채굴량 계산: xusdAmount × dailyRate
        const xusdAmount = parseFloat(machine.xusdAmount);
        const dailyRate = parseFloat(machine.dailyRate);
        const dailyXp = xusdAmount * dailyRate;

        if (dailyXp <= 0) continue;

        // XP 채굴 수익 기록
        await db.insert(xpMiningRewards).values({
          userWallet: machine.userWallet,
          machineId: machine.id,
          xpAmount: dailyXp.toFixed(8),
          xpPriceAtTime: "1.00000000", // 현재 XP 가격 (추후 실시간 연동 가능)
          rewardDate: today,
        });

        // 채굴기 totalXpMined 업데이트
        const newTotal = parseFloat(machine.totalXpMined) + dailyXp;
        await db.update(miningMachines)
          .set({ totalXpMined: newTotal.toFixed(8) })
          .where(eq(miningMachines.id, machine.id));

        totalXpDistributed += dailyXp;
        processedMachines++;
      } catch (machineErr: any) {
        console.error(`[XpMining] Machine ${machine.id} error:`, machineErr.message);
      }
    }

    console.log(`[XpMining] Daily XP mining completed: ${processedMachines} machines, ${totalXpDistributed.toFixed(4)} XP distributed`);
  } catch (err) {
    console.error("[XpMining] Daily XP mining failed:", err);
  }
}

// 크론잡 스케줄러 시작 (매일 자정 UTC 실행)
export function startCronScheduler() {
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

  // 다음 자정까지 대기 시간 계산
  function getMillisUntilMidnightUTC(): number {
    const now = new Date();
    const tomorrow = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 1,
      0, 0, 0, 0
    ));
    return tomorrow.getTime() - now.getTime();
  }

  const msUntilMidnight = getMillisUntilMidnightUTC();
  console.log(`[CronJob] Scheduler started. Next run in ${Math.round(msUntilMidnight / 60000)} minutes (midnight UTC)`);

  // 첫 실행: 다음 자정
  setTimeout(() => {
    runDailyRoiDistribution();
    runDailyXpMining();
    checkSubscriptionExpiry();
    checkAutoRenewal();
    checkLevelPromotion();
    // 이후 24시간마다 반복
    setInterval(() => {
      runDailyRoiDistribution();
      runDailyXpMining();
      checkSubscriptionExpiry();
      checkAutoRenewal();
      checkLevelPromotion();
    }, TWENTY_FOUR_HOURS);
  }, msUntilMidnight);

  // 구독 만료 체크는 6시간마다도 실행 (더 자주 체크)
  setInterval(() => {
    checkSubscriptionExpiry();
    checkAutoRenewal();
  }, 6 * 60 * 60 * 1000);

  // 페이아웃 지갑 잔액 체크는 1시간마다 실행
  setInterval(() => {
    checkPayoutWalletBalance().catch(() => {});
  }, 60 * 60 * 1000);
  // 시작 후 5분 뒤 첫 체크
  setTimeout(() => checkPayoutWalletBalance().catch(() => {}), 5 * 60 * 1000);
}

// ─── Payout Wallet Balance Check ──────────────────────────────────────────────
// 잔액 부족 경고 임계값 (USDT)
const LOW_BALANCE_THRESHOLD_USDT = 500;
// 마지막 경고 발송 시각 (동일 상태에서 반복 발송 방지 - 4시간 쿨다운)
let lastLowBalanceAlertAt: number | null = null;
const LOW_BALANCE_ALERT_COOLDOWN_MS = 4 * 60 * 60 * 1000;

export async function checkPayoutWalletBalance(): Promise<void> {
  if (!isAutoTransferConfigured()) return;
  try {
    const balance = await getPayoutWalletBalance();
    if (!balance) return;
    const usdtAmt = parseFloat(balance.usdtBalance || "0");
    if (usdtAmt >= LOW_BALANCE_THRESHOLD_USDT) {
      // 잔액 충분 → 쿨다운 리셋
      lastLowBalanceAlertAt = null;
      return;
    }
    // 쿨다운 체크
    const now = Date.now();
    if (lastLowBalanceAlertAt && (now - lastLowBalanceAlertAt) < LOW_BALANCE_ALERT_COOLDOWN_MS) return;
    // 관리자 채팅 ID 조회 (systemSettings에서 admin_telegram_chat_id)
    const db = await getDb();
    if (!db) return;
    const { systemSettings } = await import("../drizzle/schema");
    const { eq: eqOp } = await import("drizzle-orm");
    const [setting] = await db.select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eqOp(systemSettings.key, "admin_telegram_chat_id"));
    const adminChatId = setting?.value;
    if (!adminChatId) {
      console.warn("[PayoutCheck] admin_telegram_chat_id not configured in system_settings");
      return;
    }
    // 대기 중인 전송 건수 조회
    const { rewardDistributions: rd } = await import("../drizzle/schema");
    const [pendingRow] = await db.select({ cnt: count() }).from(rd)
      .where(eqOp(rd.autoTransferStatus, "none"));
    const pendingCount = Number(pendingRow?.cnt ?? 0);
    await notifyAdminLowPayoutBalance(adminChatId, {
      usdtBalance: usdtAmt.toFixed(2),
      bnbBalance: parseFloat(balance.bnbBalance || "0").toFixed(4),
      address: balance.address || "",
      threshold: String(LOW_BALANCE_THRESHOLD_USDT),
      pendingCount,
    });
    lastLowBalanceAlertAt = now;
    console.log(`[PayoutCheck] Low balance alert sent: ${usdtAmt.toFixed(2)} USDT`);
  } catch (err) {
    console.error("[PayoutCheck] Balance check failed:", err);
  }
}
