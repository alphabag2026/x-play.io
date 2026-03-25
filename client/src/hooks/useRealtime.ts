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

interface UseRealtimeOptions {
  isAdmin?: boolean;
  onNewOrder?: (order: LiveOrder) => void;
  onOrderUpdate?: (data: { orderId: string; status: string }) => void;
  onNewUser?: (user: LiveUser) => void;
  onRedemptionRequest?: (data: { id: number; userUid: string; amount: string }) => void;
}

export function useRealtime(options: UseRealtimeOptions = {}) {
  const [connected, setConnected] = useState(false);
  const [liveStats, setLiveStats] = useState<LiveStats | null>(null);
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
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("stats:update", (stats: LiveStats) => {
      setLiveStats(stats);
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

    return () => {
      socket.disconnect();
    };
  }, [options.isAdmin]);

  return { connected, liveStats, socket: socketRef.current };
}
