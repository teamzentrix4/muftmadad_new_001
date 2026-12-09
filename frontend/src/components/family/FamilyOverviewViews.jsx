'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  UsersRound,
  Users,
  Building2,
  Gem,
  HeartPulse,
  AlertCircle,
  RefreshCw,
  UserPlus,
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  QrCode,
  FileText,
  Siren,
  MapPin,
  Phone,
  Mail,
  Briefcase,
  Calendar,
  Activity,
} from 'lucide-react';
import { useFamily } from './FamilyContext';
import {
  RELATIONSHIP_OPTIONS,
  calculateMemberCompletion,
  calculateFamilyCompletion,
  formatINR,
  formatDate,
} from '@/data/familyPortalData';
import {
  validateName,
  validateMobile,
  validateEmail,
  validateDob,
  validateAddress,
  validateSelect,
  sanitizePhoneInput,
  focusFirstInvalidField,
  inputErrorBorder,
} from '@/lib/form-validation';
import {
  gradCard,
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  StatusBadge,
  AvatarBadge,
  ConfirmDeleteModal,
  Modal,
  EmptyState,
  SearchFilterBar,
  Field,
  FileUploadBox,
} from './FamilyUI';

/* ─── A1. Family Overview Dashboard ──────────────────────────────────────────*/
export function FamilyOverviewPage() {
  const {
    data,
    refreshing,
    refreshPortal,
    openMemberProfile,
    openFamilyDetails,
    onNavigate,
  } = useFamily();
  const [memberSearch, setMemberSearch] = useState('');

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const pendingItems = useMemo(() => {
    const items = [];
    data.families.forEach((f) => {
      if (!f.kycVerified) {
        items.push({
          id: `kyc-${f.id}`,
          title: `${f.familyName} KYC Verification Pending`,
          detail: `Family ID ${f.uniqueId} requires KYC verification`,
          actionLabel: 'Verify ID',
          target: 'family-id-verify',
          severity: 'amber',
        });
      }
    });
    data.members.forEach((m) => {
      const pct = calculateMemberCompletion(m, data);
      if (pct < 75) {
        items.push({
          id: `comp-${m.id}`,
          title: `${m.fullName} profile is ${pct}% complete`,
          detail: `Missing medical, asset or document records (${m.relationship})`,
          actionLabel: 'Complete Profile',
          onClick: () => openMemberProfile(m.id),
          severity: 'blue',
        });
      }
    });
    data.properties.forEach((p) => {
      if (p.documentStatus !== 'Verified') {
        items.push({
          id: `prop-${p.id}`,
          title: `${p.title} — ${p.documentStatus}`,
          detail: `Property registration ${p.registrationNumber} awaits document verification`,
          actionLabel: 'Review Property',
          target: 'family-prop-all',
          severity: 'amber',
        });
      }
    });
    data.emergencyRequests.forEach((er) => {
      if (er.approvalStatus === 'Pending Approval') {
        items.push({
          id: `emg-${er.id}`,
          title: `${er.emergencyType} Request: ${er.memberName}`,
          detail: `Requested by ${er.requestingPerson} (${er.verificationStatus})`,
          actionLabel: 'Review Request',
          target: 'family-emg-requests',
          severity: 'rose',
        });
      }
    });
    return items;
  }, [data, openMemberProfile]);

  const statCards = [
    {
      label: 'Total Families',
      value: data.families.length,
      sub: 'Registered households',
      icon: UsersRound,
      target: 'family-all',
      primary: true,
    },
    {
      label: 'Total Family Members',
      value: data.members.length,
      sub: 'Active member profiles',
      icon: Users,
      target: 'family-members-all',
      color: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Total Properties',
      value: data.properties.length,
      sub: 'Individual & joint holdings',
      icon: Building2,
      target: 'family-prop-all',
      color: 'text-cyan-600 bg-cyan-50',
    },
    {
      label: 'Total Gold Assets',
      value: data.goldAssets.length,
      sub: `${data.goldAssets.reduce((s, g) => s + Number(g.weightGrams || 0), 0)}g tracked`,
      icon: Gem,
      target: 'family-gold-all',
      color: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Total Medical Records',
      value: data.medicalRecords.length,
      sub: 'Member health profiles',
      icon: HeartPulse,
      target: 'family-med-history',
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Pending Profile Updates',
      value: pendingItems.length,
      sub: 'Action items & reviews',
      icon: AlertCircle,
      target: 'family-emg-requests',
      color: 'text-rose-600 bg-rose-50',
    },
  ];

  const matchingMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return [];
    return data.members.filter((m) =>
      `${m.fullName} ${m.uniqueId} ${m.relationship} ${m.mobile}`.toLowerCase().includes(q)
    );
  }, [data.members, memberSearch]);

  const recentMembers = [...data.members].slice(0, 5);
  const totalPropertyValue = data.properties.reduce((s, p) => s + Number(p.estimatedValue || 0), 0);
  const totalGoldValue = data.goldAssets.reduce((s, g) => s + Number(g.estimatedValue || 0), 0);

  const quickActions = [
    { label: 'Add New Family', target: 'family-add', icon: UsersRound, bg: '#2563eb' },
    { label: 'Add Family Member', target: 'family-members-add', icon: UserPlus, bg: '#0891b2' },
    { label: 'Medical Records', target: 'family-med-history', icon: HeartPulse, bg: '#10b981' },
    { label: 'Add Property', target: 'family-prop-add', icon: Building2, bg: '#6366f1' },
    { label: 'Add Gold Asset', target: 'family-gold-add', icon: Gem, bg: '#f59e0b' },
    { label: 'Emergency Requests', target: 'family-emg-requests', icon: Siren, bg: '#e11d48' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <header className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              MuftMadad · Family Vault &amp; Health Registry
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">Family Portal</h1>
            <p className="mt-1 text-sm text-slate-500">
              Welcome back! Manage family members, individual medical histories, properties, gold, bank &amp; emergency access.
            </p>
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Calendar className="w-3.5 h-3.5" /> {todayLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search Family Member..."
                className={`${inputClass} pl-10`}
              />
              {matchingMembers.length > 0 && (
                <div className="absolute left-0 right-0 top-12 z-30 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100">
                  {matchingMembers.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMemberSearch('');
                        openMemberProfile(m.id);
                      }}
                      className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-blue-50 transition-colors"
                    >
                      <AvatarBadge name={m.fullName} photo={m.photo} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{m.fullName}</p>
                        <p className="truncate text-xs text-slate-500">
                          {m.relationship} · {m.uniqueId}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-blue-600 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('family-members-add')}
              className={primaryBtn}
            >
              <UserPlus className="w-4 h-4" /> Add Family Member
            </button>

            <button
              type="button"
              onClick={refreshPortal}
              disabled={refreshing}
              className={secondaryBtn}
              aria-label="Refresh Family Portal"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {/* 6 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              type="button"
              onClick={() => onNavigate(s.target)}
              className={`rounded-2xl p-5 text-left shadow-sm transition-all hover:scale-[1.02] cursor-pointer ${
                s.primary
                  ? 'text-white shadow-md'
                  : 'border border-slate-100 bg-white hover:border-blue-200'
              }`}
              style={s.primary ? { background: gradCard } : {}}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${s.primary ? 'text-blue-100' : 'text-slate-500'}`}>
                  {s.label}
                </span>
                <div
                  className={`p-2 rounded-xl ${
                    s.primary ? 'bg-white/20 text-white' : s.color
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className={`mt-3 text-3xl font-bold ${s.primary ? 'text-white' : 'text-slate-900'}`}>
                {refreshing ? '...' : s.value}
              </p>
              <p className={`mt-1 text-xs ${s.primary ? 'text-blue-100' : 'text-slate-400'}`}>
                {s.sub}
              </p>
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <section className={cardClass}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
          <span className="text-xs text-slate-400">One-click shortcuts</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.label}
                type="button"
                onClick={() => onNavigate(qa.target)}
                className="flex flex-col items-center gap-2.5 rounded-xl border-2 border-dashed border-slate-200 p-4 hover:border-blue-300 hover:bg-blue-50/60 transition-all group cursor-pointer"
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform"
                  style={{ background: qa.bg }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-700 text-center group-hover:text-blue-700">
                  {qa.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Grid: Family Overview + Profile Completion Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Family Overview */}
        <section className={`${cardClass} lg:col-span-2 space-y-4`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Family Overview</h2>
              <p className="text-xs text-slate-500">Registered families, assets &amp; verification status</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('family-all')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View all families →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-blue-50/70 p-4 border border-blue-100">
              <p className="text-xs font-semibold text-blue-700">Combined Property Value</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{formatINR(totalPropertyValue)}</p>
            </div>
            <div className="rounded-xl bg-amber-50/70 p-4 border border-amber-100">
              <p className="text-xs font-semibold text-amber-700">Combined Gold &amp; Valuables</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{formatINR(totalGoldValue)}</p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-4 border border-emerald-100">
              <p className="text-xs font-semibold text-emerald-700">Active Insurance Policies</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{data.insurances.length} Policies</p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {data.families.map((fam) => {
              const famMembers = data.members.filter((m) => m.familyId === fam.id);
              const head = famMembers.find((m) => m.id === fam.headMemberId) || famMembers[0];
              const pct = calculateFamilyCompletion(fam, data);
              return (
                <div
                  key={fam.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarBadge name={fam.familyName} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-sm text-slate-900">{fam.familyName}</p>
                        <span className="font-mono text-[11px] rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                          {fam.uniqueId}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Head: {head?.fullName || 'N/A'} · {famMembers.length} members · {fam.city}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <StatusBadge status={fam.idStatus} />
                      <p className="text-[11px] text-slate-400 mt-1">{pct}% profile ready</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openFamilyDetails(fam.id)}
                      className={secondaryBtn}
                    >
                      Open
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Profile Completion Status */}
        <section className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Profile Completion Status</h2>
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="space-y-4">
            {data.families.map((fam) => {
              const pct = calculateFamilyCompletion(fam, data);
              return (
                <div key={fam.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{fam.familyName}</span>
                    <span className="font-bold text-blue-700">{pct}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: gradCard }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {pct >= 80
                      ? 'Well-documented family vault'
                      : 'Add missing medical, bank or document records'}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Individual Member Snapshot
            </p>
            {data.members.slice(0, 4).map((m) => {
              const pct = calculateMemberCompletion(m, data);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => openMemberProfile(m.id)}
                  className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-left hover:bg-blue-50 transition-colors"
                >
                  <span className="text-xs font-semibold text-slate-700 truncate">{m.fullName}</span>
                  <span className="text-xs font-bold text-emerald-700">{pct}%</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Grid: Recently Added Members + Pending Information + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recently Added Members */}
        <section className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recently Added Members</h2>
            <button
              type="button"
              onClick={() => onNavigate('family-members-all')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              All →
            </button>
          </div>
          <div className="space-y-3">
            {recentMembers.map((m) => {
              const med = data.medicalRecords.find((r) => r.memberId === m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => openMemberProfile(m.id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left hover:border-blue-200 hover:bg-blue-50/40 transition-all"
                >
                  <AvatarBadge name={m.fullName} photo={m.photo} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">{m.fullName}</p>
                    <p className="truncate text-xs text-slate-500">
                      {m.relationship} · {m.uniqueId}
                    </p>
                  </div>
                  {med?.bloodGroup && (
                    <span className="rounded-lg bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700">
                      {med.bloodGroup}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Pending Information */}
        <section className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Pending Information</h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              {pendingItems.length} items
            </span>
          </div>
          {pendingItems.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 p-6 text-center text-sm text-emerald-700 font-medium">
              All family profiles and documents are up to date!
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {pendingItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800">{item.title}</p>
                    <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500">{item.detail}</p>
                  <button
                    type="button"
                    onClick={() => (item.onClick ? item.onClick() : onNavigate(item.target))}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    {item.actionLabel} →
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Activity */}
        <section className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('family-activities')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              History →
            </button>
          </div>
          <ol className="space-y-3 border-l-2 border-blue-200 pl-4">
            {data.activities.slice(0, 5).map((act) => (
              <li key={act.id} className="text-xs space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800">{act.actor}</span>
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                    {act.category}
                  </span>
                </div>
                <p className="text-slate-600">{act.action}</p>
                <p className="text-[11px] text-slate-400">{act.timestamp}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

/* ─── A2. Family Statistics Page ─────────────────────────────────────────────*/
export function FamilyStatisticsPage() {
  const { data } = useFamily();

  const bloodCounts = data.medicalRecords.reduce((acc, r) => {
    if (r.bloodGroup) acc[r.bloodGroup] = (acc[r.bloodGroup] || 0) + 1;
    return acc;
  }, {});

  const propByCategory = ['Residential Property', 'Commercial Property', 'Agricultural Land'].map(
    (cat) => ({
      cat,
      count: data.properties.filter((p) => p.category === cat).length,
      value: data.properties
        .filter((p) => p.category === cat)
        .reduce((s, p) => s + Number(p.estimatedValue || 0), 0),
    })
  );

  const totalFinValue = data.financials
    .filter((f) => f.category !== 'Loans & Liabilities')
    .reduce((s, f) => s + Number(f.balanceOrValue || 0), 0);
  const totalLoans = data.financials
    .filter((f) => f.category === 'Loans & Liabilities')
    .reduce((s, f) => s + Number(f.balanceOrValue || 0), 0);

  return (
    <div className="space-y-6">
      <div className={cardClass}>
        <h2 className="text-xl font-bold text-slate-900">Family Statistics &amp; Portfolio Analytics</h2>
        <p className="text-sm text-slate-500 mt-1">
          Consolidated demographics, medical coverage, real estate, gold &amp; financial metrics across all registered families.
        </p>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-blue-50 p-4 border border-blue-100">
            <p className="text-xs font-semibold text-blue-700">Average Family Size</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {data.families.length ? (data.members.length / data.families.length).toFixed(1) : 0} Members
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-100">
            <p className="text-xs font-semibold text-emerald-700">Financial Assets</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{formatINR(totalFinValue)}</p>
          </div>
          <div className="rounded-xl bg-rose-50 p-4 border border-rose-100">
            <p className="text-xs font-semibold text-rose-700">Total Liabilities / Loans</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{formatINR(totalLoans)}</p>
          </div>
          <div className="rounded-xl bg-cyan-50 p-4 border border-cyan-100">
            <p className="text-xs font-semibold text-cyan-700">Total Insurance Cover</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatINR(data.insurances.reduce((s, i) => s + Number(i.sumAssured || 0), 0))}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={cardClass}>
          <h3 className="text-base font-bold text-slate-900 mb-4">Property Distribution by Category</h3>
          <div className="space-y-4">
            {propByCategory.map((item) => (
              <div key={item.cat} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {item.cat} ({item.count})
                  </span>
                  <span className="font-bold text-slate-900">{formatINR(item.value)}</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, item.count * 25)}%`,
                      background: gradCard,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-base font-bold text-slate-900 mb-4">Blood Group Directory Summary</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(bloodCounts).map(([bg, count]) => (
              <div key={bg} className="rounded-xl border border-slate-100 bg-rose-50/50 p-3 text-center">
                <p className="text-lg font-extrabold text-rose-700">{bg}</p>
                <p className="text-xs text-slate-600 mt-0.5">{count} Member(s)</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── A3. Recent Activities Page ─────────────────────────────────────────────*/
export function FamilyActivitiesPage() {
  const { data } = useFamily();
  const [filterCat, setFilterCat] = useState('All');
  const categories = ['All', ...Array.from(new Set(data.activities.map((a) => a.category)))];

  const filtered = data.activities.filter(
    (a) => filterCat === 'All' || a.category === filterCat
  );

  return (
    <div className={cardClass + ' space-y-5'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Recent Family Activities</h2>
          <p className="text-sm text-slate-500">Audit trail of family registrations, medical updates, asset edits &amp; emergency reviews.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                filterCat === cat
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {filtered.map((act) => (
          <div key={act.id} className="flex flex-wrap items-start justify-between gap-3 py-3.5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-xl bg-blue-50 p-2 text-blue-600">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{act.action}</p>
                <p className="text-xs text-slate-500 mt-0.5">Actor: {act.actor}</p>
              </div>
            </div>
            <div className="text-right">
              <StatusBadge status={act.category} />
              <p className="text-xs text-slate-400 mt-1">{act.timestamp}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── B1. All Families Page ──────────────────────────────────────────────────*/
export function AllFamiliesPage() {
  const { data, openFamilyDetails, updateFamily, deleteFamily, onNavigate } = useFamily();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editFam, setEditFam] = useState(null);
  const [editFamErrors, setEditFamErrors] = useState({});
  const editFamRef = useRef(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = data.families.filter((f) => {
    const head = data.members.find((m) => m.id === f.headMemberId);
    const matchesSearch = `${f.familyName} ${f.uniqueId} ${f.city} ${head?.fullName || ''}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || f.idStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">All Registered Families</h2>
            <p className="text-sm text-slate-500">Manage family records, unique family IDs, and KYC verification status.</p>
          </div>
          <button type="button" onClick={() => onNavigate('family-add')} className={primaryBtn}>
            <Plus className="w-4 h-4" /> Add New Family
          </button>
        </div>

        <SearchFilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Search by family name, Unique ID, city or family head..."
        >
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${inputClass} sm:w-48`}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending Verification">Pending Verification</option>
          </select>
        </SearchFilterBar>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No families found"
          description="Try adjusting your search or register a new family using the multi-step wizard."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((fam) => {
            const members = data.members.filter((m) => m.familyId === fam.id);
            const head = members.find((m) => m.id === fam.headMemberId) || members[0];
            const propsCount = data.properties.filter((p) => p.familyId === fam.id).length;
            const goldCount = data.goldAssets.filter((g) => g.familyId === fam.id).length;
            const pct = calculateFamilyCompletion(fam, data);

            return (
              <div key={fam.id} className={`${cardClass} flex flex-col justify-between space-y-4`}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <AvatarBadge name={fam.familyName} size="md" />
                      <div>
                        <h3 className="font-bold text-slate-900">{fam.familyName}</h3>
                        <p className="font-mono text-xs font-semibold text-blue-700">{fam.uniqueId}</p>
                      </div>
                    </div>
                    <StatusBadge status={fam.idStatus} />
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                    <p><strong>Family Head:</strong> {head?.fullName || 'Unassigned'}</p>
                    <p><strong>Location:</strong> {fam.city}</p>
                    <p><strong>Registered:</strong> {formatDate(fam.registeredAt)}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-blue-50/70 py-2">
                      <p className="font-bold text-blue-800">{members.length}</p>
                      <p className="text-[11px] text-slate-500">Members</p>
                    </div>
                    <div className="rounded-lg bg-cyan-50/70 py-2">
                      <p className="font-bold text-cyan-800">{propsCount}</p>
                      <p className="text-[11px] text-slate-500">Properties</p>
                    </div>
                    <div className="rounded-lg bg-amber-50/70 py-2">
                      <p className="font-bold text-amber-800">{goldCount}</p>
                      <p className="text-[11px] text-slate-500">Gold Assets</p>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500">Profile Completion</span>
                      <span className="font-bold text-slate-800">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: gradCard }} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openFamilyDetails(fam.id)}
                    className={`${primaryBtn} flex-1 py-2 text-xs`}
                  >
                    <Eye className="w-3.5 h-3.5" /> View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditFam({ ...fam })}
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    title="Edit Family"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(fam)}
                    className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    title="Delete Family"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(editFam)} title="Edit Family Details" onClose={() => { setEditFam(null); setEditFamErrors({}); }}>
        {editFam && (
          <form
            ref={editFamRef}
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const errs = {
                familyName: validateName(editFam.familyName, { required: true, label: 'Family Name' }),
                city: validateAddress(editFam.city, { required: true, minLength: 2, label: 'City / Region' }),
              };
              const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
              setEditFamErrors(filtered);
              if (Object.keys(filtered).length > 0) {
                focusFirstInvalidField(filtered, editFamRef.current);
                return;
              }
              updateFamily(editFam.id, {
                familyName: editFam.familyName.trim(),
                city: editFam.city.trim(),
                idStatus: editFam.idStatus,
                kycVerified: editFam.idStatus === 'Active',
              });
              setEditFam(null);
              setEditFamErrors({});
            }}
          >
            <Field label="Family Name" required error={editFamErrors.familyName}>
              <input
                name="familyName"
                required
                className={inputErrorBorder(editFamErrors.familyName, inputClass)}
                value={editFam.familyName}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditFam({ ...editFam, familyName: val });
                  if (editFamErrors.familyName) setEditFamErrors({ ...editFamErrors, familyName: validateName(val, { required: true, label: 'Family Name' }) });
                }}
                onBlur={() => setEditFamErrors({ ...editFamErrors, familyName: validateName(editFam.familyName, { required: true, label: 'Family Name' }) })}
              />
            </Field>
            <Field label="City / Region" required error={editFamErrors.city}>
              <input
                name="city"
                required
                className={inputErrorBorder(editFamErrors.city, inputClass)}
                value={editFam.city}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditFam({ ...editFam, city: val });
                  if (editFamErrors.city) setEditFamErrors({ ...editFamErrors, city: validateAddress(val, { required: true, minLength: 2, label: 'City / Region' }) });
                }}
                onBlur={() => setEditFamErrors({ ...editFamErrors, city: validateAddress(editFam.city, { required: true, minLength: 2, label: 'City / Region' }) })}
              />
            </Field>
            <Field label="ID Verification Status">
              <select
                className={inputClass}
                value={editFam.idStatus}
                onChange={(e) => setEditFam({ ...editFam, idStatus: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Pending Verification">Pending Verification</option>
                <option value="Suspended">Suspended</option>
              </select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditFam(null)} className={secondaryBtn}>
                Cancel
              </button>
              <button type="submit" className={primaryBtn}>
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.familyName}?`}
        message="Deleting this family will also remove its member profiles, medical histories, and asset records from the demo vault."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteFamily(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* ─── B3. Family Details Page ────────────────────────────────────────────────*/
export function FamilyDetailsPage() {
  const { data, selectedFamilyId, setSelectedFamilyId, openMemberProfile, onNavigate } = useFamily();
  const family = data.families.find((f) => f.id === selectedFamilyId) || data.families[0];

  if (!family) {
    return (
      <EmptyState
        icon={UsersRound}
        title="No families registered"
        description="Register a family first to view detailed household records."
        action={
          <button type="button" onClick={() => onNavigate('family-add')} className={primaryBtn}>
            Add New Family
          </button>
        }
      />
    );
  }

  const members = data.members.filter((m) => m.familyId === family.id);
  const head = members.find((m) => m.id === family.headMemberId) || members[0];
  const props = data.properties.filter((p) => p.familyId === family.id);
  const golds = data.goldAssets.filter((g) => g.familyId === family.id);
  const fins = data.financials.filter((f) => f.familyId === family.id);
  const policies = data.insurances.filter((i) => i.familyId === family.id);
  const docs = data.documents.filter((d) => d.familyId === family.id);

  return (
    <div className="space-y-6">
      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AvatarBadge name={family.familyName} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold text-slate-900">{family.familyName}</h2>
                <StatusBadge status={family.idStatus} />
              </div>
              <p className="font-mono text-xs font-bold text-blue-700 mt-1">{family.uniqueId}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Head: {head?.fullName} · {family.city} · Registered {formatDate(family.registeredAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={family.id}
              onChange={(e) => setSelectedFamilyId(e.target.value)}
              className={`${inputClass} w-auto min-w-[200px]`}
            >
              {data.families.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.familyName} ({f.uniqueId})
                </option>
              ))}
            </select>
            <button type="button" onClick={() => onNavigate('family-members-add')} className={primaryBtn}>
              <UserPlus className="w-4 h-4" /> Add Member
            </button>
          </div>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          ['Members', members.length],
          ['Properties', props.length],
          ['Gold Assets', golds.length],
          ['Financial Accounts', fins.length],
          ['Insurance Policies', policies.length],
          ['Documents', docs.length],
        ].map(([label, val]) => (
          <div key={label} className={cardClass + ' p-4 text-center'}>
            <p className="text-2xl font-bold text-slate-900">{val}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Member Roster */}
      <div className={cardClass + ' space-y-4'}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">Family Members ({members.length})</h3>
          <button
            type="button"
            onClick={() => onNavigate('family-members-relationships')}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            View Relationship Map →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {members.map((m) => {
            const med = data.medicalRecords.find((r) => r.memberId === m.id);
            const pct = calculateMemberCompletion(m, data);
            return (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge name={m.fullName} photo={m.photo} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-slate-900 truncate">{m.fullName}</p>
                      {m.isHead && (
                        <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                          HEAD
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{m.relationship} · {m.occupation || 'Member'}</p>
                    <p className="font-mono text-[11px] text-blue-700 mt-0.5">
                      {m.uniqueId} {med?.bloodGroup ? `· ${med.bloodGroup}` : ''} · {pct}% complete
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openMemberProfile(m.id)}
                  className={secondaryBtn}
                >
                  Profile
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ─── B4. Family Head Information Page ───────────────────────────────────────*/
export function FamilyHeadPage() {
  const { data, selectedFamilyId, setSelectedFamilyId, updateMember, openMemberProfile } = useFamily();
  const family = data.families.find((f) => f.id === selectedFamilyId) || data.families[0];
  const head = data.members.find((m) => m.id === family?.headMemberId);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(head || {});
  const [headErrors, setHeadErrors] = useState({});
  const headFormRef = useRef(null);

  if (!family || !head) {
    return <EmptyState icon={Users} title="No Family Head found" description="Select or register a family first." />;
  }

  return (
    <div className={cardClass + ' space-y-6'}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-4">
          <AvatarBadge name={head.fullName} photo={head.photo} size="lg" />
          <div>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
              Family Head · {family.familyName}
            </span>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">{head.fullName}</h2>
            <p className="font-mono text-xs text-slate-500">
              Head ID: {head.uniqueId} · Family ID: {family.uniqueId}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={family.id}
            onChange={(e) => {
              const newFamId = e.target.value;
              setSelectedFamilyId(newFamId);
              const nextFam = data.families.find((x) => x.id === newFamId);
              const nextHead = data.members.find((m) => m.id === nextFam?.headMemberId);
              if (nextHead) setForm(nextHead);
              setEditing(false);
            }}
            className={`${inputClass} w-auto`}
          >
            {data.families.map((f) => (
              <option key={f.id} value={f.id}>
                {f.familyName}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setForm(head);
              setEditing(!editing);
            }}
            className={secondaryBtn}
          >
            <Pencil className="w-4 h-4" /> {editing ? 'Cancel' : 'Edit Head Info'}
          </button>
          <button type="button" onClick={() => openMemberProfile(head.id)} className={primaryBtn}>
            Full 8-Tab Profile
          </button>
        </div>
      </div>

      {editing ? (
        <form
          ref={headFormRef}
          noValidate
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const errs = {
              fullName: validateName(form.fullName, { required: true, label: 'Full Name' }),
              mobile: validateMobile(form.mobile, { required: true, allowInternational: true, label: 'Mobile Number' }),
              email: validateEmail(form.email, { required: false, label: 'Email' }),
              emergencyContact: validateMobile(form.emergencyContact, { required: false, allowInternational: true, label: 'Emergency Contact' }),
            };
            const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
            setHeadErrors(filtered);
            if (Object.keys(filtered).length > 0) {
              focusFirstInvalidField(filtered, headFormRef.current);
              return;
            }
            updateMember(head.id, form);
            setEditing(false);
            setHeadErrors({});
          }}
        >
          <Field label="Full Name" required error={headErrors.fullName}>
            <input
              name="fullName"
              required
              className={inputErrorBorder(headErrors.fullName, inputClass)}
              value={form.fullName || ''}
              onChange={(e) => {
                const next = { ...form, fullName: e.target.value };
                setForm(next);
                if (headErrors.fullName) setHeadErrors({ ...headErrors, fullName: validateName(next.fullName, { required: true, label: 'Full Name' }) });
              }}
              onBlur={() => setHeadErrors({ ...headErrors, fullName: validateName(form.fullName, { required: true, label: 'Full Name' }) })}
            />
          </Field>
          <Field label="Mobile Number" required error={headErrors.mobile}>
            <input
              name="mobile"
              required
              type="tel"
              inputMode="tel"
              className={inputErrorBorder(headErrors.mobile, inputClass)}
              value={form.mobile || ''}
              onChange={(e) => {
                const next = { ...form, mobile: sanitizePhoneInput(e.target.value, { allowInternational: true }) };
                setForm(next);
                if (headErrors.mobile) setHeadErrors({ ...headErrors, mobile: validateMobile(next.mobile, { required: true, allowInternational: true, label: 'Mobile Number' }) });
              }}
              onBlur={() => setHeadErrors({ ...headErrors, mobile: validateMobile(form.mobile, { required: true, allowInternational: true, label: 'Mobile Number' }) })}
            />
          </Field>
          <Field label="Email" error={headErrors.email}>
            <input
              name="email"
              type="email"
              className={inputErrorBorder(headErrors.email, inputClass)}
              value={form.email || ''}
              onChange={(e) => {
                const next = { ...form, email: e.target.value };
                setForm(next);
                if (headErrors.email) setHeadErrors({ ...headErrors, email: validateEmail(next.email, { required: false, label: 'Email' }) });
              }}
              onBlur={() => setHeadErrors({ ...headErrors, email: validateEmail(form.email, { required: false, label: 'Email' }) })}
            />
          </Field>
          <Field label="Occupation">
            <input
              className={inputClass}
              value={form.occupation || ''}
              onChange={(e) => setForm({ ...form, occupation: e.target.value })}
            />
          </Field>
          <Field label="Current Address">
            <input
              className={inputClass}
              value={form.currentAddress || ''}
              onChange={(e) => setForm({ ...form, currentAddress: e.target.value })}
            />
          </Field>
          <Field label="Emergency Contact" error={headErrors.emergencyContact}>
            <input
              name="emergencyContact"
              type="tel"
              inputMode="tel"
              className={inputErrorBorder(headErrors.emergencyContact, inputClass)}
              value={form.emergencyContact || ''}
              onChange={(e) => {
                const next = { ...form, emergencyContact: sanitizePhoneInput(e.target.value, { allowInternational: true }) };
                setForm(next);
                if (headErrors.emergencyContact) setHeadErrors({ ...headErrors, emergencyContact: validateMobile(next.emergencyContact, { required: false, allowInternational: true, label: 'Emergency Contact' }) });
              }}
              onBlur={() => setHeadErrors({ ...headErrors, emergencyContact: validateMobile(form.emergencyContact, { required: false, allowInternational: true, label: 'Emergency Contact' }) })}
            />
          </Field>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="submit" className={primaryBtn}>
              Save Family Head Info
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          {[
            ['Date of Birth', formatDate(head.dob), Calendar],
            ['Gender', head.gender, Users],
            ['Mobile Number', head.mobile, Phone],
            ['Email Address', head.email || 'Not provided', Mail],
            ['Occupation', head.occupation || 'Not specified', Briefcase],
            ['Emergency Contact', head.emergencyContact || 'Not set', Siren],
            ['Current Address', head.currentAddress, MapPin],
            ['Permanent Address', head.permanentAddress, MapPin],
          ].map(([label, val, Icon]) => (
            <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Icon className="w-3.5 h-3.5 text-blue-600" /> {label}
              </p>
              <p className="mt-1.5 font-semibold text-slate-800">{val}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── C1. All Members Page ───────────────────────────────────────────────────*/
export function AllMembersPage() {
  const { data, openMemberProfile, deleteMember, onNavigate } = useFamily();
  const [search, setSearch] = useState('');
  const [familyFilter, setFamilyFilter] = useState('All');
  const [relationFilter, setRelationFilter] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = data.members.filter((m) => {
    const fam = data.families.find((f) => f.id === m.familyId);
    const matchesSearch = `${m.fullName} ${m.uniqueId} ${m.mobile} ${m.occupation} ${fam?.familyName || ''}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesFam = familyFilter === 'All' || m.familyId === familyFilter;
    const matchesRel = relationFilter === 'All' || m.relationship === relationFilter;
    return matchesSearch && matchesFam && matchesRel;
  });

  return (
    <div className="space-y-5">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">All Family Members</h2>
            <p className="text-sm text-slate-500">Click any member to view their 8-tab profile, medical history, and asset records.</p>
          </div>
          <button type="button" onClick={() => onNavigate('family-members-add')} className={primaryBtn}>
            <UserPlus className="w-4 h-4" /> Add New Member
          </button>
        </div>

        <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search name, Unique ID, phone, occupation...">
          <select
            value={familyFilter}
            onChange={(e) => setFamilyFilter(e.target.value)}
            className={`${inputClass} sm:w-48`}
          >
            <option value="All">All Families</option>
            {data.families.map((f) => (
              <option key={f.id} value={f.id}>
                {f.familyName}
              </option>
            ))}
          </select>
          <select
            value={relationFilter}
            onChange={(e) => setRelationFilter(e.target.value)}
            className={`${inputClass} sm:w-44`}
          >
            <option value="All">All Relationships</option>
            <option value="Self (Family Head)">Family Head</option>
            {RELATIONSHIP_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </SearchFilterBar>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No matching members" description="Adjust filters or add a new member." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-4">Member</th>
                <th className="p-4">Family &amp; Relation</th>
                <th className="p-4">Unique Member ID</th>
                <th className="p-4">Blood &amp; Contact</th>
                <th className="p-4">Completion</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((m) => {
                const fam = data.families.find((f) => f.id === m.familyId);
                const med = data.medicalRecords.find((r) => r.memberId === m.id);
                const pct = calculateMemberCompletion(m, data);
                return (
                  <tr key={m.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => openMemberProfile(m.id)}
                        className="flex items-center gap-3 text-left"
                      >
                        <AvatarBadge name={m.fullName} photo={m.photo} size="sm" />
                        <div>
                          <p className="font-bold text-slate-900 hover:text-blue-600">{m.fullName}</p>
                          <p className="text-xs text-slate-500">{m.occupation || m.gender}</p>
                        </div>
                      </button>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-slate-800">{fam?.familyName}</p>
                      <p className="text-xs text-slate-500">{m.relationship}</p>
                    </td>
                    <td className="p-4">
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded-md">
                        {m.uniqueId}
                      </span>
                    </td>
                    <td className="p-4">
                      <p className="text-xs font-semibold text-slate-700">{m.mobile || '—'}</p>
                      {med?.bloodGroup && (
                        <span className="inline-block mt-1 rounded bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                          {med.bloodGroup}
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="w-28">
                        <div className="flex justify-between text-[11px] font-semibold mb-1">
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: gradCard }} />
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openMemberProfile(m.id)}
                        className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        View Profile
                      </button>
                      {!m.isHead && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete Member"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Remove ${deleteTarget?.fullName}?`}
        message="This will remove the member and their associated medical history from the family."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMember(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* ─── C2. Add New Member Page ────────────────────────────────────────────────*/
export function AddMemberPage() {
  const { data, selectedFamilyId, addMember, openMemberProfile, onNavigate } = useFamily();
  const [form, setForm] = useState({
    familyId: selectedFamilyId || data.families[0]?.id || '',
    fullName: '',
    dob: '',
    gender: 'Male',
    mobile: '',
    email: '',
    relationship: 'Son',
    occupation: '',
    currentAddress: '',
    photo: '',
    photoName: '',
  });
  const [errors, setErrors] = useState({});
  const addMemberFormRef = useRef(null);

  const validateAddField = (field, dataObj = form) => {
    switch (field) {
      case 'familyId':
        return validateSelect(dataObj.familyId, 'Family');
      case 'fullName':
        return validateName(dataObj.fullName, { required: true, label: 'Full Name' });
      case 'dob':
        return validateDob(dataObj.dob, { required: true, allowFuture: false, label: 'Date of Birth' });
      case 'mobile':
        return validateMobile(dataObj.mobile, { required: false, allowInternational: true, label: 'Mobile Number' });
      case 'email':
        return validateEmail(dataObj.email, { required: false, label: 'Email Address' });
      default:
        return '';
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    for (const f of ['familyId', 'fullName', 'dob', 'mobile', 'email']) {
      const msg = validateAddField(f);
      if (msg) errs[f] = msg;
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      focusFirstInvalidField(errs, addMemberFormRef.current);
      return;
    }
    const famHead = data.members.find((m) => m.familyId === form.familyId && m.isHead);
    const created = addMember({
      ...form,
      fullName: form.fullName.trim(),
      currentAddress: form.currentAddress || famHead?.currentAddress || '',
      permanentAddress: form.currentAddress || famHead?.permanentAddress || '',
      emergencyContact: famHead?.mobile || '',
    });
    if (created) openMemberProfile(created.id);
  };

  return (
    <div className={cardClass + ' max-w-3xl space-y-6'}>
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Add New Family Member</h2>
          <p className="text-sm text-slate-500">Add a member to an existing family and auto-generate their Unique Member ID.</p>
        </div>
        <button type="button" onClick={() => onNavigate('family-members-all')} className={secondaryBtn}>
          Back to Members
        </button>
      </div>

      <form ref={addMemberFormRef} noValidate onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Select Family" required error={errors.familyId}>
          <select
            name="familyId"
            className={inputErrorBorder(errors.familyId, inputClass)}
            value={form.familyId}
            onChange={(e) => {
              const next = { ...form, familyId: e.target.value };
              setForm(next);
              setErrors({ ...errors, familyId: validateAddField('familyId', next) });
            }}
          >
            {data.families.map((f) => (
              <option key={f.id} value={f.id}>
                {f.familyName} ({f.uniqueId})
              </option>
            ))}
          </select>
        </Field>

        <Field label="Relationship with Head of Family" required>
          <select
            className={inputClass}
            value={form.relationship}
            onChange={(e) => setForm({ ...form, relationship: e.target.value })}
          >
            {RELATIONSHIP_OPTIONS.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Full Name" required error={errors.fullName}>
          <input
            name="fullName"
            className={inputErrorBorder(errors.fullName, inputClass)}
            placeholder="e.g. Priya Sharma"
            value={form.fullName}
            onChange={(e) => {
              const next = { ...form, fullName: e.target.value };
              setForm(next);
              if (errors.fullName) setErrors({ ...errors, fullName: validateAddField('fullName', next) });
            }}
            onBlur={() => setErrors({ ...errors, fullName: validateAddField('fullName') })}
          />
        </Field>

        <Field label="Date of Birth" required error={errors.dob}>
          <input
            name="dob"
            type="date"
            max={new Date().toISOString().split('T')[0]}
            className={inputErrorBorder(errors.dob, inputClass)}
            value={form.dob}
            onChange={(e) => {
              const next = { ...form, dob: e.target.value };
              setForm(next);
              if (errors.dob) setErrors({ ...errors, dob: validateAddField('dob', next) });
            }}
            onBlur={() => setErrors({ ...errors, dob: validateAddField('dob') })}
          />
        </Field>

        <Field label="Gender" required>
          <select
            className={inputClass}
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </Field>

        <Field label="Mobile Number" error={errors.mobile}>
          <input
            name="mobile"
            type="tel"
            inputMode="tel"
            className={inputErrorBorder(errors.mobile, inputClass)}
            placeholder="+91 98XXXXXXXX"
            value={form.mobile}
            onChange={(e) => {
              const next = { ...form, mobile: sanitizePhoneInput(e.target.value, { allowInternational: true }) };
              setForm(next);
              if (errors.mobile) setErrors({ ...errors, mobile: validateAddField('mobile', next) });
            }}
            onBlur={() => setErrors({ ...errors, mobile: validateAddField('mobile') })}
          />
        </Field>

        <Field label="Email Address" error={errors.email}>
          <input
            name="email"
            type="email"
            className={inputErrorBorder(errors.email, inputClass)}
            placeholder="member@example.in"
            value={form.email}
            onChange={(e) => {
              const next = { ...form, email: e.target.value };
              setForm(next);
              if (errors.email) setErrors({ ...errors, email: validateAddField('email', next) });
            }}
            onBlur={() => setErrors({ ...errors, email: validateAddField('email') })}
          />
        </Field>

        <Field label="Occupation">
          <input
            className={inputClass}
            placeholder="e.g. Teacher, Student, Engineer"
            value={form.occupation}
            onChange={(e) => setForm({ ...form, occupation: e.target.value })}
          />
        </Field>

        <div className="sm:col-span-2">
          <Field label="Address (Leave blank to inherit Family Head address)">
            <input
              className={inputClass}
              placeholder="House no., street, city, state"
              value={form.currentAddress}
              onChange={(e) => setForm({ ...form, currentAddress: e.target.value })}
            />
          </Field>
        </div>

        <div className="sm:col-span-2">
          <Field label="Profile Photo">
            <FileUploadBox
              accept="image/*"
              label="Upload Member Photo (JPG / PNG)"
              currentName={form.photoName}
              onFileSelected={({ fileName, dataUrl }) =>
                setForm({ ...form, photoName: fileName, photo: dataUrl })
              }
            />
          </Field>
        </div>

        <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => onNavigate('family-members-all')} className={secondaryBtn}>
            Cancel
          </button>
          <button type="submit" className={primaryBtn}>
            <UserPlus className="w-4 h-4" /> Save &amp; Generate Member ID
          </button>
        </div>
      </form>
    </div>
  );
}

/* ─── C3. Member Relationships Page ──────────────────────────────────────────*/
export function MemberRelationshipsPage() {
  const { data, selectedFamilyId, setSelectedFamilyId, openMemberProfile } = useFamily();
  const family = data.families.find((f) => f.id === selectedFamilyId) || data.families[0];
  const members = data.members.filter((m) => m.familyId === family?.id);
  const head = members.find((m) => m.isHead) || members[0];
  const dependents = members.filter((m) => m.id !== head?.id);

  return (
    <div className="space-y-6">
      <div className={cardClass + ' flex flex-wrap items-center justify-between gap-4'}>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Member Relationships &amp; Family Tree</h2>
          <p className="text-sm text-slate-500">Visual relationship mapping centered around the Family Head.</p>
        </div>
        <select
          value={family?.id || ''}
          onChange={(e) => setSelectedFamilyId(e.target.value)}
          className={`${inputClass} w-auto min-w-[220px]`}
        >
          {data.families.map((f) => (
            <option key={f.id} value={f.id}>
              {f.familyName} ({f.uniqueId})
            </option>
          ))}
        </select>
      </div>

      {head && (
        <div className={cardClass + ' space-y-6'}>
          <div className="flex flex-col items-center">
            <div
              className="rounded-2xl p-5 text-white shadow-lg max-w-sm w-full text-center cursor-pointer"
              style={{ background: gradCard }}
              onClick={() => openMemberProfile(head.id)}
            >
              <div className="flex justify-center mb-2">
                <AvatarBadge name={head.fullName} photo={head.photo} size="lg" />
              </div>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold uppercase">
                Family Head
              </span>
              <h3 className="mt-2 text-lg font-bold">{head.fullName}</h3>
              <p className="text-xs text-blue-100">{head.occupation}</p>
              <p className="mt-1 font-mono text-xs text-white/90">{head.uniqueId}</p>
            </div>

            <div className="h-8 w-0.5 bg-blue-300" />
            <div className="h-0.5 w-3/4 max-w-3xl bg-blue-200" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {dependents.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => openMemberProfile(m.id)}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-left hover:border-blue-400 hover:bg-blue-50/40 transition-all"
              >
                <AvatarBadge name={m.fullName} photo={m.photo} size="md" />
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    {m.relationship}
                  </span>
                  <p className="mt-1 font-bold text-sm text-slate-900 truncate">{m.fullName}</p>
                  <p className="font-mono text-[11px] text-blue-700">{m.uniqueId}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
