import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Clock,
  Sparkles,
  Users,
  Building2,
  Brain,
  ShieldCheck,
  Film,
  Info,
  X,
  AlertCircle,
  Search,
  MapPin,
  Package,
  TrendingUp,
  FileText,
  Eye,
  Check,
  Send,
  Sliders,
  Layers,
  ChevronRight
} from 'lucide-react';

export const TUTORIAL_DATA = {
  customer: {
    id: 'customer',
    title: 'Customer Tutorial',
    badge: 'Patients & General Public',
    subtitle: 'Registration, medicine search, nearby stores and holds',
    videoFileName: 'customer-tutorial.mp4',
    videoUrl: '/videos/customer-tutorial.mp4',
    icon: Users,
    color: 'blue',
    iconBg: 'bg-blue-600',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    buttonColor: 'bg-blue-600 hover:bg-blue-700',
    duration: '04:15',
    totalSeconds: 255,
    summary:
      'Learn how patients register without a Drug Licence, verify their email with an OTP, search verified medicines by composition, locate nearby pharmacies, and reserve prescription stock online.',
    keyPoints: [
      'Customer registration (no Drug Licence required) & email OTP verification',
      'Searching medicines by brand name, generic formula, or active composition',
      'Finding nearby verified pharmacies with live stock quantities',
      'Checking medicine availability and price across stores',
      'Submitting online medicine hold and pre-order reservation requests',
    ],
    modules: [
      {
        step: 1,
        title: 'Customer Registration & Login',
        desc: 'Sign up with full name, email, mobile number, and secure password. Verify using the 6-digit email OTP. Zero pharmacy licence or drug store fields are required for citizen accounts.',
        time: '00:15',
        seconds: 15,
        mockupType: 'customer_reg',
      },
      {
        step: 2,
        title: 'Search for Medicines',
        desc: 'Search genuine medicines with live suggestions by brand name (e.g. Dolo 650, Augmentin), generic salt (Paracetamol), or dosage format.',
        time: '01:05',
        seconds: 65,
        mockupType: 'customer_search',
      },
      {
        step: 3,
        title: 'Find Nearby Pharmacies',
        desc: 'Locate licensed neighborhood pharmacies sorted by distance (km), view verified CDSCO status, store operational hours, and contact details.',
        time: '02:00',
        seconds: 120,
        mockupType: 'customer_map',
      },
      {
        step: 4,
        title: 'Check Medicine Availability',
        desc: 'View real-time batch stock levels at each pharmacy, verifying whether essential medicines are available immediately in-store.',
        time: '02:55',
        seconds: 175,
        mockupType: 'customer_stock',
      },
      {
        step: 5,
        title: 'Submit Medicine Reservation Requests',
        desc: 'Place holds on essential medicines before visiting the pharmacy. Track request confirmations in real time to prevent unnecessary travel.',
        time: '03:40',
        seconds: 220,
        mockupType: 'customer_request',
      },
    ],
  },
  pharmacy: {
    id: 'pharmacy',
    title: 'Pharmacy Owner Tutorial',
    badge: 'Licensed Chemists & Drugstores',
    subtitle: 'Registration, licence upload, FEFO inventory and sales',
    videoFileName: 'pharmacy-tutorial.mp4',
    videoUrl: '/videos/pharmacy-tutorial.mp4',
    icon: Building2,
    color: 'emerald',
    iconBg: 'bg-emerald-600',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    buttonColor: 'bg-emerald-600 hover:bg-emerald-700',
    duration: '05:30',
    totalSeconds: 330,
    summary:
      'Master pharmacy onboarding, statutory Form 20/21 licence document upload, admin verification tracking, FEFO batch organization, POS sales logging, and automatic stock alerts.',
    keyPoints: [
      'Pharmacy registration & statutory Form 20/21 licence document upload',
      'Tracking regulatory admin verification & resubmitting requested documents',
      'Adding and managing catalog medicines & therapeutic categories',
      'Managing stock batches with FEFO (First-Expiry-First-Out) compliance',
      'Logging customer sales with real-time stock deductions & audit trails',
      'Reviewing low-stock warnings, expiry reduction & stock coordination',
    ],
    modules: [
      {
        step: 1,
        title: 'Pharmacy Registration & Store Details',
        desc: 'Register dispensary with statutory Drug Licence Number (Form 20/21), pharmacy registration number, issuing state authority, and store address.',
        time: '00:20',
        seconds: 20,
        mockupType: 'pharmacy_reg',
      },
      {
        step: 2,
        title: 'Upload Pharmacy Licence Document',
        desc: 'Upload an official scanned copy of your government-issued retail drug licence (PDF, JPG, PNG). Files are stored securely on the backend for regulatory review.',
        time: '01:10',
        seconds: 70,
        mockupType: 'pharmacy_upload',
      },
      {
        step: 3,
        title: 'Track Admin Verification & Resubmit',
        desc: 'Check live application audit status. If the administrator requests additional documents or corrections, view the exact reason and upload updated files immediately.',
        time: '02:05',
        seconds: 125,
        mockupType: 'pharmacy_status',
      },
      {
        step: 4,
        title: 'Add & Manage Catalog Medicines',
        desc: 'Search the central medicine catalog or add new therapeutic items with dosage strengths, compositions, and manufacturer details.',
        time: '03:00',
        seconds: 180,
        mockupType: 'pharmacy_catalog',
      },
      {
        step: 5,
        title: 'Manage Stock, Batches & Expiries (FEFO)',
        desc: 'Record incoming supplier batches with batch numbers, quantities, MRP, and expiry dates. FEFO algorithms automatically prioritize earliest-expiring units.',
        time: '03:55',
        seconds: 235,
        mockupType: 'pharmacy_batches',
      },
      {
        step: 6,
        title: 'View Alerts, Expiry Waste & Coordination',
        desc: 'Monitor low-stock alerts, track 90-day expiry reduction reports, and coordinate surplus stock transfers with peer neighborhood pharmacies.',
        time: '04:50',
        seconds: 290,
        mockupType: 'pharmacy_alerts',
      },
    ],
  },
  ai: {
    id: 'ai',
    title: 'AI Prediction Tutorial',
    badge: 'Predictive Intelligence',
    subtitle: 'Demand forecasting, stockout matrix and expiry reduction',
    videoFileName: 'ai-prediction-tutorial.mp4',
    videoUrl: '/videos/ai-prediction-tutorial.mp4',
    icon: Brain,
    color: 'purple',
    iconBg: 'bg-purple-600',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    buttonColor: 'bg-purple-600 hover:bg-purple-700',
    duration: '04:45',
    totalSeconds: 285,
    summary:
      'Learn how PharmaPulse machine learning models predict future patient medicine consumption, prevent stockouts with lead-time safety buffers, and eliminate expiry waste.',
    keyPoints: [
      'Understanding multi-horizon medicine demand forecasting',
      'Evaluating day-of-week trends, seasonal surges, and rolling consumption',
      'Stockout & shortage early warning matrix with lead-time risk scoring',
      'FEFO expiry-waste prediction modeling to rebalance near-expiry units',
      'Interpreting prediction charts, model metrics (MAE/RMSE), and feature drivers',
    ],
    modules: [
      {
        step: 1,
        title: 'Understand Medicine Demand Prediction',
        desc: 'Machine learning models analyze historical dispensation volumes, seasonal epidemics, and rolling consumption windows to forecast 7, 14, and 30-day demand.',
        time: '00:25',
        seconds: 25,
        mockupType: 'ai_demand',
      },
      {
        step: 2,
        title: 'View Shortage & Stockout Predictions',
        desc: 'The Shortage Predictor models supplier lead times against daily consumption velocity to highlight medicines at risk of depletion before reorders arrive.',
        time: '01:30',
        seconds: 90,
        mockupType: 'ai_shortage',
      },
      {
        step: 3,
        title: 'Understand Expiry-Waste Risk Modeling',
        desc: 'Detect slow-moving batches whose current dispensation velocity indicates units will expire before being sold. Recommends rebalancing to high-demand stores.',
        time: '02:40',
        seconds: 160,
        mockupType: 'ai_expiry',
      },
      {
        step: 4,
        title: 'View Prediction Charts & Reports',
        desc: 'Inspect interactive Recharts visualizations showing actual vs. predicted consumption, model accuracy metrics, and key feature drivers.',
        time: '03:50',
        seconds: 230,
        mockupType: 'ai_charts',
      },
    ],
  },
  admin: {
    id: 'admin',
    title: 'Admin Panel Tutorial',
    badge: 'Drug Regulators & State Admins',
    subtitle: 'Licence verification, document review, and platform governance',
    videoFileName: 'admin-tutorial.mp4',
    videoUrl: '/videos/admin-tutorial.mp4',
    icon: ShieldCheck,
    color: 'amber',
    iconBg: 'bg-amber-600',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    buttonColor: 'bg-amber-600 hover:bg-amber-700',
    duration: '05:00',
    totalSeconds: 300,
    summary:
      'Guide for regulatory authorities to inspect pharmacy registrations, preview Form 20/21 certificates, approve or reject applications, request document corrections, and monitor statewide telemetry.',
    keyPoints: [
      'State Admin authentication and centralized regulatory dashboard',
      'Reviewing pending pharmacy licence applications and state authority records',
      'Opening and previewing uploaded licence documents (PDF, JPG, PNG)',
      'Executing approvals, rejections, and suspensions with recorded audit trails',
      'Requesting additional documents with specific regulatory directives',
      'Monitoring user activities, medicine catalogs, and statutory compliance logs',
    ],
    modules: [
      {
        step: 1,
        title: 'Admin Login & Governance Hub',
        desc: 'State administrators log in securely with internal regulatory credentials. Public registration is closed to safeguard regulatory integrity.',
        time: '00:20',
        seconds: 20,
        mockupType: 'admin_login',
      },
      {
        step: 2,
        title: 'Review Pharmacy Registrations',
        desc: 'Inspect submitted pharmacy applications in the verification queue. Filter by Pending, Under Review, Docs Needed, Approved, or Suspended.',
        time: '01:15',
        seconds: 75,
        mockupType: 'admin_queue',
      },
      {
        step: 3,
        title: 'View Uploaded Licence Documents',
        desc: 'Open live in-app previews of uploaded Form 20/21 certificates in PDF or image format. Verify issuing state drug authority seals and validity dates.',
        time: '02:10',
        seconds: 130,
        mockupType: 'admin_doc_preview',
      },
      {
        step: 4,
        title: 'Approve or Reject Pharmacies',
        desc: 'Confirm valid licences with one click to unlock the pharmacy store dashboard, or reject invalid applications with required official remarks.',
        time: '03:05',
        seconds: 185,
        mockupType: 'admin_decision',
      },
      {
        step: 5,
        title: 'Request Additional Documents',
        desc: 'Submit specific instructions when an applicant must resubmit documentation (e.g. renewed Form 20B or registered pharmacist certificate).',
        time: '03:55',
        seconds: 235,
        mockupType: 'admin_request_docs',
      },
      {
        step: 6,
        title: 'Monitor Users & Statutory Audit Logs',
        desc: 'Track immutable audit trails for every inventory batch adjustment, stock sale, transfer, and regulatory administrative decision.',
        time: '04:35',
        seconds: 275,
        mockupType: 'admin_audit',
      },
    ],
  },
};

