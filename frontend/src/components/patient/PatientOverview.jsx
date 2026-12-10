'use client';

import React from 'react';
import {
  CalendarCheck2,
  Clock,
  CheckCircle2,
  FileText,
  FlaskConical,
  Download,
  UserCheck,
  HelpCircle,
  ArrowRight,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { title, rupees } from '@/lib/lab-api';
import {
  cardClass,
  primaryBtn,
  secondaryBtn,
  formatDateTime,
  getBookingCategory,
  getStatusBadgeStyle,
} from './patientPortalUtils';

export default function PatientOverview({
  patientName,
  bookings,
  onNavigate,
  onSelectBooking,
  onDownloadReport,
}) {
  const totalBookings = bookings.length;
  const upcomingBookings = bookings.filter((b) => getBookingCategory(b.status) === 'upcoming');
  const completedBookings = bookings.filter((b) => getBookingCategory(b.status) === 'completed');
  const reportsAvailable = bookings.filter((b) => b.has_report && b.status === 'report_ready');

  const nextAppointment = [...upcomingBookings].sort(
    (a, b) => new Date(a.collection_at) - new Date(b.collection_at)
  )[0];

  const stats = [
    {
      label: 'Total Bookings',
      value: totalBookings,
      sub: 'All diagnostic orders',
      icon: CalendarCheck2,
      target: 'bookings',
      primary: true,
    },
    {
      label: 'Upcoming Appointments',
      value: upcomingBookings.length,
      sub: 'Scheduled collections',
      icon: Clock,
      target: 'bookings',
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Completed Tests',
      value: completedBookings.length,
      sub: 'Processed & verified',
      icon: CheckCircle2,
      target: 'bookings',
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Available Reports',
      value: reportsAvailable.length,
      sub: 'Ready for PDF download',
      icon: FileText,
      target: 'reports',
      accent: 'bg-sky-50 text-sky-600',
    },
  ];

  const quickActions = [
    { label: 'Book Diagnostic Test', desc: 'Home collection or lab visit', icon: FlaskConical, target: 'book' },
    { label: 'Track My Bookings', desc: 'Live status & reschedule', icon: Clock, target: 'bookings' },
    { label: 'Download Reports', desc: 'Verified digital PDFs', icon: FileText, target: 'reports' },
    { label: 'Update Health Profile', desc: 'Allergies, meds & address', icon: UserCheck, target: 'profile' },
    { label: 'Help & Support', desc: 'Helpline & booking FAQs', icon: HelpCircle, target: 'support' },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 p-6 sm:p-8 text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5" /> MuftMadad Patient Health Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {patientName || 'Patient'}
            </h1>
            <p className="text-sm sm:text-base text-blue-100 max-w-2xl">
              Manage your health tests, appointments and medical reports in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700 shadow-sm hover:bg-blue-50 transition-all cursor-pointer"
            >
              <FlaskConical className="w-4 h-4" /> Book a Test
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-all cursor-pointer"
            >
              <FileText className="w-4 h-4" /> View Reports
            </button>
          </div>
        </div>
      </section>

      {/* 4 Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              type="button"
              onClick={() => onNavigate(s.target)}
              className={`rounded-2xl p-5 text-left transition-all hover:scale-[1.02] cursor-pointer ${
                s.primary
                  ? 'bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-md'
                  : 'border border-slate-100 bg-white shadow-sm hover:border-blue-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold ${s.primary ? 'text-blue-100' : 'text-slate-500'}`}>
                  {s.label}
                </span>
                <div className={`p-2 rounded-xl ${s.primary ? 'bg-white/20 text-white' : s.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className={`mt-3 text-3xl font-bold ${s.primary ? 'text-white' : 'text-slate-900'}`}>
                {s.value}
              </p>
              <p className={`mt-1 text-xs ${s.primary ? 'text-blue-100' : 'text-slate-400'}`}>{s.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Upcoming Appointment + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className={`${cardClass} lg:col-span-2 space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Upcoming Appointment</h2>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              All bookings →
            </button>
          </div>

          {!nextAppointment ? (
            <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/40 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-800">No upcoming diagnostic appointments</p>
                <p className="text-xs text-slate-500 mt-1">
                  Schedule a home sample collection or lab visit in minutes.
                </p>
              </div>
              <button type="button" onClick={() => onNavigate('book')} className={primaryBtn}>
                Book a Test
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/70 to-white p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(nextAppointment.status)}`}>
                      {title(nextAppointment.status)}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      #{String(nextAppointment.id).slice(0, 8)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">{nextAppointment.patient_name}</h3>
                  <p className="text-sm text-slate-600">
                    {nextAppointment.items?.map((i) => i.name).join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-blue-700">Scheduled</p>
                  <p className="text-sm font-bold text-slate-900">{formatDateTime(nextAppointment.collection_at)}</p>
                  <p className="text-xs font-bold text-slate-700 mt-1">{rupees(nextAppointment.total)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-100 pt-3 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  {nextAppointment.address}, {nextAppointment.area_name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectBooking(nextAppointment.id);
                    onNavigate('bookings');
                  }}
                  className={secondaryBtn + ' py-1.5 text-xs'}
                >
                  Track &amp; Manage <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className={`${cardClass} space-y-3`}>
          <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
          <div className="space-y-2.5">
            {quickActions.map((qa) => {
              const Icon = qa.icon;
              return (
                <button
                  key={qa.label}
                  type="button"
                  onClick={() => onNavigate(qa.target)}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-left hover:border-blue-200 hover:bg-blue-50/50 transition-all cursor-pointer"
                >
                  <div className="rounded-xl bg-blue-600/10 p-2.5 text-blue-600 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-800">{qa.label}</p>
                    <p className="text-xs text-slate-500">{qa.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Test Bookings + Recent Medical Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Test Bookings</h2>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View all →
            </button>
          </div>
          {bookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No diagnostic bookings yet. Click &ldquo;Book a Test&rdquo; to schedule your first test.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.slice(0, 4).map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">
                      {b.items?.map((i) => i.name).join(', ') || 'Diagnostic Test'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {b.patient_name} · {formatDateTime(b.collection_at)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(b.status)}`}>
                      {title(b.status)}
                    </span>
                    <p className="text-xs font-bold text-slate-700">{rupees(b.total)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Medical Reports</h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              All reports →
            </button>
          </div>
          {reportsAvailable.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Completed test reports will appear here as soon as the lab publishes them.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {reportsAvailable.slice(0, 4).map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">
                      {b.items?.map((i) => i.name).join(', ')}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {b.patient_name} · {b.laboratory_name || 'Diagnostic Lab'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDownloadReport(b)}
                    className={secondaryBtn + ' py-1.5 px-3 text-xs shrink-0'}
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" /> PDF
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
