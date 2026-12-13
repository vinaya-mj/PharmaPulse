import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enLocale from './locales/en.js';
import hiLocale from './locales/hi.js';
import knLocale from './locales/kn.js';
import teLocale from './locales/te.js';
import taLocale from './locales/ta.js';
import mlLocale from './locales/ml.js';
import mrLocale from './locales/mr.js';
import bnLocale from './locales/bn.js';
import guLocale from './locales/gu.js';
import paLocale from './locales/pa.js';
import urLocale from './locales/ur.js';

export const supportedLanguages = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'mr', name: 'Marathi', native: 'मराठी' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { code: 'ur', name: 'Urdu', native: 'اردو', rtl: true },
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
      panelGuide: 'Panel Guide & Features',
      helpAndSupport: 'Help & Support',
      enquiryManagement: 'Enquiry & Support Management',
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
    searchMedicines: 'ಔಷಧಿಗಳನ್ನು ಹುಡುಕಿ',
    nearbyPharmacies: 'ಹತ್ತಿರದ ಫಾರ್ಮಸಿಗಳು',
    medicineDetails: 'ಔಷಧಿ ವಿವರಗಳು',
    priceComparison: 'ಬೆಲೆ ಹೋಲಿಕೆ',
    pickupHolds: 'ಪಿಕಪ್ ಹೋಲ್ಡ್‌ಗಳು ಮತ್ತು QR ಕೋಡ್',
    requestHistory: 'ವಿನಂತಿಗಳ ಇತಿಹಾಸ',
    prescriptionAnalyzer: 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ವಿಶ್ಲೇಷಕ',
    profile: 'ಪ್ರೊಫೈಲ್',
    platformTutorials: 'ವೀಡಿಯೊ ಟ್ಯುಟೋರಿಯಲ್‌ಗಳು',
    addNewMedicine: 'ಹೊಸ ಔಷಧಿ ಮತ್ತು ಬ್ಯಾಚ್ ಸೇರಿಸಿ',
    batchManagement: 'ಬ್ಯಾಚ್ ನಿರ್ವಹಣೆ',
    salesManagement: 'ಮಾರಾಟ ನಿರ್ವಹಣೆ',
    patientRequests: 'ಗ್ರಾಹಕರ ವಿನಂತಿಗಳು ಮತ್ತು ಕ್ಯೂಆರ್ ಪಿಕಪ್',
    deadStock: 'ಮಾರಾಟವಾಗದ ಸ್ಟಾಕ್ ಪತ್ತೆಹಚ್ಚುವಿಕೆ',
    stockReconciliation: 'ದಾಸ್ತಾನು ಸಮನ್ವಯ',
    purchaseOrders: 'ಸ್ಮಾರ್ಟ್ ಖರೀದಿ ಆರ್ಡರ್‌ಗಳು',
    shortageHeatmap: 'ಕೊರತೆ ಅಪಾಯದ ಹೀಟ್‌ಮ್ಯಾಪ್',
    regionalSupply: 'ಪ್ರಾದೇಶಿಕ ಪೂರೈಕೆ ವಿಶ್ಲೇಷಣೆ',
    medicineRecalls: 'ಔಷಧಿ ಹಿಂಪಡೆಯುವಿಕೆ (Recalls)',
    panelGuide: 'ಪ್ಯಾನೆಲ್ ಮಾರ್ಗದರ್ಶಿ ಮತ್ತು ವೈಶಿಷ್ಟ್ಯಗಳು',
    helpAndSupport: 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ',
    enquiryManagement: 'ವಿಚಾರಣೆ ಮತ್ತು ಬೆಂಬಲ ನಿರ್ವಹಣೆ',
    customerManagement: 'ಗ್ರಾಹಕರ ನಿರ್ವಹಣೆ',
    pharmacyManagement: 'ಫಾರ್ಮಸಿ ನಿರ್ವಹಣೆ',
    licenceVerification: 'ಪರವಾನಗಿ ಪರಿಶೀಲನೆ',
    reportsAndAnalytics: 'ವರದಿಗಳು ಮತ್ತು ವಿಶ್ಲೇಷಣೆ'
  },
  hi: {
    searchMedicines: 'दवाएं खोजें',
    nearbyPharmacies: 'निकटतम फार्मेसियां',
    medicineDetails: 'दवा विवरण',
    priceComparison: 'मूल्य तुलना',
    pickupHolds: 'पिकअप होल्ड एवं क्यूआर कोड',
    requestHistory: 'अनुरोध इतिहास',
    prescriptionAnalyzer: 'प्रिस्क्रिप्शन विश्लेषक',
    profile: 'प्रोफ़ाइल',
    platformTutorials: 'वीडियो ट्यूटोरियल',
    addNewMedicine: 'नई दवा एवं बैच जोड़ें',
    batchManagement: 'बैच प्रबंधन',
    salesManagement: 'बिक्री प्रबंधन',
    patientRequests: 'मरीज अनुरोध एवं क्यूआर पिकअप',
    deadStock: 'डेड स्टॉक पहचान',
    stockReconciliation: 'स्टॉक समाधान',
    purchaseOrders: 'स्मार्ट खरीद आदेश',
    shortageHeatmap: 'कमी जोखिम हीटमैप',
    regionalSupply: 'क्षेत्रीय आपूर्ति विश्लेषण',
    medicineRecalls: 'दवा वापसी (Recalls)',
    panelGuide: 'पैनल गाइड एवं विशेषताएं',
    helpAndSupport: 'सहायता एवं समर्थन',
    enquiryManagement: 'पूछताछ एवं सहायता प्रबंधन',
    customerManagement: 'ग्राहक प्रबंधन',
    pharmacyManagement: 'फार्मेसी प्रबंधन',
    licenceVerification: 'लाइसेंस सत्यापन',
    reportsAndAnalytics: 'रिपोर्ट एवं विश्लेषण'
  },
  te: {
    searchMedicines: 'మందులను శోధించండి',
    nearbyPharmacies: 'సమీప ఫార్మసీలు',
    medicineDetails: 'మందుల వివరాలు',
    priceComparison: 'ధర పోలిక',
    pickupHolds: 'పికప్ హోల్డ్స్ & QR కోడ్‌లు',
    requestHistory: 'అభ్యర్థన చరిత్ర',
    prescriptionAnalyzer: 'ప్రిస్క్రిప్షన్ విశ్లేషకుడు',
    profile: 'ప్రొఫైల్',
    platformTutorials: 'వీడియో ట్యుటోరియల్స్',
    patientRequests: 'రోగుల అభ్యర్థనలు & QR పికప్',
    deadStock: 'డెడ్ స్టాక్ గుర్తింపు',
    stockReconciliation: 'స్టాక్ పునరుద్ధరణ',
    purchaseOrders: 'స్మార్ట్ కొనుగోలు ఆర్డర్లు',
    shortageHeatmap: 'కొరత ప్రమాద హీట్‌మ్యాప్',
    regionalSupply: 'ప్రాంతీయ సరఫరా విశ్లేషణ',
    medicineRecalls: 'మందుల రీకాల్స్',
    panelGuide: 'ప్యానెల్ గైడ్ & ఫీచర్లు',
    helpAndSupport: 'సహాయం & మద్దతు',
    enquiryManagement: 'విచారణ & మద్దతు నిర్వహణ'
  },
  ta: {
    searchMedicines: 'மருந்துகளைத் தேடுங்கள்',
    nearbyPharmacies: 'அருகிலுள்ள மருந்தகங்கள்',
    medicineDetails: 'மருந்து விவரங்கள்',
    priceComparison: 'விலை ஒப்பீடு',
    pickupHolds: 'பிக்கப் ஹோல்ட்ஸ் & QR குறியீடுகள்',
    requestHistory: 'கோரிக்கை வரலாறு',
    prescriptionAnalyzer: 'மருந்துச்சீட்டு பகுப்பாய்வி',
    profile: 'சுயவிவரம்',
    platformTutorials: 'வீடியோ பயிற்சிகள்',
    patientRequests: 'நோயாளி கோரிக்கைகள் & QR பிக்கப்',
    deadStock: 'விற்பனையாகாத இருப்பு கண்டறிதல்',
    stockReconciliation: 'இருப்பு சரிபார்ப்பு',
    purchaseOrders: 'ஸ்மார்ட் கொள்முதல் ஆணைகள்',
    shortageHeatmap: 'பற்றாக்குறை ஆபத்து வரைபடம்',
    regionalSupply: 'பிராந்திய விநியோக பகுப்பாய்வு',
    medicineRecalls: 'மருந்து திரும்பப் பெறுதல்',
    panelGuide: 'பேனல் வழிகாட்டி & அம்சங்கள்',
    helpAndSupport: 'உதவி & ஆதரவு',
    enquiryManagement: 'விசாரணை & ஆதரவு மேலாண்மை'
  },
  ml: {
    searchMedicines: 'മരുന്നുകൾ തിരയുക',
    nearbyPharmacies: 'സമീപത്തുള്ള ഫാർമസികൾ',
    medicineDetails: 'മരുന്നിന്റെ വിവരങ്ങൾ',
    priceComparison: 'വില താരതമ്യം',
    pickupHolds: 'പിക്കപ്പ് ഹോൾഡുകളും QR കോഡുകളും',
    requestHistory: 'അഭ്യർത്ഥന ചരിത്രം',
    prescriptionAnalyzer: 'പ്രിസ്ക്രിപ്ഷൻ അനലൈസർ',
    profile: 'പ്രൊഫൈൽ',
    platformTutorials: 'വീഡിയോ ട്യൂട്ടോറിയലുകൾ',
    patientRequests: 'രോഗികളുടെ അഭ്യർത്ഥനകളും QR പിക്കപ്പും',
    deadStock: 'വിൽക്കാത്ത സ്റ്റോക്ക് കണ്ടെത്തൽ',
    stockReconciliation: 'സ്റ്റോക്ക് ഒത്തുനോക്കൽ',
    purchaseOrders: 'സ്മാർട്ട് പർച്ചേസ് ഓർഡറുകൾ',
    shortageHeatmap: 'ക്ഷാമ സാധ്യത ഹീറ്റ്മാപ്പ്',
    regionalSupply: 'മേഖലാ വിതരണ വിശകലനം',
    medicineRecalls: 'മരുന്ന് തിരിച്ചുവിളിക്കൽ',
    panelGuide: 'പാനൽ ഗൈഡും സവിശേഷതകളും',
    helpAndSupport: 'സഹായവും പിന്തുണയും',
    enquiryManagement: 'അന്വേഷണവും പിന്തുണയും'
  },
  mr: {
    searchMedicines: 'औषधे शोधा',
    nearbyPharmacies: 'जवळच्या फार्मसी',
    medicineDetails: 'औषध तपशील',
    priceComparison: 'किंमत तुलना',
    pickupHolds: 'पिकअप होल्ड्स आणि QR कोड',
    requestHistory: 'विनंती इतिहास',
    profile: 'प्रोफाइल',
    platformTutorials: 'व्हिडिओ ट्यूटोरियल्स',
    panelGuide: 'पॅनेल मार्गदर्शक आणि वैशिष्ट्ये',
    helpAndSupport: 'मदत आणि सहाय्य',
    enquiryManagement: 'चौकशी आणि सहाय्य व्यवस्थापन'
  },
  bn: {
    searchMedicines: 'ওষুধ খুঁজুন',
    nearbyPharmacies: 'নিকটস্থ ফার্মেসি',
    medicineDetails: 'ওষুধের বিবরণ',
    priceComparison: 'মূল্য তুলনা',
    pickupHolds: 'পিকআপ হোল্ড ও QR কোড',
    requestHistory: 'অনুরোধের ইতিহাস',
    profile: 'প্রোফাইল',
    platformTutorials: 'ভিডিও টিউটোরিয়াল',
    panelGuide: 'প্যানেল গাইড ও বৈশিষ্ট্য',
    helpAndSupport: 'সহায়তা ও সাপোর্ট',
    enquiryManagement: 'অনুসন্ধান ও সহায়তা ব্যবস্থাপনা'
  },
  gu: {
    searchMedicines: 'દવાઓ શોધો',
    nearbyPharmacies: 'નજીકની ફાર્મસીઓ',
    medicineDetails: 'દવાની વિગતો',
    priceComparison: 'કિંમત સરખામણી',
    pickupHolds: 'પિકઅપ હોલ્ડ્સ અને QR કોડ',
    requestHistory: 'વિનંતી ઇતિહાસ',
    profile: 'પ્રોફાઇલ',
    platformTutorials: 'વિડિયો ટ્યુટોરિયલ્સ',
    panelGuide: 'પેનલ ગાઇડ અને સુવિધાઓ',
    helpAndSupport: 'મદદ અને સપોર્ટ',
    enquiryManagement: 'પૂછપરછ અને સપોર્ટ મેનેજમેન્ટ'
  },
  pa: {
    searchMedicines: 'ਦਵਾਈਆਂ ਖੋਜੋ',
    nearbyPharmacies: 'ਨੇੜਲੀਆਂ ਫਾਰਮੇਸੀਆਂ',
    medicineDetails: 'ਦਵਾਈ ਦੇ ਵੇਰਵੇ',
    priceComparison: 'ਕੀਮਤ ਤੁਲਨਾ',
    pickupHolds: 'ਪਿਕਅੱਪ ਹੋਲਡ ਅਤੇ QR ਕੋਡ',
    requestHistory: 'ਬੇਨਤੀ ਇਤਿਹਾਸ',
    profile: 'ਪ੍ਰੋਫਾਈਲ',
    platformTutorials: 'ਵੀਡੀਓ ਟਿਊਟੋਰਿਅਲ',
    panelGuide: 'ਪੈਨਲ ਗਾਈਡ ਅਤੇ ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ',
    helpAndSupport: 'ਮਦਦ ਅਤੇ ਸਹਾਇਤਾ',
    enquiryManagement: 'ਪੁੱਛਗਿੱਛ ਅਤੇ ਸਹਾਇਤਾ ਪ੍ਰਬੰਧਨ'
  },
  ur: {
    searchMedicines: 'ادویات تلاش کریں',
    nearbyPharmacies: 'قریبی فارمیسیاں',
    medicineDetails: 'دوا کی تفصیلات',
    priceComparison: 'قیمت کا موازنہ',
    pickupHolds: 'پک اپ ہولڈز اور QR کوڈز',
    requestHistory: 'درخواست کی تاریخ',
    profile: 'پروفائل',
    platformTutorials: 'ویڈیو ٹیوٹوریلز',
    panelGuide: 'پینل گائیڈ اور خصوصیات',
    helpAndSupport: 'مدد اور سپورٹ',
    enquiryManagement: 'انکوائری اور سپورٹ مینجمنٹ'
  }
};

