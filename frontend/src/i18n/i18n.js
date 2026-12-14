import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enLocale from './locales/en.js';
import hiLocale from './locales/hi.js';
import knLocale from './locales/kn.js';
import teLocale from './locales/te.js';
import taLocale from './locales/ta.js';

export const supportedLanguages = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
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
  }
};

const UI_PACK = {
  en: {
    appearance: 'Appearance Theme',
    appearanceDesc: 'Switch between Light Mode and Dark Mode across all PharmaPulse panels.',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    workspace: 'Workspace',
    navigation: 'Navigation',
    liveNetworkBadge: 'PharmaPulse Live Pharmacy Stock Network',
    dashSubtitle: 'Search verified pharmacy inventories in real time, compare prices and generic alternatives, and reserve medicines for pickup.',
    searchPlaceholder: 'Search Paracetamol, Dolo 650, Amoxicillin...',
    rxTitle: 'Prescription Analyzer',
    rxSub: 'Scan & verify prescriptions',
    searchTitle: 'Search Medicines',
    searchSub: 'Find live pharmacy stock',
    nearbyTitle: 'Nearby Stores',
    nearbySub: 'Licensed partner stores',
    pickupTitle: 'Pickup Holds & QR',
    pickupSub: 'Dispensary pickup passes',
    showcaseTitle: 'Live Pharmacy Medicine Showcase',
    showcaseSub: 'Medicines currently stocked across verified partner pharmacies in your district',
    viewFullCatalog: 'View Full Catalogue',
  },
  kn: {
    appearance: 'ಥೀಮ್ ಮತ್ತು ನೋಟ',
    appearanceDesc: 'ಎಲ್ಲಾ ಫಾರ್ಮಾಪಲ್ಸ್ ಪ್ಯಾನೆಲ್‌ಗಳಲ್ಲಿ ಲೈಟ್ ಮೋಡ್ ಮತ್ತು ಡಾರ್ಕ್ ಮೋಡ್ ನಡುವೆ ಬದಲಾಯಿಸಿ.',
    lightMode: 'ಲೈಟ್ ಮೋಡ್',
    darkMode: 'ಡಾರ್ಕ್ ಮೋಡ್',
    workspace: 'ಕಾರ್ಯಕ್ಷೇತ್ರ',
    navigation: 'ನ್ಯಾವಿಗೇಷನ್',
    liveNetworkBadge: 'ಫಾರ್ಮಾಪಲ್ಸ್ ಲೈವ್ ಫಾರ್ಮಸಿ ಸ್ಟಾಕ್ ನೆಟ್‌ವರ್ಕ್',
    dashSubtitle: 'ನೈಜ ಸಮಯದಲ್ಲಿ ಪರಿಶೀಲಿಸಿದ ಫಾರ್ಮಸಿ ದಾಸ್ತಾನುಗಳನ್ನು ಹುಡುಕಿ, ಬೆಲೆಗಳನ್ನು ಹೋಲಿಕೆ ಮಾಡಿ ಮತ್ತು ಪಿಕಪ್‌ಗಾಗಿ ಔಷಧಿಗಳನ್ನು ಕಾಯ್ದಿರಿಸಿ.',
    searchPlaceholder: 'ಪ್ಯಾರಸಿಟಮಾಲ್, ಡೋಲೋ 650, ಅಮೋಕ್ಸಿಸಿಲಿನ್ ಹುಡುಕಿ...',
    rxTitle: 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ವಿಶ್ಲೇಷಕ',
    rxSub: 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಸ್ಕ್ಯಾನ್ ಮತ್ತು ಪರಿಶೀಲನೆ',
    searchTitle: 'ಔಷಧಿಗಳನ್ನು ಹುಡುಕಿ',
    searchSub: 'ಲೈವ್ ಫಾರ್ಮಸಿ ಸ್ಟಾಕ್ ಹುಡುಕಿ',
    nearbyTitle: 'ಹತ್ತಿರದ ಮಳಿಗೆಗಳು',
    nearbySub: 'ಪರವಾನಗಿ ಪಡೆದ ಪಾಲುದಾರ ಮಳಿಗೆಗಳು',
    pickupTitle: 'ಪಿಕಪ್ ಹೋಲ್ಡ್‌ಗಳು ಮತ್ತು QR',
    pickupSub: 'ಡಿಸ್ಪೆನ್ಸರಿ ಪಿಕಪ್ ಪಾಸ್‌ಗಳು',
    showcaseTitle: 'ಲೈವ್ ಫಾರ್ಮಸಿ ಔಷಧಿ ಪ್ರದರ್ಶನ',
    showcaseSub: 'ನಿಮ್ಮ ಜಿಲ್ಲೆಯ ಪರಿಶೀಲಿಸಿದ ಪಾಲುದಾರ ಫಾರ್ಮಸಿಗಳಲ್ಲಿ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿರುವ ಔಷಧಿಗಳು',
    viewFullCatalog: 'ಪೂರ್ಣ ಕ್ಯಾಟಲಾಗ್ ವೀಕ್ಷಿಸಿ',
  },
  hi: {
    appearance: 'थीम और रूप',
    appearanceDesc: 'सभी फार्मापल्स पैनल में लाइट मोड और डार्क मोड के बीच स्विच करें।',
    lightMode: 'लाइट मोड',
    darkMode: 'डार्क मोड',
    workspace: 'कार्यक्षेत्र',
    navigation: 'नेविगेशन',
    liveNetworkBadge: 'फार्मापल्स लाइव फार्मेसी स्टॉक नेटवर्क',
    dashSubtitle: 'रीयल टाइम में सत्यापित फार्मेसी स्टॉक खोजें, कीमतों की तुलना करें और पिकअप के लिए दवाएं आरक्षित करें।',
    searchPlaceholder: 'पैरासिटामोल, डोलो 650, एमोक्सिसिलिन खोजें...',
    rxTitle: 'प्रिस्क्रिप्शन विश्लेषक',
    rxSub: 'प्रिस्क्रिप्शन स्कैन और सत्यापन',
    searchTitle: 'दवाएं खोजें',
    searchSub: 'लाइव फार्मेसी स्टॉक खोजें',
    nearbyTitle: 'निकटतम स्टोर',
    nearbySub: 'लाइसेंस प्राप्त पार्टनर स्टोर',
    pickupTitle: 'पिकअप होल्ड एवं क्यूआर',
    pickupSub: 'डिस्पेंसरी पिकअप पास',
    showcaseTitle: 'लाइव फार्मेसी दवा शोकेस',
    showcaseSub: 'आपके जिले की सत्यापित पार्टनर फार्मेसियों में उपलब्ध दवाएं',
    viewFullCatalog: 'पूरा कैटलॉग देखें',
  },
  te: {
    appearance: 'థీమ్ మరియు రూపురేఖలు',
    appearanceDesc: 'అన్ని ఫార్మాపల్స్ ప్యానెల్‌లలో లైట్ మోడ్ మరియు డార్క్ మోడ్ మధ్య మారండి.',
    lightMode: 'లైట్ మోడ్',
    darkMode: 'డార్క్ మోడ్',
    workspace: 'వర్క్‌స్పేస్',
    navigation: 'నావిగేషన్',
    liveNetworkBadge: 'ఫార్మాపల్స్ లైవ్ ఫార్మసీ స్టాక్ నెట్‌వర్క్',
    dashSubtitle: 'ధృవీకరించబడిన ఫార్మసీ స్టాక్‌ను రియల్ టైమ్‌లో శోధించండి, ధరలను పోల్చండి మరియు మందులను రిజర్వ్ చేయండి.',
    searchPlaceholder: 'పారాసిటమాల్, డోలో 650, అమోక్సిసిలిన్ శోధించండి...',
    rxTitle: 'ప్రిస్క్రిప్షన్ విశ్లేషకుడు',
    rxSub: 'ప్రిస్క్రిప్షన్ స్కాన్ & ధృవీకరణ',
    searchTitle: 'మందులను శోధించండి',
    searchSub: 'లైవ్ ఫార్మసీ స్టాక్ కనుగొనండి',
    nearbyTitle: 'సమీప స్టోర్లు',
    nearbySub: 'లైసెన్స్ పొందిన భాగస్వామ్య స్టోర్లు',
    pickupTitle: 'పికప్ హోల్డ్స్ & QR',
    pickupSub: 'డిస్పెన్సరీ పికప్ పాస్‌లు',
    showcaseTitle: 'లైవ్ ఫార్మసీ మెడిసిన్ షోకేస్',
    showcaseSub: 'మీ జిల్లాలోని ధృవీకరించబడిన ఫార్మసీలలో ప్రస్తుతం అందుబాటులో ఉన్న మందులు',
    viewFullCatalog: 'పూర్తి కేటలాగ్ చూడండి',
  },
  ta: {
    appearance: 'தீம் மற்றும் தோற்றம்',
    appearanceDesc: 'அனைத்து பார்மாபல்ஸ் பேனல்களிலும் லைட் மோட் மற்றும் டார்க் மோட் இடையே மாறவும்.',
    lightMode: 'லைட் மோட்',
    darkMode: 'டார்க் மோட்',
    workspace: 'பணியிடம்',
    navigation: 'வழிசெலுத்தல்',
    liveNetworkBadge: 'பார்மாபல்ஸ் நேரலை மருந்தக இருப்பு நெட்வொர்க்',
    dashSubtitle: 'சரிபார்க்கப்பட்ட மருந்தக இருப்புகளைத் தேடுங்கள், விலைகளை ஒப்பிடுங்கள் மற்றும் மருந்துகளை முன்பதிவு செய்யுங்கள்.',
    searchPlaceholder: 'பாராசிட்டமால், டோலோ 650, அமோக்ஸிசிலின் தேடுங்கள்...',
    rxTitle: 'மருந்துச்சீட்டு பகுப்பாய்வி',
    rxSub: 'மருந்துச்சீட்டை ஸ்கேன் செய்து சரிபார்க்கவும்',
    searchTitle: 'மருந்துகளைத் தேடுங்கள்',
    searchSub: 'நேரலை மருந்தக இருப்பைக் கண்டறியவும்',
    nearbyTitle: 'அருகிலுள்ள கடைகள்',
    nearbySub: 'உரிமம் பெற்ற கூட்டாளர் கடைகள்',
    pickupTitle: 'பிக்கப் ஹோல்ட்ஸ் & QR',
    pickupSub: 'மருந்தக பிக்கப் பாஸ்கள்',
    showcaseTitle: 'நேரலை மருந்தக மருந்து காட்சி',
    showcaseSub: 'உங்கள் மாவட்டத்தில் உள்ள சரிபார்க்கப்பட்ட மருந்தகங்களில் தற்போது உள்ள மருந்துகள்',
    viewFullCatalog: 'முழு பட்டியலைப் பார்க்கவும்',
  },
};

