'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Home,
  FlaskConical,
  CalendarCheck2,
  FileText,
  User,
  HelpCircle,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  Download,
  ArrowRight,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { labApi, rupees } from '@/lib/lab-api';
import {
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  loadPatientProfile,
  savePatientProfile,
} from './patientPortalUtils';
import PatientOverview from './PatientOverview';
import PatientBookingWizard from './PatientBookingWizard';
import PatientBookingsView from './PatientBookingsView';
import PatientReportsView from './PatientReportsView';
import PatientProfileView from './PatientProfileView';
import PatientSupportView from './PatientSupportView';

const API = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

const NAV_ITEMS = [
  { key: 'overview', label: 'Home', icon: Home },
  { key: 'book', label: 'Find Diagnostic Tests', icon: FlaskConical },
  { key: 'bookings', label: 'My Bookings', icon: CalendarCheck2 },
  { key: 'reports', label: 'My Reports', icon: FileText },
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'support', label: 'Help & Support', icon: HelpCircle },
];

export default function PatientPortal() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [catalog, setCatalog] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [session, setSession] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [profile, setProfile] = useState(() => loadPatientProfile(null));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [preselectedTestIds, setPreselectedTestIds] = useState([]);

  // Unauthenticated preview search
  const [publicSearch, setPublicSearch] = useState('');

  // Report PDF preview modal
  const [reportViewer, setReportViewer] = useState(null); // { booking, url }

  const notify = useCallback((msg, type = 'success') => {
    setToast({ msg, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const reloadBookings = useCallback(async () => {
    try {
      const data = await labApi('/bookings');
      setBookings(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [catRes, hospRes] = await Promise.allSettled([
          labApi('/catalog'),
          API ? axios.get(`${API}/hospitals`, { timeout: 8000 }) : Promise.resolve({ data: [] }),
        ]);

        if (!active) return;
        if (catRes.status === 'fulfilled') setCatalog(catRes.value);
        else setError(catRes.reason?.message || 'Could not load diagnostic catalog.');

        if (hospRes.status === 'fulfilled') {
          const hList = hospRes.value?.data?.data ?? hospRes.value?.data ?? [];
          if (Array.isArray(hList)) setHospitals(hList);
        }

        try {
          const s = await labApi('/session');
          if (!active) return;
          setSession(s);

          // Enrich with full user profile (phone, email) from /auth/check-auth or localStorage
          let storedUser = null;
          try {
            const raw = localStorage.getItem('user');
            if (raw) storedUser = JSON.parse(raw);
          } catch {}

          let fullUser = { ...(storedUser || {}), ...(s.user || {}) };
          if (API) {
            try {
              const token = localStorage.getItem('authToken');
              const authRes = await axios.get(`${API}/auth/check-auth`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                withCredentials: true,
                timeout: 6000,
              });
              if (authRes.data?.user) {
                fullUser = { ...fullUser, ...authRes.data.user };
              }
            } catch {}
          }

          if (!active) return;
          setAuthUser(fullUser);
          setProfile(loadPatientProfile(fullUser));
          await reloadBookings();
        } catch (e) {
          if (e.status !== 401) throw e;
        }
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [reloadBookings]);

  useEffect(() => {
    if (!session) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        reloadBookings().catch(() => {});
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [session, reloadBookings]);

  const userBookings = useMemo(() => {
    if (!session?.user?.id) return [];
    return bookings.filter((b) => String(b.user_id) === String(session.user.id));
  }, [bookings, session]);

  const handleSaveProfile = useCallback(
    (nextProfile) => {
      setProfile(nextProfile);
      if (session?.user?.id) {
        savePatientProfile(session.user.id, nextProfile);
      }
    },
    [session]
  );

  const handleLogout = async () => {
    try {
      if (API) {
        await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
      }
    } catch {}
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    router.replace('/login');
  };

  const handleDownloadReport = async (booking) => {
    try {
      const blob = await labApi(`/bookings/${booking.id}/report`, { download: true });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = booking.report_filename || `muftmadad-report-${String(booking.id).slice(0, 8)}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('Medical report downloaded.');
    } catch (e) {
      notify(e.message || 'Failed to download report.', 'error');
    }
  };

  const handleViewReport = async (booking) => {
    try {
      const blob = await labApi(`/bookings/${booking.id}/report`, { download: true });
      const url = URL.createObjectURL(blob);
      setReportViewer({ booking, url });
    } catch (e) {
      notify(e.message || 'Report preview unavailable.', 'error');
    }
  };

  const closeReportViewer = () => {
    if (reportViewer?.url) URL.revokeObjectURL(reportViewer.url);
    setReportViewer(null);
  };

  const navigateTab = (tabKey) => {
    setActiveTab(tabKey);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName = profile.fullName || authUser?.name || session?.user?.name || 'Patient';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/70 via-white to-blue-50/40 text-slate-800">
      {/* Top Patient Portal Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2.5">
                <img
                  src="/logo.png"
                  alt="MuftMadad"
                  className="h-9 w-9 object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-xs">
                    <FlaskConical className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-base font-extrabold tracking-tight text-blue-700">
                      MUFT MADAD
                    </span>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Patient Portal
                    </p>
                  </div>
                </div>
              </Link>
            </div>

            {/* Desktop Nav */}
            {session && (
              <nav aria-label="Patient Portal Navigation" className="hidden lg:flex items-center gap-1">
                {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => navigateTab(key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === key
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </nav>
            )}

            {/* Right User & Actions */}
            <div className="flex items-center gap-2.5">
              {session ? (
                <>
                  {session.user?.isadmin && (
                    <Link
                      href="/dashboard"
                      className="hidden sm:inline-flex rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => navigateTab('profile')}
                    className="hidden sm:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-sky-500 text-xs font-bold text-white">
                      {initials || 'P'}
                    </div>
                    <span className="text-xs font-bold text-slate-800 max-w-[130px] truncate">
                      {displayName}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="hidden lg:inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Logout
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="lg:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100"
                    aria-label="Toggle Menu"
                  >
                    {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Link href="/" className={secondaryBtn + ' py-2 text-xs'}>
                    Home
                  </Link>
                  <Link href="/login?next=/labs" className={primaryBtn + ' py-2 text-xs'}>
                    Patient Sign In
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Menu */}
          {session && mobileMenuOpen && (
            <div className="lg:hidden border-t border-slate-100 py-3 space-y-1.5">
              <div className="flex items-center gap-2.5 px-3 py-2 mb-2 rounded-xl bg-blue-50/60">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
                  {initials || 'P'}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{displayName}</p>
                  <p className="text-[11px] text-slate-500">{profile.mobile || authUser?.email || 'Patient Account'}</p>
                </div>
              </div>
              {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigateTab(key)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    activeTab === key ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Page Body */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {loading && (
          <div className="py-20 text-center space-y-3">
            <div className="mx-auto h-10 w-10 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
            <p className="text-sm font-medium text-slate-500">Loading your Patient Portal...</p>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button type="button" onClick={() => window.location.reload()} className="font-bold underline">
              Retry
            </button>
          </div>
        )}

        {/* Authenticated Patient Experience */}
        {!loading && session && (
          <>
            {activeTab === 'overview' && (
              <PatientOverview
                patientName={displayName}
                bookings={userBookings}
                onNavigate={navigateTab}
                onSelectBooking={(id) => setSelectedBookingId(id)}
                onDownloadReport={handleDownloadReport}
              />
            )}

            {activeTab === 'book' && catalog && (
              <PatientBookingWizard
                catalog={catalog}
                hospitals={hospitals}
                profile={profile}
                onSaveProfile={handleSaveProfile}
                onBookingCreated={async () => {
                  await reloadBookings();
                }}
                onNavigate={navigateTab}
                notify={notify}
                initialSelectedIds={preselectedTestIds}
              />
            )}

            {activeTab === 'bookings' && (
              <PatientBookingsView
                bookings={userBookings}
                onRefresh={reloadBookings}
                onNavigate={navigateTab}
                onViewReport={handleViewReport}
                onDownloadReport={handleDownloadReport}
                notify={notify}
                initialSelectedId={selectedBookingId}
              />
            )}

            {activeTab === 'reports' && (
              <PatientReportsView
                bookings={userBookings}
                onViewReport={handleViewReport}
                onDownloadReport={handleDownloadReport}
                onNavigate={navigateTab}
              />
            )}

            {activeTab === 'profile' && (
              <PatientProfileView
                user={authUser || session.user}
                profile={profile}
                onSaveProfile={handleSaveProfile}
                notify={notify}
              />
            )}

            {activeTab === 'support' && (
              <PatientSupportView
                patientName={displayName}
                patientPhone={profile.mobile}
                notify={notify}
              />
            )}
          </>
        )}

        {/* Unauthenticated Patient Landing & Catalog Preview */}
        {!loading && !session && (
          <div className="space-y-6">
            <section className="rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 p-6 sm:p-10 text-white shadow-md">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" /> NABL Partner Diagnostics · Home Sample Collection
                  </span>
                  <h1 className="text-2xl sm:text-4xl font-bold leading-tight">
                    Book Diagnostic Tests, Track Appointments &amp; Download Reports Online
                  </h1>
                  <p className="text-sm sm:text-base text-blue-100">
                    Sign in with your MuftMadad patient account to schedule doorstep sample pickup, visit diagnostic centres, and access verified digital PDF reports.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <Link
                    href="/login?next=/labs"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-blue-700 shadow-sm hover:bg-blue-50"
                  >
                    Sign In to Book <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/20"
                  >
                    Create Patient Account
                  </Link>
                </div>
              </div>
            </section>

            {catalog && (
              <div className={cardClass + ' space-y-5'}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Available Diagnostic Tests &amp; Packages</h2>
                    <p className="text-xs text-slate-500">Live catalog pricing from MuftMadad diagnostic partners</p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      className={`${inputClass} pl-10`}
                      placeholder="Search tests or packages..."
                      value={publicSearch}
                      onChange={(e) => setPublicSearch(e.target.value)}
                    />
                  </div>
                </div>

                {catalog.tests.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">No diagnostic tests are published yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {catalog.tests
                      .filter((t) =>
                        `${t.name} ${t.includes || ''} ${t.sample_type || ''}`
                          .toLowerCase()
                          .includes(publicSearch.toLowerCase())
                      )
                      .map((t) => {
                        const isHomeAvail = t.home_collection !== false;
                        return (
                          <div
                            key={t.id}
                            className={`rounded-2xl border p-5 flex flex-col justify-between gap-3 ${
                              !isHomeAvail ? 'border-amber-200 bg-amber-50/40' : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                                  {t.kind === 'package' ? 'Package' : 'Test'}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    isHomeAvail
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-900'
                                  }`}
                                >
                                  {isHomeAvail ? 'Home Collection' : 'Lab Visit Only'}
                                </span>
                              </div>
                              <h3 className="font-bold text-slate-900">{t.name}</h3>
                              <p className="text-xs text-slate-500">
                                Specimen: <strong>{t.sample_type}</strong> · {t.turnaround_hours}h report
                              </p>
                              {t.preparation && (
                                <p className="text-xs text-amber-700">Prep: {t.preparation}</p>
                              )}
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                              <span className="text-lg font-extrabold text-blue-700">{rupees(t.price)}</span>
                              <Link
                                href="/login?next=/labs"
                                onClick={() => setPreselectedTestIds([t.id])}
                                className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Book Now
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Report PDF Viewer Modal */}
      {reportViewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-4xl h-[85vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="font-bold text-slate-900">
                  Medical Report — {reportViewer.booking.patient_name}
                </h3>
                <p className="text-xs text-slate-500">
                  {reportViewer.booking.items?.map((i) => i.name).join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadReport(reportViewer.booking)}
                  className={primaryBtn + ' py-2 text-xs'}
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={closeReportViewer}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              src={reportViewer.url}
              title="Diagnostic PDF Report"
              className="w-full flex-1 bg-slate-100"
            />
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl px-5 py-3.5 text-sm font-semibold text-white shadow-xl ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          )}
          <span>{toast.msg}</span>
          <button type="button" onClick={() => setToast(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
