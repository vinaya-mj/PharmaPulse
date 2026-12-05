import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enLocale from './locales/en.js';
import hiLocale from './locales/hi.js';
import knLocale from './locales/kn.js';
import teLocale from './locales/te.js';
import taLocale from './locales/ta.js';
import mlLocale from './locales/ml.js';

export const supportedLanguages = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം' },
];

// Helper to inject navigation menu compatibility
const enrichTranslations = (base, menuLabels, rolesLabels) => {
  return {
    ...base,
    menu: {
      dashboard: base.dashboard || 'Dashboard',
      prescriptionAnalyzer: 'Prescription Analyzer',
      searchMedicines: 'Search Medicines',
      nearbyPharmacies: 'Nearby Pharmacies',
      medicineDetails: 'Medicine Details',
      priceComparison: 'Price Comparison',
      pickupHolds: 'Pickup Holds & QR Codes',
      medicineRequests: 'Pickup Holds & QR Codes',
      requestHistory: 'Medicine Request History',
      notifications: base.notifications || 'Notifications',
      profile: 'Profile',
      settings: base.settings || 'Settings',
      platformTutorials: 'Platform Video Tutorials',
      logout: base.signOut || 'Logout',
      medicineInventory: base.inventory || 'Medicine Inventory',
      addNewMedicine: 'Add New Medicine & Batch',
      addMedicine: 'Add New Medicine & Batch',
      batchManagement: 'Batch Management',
      salesManagement: 'Sales Management',
      patientRequests: 'Patient Requests & QR Pickup',
      smartPurchaseOrders: 'Smart Purchase Orders',
      stockReconciliation: 'Stock Reconciliation',
      deadStockDetection: 'Dead Stock Detection',
      aiDemandAndShortages: 'AI Demand & Shortage Predictions',
      expiryWasteReduction: 'Expiry Waste Reduction',
      stockCoordination: 'Stock Coordination',
      expiryAndLossReports: 'Expiry & Loss Reports',
      lowStockAlerts: base.shortageAlerts || 'Low Stock Alerts',
      expiryAlerts: 'Expiry Waste Reduction',
      aiShortagePrediction: 'AI Demand & Shortage Predictions',
      expiryWastePrediction: 'Expiry Waste Reduction',
      stockTransferRequests: 'Stock Coordination',
      reports: 'Expiry & Loss Reports',
      pharmacyProfile: 'Pharmacy Profile',
      customerManagement: 'Customer Management',
      pharmacyVerification: base.admin?.verificationTitle || 'Pharmacy Verification',
      pharmacyManagement: 'Pharmacy Management',
      medicineMonitoring: base.medicineCatalog || 'Medicine Monitoring',
      shortageReports: base.shortageAlerts || 'Shortage Reports',
      expiryReports: base.expiryReports || 'Expiry Reports',
      stockTransferMonitoring: base.stockCoordination || 'Transfer Monitoring',
      userManagement: base.userDirectory || 'User Directory',
      auditLogs: base.auditLogs || 'Audit Logs',
      customerAiAssistant: 'Customer AI Assistant',
      pharmacyAiAssistant: 'Pharmacy AI Assistant',
      adminAiAssistant: 'Admin AI Assistant',
      licenceVerification: 'Licence Verification',
      pharmacyPerformance: 'Pharmacy Performance',
      reportsAndAnalytics: 'Reports & Analytics',
      ...menuLabels,
    },
    roles: {
      customer: base.auth?.roleCustomer || 'Customer',
      pharmacy_owner: base.auth?.rolePharmacy || 'Pharmacy Owner',
      admin: base.auth?.roleAdmin || 'System Admin',
      guest: 'Guest Explorer',
      ...rolesLabels,
    }
  };
};

