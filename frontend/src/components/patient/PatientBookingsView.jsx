'use client';

import React, { useMemo, useState, useRef } from 'react';
import {
  Search,
  RefreshCw,
  Eye,
  CalendarClock,
  XCircle,
  Download,
  FileText,
  CheckCircle2,
  MapPin,
  X,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { labApi, rupees, title } from '@/lib/lab-api';
import FieldError from '@/components/ui/FieldError';
import { focusFirstInvalidField, inputErrorBorder } from '@/lib/form-validation';
import {
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  formatDateTime,
  getBookingCategory,
  getStatusBadgeStyle,
  getPaymentBadge,
  downloadBookingReceipt,
} from './patientPortalUtils';

const TABS = [
  { key: 'all', label: 'All Bookings' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function PatientBookingsView({
  bookings,
  onRefresh,
  onNavigate,
  onViewReport,
  onDownloadReport,
  notify,
  initialSelectedId = null,
}) {
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [detailBooking, setDetailBooking] = useState(() =>
    bookings.find((b) => b.id === initialSelectedId) || null
  );
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDateTime, setNewDateTime] = useState('');
  const [rescheduleError, setRescheduleError] = useState('');
  const rescheduleFormRef = useRef(null);

  const validateNewDateTime = (val) => {
    if (!val) return 'Collection date and time is required.';
    const dt = new Date(val);
    const maxDate = new Date(Date.now() + 90 * 86400000);
    if (!Number.isFinite(dt.getTime()) || dt <= new Date()) {
      return 'Please select a future date and time.';
    }
    if (dt > maxDate) {
      return 'Please choose a date within the next 90 days.';
    }
    return '';
  };

  const counts = useMemo(() => {
    const c = { all: bookings.length, upcoming: 0, pending: 0, completed: 0, cancelled: 0 };
    bookings.forEach((b) => {
      c[getBookingCategory(b.status)] += 1;
    });
    return c;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const cat = getBookingCategory(b.status);
      const matchTab = tab === 'all' || cat === tab;
      const matchSearch =
        !q ||
        `${b.id} ${b.patient_name} ${b.laboratory_name || ''} ${b.area_name || ''} ${(b.items || []).map((i) => i.name).join(' ')}`
          .toLowerCase()
          .includes(q);
      return matchTab && matchSearch;
    });
  }, [bookings, tab, search]);

  const openDetails = async (b) => {
    setDetailBooking(b);
    setLoadingEvents(true);
    try {
      const ev = await labApi(`/bookings/${b.id}/events`);
      setEvents(Array.isArray(ev) ? ev : []);
    } catch {
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      await labApi(`/bookings/${cancelTarget.id}/status`, {
        method: 'POST',
        body: {
          status: 'cancelled',
          note: cancelReason.trim() || 'Cancelled by patient from Patient Portal.',
        },
      });
      notify('Booking cancelled successfully.');
      setCancelTarget(null);
      setCancelReason('');
      await onRefresh();
    } catch (e) {
      notify(e.message || 'Could not cancel booking.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    const dtErr = validateNewDateTime(newDateTime);
    if (dtErr) {
      setRescheduleError(dtErr);
      focusFirstInvalidField({ newDateTime: dtErr }, rescheduleFormRef.current);
      return;
    }
    const dt = new Date(newDateTime);
    setRescheduleError('');
    setBusy(true);
    try {
      // Cancel existing uncollected booking and rebook cleanly with the new slot via real backend endpoints
      await labApi(`/bookings/${rescheduleTarget.id}/status`, {
        method: 'POST',
        body: {
          status: 'cancelled',
          note: `Rescheduled by patient to ${dt.toLocaleString('en-IN')}.`,
        },
      });
      await labApi('/bookings', {
        method: 'POST',
        body: {
          patient_name: rescheduleTarget.patient_name,
          phone: rescheduleTarget.phone,
          address: rescheduleTarget.address,
          area_id: String(rescheduleTarget.area_id),
          collection_mode:
            rescheduleTarget.collection_mode ||
            (String(rescheduleTarget.address || '').startsWith('[Lab Visit]') ? 'lab' : 'home'),
          collection_at: dt.toISOString(),
          test_ids: (rescheduleTarget.items || []).map((i) => i.test_id).filter(Boolean),
          request_key: crypto.randomUUID(),
        },
      });
      notify('Appointment rescheduled successfully!');
      setRescheduleTarget(null);
      setNewDateTime('');
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Unable to reschedule booking.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">My Bookings &amp; Reports</h2>
            <p className="text-sm text-slate-500">
              Track sample collection progress, download receipts, reschedule appointments, or access completed reports.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onRefresh} className={secondaryBtn}>
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            <button type="button" onClick={() => onNavigate('book')} className={primaryBtn}>
              Book New Test
            </button>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                tab === t.key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label} ({counts[t.key] || 0})
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Booking ID, patient name, test name, or lab..."
            className={`${inputClass} pl-10`}
          />
        </div>
      </div>

      {/* Bookings List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <Clock className="w-10 h-10 text-blue-500 mx-auto" />
          <p className="font-bold text-slate-800">No bookings in this category</p>
          <p className="text-xs text-slate-500">
            Book a diagnostic test or switch tabs to view other appointments.
          </p>
          <button type="button" onClick={() => onNavigate('book')} className={primaryBtn}>
            Book a Diagnostic Test
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const pay = getPaymentBadge(b);
            const canCancelOrReschedule =
              ['confirmed', 'assigned'].includes(b.status) && Number(b.paid_amount || 0) === 0;
            const isCompleted = b.status === 'report_ready';

            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm hover:border-blue-200 transition-all space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                        ID: {String(b.id).slice(0, 8)}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(b.status)}`}>
                        {title(b.status)}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pay.cls}`}>
                        {pay.label}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{b.patient_name}</h3>
                    <p className="text-sm text-slate-700 font-medium">
                      {b.items?.map((i) => i.name).join(', ') || 'Diagnostic Tests'}
                    </p>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                      <span>Lab: <strong>{b.laboratory_name || 'Partner Lab (Assigning)'}</strong></span>
                      <span>Appointment: <strong>{formatDateTime(b.collection_at)}</strong></span>
                      <span>
                        {b.collection_mode === 'lab' || String(b.address || '').startsWith('[Lab Visit]')
                          ? 'Lab Visit – No Home Collection Charges'
                          : `Home Sample Collection Fee: ${rupees(b.collection_fee || 0)}`}
                      </span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-400">Total Amount</p>
                    <p className="text-xl font-extrabold text-slate-900">{rupees(b.total)}</p>
                    {b.barcode && (
                      <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                        Barcode: {b.barcode}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" /> {b.address}, {b.area_name}
                  </span>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openDetails(b)}
                      className={secondaryBtn + ' py-1.5 px-3 text-xs'}
                    >
                      <Eye className="w-3.5 h-3.5" /> View Details
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadBookingReceipt(b, rupees)}
                      className={secondaryBtn + ' py-1.5 px-3 text-xs'}
                    >
                      <Download className="w-3.5 h-3.5" /> Receipt
                    </button>

                    {canCancelOrReschedule && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleTarget(b);
                            setNewDateTime('');
                          }}
                          className={secondaryBtn + ' py-1.5 px-3 text-xs'}
                        >
                          <CalendarClock className="w-3.5 h-3.5 text-blue-600" /> Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </>
                    )}

                    {isCompleted && b.has_report && (
                      <>
                        <button
                          type="button"
                          onClick={() => onViewReport(b)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" /> View Report
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadReport(b)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Download PDF
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Details Modal */}
      {detailBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Booking Details &amp; Live Tracking</h3>
                <p className="font-mono text-xs text-slate-500">Booking ID: {detailBooking.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-400 font-bold uppercase">Patient</span>
                  <p className="font-bold text-slate-900 mt-0.5">{detailBooking.patient_name}</p>
                  <p className="text-slate-500">{detailBooking.phone}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-400 font-bold uppercase">Appointment</span>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {formatDateTime(detailBooking.collection_at)}
                  </p>
                  <p className="text-slate-500">Lab: {detailBooking.laboratory_name || 'Pending assignment'}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                <p className="text-xs font-bold uppercase text-slate-500">Tests Ordered &amp; Fee Breakdown</p>
                {(detailBooking.items || []).map((item, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span>
                      {item.name} {item.sample_type ? `(${item.sample_type})` : ''}
                    </span>
                    <span className="font-bold">{rupees(item.price)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-slate-100 pt-2 text-xs text-slate-600">
                  <span>
                    {detailBooking.collection_mode === 'lab' || String(detailBooking.address || '').startsWith('[Lab Visit]')
                      ? 'Lab Visit – No Home Collection Charges'
                      : 'Home Sample Collection Fee'}
                  </span>
                  <span className="font-bold text-emerald-700">
                    {rupees(detailBooking.collection_fee || 0)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-blue-700">
                  <span>Total Payable</span>
                  <span>{rupees(detailBooking.total)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-slate-500">Status Timeline</p>
                {loadingEvents ? (
                  <p className="text-xs text-slate-500">Loading status events...</p>
                ) : events.length === 0 ? (
                  <p className="text-xs text-slate-500">Status: {title(detailBooking.status)}</p>
                ) : (
                  <ol className="space-y-2.5 border-l-2 border-blue-200 pl-4">
                    {events.map((ev, i) => (
                      <li key={i} className="text-xs">
                        <p className="font-bold text-slate-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {title(ev.status)}
                        </p>
                        <p className="text-slate-600">{ev.note}</p>
                        <p className="text-[11px] text-slate-400">{formatDateTime(ev.created_at)}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-rose-600 shrink-0" />
              <div>
                <h3 className="font-bold text-slate-900">Cancel Diagnostic Booking?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Only uncollected &amp; unpaid bookings can be cancelled online. Paid bookings require admin refund processing.
                </p>
              </div>
            </div>
            <textarea
              rows={2}
              className={inputClass}
              placeholder="Optional cancellation reason..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelTarget(null)} className={secondaryBtn}>
                Keep Booking
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleCancelBooking}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {busy ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            ref={rescheduleFormRef}
            noValidate
            onSubmit={handleReschedule}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">Reschedule Appointment</h3>
            <p className="text-xs text-slate-500">
              Current slot: {formatDateTime(rescheduleTarget.collection_at)}. Select a new date and time within 90 days.
            </p>
            <div>
              <input
                name="newDateTime"
                type="datetime-local"
                required
                className={inputErrorBorder(rescheduleError, inputClass)}
                value={newDateTime}
                onChange={(e) => {
                  setNewDateTime(e.target.value);
                  if (rescheduleError) setRescheduleError(validateNewDateTime(e.target.value));
                }}
                onBlur={() => setRescheduleError(validateNewDateTime(newDateTime))}
              />
              <FieldError error={rescheduleError} />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => { setRescheduleTarget(null); setRescheduleError(''); }}
                className={secondaryBtn}
              >
                Cancel
              </button>
              <button type="submit" disabled={busy} className={primaryBtn}>
                {busy ? 'Rescheduling...' : 'Confirm New Slot'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
