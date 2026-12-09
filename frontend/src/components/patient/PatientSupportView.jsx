'use client';

import React, { useState, useRef } from 'react';
import {
  PhoneCall,
  CalendarCheck,
  CreditCard,
  FileText,
  ChevronDown,
  Send,
  MessageSquareHeart,
} from 'lucide-react';
import { cardClass, inputClass, primaryBtn } from './patientPortalUtils';
import FieldError from '@/components/ui/FieldError';
import { validateMessage, focusFirstInvalidField, inputErrorBorder } from '@/lib/form-validation';

const FAQS = [
  {
    q: 'How do I book a home sample collection?',
    a: 'Go to Find Diagnostic Tests, select one or more tests, enter or confirm your patient details, choose Option A (Home Sample Collection), pick your preferred date and time slot, and confirm the booking.',
  },
  {
    q: 'What does "Lab Visit Only" mean on certain tests?',
    a: 'Some specialized tests require specialized equipment or immediate lab handling and cannot be collected at home. Please visit your nearest partner diagnostic lab or contact our helpline for assistance.',
  },
  {
    q: 'How and when will I receive my medical reports?',
    a: 'Once the diagnostic lab processes and verifies your sample, your digital PDF report becomes available under My Reports and My Bookings with instant download.',
  },
  {
    q: 'Can I cancel or reschedule my appointment?',
    a: 'Yes! Uncollected and unpaid bookings in Confirmed or Assigned status can be rescheduled or cancelled directly from the My Bookings page.',
  },
  {
    q: 'Can I book diagnostic tests for my parents or family members?',
    a: 'Yes. In Step 2 (Patient Information), toggle "Booking for someone else?" to enter the family member’s details without overwriting your own profile.',
  },
];

export default function PatientSupportView({ patientName, patientPhone, notify }) {
  const [openFaq, setOpenFaq] = useState(0);
  const [ticket, setTicket] = useState({
    category: 'Booking Assistance',
    bookingRef: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const msgErr = validateMessage(ticket.message, { required: true, minLength: 5, label: 'Query message' });
    if (msgErr) {
      setErrors({ message: msgErr });
      focusFirstInvalidField({ message: msgErr }, formRef.current);
      return;
    }
    setErrors({});
    setTicket({ category: 'Booking Assistance', bookingRef: '', message: '' });
    notify('Support request submitted! Our patient care desk will reach out shortly.');
  };

  return (
    <div className="space-y-6">
      {/* Support Channels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'Call Helpline',
            detail: '+91 1800-000-0000 (Toll-Free)',
            sub: 'Mon–Sun · 7:00 AM – 9:00 PM',
            icon: PhoneCall,
            bg: 'bg-blue-50 text-blue-600',
          },
          {
            title: 'Booking Assistance',
            detail: 'Slot changes & home pickup help',
            sub: 'Guidance on fasting & preparation',
            icon: CalendarCheck,
            bg: 'bg-emerald-50 text-emerald-600',
          },
          {
            title: 'Payment Assistance',
            detail: 'Pay at Collection & receipts',
            sub: 'Refunds & billing queries',
            icon: CreditCard,
            bg: 'bg-sky-50 text-sky-600',
          },
          {
            title: 'Report-Related Queries',
            detail: 'Missing or delayed lab PDFs',
            sub: 'Turnaround & barcode tracking',
            icon: FileText,
            bg: 'bg-indigo-50 text-indigo-600',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className={cardClass + ' space-y-2'}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.bg}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs font-semibold text-blue-700">{item.detail}</p>
              <p className="text-xs text-slate-500">{item.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contact Support Form */}
        <form ref={formRef} onSubmit={handleSubmit} noValidate className={cardClass + ' space-y-4'}>
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">Contact Support</h3>
          </div>
          <p className="text-xs text-slate-500">
            Logged in as <strong>{patientName || 'Patient'}</strong> {patientPhone ? `(${patientPhone})` : ''}. Submit a query for quick callback.
          </p>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-500">Query Category</label>
              <select
                className={inputClass}
                value={ticket.category}
                onChange={(e) => setTicket({ ...ticket, category: e.target.value })}
              >
                <option>Booking Assistance</option>
                <option>Payment Assistance</option>
                <option>Report-Related Query</option>
                <option>Collector / Lab Feedback</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-500">Booking ID (Optional)</label>
              <input
                className={inputClass}
                placeholder="e.g. 9f2c1a..."
                value={ticket.bookingRef}
                onChange={(e) => setTicket({ ...ticket, bookingRef: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-500">How can we help? *</label>
              <textarea
                name="message"
                rows={4}
                required
                className={inputErrorBorder(errors.message, inputClass)}
                placeholder="Describe your booking, payment, or report issue..."
                value={ticket.message}
                onChange={(e) => {
                  const val = e.target.value;
                  setTicket({ ...ticket, message: val });
                  if (errors.message) setErrors({ ...errors, message: validateMessage(val, { required: true, minLength: 5, label: 'Query message' }) });
                }}
                onBlur={() => setErrors({ ...errors, message: validateMessage(ticket.message, { required: true, minLength: 5, label: 'Query message' }) })}
              />
              <FieldError error={errors.message} />
            </div>
          </div>

          <button type="submit" className={primaryBtn + ' w-full'}>
            <Send className="w-4 h-4" /> Send Support Request
          </button>
        </form>

        {/* FAQs */}
        <div className={cardClass + ' space-y-4'}>
          <h3 className="text-lg font-bold text-slate-900">Frequently Asked Questions</h3>
          <div className="space-y-2.5">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={idx} className="rounded-xl border border-slate-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-3 bg-slate-50/70 px-4 py-3 text-left text-sm font-bold text-slate-800 hover:bg-blue-50/40 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && (
                    <div className="px-4 py-3 text-xs text-slate-600 bg-white border-t border-slate-100 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