// Language-specific menu enrichments
const MENU_ENRICHMENTS = {
  en: {
    patientRequests: 'Patient Requests & QR Pickup',
    deadStock: 'Dead Stock Detection',
    stockReconciliation: 'Stock Reconciliation',
    purchaseOrders: 'Smart Purchase Orders',
    shortageHeatmap: 'Shortage Risk Heatmap',
    regionalSupply: 'Regional Supply Analysis',
    medicineRecalls: 'Medicine Recalls'
  },
  kn: {
    patientRequests: 'ಗ್ರಾಹಕರ ವಿನಂತಿಗಳು ಮತ್ತು ಕ್ಯೂಆರ್ ಪಿಕಪ್',
    deadStock: 'ಮಾರಾಟವಾಗದ ಸ್ಟಾಕ್ ಪತ್ತೆಹಚ್ಚುವಿಕೆ',
    stockReconciliation: 'ದಾಸ್ತಾನು ಸಮನ್ವಯ',
    purchaseOrders: 'ಸ್ಮಾರ್ಟ್ ಖರೀದಿ ಆರ್ಡರ್‌ಗಳು',
    shortageHeatmap: 'ಕೊರತೆ ಅಪಾಯದ ಹೀಟ್‌ಮ್ಯಾಪ್',
    regionalSupply: 'ಪ್ರಾದೇಶಿಕ ಪೂರೈಕೆ ವಿಶ್ಲೇಷಣೆ',
    medicineRecalls: 'ಔಷಧಿ ಹಿಂಪಡೆಯುವಿಕೆ (Recalls)'
  },
  hi: {
    patientRequests: 'मरीज अनुरोध एवं क्यूआर पिकअप',
    deadStock: 'डेड स्टॉक पहचान',
    stockReconciliation: 'स्टॉक समाधान (Reconciliation)',
    purchaseOrders: 'स्मार्ट खरीद आदेश',
    shortageHeatmap: 'कमी जोखिम हीटमैप',
    regionalSupply: 'क्षेत्रीय आपूर्ति विश्लेषण',
    medicineRecalls: 'दवा वापसी (Medicine Recalls)'
  },
  te: {
    patientRequests: 'రోగుల అభ్యర్థనలు & QR పికప్',
    deadStock: 'డెడ్ స్టాక్ గుర్తింపు',
    stockReconciliation: 'స్టాక్ పునరుద్ధరణ',
    purchaseOrders: 'స్మార్ట్ కొనుగోలు ఆర్డర్లు',
    shortageHeatmap: 'కొరత ప్రమాద హీట్‌మ్యాప్',
    regionalSupply: 'ప్రాంతీయ సరఫరా విశ్లేషణ',
    medicineRecalls: 'మందుల రీకాల్స్ (Recalls)'
  },
  ta: {
    patientRequests: 'நோயாளி கோரிக்கைகள் & QR பிக்கப்',
    deadStock: 'விற்பனையாகாத இருப்பு கண்டறிதல்',
    stockReconciliation: 'இருப்பு சரிபார்ப்பு',
    purchaseOrders: 'ஸ்மார்ட் கொள்முதல் ஆணைகள்',
    shortageHeatmap: 'பற்றாக்குறை ஆபத்து வரைபடம்',
    regionalSupply: 'பிராந்திய விநியோக பகுப்பாய்வு',
    medicineRecalls: 'மருந்து திரும்பப் பெறுதல் (Recalls)'
  },
  ml: {
    patientRequests: 'രോഗികളുടെ അഭ്യർത്ഥനകളും QR പിക്കപ്പും',
    deadStock: 'വിൽക്കാത്ത സ്റ്റോക്ക് കണ്ടെത്തൽ',
    stockReconciliation: 'സ്റ്റോക്ക് ഒത്തുനോക്കൽ',
    purchaseOrders: 'സ്മാർട്ട് പർച്ചേസ് ഓർഡറുകൾ',
    shortageHeatmap: 'ക്ഷാമ സാധ്യത ഹീറ്റ്മാപ്പ്',
    regionalSupply: 'മേഖലാ വിതരണ വിശകലനം',
    medicineRecalls: 'മരുന്ന് തിരിച്ചുവിളിക്കൽ (Recalls)'
  }
};

const resources = {
  en: { translation: enrichTranslations(enLocale, MENU_ENRICHMENTS.en) },
  hi: { translation: enrichTranslations(hiLocale, MENU_ENRICHMENTS.hi) },
  kn: { translation: enrichTranslations(knLocale, MENU_ENRICHMENTS.kn) },
  te: { translation: enrichTranslations(teLocale, MENU_ENRICHMENTS.te) },
  ta: { translation: enrichTranslations(taLocale, MENU_ENRICHMENTS.ta) },
  ml: { translation: enrichTranslations(mlLocale, MENU_ENRICHMENTS.ml) },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'hi', 'kn', 'te', 'ta', 'ml'],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'pharmapulse_lang',
    },
  });

export default i18n;
