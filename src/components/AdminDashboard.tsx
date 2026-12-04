import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Database,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquareQuote,
  Plus,
  Save,
  Scissors,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useSalon } from '../context/SalonContext';
import { GALLERY_CATEGORIES, SERVICE_CATEGORIES } from '../data/seedData';
import { BOOTSTRAP_ADMIN_EMAIL, firebaseProjectInfo } from '../lib/firebase';
import {
  createGalleryItem,
  createService,
  createTestimonial,
  deleteGalleryItem,
  deleteInquiry,
  deleteService,
  deleteTestimonial,
  saveSalonSettings,
  seedInitialDatabase,
  updateGalleryItem,
  updateInquiryStatus,
  updateService,
  updateTestimonial,
  uploadGalleryImageFile,
  type GalleryInput,
  type ServiceInput,
  type TestimonialInput,
} from '../lib/salonService';
import { buildAdminReplyWhatsAppUrl } from '../lib/whatsapp';
import {
  FIELD_LIMITS,
  type AppointmentInquiry,
  type GalleryAspectRatio,
  type GalleryCategory,
  type GalleryItem,
  type InquiryStatus,
  type SalonSettings,
  type ServiceCategory,
  type ServiceItem,
  type TestimonialItem,
} from '../types';

type AdminTab =
  | 'overview'
  | 'services'
  | 'gallery'
  | 'testimonials'
  | 'inquiries'
  | 'settings';

interface AdminDashboardProps {
  onBackToSite: () => void;
}

const EMPTY_SERVICE: ServiceInput = {
  title: '',
  category: 'MAKEUP',
  description: '',
  priceLabel: '',
  duration: '',
  imageUrl: '',
  featured: false,
  isActive: true,
  sortOrder: 40,
};

const EMPTY_GALLERY: GalleryInput = {
  title: '',
  category: 'Bridal',
  caption: '',
  imageUrl: '',
  beforeImageUrl: '',
  isBeforeAfter: false,
  isDemo: false,
  isPublished: true,
  aspectRatio: 'portrait',
  sortOrder: 10,
};

const EMPTY_TESTIMONIAL: TestimonialInput = {
  clientName: '',
  serviceName: 'Bridal Makeup',
  quote: '',
  rating: 5,
  isDemo: false,
  isPublished: true,
};

const INQUIRY_STATUSES: InquiryStatus[] = [
  'new',
  'contacted',
  'confirmed',
  'completed',
  'cancelled',
];

