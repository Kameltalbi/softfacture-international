
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider } from "@/hooks/useAuth";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { PrivateRouteSuperadmin } from "@/components/auth/PrivateRouteSuperadmin";
import { YearChangeDetection } from "@/components/YearChangeDetection";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { usePageTracking } from "@/hooks/useAnalytics";
import { initAnalytics } from "@/utils/analytics";
import Index from "./pages/Index";
import HomePage from "./pages/HomePage";
import FeaturesPage from "./pages/FeaturesPage";
import AboutPage from "./pages/AboutPage";
import PricingPage from "./pages/PricingPage";
import DemoPage from "./pages/DemoPage";
import AuthPage from "./pages/AuthPage";
import TrialSignupPage from "./pages/TrialSignupPage";
import CheckoutPage from "./pages/CheckoutPage";
import PaymentSuccessPage from "./pages/PaymentSuccessPage";
import PaymentFailedPage from "./pages/PaymentFailedPage";
import ContactPage from "./pages/ContactPage";
import MentionsLegalesPage from "./pages/MentionsLegalesPage";
import CGUPage from "./pages/CGUPage";
import DocumentationPage from "./pages/DocumentationPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import NotFound from "./pages/NotFound";
import Reports from "./pages/Reports";
import InvoiceReportPage from "./pages/reports/InvoiceReportPage";
import ProductRevenueReportPage from "./pages/reports/ProductRevenueReportPage";
import MonthlyRevenueReportPage from "./pages/reports/MonthlyRevenueReportPage";
import YearComparisonReportPage from "./pages/reports/YearComparisonReportPage";
import ProductRankingReportPage from "./pages/reports/ProductRankingReportPage";
import ClientRevenueReportPage from "./pages/reports/ClientRevenueReportPage";
import VatReportPage from "./pages/reports/VatReportPage";
import RevenueForecastReportPage from "./pages/reports/RevenueForecastReportPage"; 
import OrganisationsAdminPage from "./pages/OrganisationsAdminPage";

const queryClient = new QueryClient();

const App = () => {
  // Initialize analytics on app load
  useEffect(() => {
    initAnalytics();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <AuthProvider>
          <CurrencyProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <YearChangeDetection />
              <BrowserRouter>
                <AuthGuard>
                  <AppContent />
                </AuthGuard>
              </BrowserRouter>
            </TooltipProvider>
          </CurrencyProvider>
        </AuthProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  );
};

const AppContent = () => {
  // Track page views automatically
  usePageTracking();

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/demo" element={<DemoPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
      <Route path="/cgu" element={<CGUPage />} />
      <Route path="/documentation" element={<DocumentationPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/trial-signup" element={<TrialSignupPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/payment-success" element={<PaymentSuccessPage />} />
      <Route path="/payment-failed" element={<PaymentFailedPage />} />
      
      {/* Routes protégées - nécessitent une authentification */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Index />
        </ProtectedRoute>
      } />
      <Route path="/app" element={
        <ProtectedRoute>
          <Index />
        </ProtectedRoute>
      } />
      <Route path="/reports" element={
        <ProtectedRoute>
          <Reports />
        </ProtectedRoute>
      } />
      <Route path="/reports/invoices" element={
        <ProtectedRoute>
          <InvoiceReportPage />
        </ProtectedRoute>
      } />
      <Route path="/reports/product-revenue" element={
        <ProtectedRoute>
          <ProductRevenueReportPage />
        </ProtectedRoute>
      } />
      <Route path="/reports/monthly-revenue" element={
        <ProtectedRoute>
          <MonthlyRevenueReportPage />
        </ProtectedRoute>
      } />
      <Route path="/reports/year-comparison" element={
        <ProtectedRoute>
          <YearComparisonReportPage />
        </ProtectedRoute>
      } />
      <Route path="/reports/product-ranking" element={
        <ProtectedRoute>
          <ProductRankingReportPage />
        </ProtectedRoute>
      } />
      <Route path="/reports/client-revenue" element={
        <ProtectedRoute>
          <ClientRevenueReportPage />
        </ProtectedRoute>
      } />
      <Route path="/reports/vat-collected" element={
        <ProtectedRoute>
          <VatReportPage />
        </ProtectedRoute>
      } />
      <Route path="/reports/revenue-forecast" element={
        <ProtectedRoute>
          <RevenueForecastReportPage />
        </ProtectedRoute>
      } />
      
      {/* Routes administrateur - nécessitent un rôle superadmin */}
      <Route path="/admin" element={
        <PrivateRouteSuperadmin>
          <OrganisationsAdminPage />
        </PrivateRouteSuperadmin>
      } />
      <Route path="/admin/organizations" element={
        <PrivateRouteSuperadmin>
          <OrganisationsAdminPage />
        </PrivateRouteSuperadmin>
      } />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default App;
