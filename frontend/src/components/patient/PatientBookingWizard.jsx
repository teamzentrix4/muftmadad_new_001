'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  Building2,
  Calendar,
  Clock,
  CreditCard,
  CheckCircle2,
  Download,
  AlertCircle,
  Upload,
  MapPin,
  ExternalLink,
  ShoppingBag,
  Sparkles,
  Users,
  TestTube,
  X,
  Info,
} from 'lucide-react';
import { labApi, rupees, title } from '@/lib/lab-api';
import {
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  BLOOD_GROUPS,
  RELATIONSHIPS,
  formatDateTime,
  downloadBookingReceipt,
} from './patientPortalUtils';
import FieldError from '@/components/ui/FieldError';
import {
  validateName,
  validateMobile,
  validateEmail,
  validateDob,
  validateAddress,
  validatePincode,
  validateSelect,
  validateCheckbox,
  validateFile,
  sanitizePhoneInput,
  focusFirstInvalidField,
  inputErrorBorder,
} from '@/lib/form-validation';

const STEPS = [
  { num: 1, title: 'Select Tests' },
  { num: 2, title: 'Patient Info' },
  { num: 3, title: 'Collection Mode' },
  { num: 4, title: 'Schedule Slot' },
  { num: 5, title: 'Medical Info' },
  { num: 6, title: 'Review & Confirm' },
];

const TIME_SLOTS = [
  { group: 'Morning', slots: ['07:00', '08:00', '09:00', '10:00', '11:00'] },
  { group: 'Afternoon', slots: ['12:00', '13:30', '15:00'] },
  { group: 'Evening', slots: ['16:30', '17:30', '18:30'] },
];

const formatSlotLabel = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
};

