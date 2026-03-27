import { useEffect, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";

export interface LiveStats {
  totalUsers: number;
  totalOrders: number;
  activeOrders: number;
  totalVolume: string;
  pendingRedemptions: number;
  timestamp: Date;
}

export interface LiveOrder {
  orderId: string;
  userUid: string;
  amount: string;
  currency: string;
  status: string;
  createdAt: Date;
}

export interface LiveUser {
  uid: string;
  walletAddress: string;
  country?: string;
  createdAt: Date;
}

export interface RewardNotification {
  amount: string;
  type: string;
  orderId: string;
  userUid: string;
  timestamp: Date;
}

export interface CronJobNotification {
  processedOrders: number;
  totalDistributed: string;
  referralBonuses: number;
  timestamp: Date;
}

export interface BotEarningsBreakdown {
  productId: number;
  productName: string;
  productType: string;
  orderCount: number;
  totalInvestment: string;
  dailyEarnings: string;
  perSecondRate: string;
  avgRoi: string;
  share: string;
}

export interface LiveEarnings {
  activeOrderCount: number;
  totalActiveInvestment: string;
  totalDailyEarnings: string;
  perSecondRate: string;
  todayDistributed: string;
  todayDistributedCount: number;
  botBreakdown: BotEarningsBreakdown[];
  timestamp: Date;
}

interface UseRealtimeOptions {
  isAdmin?: boolean;
  userUid?: string;
  onNewOrder?: (order: LiveOrder) => void;
  onOrderUpdate?: (data: { orderId: string; status: string }) => void;
  onNewUser?: (user: LiveUser) => void;
  onRedemptionRequest?: (data: { id: number; userUid: string; amount: string }) => void;
  onRewardDistributed?: (reward: RewardNotification) => void;
  onCronJobComplete?: (result: CronJobNotification) => void;
  onLiveEarnings?: (earnings: LiveEarnings) => void;
}

export function useRealtime(options: UseRealtimeOptions = {}) {
  const [connected, setConnected] = useState(false);
  const [liveStats, setLiveStats] = useState<LiveStats | null>(null);
  const [liveEarnings, setLiveEarnings] = useState<LiveEarnings | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io(window.location.origin, {
      path: "/api/socket.io",
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      if (options.isAdmin) {
        socket.emit("join:admin");
      }
      if (options.userUid) {
        socket.emit("join:user", options.userUid);
      }
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("stats:update", (stats: LiveStats) => {
      setLiveStats(stats);
    });

    socket.on("earnings:live", (earnings: LiveEarnings) => {
      setLiveEarnings(earnings);
      if (options.onLiveEarnings) {
        options.onLiveEarnings(earnings);
      }
    });

    if (options.onNewOrder) {
      socket.on("order:new", options.onNewOrder);
    }
    if (options.onOrderUpdate) {
      socket.on("order:update", options.onOrderUpdate);
    }
    if (options.onNewUser) {
      socket.on("user:new", options.onNewUser);
    }
    if (options.onRedemptionRequest) {
      socket.on("redemption:new", options.onRedemptionRequest);
    }
    if (options.onRewardDistributed) {
      socket.on("reward:distributed", options.onRewardDistributed);
    }
    if (options.onCronJobComplete) {
      socket.on("cronjob:complete", options.onCronJobComplete);
    }

    return () => {
      socket.disconnect();
    };
  }, [options.isAdmin, options.userUid]);

  return { connected, liveStats, liveEarnings, socket: socketRef.current };
}