function formatError(err: unknown): string {
  if (!(err instanceof Error)) return 'Operation failed. Please try again.';
  try {
    const parsed = JSON.parse(err.message) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch {
    // Plain error message
  }
  return err.message;
}

function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
    const fn = (ts as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') {
      return fn.call(ts).toLocaleString('en-PK', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }
  return '—';
}

export function AdminDashboard({ onBackToSite }: AdminDashboardProps) {
  const {
    user,
    authReady,
    isAdmin,
    isFirebaseAdmin,
    isBootstrapAdmin,
    adminPortalUser,
    adminPortalMode,
    authError,
    refreshAdminPortalStatus,
    loginAdminPortal,
    claimAdminPortal,
    loginWithGoogle,
    logout,
    adminServices,
    adminGallery,
    adminTestimonials,
    inquiries,
    settings,
    isDatabaseSeeded,
  } = useSalon();

  const [portalUsername, setPortalUsername] = useState('');
  const [portalPassword, setPortalPassword] = useState('');
  const [portalConfirmPassword, setPortalConfirmPassword] = useState('');
  const [showPortalPassword, setShowPortalPassword] = useState(false);
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [seeding, setSeeding] = useState(false);
  const [seedBannerDismissed, setSeedBannerDismissed] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      void refreshAdminPortalStatus();
    }
  }, [isAdmin, refreshAdminPortalStatus]);

  const handlePortalAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPortalError(null);
    const cleanUser = portalUsername.trim();
    if (!/^[a-zA-Z0-9._-]{3,48}$/.test(cleanUser)) {
      setPortalError('Enter a valid username (3–48 letters, numbers, ., _, or -).');
      return;
    }
    if (adminPortalMode === 'unclaimed') {
      if (portalPassword.length < 6) {
        setPortalError('Password must be at least 6 characters.');
        return;
      }
      if (portalPassword !== portalConfirmPassword) {
        setPortalError('Passwords do not match.');
        return;
      }
      setPortalBusy(true);
      try {
        const res = await claimAdminPortal(cleanUser, portalPassword);
        if (!res.ok && res.error) setPortalError(res.error);
      } finally {
        setPortalBusy(false);
      }
      return;
    }
    if (!portalPassword) {
      setPortalError('Please enter your admin password.');
      return;
    }
    setPortalBusy(true);
    try {
      const res = await loginAdminPortal(cleanUser, portalPassword);
      if (!res.ok && res.error) setPortalError(res.error);
    } finally {
      setPortalBusy(false);
    }
  };

  // Confirm delete dialog (never use window.confirm)
  const [pendingDelete, setPendingDelete] = useState<{
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Services management state
  const [svcFilter, setSvcFilter] = useState<'ALL' | ServiceCategory>('ALL');
  const [svcSearch, setSvcSearch] = useState('');
  const [inlinePrices, setInlinePrices] = useState<Record<string, string>>({});
  const [savingPriceId, setSavingPriceId] = useState<string | null>(null);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [svcModalOpen, setSvcModalOpen] = useState(false);
  const [svcForm, setSvcForm] = useState<ServiceInput>(EMPTY_SERVICE);
  const [savingSvc, setSavingSvc] = useState(false);

  // Gallery management state
  const [galModalOpen, setGalModalOpen] = useState(false);
  const [editingGallery, setEditingGallery] = useState<GalleryItem | null>(null);
  const [galForm, setGalForm] = useState<GalleryInput>(EMPTY_GALLERY);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [savingGal, setSavingGal] = useState(false);

  // Testimonials management state
  const [revModalOpen, setRevModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<TestimonialItem | null>(null);
  const [revForm, setRevForm] = useState<TestimonialInput>(EMPTY_TESTIMONIAL);
  const [savingRev, setSavingRev] = useState(false);

  // Inquiries management state
  const [inqFilter, setInqFilter] = useState<'all' | InquiryStatus>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<SalonSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showSuccess = (text: string) => setToast({ kind: 'success', text });
  const showError = (text: string) => setToast({ kind: 'error', text });

  const filteredServices = useMemo(() => {
    const q = svcSearch.trim().toLowerCase();
    return adminServices.filter((s) => {
      const catOk = svcFilter === 'ALL' || s.category === svcFilter;
      const qOk = !q || s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [adminServices, svcFilter, svcSearch]);

  const filteredInquiries = useMemo(() => {
    if (inqFilter === 'all') return inquiries;
    return inquiries.filter((i) => i.status === inqFilter);
  }, [inquiries, inqFilter]);

  const pricedServicesCount = useMemo(
    () => adminServices.filter((s) => s.priceLabel.trim().length > 0).length,
    [adminServices],
  );
  const newInquiriesCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new').length,
    [inquiries],
  );

  // Handlers
  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      const res = await seedInitialDatabase();
      const totalCreated =
        res.createdServices +
        res.createdGallery +
        res.createdTestimonials +
        (res.createdSettings ? 1 : 0);
      if (totalCreated === 0) {
        showSuccess('Your Firestore database already has all default salon items saved.');
      } else {
        showSuccess(
          `Saved ${res.createdServices} services, ${res.createdGallery} photos, and ${res.createdTestimonials} reviews to Firestore${res.skippedCount > 0 ? ` (${res.skippedCount} existing kept safe)` : ''}.`,
        );
      }
      setSeedBannerDismissed(true);
    } catch (err) {
      showError(formatError(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await pendingDelete.onConfirm();
      showSuccess(`Deleted ${pendingDelete.label}.`);
      setPendingDelete(null);
    } catch (err) {
      showError(formatError(err));
    } finally {
      setDeleting(false);
    }
  };

  // Service handlers
  const openNewService = () => {
    setEditingService(null);
    setSvcForm({ ...EMPTY_SERVICE, sortOrder: adminServices.length + 1 });
    setSvcModalOpen(true);
  };

  const openEditService = (svc: ServiceItem) => {
    setEditingService(svc);
    setSvcForm({
      title: svc.title,
      category: svc.category,
      description: svc.description,
      priceLabel: svc.priceLabel,
      duration: svc.duration,
      imageUrl: svc.imageUrl,
      featured: svc.featured,
      isActive: svc.isActive,
      sortOrder: svc.sortOrder,
    });
    setSvcModalOpen(true);
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSvc(true);
    try {
      if (editingService) {
        await updateService(editingService.id, svcForm, editingService);
        showSuccess(`Updated "${svcForm.title}".`);
      } else {
        await createService(svcForm);
        showSuccess(`Added "${svcForm.title}".`);
      }
      setSvcModalOpen(false);
    } catch (err) {
      showError(formatError(err));
    } finally {
      setSavingSvc(false);
    }
  };

  const handleQuickSavePrice = async (svc: ServiceItem) => {
    const nextPrice = inlinePrices[svc.id] ?? svc.priceLabel;
    setSavingPriceId(svc.id);
    try {
      await updateService(svc.id, { priceLabel: nextPrice }, svc);
      showSuccess(
        nextPrice.trim()
          ? `Price updated for ${svc.title}: ${nextPrice.trim()}`
          : `Cleared price for ${svc.title} (now "Price on inquiry")`,
      );
    } catch (err) {
      showError(formatError(err));
    } finally {
      setSavingPriceId(null);
    }
  };

  // Gallery handlers
  const openNewGallery = () => {
    setEditingGallery(null);
    setGalForm({ ...EMPTY_GALLERY, sortOrder: adminGallery.length + 1 });
    setGalModalOpen(true);
  };

  const openEditGallery = (item: GalleryItem) => {
    setEditingGallery(item);
    setGalForm({
      title: item.title,
      category: item.category,
      caption: item.caption,
      imageUrl: item.imageUrl,
      beforeImageUrl: item.beforeImageUrl,
      isBeforeAfter: item.isBeforeAfter,
      isDemo: item.isDemo,
      isPublished: item.isPublished,
      aspectRatio: item.aspectRatio,
      sortOrder: item.sortOrder,
    });
    setGalModalOpen(true);
  };

  const handleGalleryFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'main' | 'before',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === 'main') setUploadingMain(true);
    else setUploadingBefore(true);

    try {
      const url = await uploadGalleryImageFile(file);
      setGalForm((prev) => ({
        ...prev,
        ...(target === 'main'
          ? { imageUrl: url, isDemo: false }
          : { beforeImageUrl: url, isBeforeAfter: true }),
      }));
      showSuccess('Photo uploaded to Firebase Storage.');
    } catch (err) {
      showError(
        `Storage upload unavailable (${formatError(err)}). Enable Firebase Storage rules in your console or paste an https:// image URL below.`,
      );
    } finally {
      if (target === 'main') setUploadingMain(false);
      else setUploadingBefore(false);
      e.target.value = '';
    }
  };

  const handleSaveGallery = async (e: FormEvent) => {
    e.preventDefault();
    setSavingGal(true);
    try {
      if (editingGallery) {
        await updateGalleryItem(editingGallery.id, galForm, editingGallery);
        showSuccess(`Updated gallery item "${galForm.title}".`);
      } else {
        await createGalleryItem(galForm);
        showSuccess(`Published "${galForm.title}" to gallery.`);
      }
      setGalModalOpen(false);
    } catch (err) {
      showError(formatError(err));
    } finally {
      setSavingGal(false);
    }
  };

  // Testimonial handlers
  const openNewReview = () => {
    setEditingReview(null);
    setRevForm(EMPTY_TESTIMONIAL);
    setRevModalOpen(true);
  };

  const openEditReview = (rev: TestimonialItem) => {
    setEditingReview(rev);
    setRevForm({
      clientName: rev.clientName,
      serviceName: rev.serviceName,
      quote: rev.quote,
      rating: rev.rating,
      isDemo: rev.isDemo,
      isPublished: rev.isPublished,
    });
    setRevModalOpen(true);
  };

  const handleSaveReview = async (e: FormEvent) => {
    e.preventDefault();
    setSavingRev(true);
    try {
      if (editingReview) {
        await updateTestimonial(editingReview.id, revForm, editingReview);
        showSuccess(`Updated review from ${revForm.clientName}.`);
      } else {
        await createTestimonial(revForm);
        showSuccess(`Added review from ${revForm.clientName}.`);
      }
      setRevModalOpen(false);
    } catch (err) {
      showError(formatError(err));
    } finally {
      setSavingRev(false);
    }
  };

  // Inquiry handlers
  const handleStatusChange = async (inq: AppointmentInquiry, status: InquiryStatus) => {
    try {
      await updateInquiryStatus(inq.id, status, inq.notes, inq);
      showSuccess(`Updated ${inq.clientName}'s inquiry to "${status}".`);
    } catch (err) {
      showError(formatError(err));
    }
  };

  const handleSaveInquiryNote = async (inq: AppointmentInquiry) => {
    try {
      await updateInquiryStatus(inq.id, inq.status, noteDraft, inq);
      setEditingNoteId(null);
      showSuccess('Saved inquiry notes.');
    } catch (err) {
      showError(formatError(err));
    }
  };

  // Settings handler
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveSalonSettings(settingsForm);
      showSuccess('Salon settings saved and synced live.');
    } catch (err) {
      showError(formatError(err));
    } finally {
      setSavingSettings(false);
    }
  };

  const inputCls =
    'w-full min-h-[42px] bg-white/95 border border-[#F5A2BC]/65 rounded-lg px-3.5 text-sm text-[#391725] placeholder:text-[#825A6A]/65 focus:border-[#E83E75] focus:ring-2 focus:ring-[#E83E75]/15 focus:outline-none transition-colors';
  const textareaCls =
    'w-full bg-white/95 border border-[#F5A2BC]/65 rounded-lg px-3.5 py-2.5 text-sm text-[#391725] placeholder:text-[#825A6A]/65 focus:border-[#E83E75] focus:ring-2 focus:ring-[#E83E75]/15 focus:outline-none transition-colors';
  const labelCls = 'block font-subheading text-xs font-bold text-[#391725] mb-1.5';
  const checkboxCls = 'h-4 w-4 accent-[#E83E75] rounded cursor-pointer';

  // --- AUTHENTICATION GATE ---
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FFF7F4] text-[#391725] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <span className="noor-icon-squircle h-12 w-12 inline-flex items-center justify-center text-[#E83E75]">
            <Lock className="h-5 w-5" />
          </span>
          <p className="font-subheading text-xs uppercase tracking-[0.16em] text-[#825A6A]">
            Checking admin session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FFF7F4] text-[#391725] flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[460px] w-[460px] rounded-full blur-[120px] opacity-60 bg-[radial-gradient(circle,#F5A2BC_0%,#FCE1E8_52%,#E9BFA2_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 h-[340px] w-[340px] rounded-full blur-[110px] opacity-45 bg-[radial-gradient(circle,#E9BFA2_0%,#FCE1E8_65%,transparent_100%)]"
        />

        <div className="relative z-10 w-full max-w-md noor-glass rounded-2xl p-8 sm:p-10 overflow-hidden">
          <div className="h-0.5 w-full noor-gradient-line absolute top-0 left-0" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3 mb-6">
            <span className="inline-flex items-center gap-2.5 font-subheading text-xs font-bold tracking-[0.16em] uppercase text-[#E83E75]">
              <span className="noor-icon-squircle-accent h-9 w-9 inline-flex items-center justify-center text-white shrink-0">
                <Lock className="h-4 w-4" />
              </span>
              <span>Admin Studio</span>
            </span>
            <button
              type="button"
              onClick={onBackToSite}
              className="font-subheading text-xs font-bold text-[#5C3847] hover:text-[#E83E75] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to site</span>
            </button>
          </div>

          <h1 className="heading-extrabold text-3xl text-[#391725] mb-2">
            {adminPortalMode === 'unclaimed' ? 'Set Up Admin Login' : 'Admin Portal'}
          </h1>

          {user && (
            <p className="text-xs leading-[1.6] text-[#825A6A] mb-4">
              Signed in as <strong className="text-[#391725]">{user.email}</strong> (standard
              member). Enter your server-verified administrator credentials below or switch to{' '}
              {BOOTSTRAP_ADMIN_EMAIL}.
            </p>
          )}

          {!user && (
            <p className="text-sm leading-[1.65] text-[#5C3847] mb-5">
              {adminPortalMode === 'unclaimed'
                ? 'Choose your initial admin username and password for this preview, or set ADMIN_USERNAME and ADMIN_PASSWORD in Settings → Secrets.'
                : 'Sign in with your administrator username and password, or continue with your verified Google owner account.'}
            </p>
          )}

          <form onSubmit={handlePortalAuthSubmit} noValidate className="space-y-3.5 mb-5">
            <div>
              <label
                htmlFor="dash-admin-user"
                className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
              >
                Admin Username
              </label>
              <div className="relative">
                <UserIcon className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="dash-admin-user"
                  type="text"
                  required
                  minLength={3}
                  maxLength={48}
                  autoComplete="username"
                  value={portalUsername}
                  onChange={(e) => setPortalUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full min-h-[44px] bg-white/95 border border-[#F5A2BC]/65 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="dash-admin-pass"
                className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
              >
                {adminPortalMode === 'unclaimed' ? 'Create Admin Password' : 'Admin Password'}
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="dash-admin-pass"
                  type={showPortalPassword ? 'text' : 'password'}
                  required
                  minLength={adminPortalMode === 'unclaimed' ? 6 : 1}
                  maxLength={128}
                  autoComplete={
                    adminPortalMode === 'unclaimed' ? 'new-password' : 'current-password'
                  }
                  value={portalPassword}
                  onChange={(e) => setPortalPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full min-h-[44px] bg-white/95 border border-[#F5A2BC]/65 rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPortalPassword((v) => !v)}
                  aria-label={showPortalPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#825A6A] hover:text-[#391725] cursor-pointer"
                >
                  {showPortalPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {adminPortalMode === 'unclaimed' && (
              <div>
                <label
                  htmlFor="dash-admin-confirm"
                  className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
                >
                  Confirm Admin Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#E83E75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="dash-admin-confirm"
                    type={showPortalPassword ? 'text' : 'password'}
                    required
                    maxLength={128}
                    autoComplete="new-password"
                    value={portalConfirmPassword}
                    onChange={(e) => setPortalConfirmPassword(e.target.value)}
                    placeholder="Re-enter admin password"
                    className="w-full min-h-[44px] bg-white/95 border border-[#F5A2BC]/65 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={
                portalBusy ||
                adminPortalMode === 'loading' ||
                adminPortalMode === 'unavailable'
              }
              className="w-full min-h-[46px] noor-cta-primary rounded-xl px-6 py-3 text-xs tracking-[0.11em] uppercase text-white cursor-pointer disabled:opacity-60"
            >
              {portalBusy
                ? 'Verifying...'
                : adminPortalMode === 'unclaimed'
                  ? 'Save & Enter Admin Studio'
                  : 'Sign In to Admin Studio'}
            </button>
          </form>

          <div className="relative flex items-center py-1 mb-4">
            <div className="flex-1 h-px bg-[#F5A2BC]/45" />
            <span className="px-3 font-subheading text-[10px] font-bold uppercase tracking-[0.12em] text-[#825A6A]">
              or
            </span>
            <div className="flex-1 h-px bg-[#F5A2BC]/45" />
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="w-full min-h-[44px] noor-cta-secondary rounded-xl px-5 py-2.5 text-xs uppercase tracking-[0.08em] cursor-pointer"
            >
              Continue with Google Admin
            </button>
            {user && (
              <button
                type="button"
                onClick={() =>
                  void logout('Signed out. Please sign in with an administrator account.')
                }
                className="w-full py-2 font-subheading text-xs font-bold text-[#825A6A] hover:text-[#E83E75] cursor-pointer transition-colors"
              >
                Sign Out ({user.email})
              </button>
            )}
          </div>

          {(portalError || authError) && (
            <p
              role="alert"
              className="mt-4 text-xs text-[#A31D48] border border-[#E83E75]/45 bg-[#FCE1E8]/75 rounded-lg px-3.5 py-2.5"
            >
              {portalError || authError}
            </p>
          )}
        </div>
      </div>
    );
  }

  const NAV_ITEMS: { key: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'services', label: 'Services & Prices', icon: Scissors, count: adminServices.length },
    { key: 'gallery', label: 'Gallery', icon: ImagePlus, count: adminGallery.length },
    { key: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote, count: adminTestimonials.length },
    { key: 'inquiries', label: 'Inquiries', icon: Inbox, count: newInquiriesCount || inquiries.length },
    { key: 'settings', label: 'Salon Info', icon: Settings },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#FFF7F4] text-[#391725] flex flex-col lg:flex-row overflow-x-clip">
      {/* Sidebar (Sticky top navigation bar on mobile) */}
      <aside className="sticky top-0 z-30 lg:static w-full lg:w-72 shrink-0 bg-[#FFF7F4]/94 lg:bg-gradient-to-b lg:from-[#FCE1E8]/85 lg:via-[#FFF7F4] lg:to-[#FCE1E8]/55 border-b lg:border-b-0 lg:border-r border-[#F5A2BC]/45 flex flex-col justify-between backdrop-blur-xl pt-[env(safe-area-inset-top)] lg:pt-0">
        <div>
          <div className="px-4 py-3 sm:p-5 lg:p-6 border-b border-[#F5A2BC]/40 flex items-center justify-between gap-3 lg:block">
            <div className="min-w-0">
              <p className="font-subheading text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#E83E75]">
                Studio Management
              </p>
              <p className="heading-extrabold text-xl sm:text-2xl text-[#391725] mt-0.5 truncate">
                Noor Admin
              </p>
              <p className="text-xs text-[#825A6A] truncate mt-0.5">
                {user?.email || (adminPortalUser ? `@${adminPortalUser}` : 'Administrator')}
              </p>
            </div>
            <div className="lg:hidden flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onBackToSite}
                className="noor-cta-secondary min-h-[40px] rounded-lg px-3.5 py-2 text-xs cursor-pointer whitespace-nowrap"
              >
                View Site
              </button>
              <button
                type="button"
                aria-label="Sign out of Admin Studio"
                onClick={() => void logout('You have been signed out securely.')}
                className="noor-icon-squircle h-10 w-10 inline-flex items-center justify-center text-[#825A6A] hover:text-[#9E1C46] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          <nav
            aria-label="Admin sections"
            className="no-scrollbar flex lg:flex-col overflow-x-auto lg:overflow-visible snap-x snap-proximity px-3 py-2 sm:p-3 gap-1.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`min-h-[46px] px-3 py-2 rounded-xl font-subheading text-xs sm:text-[13px] font-bold flex items-center justify-between gap-3 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#391725] border border-[#E83E75]/45 shadow-[0_10px_24px_-14px_rgba(232,62,117,0.38)]'
                      : 'text-[#5C3847] border border-transparent hover:text-[#391725] hover:bg-white/65 hover:border-[#F5A2BC]/40'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <span
                      className={`h-8 w-8 inline-flex items-center justify-center shrink-0 ${
                        active
                          ? 'noor-icon-squircle-accent text-white'
                          : 'noor-icon-squircle text-[#E83E75]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`tabular-nums text-[11px] font-bold ${
                        active ? 'text-[#E83E75]' : 'text-[#825A6A]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2.5 p-4 border-t border-[#F5A2BC]/40">
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full min-h-[42px] noor-cta-secondary rounded-xl px-3.5 py-2 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E83E75]" />
            <span>View Public Website</span>
          </button>
          <button
            type="button"
            onClick={() => void logout('You have been signed out securely.')}
            className="w-full min-h-[38px] px-3.5 py-2 rounded-xl font-subheading text-xs font-bold text-[#825A6A] hover:text-[#E83E75] hover:bg-white/60 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:p-8 lg:p-10 max-w-6xl">
        {/* Toast feedback */}
        {toast && (
          <div
            role="status"
            className={`mb-6 px-4 py-3 rounded-xl text-xs sm:text-sm border flex items-center justify-between gap-4 shadow-[0_12px_28px_-16px_rgba(57,23,37,0.18)] ${
              toast.kind === 'success'
                ? 'border-[#E9BFA2] bg-white/95 text-[#391725]'
                : 'border-[#E83E75]/60 bg-[#FCE1E8]/90 text-[#7A1436]'
            }`}
          >
            <span className="font-medium">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss message"
              className="noor-icon-squircle h-8 w-8 inline-flex items-center justify-center text-[#5C3847] hover:text-[#E83E75] cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Cloud Database Sync notice when authenticated via Admin Portal username/password without Google Firebase Admin */}
        {adminPortalUser && !isFirebaseAdmin && (
          <div className="mb-8 noor-glass rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#E9BFA2]">
            <div className="flex items-start gap-3.5">
              <span className="noor-icon-squircle h-10 w-10 inline-flex items-center justify-center text-[#E83E75] shrink-0 mt-0.5">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="font-subheading text-[11px] font-bold tracking-[0.16em] uppercase text-[#E83E75]">
                  Admin Portal Session · @{adminPortalUser}
                </p>
                <p className="text-xs sm:text-sm text-[#5C3847] mt-1 leading-relaxed">
                  You are signed in with a verified portal session. Connect your Google
                  owner account ({BOOTSTRAP_ADMIN_EMAIL}) to save live edits and view
                  private customer inquiries in Firestore.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="noor-cta-primary rounded-xl min-h-[42px] px-4 py-2.5 text-xs tracking-[0.07em] uppercase text-white inline-flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0"
            >
              Connect Google Admin
            </button>
          </div>
        )}

        {/* Database Seed Banner when Firestore is empty */}
        {isFirebaseAdmin && !isDatabaseSeeded && !seedBannerDismissed && (
          <div className="mb-8 noor-glass rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-[#E83E75]/35">
            <div className="flex items-start gap-4">
              <span className="noor-icon-squircle-accent h-11 w-11 inline-flex items-center justify-center text-white shrink-0 mt-0.5">
                <Database className="h-5 w-5" />
              </span>
              <div>
                <p className="font-subheading text-xs font-bold tracking-[0.16em] uppercase text-[#E83E75] mb-1">
                  Optional First-Time Setup
                </p>
                <h2 className="font-display text-2xl text-[#391725]">
                  Initialize Your Live Firestore Database
                </h2>
                <p className="text-xs sm:text-sm text-[#5C3847] mt-1 leading-relaxed">
                  One-click setup: saves all 36 Pakistani salon services (with blank
                  editable prices), 6 showcase photos, 4 demo reviews, and verified
                  WhatsApp settings to Firestore without overwriting anything you already
                  edited.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleSeedDatabase}
                disabled={seeding}
                className="noor-cta-primary rounded-xl min-h-[44px] px-5 py-2.5 text-xs tracking-[0.08em] uppercase text-white inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Database className="h-4 w-4" />
                <span>{seeding ? 'Saving...' : 'Initialize Database'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSeedBannerDismissed(true)}
                disabled={seeding}
                className="noor-cta-secondary rounded-xl min-h-[44px] px-4 py-2.5 text-xs cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                Skip for now
              </button>
            </div>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <p className="font-subheading text-xs font-bold uppercase tracking-[0.18em] text-[#E83E75] mb-1.5">
                Dashboard
              </p>
              <h1 className="heading-extrabold text-3xl sm:text-4xl text-[#391725]">
                Studio Overview
              </h1>
              <p className="text-sm text-[#5C3847] mt-1.5">
                Manage live services, pricing, gallery images, client reviews, and
                appointment inquiries for {settings.brandName}.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              <div className="noor-glass noor-glass-hover rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-subheading text-xs font-bold text-[#825A6A]">Total Services</p>
                  <span className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#E83E75]">
                    <Scissors className="h-4 w-4" />
                  </span>
                </div>
                <p className="heading-extrabold text-4xl text-[#391725] tabular-nums">
                  {adminServices.length}
                </p>
                <p className="text-xs font-subheading font-bold text-[#E83E75] mt-1.5 tabular-nums">
                  {pricedServicesCount} priced
                </p>
              </div>

              <div className="noor-glass noor-glass-hover rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-subheading text-xs font-bold text-[#825A6A]">Gallery Photos</p>
                  <span className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#F16B55]">
                    <ImagePlus className="h-4 w-4" />
                  </span>
                </div>
                <p className="heading-extrabold text-4xl text-[#391725] tabular-nums">
                  {adminGallery.length}
                </p>
                <p className="text-xs text-[#5C3847] mt-1.5 tabular-nums">
                  {adminGallery.filter((g) => !g.isDemo).length} real uploads
                </p>
              </div>

              <div className="noor-glass noor-glass-hover rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-subheading text-xs font-bold text-[#825A6A]">Testimonials</p>
                  <span className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#E83E75]">
                    <MessageSquareQuote className="h-4 w-4" />
                  </span>
                </div>
                <p className="heading-extrabold text-4xl text-[#391725] tabular-nums">
                  {adminTestimonials.length}
                </p>
                <p className="text-xs text-[#5C3847] mt-1.5 tabular-nums">
                  {adminTestimonials.filter((t) => t.isDemo).length} demo placeholders
                </p>
              </div>

              <div className="noor-glass noor-glass-hover rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-subheading text-xs font-bold text-[#825A6A]">Inquiries</p>
                  <span className="noor-icon-squircle-accent h-9 w-9 inline-flex items-center justify-center text-white">
                    <Inbox className="h-4 w-4" />
                  </span>
                </div>
                <p className="heading-extrabold text-4xl text-[#391725] tabular-nums">
                  {inquiries.length}
                </p>
                <p className="text-xs font-subheading font-bold text-[#F16B55] mt-1.5 tabular-nums">
                  {newInquiriesCount} new awaiting reply
                </p>
              </div>
            </div>

            <div className="noor-glass rounded-2xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="font-display text-2xl text-[#391725]">
                  Recent Appointment Inquiries
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('inquiries')}
                  className="font-subheading text-xs font-bold text-[#E83E75] hover:text-[#391725] cursor-pointer transition-colors"
                >
                  Open inbox
                </button>
              </div>
              {!isBootstrapAdmin ? (
                <p className="text-sm text-[#5C3847]">
                  Only the verified owner account ({BOOTSTRAP_ADMIN_EMAIL}) can list all
                  private customer inquiries.
                </p>
              ) : inquiries.length === 0 ? (
                <p className="text-sm text-[#825A6A]">
                  No inquiries submitted yet. Requests from the website booking form will
                  appear here live.
                </p>
              ) : (
                <div className="divide-y divide-[#F5A2BC]/35">
                  {inquiries.slice(0, 5).map((inq) => (
                    <div
                      key={inq.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <span className="font-subheading font-bold text-[#391725]">
                          {inq.clientName}
                        </span>
                        <span className="text-[#E9BFA2] mx-2">·</span>
                        <span className="text-[#5C3847]">{inq.serviceName}</span>
                        <span className="text-[#E9BFA2] mx-2">·</span>
                        <span className="text-xs text-[#825A6A] tabular-nums">
                          {inq.phone}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="font-subheading font-bold uppercase tracking-[0.1em] text-[#F16B55]">
                          {inq.status}
                        </span>
                        <a
                          href={buildAdminReplyWhatsAppUrl(
                            inq.phone,
                            inq.clientName,
                            inq.serviceName,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-subheading font-bold text-[#391725] hover:text-[#E83E75] inline-flex items-center gap-1 transition-colors"
                        >
                          <span>WhatsApp</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SERVICES & PRICING TAB */}
        {activeTab === 'services' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="font-subheading text-xs font-bold uppercase tracking-[0.18em] text-[#E83E75] mb-1.5">
                  Menu Editor
                </p>
                <h1 className="heading-extrabold text-3xl sm:text-4xl text-[#391725]">
                  Services &amp; Pricing
                </h1>
                <p className="text-sm text-[#5C3847] mt-1.5">
                  Leave price blank to display &ldquo;Price on inquiry&rdquo;. Enter any
                  price label (e.g. PKR 35,000) and click Save.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewService}
                className="noor-cta-primary rounded-xl min-h-[44px] px-5 py-2.5 text-xs tracking-[0.08em] uppercase text-white inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Add Service</span>
              </button>
            </div>

            <div className="flex flex-col md:flex-row gap-3">
              <select
                value={svcFilter}
                onChange={(e) => setSvcFilter(e.target.value as 'ALL' | ServiceCategory)}
                aria-label="Filter by category"
                className="min-h-[42px] bg-white/95 border border-[#F5A2BC]/65 rounded-xl px-3.5 text-sm text-[#391725] focus:border-[#E83E75] focus:outline-none"
              >
                <option value="ALL">All Categories ({adminServices.length})</option>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="search"
                value={svcSearch}
                onChange={(e) => setSvcSearch(e.target.value)}
                placeholder="Filter services by name..."
                className="flex-1 min-h-[42px] bg-white/95 border border-[#F5A2BC]/65 rounded-xl px-4 text-sm text-[#391725] placeholder:text-[#825A6A]/70 focus:border-[#E83E75] focus:outline-none"
              />
            </div>

            {/* Mobile Touch-First Service Cards (no sideways table scrolling) */}
            <div className="md:hidden space-y-3">
              {filteredServices.map((svc) => {
                const draftPrice = inlinePrices[svc.id] ?? svc.priceLabel;
                const priceDirty = draftPrice !== svc.priceLabel;
                return (
                  <div
                    key={svc.id}
                    className="noor-glass rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-subheading text-[11px] font-bold uppercase tracking-[0.12em] text-[#E83E75]">
                          {svc.category}
                          {svc.featured ? ' · Signature' : ''}
                        </p>
                        <p className="font-display text-lg font-bold text-[#391725] leading-snug mt-0.5">
                          {svc.title}
                        </p>
                        <p className="text-xs text-[#825A6A] tabular-nums mt-0.5">
                          {svc.duration || 'Flexible duration'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditService(svc)}
                          aria-label={`Edit ${svc.title}`}
                          className="noor-icon-squircle h-10 w-10 inline-flex items-center justify-center text-[#391725] hover:text-[#E83E75] cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              label: svc.title,
                              onConfirm: () => deleteService(svc.id),
                            })
                          }
                          aria-label={`Delete ${svc.title}`}
                          className="noor-icon-squircle h-10 w-10 inline-flex items-center justify-center text-[#5C3847] hover:text-[#E83E75] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#F5A2BC]/30">
                      <input
                        type="text"
                        value={draftPrice}
                        maxLength={FIELD_LIMITS.service.priceLabelMax}
                        onChange={(e) =>
                          setInlinePrices((prev) => ({
                            ...prev,
                            [svc.id]: e.target.value,
                          }))
                        }
                        placeholder="Price on inquiry"
                        aria-label={`Price for ${svc.title}`}
                        className="flex-1 min-w-0 min-h-[42px] bg-white border border-[#F5A2BC]/65 rounded-lg px-3 py-2 text-sm text-[#391725] placeholder:text-[#825A6A]/65 tabular-nums focus:border-[#E83E75] focus:outline-none"
                      />
                      {priceDirty ? (
                        <button
                          type="button"
                          disabled={savingPriceId === svc.id}
                          onClick={() => handleQuickSavePrice(svc)}
                          className="noor-cta-primary min-h-[42px] rounded-lg px-3.5 py-2 text-xs text-white cursor-pointer inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{savingPriceId === svc.id ? '...' : 'Save'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateService(svc.id, { isActive: !svc.isActive }, svc);
                              showSuccess(
                                `${svc.title} is now ${!svc.isActive ? 'active' : 'hidden'}.`,
                              );
                            } catch (err) {
                              showError(formatError(err));
                            }
                          }}
                          className={`min-h-[42px] px-3 rounded-lg border font-subheading text-xs font-bold cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
                            svc.isActive
                              ? 'border-[#E83E75]/35 bg-[#FCE1E8]/45 text-[#E83E75]'
                              : 'border-[#E9BFA2]/60 bg-white text-[#825A6A]'
                          }`}
                        >
                          {svc.isActive ? 'Visible' : 'Hidden'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Services Table */}
            <div className="hidden md:block overflow-x-auto noor-glass rounded-2xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#F5A2BC]/45 bg-[#FCE1E8]/45 font-subheading text-[11px] font-bold uppercase tracking-[0.12em] text-[#5C3847]">
                    <th className="py-3.5 px-4">Service</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Editable Price</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5A2BC]/28">
                  {filteredServices.map((svc) => {
                    const draftPrice = inlinePrices[svc.id] ?? svc.priceLabel;
                    const priceDirty = draftPrice !== svc.priceLabel;
                    return (
                      <tr key={svc.id} className="hover:bg-[#FCE1E8]/25 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-subheading font-bold text-[#391725]">{svc.title}</p>
                          <p className="text-xs text-[#825A6A] tabular-nums mt-0.5">
                            {svc.duration || 'Flexible duration'}
                            {svc.featured ? ' · Signature' : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-subheading text-xs font-bold text-[#5C3847] whitespace-nowrap">
                          {svc.category}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 min-w-[210px]">
                            <input
                              type="text"
                              value={draftPrice}
                              maxLength={FIELD_LIMITS.service.priceLabelMax}
                              onChange={(e) =>
                                setInlinePrices((prev) => ({
                                  ...prev,
                                  [svc.id]: e.target.value,
                                }))
                              }
                              placeholder="Price on inquiry"
                              aria-label={`Price for ${svc.title}`}
                              className="w-36 bg-white border border-[#F5A2BC]/65 rounded-lg px-2.5 py-1.5 text-xs text-[#391725] placeholder:text-[#825A6A]/65 tabular-nums focus:border-[#E83E75] focus:outline-none"
                            />
                            {priceDirty && (
                              <button
                                type="button"
                                disabled={savingPriceId === svc.id}
                                onClick={() => handleQuickSavePrice(svc)}
                                className="noor-cta-primary rounded-lg px-2.5 py-1.5 text-[11px] text-white cursor-pointer inline-flex items-center gap-1"
                              >
                                <Check className="h-3 w-3" />
                                <span>{savingPriceId === svc.id ? '...' : 'Save'}</span>
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await updateService(svc.id, { isActive: !svc.isActive }, svc);
                                showSuccess(
                                  `${svc.title} is now ${!svc.isActive ? 'active' : 'hidden'}.`,
                                );
                              } catch (err) {
                                showError(formatError(err));
                              }
                            }}
                            className={`font-subheading font-bold underline underline-offset-4 cursor-pointer transition-colors ${
                              svc.isActive
                                ? 'text-[#E83E75] hover:text-[#391725]'
                                : 'text-[#825A6A] hover:text-[#391725]'
                            }`}
                          >
                            {svc.isActive ? 'Visible' : 'Hidden'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditService(svc)}
                              aria-label={`Edit ${svc.title}`}
                              className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#391725] hover:text-[#E83E75] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({
                                  label: svc.title,
                                  onConfirm: () => deleteService(svc.id),
                                })
                              }
                              aria-label={`Delete ${svc.title}`}
                              className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#5C3847] hover:text-[#E83E75] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* GALLERY TAB */}
        {activeTab === 'gallery' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="font-subheading text-xs font-bold uppercase tracking-[0.18em] text-[#E83E75] mb-1.5">
                  Lookbook
                </p>
                <h1 className="heading-extrabold text-3xl sm:text-4xl text-[#391725]">
                  Gallery Manager
                </h1>
                <p className="text-sm text-[#5C3847] mt-1.5">
                  Upload real salon photographs, bridal makeovers, interior shots, and
                  Before &amp; After transformation pairs.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewGallery}
                className="noor-cta-primary rounded-xl min-h-[44px] px-5 py-2.5 text-xs tracking-[0.08em] uppercase text-white inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Add Photograph</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {adminGallery.map((item) => (
                <div
                  key={item.id}
                  className="noor-glass noor-glass-hover rounded-2xl overflow-hidden flex flex-col justify-between bg-white/90"
                >
                  <div>
                    <div className="p-2.5 pb-0">
                      <div className="aspect-[4/3] bg-[#FCE1E8]/50 rounded-xl overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="font-subheading text-[11px] font-bold tracking-[0.12em] uppercase text-[#E83E75]">
                        {item.category}
                        {item.isBeforeAfter ? ' · Before/After' : ''}
                        {item.isDemo ? ' · Demo' : ''}
                      </p>
                      <h3 className="font-display text-xl text-[#391725] mt-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#5C3847] mt-1 line-clamp-2 leading-relaxed">
                        {item.caption}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 pt-3 border-t border-[#F5A2BC]/35 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateGalleryItem(
                            item.id,
                            { isPublished: !item.isPublished },
                            item,
                          );
                          showSuccess(
                            `${item.title} ${!item.isPublished ? 'published' : 'hidden'}.`,
                          );
                        } catch (err) {
                          showError(formatError(err));
                        }
                      }}
                      className={`font-subheading font-bold underline underline-offset-4 cursor-pointer transition-colors ${
                        item.isPublished
                          ? 'text-[#391725] hover:text-[#E83E75]'
                          : 'text-[#825A6A] hover:text-[#391725]'
                      }`}
                    >
                      {item.isPublished ? 'Published' : 'Hidden'}
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditGallery(item)}
                        aria-label={`Edit ${item.title}`}
                        className="noor-icon-squircle h-8 w-8 inline-flex items-center justify-center text-[#391725] hover:text-[#E83E75] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({
                            label: item.title,
                            onConfirm: () => deleteGalleryItem(item.id),
                          })
                        }
                        aria-label={`Delete ${item.title}`}
                        className="noor-icon-squircle h-8 w-8 inline-flex items-center justify-center text-[#5C3847] hover:text-[#E83E75] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TESTIMONIALS TAB */}
        {activeTab === 'testimonials' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="font-subheading text-xs font-bold uppercase tracking-[0.18em] text-[#E83E75] mb-1.5">
                  Client Love
                </p>
                <h1 className="heading-extrabold text-3xl sm:text-4xl text-[#391725]">
                  Customer Testimonials
                </h1>
                <p className="text-sm text-[#5C3847] mt-1.5">
                  Replace sample demo reviews with verified client feedback anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewReview}
                className="noor-cta-primary rounded-xl min-h-[44px] px-5 py-2.5 text-xs tracking-[0.08em] uppercase text-white inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Add Review</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {adminTestimonials.map((rev) => (
                <div
                  key={rev.id}
                  className="noor-glass noor-glass-hover rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-3">
                      <span className="inline-flex items-center gap-2 font-subheading font-bold text-[#F16B55] tabular-nums">
                        <span className="noor-icon-squircle h-7 w-7 inline-flex items-center justify-center text-[#F16B55]">
                          <Star className="h-3.5 w-3.5 fill-[#F16B55]" />
                        </span>
                        {rev.rating}.0 / 5
                      </span>
                      <span className="text-[#825A6A]">
                        {rev.isDemo ? 'Demo Content' : 'Verified Review'} ·{' '}
                        {rev.isPublished ? 'Published' : 'Hidden'}
                      </span>
                    </div>
                    <p className="font-display text-lg text-[#391725] leading-relaxed">
                      &ldquo;{rev.quote}&rdquo;
                    </p>
                    <p className="text-xs text-[#5C3847] mt-3">
                      <strong className="font-subheading text-[#391725]">
                        {rev.clientName}
                      </strong>{' '}
                      · {rev.serviceName}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#F5A2BC]/35 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditReview(rev)}
                      aria-label={`Edit review by ${rev.clientName}`}
                      className="noor-cta-secondary rounded-lg px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-[#E83E75]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          label: `review by ${rev.clientName}`,
                          onConfirm: () => deleteTestimonial(rev.id),
                        })
                      }
                      aria-label={`Delete review by ${rev.clientName}`}
                      className="noor-icon-squircle h-8 w-8 inline-flex items-center justify-center text-[#5C3847] hover:text-[#E83E75] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* INQUIRIES TAB */}
        {activeTab === 'inquiries' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="font-subheading text-xs font-bold uppercase tracking-[0.18em] text-[#E83E75] mb-1.5">
                  Booking Inbox
                </p>
                <h1 className="heading-extrabold text-3xl sm:text-4xl text-[#391725]">
                  Appointment Inquiries
                </h1>
                <p className="text-sm text-[#5C3847] mt-1.5">
                  Private client requests protected by Firestore PII isolation rules.
                </p>
              </div>
              <select
                value={inqFilter}
                onChange={(e) => setInqFilter(e.target.value as 'all' | InquiryStatus)}
                aria-label="Filter inquiries by status"
                className="min-h-[42px] bg-white/95 border border-[#F5A2BC]/65 rounded-xl px-3.5 text-sm text-[#391725] self-start sm:self-auto focus:border-[#E83E75] focus:outline-none"
              >
                <option value="all">All Statuses ({inquiries.length})</option>
                {INQUIRY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.charAt(0).toUpperCase() + st.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="noor-glass rounded-2xl p-12 text-center flex flex-col items-center">
                <span className="noor-icon-squircle h-12 w-12 inline-flex items-center justify-center text-[#E83E75] mb-4">
                  <Inbox className="h-5 w-5" />
                </span>
                <p className="font-display text-2xl text-[#391725] mb-1.5">
                  No inquiries to display
                </p>
                <p className="text-sm text-[#825A6A] max-w-md">
                  New requests from visitors using the booking form will show up here immediately.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredInquiries.map((inq) => (
                  <div key={inq.id} className="noor-glass rounded-2xl p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#825A6A] tabular-nums mb-1">
                          {formatTimestamp(inq.createdAt)} · Source: {inq.source}
                        </p>
                        <h3 className="font-display text-2xl text-[#391725]">
                          {inq.clientName} —{' '}
                          <span className="text-[#E83E75]">{inq.serviceName}</span>
                        </h3>
                        <p className="text-sm text-[#5C3847] tabular-nums mt-1">
                          Phone: {inq.phone}
                          {inq.preferredDate ? ` · Date: ${inq.preferredDate}` : ''}
                          {inq.preferredTime ? ` · Slot: ${inq.preferredTime}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            handleStatusChange(inq, e.target.value as InquiryStatus)
                          }
                          aria-label={`Status for ${inq.clientName}`}
                          className="min-h-[38px] bg-white border border-[#F5A2BC]/65 rounded-lg px-3 font-subheading text-xs font-bold text-[#391725] uppercase tracking-[0.06em] focus:border-[#E83E75] focus:outline-none"
                        >
                          {INQUIRY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <a
                          href={buildAdminReplyWhatsAppUrl(
                            inq.phone,
                            inq.clientName,
                            inq.serviceName,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] rounded-lg px-3.5 py-2 text-xs noor-cta-primary text-white inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Reply on WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              label: `inquiry from ${inq.clientName}`,
                              onConfirm: () => deleteInquiry(inq.id),
                            })
                          }
                          aria-label={`Delete inquiry from ${inq.clientName}`}
                          className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#5C3847] hover:text-[#E83E75] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {editingNoteId === inq.id ? (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={noteDraft}
                          maxLength={FIELD_LIMITS.inquiry.notesMax}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          className="flex-1 bg-white border border-[#F5A2BC]/65 rounded-lg px-3 py-2 text-xs text-[#391725] placeholder:text-[#825A6A]/65 focus:border-[#E83E75] focus:outline-none"
                          placeholder="Add coordinator note..."
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveInquiryNote(inq)}
                          className="noor-cta-primary rounded-lg px-4 py-2 text-xs text-white cursor-pointer"
                        >
                          Save Note
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="noor-cta-secondary rounded-lg px-3 py-2 text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-[#F5A2BC]/35 flex items-center justify-between gap-4 text-xs text-[#5C3847]">
                        <p>{inq.notes || 'No notes attached.'}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(inq.id);
                            setNoteDraft(inq.notes);
                          }}
                          className="font-subheading font-bold text-[#E83E75] hover:text-[#391725] underline underline-offset-4 shrink-0 cursor-pointer transition-colors"
                        >
                          Edit note
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SALON SETTINGS & SETUP GUIDE TAB */}
        {activeTab === 'settings' && (
          <div className="space-y-8">
            <div>
              <p className="font-subheading text-xs font-bold uppercase tracking-[0.18em] text-[#E83E75] mb-1.5">
                Configuration
              </p>
              <h1 className="heading-extrabold text-3xl sm:text-4xl text-[#391725]">
                Salon Information &amp; Hours
              </h1>
              <p className="text-sm text-[#5C3847] mt-1.5">
                Update contact details, business hours, verified salon address, Google
                Maps embed, and official social media links.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="noor-glass rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelCls}>Brand Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.settings.brandNameMax}
                    value={settingsForm.brandName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, brandName: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Tagline</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.settings.taglineMax}
                    value={settingsForm.tagline}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, tagline: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>WhatsApp Display Number *</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.settings.whatsappMax}
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                    }
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelCls}>WhatsApp Link (https://wa.me/...)</label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.settings.whatsappLinkMax}
                    value={settingsForm.whatsappLink}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappLink: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Salon Street Address</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.settings.addressMax}
                    value={settingsForm.address}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, address: e.target.value })
                    }
                    placeholder="Leave blank until ready to publish"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>City</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.settings.cityMax}
                    value={settingsForm.city}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, city: e.target.value })
                    }
                    placeholder="e.g. Lahore, Karachi, Islamabad"
                    className={inputCls}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelCls}>Business Hours</label>
                  <textarea
                    rows={3}
                    maxLength={FIELD_LIMITS.settings.hoursMax}
                    value={settingsForm.businessHours}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, businessHours: e.target.value })
                    }
                    placeholder="e.g. Tuesday – Sunday: 11:00 AM – 8:00 PM&#10;Monday: Closed"
                    className={textareaCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Google Maps Link (https://...)</label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.settings.mapsLinkMax}
                    value={settingsForm.googleMapsLink}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, googleMapsLink: e.target.value })
                    }
                    placeholder="https://maps.google.com/..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Google Maps Embed iframe URL</label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.settings.mapsEmbedMax}
                    value={settingsForm.googleMapsEmbedUrl}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        googleMapsEmbedUrl: e.target.value,
                      })
                    }
                    placeholder="https://www.google.com/maps/embed?pb=..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Instagram URL</label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.settings.socialMax}
                    value={settingsForm.instagramUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })
                    }
                    placeholder="https://instagram.com/..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Facebook URL</label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.settings.socialMax}
                    value={settingsForm.facebookUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })
                    }
                    placeholder="https://facebook.com/..."
                    className={inputCls}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelCls}>About Section Heading</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.settings.aboutHeadingMax}
                    value={settingsForm.aboutHeading}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, aboutHeading: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelCls}>About Section Description</label>
                  <textarea
                    rows={3}
                    maxLength={FIELD_LIMITS.settings.aboutDescriptionMax}
                    value={settingsForm.aboutDescription}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        aboutDescription: e.target.value,
                      })
                    }
                    className={textareaCls}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="noor-cta-primary rounded-xl min-h-[46px] px-7 py-3 text-xs tracking-[0.1em] uppercase text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Salon Settings'}</span>
                </button>
              </div>
            </form>

            {/* Backend Configuration Reference */}
            <div className="noor-glass-soft rounded-2xl p-6 space-y-2 text-xs text-[#5C3847]">
              <p className="font-subheading uppercase tracking-[0.14em] text-[#E83E75] font-bold">
                Connected Firebase Backend
              </p>
              <p>
                Project ID:{' '}
                <code className="text-[#391725] bg-white/80 px-1.5 py-0.5 rounded">
                  {firebaseProjectInfo.projectId}
                </code>{' '}
                · Database:{' '}
                <code className="text-[#391725] bg-white/80 px-1.5 py-0.5 rounded">
                  {firebaseProjectInfo.databaseId}
                </code>
              </p>
              <p className="leading-relaxed">
                Storage Bucket:{' '}
                <code className="text-[#391725] bg-white/80 px-1.5 py-0.5 rounded">
                  {firebaseProjectInfo.storageBucket}
                </code>{' '}
                — If direct file uploads in Gallery return a permission error, enable
                Firebase Storage in the Firebase Console and allow authenticated admin
                writes to{' '}
                <code className="text-[#391725] bg-white/80 px-1.5 py-0.5 rounded">
                  /gallery/**
                </code>
                , or paste any hosted{' '}
                <code className="text-[#391725] bg-white/80 px-1.5 py-0.5 rounded">
                  https://
                </code>{' '}
                photograph URL.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* SERVICE ADD/EDIT MODAL */}
      {svcModalOpen && (
        <div
          className="fixed inset-0 z-[90] bg-[#391725]/28 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSvcModalOpen(false)}
        >
          <form
            onSubmit={handleSaveService}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FFF7F4] border border-[#F5A2BC]/75 rounded-2xl p-6 sm:p-8 space-y-4 my-auto shadow-[0_28px_70px_-24px_rgba(57,23,37,0.34)]"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-[#391725]">
                {editingService ? 'Edit Service' : 'Add New Service'}
              </h2>
              <button
                type="button"
                onClick={() => setSvcModalOpen(false)}
                aria-label="Close service dialog"
                className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#391725] hover:text-[#E83E75] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelCls}>Service Title *</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.service.titleMax}
                  value={svcForm.title}
                  onChange={(e) => setSvcForm({ ...svcForm, title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Category *</label>
                <select
                  value={svcForm.category}
                  onChange={(e) =>
                    setSvcForm({ ...svcForm, category: e.target.value as ServiceCategory })
                  }
                  className={inputCls}
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Price Label (blank = inquiry)</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.service.priceLabelMax}
                  value={svcForm.priceLabel}
                  onChange={(e) => setSvcForm({ ...svcForm, priceLabel: e.target.value })}
                  placeholder="e.g. PKR 35,000"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Duration</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.service.durationMax}
                  value={svcForm.duration}
                  onChange={(e) => setSvcForm({ ...svcForm, duration: e.target.value })}
                  placeholder="e.g. 90 min"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Sort Order</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={svcForm.sortOrder}
                  onChange={(e) =>
                    setSvcForm({ ...svcForm, sortOrder: Number(e.target.value) || 0 })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Description *</label>
                <textarea
                  rows={3}
                  required
                  maxLength={FIELD_LIMITS.service.descriptionMax}
                  value={svcForm.description}
                  onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                  className={textareaCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Optional Card Image URL (https://...)</label>
                <input
                  type="url"
                  maxLength={FIELD_LIMITS.service.imageUrlMax}
                  value={svcForm.imageUrl}
                  onChange={(e) => setSvcForm({ ...svcForm, imageUrl: e.target.value })}
                  placeholder="Leave blank for clean typographic card"
                  className={inputCls}
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-[#5C3847] cursor-pointer">
                <input
                  type="checkbox"
                  className={checkboxCls}
                  checked={svcForm.featured}
                  onChange={(e) => setSvcForm({ ...svcForm, featured: e.target.checked })}
                />
                <span>Signature service</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[#5C3847] cursor-pointer">
                <input
                  type="checkbox"
                  className={checkboxCls}
                  checked={svcForm.isActive}
                  onChange={(e) => setSvcForm({ ...svcForm, isActive: e.target.checked })}
                />
                <span>Visible on website</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setSvcModalOpen(false)}
                className="noor-cta-secondary rounded-xl px-4 py-2.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSvc}
                className="noor-cta-primary rounded-xl px-6 py-2.5 text-xs uppercase tracking-[0.08em] text-white cursor-pointer disabled:opacity-60"
              >
                {savingSvc ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* GALLERY ADD/EDIT MODAL */}
      {galModalOpen && (
        <div
          className="fixed inset-0 z-[90] bg-[#391725]/28 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setGalModalOpen(false)}
        >
          <form
            onSubmit={handleSaveGallery}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FFF7F4] border border-[#F5A2BC]/75 rounded-2xl p-6 sm:p-8 space-y-4 my-auto shadow-[0_28px_70px_-24px_rgba(57,23,37,0.34)]"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-[#391725]">
                {editingGallery ? 'Edit Gallery Photo' : 'Add Gallery Photo'}
              </h2>
              <button
                type="button"
                onClick={() => setGalModalOpen(false)}
                aria-label="Close gallery dialog"
                className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#391725] hover:text-[#E83E75] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className={labelCls}>Title *</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.gallery.titleMax}
                  value={galForm.title}
                  onChange={(e) => setGalForm({ ...galForm, title: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Category *</label>
                  <select
                    value={galForm.category}
                    onChange={(e) =>
                      setGalForm({
                        ...galForm,
                        category: e.target.value as GalleryCategory,
                      })
                    }
                    className={inputCls}
                  >
                    {GALLERY_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Framing</label>
                  <select
                    value={galForm.aspectRatio}
                    onChange={(e) =>
                      setGalForm({
                        ...galForm,
                        aspectRatio: e.target.value as GalleryAspectRatio,
                      })
                    }
                    className={inputCls}
                  >
                    <option value="portrait">Portrait (3:4)</option>
                    <option value="landscape">Landscape (4:3)</option>
                    <option value="square">Square (1:1)</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-subheading text-xs font-bold text-[#391725]">
                    Main / After Image URL *
                  </label>
                  <label className="font-subheading text-[11px] font-bold text-[#E83E75] hover:text-[#391725] inline-flex items-center gap-1 cursor-pointer transition-colors">
                    <Upload className="h-3 w-3" />
                    <span>{uploadingMain ? 'Uploading...' : 'Upload file'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingMain}
                      onChange={(e) => handleGalleryFileUpload(e, 'main')}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.gallery.imageUrlMax}
                  value={galForm.imageUrl}
                  onChange={(e) => setGalForm({ ...galForm, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-subheading text-xs font-bold text-[#391725]">
                    Optional &ldquo;Before&rdquo; Image URL (for comparison slider)
                  </label>
                  <label className="font-subheading text-[11px] font-bold text-[#F16B55] hover:text-[#391725] inline-flex items-center gap-1 cursor-pointer transition-colors">
                    <Upload className="h-3 w-3" />
                    <span>{uploadingBefore ? 'Uploading...' : 'Upload file'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingBefore}
                      onChange={(e) => handleGalleryFileUpload(e, 'before')}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.gallery.imageUrlMax}
                  value={galForm.beforeImageUrl}
                  onChange={(e) =>
                    setGalForm({
                      ...galForm,
                      beforeImageUrl: e.target.value,
                      isBeforeAfter: Boolean(e.target.value.trim()),
                    })
                  }
                  placeholder="Optional https://..."
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Caption</label>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.gallery.captionMax}
                  value={galForm.caption}
                  onChange={(e) => setGalForm({ ...galForm, caption: e.target.value })}
                  className={textareaCls}
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs font-medium text-[#5C3847]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className={checkboxCls}
                    checked={galForm.isPublished}
                    onChange={(e) =>
                      setGalForm({ ...galForm, isPublished: e.target.checked })
                    }
                  />
                  <span>Published</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className={checkboxCls}
                    checked={galForm.isDemo}
                    onChange={(e) => setGalForm({ ...galForm, isDemo: e.target.checked })}
                  />
                  <span>Mark as editorial preview</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setGalModalOpen(false)}
                className="noor-cta-secondary rounded-xl px-4 py-2.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingGal || uploadingMain || uploadingBefore}
                className="noor-cta-primary rounded-xl px-6 py-2.5 text-xs uppercase tracking-[0.08em] text-white cursor-pointer disabled:opacity-60"
              >
                {savingGal ? 'Saving...' : 'Save Photo'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TESTIMONIAL ADD/EDIT MODAL */}
      {revModalOpen && (
        <div
          className="fixed inset-0 z-[90] bg-[#391725]/28 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setRevModalOpen(false)}
        >
          <form
            onSubmit={handleSaveReview}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FFF7F4] border border-[#F5A2BC]/75 rounded-2xl p-6 sm:p-8 space-y-4 my-auto shadow-[0_28px_70px_-24px_rgba(57,23,37,0.34)]"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-[#391725]">
                {editingReview ? 'Edit Review' : 'Add Client Review'}
              </h2>
              <button
                type="button"
                onClick={() => setRevModalOpen(false)}
                aria-label="Close review dialog"
                className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#391725] hover:text-[#E83E75] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className={labelCls}>Client Name *</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.testimonial.clientNameMax}
                  value={revForm.clientName}
                  onChange={(e) => setRevForm({ ...revForm, clientName: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Service *</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.testimonial.serviceNameMax}
                    value={revForm.serviceName}
                    onChange={(e) =>
                      setRevForm({ ...revForm, serviceName: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Rating (1–5)</label>
                  <select
                    value={revForm.rating}
                    onChange={(e) =>
                      setRevForm({ ...revForm, rating: Number(e.target.value) })
                    }
                    className={inputCls}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Stars
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Review Quote *</label>
                <textarea
                  rows={4}
                  required
                  maxLength={FIELD_LIMITS.testimonial.quoteMax}
                  value={revForm.quote}
                  onChange={(e) => setRevForm({ ...revForm, quote: e.target.value })}
                  className={textareaCls}
                />
              </div>
              <div className="flex flex-wrap gap-5 text-xs font-medium text-[#5C3847]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className={checkboxCls}
                    checked={revForm.isPublished}
                    onChange={(e) =>
                      setRevForm({ ...revForm, isPublished: e.target.checked })
                    }
                  />
                  <span>Published</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className={checkboxCls}
                    checked={revForm.isDemo}
                    onChange={(e) => setRevForm({ ...revForm, isDemo: e.target.checked })}
                  />
                  <span>Mark as Demo Content</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setRevModalOpen(false)}
                className="noor-cta-secondary rounded-xl px-4 py-2.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingRev}
                className="noor-cta-primary rounded-xl px-6 py-2.5 text-xs uppercase tracking-[0.08em] text-white cursor-pointer disabled:opacity-60"
              >
                {savingRev ? 'Saving...' : 'Save Review'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* IN-APP DELETE CONFIRMATION DIALOG */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-[95] bg-[#391725]/32 backdrop-blur-md flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#FFF7F4] border border-[#E83E75]/45 rounded-2xl p-6 space-y-4 shadow-[0_28px_70px_-24px_rgba(57,23,37,0.36)]"
          >
            <div className="flex items-center gap-3">
              <span className="noor-icon-squircle-accent h-10 w-10 inline-flex items-center justify-center text-white shrink-0">
                <Trash2 className="h-4 w-4" />
              </span>
              <h2 className="font-display text-2xl text-[#391725]">
                Confirm Deletion
              </h2>
            </div>
            <p className="text-sm text-[#5C3847] leading-relaxed">
              Remove <strong className="text-[#391725]">{pendingDelete.label}</strong>{' '}
              permanently from Firestore? This cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="noor-cta-secondary rounded-xl px-4 py-2 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="noor-cta-primary rounded-xl px-4 py-2 text-xs uppercase tracking-[0.08em] text-white cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
