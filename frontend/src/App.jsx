import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import { Layout } from './components/Layout';
import { Logo } from './components/Logo';
import { LogoAssemblyHero } from './components/LogoAssemblyHero';

const lazyNamed = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));

// Public Pages (LandingPage eager for instant FCP; secondary pages lazy)
import { LandingPage } from './pages/public/LandingPage';
const AboutPage = lazyNamed(() => import('./pages/public/AboutPage'), 'AboutPage');
const HowItWorksPage = lazyNamed(() => import('./pages/public/HowItWorksPage'), 'HowItWorksPage');
const SupportPage = lazyNamed(() => import('./pages/public/SupportPage'), 'SupportPage');
const PrivacyPolicy = lazyNamed(() => import('./pages/public/PrivacyPolicy'), 'PrivacyPolicy');
const TermsConditions = lazyNamed(() => import('./pages/public/TermsConditions'), 'TermsConditions');

// Auth Pages
import { Login } from './pages/auth/Login';
const PanelGuide = lazyNamed(() => import('./pages/shared/PanelGuide'), 'PanelGuide');
const RegisterGateway = lazyNamed(() => import('./pages/auth/RegisterGateway'), 'RegisterGateway');
const RegisterCustomer = lazyNamed(() => import('./pages/auth/RegisterCustomer'), 'RegisterCustomer');
const RegisterPharmacy = lazyNamed(() => import('./pages/auth/RegisterPharmacy'), 'RegisterPharmacy');
const PharmacyStatusCheck = lazyNamed(() => import('./pages/auth/PharmacyStatusCheck'), 'PharmacyStatusCheck');
const ForgotPassword = lazyNamed(() => import('./pages/auth/ForgotPassword'), 'ForgotPassword');

// Customer Pages (Lazy Loaded)
const CustomerDashboard = lazyNamed(() => import('./pages/customer/CustomerDashboard'), 'CustomerDashboard');
const SearchMedicines = lazyNamed(() => import('./pages/customer/SearchMedicines'), 'SearchMedicines');
const NearbyPharmacies = lazyNamed(() => import('./pages/customer/NearbyPharmacies'), 'NearbyPharmacies');
const MyRequests = lazyNamed(() => import('./pages/customer/MyRequests'), 'MyRequests');
const RequestHistory = lazyNamed(() => import('./pages/customer/RequestHistory'), 'RequestHistory');
const CustomerNotifications = lazyNamed(() => import('./pages/customer/CustomerNotifications'), 'CustomerNotifications');
const UserProfile = lazyNamed(() => import('./pages/customer/UserProfile'), 'UserProfile');
const SettingsPage = lazyNamed(() => import('./pages/customer/SettingsPage'), 'SettingsPage');
const CustomerSupport = lazyNamed(() => import('./pages/customer/CustomerSupport'), 'CustomerSupport');
const PrescriptionAnalyzer = lazyNamed(() => import('./pages/customer/PrescriptionAnalyzer'), 'PrescriptionAnalyzer');
const MedicineDetails = lazyNamed(() => import('./pages/customer/MedicineDetails'), 'MedicineDetails');
const PriceComparison = lazyNamed(() => import('./pages/customer/PriceComparison'), 'PriceComparison');

