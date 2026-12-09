import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  FileBadge,
  MapPin,
  Mail,
  Phone,
  Lock,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  Clock,
  Info
} from 'lucide-react';
import axios from 'axios';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { PasswordInput } from '../../components/PasswordInput';
import { PasswordStrengthMeter, isPasswordStrong } from '../../components/PasswordStrengthMeter';
import { EmailOTPVerification } from '../../components/EmailOTPVerification';

const INDIAN_STATES = [
  'Karnataka',
  'Maharashtra',
  'Delhi',
  'Tamil Nadu',
  'Telangana',
  'Kerala',
  'Andhra Pradesh',
  'Gujarat',
  'Rajasthan',
  'Uttar Pradesh',
  'West Bengal',
  'Madhya Pradesh',
  'Punjab',
  'Haryana',
  'Bihar',
  'Odisha',
  'Assam',
  'Goa',
  'Other State / UT'
];

const PHARMACY_TYPES = [
  'Retail Chemist & Druggist',
  'Hospital Pharmacy',
  'Community Health Pharmacy',
  'Clinic Dispensary',
  'Wholesale Pharmaceutical Distributor',
  '24x7 Emergency Chemist'
];

export const RegisterPharmacy = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    pharmacy_name: '',
    drug_license_no: '',
    pharmacy_reg_no: '',
    issuing_authority: 'Drugs Control Department, Govt. of Karnataka',
    pharmacy_type: 'Retail Chemist & Druggist',
    license_valid_until: '',
    address: '',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    pincode: '',
    latitude: 12.9716,
    longitude: 77.5946,
    contact_phone: '',
  });

  const [documentFile, setDocumentFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationToken, setVerificationToken] = useState(null);
  const [declarationAgreed, setDeclarationAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successResponse, setSuccessResponse] = useState(null);

  const passwordsMatch = form.password && confirmPassword && form.password === confirmPassword;
  const isStrong = isPasswordStrong(form.password);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFileError('');
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      setFileError('Invalid file format. Please upload a PDF, JPG, or PNG document.');
      setDocumentFile(null);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFileError('File size exceeds 10MB limit. Please upload a compressed document.');
      setDocumentFile(null);
      return;
    }

    setDocumentFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!verificationToken) {
      setError('Please verify your email address with the 6-digit OTP code before submitting.');
      return;
    }

    if (!isStrong) {
      setError('Please create a strong password meeting all 5 security requirements.');
      return;
    }

    if (form.password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    if (!documentFile) {
      setError('Please upload your government-issued pharmacy drug licence document (Form 20/21).');
      return;
    }

    if (!declarationAgreed) {
      setError('Please certify the statutory declaration regarding valid drug licensure.');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      Object.keys(form).forEach((key) => {
        formData.append(key, form[key]);
      });
      formData.append('verification_token', verificationToken);
      formData.append('license_document', documentFile);

      const res = await axios.post('/api/auth/register/pharmacy', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSuccessResponse(res.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Pharmacy registration failed. Ensure your drug license number and email are unique.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#202938] flex flex-col justify-between pb-10 font-sans">
      {/* Top Header */}
      <header className="bg-white border-b border-[#E5EAF0] px-4 sm:px-8 h-16 flex items-center justify-between">
        <Logo size="md" showText={true} textClass="text-[#172B4D]" pulseColor="text-[#087F8C]" isNavbarLogo={true} />
        <div className="flex items-center gap-3">
          <Link
            to="/register"
            className="text-[13px] text-[#697586] hover:text-[#172B4D] font-semibold transition-colors"
          >
            ← Change Portal
          </Link>
          <LanguageSelector />
        </div>
      </header>

      <div className="max-w-3xl w-full mx-auto my-8">
        {/* If Application Submitted Successfully, show dedicated status card */}
        {successResponse ? (
          <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-emerald-500/30 space-y-6 text-center animate-in fade-in duration-300">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Application Received • Pending Verification
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-navy-900">
                Your Pharmacy Registration Has Been Submitted Successfully
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                Your government drug licence document has been queued for verification by the state regulatory administrator.
              </p>
            </div>

            {/* Submission Details Summary Box */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 text-left text-xs space-y-3">
              <div className="flex justify-between border-b border-slate-200/80 pb-2">
                <span className="text-slate-500">Pharmacy Store Name:</span>
                <span className="font-bold text-navy-900">{successResponse.pharmacy_name}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/80 pb-2">
                <span className="text-slate-500">Drug Licence Number (DL No):</span>
                <span className="font-mono font-bold text-emerald-700">{successResponse.drug_license_no}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/80 pb-2">
                <span className="text-slate-500">Document Uploaded:</span>
                <span className="font-semibold text-slate-800">{documentFile?.name || 'Verified Certificate Attached'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Initial Verification Status:</span>
                <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  PENDING_VERIFICATION
                </span>
              </div>
            </div>

            {/* Next Steps Card */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl text-left text-xs text-blue-900 flex items-start gap-3">
              <Clock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-navy-900">Next Step in the Verification Workflow:</p>
                <p className="leading-relaxed">
                  1. The state administration team will verify your uploaded licence against the competent licensing authority records.<br/>
                  2. Once approved, your login access to the <strong>Pharmacy Owner Dashboard</strong> and inventory management tools will be activated immediately.<br/>
                  3. You can check your application status at any time.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to={`/pharmacy/application-status?query=${encodeURIComponent(successResponse.drug_license_no)}`}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
              >
                <span>Track Application Status</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
              >
                Return to Sign In
              </Link>
            </div>
          </div>
        ) : (
          /* Main Registration Form */
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-slate-100 space-y-6">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-2xs">
                <Building2 className="w-6 h-6" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-navy-900 tracking-tight">
                Licensed Pharmacy Store Registration
              </h1>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Government-compliant onboarding. Submit verified Drug Licence credentials to unlock AI shortage predictions and inter-store coordination.
              </p>
            </div>

            {/* Regulatory Compliance Notice */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-950 leading-relaxed">
                <strong>Statutory Requirements (CDSCO & State DCA):</strong> To prevent unauthorized medicine dispensation and fake inventory entries, all participating pharmacies must hold a valid Form 20 or 21 Retail Drug Licence and upload document proof for admin audit.
              </div>
            </div>

            {error && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6 text-xs font-semibold">
              {/* SECTION 1: Pharmacist / Owner Personal Credentials */}
              <div className="space-y-3">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
                  1. Registered Pharmacist / Owner Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Full Name of Pharmacist / Owner *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      onBlur={() => setForm((prev) => ({ ...prev, full_name: prev.full_name.trim() }))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#087F8C] focus:bg-white"
                      placeholder="Enter owner's full name"
                    />
                    {form.full_name.trim().length > 0 &&
                      (form.full_name.trim().length < 2 ||
                        /^[\d\s\-_.]+$/.test(form.full_name.trim()) ||
                        !/[A-Za-z\u00C0-\u024F\u0900-\u0D7F]/.test(form.full_name.trim())) && (
                        <p className="text-[11px] font-semibold text-rose-600 mt-1">
                          Enter a valid personal name (cannot be numbers only).
                        </p>
                      )}
                  </div>

                  <div>
                    <label className="block text-[#172B4D] uppercase tracking-wider mb-1.5">
                      Email Address (Login ID) *
                    </label>
                    <input
                      type="email"
                      required
                      disabled={Boolean(verificationToken)}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value.trimStart() })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#087F8C] focus:bg-white disabled:opacity-60 disabled:cursor-not-allowed"
                      placeholder="abc@gmail.com"
                    />
                  </div>

                  {/* Email OTP Verification Section */}
                  <div className="sm:col-span-2">
                    <EmailOTPVerification
                      email={form.email}
                      purpose="registration"
                      onVerified={(token) => setVerificationToken(token)}
                    />
                  </div>

                  <div>
                    <label className="block text-[#172B4D] uppercase tracking-wider mb-1.5">
                      Registered Mobile Number *
                    </label>
                    <div className="flex rounded-xl overflow-hidden border border-slate-200 bg-slate-50 focus-within:ring-2 focus-within:ring-[#087F8C] focus-within:bg-white">
                      <span className="inline-flex items-center px-3 bg-slate-100 border-r border-slate-200 text-xs font-bold text-[#172B4D] select-none shrink-0">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        value={form.phone}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setForm({ ...form, phone: digits, contact_phone: digits });
                        }}
                        className="w-full px-3.5 py-2.5 bg-transparent focus:outline-none"
                        placeholder="eg : 9876543210"
                      />
                    </div>
                    {form.phone.length > 0 && !/^[6-9]\d{9}$/.test(form.phone) && (
                      <p className="text-[11px] font-semibold text-rose-600 mt-1">
                        Enter a valid 10-digit Indian mobile number.
                      </p>
                    )}
                  </div>

                  <div>
                    <PasswordInput
                      id="pharmacyPassword"
                      name="password"
                      label="Account Password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="••••••••"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <PasswordStrengthMeter password={form.password} />
                  </div>

                  <div className="sm:col-span-2">
                    <PasswordInput
                      id="pharmacyConfirmPassword"
                      name="confirmPassword"
                      label="Confirm Account Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                    {confirmPassword && (
                      <p
                        className={`text-[11px] font-bold mt-1.5 flex items-center gap-1 ${
                          passwordsMatch ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {passwordsMatch ? '✓ Passwords match' : '✕ Passwords do not match'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 2: Pharmacy Business & Drug Licence Details */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
                  2. Pharmacy Licence & Government Registration
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Pharmacy Store Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.pharmacy_name}
                      onChange={(e) => setForm({ ...form, pharmacy_name: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      placeholder="e.g. Apollo Chemist & Druggist"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Pharmacy Type *
                    </label>
                    <select
                      value={form.pharmacy_type}
                      onChange={(e) => setForm({ ...form, pharmacy_type: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    >
                      {PHARMACY_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Drug Licence Number (DL No.) *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.drug_license_no}
                      onChange={(e) => setForm({ ...form, drug_license_no: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white font-mono uppercase font-bold"
                      placeholder="e.g. KA-BLR-2024-88421"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Pharmacy Registration Number (State Council)
                    </label>
                    <input
                      type="text"
                      value={form.pharmacy_reg_no}
                      onChange={(e) => setForm({ ...form, pharmacy_reg_no: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white font-mono uppercase"
                      placeholder="e.g. KSPC-44120"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Issuing State Drug Control Authority *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.issuing_authority}
                      onChange={(e) => setForm({ ...form, issuing_authority: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      placeholder="e.g. Drugs Control Department, Govt. of Karnataka"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Licence Validity / Expiry Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={form.license_valid_until}
                      onChange={(e) => setForm({ ...form, license_valid_until: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: Physical Address & Location */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
                  3. Physical Store Address & Location
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-3">
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Complete Physical Address (Shop / Street / Building) *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      placeholder="#104, 100ft Road, HAL 2nd Stage, Indiranagar"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      State *
                    </label>
                    <select
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    >
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      District *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.district}
                      onChange={(e) => setForm({ ...form, district: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      placeholder="e.g. Bengaluru Urban"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      placeholder="e.g. Bengaluru"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      PIN Code (6 Digits) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={form.pincode}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:bg-white font-mono"
                      placeholder="560038"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Latitude (GPS for patient routing)
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={form.latitude}
                      onChange={(e) => setForm({ ...form, latitude: parseFloat(e.target.value) || 12.9716 })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-navy-900 uppercase tracking-wider mb-1.5">
                      Longitude (GPS)
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={form.longitude}
                      onChange={(e) => setForm({ ...form, longitude: parseFloat(e.target.value) || 77.5946 })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: Government Licence Document Upload */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100 flex items-center justify-between">
                  <span>4. Government Licence Document Upload</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                    Mandatory for Verification
                  </span>
                </h3>

                <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-6 text-center transition-all bg-slate-50/50">
                  {documentFile ? (
                    <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-emerald-200 max-w-md mx-auto shadow-2xs">
                      <div className="flex items-center gap-3 truncate">
                        <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="text-left truncate">
                          <p className="font-bold text-navy-900 truncate">{documentFile.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {(documentFile.size / (1024 * 1024)).toFixed(2)} MB • {documentFile.type}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDocumentFile(null)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                      <p className="text-xs font-bold text-navy-900">
                        Upload Scanned Copy of Drug Licence (Form 20 / 21) *
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Supported formats: PDF, JPG, PNG (Max 10MB). Stored securely on government-compliant vault.
                      </p>
                      <label className="mt-3 inline-block px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs">
                        <span>Browse Document File</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}
                  {fileError && (
                    <p className="text-rose-600 text-[11px] mt-2 font-bold">{fileError}</p>
                  )}
                </div>
              </div>

              {/* SECTION 5: Statutory Declaration */}
              <div className="pt-2">
                <label className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={declarationAgreed}
                    onChange={(e) => setDeclarationAgreed(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-[11px] text-slate-600 leading-relaxed">
                    I solemnly declare that I am the authorized registered pharmacist / proprietor of this pharmacy. The Drug Licence number and uploaded documents are genuine, active, and issued by the competent State Drugs Control Authority. I understand that false declarations will lead to permanent suspension and legal liability under the Drugs & Cosmetics Act.
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={
                  loading ||
                  !verificationToken ||
                  !isStrong ||
                  !passwordsMatch ||
                  !documentFile ||
                  !declarationAgreed ||
                  !/^[6-9]\d{9}$/.test(form.phone)
                }
                className="w-full py-4 px-6 bg-[#087F8C] hover:bg-[#066B76] text-white rounded-2xl text-xs sm:text-sm font-black transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Submit Pharmacy Licence Application for Admin Review</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center pt-2 text-xs text-slate-500 font-medium">
              Already submitted an application?{' '}
              <Link to="/pharmacy/application-status" className="text-emerald-700 font-bold hover:underline">
                Check Verification Status
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-slate-400 py-2">
        <p>© 2026 PharmaPulse. All rights reserved.</p>
      </div>
    </div>
  );
};
