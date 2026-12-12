import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Printer,
  QrCode,
  MessageCircle,
  Users,
  BarChart3,
  PackageCheck,
  LifeBuoy,
  ShieldCheck,
  Check,
  ArrowRight,
  ArrowUp,
  Home as HomeIcon,
  Sparkles,
  Download,
  Code2,
  ChevronDown,
  Smartphone,
  Store,
  Zap,
  ExternalLink,
  PhoneCall,
  X,
  CheckCircle2,
  User,
  Phone,
} from 'lucide-react';
import api from '../services/api';

const FEATURES = [
  {
    icon: Zap,
    title: '3-Click POS & Barcode Billing',
    desc: 'Built-in mobile camera barcode scanner, instant item search, flat discount, and Cash / UPI / Card / Credit split checkout.',
    tone: 'bg-blue-50 text-blue-600 border-blue-100',
  },
  {
    icon: Printer,
    title: 'Bluetooth Thermal Printer Connectivity',
    desc: 'Connect your Bluetooth thermal printer seamlessly from Android or Desktop for crisp, well-aligned instant receipt printing.',
    tone: 'bg-orange-50 text-orange-600 border-orange-100',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp & SMS Digital Bill Links',
    desc: 'Every bill gets a unique, secure digital link. Share instant PDF and printable receipts directly with customers via WhatsApp or SMS in one tap.',
    tone: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  },
  {
    icon: PackageCheck,
    title: 'Product Catalog & Categories',
    desc: 'Organize products by category, track MRP vs Selling Price, auto discount %, SKU barcodes, and billing visibility toggles.',
    tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
  },
  {
    icon: Users,
    title: 'Staff / Cashier Counter Control',
    desc: 'Create separate logins for Cashiers. Staff only see their own counter stats & bills while total store profits stay private.',
    tone: 'bg-purple-50 text-purple-600 border-purple-100',
  },
  {
    icon: BarChart3,
    title: 'Live Sales Dashboard & Reports',
    desc: 'Today vs Yesterday performance, Day / Week / Month / Year trends, UPI vs Cash breakdown, and full reprint history.',
    tone: 'bg-sky-50 text-sky-600 border-sky-100',
  },
  {
    icon: ShieldCheck,
    title: 'Custom Receipt & Signature Branding',
    desc: 'Personalize your Business Header, Tagline, GSTIN, Digital Signature, UPI ID, Footer Thank-You note, and Terms with a live receipt preview.',
    tone: 'bg-teal-50 text-teal-600 border-teal-100',
  },
  {
    icon: LifeBuoy,
    title: 'In-App Support Token Desk',
    desc: 'Store Admins and Staff can raise #TKT support tokens anytime and view live resolution notes directly inside the app.',
    tone: 'bg-rose-50 text-rose-600 border-rose-100',
  },
];

const SHOPS = [
  'Kirana & Supermarkets',
  'Medical & Pharmacy',
  'Garments & Boutiques',
  'Electronics & Mobile',
  'Cafe, Bakery & Sweet Shop',
  'Cosmetics & Gift Store',
  'Hardware & Auto Parts',
  'General Retail Counters',
];

const FAQS = [
  {
    q: 'Kya payment karne ke turant baad login ID aur App mil jayega?',
    a: 'Haan! Jaise hi aapka payment verify hota hai, aapka Store Admin account turant active ho jata hai aur aapko apna Email, Password, Android App Installation Link (APK) aur Web Login link screen par aur email par mil jata hai.',
  },
  {
    q: 'Kya isme Bluetooth Thermal Printer connect ho jata hai?',
    a: 'Bilkul. App smooth Bluetooth Thermal Printer connectivity aur clean receipt layout ke saath aata hai, jisse bill ka design bina bigde crisp slip print hoti hai.',
  },
  {
    q: 'Kya barcode scanner ke liye alag machine leni hogi?',
    a: 'Nahi, isme built-in phone camera barcode scanner hai jisse aap product add karte samay aur billing checkout par turant barcodes scan kar sakte hain.',
  },
  {
    q: 'Kya mere staff/cashier meri poori store revenue dekh payenge?',
    a: 'Nahi. Staff login par sirf unke apne counter ke bills aur Today/Yesterday stats dikhte hain. Store analytics, staff management aur subscription sirf Store Admin ke paas rehta hai.',
  },
];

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