// Pharmacy Pages (Lazy Loaded)
const PharmacyDashboard = lazyNamed(() => import('./pages/pharmacy/Dashboard'), 'PharmacyDashboard');
const PharmacyInventory = lazyNamed(() => import('./pages/pharmacy/Inventory'), 'PharmacyInventory');
const AddMedicineBatch = lazyNamed(() => import('./pages/pharmacy/AddMedicineBatch'), 'AddMedicineBatch');
const BatchManagement = lazyNamed(() => import('./pages/pharmacy/BatchManagement'), 'BatchManagement');
const SalesManagement = lazyNamed(() => import('./pages/pharmacy/SalesManagement'), 'SalesManagement');
const LowStockAlerts = lazyNamed(() => import('./pages/pharmacy/LowStockAlerts'), 'LowStockAlerts');
const DemandForecast = lazyNamed(() => import('./pages/pharmacy/DemandForecast'), 'DemandForecast');
const ShortagePredictor = lazyNamed(() => import('./pages/pharmacy/ShortagePredictor'), 'ShortagePredictor');
const AIDemandAndShortagePredictions = lazyNamed(() => import('./pages/pharmacy/AIDemandAndShortagePredictions'), 'AIDemandAndShortagePredictions');
const ExpiryReduction = lazyNamed(() => import('./pages/pharmacy/ExpiryReduction'), 'ExpiryReduction');
const StockCoordination = lazyNamed(() => import('./pages/pharmacy/StockCoordination'), 'StockCoordination');
const InvoiceOCR = lazyNamed(() => import('./pages/pharmacy/InvoiceOCR'), 'InvoiceOCR');
const PharmacyCustomerRequests = lazyNamed(() => import('./pages/pharmacy/CustomerRequests'), 'PharmacyCustomerRequests');
const PharmacyExpiryReport = lazyNamed(() => import('./pages/pharmacy/ExpiryReport'), 'PharmacyExpiryReport');
const PharmacyProfile = lazyNamed(() => import('./pages/pharmacy/PharmacyProfile'), 'PharmacyProfile');
const PharmacySettings = lazyNamed(() => import('./pages/pharmacy/PharmacySettings'), 'PharmacySettings');
const PharmacySupport = lazyNamed(() => import('./pages/pharmacy/PharmacySupport'), 'PharmacySupport');
const DeadStockDetection = lazyNamed(() => import('./pages/pharmacy/DeadStockDetection'), 'DeadStockDetection');
const PurchaseOrders = lazyNamed(() => import('./pages/pharmacy/PurchaseOrders'), 'PurchaseOrders');
const StockReconciliation = lazyNamed(() => import('./pages/pharmacy/StockReconciliation'), 'StockReconciliation');

// Admin Pages (Lazy Loaded)
const AdminDashboard = lazyNamed(() => import('./pages/admin/AdminDashboard'), 'AdminDashboard');
const CustomerManagement = lazyNamed(() => import('./pages/admin/CustomerManagement'), 'CustomerManagement');
const PharmacyVerification = lazyNamed(() => import('./pages/admin/PharmacyVerification'), 'PharmacyVerification');
const PharmacyManagement = lazyNamed(() => import('./pages/admin/PharmacyManagement'), 'PharmacyManagement');
const MedicineCatalog = lazyNamed(() => import('./pages/admin/MedicineCatalog'), 'MedicineCatalog');
const ShortageReports = lazyNamed(() => import('./pages/admin/ShortageReports'), 'ShortageReports');
const AdminExpiryReports = lazyNamed(() => import('./pages/admin/AdminExpiryReports'), 'AdminExpiryReports');
const NetworkCoordination = lazyNamed(() => import('./pages/admin/NetworkCoordination'), 'NetworkCoordination');
const UserManagement = lazyNamed(() => import('./pages/admin/UserManagement'), 'UserManagement');
const AuditLogs = lazyNamed(() => import('./pages/admin/AuditLogs'), 'AuditLogs');
const AdminSettings = lazyNamed(() => import('./pages/admin/AdminSettings'), 'AdminSettings');
const AdminSupportManagement = lazyNamed(() => import('./pages/admin/AdminSupportManagement'), 'AdminSupportManagement');
const ShortageHeatmap = lazyNamed(() => import('./pages/admin/ShortageHeatmap'), 'ShortageHeatmap');
const MedicineRecallMonitoring = lazyNamed(() => import('./pages/admin/MedicineRecallMonitoring'), 'MedicineRecallMonitoring');
const RegionalSupplyAnalysis = lazyNamed(() => import('./pages/admin/RegionalSupplyAnalysis'), 'RegionalSupplyAnalysis');

const PageLoader = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
    <Logo size="md" variant="loading" showText={false} />
    <span className="w-5 h-5 border-2 border-[#087F8C] border-t-transparent rounded-full animate-spin" />
  </div>
);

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
        <ThemeProvider>
        <AuthProvider>
        <NotificationProvider>
          <Suspense fallback={<PageLoader />}>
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
              <Route
                path="/customer/panel-guide"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <PanelGuide />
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
                path="/pharmacy/panel-guide"
                element={
                  <ProtectedRoute allowedRoles={['pharmacy_owner']}>
                    <PanelGuide />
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
              <Route
                path="/admin/panel-guide"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <PanelGuide />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* 404 Catch All */}
            <Route path="*" element={<RootRedirect />} />
          </Routes>
          </Suspense>
        </NotificationProvider>
      </AuthProvider>
        </ThemeProvider>
    </BrowserRouter>
    </>
  );
};

export default App;