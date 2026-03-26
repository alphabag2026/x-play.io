import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import { WagmiProvider } from "wagmi";
import App from "./App";
import { getLoginUrl } from "./const";
import { wagmiConfig } from "./lib/wagmi";
import "./index.css";

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;
  if (!isUnauthorized) return;

  // Do NOT redirect to Manus OAuth if we're in the admin area
  // Admin uses its own custom session auth (X-Admin-Token header)
  const hash = window.location.hash || "";
  const isAdminRoute = hash.startsWith("#/admin");
  if (isAdminRoute) return;

  window.location.href = getLoginUrl();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

// Wallet session token injector
function getWalletToken(): string {
  try {
    return localStorage.getItem("xplaybot_wallet_token") || "";
  } catch {
    return "";
  }
}

// Admin session token injector - reads from cookie/localStorage and adds to headers
function getAdminToken(): string {
  try {
    // Try cookie first
    const cookieMatch = document.cookie.match(/(?:^|; )xplaybot_admin=([^;]*)/);
    if (cookieMatch) {
      const session = JSON.parse(decodeURIComponent(cookieMatch[1]));
      if (session?.token && session?.expiresAt && new Date(session.expiresAt) > new Date()) {
        return session.token;
      }
    }
    // Fallback to localStorage
    const raw = localStorage.getItem("xplaybot_admin_session");
    if (raw) {
      const session = JSON.parse(raw);
      if (session?.token && session?.expiresAt && new Date(session.expiresAt) > new Date()) {
        return session.token;
      }
    }
  } catch {}
  return "";
}

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(input, init) {
        const adminToken = getAdminToken();
        const headers: Record<string, string> = {};
        if (adminToken) {
          headers["x-admin-token"] = adminToken;
        }
        const walletToken = getWalletToken();
        if (walletToken) {
          headers["x-wallet-token"] = walletToken;
        }
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
          headers: {
            ...(init?.headers as Record<string, string> ?? {}),
            ...headers,
          },
        });
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <WagmiProvider config={wagmiConfig}>
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </trpc.Provider>
  </WagmiProvider>
);