export default function PatientBookingWizard({
  catalog,
  hospitals = [],
  profile,
  onSaveProfile,
  onBookingCreated,
  onNavigate,
  notify,
  initialSelectedIds = [],
}) {
  const DRAFT_KEY = 'muftmadad_booking_draft_v1';

  const readDraft = () => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const [step, setStep] = useState(1);

  // Step 1: Dynamic Sample Type & Searchable Multi-Select State
  const initialTests = useMemo(() => {
    const all = catalog?.tests || [];
    return all.filter((t) => initialSelectedIds.includes(t.id));
  }, [catalog?.tests, initialSelectedIds]);

  const [sampleTypes, setSampleTypes] = useState(() => {
    if (Array.isArray(catalog?.sample_types) && catalog.sample_types.length > 0) {
      return catalog.sample_types;
    }
    const counts = new Map();
    (catalog?.tests || []).forEach((t) => {
      const st = String(t.sample_type || '').trim();
      if (st) counts.set(st, (counts.get(st) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([sample_type, test_count]) => ({ sample_type, test_count }))
      .sort((a, b) => a.sample_type.localeCompare(b.sample_type));
  });
  const [loadingSampleTypes, setLoadingSampleTypes] = useState(false);
  const [sampleTypesError, setSampleTypesError] = useState('');

  const [selectedSampleType, setSelectedSampleType] = useState(
    () => initialTests[0]?.sample_type || ''
  );
  const [sampleTypeQuery, setSampleTypeQuery] = useState(
    () => initialTests[0]?.sample_type || ''
  );
  const [sampleDropdownOpen, setSampleDropdownOpen] = useState(false);
  const [sampleActiveIdx, setSampleActiveIdx] = useState(-1);
  const [sampleReloadTick, setSampleReloadTick] = useState(0);
  const sampleDropdownRef = useRef(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availableTests, setAvailableTests] = useState([]);
  const [loadingTests, setLoadingTests] = useState(false);
  const [testsError, setTestsError] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const [selectedIds, setSelectedIds] = useState(() => {
    if (initialSelectedIds.length > 0) return initialSelectedIds;
    const d = readDraft();
    return Array.isArray(d?.selectedIds) ? d.selectedIds : [];
  });
  const [selectedTestsMap, setSelectedTestsMap] = useState(() => {
    const map = {};
    initialTests.forEach((t) => {
      map[String(t.id)] = t;
    });
    if (initialSelectedIds.length === 0) {
      const d = readDraft();
      if (d?.selectedTestsMap && typeof d.selectedTestsMap === 'object') {
        Object.assign(map, d.selectedTestsMap);
      }
    }
    return map;
  });

  // Step 2: Patient Info
  const [bookingForOther, setBookingForOther] = useState(false);
  const [selfInfo, setSelfInfo] = useState({
    fullName: profile?.fullName || '',
    dob: profile?.dob || '',
    gender: profile?.gender || '',
    mobile: profile?.mobile || '',
    email: profile?.email || '',
    bloodGroup: profile?.bloodGroup || '',
  });
  const [otherInfo, setOtherInfo] = useState({
    fullName: '',
    relationship: 'Spouse',
    dob: '',
    gender: 'Male',
    mobile: '',
  });

  // Step 3: Sample Collection Details
  const [collectionMode, setCollectionMode] = useState(() => {
    const d = readDraft();
    return d?.collectionMode === 'lab' ? 'lab' : 'home';
  }); // 'home' | 'lab'
  const [areaId, setAreaId] = useState(() => {
    const d = readDraft();
    if (d?.areaId) return String(d.areaId);
    return catalog?.areas?.[0]?.id ? String(catalog.areas[0].id) : '';
  });
  const [homeAddr, setHomeAddr] = useState({
    houseNo: profile?.houseNo || '',
    street: profile?.street || '',
    landmark: profile?.landmark || '',
    city: profile?.city || '',
    state: profile?.state || '',
    pincode: profile?.pincode || '',
    addressType: profile?.addressType || 'Home',
    instructions: '',
  });
  const [labCityFilter, setLabCityFilter] = useState('');
  const [selectedLabId, setSelectedLabId] = useState('');

  // Step 4: Appointment Scheduling
  const tomorrowISO = useMemo(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  }, []);
  const maxDateISO = useMemo(() => {
    const d = new Date(Date.now() + 89 * 86400000);
    return d.toISOString().slice(0, 10);
  }, []);
  const [collectionDate, setCollectionDate] = useState(tomorrowISO);
  const [collectionSlot, setCollectionSlot] = useState('08:00');
  const [collectionPref, setCollectionPref] = useState('Fasting sample (Morning preferred)');

  // Step 5: Medical & Additional Info (Optional)
  const [medicalNotes, setMedicalNotes] = useState({
    referringDoctor: '',
    prescriptionName: '',
    prescriptionSize: '',
    existingConditions: profile?.existingDiseases || '',
    currentMedicines: profile?.currentMedicines || '',
    allergies: profile?.allergies || '',
    specialInstructions: '',
  });

  // Step 6: Payment & Confirmation
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [errors, setErrors] = useState({});
  const requestKeyRef = useRef(null);
  const wizardBodyRef = useRef(null);

  const areas = useMemo(() => catalog?.areas || [], [catalog?.areas]);

  // Fetch available sample types from backend API
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoadingSampleTypes(true);
    setSampleTypesError('');
    labApi('/sample-types', { signal: controller.signal })
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res?.sample_types)) {
          setSampleTypes(res.sample_types);
        } else {
          setSampleTypes([]);
        }
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        if (Array.isArray(catalog?.sample_types) && catalog.sample_types.length > 0) {
          setSampleTypes(catalog.sample_types);
        } else {
          setSampleTypesError('Unable to load sample types. Please try again.');
        }
      })
      .finally(() => {
        if (active) setLoadingSampleTypes(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [catalog?.sample_types, sampleReloadTick]);

  const filteredSampleTypes = useMemo(() => {
    const q = sampleTypeQuery.trim().toLowerCase();
    if (!q || q === selectedSampleType.trim().toLowerCase()) return sampleTypes;
    return sampleTypes.filter((st) =>
      `${st.sample_type || st.name} ${st.description || ''}`.toLowerCase().includes(q)
    );
  }, [sampleTypes, sampleTypeQuery, selectedSampleType]);

  const selectedSampleTypeObj = useMemo(
    () =>
      sampleTypes.find(
        (st) =>
          String(st.sample_type || st.name).trim().toLowerCase() ===
          selectedSampleType.trim().toLowerCase()
      ) || null,
    [sampleTypes, selectedSampleType]
  );

  // Fetch diagnostic tests filtered dynamically by selectedSampleType / sampleTypeId, search, and kind
  useEffect(() => {
    if (!selectedSampleType) {
      setAvailableTests([]);
      setTestsError('');
      return;
    }
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoadingTests(true);
      setTestsError('');
      const params = new URLSearchParams();
      if (selectedSampleTypeObj?.id) {
        params.set('sampleTypeId', String(selectedSampleTypeObj.id));
      } else {
        params.set('sample_type', selectedSampleType);
      }
      if (search.trim()) params.set('search', search.trim());
      if (categoryFilter === 'test' || categoryFilter === 'package') {
        params.set('kind', categoryFilter);
      }

      labApi(`/tests?${params.toString()}`, { signal: controller.signal })
        .then((res) => {
          if (!active) return;
          let rows = Array.isArray(res?.tests) ? res.tests : [];
          if (categoryFilter === 'home') rows = rows.filter((t) => t.home_collection !== false);
          if (categoryFilter === 'lab_only') rows = rows.filter((t) => t.home_collection === false);
          setAvailableTests(rows);
        })
        .catch((err) => {
          if (!active || err?.name === 'AbortError') return;
          setTestsError(err.message || 'Could not load diagnostic tests for this sample type.');
        })
        .finally(() => {
          if (active) setLoadingTests(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [selectedSampleType, selectedSampleTypeObj?.id, search, categoryFilter]);

  // Close dropdowns on outside click
  useEffect(() => {
    const onOutside = (e) => {
      if (sampleDropdownRef.current && !sampleDropdownRef.current.contains(e.target)) {
        setSampleDropdownOpen(false);
        setSampleActiveIdx(-1);
      }
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const selectedTests = useMemo(
    () =>
      selectedIds
        .map((id) => selectedTestsMap[String(id)] || (catalog?.tests || []).find((t) => t.id === id))
        .filter(Boolean),
    [selectedIds, selectedTestsMap, catalog?.tests]
  );

  const selectedSampleTypesList = useMemo(
    () => Array.from(new Set(selectedTests.map((t) => String(t.sample_type || '').trim()).filter(Boolean))),
    [selectedTests]
  );

  const hasLabOnlyTest = selectedTests.some((t) => t.home_collection === false);
  const selectedArea = areas.find((a) => String(a.id) === String(areaId));
  const testsSubtotal = selectedTests.reduce((sum, t) => sum + Number(t.price || 0), 0);
  const collectionCharge =
    collectionMode === 'home' ? Number(selectedArea?.collection_fee || 0) : 0;
  const finalTotal = testsSubtotal + collectionCharge;

  // Persist collectionMode, areaId, and selected tests across page refreshes
  useEffect(() => {
    if (typeof window === 'undefined' || confirmedBooking) return;
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          collectionMode,
          areaId,
          selectedIds,
          selectedTestsMap,
        })
      );
    } catch {
      // ignore sessionStorage errors
    }
  }, [collectionMode, areaId, selectedIds, selectedTestsMap, confirmedBooking]);

  const labOptions = useMemo(() => {
    if (hospitals && hospitals.length > 0) {
      return hospitals
        .filter((h) => !labCityFilter || String(h.city || '').toLowerCase().includes(labCityFilter.toLowerCase()))
        .map((h) => ({
          id: String(h.id),
          name: h.name || h.hospital_name,
          address: h.address || `${h.city || ''}`,
          city: h.city || 'Partner Diagnostic Centre',
        }));
    }
    return areas
      .filter((a) => !labCityFilter || a.name.toLowerCase().includes(labCityFilter.toLowerCase()))
      .map((a) => ({
        id: `area-${a.id}`,
        name: `MuftMadad Partner Lab — ${a.name}`,
        address: `${a.name}, PIN ${a.pincode}`,
        city: a.name,
      }));
  }, [hospitals, areas, labCityFilter]);

  const chosenLab = labOptions.find((l) => l.id === selectedLabId) || labOptions[0];

  const toggleTest = (testOrId) => {
    const isObj = typeof testOrId === 'object' && testOrId !== null;
    const testObj = isObj ? testOrId : selectedTestsMap[String(testOrId)];
    const id = isObj ? testOrId.id : testOrId;

    requestKeyRef.current = null;
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
    if (testObj) {
      setSelectedTestsMap((prev) => ({ ...prev, [String(id)]: testObj }));
    }
    setErrors((prev) => ({ ...prev, tests: '' }));
  };

  const clearAllTests = () => {
    requestKeyRef.current = null;
    setSelectedIds([]);
    setSelectedTestsMap({});
    setErrors((prev) => ({ ...prev, tests: '' }));
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {}
  };

  const isSlotPast = (hhmm) => {
    const candidate = new Date(`${collectionDate}T${hhmm}:00`);
    return candidate <= new Date(Date.now() + 30 * 60000);
  };

  const validateStepField = (field, overrides = {}) => {
    const sInfo = overrides.selfInfo || selfInfo;
    const oInfo = overrides.otherInfo || otherInfo;
    const addr = overrides.homeAddr || homeAddr;
    switch (field) {
      case 'selfName':
        return validateName(sInfo.fullName, { required: true, label: 'Full Name' });
      case 'selfMobile':
        return validateMobile(sInfo.mobile, { required: true, label: 'Mobile number' });
      case 'selfEmail':
        return validateEmail(sInfo.email, { required: false, label: 'Email address' });
      case 'selfDob':
        return validateDob(sInfo.dob, { required: false, allowFuture: false, label: 'Date of Birth' });
      case 'otherName':
        return validateName(oInfo.fullName, { required: true, label: 'Patient full name' });
      case 'otherRelationship':
        return validateSelect(oInfo.relationship, 'Relationship');
      case 'otherDob':
        return validateDob(oInfo.dob, { required: false, allowFuture: false, label: 'Date of Birth' });
      case 'otherMobile':
        return validateMobile(oInfo.mobile, { required: true, label: 'Patient mobile number' });
      case 'areaId':
        return validateSelect(areaId, 'Service area');
      case 'houseNo':
        return validateAddress(addr.houseNo, { required: true, minLength: 1, label: 'House / Flat Number' });
      case 'street':
        return validateAddress(addr.street, { required: true, minLength: 2, label: 'Street / Locality' });
      case 'city':
        return validateAddress(addr.city, { required: true, minLength: 2, label: 'City' });
      case 'pincode':
        return validatePincode(addr.pincode, { required: true, label: 'PIN code' });
      case 'date': {
        const dVal = overrides.collectionDate !== undefined ? overrides.collectionDate : collectionDate;
        if (!dVal) return 'Appointment date is required.';
        const minDate = new Date().toISOString().slice(0, 10);
        if (dVal < minDate) return 'Please choose today or a future date.';
        if (dVal > maxDateISO) return 'Please choose a date within 90 days.';
        return '';
      }
      case 'terms':
        return validateCheckbox(
          overrides.termsAccepted !== undefined ? overrides.termsAccepted : termsAccepted,
          'You must accept the Terms & Conditions to confirm your booking.'
        );
      default:
        return '';
    }
  };

  const validateStep = (s) => {
    const e = {};
    if (s === 1) {
      if (selectedIds.length === 0) {
        e.tests = 'Please select at least 1 diagnostic test or health package.';
      }
    } else if (s === 2) {
      if (bookingForOther) {
        const n = validateStepField('otherName'); if (n) e.otherName = n;
        const r = validateStepField('otherRelationship'); if (r) e.otherRelationship = r;
        const d = validateStepField('otherDob'); if (d) e.otherDob = d;
        const m = validateStepField('otherMobile'); if (m) e.otherMobile = m;
      } else {
        const n = validateStepField('selfName'); if (n) e.selfName = n;
        const m = validateStepField('selfMobile'); if (m) e.selfMobile = m;
        const em = validateStepField('selfEmail'); if (em) e.selfEmail = em;
        const d = validateStepField('selfDob'); if (d) e.selfDob = d;
      }
    } else if (s === 3) {
      const aErr = validateStepField('areaId'); if (aErr) e.areaId = aErr;
      if (collectionMode === 'home') {
        if (hasLabOnlyTest) {
          e.mode = 'One or more selected tests are Lab Visit Only. Switch to Visit Diagnostic Lab or remove Lab-Visit-Only tests.';
        }
        const h = validateStepField('houseNo'); if (h) e.houseNo = h;
        const st = validateStepField('street'); if (st) e.street = st;
        const c = validateStepField('city'); if (c) e.city = c;
        const p = validateStepField('pincode'); if (p) e.pincode = p;
      } else {
        if (!chosenLab) e.lab = 'Please select a diagnostic lab.';
      }
    } else if (s === 4) {
      const dErr = validateStepField('date'); if (dErr) e.date = dErr;
      if (collectionDate) {
        const dt = new Date(`${collectionDate}T${collectionSlot}:00`);
        if (!Number.isFinite(dt.getTime()) || dt <= new Date()) {
          e.slot = 'Please choose a future date and time slot.';
        }
      }
    }
    setErrors(e);
    if (Object.keys(e).length > 0) {
      focusFirstInvalidField(e, wizardBodyRef.current);
      notify(Object.values(e)[0], 'error');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step === 2 && !bookingForOther && onSaveProfile) {
      onSaveProfile({ ...profile, ...selfInfo });
    }
    if (step === 3 && collectionMode === 'home' && onSaveProfile) {
      onSaveProfile({
        ...profile,
        houseNo: homeAddr.houseNo,
        street: homeAddr.street,
        landmark: homeAddr.landmark,
        city: homeAddr.city,
        state: homeAddr.state,
        pincode: homeAddr.pincode,
        addressType: homeAddr.addressType,
      });
    }
    setStep((prev) => Math.min(6, prev + 1));
  };

  const handleConfirmBooking = async () => {
    const termsErr = validateStepField('terms');
    if (termsErr) {
      setErrors((prev) => ({ ...prev, terms: termsErr }));
      focusFirstInvalidField({ terms: termsErr }, wizardBodyRef.current);
      notify(termsErr, 'error');
      return;
    }
    if (collectionMode === 'home' && hasLabOnlyTest) {
      setSubmitError(
        'Selected test(s) marked "Lab Visit Only" are not available for home sample collection. Please switch to "Option B: Visit Diagnostic Lab" in Step 3 or remove Lab-Visit-Only tests.'
      );
      return;
    }
    setSubmitError('');
    setSubmitting(true);
    try {
      requestKeyRef.current ||= crypto.randomUUID();
      const patientName = bookingForOther ? otherInfo.fullName.trim() : selfInfo.fullName.trim();
      const patientPhone = bookingForOther ? otherInfo.mobile.trim() : selfInfo.mobile.trim();
      const fullAddress =
        collectionMode === 'home'
          ? `${homeAddr.addressType}: ${homeAddr.houseNo}, ${homeAddr.street}${homeAddr.landmark ? `, Near ${homeAddr.landmark}` : ''}, ${homeAddr.city}${homeAddr.state ? `, ${homeAddr.state}` : ''} - ${homeAddr.pincode}${homeAddr.instructions ? ` | Note: ${homeAddr.instructions}` : ''}`
          : `[Lab Visit] ${chosenLab?.name} (${chosenLab?.address})`;

      const collectionAtISO = new Date(`${collectionDate}T${collectionSlot}:00`).toISOString();

      const created = await labApi('/bookings', {
        method: 'POST',
        body: {
          patient_name: patientName,
          phone: patientPhone,
          address: fullAddress.slice(0, 990),
          area_id: areaId,
          collection_mode: collectionMode,
          collection_at: collectionAtISO,
          test_ids: selectedIds,
          request_key: requestKeyRef.current,
        },
      });

      const enrichedBooking = {
        ...created,
        collection_mode: created.collection_mode || collectionMode,
        collection_fee:
          created.collection_fee !== undefined ? Number(created.collection_fee) : collectionCharge,
        items: selectedTests.map((t) => ({
          test_id: t.id,
          name: t.name,
          price: t.price,
          sample_type: t.sample_type,
        })),
        area_name: selectedArea?.name || '',
        laboratory_name: collectionMode === 'lab' ? chosenLab?.name : 'Assigned Partner Lab',
      };

      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {}
      setConfirmedBooking(enrichedBooking);
      notify('Diagnostic test booking confirmed!');
      if (onBookingCreated) await onBookingCreated(enrichedBooking);
    } catch (err) {
      setSubmitError(err.message || 'Unable to complete booking. Please try again.');
      notify(err.message || 'Booking failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Confirmation Screen ── */
  if (confirmedBooking) {
    return (
      <div className={cardClass + ' max-w-3xl mx-auto space-y-6'}>
        <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 p-6 text-white text-center space-y-2">
          <CheckCircle2 className="w-14 h-14 mx-auto" />
          <h2 className="text-2xl font-bold">Booking Confirmed!</h2>
          <p className="text-sm text-emerald-50">
            Your diagnostic appointment has been scheduled successfully.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
            <p className="text-xs font-bold uppercase text-slate-400">Booking ID</p>
            <p className="mt-1 font-mono font-bold text-slate-900 text-xs sm:text-sm break-all">
              {confirmedBooking.id}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
            <p className="text-xs font-bold uppercase text-slate-400">Patient Name</p>
            <p className="mt-1 font-bold text-slate-900">{confirmedBooking.patient_name}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
            <p className="text-xs font-bold uppercase text-slate-400">Collection Date &amp; Time</p>
            <p className="mt-1 font-bold text-slate-900">
              {formatDateTime(confirmedBooking.collection_at)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
            <p className="text-xs font-bold uppercase text-slate-400">Status &amp; Payment</p>
            <div className="mt-1 flex flex-wrap gap-2">
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                {title(confirmedBooking.status)}
              </span>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Pay at Collection ({rupees(confirmedBooking.total)})
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 space-y-2">
          <p className="text-xs font-bold uppercase text-slate-500">Test &amp; Fee Breakdown</p>
          <div className="divide-y divide-slate-100">
            {(confirmedBooking.items || []).map((item, idx) => (
              <div key={idx} className="flex justify-between py-2 text-sm">
                <span className="font-medium text-slate-800">
                  {item.name} {item.sample_type ? `(${item.sample_type})` : ''}
                </span>
                <span className="font-bold text-slate-900">{rupees(item.price)}</span>
              </div>
            ))}
            <div className="flex justify-between py-2 text-sm text-slate-600">
              <span>
                {confirmedBooking.collection_mode === 'lab'
                  ? 'Lab Visit – No Home Collection Charges'
                  : 'Home Sample Collection Fee'}
              </span>
              <span className="font-bold text-emerald-700">
                {rupees(confirmedBooking.collection_fee || 0)}
              </span>
            </div>
            <div className="flex justify-between pt-2 text-base font-extrabold text-blue-700">
              <span>Final Total</span>
              <span>{rupees(confirmedBooking.total)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => downloadBookingReceipt(confirmedBooking, rupees)}
            className={secondaryBtn}
          >
            <Download className="w-4 h-4 text-blue-600" /> Download Booking Receipt
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmedBooking(null);
                setSelectedIds([]);
                setSelectedTestsMap({});
                setSelectedSampleType('');
                setSampleTypeQuery('');
                setSearch('');
                setDropdownOpen(false);
                setStep(1);
                requestKeyRef.current = null;
              }}
              className={secondaryBtn}
            >
              Book Another Test
            </button>
            <button type="button" onClick={() => onNavigate('bookings')} className={primaryBtn}>
              Go to My Bookings
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Indicator Header */}
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Book Diagnostic Tests &amp; Health Packages
            </h2>
            <p className="text-sm text-slate-500">
              Guided 6-step diagnostic booking with home collection or lab visit options.
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            Step {step} of 6
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {STEPS.map((s) => {
            const done = step > s.num;
            const active = step === s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (s.num < step) setStep(s.num);
                }}
                className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                    : done
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-pointer'
                      : 'bg-slate-50 text-slate-500 border border-slate-100'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    active
                      ? 'bg-white/25 text-white'
                      : done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" /> : s.num}
                </span>
                <span className="truncate">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content + Sticky Order Summary on Step 1-5 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div ref={wizardBodyRef} className={`${cardClass} lg:col-span-2 space-y-5`}>
          {/* STEP 1: SELECT TESTS & HEALTH PACKAGES */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Step 1: Select Sample Type &amp; Diagnostic Tests
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    First choose a sample/specimen type, then select one or more matching diagnostic tests.
                  </p>
                </div>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllTests}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    Clear All ({selectedIds.length})
                  </button>
                )}
              </div>

              {/* 1. Searchable Sample / Specimen Type Dropdown */}
              <div
                ref={sampleDropdownRef}
                className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="sample-type-combobox"
                    className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-800"
                  >
                    <TestTube className="w-4 h-4 text-blue-600" />
                    Select Sample / Specimen Type
                  </label>
                  {selectedSampleType && (
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                      Active: {selectedSampleType}
                    </span>
                  )}
                </div>

                {loadingSampleTypes ? (
                  <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-500 flex items-center gap-2">
                    <span className="h-4 w-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin shrink-0" />
                    <span>Loading sample types...</span>
                  </div>
                ) : sampleTypesError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="font-semibold">Unable to load sample types. Please try again.</span>
                    <button
                      type="button"
                      onClick={() => setSampleReloadTick((t) => t + 1)}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      Try Again
                    </button>
                  </div>
                ) : sampleTypes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-600 font-medium">
                    No sample types available. Please contact the administrator.
                  </div>
                ) : (
                  <div className="relative">
                    <div className="relative flex items-center">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        id="sample-type-combobox"
                        type="text"
                        role="combobox"
                        aria-expanded={sampleDropdownOpen}
                        aria-autocomplete="list"
                        aria-controls="sample-type-listbox"
                        placeholder="Type or click to search sample types (e.g. Serum, Whole Blood, Urine)..."
                        value={sampleTypeQuery}
                        onFocus={() => {
                          setSampleDropdownOpen(true);
                          setSampleActiveIdx(0);
                        }}
                        onClick={() => setSampleDropdownOpen(true)}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSampleTypeQuery(val);
                          setSampleDropdownOpen(true);
                          setSampleActiveIdx(0);
                          if (!val.trim()) {
                            setSelectedSampleType('');
                            setDropdownOpen(false);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (!sampleDropdownOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                            setSampleDropdownOpen(true);
                            setSampleActiveIdx(0);
                            return;
                          }
                          if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            setSampleActiveIdx((idx) =>
                              filteredSampleTypes.length
                                ? (idx + 1) % filteredSampleTypes.length
                                : -1
                            );
                          } else if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            setSampleActiveIdx((idx) =>
                              filteredSampleTypes.length
                                ? (idx - 1 + filteredSampleTypes.length) % filteredSampleTypes.length
                                : -1
                            );
                          } else if (e.key === 'Enter' && sampleDropdownOpen) {
                            e.preventDefault();
                            const pick =
                              filteredSampleTypes[sampleActiveIdx >= 0 ? sampleActiveIdx : 0];
                            if (pick) {
                              const label = pick.sample_type || pick.name;
                              setSelectedSampleType(label);
                              setSampleTypeQuery(label);
                              setSampleDropdownOpen(false);
                              setSampleActiveIdx(-1);
                              setSearch('');
                              setCategoryFilter('all');
                              setDropdownOpen(true);
                            }
                          } else if (e.key === 'Escape') {
                            setSampleDropdownOpen(false);
                            setSampleActiveIdx(-1);
                          }
                        }}
                        className={`${inputClass} pl-10 pr-16 bg-white`}
                      />
                      <div className="absolute right-2.5 flex items-center gap-1">
                        {(sampleTypeQuery || selectedSampleType) && (
                          <button
                            type="button"
                            aria-label="Clear sample type selection"
                            onClick={() => {
                              setSelectedSampleType('');
                              setSampleTypeQuery('');
                              setDropdownOpen(false);
                              setSampleDropdownOpen(true);
                              setSampleActiveIdx(0);
                            }}
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Toggle sample types list"
                          onClick={() => setSampleDropdownOpen((o) => !o)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              sampleDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {sampleDropdownOpen && (
                      <ul
                        id="sample-type-listbox"
                        role="listbox"
                        className="absolute left-0 right-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100"
                      >
                        {filteredSampleTypes.length === 0 ? (
                          <li className="p-4 text-center text-xs text-slate-500">
                            No sample types match &ldquo;{sampleTypeQuery}&rdquo;.
                          </li>
                        ) : (
                          filteredSampleTypes.map((st, idx) => {
                            const label = st.sample_type || st.name;
                            const isPicked =
                              selectedSampleType.trim().toLowerCase() === label.trim().toLowerCase();
                            const isHighlighted = idx === sampleActiveIdx;
                            return (
                              <li
                                key={st.id || label}
                                role="option"
                                aria-selected={isPicked}
                                onMouseEnter={() => setSampleActiveIdx(idx)}
                                onClick={() => {
                                  setSelectedSampleType(label);
                                  setSampleTypeQuery(label);
                                  setSampleDropdownOpen(false);
                                  setSampleActiveIdx(-1);
                                  setSearch('');
                                  setCategoryFilter('all');
                                  setDropdownOpen(true);
                                }}
                                className={`flex items-center justify-between gap-3 px-4 py-3 text-sm cursor-pointer transition-colors ${
                                  isPicked
                                    ? 'bg-blue-50 text-blue-800'
                                    : isHighlighted
                                      ? 'bg-slate-100 text-slate-900'
                                      : 'hover:bg-slate-50 text-slate-800'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="font-bold flex items-center gap-2">
                                    <span>{label}</span>
                                    {isPicked && <Check className="w-3.5 h-3.5 text-blue-600" />}
                                  </p>
                                  {st.description && (
                                    <p className="text-[11px] text-slate-500 truncate">
                                      {st.description}
                                    </p>
                                  )}
                                </div>
                                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 shrink-0">
                                  {st.test_count} {st.test_count === 1 ? 'test' : 'tests'}
                                </span>
                              </li>
                            );
                          })
                        )}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Multi-sample preservation notice */}
              {selectedSampleTypesList.length > 1 && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    Tests from multiple sample types are selected (
                    <strong>{selectedSampleTypesList.join(', ')}</strong>). Previously selected tests have been kept in your Order Summary.
                  </span>
                </div>
              )}

              {/* 2. Related Diagnostic Tests Searchable Multi-Select Dropdown */}
              {!selectedSampleType ? (
                <div className="rounded-2xl border border-dashed border-blue-200 bg-slate-50/70 p-8 text-center space-y-2">
                  <TestTube className="w-9 h-9 text-blue-500 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">
                    Select a Sample / Specimen Type First
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Choose a specimen such as Serum, Whole Blood, EDTA Blood, or Urine above to dynamically load only the diagnostic tests matching that sample.
                  </p>
                </div>
              ) : (
                <div className="space-y-4" ref={dropdownRef}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Select Diagnostic Tests ({selectedSampleType})
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        ['all', 'All'],
                        ['test', 'Tests'],
                        ['package', 'Packages'],
                        ['home', 'Home'],
                        ['lab_only', 'Lab Only'],
                      ].map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setCategoryFilter(key)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                            categoryFilter === key
                              ? 'bg-blue-600 text-white'
                              : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dropdown Trigger */}
                  <div className="relative">
                    <button
                      type="button"
                      aria-expanded={dropdownOpen}
                      onClick={() => setDropdownOpen((o) => !o)}
                      className={`${inputClass} flex items-center justify-between text-left cursor-pointer`}
                    >
                      <span className="truncate font-medium text-slate-700">
                        {selectedIds.length > 0
                          ? `${selectedIds.length} test(s) selected · Browse ${selectedSampleType} tests`
                          : `Search & select ${selectedSampleType} diagnostic tests...`}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          dropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {/* Dropdown Panel */}
                    {dropdownOpen && (
                      <div className="mt-2 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                        <div className="p-3 border-b border-slate-100 bg-slate-50/70">
                          <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                            <input
                              type="text"
                              value={search}
                              onChange={(e) => setSearch(e.target.value)}
                              placeholder={`Search ${selectedSampleType} tests by name...`}
                              className={`${inputClass} pl-9 bg-white`}
                              autoFocus
                            />
                          </div>
                        </div>

                        {loadingTests ? (
                          <div className="p-6 text-center text-xs text-slate-500">
                            Fetching {selectedSampleType} diagnostic tests...
                          </div>
                        ) : testsError ? (
                          <div className="p-4 text-xs text-rose-700 bg-rose-50">
                            {testsError}
                          </div>
                        ) : availableTests.length === 0 ? (
                          <div className="p-6 text-center space-y-1">
                            <p className="text-sm font-semibold text-slate-700">
                              No tests available for {selectedSampleType}
                            </p>
                            <p className="text-xs text-slate-500">
                              Try clearing your search query or choosing another sample type above.
                            </p>
                          </div>
                        ) : (
                          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                            {availableTests.map((t) => {
                              const isSelected = selectedIds.includes(t.id);
                              const isHomeAvail = t.home_collection !== false;
                              return (
                                <label
                                  key={t.id}
                                  className={`flex items-start gap-3 p-3.5 cursor-pointer transition-colors ${
                                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleTest(t)}
                                    className="mt-1 h-4 w-4 rounded text-blue-600 cursor-pointer shrink-0"
                                  />
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="font-bold text-sm text-slate-900">{t.name}</span>
                                      <span className="font-extrabold text-sm text-blue-700">
                                        {rupees(t.price)}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase">
                                      <span className="rounded bg-blue-100 text-blue-800 px-1.5 py-0.5">
                                        {t.kind === 'package' ? 'Package' : 'Test'}
                                      </span>
                                      <span className="rounded bg-slate-100 text-slate-700 px-1.5 py-0.5">
                                        {t.sample_type}
                                      </span>
                                      <span
                                        className={`rounded px-1.5 py-0.5 ${
                                          isHomeAvail
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-900'
                                        }`}
                                      >
                                        {isHomeAvail ? 'Home Collection' : 'Lab Visit Only'}
                                      </span>
                                      <span className="text-slate-400 font-medium normal-case">
                                        Report in {t.turnaround_hours}h
                                      </span>
                                    </div>
                                    {t.includes && (
                                      <p className="text-xs text-slate-600">{t.includes}</p>
                                    )}
                                    {t.preparation && (
                                      <p className="text-[11px] text-amber-700">Prep: {t.preparation}</p>
                                    )}
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                          <button
                            type="button"
                            onClick={clearAllTests}
                            className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                          >
                            Clear All
                          </button>
                          <button
                            type="button"
                            onClick={() => setDropdownOpen(false)}
                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {errors.tests && (
                <p className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-700">
                  {errors.tests}
                </p>
              )}

              {/* Selected Tests Chips / Tags */}
              {selectedTests.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Selected Diagnostic Tests ({selectedTests.length})
                    </span>
                    <button
                      type="button"
                      onClick={clearAllTests}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedTests.map((t) => (
                      <span
                        key={t.id}
                        className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs"
                      >
                        <span>{t.name}</span>
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                          {t.sample_type}
                        </span>
                        <span className="font-bold text-blue-700">{rupees(t.price)}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${t.name}`}
                          onClick={() => toggleTest(t)}
                          className="rounded-full p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: PATIENT INFORMATION */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Step 2: Patient Information</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Auto-populated from your logged-in MuftMadad profile.
                </p>
              </div>

              <label className="flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 cursor-pointer">
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Booking for someone else?</p>
                    <p className="text-xs text-slate-500">
                      Turn this on to book for a family member without changing your saved profile.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={bookingForOther}
                  onChange={(e) => setBookingForOther(e.target.checked)}
                  className="h-5 w-5 rounded text-blue-600"
                />
              </label>

              {!bookingForOther ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Full Name *</label>
                    <input
                      name="selfName"
                      className={inputErrorBorder(errors.selfName, inputClass)}
                      value={selfInfo.fullName}
                      onChange={(e) => {
                        const next = { ...selfInfo, fullName: e.target.value };
                        setSelfInfo(next);
                        if (errors.selfName) setErrors((p) => ({ ...p, selfName: validateStepField('selfName', { selfInfo: next }) }));
                      }}
                      onBlur={() => setErrors((p) => ({ ...p, selfName: validateStepField('selfName') }))}
                    />
                    <FieldError error={errors.selfName} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Mobile Number *</label>
                    <input
                      name="selfMobile"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      className={inputErrorBorder(errors.selfMobile, inputClass)}
                      placeholder="10-digit mobile number"
                      value={selfInfo.mobile}
                      onChange={(e) => {
                        const next = { ...selfInfo, mobile: sanitizePhoneInput(e.target.value, { allowInternational: false }) };
                        setSelfInfo(next);
                        if (errors.selfMobile) setErrors((p) => ({ ...p, selfMobile: validateStepField('selfMobile', { selfInfo: next }) }));
                      }}
                      onBlur={() => setErrors((p) => ({ ...p, selfMobile: validateStepField('selfMobile') }))}
                    />
                    <FieldError error={errors.selfMobile} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Email Address</label>
                    <input
                      name="selfEmail"
                      type="email"
                      className={inputErrorBorder(errors.selfEmail, inputClass)}
                      value={selfInfo.email}
                      onChange={(e) => {
                        const next = { ...selfInfo, email: e.target.value };
                        setSelfInfo(next);
                        if (errors.selfEmail) setErrors((p) => ({ ...p, selfEmail: validateStepField('selfEmail', { selfInfo: next }) }));
                      }}
                      onBlur={() => setErrors((p) => ({ ...p, selfEmail: validateStepField('selfEmail') }))}
                    />
                    <FieldError error={errors.selfEmail} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Date of Birth</label>
                    <input
                      name="selfDob"
                      type="date"
                      max={new Date().toISOString().split('T')[0]}
                      className={inputErrorBorder(errors.selfDob, inputClass)}
                      value={selfInfo.dob}
                      onChange={(e) => {
                        const next = { ...selfInfo, dob: e.target.value };
                        setSelfInfo(next);
                        if (errors.selfDob) setErrors((p) => ({ ...p, selfDob: validateStepField('selfDob', { selfInfo: next }) }));
                      }}
                      onBlur={() => setErrors((p) => ({ ...p, selfDob: validateStepField('selfDob') }))}
                    />
                    <FieldError error={errors.selfDob} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Gender</label>
                    <select
                      className={inputClass}
                      value={selfInfo.gender}
                      onChange={(e) => setSelfInfo({ ...selfInfo, gender: e.target.value })}
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Blood Group (Optional)</label>
                    <select
                      className={inputClass}
                      value={selfInfo.bloodGroup}
                      onChange={(e) => setSelfInfo({ ...selfInfo, bloodGroup: e.target.value })}
                    >
                      <option value="">Select blood group</option>
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
                  <p className="text-xs font-bold uppercase text-blue-700">
                    Separate Patient Details (Your profile remains unchanged)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-slate-500">Patient Full Name *</label>
                      <input
                        name="otherName"
                        className={inputErrorBorder(errors.otherName, inputClass)}
                        value={otherInfo.fullName}
                        onChange={(e) => {
                          const next = { ...otherInfo, fullName: e.target.value };
                          setOtherInfo(next);
                          if (errors.otherName) setErrors((p) => ({ ...p, otherName: validateStepField('otherName', { otherInfo: next }) }));
                        }}
                        onBlur={() => setErrors((p) => ({ ...p, otherName: validateStepField('otherName') }))}
                      />
                      <FieldError error={errors.otherName} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-slate-500">Relationship *</label>
                      <select
                        name="otherRelationship"
                        className={inputErrorBorder(errors.otherRelationship, inputClass)}
                        value={otherInfo.relationship}
                        onChange={(e) => {
                          const next = { ...otherInfo, relationship: e.target.value };
                          setOtherInfo(next);
                          setErrors((p) => ({ ...p, otherRelationship: validateStepField('otherRelationship', { otherInfo: next }) }));
                        }}
                      >
                        {RELATIONSHIPS.filter((r) => r !== 'Self').map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <FieldError error={errors.otherRelationship} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-slate-500">Date of Birth / Age</label>
                      <input
                        name="otherDob"
                        type="date"
                        max={new Date().toISOString().split('T')[0]}
                        className={inputErrorBorder(errors.otherDob, inputClass)}
                        value={otherInfo.dob}
                        onChange={(e) => {
                          const next = { ...otherInfo, dob: e.target.value };
                          setOtherInfo(next);
                          if (errors.otherDob) setErrors((p) => ({ ...p, otherDob: validateStepField('otherDob', { otherInfo: next }) }));
                        }}
                        onBlur={() => setErrors((p) => ({ ...p, otherDob: validateStepField('otherDob') }))}
                      />
                      <FieldError error={errors.otherDob} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-slate-500">Gender</label>
                      <select
                        className={inputClass}
                        value={otherInfo.gender}
                        onChange={(e) => setOtherInfo({ ...otherInfo, gender: e.target.value })}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold uppercase text-slate-500">Patient Mobile Number *</label>
                      <input
                        name="otherMobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        className={inputErrorBorder(errors.otherMobile, inputClass)}
                        placeholder="10-digit mobile number"
                        value={otherInfo.mobile}
                        onChange={(e) => {
                          const next = { ...otherInfo, mobile: sanitizePhoneInput(e.target.value, { allowInternational: false }) };
                          setOtherInfo(next);
                          if (errors.otherMobile) setErrors((p) => ({ ...p, otherMobile: validateStepField('otherMobile', { otherInfo: next }) }));
                        }}
                        onBlur={() => setErrors((p) => ({ ...p, otherMobile: validateStepField('otherMobile') }))}
                      />
                      <FieldError error={errors.otherMobile} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: SAMPLE COLLECTION DETAILS */}
          {step === 3 && (
            <div className="space-y-5">
              <h3 className="text-lg font-bold text-slate-900">Step 3: Sample Collection Details</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    requestKeyRef.current = null;
                    setCollectionMode('home');
                  }}
                  className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    collectionMode === 'home'
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-300'
                      : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 font-bold text-slate-900">
                    <div className="p-2 rounded-xl bg-blue-600 text-white">
                      <Home className="w-4 h-4" />
                    </div>
                    Option A: Home Sample Collection
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Trained phlebotomist visits your doorstep at your chosen slot.
                  </p>
                  <p className="mt-2 inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                    Home Sample Collection Fee: {rupees(selectedArea?.collection_fee || 0)}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    requestKeyRef.current = null;
                    setCollectionMode('lab');
                  }}
                  className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    collectionMode === 'lab'
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-300'
                      : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 font-bold text-slate-900">
                    <div className="p-2 rounded-xl bg-emerald-600 text-white">
                      <Building2 className="w-4 h-4" />
                    </div>
                    Option B: Visit Diagnostic Lab
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Visit the selected laboratory personally to provide your sample.
                  </p>
                  <p className="mt-2 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    Lab Visit – No Home Collection Charges (₹0)
                  </p>
                </button>
              </div>

              {hasLabOnlyTest && collectionMode === 'home' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    You selected at least one <strong>Lab Visit Only</strong> test. Please switch to{' '}
                    <strong>Option B: Visit Diagnostic Lab</strong> above (₹0 collection fee) or remove Lab-Visit-Only tests.
                  </span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-slate-500">
                  Service Area / City Zone *
                </label>
                <select
                  name="areaId"
                  className={inputErrorBorder(errors.areaId, inputClass)}
                  value={areaId}
                  onChange={(e) => {
                    requestKeyRef.current = null;
                    setAreaId(e.target.value);
                    setErrors((p) => ({ ...p, areaId: validateSelect(e.target.value, 'Service area') }));
                  }}
                >
                  <option value="">Select service area</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} · PIN {a.pincode} (Collection Fee: {rupees(a.collection_fee)})
                    </option>
                  ))}
                </select>
                <FieldError error={errors.areaId} />
              </div>

              {collectionMode === 'home' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">House / Flat No. *</label>
                    <input
                      name="houseNo"
                      className={inputErrorBorder(errors.houseNo, inputClass)}
                      placeholder="e.g. B-42, Flat 301"
                      value={homeAddr.houseNo}
                      onChange={(e) => {
                        const next = { ...homeAddr, houseNo: e.target.value };
                        setHomeAddr(next);
                        if (errors.houseNo) setErrors((p) => ({ ...p, houseNo: validateStepField('houseNo', { homeAddr: next }) }));
                      }}
                      onBlur={() => setErrors((p) => ({ ...p, houseNo: validateStepField('houseNo') }))}
                    />
                    <FieldError error={errors.houseNo} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Street / Locality *</label>
                    <input
                      name="street"
                      className={inputErrorBorder(errors.street, inputClass)}
                      placeholder="e.g. Vaishali Nagar"
                      value={homeAddr.street}
                      onChange={(e) => {
                        const next = { ...homeAddr, street: e.target.value };
                        setHomeAddr(next);
                        if (errors.street) setErrors((p) => ({ ...p, street: validateStepField('street', { homeAddr: next }) }));
                      }}
                      onBlur={() => setErrors((p) => ({ ...p, street: validateStepField('street') }))}
                    />
                    <FieldError error={errors.street} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Landmark</label>
                    <input
                      className={inputClass}
                      placeholder="Near Park / Temple"
                      value={homeAddr.landmark}
                      onChange={(e) => setHomeAddr({ ...homeAddr, landmark: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">City *</label>
                    <input
                      name="city"
                      className={inputErrorBorder(errors.city, inputClass)}
                      value={homeAddr.city}
                      onChange={(e) => {
                        const next = { ...homeAddr, city: e.target.value };
                        setHomeAddr(next);
                        if (errors.city) setErrors((p) => ({ ...p, city: validateStepField('city', { homeAddr: next }) }));
                      }}
                      onBlur={() => setErrors((p) => ({ ...p, city: validateStepField('city') }))}
                    />
                    <FieldError error={errors.city} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">State</label>
                    <input
                      className={inputClass}
                      value={homeAddr.state}
                      onChange={(e) => setHomeAddr({ ...homeAddr, state: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">PIN Code *</label>
                    <input
                      name="pincode"
                      inputMode="numeric"
                      maxLength={6}
                      className={inputErrorBorder(errors.pincode, inputClass)}
                      placeholder="6-digit PIN"
                      value={homeAddr.pincode}
                      onChange={(e) => {
                        const next = { ...homeAddr, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) };
                        setHomeAddr(next);
                        if (errors.pincode) setErrors((p) => ({ ...p, pincode: validateStepField('pincode', { homeAddr: next }) }));
                      }}
                      onBlur={() => setErrors((p) => ({ ...p, pincode: validateStepField('pincode') }))}
                    />
                    <FieldError error={errors.pincode} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Address Type</label>
                    <div className="flex gap-2">
                      {['Home', 'Office', 'Other'].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setHomeAddr({ ...homeAddr, addressType: t })}
                          className={`flex-1 rounded-xl py-2 text-xs font-semibold ${
                            homeAddr.addressType === t
                              ? 'bg-blue-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500">Collection Instructions</label>
                    <input
                      className={inputClass}
                      placeholder="e.g. Ring bell twice, call on arrival"
                      value={homeAddr.instructions}
                      onChange={(e) => setHomeAddr({ ...homeAddr, instructions: e.target.value })}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-slate-500">Filter by City / Area</label>
                      <input
                        className={inputClass}
                        placeholder="Type city name..."
                        value={labCityFilter}
                        onChange={(e) => setLabCityFilter(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-slate-500">Select Available Lab</label>
                      <select
                        className={inputClass}
                        value={chosenLab?.id || ''}
                        onChange={(e) => setSelectedLabId(e.target.value)}
                      >
                        {labOptions.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name} ({l.city})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {chosenLab && (
                    <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs space-y-1">
                        <p className="font-bold text-slate-900 text-sm">{chosenLab.name}</p>
                        <p className="text-slate-600 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-blue-600" /> {chosenLab.address}
                        </p>
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(chosenLab.name + ' ' + chosenLab.address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className={secondaryBtn + ' py-2 text-xs'}
                      >
                        Directions <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: APPOINTMENT SCHEDULING */}
          {step === 4 && (
            <div className="space-y-5">
              <h3 className="text-lg font-bold text-slate-900">Step 4: Appointment Scheduling</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" /> Select Collection Date *
                  </label>
                  <input
                    name="date"
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    max={maxDateISO}
                    className={inputErrorBorder(errors.date, inputClass)}
                    value={collectionDate}
                    onChange={(e) => {
                      requestKeyRef.current = null;
                      setCollectionDate(e.target.value);
                      setErrors((p) => ({ ...p, date: validateStepField('date', { collectionDate: e.target.value }) }));
                    }}
                    onBlur={() => setErrors((p) => ({ ...p, date: validateStepField('date') }))}
                  />
                  <FieldError error={errors.date} />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Collection Preference</label>
                  <select
                    className={inputClass}
                    value={collectionPref}
                    onChange={(e) => setCollectionPref(e.target.value)}
                  >
                    <option>Fasting sample (Morning preferred)</option>
                    <option>Standard collection (No fasting)</option>
                    <option>Call 15 minutes before arrival</option>
                    <option>Female phlebotomist requested (subject to availability)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" /> Available Time Slots
                </p>
                {TIME_SLOTS.map((group) => (
                  <div key={group.group} className="space-y-2">
                    <p className="text-xs font-bold text-slate-700">{group.group}</p>
                    <div className="flex flex-wrap gap-2">
                      {group.slots.map((slot) => {
                        const disabled = isSlotPast(slot);
                        const active = collectionSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              requestKeyRef.current = null;
                              setCollectionSlot(slot);
                            }}
                            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                              disabled
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed line-through'
                                : active
                                  ? 'bg-blue-600 text-white shadow-sm cursor-pointer'
                                  : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-400 cursor-pointer'
                            }`}
                          >
                            {formatSlotLabel(slot)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <FieldError error={errors.slot} />
              </div>
            </div>
          )}

          {/* STEP 5: MEDICAL & ADDITIONAL INFORMATION */}
          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Step 5: Medical &amp; Additional Information (Optional)
                </h3>
                <p className="text-xs text-slate-500">
                  Pre-filled from your Health Profile where available. Skip or edit any optional fields.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Referring Doctor Name</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Dr. Arvind Malhotra"
                    value={medicalNotes.referringDoctor}
                    onChange={(e) => setMedicalNotes({ ...medicalNotes, referringDoctor: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Doctor&apos;s Prescription (PDF/JPG/PNG, max 5MB)</label>
                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/40 px-3.5 py-2.5 text-xs">
                    <span className="truncate font-medium text-slate-700 flex items-center gap-1.5">
                      <Upload className="w-4 h-4 text-blue-600 shrink-0" />
                      {medicalNotes.prescriptionName || 'Upload prescription (optional)'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const fErr = validateFile(file, {
                          required: false,
                          allowedTypes: ['application/pdf', 'image/png', 'image/jpeg'],
                          maxBytes: 5 * 1024 * 1024,
                          label: 'Prescription file',
                        });
                        if (fErr) {
                          setErrors((p) => ({ ...p, prescription: fErr }));
                          notify(fErr, 'error');
                          return;
                        }
                        setErrors((p) => ({ ...p, prescription: '' }));
                        setMedicalNotes({
                          ...medicalNotes,
                          prescriptionName: file.name,
                          prescriptionSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                        });
                        notify('Prescription attached.');
                      }}
                    />
                  </label>
                  <FieldError error={errors.prescription} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Existing Medical Conditions</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Diabetes, Thyroid"
                    value={medicalNotes.existingConditions}
                    onChange={(e) => setMedicalNotes({ ...medicalNotes, existingConditions: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Current Medicines</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Metformin 500mg"
                    value={medicalNotes.currentMedicines}
                    onChange={(e) => setMedicalNotes({ ...medicalNotes, currentMedicines: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Allergies</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Penicillin, Latex"
                    value={medicalNotes.allergies}
                    onChange={(e) => setMedicalNotes({ ...medicalNotes, allergies: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Special Instructions</label>
                  <input
                    className={inputClass}
                    placeholder="Any special phlebotomy notes"
                    value={medicalNotes.specialInstructions}
                    onChange={(e) => setMedicalNotes({ ...medicalNotes, specialInstructions: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: PAYMENT & BOOKING SUMMARY */}
          {step === 6 && (
            <div className="space-y-5">
              <h3 className="text-lg font-bold text-slate-900">Step 6: Payment &amp; Booking Summary</h3>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 font-bold uppercase">Patient Name</span>
                    <p className="font-bold text-slate-900 text-sm">
                      {bookingForOther ? `${otherInfo.fullName} (${otherInfo.relationship})` : selfInfo.fullName}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase">Appointment Date &amp; Time</span>
                    <p className="font-bold text-slate-900 text-sm">
                      {collectionDate} · {formatSlotLabel(collectionSlot)}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 font-bold uppercase">
                      {collectionMode === 'home' ? 'Collection Address' : 'Selected Diagnostic Lab'}
                    </span>
                    <p className="font-semibold text-slate-800">
                      {collectionMode === 'home'
                        ? `${homeAddr.houseNo}, ${homeAddr.street}, ${homeAddr.city} - ${homeAddr.pincode}`
                        : `${chosenLab?.name} — ${chosenLab?.address}`}
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                  {selectedTests.map((t) => (
                    <div key={t.id} className="flex justify-between">
                      <span className="text-slate-700">{t.name}</span>
                      <span className="font-semibold text-slate-900">{rupees(t.price)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {collectionMode === 'lab'
                        ? 'Lab Visit – No Home Collection Charges'
                        : `Home Sample Collection Fee (${selectedArea?.name || 'Area'})`}
                    </span>
                    <span className={collectionMode === 'lab' ? 'font-bold text-emerald-700' : 'font-semibold'}>
                      {rupees(collectionCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-blue-700">
                    <span>Final Payable Amount</span>
                    <span>{rupees(finalTotal)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" /> Payment Options
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`rounded-xl border p-3.5 text-left text-xs ${
                      paymentMethod === 'cash'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-300'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <p className="font-bold text-slate-900">Cash / Pay at Collection</p>
                    <p className="text-slate-500 mt-0.5">Pay directly when the phlebotomist collects your sample.</p>
                  </button>
                  <button
                    type="button"
                    disabled
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left text-xs opacity-60 cursor-not-allowed"
                  >
                    <p className="font-bold text-slate-700">Online Payment (UPI / Cards)</p>
                    <p className="text-slate-500 mt-0.5">Online gateway integration is currently disabled — use Pay at Collection.</p>
                  </button>
                </div>
              </div>

              <div>
                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    name="terms"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => {
                      setTermsAccepted(e.target.checked);
                      setErrors((p) => ({ ...p, terms: validateStepField('terms', { termsAccepted: e.target.checked }) }));
                    }}
                    className={`mt-0.5 h-4 w-4 rounded ${errors.terms ? 'ring-2 ring-red-500 text-red-600' : 'text-blue-600'}`}
                  />
                  <span>
                    I confirm that the patient details are accurate and accept the MuftMadad Diagnostics booking &amp; sample collection Terms &amp; Conditions.
                  </span>
                </label>
                <FieldError error={errors.terms} />
              </div>

              {submitError && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 font-medium">
                  {submitError}
                </div>
              )}
            </div>
          )}

          {/* Step Controls */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={step === 1 || submitting}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className={secondaryBtn}
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            {step < 6 ? (
              <button type="button" onClick={handleNext} className={primaryBtn}>
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmBooking}
                className={primaryBtn}
              >
                <Sparkles className="w-4 h-4" />
                {submitting ? 'Confirming Booking...' : 'Confirm Booking'}
              </button>
            )}
          </div>
        </div>

        {/* Live Order Summary Sidebar */}
        <aside className={`${cardClass} lg:sticky lg:top-24 space-y-4`}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-blue-600" /> Order Summary
            </h3>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
              {selectedTests.length} selected
            </span>
          </div>

          {selectedTests.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              Select tests or health packages from Step 1 to see a live price breakdown.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {selectedTests.map((t) => (
                <div key={t.id} className="flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800">{t.name}</p>
                    <p className="text-slate-400">{t.sample_type}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-slate-900">{rupees(t.price)}</p>
                    <button
                      type="button"
                      onClick={() => toggleTest(t.id)}
                      className="text-[11px] text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Tests Subtotal</span>
              <span className="font-semibold">{rupees(testsSubtotal)}</span>
            </div>
            <div className="flex justify-between gap-2 text-slate-600">
              <span>
                {collectionMode === 'lab'
                  ? 'Lab Visit – No Home Collection Charges'
                  : `Home Sample Collection Fee: ${selectedArea ? rupees(collectionCharge) : 'Select area'}`}
              </span>
              <span className={collectionMode === 'lab' ? 'font-bold text-emerald-700' : 'font-semibold'}>
                {collectionMode === 'lab' ? rupees(0) : selectedArea ? rupees(collectionCharge) : '—'}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-blue-700">
              <span>Estimated Total</span>
              <span>{rupees(finalTotal)}</span>
            </div>
          </div>

          {collectionMode === 'home' && selectedArea ? (
            <p className="text-[11px] text-slate-500 bg-blue-50/70 rounded-xl p-2.5">
              Service area: <strong>{selectedArea.name}</strong> ({selectedArea.pincode})
            </p>
          ) : collectionMode === 'lab' ? (
            <p className="text-[11px] text-emerald-800 bg-emerald-50 rounded-xl p-2.5 font-medium">
              Lab Visit – No Home Collection Charges
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
