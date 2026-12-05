import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { Layout } from './components/Layout';
import { Logo } from './components/Logo';
import { LogoAssemblyHero } from './components/LogoAssemblyHero';

// Public Pages
import { LandingPage } from './pages/public/LandingPage';
import { AboutPage } from './pages/public/AboutPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { SupportPage } from './pages/public/SupportPage';
import { PrivacyPolicy } from './pages/public/PrivacyPolicy';
import { TermsConditions } from './pages/public/TermsConditions';

// Auth Pages
import { Login } from './pages/auth/Login';
import { RegisterGateway } from './pages/auth/RegisterGateway';
import { RegisterCustomer } from './pages/auth/RegisterCustomer';
import { RegisterPharmacy } from './pages/auth/RegisterPharmacy';
import { PharmacyStatusCheck } from './pages/auth/PharmacyStatusCheck';
import { ForgotPassword } from './pages/auth/ForgotPassword';

// Customer Pages
import { CustomerDashboard } from './pages/customer/CustomerDashboard';
import { SearchMedicines } from './pages/customer/SearchMedicines';
import { NearbyPharmacies } from './pages/customer/NearbyPharmacies';
import { MyRequests } from './pages/customer/MyRequests';
import { RequestHistory } from './pages/customer/RequestHistory';
import { CustomerNotifications } from './pages/customer/CustomerNotifications';
import { UserProfile } from './pages/customer/UserProfile';
import { SettingsPage } from './pages/customer/SettingsPage';
import { CustomerSupport } from './pages/customer/CustomerSupport';
import { PrescriptionAnalyzer } from './pages/customer/PrescriptionAnalyzer';
import { MedicineDetails } from './pages/customer/MedicineDetails';
import { PriceComparison } from './pages/customer/PriceComparison';

// Pharmacy Pages
import { PharmacyDashboard } from './pages/pharmacy/Dashboard';
import { PharmacyInventory } from './pages/pharmacy/Inventory';
import { AddMedicineBatch } from './pages/pharmacy/AddMedicineBatch';
import { BatchManagement } from './pages/pharmacy/BatchManagement';
import { SalesManagement } from './pages/pharmacy/SalesManagement';
import { LowStockAlerts } from './pages/pharmacy/LowStockAlerts';
import { DemandForecast } from './pages/pharmacy/DemandForecast';
import { ShortagePredictor } from './pages/pharmacy/ShortagePredictor';
import { AIDemandAndShortagePredictions } from './pages/pharmacy/AIDemandAndShortagePredictions';
import { ExpiryReduction } from './pages/pharmacy/ExpiryReduction';
import { StockCoordination } from './pages/pharmacy/StockCoordination';
import { InvoiceOCR } from './pages/pharmacy/InvoiceOCR';
import { PharmacyCustomerRequests } from './pages/pharmacy/CustomerRequests';
import { PharmacyExpiryReport } from './pages/pharmacy/ExpiryReport';
import { PharmacyProfile } from './pages/pharmacy/PharmacyProfile';
import { PharmacySettings } from './pages/pharmacy/PharmacySettings';
import { PharmacySupport } from './pages/pharmacy/PharmacySupport';
import { DeadStockDetection } from './pages/pharmacy/DeadStockDetection';
import { PurchaseOrders } from './pages/pharmacy/PurchaseOrders';
import { StockReconciliation } from './pages/pharmacy/StockReconciliation';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { CustomerManagement } from './pages/admin/CustomerManagement';
import { PharmacyVerification } from './pages/admin/PharmacyVerification';
import { PharmacyManagement } from './pages/admin/PharmacyManagement';
import { MedicineCatalog } from './pages/admin/MedicineCatalog';
import { ShortageReports } from './pages/admin/ShortageReports';
import { AdminExpiryReports } from './pages/admin/AdminExpiryReports';
import { NetworkCoordination } from './pages/admin/NetworkCoordination';
import { UserManagement } from './pages/admin/UserManagement';
import { AuditLogs } from './pages/admin/AuditLogs';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminSupportManagement } from './pages/admin/AdminSupportManagement';
import { ShortageHeatmap } from './pages/admin/ShortageHeatmap';
import { MedicineRecallMonitoring } from './pages/admin/MedicineRecallMonitoring';
import { RegionalSupplyAnalysis } from './pages/admin/RegionalSupplyAnalysis';

