import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

/**
 * Hook to check if current admin session is in demo mode.
 * Provides isDemo flag and a demoGuard function that shows toast + blocks action.
 */
export function useAdminDemo() {
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    try {
      // Check cookie
      const cookieMatch = document.cookie.match(/(?:^|; )xplaybot_admin=([^;]*)/);
      if (cookieMatch) {
        const session = JSON.parse(decodeURIComponent(cookieMatch[1]));
        if (session?.isDemo) {
          setIsDemo(true);
          return;
        }
      }
      // Fallback to localStorage
      const raw = localStorage.getItem("xplaybot_admin_session");
      if (raw) {
        const session = JSON.parse(raw);
        if (session?.isDemo) {
          setIsDemo(true);
          return;
        }
      }
    } catch {}
    setIsDemo(false);
  }, []);

  /**
   * Call before any write action. Returns true if blocked (demo mode).
   * Shows a toast notification automatically.
   */
  const demoGuard = useCallback((): boolean => {
    if (isDemo) {
      toast.warning("데모 모드에서는 데이터 변경이 불가합니다 (Demo mode: read-only)", {
        duration: 3000,
      });
      return true; // blocked
    }
    return false; // allowed
  }, [isDemo]);

  return { isDemo, demoGuard };
}