const formatSeconds = (sec) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

// Interactive Visual Mockup Component for the Walkthrough Demo
const WalkthroughMockup = ({ mockupType }) => {
  switch (mockupType) {
    case 'customer_reg':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-3 font-sans">
          <div className="flex items-center justify-between text-xs text-emerald-400 font-bold">
            <span>Customer Portal Registration</span>
            <span className="bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30">No Licence Required</span>
          </div>
          <div className="space-y-2 text-xs">
            <div className="p-2.5 bg-white/10 rounded-xl flex items-center justify-between">
              <span className="text-slate-300">Full Name</span>
              <span className="font-bold text-white">Rahul Verma</span>
            </div>
            <div className="p-2.5 bg-white/10 rounded-xl flex items-center justify-between">
              <span className="text-slate-300">Email Address</span>
              <span className="font-bold text-white">rahul.patient@gmail.com</span>
            </div>
            <div className="p-2.5 bg-white/10 rounded-xl flex items-center justify-between">
              <span className="text-slate-300">Email OTP Verification</span>
              <span className="font-mono font-bold text-emerald-400">✓ 6-Digit Code Verified</span>
            </div>
          </div>
        </div>
      );
    case 'customer_search':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-3 font-sans">
          <div className="flex items-center gap-2 p-2.5 bg-white/10 rounded-xl border border-white/20 text-xs">
            <Search className="w-4 h-4 text-emerald-400" />
            <span className="text-white font-medium">Paracetamol 650mg / Dolo 650</span>
          </div>
          <div className="space-y-2 text-xs">
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center justify-between">
              <div>
                <p className="font-bold text-emerald-300">Dolo 650 Tablet</p>
                <p className="text-[11px] text-slate-400">Paracetamol 650 mg • Micro Labs</p>
              </div>
              <span className="text-[11px] font-bold bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-lg">Available In 4 Stores</span>
            </div>
          </div>
        </div>
      );
    case 'customer_map':
    case 'customer_stock':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-2.5 font-sans">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300">Nearby Licensed Pharmacies</span>
            <span className="text-emerald-400 font-mono text-[11px]">Radius: 5 km</span>
          </div>
          <div className="p-3 bg-white/10 rounded-xl flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-white">Apollo Pharmacy - Indiranagar</p>
              <p className="text-[11px] text-slate-400">1.2 km away • DL: KA-BLR-2023-0091</p>
            </div>
            <span className="font-bold text-emerald-400 text-sm">340 Units Stocked</span>
          </div>
        </div>
      );
    case 'customer_request':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-3 font-sans">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-400">Prescription Hold Request</span>
            <span className="bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full text-[10px]">Active Reservation</span>
          </div>
          <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-xs space-y-1">
            <p className="font-bold text-white">Amoxicillin 500mg (2 Strips)</p>
            <p className="text-[11px] text-slate-400">Reserved at Care & Cure Chemist • Pick up within 4 hours</p>
          </div>
        </div>
      );
    case 'pharmacy_reg':
    case 'pharmacy_upload':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-3 font-sans">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-400">
            <span>Statutory Pharmacy Licence Registration</span>
            <span className="bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30">Form 20/21</span>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="font-bold text-white">form20_karnataka_license.pdf</p>
                <p className="text-[10px] text-slate-400">2.6 MB • Document Upload Confirmed</p>
              </div>
            </div>
            <span className="text-emerald-400 font-bold text-[11px]">✓ Uploaded</span>
          </div>
        </div>
      );
    case 'pharmacy_status':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-3 font-sans">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-400">Application Audit Timeline</span>
            <span className="bg-amber-500/20 text-amber-300 px-2.5 py-0.5 rounded-full font-bold text-[10px]">Docs Needed / Under Review</span>
          </div>
          <div className="p-3 bg-white/10 rounded-xl text-xs space-y-1 border border-amber-500/30">
            <p className="font-bold text-amber-300">Admin Remark:</p>
            <p className="text-[11px] text-slate-300">Please provide renewed Form 20B certificate copy with registration stamp.</p>
            <p className="text-[10px] text-emerald-400 font-bold pt-1">→ Resubmission Portal Enabled</p>
          </div>
        </div>
      );
    case 'pharmacy_batches':
    case 'pharmacy_catalog':
    case 'pharmacy_alerts':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-2.5 font-sans">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-300">FEFO Batch Management</span>
            <span className="text-emerald-400">Auto-Sorted by Expiry</span>
          </div>
          <div className="p-3 bg-white/10 rounded-xl text-xs flex items-center justify-between">
            <div>
              <p className="font-bold text-white">Batch #B29-418 • Azithromycin 500</p>
              <p className="text-[11px] text-slate-400">Qty: 250 Units • Expiry: 2027-08-31</p>
            </div>
            <span className="text-xs font-bold text-emerald-400">FEFO Active</span>
          </div>
        </div>
      );
    case 'ai_demand':
    case 'ai_shortage':
    case 'ai_expiry':
    case 'ai_charts':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-3 font-sans">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-purple-300">AI Predictive Intelligence Matrix</span>
            <span className="text-rose-400 font-bold">Risk: High (Lead-Time: 3 Days)</span>
          </div>
          <div className="p-3 bg-white/10 rounded-xl text-xs space-y-1.5 border border-purple-500/30">
            <div className="flex justify-between font-bold">
              <span>Amoxicillin 500mg</span>
              <span className="text-rose-400">Impending Stockout in 4 Days</span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div className="bg-rose-500 h-full rounded-full" style={{ width: '85%' }} />
            </div>
            <p className="text-[10px] text-slate-400">Safety stock buffer recommendation: Reorder 180 units immediately</p>
          </div>
        </div>
      );
    case 'admin_login':
    case 'admin_queue':
    case 'admin_doc_preview':
    case 'admin_decision':
    case 'admin_request_docs':
    case 'admin_audit':
      return (
        <div className="bg-navy-900 text-white p-5 rounded-2xl border border-white/10 space-y-3 font-sans">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-amber-400">Drug Control Administration</span>
            <span className="bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full text-[10px]">Central Portal</span>
          </div>
          <div className="p-3 bg-white/10 rounded-xl text-xs space-y-2 border border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-white">Suresh Life Pharmacy</p>
                <p className="text-[11px] text-slate-400">DL: KA-BLR-2026-9912 • Form 20/21</p>
              </div>
              <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded-lg font-bold text-[10px]">Preview Doc Active</span>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="px-2.5 py-1 bg-emerald-600 rounded-md text-[10px] font-bold">✓ Approve</span>
              <span className="px-2.5 py-1 bg-amber-600 rounded-md text-[10px] font-bold">Request Docs</span>
              <span className="px-2.5 py-1 bg-rose-600 rounded-md text-[10px] font-bold">Reject</span>
            </div>
          </div>
        </div>
      );
    default:
      return null;
  }
};