export default function Home() {
  const location = useLocation();
  const [plans, setPlans] = useState([]);
  const [links, setLinks] = useState({ appDownloadUrl: '', adminWebUrl: '' });
  const [contact, setContact] = useState({ whatsappNumber: '', callNumber: '', email: '' });
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Book Demo Modal State
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoForm, setDemoForm] = useState({ name: '', phone: '' });
  const [demoSubmitting, setDemoSubmitting] = useState(false);
  const [demoSuccess, setDemoSuccess] = useState(false);
  const [demoError, setDemoError] = useState('');

  const waDigits = (() => {
    const d = String(contact?.whatsappNumber || '').replace(/\D/g, '');
    if (!d) return '';
    return d.length === 10 ? `91${d}` : d;
  })();
  const whatsappText = encodeURIComponent('Hello, mujhe Billing App ke baare me jaankari aur demo chahiye.');
  const whatsappUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${whatsappText}`
    : `https://wa.me/?text=${whatsappText}`;

  const handleBookDemoSubmit = async (e) => {
    e.preventDefault();
    setDemoError('');
    if (!demoForm.name.trim()) {
      setDemoError('Kripya apna naam enter karein');
      return;
    }
    if (demoForm.phone.replace(/\D/g, '').length < 10) {
      setDemoError('Kripya valid 10-digit mobile / WhatsApp number enter karein');
      return;
    }

    setDemoSubmitting(true);
    try {
      const res = await api.post('/public/book-demo', {
        name: demoForm.name.trim(),
        phone: demoForm.phone.trim(),
      });
      if (res.data?.success) {
        setDemoSuccess(true);
        setDemoForm({ name: '', phone: '' });
      }
    } catch (err) {
      setDemoError(err.response?.data?.error || err.message || 'Demo request submit nahi ho payi');
    } finally {
      setDemoSubmitting(false);
    }
  };

  const scrollToSection = (sectionId) => {
    if (!sectionId || sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      setTimeout(() => scrollToSection(targetId), 120);
    }
  }, [location.hash]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 320);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/public/plans')
      .then((res) => {
        if (!active) return;
        if (res.data?.success) {
          setPlans(res.data.data || []);
          if (res.data.links) setLinks(res.data.links);
          if (res.data.contact) setContact(res.data.contact);
        }
      })
      .catch(() => { })
      .finally(() => {
        if (active) setLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* ==================== NAVBAR ==================== */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollToSection('top')}
            className="flex items-center gap-2.5 shrink-0 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#071b49] to-[#1245a3] text-white flex items-center justify-center shadow-md">
              <Printer className="w-5 h-5 text-[#fb923c]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-slate-900">
                Billing <span className="text-[#f97316]">App</span>
              </span>
              <p className="text-[10px] font-bold text-slate-500 -mt-1">by DigiCoders</p>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-2 text-xs font-bold text-slate-600">
            <button
              type="button"
              onClick={() => scrollToSection('top')}
              className="h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-slate-800 hover:bg-blue-50 hover:text-blue-600 transition-colors"
            >
              <HomeIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="h-9 px-3 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="h-9 px-3 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="h-9 px-3 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="h-9 px-3 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors"
            >
              FAQ
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {links.adminWebUrl && (
              <a
                href={links.adminWebUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span>Store Login</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
            <Link
              to="/buy"
              className="h-10 px-4 sm:px-5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#1d6ff2] hover:from-[#0369a1] hover:to-[#1d4ed8] text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 whitespace-nowrap"
            >
              <span>Buy &amp; Activate</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </div>

        {/* Mobile Quick Scroll Bar */}
        <div className="md:hidden border-t border-slate-100 px-3 py-2 flex items-center gap-1.5 overflow-x-auto text-[11px] font-bold text-slate-600">
          <button
            type="button"
            onClick={() => scrollToSection('top')}
            className="h-8 px-3 rounded-lg bg-slate-100 text-slate-900 inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            <HomeIcon className="w-3 h-3 shrink-0" />
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('features')}
            className="h-8 px-3 rounded-lg hover:bg-slate-100 shrink-0 whitespace-nowrap"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('pricing')}
            className="h-8 px-3 rounded-lg hover:bg-slate-100 shrink-0 whitespace-nowrap"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="h-8 px-3 rounded-lg hover:bg-slate-100 shrink-0 whitespace-nowrap"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('faq')}
            className="h-8 px-3 rounded-lg hover:bg-slate-100 shrink-0 whitespace-nowrap"
          >
            FAQ
          </button>
        </div>
      </header>

      {/* ==================== HERO SECTION ==================== */}
      <section className="relative bg-gradient-to-br from-[#071b49] via-[#0c2d73] to-[#1245a3] text-white overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-blue-100">
              <Sparkles className="w-3.5 h-3.5 text-[#fb923c]" />
              <span>Smart Billing • Better Business</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12]">
              Apne Business ki <span className="text-[#fb923c]">Smart Billing</span>, Digital Receipts &amp; Staff Control — Ek Hi App Me.
            </h1>

            <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-2xl">
              Sirf 3 clicks me bill banayein aur apne business ko online le jaayein — camera se barcode scan karein, WhatsApp/SMS se instant digital receipt link bhejein aur live sales track karein.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => scrollToSection('pricing')}
                className="h-12 px-6 rounded-2xl bg-gradient-to-r from-[#f97316] to-[#fb923c] hover:from-[#ea580c] hover:to-[#f97316] text-white text-sm font-black inline-flex items-center justify-center gap-2 shadow-xl shadow-orange-500/30 whitespace-nowrap cursor-pointer"
              >
                <span>Buy Plan &amp; View Pricing</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setDemoSuccess(false);
                  setDemoError('');
                  setDemoOpen(true);
                }}
                className="h-12 px-6 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap backdrop-blur-xs cursor-pointer"
              >
                <PhoneCall className="w-4 h-4 shrink-0 text-[#fb923c]" />
                <span>Book Demo</span>
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="h-12 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </a>

              {links.appDownloadUrl && (
                <a
                  href={links.appDownloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="h-12 px-5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download APK</span>
                </a>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10 text-xs">
              <div className="space-y-0.5">
                <p className="font-black text-white">3-Click Billing</p>
                <p className="text-blue-200/80 text-[11px]">Fast Online Business Bills</p>
              </div>
              <div className="space-y-0.5">
                <p className="font-black text-white">Camera Scan</p>
                <p className="text-blue-200/80 text-[11px]">Built-in Barcode Scanner</p>
              </div>
              <div className="space-y-0.5">
                <p className="font-black text-white">WhatsApp + SMS</p>
                <p className="text-blue-200/80 text-[11px]">Secure Digital Receipts</p>
              </div>
              <div className="space-y-0.5">
                <p className="font-black text-white">Instant Setup</p>
                <p className="text-blue-200/80 text-[11px]">Auto Email Credentials</p>
              </div>
            </div>
          </div>

          {/* Right Live POS & Receipt Showcase Card */}
          <div className="lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white text-[#0c2d73] flex items-center justify-center font-black">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-white">Apex Mart POS</p>
                    <p className="text-[10px] text-blue-200">Online Digital POS • Live</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold">
                  LIVE RECEIPT
                </span>
              </div>

              <div className="bg-white text-slate-900 rounded-2xl p-4 font-mono text-[11px] space-y-2 shadow-inner">
                <div className="text-center border-b border-dashed border-slate-300 pb-2">
                  <p className="font-black text-xs uppercase">TAX INVOICE</p>
                  <p className="font-bold text-slate-800">APEX SUPER MART</p>
                  <p className="text-[10px] text-slate-500">Bill: INV-2026-1042 • CASH (PAID)</p>
                </div>
                <div className="space-y-1 border-b border-dashed border-slate-300 pb-2 text-[10px]">
                  <div className="flex justify-between">
                    <span>1. Basmati Rice 5kg</span>
                    <span className="font-bold">₹540.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span>2. Amul Butter 500g</span>
                    <span className="font-bold">₹275.00</span>
                  </div>
                </div>
                <div className="flex justify-between font-black text-xs pt-0.5">
                  <span>GRAND TOTAL</span>
                  <span className="text-emerald-700">₹815.00</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
                <div className="bg-white/10 rounded-xl p-2.5 text-center border border-white/10">
                  <Zap className="w-4 h-4 mx-auto mb-1 text-[#fb923c]" />
                  <span>3-Click Bill</span>
                </div>
                <div className="bg-white/10 rounded-xl p-2.5 text-center border border-white/10">
                  <MessageCircle className="w-4 h-4 mx-auto mb-1 text-emerald-300" />
                  <span>WhatsApp Link</span>
                </div>
                <div className="bg-white/10 rounded-xl p-2.5 text-center border border-white/10">
                  <QrCode className="w-4 h-4 mx-auto mb-1 text-sky-300" />
                  <span>Barcode Scan</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FEATURES GRID ==================== */}
      <section id="features" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Everything Your Business Needs
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Powerful Features Built for Fast Counter Billing
          </h2>
          <p className="text-sm text-slate-500">
            Chahe aap single shop owner ho ya multi-counter staff store chalate ho — Billing App har kaam ko simple aur fast banata hai.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-lg transition-shadow space-y-3"
              >
                <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${f.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-black text-slate-900">{f.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== WHO IS IT FOR ==================== */}
      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center space-y-7">
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Har Tarah ke Retail Business ke Liye Best Fit
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Mobile App aur Web Console dono par smoothly chalta hai
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {SHOPS.map((s) => (
              <span
                key={s}
                className="px-4 py-2 rounded-full bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== LIVE PRICING PLANS ==================== */}
      <section id="pricing" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="text-xs font-extrabold uppercase tracking-widest text-orange-600">
            Transparent SaaS Pricing
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Choose Your Plan &amp; Activate Instantly
          </h2>
          <p className="text-sm text-slate-500">
            Plan select karein, online payment complete karein, aur turant apni Store Admin ID, Password &amp; App link email par paayein.
          </p>
        </div>

        {loadingPlans ? (
          <div className="py-12 text-center text-sm text-slate-500 font-medium">
            Loading live subscription plans...
          </div>
        ) : plans.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-xs max-w-lg mx-auto space-y-4">
            <Store className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-black text-slate-900">Plans Will Appear Here</h3>
            <p className="text-xs text-slate-500">
              Super Admin panel me active subscription plans add karte hi woh automatically yahan pricing cards me show honge.
            </p>
            <Link
              to="/buy"
              className="h-10 px-5 rounded-xl bg-blue-600 text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Go to Buy Page</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan) => {
              const pid = plan.id || plan._id;
              const isFree =
                plan.planType === 'FREE_TRIAL' ||
                plan.planType === 'FREE' ||
                Number(plan.price) === 0;
              return (
                <div
                  key={pid}
                  className={`rounded-3xl p-7 flex flex-col justify-between transition-all ${plan.isPopular
                      ? 'bg-gradient-to-b from-[#071b49] to-[#0f3482] text-white shadow-2xl shadow-blue-900/25 border-2 border-[#fb923c]'
                      : 'bg-white text-slate-900 border border-slate-200 shadow-sm'
                    }`}
                >
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-black">{plan.name}</h3>
                        <p className={`text-xs mt-1 ${plan.isPopular ? 'text-blue-200' : 'text-slate-500'}`}>
                          {plan.description || `${formatDuration(plan)} Full Store Access`}
                        </p>
                      </div>
                      {plan.isPopular && (
                        <span className="px-2.5 py-1 rounded-full bg-[#f97316] text-white text-[10px] font-black uppercase shrink-0">
                          Popular
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-black">
                        {isFree ? 'FREE' : `₹${Number(plan.price).toLocaleString('en-IN')}`}
                      </span>
                      <span className={`text-xs font-semibold ${plan.isPopular ? 'text-blue-200' : 'text-slate-500'}`}>
                        / {formatDuration(plan)}
                      </span>
                    </div>

                    <ul className="space-y-2.5 text-xs pt-2 border-t border-current/10">
                      <li className="flex items-center gap-2">
                        <Check className={`w-4 h-4 shrink-0 ${plan.isPopular ? 'text-[#fb923c]' : 'text-emerald-600'}`} />
                        <span>
                          {plan.freeSmsQuota > 0 ? `${plan.freeSmsQuota} Free SMS Credits` : 'SMS Support Ready'}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className={`w-4 h-4 shrink-0 ${plan.isPopular ? 'text-[#fb923c]' : 'text-emerald-600'}`} />
                        <span>
                          {plan.freeWhatsAppQuota > 0
                            ? `${plan.freeWhatsAppQuota} Free WhatsApp Credits`
                            : 'WhatsApp Bill Share Ready'}
                        </span>
                      </li>
                      {(plan.features || []).slice(0, 5).map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Check className={`w-4 h-4 shrink-0 ${plan.isPopular ? 'text-[#fb923c]' : 'text-emerald-600'}`} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to={`/buy?plan=${pid}`}
                    className={`mt-7 w-full h-12 px-5 rounded-2xl text-xs font-black inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all ${plan.isPopular
                        ? 'bg-gradient-to-r from-[#f97316] to-[#fb923c] hover:from-[#ea580c] hover:to-[#f97316] text-white shadow-lg shadow-orange-500/30'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                  >
                    <span>{isFree ? 'Activate Free Trial' : 'Buy & Activate Now'}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ==================== HOW ACTIVATION WORKS ==================== */}
      <section id="how-it-works" className="scroll-mt-24 bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#fb923c]">
              100% Automated Onboarding
            </span>
            <h2 className="text-2xl sm:text-3xl font-black">3 Steps Me Apna Business Live Karein</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-3">
              <span className="w-9 h-9 rounded-xl bg-[#f97316] text-white font-black text-sm flex items-center justify-center">
                1
              </span>
              <h3 className="text-base font-black">Store Details &amp; Plan Chunein</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Buy page par apni shop ka naam, email aur admin password dalein aur pasandida plan select karein.
              </p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-3">
              <span className="w-9 h-9 rounded-xl bg-blue-600 text-white font-black text-sm flex items-center justify-center">
                2
              </span>
              <h3 className="text-base font-black">Secure Razorpay Payment</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                UPI, Card ya NetBanking ke through instant verified payment complete karein.
              </p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-3">
              <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-black text-sm flex items-center justify-center">
                3
              </span>
              <h3 className="text-base font-black">Email + App Link Turant Paayein</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Success hote hi aapko Email, Password aur Android App APK installation link email kar diya jata hai.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FAQ ==================== */}
      <section id="faq" className="scroll-mt-24 max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 text-sm font-bold text-slate-900"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''
                    }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-bold text-slate-700">
            <Smartphone className="w-4 h-4 text-blue-600" />
            <span>Billing App • Smart POS Platform</span>
          </div>
          <p className="inline-flex items-center gap-1.5 font-medium">
            <Code2 className="w-4 h-4 text-[#f97316]" />
            <span>
              Powered by <strong className="text-slate-800">DigiCoders</strong>
            </span>
          </p>
        </div>
      </footer>

      {/* Floating WhatsApp Direct Redirect Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        className={`fixed right-5 z-40 h-12 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xl shadow-emerald-600/30 inline-flex items-center gap-2 transition-all ${
          showScrollTop ? 'bottom-20' : 'bottom-5'
        }`}
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span>WhatsApp Us</span>
      </a>

      {/* Floating Scroll to Top / Home Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => scrollToSection('top')}
          aria-label="Scroll to top"
          className="fixed bottom-5 right-5 z-40 h-11 px-4 rounded-full bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold shadow-xl inline-flex items-center gap-1.5 transition-all"
        >
          <ArrowUp className="w-4 h-4 shrink-0" />
          <span>Home</span>
        </button>
      )}

      {/* Book Demo Modal */}
      {demoOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <PhoneCall className="w-5 h-5 text-[#f97316]" />
                  <span>Book a Live Demo</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Apna naam aur mobile number dalein — hamari team aapko free live walkthrough degi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {demoSuccess ? (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-black text-emerald-950">Demo Request Submitted!</h4>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Thank you! Aapka naam aur number save ho gaya hai. Hamari team jald hi aapse call / WhatsApp par connect karegi.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Chat on WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setDemoOpen(false)}
                    className="h-9 px-4 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookDemoSubmit} className="space-y-3.5">
                {demoError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                    {demoError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={demoForm.name}
                      onChange={(e) => setDemoForm({ ...demoForm, name: e.target.value })}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mobile / WhatsApp Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      maxLength={13}
                      value={demoForm.phone}
                      onChange={(e) => setDemoForm({ ...demoForm, phone: e.target.value })}
                      placeholder="e.g. 9876543210"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={demoSubmitting}
                  className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#1d6ff2] hover:from-[#0369a1] hover:to-[#1d4ed8] text-white text-xs font-black shadow-lg shadow-blue-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {demoSubmitting ? 'Submitting...' : 'Confirm Demo Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
