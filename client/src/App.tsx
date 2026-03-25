import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminUserTree from "./pages/admin/AdminUserTree";
import AdminExchangeOrders from "./pages/admin/AdminExchangeOrders";
import AdminArbitrageOrders from "./pages/admin/AdminArbitrageOrders";
import AdminBotProducts from "./pages/admin/AdminBotProducts";
import AdminRedemptionReview from "./pages/admin/AdminRedemptionReview";
import AdminDailyReports from "./pages/admin/AdminDailyReports";
import AdminContractAddresses from "./pages/admin/AdminContractAddresses";
import AdminArbitrageAddresses from "./pages/admin/AdminArbitrageAddresses";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import AdminExchangeConfig from "./pages/admin/AdminExchangeConfig";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminSecurity from "./pages/admin/AdminSecurity";

function Router() {
  return (
    <Switch>
      {/* Public Site */}
      <Route path="/" component={Home} />

      {/* Admin Login */}
      <Route path="/admin/login" component={AdminLogin} />

      {/* Admin Routes */}
      <Route path="/admin">
        {() => (
          <AdminLayout>
            <Switch>
              <Route path="/admin" component={AdminDashboard} />
              <Route path="/admin/dashboard" component={AdminDashboard} />
              <Route path="/admin/users" component={AdminUsers} />
              <Route path="/admin/user-tree" component={AdminUserTree} />
              <Route path="/admin/exchange-orders" component={AdminExchangeOrders} />
              <Route path="/admin/arbitrage-orders" component={AdminArbitrageOrders} />
              <Route path="/admin/bot-products" component={AdminBotProducts} />
              <Route path="/admin/redemption-review" component={AdminRedemptionReview} />
              <Route path="/admin/daily-reports" component={AdminDailyReports} />
              <Route path="/admin/contract-addresses" component={AdminContractAddresses} />
              <Route path="/admin/arbitrage-addresses" component={AdminArbitrageAddresses} />
              <Route path="/admin/audit-logs" component={AdminAuditLogs} />
              <Route path="/admin/exchange-config" component={AdminExchangeConfig} />
              <Route path="/admin/settings" component={AdminSettings} />
              <Route path="/admin/security" component={AdminSecurity} />
              <Route component={NotFound} />
            </Switch>
          </AdminLayout>
        )}
      </Route>

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