export const VideoPlayerModal = ({ tutorial, isOpen, onClose }) => {
  const videoRef = useRef(null);
  const playerContainerRef = useRef(null);

  const [activeTab, setActiveTab] = useState('walkthrough'); // 'walkthrough' | 'video'
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);

  // Video Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [hasActualVideo, setHasActualVideo] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveModuleIndex(0);
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [isOpen, tutorial]);

  // Video element event listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleCanPlay = () => setHasActualVideo(true);
    const handleError = () => setHasActualVideo(false);
    const handleTimeUpdate = () => {
      if (video.duration) {
        setCurrentTime(video.currentTime);
      }
    };
    const handleEnded = () => setIsPlaying(false);

    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('error', handleError);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('error', handleError);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
    };
  }, [tutorial]);

  // Simulation timer for video mode when no mp4 is present
  useEffect(() => {
    let interval = null;
    if (isPlaying && !hasActualVideo) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= tutorial.totalSeconds) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1 * playbackSpeed;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, hasActualVideo, tutorial?.totalSeconds, playbackSpeed]);

  if (!isOpen || !tutorial) return null;

  const totalSec = tutorial.totalSeconds;
  const progressPercent = Math.min(100, (currentTime / totalSec) * 100);
  const currentModule = tutorial.modules[activeModuleIndex] || tutorial.modules[0];
  const IconComp = tutorial.icon;

  const togglePlay = () => {
    const video = videoRef.current;
    if (hasActualVideo && video) {
      if (isPlaying) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const newSeconds = ratio * totalSec;
    setCurrentTime(newSeconds);

    const video = videoRef.current;
    if (hasActualVideo && video && video.duration) {
      video.currentTime = ratio * video.duration;
    }

    const modIdx = tutorial.modules.findIndex((m, idx) => {
      const nextMod = tutorial.modules[idx + 1];
      return newSeconds >= m.seconds && (!nextMod || newSeconds < nextMod.seconds);
    });
    if (modIdx !== -1) setActiveModuleIndex(modIdx);
  };

  const handleNextStep = () => {
    if (activeModuleIndex < tutorial.modules.length - 1) {
      setActiveModuleIndex(activeModuleIndex + 1);
    }
  };

  const handlePrevStep = () => {
    if (activeModuleIndex > 0) {
      setActiveModuleIndex(activeModuleIndex - 1);
    }
  };

  const toggleFullscreen = () => {
    const container = playerContainerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${tutorial.iconBg} text-white flex items-center justify-center shadow-md`}>
              <IconComp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-navy-950">{tutorial.title}</h3>
              <p className="text-xs text-slate-500">
                {tutorial.subtitle} • {tutorial.duration}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Mode Switcher Tabs */}
            <div className="bg-slate-200/80 p-1 rounded-xl flex items-center text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('walkthrough')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'walkthrough'
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Interactive Walkthrough
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('video')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'video'
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Video Player
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-navy-950 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Close Tutorial (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6">
          {activeTab === 'walkthrough' ? (
            /* =========================================================================
               Interactive Walkthrough Mode
               ========================================================================= */
            <div className="space-y-6">
              {/* Step Navigation Pill Indicator */}
              <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-black">
                    Step {activeModuleIndex + 1} of {tutorial.modules.length}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-navy-900 truncate">
                    {currentModule.title}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    disabled={activeModuleIndex === 0}
                    className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStep}
                    disabled={activeModuleIndex === tutorial.modules.length - 1}
                    className="px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 rounded-xl text-xs font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Main Visual Walkthrough Screen */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                {/* Left: Interactive Simulated Screen */}
                <div className="bg-navy-950 p-5 sm:p-6 rounded-3xl border border-navy-800 shadow-xl flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between text-xs border-b border-white/10 pb-3">
                    <span className="font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Live Interactive Simulation
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">{currentModule.time}</span>
                  </div>

                  <WalkthroughMockup mockupType={currentModule.mockupType} />

                  <div className="pt-2 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>PharmaPulse Workstation Simulation</span>
                    <span className="text-emerald-400 font-bold">Active Demonstration</span>
                  </div>
                </div>

                {/* Right: Step Description & Action Guide */}
                <div className="p-6 bg-slate-50/80 rounded-3xl border border-slate-200 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 bg-white border border-slate-200 rounded-full text-slate-700">
                      Module Deep Dive
                    </span>
                    <h4 className="text-xl font-black text-navy-900">{currentModule.title}</h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {currentModule.desc}
                    </p>
                  </div>

                  {/* Chapter Quick Jump Buttons */}
                  <div className="pt-3 border-t border-slate-200/80 space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Jump to Step
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {tutorial.modules.map((m, idx) => (
                        <button
                          key={m.title}
                          type="button"
                          onClick={() => setActiveModuleIndex(idx)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            activeModuleIndex === idx
                              ? 'bg-navy-950 text-white shadow-xs'
                              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          Step {idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* =========================================================================
               Video Player Mode
               ========================================================================= */
            <div className="space-y-6">
              <div
                ref={playerContainerRef}
                className="relative aspect-video bg-navy-950 rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between p-4 sm:p-6 border border-navy-800"
              >
                {/* Native Video Element */}
                <video
                  ref={videoRef}
                  src={tutorial.videoUrl}
                  muted={isMuted}
                  className={`absolute inset-0 w-full h-full object-contain ${
                    hasActualVideo ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                  playsInline
                />

                {/* Top Badges */}
                <div className="flex items-center justify-between text-white/90 z-10">
                  <div className="flex items-center gap-2 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-xs font-bold border border-white/10">
                    <IconComp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{tutorial.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-xs font-mono text-slate-300 border border-white/10">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {formatSeconds(currentTime)} / {tutorial.duration}
                    </span>
                  </div>
                </div>

                {/* Central Overlay Screen when no MP4 is physically found */}
                {!hasActualVideo && (
                  <div className="my-auto text-center px-4 py-6 z-10">
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full bg-emerald-500/20 border-2 border-emerald-400/40 flex items-center justify-center text-emerald-400 mb-4 shadow-lg hover:scale-105 transition-transform cursor-pointer"
                      title={isPlaying ? 'Pause Simulation' : 'Play Video / Simulation'}
                    >
                      {isPlaying ? (
                        <Pause className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-300" />
                      ) : (
                        <Play className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-300 translate-x-0.5" />
                      )}
                    </button>

                    <p className="text-white font-extrabold text-sm sm:text-base">
                      {tutorial.modules[activeModuleIndex]?.title || tutorial.title}
                    </p>

                    <div className="inline-flex items-center gap-2 mt-3 px-3.5 py-1.5 bg-navy-900/90 rounded-full border border-navy-700 text-xs text-amber-300 max-w-md">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-400" />
                      <span>
                        Drop MP4 file into <code>frontend/public/videos/{tutorial.videoFileName}</code>
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400 mt-2 font-mono">
                      Switch to "Interactive Walkthrough" tab above for live step-by-step guidance
                    </p>
                  </div>
                )}

                {/* Controls Bar */}
                <div className="space-y-2 z-10 bg-black/70 backdrop-blur-md p-3.5 rounded-xl border border-white/10">
                  {/* Scrub Bar */}
                  <div
                    onClick={handleSeek}
                    className="w-full h-2 bg-white/20 hover:h-2.5 rounded-full cursor-pointer relative transition-all"
                    title="Click to seek timestamp"
                  >
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  {/* Buttons Row */}
                  <div className="flex items-center justify-between text-white text-xs pt-1">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={togglePlay}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-emerald-400 transition-colors cursor-pointer"
                        title={isPlaying ? 'Pause' : 'Play'}
                      >
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCurrentTime(0);
                          const video = videoRef.current;
                          if (hasActualVideo && video) video.currentTime = 0;
                          setIsPlaying(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
                        title="Restart"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>

                      <span className="font-mono text-xs text-slate-300">
                        {formatSeconds(currentTime)} / {tutorial.duration}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPlaybackSpeed(playbackSpeed === 1 ? 1.5 : playbackSpeed === 1.5 ? 2 : 1)
                        }
                        className="px-2 py-0.5 rounded-md hover:bg-white/10 text-xs font-bold text-slate-300 transition-colors"
                        title="Speed"
                      >
                        {playbackSpeed}x
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsMuted(!isMuted)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
                        title={isMuted ? 'Unmute' : 'Mute'}
                      >
                        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
                        title="Fullscreen"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Row */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Ready to work in this panel?
            </div>
            <Link
              to={`/login?panel=${tutorial.id}`}
              onClick={onClose}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-navy-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow-md"
            >
              <span>Continue to {tutorial.title.replace(' Tutorial', '')} Panel</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TutorialSection = ({ onSelectPanel }) => {
  const [selectedTutorial, setSelectedTutorial] = useState(null);

  const handleOpenVideo = (tutKey) => {
    setSelectedTutorial(TUTORIAL_DATA[tutKey] || TUTORIAL_DATA.customer);
  };

  return (
    <div id="tutorial-section" className="w-full max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-500/10 text-emerald-600 rounded-full text-xs font-bold border border-emerald-500/20">
          <Film className="w-4 h-4 text-emerald-600" />
          <span>Interactive Guidance & Training Hub</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-black text-navy-950 tracking-tight">
          How to Use <span className="text-emerald-600">PharmaPulse</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Four dedicated tutorials tailored to every role. Explore patient searches, pharmacy FEFO inventory, AI demand forecasts, and regulatory document inspection with live interactive walkthroughs and playable video simulations.
        </p>
      </div>

      {/* Four Distinct Tutorial Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Object.values(TUTORIAL_DATA).map((tut) => {
          const IconComponent = tut.icon;
          return (
            <div
              key={tut.id}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl flex flex-col justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group"
            >
              <div className="space-y-4">
                {/* Card Header with Icon & Duration Badge */}
                <div className="flex items-center justify-between">
                  <div
                    className={`w-12 h-12 rounded-2xl ${tut.iconBg} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                  >
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-mono font-bold border border-slate-200">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{tut.duration}</span>
                  </div>
                </div>

                {/* Title & Subtitle */}
                <div>
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${tut.badgeColor}`}
                  >
                    {tut.badge}
                  </span>
                  <h3 className="text-lg font-black text-navy-950 mt-2 group-hover:text-emerald-600 transition-colors">
                    {tut.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{tut.subtitle}</p>
                </div>

                {/* Key Syllabus Points */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  {tut.keyPoints.map((point) => (
                    <div key={point} className="flex items-start gap-2 text-[11px] text-slate-600 leading-snug">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action: Play Tutorial / Walkthrough Button */}
              <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
                <button
                  type="button"
                  onClick={() => handleOpenVideo(tut.id)}
                  className={`w-full flex items-center justify-center gap-2 py-3 px-4 ${tut.buttonColor} text-white rounded-xl text-xs font-bold transition-all shadow-md group-hover:shadow-lg cursor-pointer`}
                >
                  <Play className="w-4 h-4 fill-current translate-x-0.5" />
                  <span>Explore {tut.title.replace(' Tutorial', '')} Walkthrough</span>
                </button>

                <Link
                  to={`/login?panel=${tut.id}`}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-[11px] font-bold text-slate-500 hover:text-navy-950 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <span>Go to {tut.title.replace(' Tutorial', '')} Portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Video Player & Walkthrough Modal */}
      <VideoPlayerModal
        tutorial={selectedTutorial}
        isOpen={Boolean(selectedTutorial)}
        onClose={() => setSelectedTutorial(null)}
      />
    </div>
  );
};
