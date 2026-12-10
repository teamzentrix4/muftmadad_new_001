'use client';

export const cardClass = 'rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm';
export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all';
export const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer';
export const secondaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all cursor-pointer';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const RELATIONSHIPS = ['Self', 'Spouse', 'Father', 'Mother', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'];

export const isValidPhone = (v) => {
  const digits = String(v || '').replace(/\D/g, '');
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(ten);
};

export const isValidEmail = (v) => {
  if (!v || !String(v).trim()) return true;
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(String(v).trim());
};

export const isValidPin = (v) => /^\d{6}$/.test(String(v || '').trim());

export const formatDateTime = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};

export const formatDateOnly = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export function loadPatientProfile(user) {
  const base = {
    fullName: user?.name || '',
    dob: '',
    gender: '',
    mobile: user?.phone || '',
    email: user?.email || '',
    bloodGroup: '',
    houseNo: '',
    street: '',
    landmark: '',
    city: '',
    state: '',
    pincode: '',
    addressType: 'Home',
    existingDiseases: '',
    allergies: '',
    currentMedicines: '',
    previousSurgeries: '',
    medicalHistory: '',
    emergencyContact: '',
    smsNotifications: true,
    whatsappReports: true,
    shareHistoryWithLab: true,
  };
  if (typeof window === 'undefined' || !user?.id) return base;
  try {
    const raw = localStorage.getItem(`muftmadad_patient_profile_${user.id}`);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    return {
      ...base,
      ...saved,
      fullName: saved.fullName || base.fullName,
      mobile: saved.mobile || base.mobile,
      email: saved.email || base.email,
    };
  } catch {
    return base;
  }
}

export function savePatientProfile(userId, profile) {
  if (typeof window === 'undefined' || !userId) return;
  try {
    localStorage.setItem(`muftmadad_patient_profile_${userId}`, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function getBookingCategory(status) {
  if (status === 'report_ready') return 'completed';
  if (status === 'cancelled') return 'cancelled';
  if (['confirmed', 'assigned'].includes(status)) return 'upcoming';
  if (['collected', 'received', 'processing'].includes(status)) return 'pending';
  return 'upcoming';
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case 'report_ready':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'processing':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'received':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'collected':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'assigned':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'confirmed':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'cancelled':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getPaymentBadge(booking) {
  const total = Number(booking?.total || 0);
  const paid = Number(booking?.paid_amount || 0);
  if (booking?.status === 'cancelled') return { label: 'Cancelled', cls: 'bg-slate-100 text-slate-600' };
  if (total > 0 && paid >= total) return { label: 'Paid', cls: 'bg-emerald-100 text-emerald-800' };
  if (paid > 0) return { label: 'Partially Paid', cls: 'bg-amber-100 text-amber-800' };
  return { label: 'Pay at Collection', cls: 'bg-blue-50 text-blue-700' };
}

export function downloadBookingReceipt(booking, rupeesFn) {
  if (!booking) return;
  const testsList = (booking.items || [])
    .map((i) => `- ${i.name}${i.sample_type ? ` (${i.sample_type})` : ''}: ${rupeesFn(i.price)}`)
    .join('\n');
  const pay = getPaymentBadge(booking);

  const isLabVisit =
    booking.collection_mode === 'lab' ||
    String(booking.address || '').startsWith('[Lab Visit]');
  const effectiveCollectionFee = isLabVisit ? 0 : Number(booking.collection_fee || 0);

  const content = [
    '========================================',
    '        MUFT MADAD DIAGNOSTICS',
    '         BOOKING RECEIPT SUMMARY',
    '========================================',
    `Booking ID       : ${booking.id}`,
    `Sample Barcode   : ${booking.barcode || 'Assigned at collection'}`,
    `Patient Name     : ${booking.patient_name}`,
    `Mobile Number    : ${booking.phone}`,
    `Collection Mode  : ${isLabVisit ? 'Lab Visit – No Home Collection Charges' : 'Home Sample Collection'}`,
    `Address / Lab    : ${booking.address}, ${booking.area_name || ''}`,
    `Laboratory       : ${booking.laboratory_name || 'Assigned Lab'}`,
    `Scheduled At     : ${formatDateTime(booking.collection_at)}`,
    `Booking Status   : ${String(booking.status || '').replaceAll('_', ' ').toUpperCase()}`,
    `Payment Status   : ${pay.label}`,
    '----------------------------------------',
    'SELECTED TESTS & PACKAGES:',
    testsList || '- Diagnostic Booking',
    '----------------------------------------',
    `${isLabVisit ? 'Collection Fee   : ₹0 (Lab Visit)' : `Collection Fee   : ${rupeesFn(effectiveCollectionFee)}`}`,
    `Total Amount     : ${rupeesFn(booking.total || 0)}`,
    `Paid Amount      : ${rupeesFn(booking.paid_amount || 0)}`,
    '========================================',
    'Thank you for choosing MuftMadad.',
    'For support, visit /labs -> Help & Support.',
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `muftmadad-receipt-${String(booking.id).slice(0, 8)}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
