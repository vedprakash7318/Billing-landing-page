import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams, useParams } from 'react-router-dom';
import {
  Home as HomeIcon,
  Store,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Download,
  ExternalLink,
  Copy,
  Check,
  AlertCircle,
  CreditCard,
  RefreshCw,
  Code2,
  MapPin,
  FileText,
} from 'lucide-react';
import api from '../services/api';

function formatDuration(plan) {
  if (!plan) return '';
  const v = Number(plan.durationValue) || 1;
  switch (plan.durationType) {
    case 'MINUTES':
      return `${v} Min${v > 1 ? 's' : ''}`;
    case 'DAILY':
      return `${v} Day${v > 1 ? 's' : ''}`;
    case 'WEEKLY':
      return `${v} Week${v > 1 ? 's' : ''}`;
    case 'MONTHLY':
      return `${v} Month${v > 1 ? 's' : ''}`;
    case 'YEARLY':
      return `${v} Year${v > 1 ? 's' : ''}`;
    case 'CUSTOM_DAYS':
      return `${v} Days`;
    case 'LIFETIME':
      return 'Lifetime';
    default:
      return `${v} Month`;
  }
}

export default function BuyPage() {
  const [searchParams] = useSearchParams();
  const { planId: paramPlanId } = useParams();

  const [plans, setPlans] = useState([]);
  const [links, setLinks] = useState({ appDownloadUrl: '', adminWebUrl: '' });
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState(paramPlanId || searchParams.get('plan') || '');

  // Store & Admin form fields
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [city, setCity] = useState('');
  const [gstin, setGstin] = useState('');
  const [enableAutoPay, setEnableAutoPay] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activatedData, setActivatedData] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const lastFailureRef = useRef('');

  useEffect(() => {
    let active = true;
    api
      .get('/public/plans')
      .then((res) => {
        if (!active) return;
        if (res.data?.success) {
          const list = res.data.data || [];
          setPlans(list);
          if (res.data.links) setLinks(res.data.links);
          if (list.length > 0) {
            const preferred = paramPlanId || searchParams.get('plan');
            const found = list.find((p) => (p.id || p._id) === preferred);
            setSelectedPlanId(found ? found.id || found._id : list[0].id || list[0]._id);
          }
        }
      })
      .catch(() => setError('Unable to load subscription plans from server. Please refresh.'))
      .finally(() => {
        if (active) setLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, [paramPlanId, searchParams]);

  const selectedPlan = plans.find((p) => (p.id || p._id) === selectedPlanId) || null;
  const isFreePlan =
    selectedPlan &&
    (selectedPlan.planType === 'FREE_TRIAL' ||
      selectedPlan.planType === 'FREE' ||
      Number(selectedPlan.price) <= 0);

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let pwd = '';
    for (let i = 0; i < 8; i++) {
      pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    setPassword(pwd);
    setShowPassword(true);
  };

  const handleCopy = (label, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedPlanId) {
      setError('Please select a subscription plan first.');
      return;
    }

    const wantsAutoPay = Boolean(!isFreePlan && selectedPlan?.durationType !== 'LIFETIME' && enableAutoPay);
    const cleanPayload = {
      businessName: businessName.trim(),
      ownerName: ownerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      city: city.trim(),
      gstin: gstin.trim(),
      planId: selectedPlanId,
      enableAutoPay: wantsAutoPay,
    };

    setSubmitting(true);
    try {
      const orderRes = await api.post('/public/purchase/create-order', cleanPayload);
      if (!orderRes.data?.success) {
        throw new Error(orderRes.data?.error || 'Could not initialize order');
      }

      if (orderRes.data.isFreePlan) {
        const freeRes = await api.post('/public/purchase/activate-free', cleanPayload);
        if (!freeRes.data?.success) {
          throw new Error(freeRes.data?.error || 'Free plan activation failed');
        }
        setActivatedData(freeRes.data.data);
        return;
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay payment gateway failed to load. Please refresh and try again.');
      }

      const { mode, orderId, subscriptionId, amount, currency, keyId } = orderRes.data;
      const isSubMode = mode === 'SUBSCRIPTION' && Boolean(subscriptionId);
      let handlerInvoked = false;
      lastFailureRef.current = '';
      const options = {
        key: keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount,
        currency: currency || 'INR',
        name: 'Billing App • DigiCoders',
        description: isSubMode
          ? `${selectedPlan?.name || 'Store Plan'} + UPI AutoPay (${cleanPayload.businessName})`
          : `${selectedPlan?.name || 'Store Plan'} (${cleanPayload.businessName})`,
        ...(isSubMode ? { subscription_id: subscriptionId } : { order_id: orderId }),
        prefill: {
          name: cleanPayload.ownerName,
          email: cleanPayload.email,
          contact: cleanPayload.phone.replace(/\D/g, '').slice(-10),
        },
        theme: { color: '#0c2d73' },
        handler: async (response) => {
          handlerInvoked = true;
          lastFailureRef.current = '';
          try {
            setSubmitting(true);
            const verifyRes = await api.post(
              '/public/purchase/verify-and-activate',
              {
                ...cleanPayload,
                razorpay_order_id: response.razorpay_order_id || orderId || '',
                razorpay_subscription_id: response.razorpay_subscription_id || subscriptionId || '',
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              { timeout: 60000 }
            );
            if (verifyRes.data?.pending || verifyRes.data?.status === 'PENDING') {
              setError(verifyRes.data.message || 'Payment bank se confirm ho raha hai. Kuch seconds me aapka account activate ho jayega.');
              return;
            }
            if (verifyRes.data?.success) {
              setActivatedData(verifyRes.data.data);
            } else {
              throw new Error(verifyRes.data?.error || 'Payment verification failed');
            }
          } catch (verErr) {
            setError(verErr.response?.data?.error || verErr.message || 'Verification failed');
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            if (handlerInvoked) return;
            await new Promise((r) => setTimeout(r, 1500));
            if (handlerInvoked) return;
            if (lastFailureRef.current) {
              setError(lastFailureRef.current);
              lastFailureRef.current = '';
            }
            setSubmitting(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        lastFailureRef.current = resp?.error?.description || 'Payment failed. Please try again.';
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Unable to process purchase');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <HomeIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Home</span>
          </Link>

          <Link to="/" className="flex items-center gap-1.5 font-black text-base">
            <span className="text-slate-900">Billing</span>
            <span className="text-[#f97316]">App</span>
          </Link>

          <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full hidden sm:inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Instant Store Activation</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {activatedData ? (
          /* ==================== ACTIVATION SUCCESS SCREEN ==================== */
          <div className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200 shadow-xl space-y-6">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                Store Activated Successfully!
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                <strong>{activatedData.businessName}</strong> is now live on{' '}
                <strong>{activatedData.planName}</strong>
                {activatedData.endDate
                  ? ` (Valid until ${new Date(activatedData.endDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })})`
                  : ''}
                .
              </p>
              {activatedData.autoPayEnabled && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>UPI AutoPay Active • Automatic Renewal Before Expiry</span>
                </div>
              )}
            </div>

            {/* Email Status Banner */}
            <div
              className={`p-4 rounded-2xl border text-xs font-semibold flex items-start gap-2.5 ${
                activatedData.emailSent
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <Mail className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {activatedData.emailSent
                  ? `Your login Email, Password, and App Installation Link have been sent to ${activatedData.email}. Please check your Inbox / Spam folder.`
                  : `Store account is active! Email delivery is currently pending (${activatedData.emailReason || 'SMTP not configured on server'}), so please save your credentials below.`}
              </span>
            </div>

            {/* Admin Credentials Card */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                Your Store Admin Login Credentials
              </p>

              <div className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Admin Email</p>
                  <p className="text-sm font-black text-slate-900 truncate">{activatedData.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('email', activatedData.email)}
                  className="h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copiedKey === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'email' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Admin Password</p>
                  <p className="text-sm font-black font-mono text-slate-900 truncate">
                    {activatedData.password}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('password', activatedData.password)}
                  className="h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copiedKey === 'password' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'password' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {activatedData.paymentRef && (
                <p className="text-[11px] text-slate-500">
                  Transaction Ref: <span className="font-mono font-bold text-slate-700">{activatedData.paymentRef}</span>
                </p>
              )}
            </div>

            {/* App Installation & Web Login Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {(activatedData.links?.appDownloadUrl || links.appDownloadUrl) && (
                <a
                  href={activatedData.links?.appDownloadUrl || links.appDownloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 h-12 px-5 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#1d6ff2] hover:from-[#0369a1] hover:to-[#1d4ed8] text-white text-xs font-black inline-flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download &amp; Install Android App</span>
                </a>
              )}

              {(activatedData.links?.adminWebUrl || links.adminWebUrl) && (
                <a
                  href={activatedData.links?.adminWebUrl || links.adminWebUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 h-12 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Open Web Admin Login</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
              )}
            </div>
          </div>
        ) : (
          /* ==================== BUY & ONBOARDING CHECKOUT FORM ==================== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Store Details & Admin Credentials */}
            <form
              onSubmit={handleCheckout}
              className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-5"
            >
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Activate Your Billing Store
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your store details &amp; choose your Admin login credentials. Successful payment ke baad ye credentials + Android App link aapko email ho jayenge.
                </p>
              </div>

              {error && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-semibold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Business / Shop Name *
                  </label>
                  <div className="relative">
                    <Store className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Apex Mart"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full h-11 pl-10 pr-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Owner Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="w-full h-11 pl-10 pr-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Admin Login &amp; Delivery Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="owner@myshop.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 pl-10 pr-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 pl-10 pr-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Create Admin Password * (Min 4 characters)
                  </label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Auto Generate</span>
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={4}
                    placeholder="Choose your Store Admin password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 pl-10 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="p-1.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    City (Optional)
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. Lucknow"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 pl-10 pr-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    GSTIN (Optional)
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. 09AAACH7409R1ZZ"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      className="w-full h-11 pl-10 pr-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold uppercase text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {!isFreePlan && selectedPlan && selectedPlan.durationType !== 'LIFETIME' && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <RefreshCw className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-black text-slate-900">
                          Purchase karte hi UPI AutoPay ON karein
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {enableAutoPay
                            ? 'Ek hi payment me aapka store activate hoga aur AutoPay ON ho jayega — plan expire hone se pehle automatically renew hoga.'
                            : 'One-Time Payment: Sirf abhi ka plan activate hoga (auto-renewal OFF rahega).'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-emerald-200/90 shrink-0 self-start sm:self-center">
                      <button
                        type="button"
                        onClick={() => setEnableAutoPay(true)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-black transition-all ${
                          enableAutoPay ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        AutoPay ON
                      </button>
                      <button
                        type="button"
                        onClick={() => setEnableAutoPay(false)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-black transition-all ${
                          !enableAutoPay ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        One-Time
                      </button>
                    </div>
                  </div>
                  {enableAutoPay && Number(selectedPlan.price) > 15000 && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 leading-relaxed">
                      <strong>RBI Note:</strong> ₹15,000 se upar AutoPay debit ke waqt UPI app me PIN confirm karna pad sakta hai.
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || loadingPlans || !selectedPlan}
                className="w-full h-12 px-6 rounded-2xl bg-gradient-to-r from-[#0284c7] via-[#1d6ff2] to-[#0ea5e9] hover:from-[#0369a1] hover:to-[#0284c7] text-white text-sm font-black shadow-lg shadow-blue-600/25 inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4 shrink-0" />
                <span>
                  {submitting
                    ? 'Processing...'
                    : !selectedPlan
                      ? 'No Active Plan Available'
                      : isFreePlan
                        ? `Activate ${selectedPlan.name} (Free)`
                        : enableAutoPay && selectedPlan.durationType !== 'LIFETIME'
                          ? `Pay ₹${Number(selectedPlan.price).toLocaleString('en-IN')} & Enable AutoPay`
                          : `Pay ₹${Number(selectedPlan.price).toLocaleString('en-IN')} & Activate Store`}
                </span>
              </button>
            </form>

            {/* Right: Plan Selector & Summary */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
                <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100">
                  Select Subscription Plan
                </h2>

                {loadingPlans ? (
                  <p className="text-xs text-slate-500 py-4">Loading plans...</p>
                ) : plans.length === 0 ? (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800">
                    Abhi Super Admin ne koi active plan publish nahi kiya hai. Pehle Super Admin panel me ek Plan create karein.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {plans.map((p) => {
                      const pid = p.id || p._id;
                      const selected = pid === selectedPlanId;
                      const free = p.planType === 'FREE_TRIAL' || p.planType === 'FREE' || Number(p.price) <= 0;
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => setSelectedPlanId(pid)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                            selected
                              ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/15'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-black text-slate-900">{p.name}</p>
                            <p className="text-[11px] text-slate-500">{formatDuration(p)} Validity</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-base font-black text-slate-900">
                              {free ? 'FREE' : `₹${Number(p.price).toLocaleString('en-IN')}`}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedPlan && (
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">SMS Credits</span>
                      <span className="font-bold text-slate-800">{selectedPlan.freeSmsQuota || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">WhatsApp Credits</span>
                      <span className="font-bold text-slate-800">{selectedPlan.freeWhatsAppQuota || 0}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-black text-slate-900">
                      <span>Total Payable</span>
                      <span>
                        {isFreePlan ? '₹0' : `₹${Number(selectedPlan.price).toLocaleString('en-IN')}`}
                      </span>
                    </div>
                    {!isFreePlan && Number(selectedPlan.price) > 15000 && (
                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 leading-relaxed">
                        <strong>Note:</strong> UPI apps have transaction limits per payment; for orders above ₹15,000, NetBanking / Card / UPI PIN confirmation may be required.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="py-5 text-center text-xs text-slate-500">
        <p className="inline-flex items-center gap-1.5">
          <Code2 className="w-4 h-4 text-[#f97316]" />
          <span>
            Powered by <strong className="text-slate-700">DigiCoders</strong>
          </span>
        </p>
      </footer>
    </div>
  );
}