const resources = {
  en: { translation: { ...enrichTranslations(enLocale, MENU_ENRICHMENTS.en), ui: UI_PACK.en } },
  kn: { translation: { ...enrichTranslations(knLocale, MENU_ENRICHMENTS.kn), ui: UI_PACK.kn } },
  hi: { translation: { ...enrichTranslations(hiLocale, MENU_ENRICHMENTS.hi), ui: UI_PACK.hi } },
  te: { translation: { ...enrichTranslations(teLocale, MENU_ENRICHMENTS.te), ui: UI_PACK.te } },
  ta: { translation: { ...enrichTranslations(taLocale, MENU_ENRICHMENTS.ta), ui: UI_PACK.ta } },
};

const ALLOWED_LANGS = new Set(['en', 'kn', 'hi', 'te', 'ta']);

const syncDocumentDirection = (lng) => {
  if (typeof document === 'undefined') return;
  const code = String(lng || 'en').slice(0, 2).toLowerCase();
  const normalized = ALLOWED_LANGS.has(code) ? code : 'en';
  document.documentElement.lang = normalized;
  document.documentElement.dir = 'ltr';
};

// Ensure any previously saved non-5-language code falls back cleanly to English
try {
  const saved = localStorage.getItem('pharmapulse_lang');
  if (saved && !ALLOWED_LANGS.has(saved.slice(0, 2).toLowerCase())) {
    localStorage.setItem('pharmapulse_lang', 'en');
  }
} catch {
  // Ignore storage restrictions
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'kn', 'hi', 'te', 'ta'],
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
