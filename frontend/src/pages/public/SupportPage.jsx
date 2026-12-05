import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  LifeBuoy,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  Search,
  Building2,
  Brain,
  Key,
  FileQuestion,
  Phone,
  Mail,
  Clock,
  Sparkles
} from 'lucide-react';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PublicFooter } from '../../components/PublicFooter';
import api from '../../api/client';

export const SupportPage = () => {
  const { t } = useTranslation();

  const [categories, setCategories] = useState([
    "Login & Registration Help",
    "Pharmacy Verification & License",
    "Medicine Search & Availability",
    "Inventory & Batch Management",
    "AI Shortage Prediction & Forecasting",
    "Technical Issues & Bug Reports",
    "General Inquiry & Feedback"
  ]);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    category: '',
    subject: '',
    message: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successResult, setSuccessResult] = useState(null);

  useEffect(() => {
    // Fetch live categories from backend if available
    api.get('/support/categories')
      .then(res => {
        if (res.data?.categories) {
          setCategories(res.data.categories);
        }
      })
      .catch(() => {
        // Fallback to default
      });
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }
    if (!formData.category) {
      setError('Please select an issue category.');
      return;
    }
    if (!formData.subject.trim()) {
      setError('Please enter a subject for your inquiry.');
      return;
    }
    if (formData.message.trim().length < 10) {
      setError('Please provide more details about your inquiry (minimum 10 characters).');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/support/tickets', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        category: formData.category,
        subject: formData.subject.trim(),
        message: formData.message.trim()
      });

      if (response.data && response.data.status === 'success') {
        setSuccessResult(response.data);
        setFormData({
          name: '',
          email: '',
          category: '',
          subject: '',
          message: ''
        });
      } else {
        setError(response.data?.message || 'Failed to submit support ticket. Please try again.');
      }
    } catch (err) {
      console.error('Support ticket error:', err);
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to connect to the backend support server. Please check your network and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const helpTopics = [
    {
      icon: Key,
      title: t('support.topicLogin', 'Login & Registration Help'),
      desc: t('support.topicLoginDesc', 'Troubleshoot OTP verification, password resets, and session issues.'),
      color: 'blue'
    },
    {
      icon: ShieldCheck,
      title: t('support.topicVerification', 'Pharmacy Verification & License Help'),
      desc: t('support.topicVerificationDesc', 'Guidance on Form 20/21 PDF uploads, pharmacist registration, and status checking.'),
      color: 'emerald'
    },
    {
      icon: Search,
      title: t('support.topicSearch', 'Medicine Search & Availability'),
      desc: t('support.topicSearchDesc', 'How to find nearby verified stores, generic alternatives, and hold stock via QR passes.'),
      color: 'indigo'
    },
    {
      icon: Building2,
      title: t('support.topicInventory', 'Inventory & Batch Management'),
      desc: t('support.topicInventoryDesc', 'Adding batches, setting selling prices, FEFO order dispensing, and OCR invoice scanning.'),
      color: 'teal'
    },
    {
      icon: Brain,
      title: t('support.topicAi', 'AI Shortage Prediction & Forecasting'),
      desc: t('support.topicAiDesc', 'Understanding burn rates, supplier lead times, and What-If simulation parameters.'),
      color: 'violet'
    },
    {
      icon: LifeBuoy,
      title: t('support.topicTech', 'Technical Troubleshooting'),
      desc: t('support.topicTechDesc', 'Browser support, clearing cache, and multi-language configuration.'),
      color: 'rose'
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-emerald-500 selection:text-white">
      <PublicNavbar />

      <main className="flex-grow py-12 sm:py-16 bg-slate-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wide">
              {t('support.badge', 'Help & Technical Support')}
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              {t('support.title', 'PharmaPulse Help Center')}
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              {t('support.subtitle', 'Have a question, feedback, or need technical assistance? Our dedicated support team is here to assist you.')}
            </p>
          </div>

          {/* Common Help Topics Grid */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileQuestion className="w-5 h-5 text-emerald-600" />
              <span>{t('support.commonTopics', 'Common Help Guides')}</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {helpTopics.map((topic, idx) => {
                const Icon = topic.icon;
                return (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 card-hover space-y-2.5"
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/80 text-emerald-600 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{topic.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{topic.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contact Support Form Section */}
          <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-200/50 p-6 sm:p-10">
            <div className="text-center space-y-2 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
                <LifeBuoy className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">
                {t('support.formHeading', 'Send Us a Message')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('support.formSub', 'Submit your inquiry directly to our technical operations desk.')}
              </p>
            </div>

            {/* Success State */}
            {successResult ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4 animate-in fade-in duration-200">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-emerald-950">
                    {t('support.successTitle', 'Support Request Received!')}
                  </h3>
                  <p className="text-xs text-emerald-800 mt-1">
                    {t('support.successDesc', 'Thank you for reaching out. Your ticket has been securely recorded on our backend.')}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-emerald-200 inline-block text-left">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    {t('support.ticketIdLabel', 'Support Reference Ticket:')}
                  </p>
                  <p className="text-sm font-extrabold text-emerald-700 font-mono">
                    {successResult.ticket_id}
                  </p>
                </div>

                <p className="text-xs text-emerald-700">
                  {t('support.followupNote', 'Our support engineers will review your request and send updates to')} <strong className="text-emerald-950">{successResult.ticket?.email}</strong>.
                </p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSuccessResult(null)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                  >
                    {t('support.anotherRequestBtn', 'Submit Another Request')}
                  </button>
                </div>
              </div>
            ) : (
              /* Contact Form */
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-xs text-rose-700">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      {t('support.nameLabel', 'Your Full Name')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder={t('support.namePlaceholder', 'e.g. Ramesh Chandra')}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      {t('support.emailLabel', 'Email Address')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder={t('support.emailPlaceholder', 'name@example.com')}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {t('support.categoryLabel', 'Select Issue Category')} <span className="text-rose-500">*</span>
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">{t('support.categorySelectDefault', '-- Choose a Category --')}</option>
                    {categories.map((c, idx) => (
                      <option key={idx} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Subject */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {t('support.subjectLabel', 'Subject')} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder={t('support.subjectPlaceholder', 'Brief summary of your inquiry')}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Problem Description */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {t('support.messageLabel', 'Describe your problem or question')} <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    rows="4"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder={t('support.messagePlaceholder', 'Please describe what happened, including any error messages or pharmacy registration details...')}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-600/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{t('support.submittingBtn', 'Submitting to Backend...')}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>{t('support.submitBtn', 'Submit Support Request')}</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};