// Role Guard Component
const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50">
        <Logo size="lg" variant="loading" showText={true} />
        <span className="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Strict verification check for pharmacy owners:
  if (role === 'pharmacy_owner' && user?.pharmacy) {
    const isApproved = ['approved', 'verified'].includes(user.pharmacy.status);
    if (!isApproved) {
      return (
        <Navigate
          to={`/pharmacy/application-status?email=${encodeURIComponent(user.email)}`}
          replace
        />
      );
    }
  }

  const isAdmin = ['admin', 'state_admin', 'STATE_ADMIN'].includes(role);
  const normalizedAllowed = allowedRoles?.flatMap(r => (r === 'admin' ? ['admin', 'state_admin', 'STATE_ADMIN'] : [r]));

  if (normalizedAllowed && !normalizedAllowed.includes(role)) {
    const deniedState = { accessDeniedMessage: 'You do not have permission to access this panel.' };
    if (role === 'customer') return <Navigate to="/customer/dashboard" replace state={deniedState} />;
    if (role === 'pharmacy_owner') return <Navigate to="/pharmacy/dashboard" replace state={deniedState} />;
    if (isAdmin) return <Navigate to="/admin/dashboard" replace state={deniedState} />;
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Root Redirector based on user role
const RootRedirect = () => {
  const { user, isAuthenticated, role, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50">
        <Logo size="lg" variant="loading" showText={true} />
        <span className="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></span>
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const isAdmin = ['admin', 'state_admin', 'STATE_ADMIN'].includes(role);
  if (role === 'customer') return <Navigate to="/customer/dashboard" replace />;
  if (role === 'pharmacy_owner') {
    if (user?.pharmacy && !['approved', 'verified'].includes(user.pharmacy.status)) {
      return <Navigate to={`/pharmacy/application-status?email=${encodeURIComponent(user.email)}`} replace />;
    }
    return <Navigate to="/pharmacy/dashboard" replace />;
  }
  if (isAdmin) return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/login" replace />;
};

export const App = () => {
  const [showAssembly, setShowAssembly] = useState(() => {
    try {
      return !sessionStorage.getItem('pharmapulse_brand_animated');
    } catch {
      return true;
    }
  });

  return (
    <>
      <BrowserRouter>
        {showAssembly && <LogoAssemblyHero onComplete={() => setShowAssembly(false)} />}
        <AuthProvider>
        <NotificationProvider>
          <Routes>
            {/* Public Landing & Informational Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/help" element={<Navigate to="/support" replace />} />
            <Route path="/contact" element={<Navigate to="/support" replace />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsConditions />} />

            {/* Authentication Pages */}
            <Route path="/login" element={<Login />} />
            <Route path="/panels" element={<Navigate to="/login" replace />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/register" element={<RegisterGateway />} />
            <Route path="/register/customer" element={<RegisterCustomer />} />
            <Route path="/register/pharmacy" element={<RegisterPharmacy />} />
            <Route path="/pharmacy/application-status" element={<PharmacyStatusCheck />} />

            {/* Authenticated Layout with Responsive Navigation Drawer */}
            <Route element={<Layout />}>
              {/* ================= Customer Routes ================= */}
              <Route
                path="/customer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/search"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <SearchMedicines />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/prescription-analyzer"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <PrescriptionAnalyzer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/search"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <SearchMedicines />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/nearby"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <NearbyPharmacies />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/medicine-details"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <MedicineDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/price-comparison"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <PriceComparison />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-requests"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <MyRequests />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/requests"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <MyRequests />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/history"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <RequestHistory />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/notifications"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerNotifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/profile"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <UserProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/settings"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/support"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerSupport />
                  </ProtectedRoute>
                }
              />

              {/* ================= Pharmacy Owner Routes ================= */}
              <Route
                path="/pharmacy/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PharmacyDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/inventory"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PharmacyInventory />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/add-medicine"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <AddMedicineBatch />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/add-batch"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <AddMedicineBatch />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/batches"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <BatchManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/sales"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <SalesManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/low-stock"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <LowStockAlerts />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/expiry-risk"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <ExpiryReduction />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/expiry-reduction"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <ExpiryReduction />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/predictions"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <AIDemandAndShortagePredictions />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/shortages"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <AIDemandAndShortagePredictions />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/coordination"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <StockCoordination />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/forecast"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <AIDemandAndShortagePredictions />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/ocr"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <InvoiceOCR />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/requests"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PharmacyCustomerRequests />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/expiry-report"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PharmacyExpiryReport />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/profile"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PharmacyProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/settings"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PharmacySettings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/support"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PharmacySupport />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/dead-stock"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <DeadStockDetection />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/purchase-orders"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PurchaseOrders />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pharmacy/stock-reconciliation"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <StockReconciliation />
                  </ProtectedRoute>
                }
              />

              {/* ================= AI Prediction Panel Legacy Redirects ================= */}
              <Route
                path="/prediction"
                element={<Navigate to="/pharmacy/predictions" replace />}
              />
              <Route
                path="/prediction/forecast"
                element={<Navigate to="/pharmacy/predictions" replace />}
              />
              <Route
                path="/prediction/shortages"
                element={<Navigate to="/pharmacy/predictions" replace />}
              />
              <Route
                path="/prediction/expiry-risk"
                element={<Navigate to="/pharmacy/predictions" replace />}
              />

              {/* ================= Admin Routes ================= */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <CustomerManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/verification"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <PharmacyVerification />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/licence-verification"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <PharmacyVerification />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/pharmacies"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <PharmacyManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/performance"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <PharmacyManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/medicines"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <MedicineCatalog />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/shortage-reports"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ShortageReports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ShortageReports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/expiry-reports"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminExpiryReports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/transfers"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <NetworkCoordination />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <UserManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/audit-logs"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AuditLogs />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminSettings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/support"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminSupportManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/heatmap"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ShortageHeatmap />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/recalls"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <MedicineRecallMonitoring />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/regional-supply"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <RegionalSupplyAnalysis />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* 404 Catch All */}
            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
    </>
  );
};

export default App;