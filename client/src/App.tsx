import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Router, Switch } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { I18nProvider } from "./i18n";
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
import AdminPaymentApproval from "./pages/admin/AdminPaymentApproval";
import AdminRefundReview from "./pages/admin/AdminRefundReview";
import AdminReferralRequests from "./pages/admin/AdminReferralRequests";
import AdminMiningMachines from "./pages/admin/AdminMiningMachines";
import AdminOtcOrders from "./pages/admin/AdminOtcOrders";
import AdminEarnings from "./pages/admin/AdminEarnings";
import AdminMachines from "./pages/admin/AdminMachines";
import UserDashboard from "./pages/UserDashboard";
import OrderHistory from "./pages/OrderHistory";
import SignalHistory from "./pages/SignalHistory";
import EarningsHistory from "./pages/EarningsHistory";
import RevenueAddress from "./pages/RevenueAddress";
import FAQ from "./pages/FAQ";
import Blog from "./pages/Blog";
import KycPage from "./pages/KycPage";
import SpinWheelPage from "./pages/SpinWheelPage";
import ReferralPage from "./pages/ReferralPage";
import AdminKycReview from "./pages/admin/AdminKycReview";

// Wrap each admin page with AdminLayout
function withAdminLayout(Component: React.ComponentType) {
  return function WrappedAdmin() {
    return (
      <AdminLayout>
        <Component />
      </AdminLayout>
    );
  };
}

const AdminDashboardPage = withAdminLayout(AdminDashboard);
const AdminUsersPage = withAdminLayout(AdminUsers);
const AdminUserTreePage = withAdminLayout(AdminUserTree);
const AdminExchangeOrdersPage = withAdminLayout(AdminExchangeOrders);
const AdminArbitrageOrdersPage = withAdminLayout(AdminArbitrageOrders);
const AdminBotProductsPage = withAdminLayout(AdminBotProducts);
const AdminRedemptionReviewPage = withAdminLayout(AdminRedemptionReview);
const AdminDailyReportsPage = withAdminLayout(AdminDailyReports);
const AdminContractAddressesPage = withAdminLayout(AdminContractAddresses);
const AdminArbitrageAddressesPage = withAdminLayout(AdminArbitrageAddresses);
const AdminAuditLogsPage = withAdminLayout(AdminAuditLogs);
const AdminExchangeConfigPage = withAdminLayout(AdminExchangeConfig);
const AdminSettingsPage = withAdminLayout(AdminSettings);
const AdminSecurityPage = withAdminLayout(AdminSecurity);
const AdminPaymentApprovalPage = withAdminLayout(AdminPaymentApproval);
const AdminRefundReviewPage = withAdminLayout(AdminRefundReview);
const AdminMiningMachinesPage = withAdminLayout(AdminMiningMachines);
const AdminOtcOrdersPage = withAdminLayout(AdminOtcOrders);
const AdminEarningsPage = withAdminLayout(AdminEarnings);
const AdminMachinesPage = withAdminLayout(AdminMachines);
const AdminReferralRequestsPage = withAdminLayout(AdminReferralRequests);
const AdminKycReviewPage = withAdminLayout(AdminKycReview);

function AppRoutes() {
  return (
    <Switch>
      {/* Public Site */}
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={UserDashboard} />
      <Route path="/demo" component={UserDashboard} />
      <Route path="/orders" component={OrderHistory} />
      <Route path="/earnings" component={EarningsHistory} />
      <Route path="/revenue-address" component={RevenueAddress} />
      <Route path="/faq" component={FAQ} />
      <Route path="/blog" component={Blog} />
      <Route path="/signals/history" component={SignalHistory} />
      <Route path="/kyc" component={KycPage} />
      <Route path="/spin" component={SpinWheelPage} />
      <Route path="/referral" component={ReferralPage} />

      {/* Admin Login - NO layout wrapper */}
      <Route path="/admin/login" component={AdminLogin} />

      {/* Admin Routes - each individually wrapped with AdminLayout */}
      <Route path="/admin" component={AdminDashboardPage} />
      <Route path="/admin/dashboard" component={AdminDashboardPage} />
      <Route path="/admin/users" component={AdminUsersPage} />
      <Route path="/admin/user-tree" component={AdminUserTreePage} />
      <Route path="/admin/exchange-orders" component={AdminExchangeOrdersPage} />
      <Route path="/admin/arbitrage-orders" component={AdminArbitrageOrdersPage} />
      <Route path="/admin/bot-products" component={AdminBotProductsPage} />
      <Route path="/admin/redemption-review" component={AdminRedemptionReviewPage} />
      <Route path="/admin/payment-approval" component={AdminPaymentApprovalPage} />
      <Route path="/admin/refund-review" component={AdminRefundReviewPage} />
      <Route path="/admin/daily-reports" component={AdminDailyReportsPage} />
      <Route path="/admin/contract-addresses" component={AdminContractAddressesPage} />
      <Route path="/admin/arbitrage-addresses" component={AdminArbitrageAddressesPage} />
      <Route path="/admin/audit-logs" component={AdminAuditLogsPage} />
      <Route path="/admin/exchange-config" component={AdminExchangeConfigPage} />
      <Route path="/admin/settings" component={AdminSettingsPage} />
      <Route path="/admin/security" component={AdminSecurityPage} />
      <Route path="/admin/mining-machines" component={AdminMiningMachinesPage} />
      <Route path="/admin/otc-orders" component={AdminOtcOrdersPage} />
      <Route path="/admin/earnings" component={AdminEarningsPage} />
      <Route path="/admin/mining-manage" component={AdminMachinesPage} />
      <Route path="/admin/referral-requests" component={AdminReferralRequestsPage} />
      <Route path="/admin/kyc-review" component={AdminKycReviewPage} />

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <I18nProvider>
          <TooltipProvider>
            <Toaster />
            {/* Use hash-based routing so /admin/* paths never hit the server */}
            <Router hook={useHashLocation}>
              <AppRoutes />
            </Router>
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
