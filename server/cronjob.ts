/**
 * Daily ROI Distribution Cron Job
 * 매일 자정(UTC) 활성 주문에 대해 일일 수익을 자동 계산·배분
 */
import { getDb } from "./db";
import { exchangeOrders, rewardDistributions, botUsers, botProducts } from "../drizzle/schema";
import { eq, and, sql, isNotNull } from "drizzle-orm";
import { notifyRewardDistributed } from "./telegram";
import { broadcastRewardDistributed, broadcastCronJobComplete } from "./realtime";

// 추천인 보너스 비율 (레벨별)
const REFERRAL_BONUS_RATES: Record<number, number> = {
  0: 0,      // 레벨 0: 추천 보너스 없음
  1: 0.05,   // 레벨 1: 5%
  2: 0.08,   // 레벨 2: 8%
  3: 0.10,   // 레벨 3: 10%
  4: 0.12,   // 레벨 4: 12%
  5: 0.15,   // 레벨 5: 15%
  6: 0.18,   // 레벨 6: 18%
  7: 0.20,   // 레벨 7: 20%
  8: 0.25,   // 레벨 8: 25%
};

interface CronJobResult {
  success: boolean;
  processedOrders: number;
  totalDistributed: string;
  referralBonuses: number;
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
      errors: ["Cron job is already running"],
      executedAt: new Date(),
    };
  }

  cronRunning = true;
  const errors: string[] = [];
  let processedOrders = 0;
  let totalDistributed = 0;
  let referralBonuses = 0;

  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");
    // 1. 활성 주문 조회 (status = 'active', isPausedReward = false)
    const activeOrders = await db
      .select({
        orderId: exchangeOrders.orderId,
        userUid: exchangeOrders.userUid,
        amount: exchangeOrders.amount,
        dailyRoi: exchangeOrders.dailyRoi,
        botProductId: exchangeOrders.botProductId,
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

        // 3. 수익 기록 생성 (pending 상태)
        const newPending = parseFloat(user.pendingAmount || "0") + dailyEarning;
        const userThreshold = parseFloat(user.threshold || "5");

        // pending 금액이 임계값 이상이면 distributed로, 아니면 pending으로
        const rewardStatus = newPending >= userThreshold ? "distributed" : "pending";

        await db.insert(rewardDistributions).values({
          userUid: order.userUid,
          orderId: order.orderId,
          amount: dailyEarning.toFixed(8),
          type: "daily",
          status: rewardStatus,
          distributedAt: rewardStatus === "distributed" ? new Date() : null,
        });

        // 4. 사용자 pendingAmount 업데이트
        if (rewardStatus === "distributed") {
          // 임계값 초과 → pending 리셋
          await db.update(botUsers)
            .set({ pendingAmount: "0" })
            .where(eq(botUsers.uid, order.userUid));
        } else {
          // pending 누적
          await db.update(botUsers)
            .set({ pendingAmount: newPending.toFixed(8) })
            .where(eq(botUsers.uid, order.userUid));
        }

        // 5. 주문 totalEarned 업데이트
        const newTotalEarned = parseFloat(order.totalEarned || "0") + dailyEarning;
        await db.update(exchangeOrders)
          .set({ totalEarned: newTotalEarned.toFixed(8) })
          .where(eq(exchangeOrders.orderId, order.orderId));

        totalDistributed += dailyEarning;
        processedOrders++;

        // 실시간 인앱 알림 발송
        broadcastRewardDistributed(order.userUid, {
          amount: dailyEarning.toFixed(8),
          type: "daily",
          orderId: order.orderId,
        });

        // 텔레그램 알림 발송 (telegramChatId가 있는 경우)
        const [userForTg] = await db
          .select({ telegramChatId: botUsers.telegramChatId })
          .from(botUsers)
          .where(eq(botUsers.uid, order.userUid));
        if (userForTg?.telegramChatId) {
          notifyRewardDistributed(
            userForTg.telegramChatId,
            {
              amount: dailyEarning.toFixed(8),
              currency: "USDT",
              type: "daily",
            }
          ).catch(() => {}); // fire and forget
        }

        // 6. 추천인 보너스 계산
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
              const bonusRate = REFERRAL_BONUS_RATES[referrer.level] || 0;
              if (bonusRate > 0) {
                const referralBonus = dailyEarning * bonusRate;

                await db.insert(rewardDistributions).values({
                  userUid: referrer.uid,
                  orderId: order.orderId,
                  amount: referralBonus.toFixed(8),
                  type: "referral",
                  status: "distributed",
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
      errors,
      executedAt: new Date(),
    };

    lastCronResult = result;
    console.log(`[CronJob] Daily ROI distribution completed: ${processedOrders} orders, $${totalDistributed.toFixed(4)} distributed, ${referralBonuses} referral bonuses`);

    // 관리자에게 크론잡 완료 알림
    broadcastCronJobComplete({
      processedOrders,
      totalDistributed: totalDistributed.toFixed(8),
      referralBonuses,
    });

    return result;
  } catch (err: any) {
    const result: CronJobResult = {
      success: false,
      processedOrders,
      totalDistributed: totalDistributed.toFixed(8),
      referralBonuses,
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
    // 이후 24시간마다 반복
    setInterval(() => {
      runDailyRoiDistribution();
    }, TWENTY_FOUR_HOURS);
  }, msUntilMidnight);
}