const resources = {
  en: { translation: enrichTranslations(enLocale, MENU_ENRICHMENTS.en) },
  hi: { translation: enrichTranslations(hiLocale, MENU_ENRICHMENTS.hi) },
  kn: { translation: enrichTranslations(knLocale, MENU_ENRICHMENTS.kn) },
  te: { translation: enrichTranslations(teLocale, MENU_ENRICHMENTS.te) },
  ta: { translation: enrichTranslations(taLocale, MENU_ENRICHMENTS.ta) },
  ml: { translation: enrichTranslations(mlLocale, MENU_ENRICHMENTS.ml) },
  mr: { translation: enrichTranslations(mrLocale, MENU_ENRICHMENTS.mr) },
  bn: { translation: enrichTranslations(bnLocale, MENU_ENRICHMENTS.bn) },
  gu: { translation: enrichTranslations(guLocale, MENU_ENRICHMENTS.gu) },
  pa: { translation: enrichTranslations(paLocale, MENU_ENRICHMENTS.pa) },
  ur: { translation: enrichTranslations(urLocale, MENU_ENRICHMENTS.ur) },
};

const syncDocumentDirection = (lng) => {
  if (typeof document === 'undefined') return;
  const code = String(lng || 'en').slice(0, 2).toLowerCase();
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ur' ? 'rtl' : 'ltr';
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'kn', 'hi', 'te', 'ta', 'ml', 'mr', 'bn', 'gu', 'pa', 'ur'],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'pharmapulse_lang',
    },
  });

syncDocumentDirection(i18n.language);
i18n.on('languageChanged', syncDocumentDirection);

export default i18n;
