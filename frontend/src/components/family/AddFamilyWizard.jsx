'use client';

import React, { useState, useRef } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  UserPlus,
  UsersRound,
  HeartPulse,
  Building2,
  Gem,
  Wallet,
  ShieldCheck,
  FileText,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useFamily } from './FamilyContext';
import { RELATIONSHIP_OPTIONS, BLOOD_GROUPS, formatINR } from '@/data/familyPortalData';
import {
  gradCard,
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  Field,
  FileUploadBox,
  AvatarBadge,
  StatusBadge,
  DeterministicQR,
} from './FamilyUI';
import {
  validateName,
  validateMobile,
  validateEmail,
  validateDob,
  validateAddress,
  sanitizePhoneInput,
  focusFirstInvalidField,
  inputErrorBorder,
} from '@/lib/form-validation';

const STEPS = [
  { num: 1, title: 'Family Head Details' },
  { num: 2, title: 'Add Family Members' },
  { num: 3, title: 'Medical Information' },
  { num: 4, title: 'Property & Assets' },
  { num: 5, title: 'Documents & Nominees' },
  { num: 6, title: 'Review & Submit' },
];

const emptyMember = (idx) => ({
  tempId: `tmp-${Date.now()}-${idx}`,
  fullName: '',
  photo: '',
  photoName: '',
  dob: '',
  gender: 'Female',
  mobile: '',
  email: '',
  relationship: 'Wife',
  occupation: '',
  address: '',
});

export default function AddFamilyWizard() {
  const { registerCompleteFamily, openFamilyDetails, onNavigate, notify } = useFamily();
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [sameAddress, setSameAddress] = useState(true);
  const [submittedResult, setSubmittedResult] = useState(null);
  const wizardContainerRef = useRef(null);

  const [familyName, setFamilyName] = useState('');
  const [head, setHead] = useState({
    fullName: '',
    photo: '',
    photoName: '',
    dob: '',
    gender: 'Male',
    mobile: '',
    email: '',
    currentAddress: '',
    permanentAddress: '',
    occupation: '',
    emergencyContact: '',
  });

  const [members, setMembers] = useState([]);
  const [activeMedKey, setActiveMedKey] = useState('head');
  const [medicalByKey, setMedicalByKey] = useState({});

  const [assetTab, setAssetTab] = useState('property');
  const [properties, setProperties] = useState([]);
  const [goldAssets, setGoldAssets] = useState([]);
  const [financials, setFinancials] = useState([]);
  const [insurances, setInsurances] = useState([]);

  const [documents, setDocuments] = useState([]);
  const [nominees, setNominees] = useState([]);

  // Draft sub-forms for Step 4 & 5
  const [propDraft, setPropDraft] = useState({
    title: '',
    category: 'Residential Property',
    address: '',
    area: '',
    estimatedValue: '',
    registrationNumber: '',
    ownershipType: 'Individual',
    owners: [{ memberKey: 'head', percentage: 100 }],
  });

  const [goldDraft, setGoldDraft] = useState({
    ownerKey: 'head',
    category: 'Jewellery',
    itemName: '',
    weightGrams: '',
    purity: '22K (916 Hallmark)',
    quantity: 1,
    estimatedValue: '',
    storageType: 'Bank Locker',
    storageDetails: '',
  });

  const [finDraft, setFinDraft] = useState({
    memberKey: 'head',
    category: 'Bank Accounts',
    institution: '',
    accountNumber: '',
    balanceOrValue: '',
    nomineeName: '',
  });

  const [insDraft, setInsDraft] = useState({
    memberKey: 'head',
    category: 'LIC Details',
    provider: 'LIC of India',
    planName: '',
    policyNumber: '',
    sumAssured: '',
    premiumAmount: '',
    nextDueDate: '',
    nomineeName: '',
  });

  const [docDraft, setDocDraft] = useState({
    memberKey: 'head',
    category: 'Identity Documents',
    title: '',
    fileName: '',
    fileSize: '',
  });

  const [nomDraft, setNomDraft] = useState({
    memberKey: 'head',
    nomineeName: '',
    relationship: 'Wife',
    sharePercentage: 100,
    linkedAsset: 'All Assets & Policies',
  });

  const allPeople = [
    { key: 'head', label: `${head.fullName || 'Family Head'} (Head)` },
    ...members.map((m, i) => ({
      key: m.tempId,
      label: `${m.fullName || `Member ${i + 1}`} (${m.relationship})`,
    })),
  ];

  const validateStep1Field = (field, h = head) => {
    switch (field) {
      case 'fullName':
        return validateName(h.fullName, { required: true, label: 'Full Name' });
      case 'dob':
        return validateDob(h.dob, { required: true, allowFuture: false, label: 'Date of Birth' });
      case 'mobile':
        return validateMobile(h.mobile, { required: true, allowInternational: true, label: 'Mobile number' });
      case 'email':
        return validateEmail(h.email, { required: false, label: 'Email address' });
      case 'emergencyContact':
        return validateMobile(h.emergencyContact, { required: true, allowInternational: true, label: 'Emergency contact' });
      case 'currentAddress':
        return validateAddress(h.currentAddress, { required: true, minLength: 5, label: 'Current address' });
      default:
        return '';
    }
  };

  const validateStep1 = () => {
    const e = {};
    for (const f of ['fullName', 'dob', 'mobile', 'email', 'emergencyContact', 'currentAddress']) {
      const msg = validateStep1Field(f);
      if (msg) e[f] = msg;
    }
    setErrors(e);
    if (Object.keys(e).length > 0) {
      focusFirstInvalidField(e, wizardContainerRef.current);
      notify('Please fix the highlighted Family Head details.', 'error');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    const e = {};
    members.forEach((m) => {
      const nameErr = validateName(m.fullName, { required: true, label: 'Member Full Name' });
      const dobErr = validateDob(m.dob, { required: true, allowFuture: false, label: 'Date of Birth' });
      const mobErr = validateMobile(m.mobile, { required: false, allowInternational: true, label: 'Mobile number' });
      const emailErr = validateEmail(m.email, { required: false, label: 'Email address' });
      if (nameErr) e[`m_${m.tempId}_fullName`] = nameErr;
      if (dobErr) e[`m_${m.tempId}_dob`] = dobErr;
      if (mobErr) e[`m_${m.tempId}_mobile`] = mobErr;
      if (emailErr) e[`m_${m.tempId}_email`] = emailErr;
    });
    setErrors(e);
    if (Object.keys(e).length > 0) {
      focusFirstInvalidField(e, wizardContainerRef.current);
      notify('Please fix the highlighted member details.', 'error');
      return false;
    }
    return true;
  };

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep((s) => Math.min(6, s + 1));
  };

  const prevStep = () => setStep((s) => Math.max(1, s - 1));

  const addPropertyItem = () => {
    if (!propDraft.title.trim()) {
      notify('Enter a property title first.', 'error');
      return;
    }
    const sumPct = propDraft.owners.reduce((s, o) => s + Number(o.percentage || 0), 0);
    if (sumPct !== 100) {
      notify(`Total ownership percentage must equal 100% (currently ${sumPct}%).`, 'error');
      return;
    }
    setProperties((prev) => [...prev, { ...propDraft, id: Date.now() }]);
    setPropDraft({
      title: '',
      category: 'Residential Property',
      address: '',
      area: '',
      estimatedValue: '',
      registrationNumber: '',
      ownershipType: 'Individual',
      owners: [{ memberKey: 'head', percentage: 100 }],
    });
    notify('Property added to registration list.');
  };

  const handleFinalSubmit = () => {
    if (!validateStep1() || !validateStep2()) {
      setStep(1);
      return;
    }
    const res = registerCompleteFamily({
      familyName:
        familyName.trim() || `${head.fullName.trim().split(' ').slice(-1)[0] || 'New'} Family`,
      head: {
        ...head,
        permanentAddress: sameAddress ? head.currentAddress : head.permanentAddress,
      },
      members,
      medicalByKey,
      properties,
      goldAssets,
      financials,
      insurances,
      documents,
      nominees,
    });
    setSubmittedResult(res);
  };

  /* ─── Success Screen ────────────────────────────────────────────────────────*/
  if (submittedResult) {
    const { family, members: createdMembers } = submittedResult;
    return (
      <div className={cardClass + ' max-w-4xl mx-auto space-y-6'}>
        <div className="rounded-2xl p-6 text-white text-center space-y-2" style={{ background: gradCard }}>
          <CheckCircle2 className="w-14 h-14 mx-auto" />
          <h2 className="text-2xl font-bold">Family Registered Successfully!</h2>
          <p className="text-sm text-blue-100">
            Unique Family ID and Individual Member IDs have been generated for {family.familyName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Family Unique ID</p>
            <p className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{family.uniqueId}</p>
            <p className="text-sm text-slate-600 mt-1">
              {family.familyName} · {createdMembers.length} Member(s) · Status: Active
            </p>
          </div>
          <DeterministicQR value={family.uniqueId} size={112} />
        </div>

        <div className="space-y-3">
          <h3 className="font-bold text-slate-900">Generated Individual Member Unique IDs</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {createdMembers.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge name={m.fullName} photo={m.photo} size="sm" />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{m.fullName}</p>
                    <p className="text-xs text-slate-500">{m.relationship}</p>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg shrink-0">
                  {m.uniqueId}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setSubmittedResult(null);
              setStep(1);
              setFamilyName('');
              setHead({
                fullName: '',
                photo: '',
                photoName: '',
                dob: '',
                gender: 'Male',
                mobile: '',
                email: '',
                currentAddress: '',
                permanentAddress: '',
                occupation: '',
                emergencyContact: '',
              });
              setMembers([]);
              setMedicalByKey({});
              setProperties([]);
              setGoldAssets([]);
              setFinancials([]);
              setInsurances([]);
              setDocuments([]);
              setNominees([]);
            }}
            className={secondaryBtn}
          >
            Register Another Family
          </button>
          <button
            type="button"
            onClick={() => openFamilyDetails(family.id)}
            className={primaryBtn}
          >
            View Family Details
          </button>
        </div>
      </div>
    );
  }

  const currentMed = medicalByKey[activeMedKey] || {
    bloodGroup: 'O+',
    existingDiseases: '',
    allergies: '',
    currentMedicines: '',
    previousSurgeries: '',
    doctorName: '',
    doctorPhone: '',
    hospitalName: '',
    healthInsurancePolicy: '',
    notes: '',
  };

  const updateCurrentMed = (patch) => {
    setMedicalByKey((prev) => ({
      ...prev,
      [activeMedKey]: { ...currentMed, ...patch },
    }));
  };

  return (
    <div ref={wizardContainerRef} className="max-w-5xl mx-auto space-y-6">
      {/* Header & Stepper */}
      <div className={cardClass + ' space-y-5'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Add New Family — Multi-Step Registration
            </h2>
            <p className="text-sm text-slate-500">
              Complete all 6 steps to onboard a family, members, medical records, assets &amp; nominees.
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
                    ? 'text-white shadow-sm'
                    : done
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-50 text-slate-500 border border-slate-100'
                }`}
                style={active ? { background: gradCard } : {}}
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
                <span className="leading-tight truncate">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className={cardClass + ' space-y-5'}>
        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 1: Family Head Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Family Name / Label (Optional)">
                <input
                  className={inputClass}
                  placeholder="e.g. Kapoor Family"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                />
              </Field>
              <Field label="Full Name" required error={errors.fullName}>
                <input
                  name="fullName"
                  className={inputErrorBorder(errors.fullName, inputClass)}
                  placeholder="e.g. Vikram Kapoor"
                  value={head.fullName}
                  onChange={(e) => {
                    const next = { ...head, fullName: e.target.value };
                    setHead(next);
                    if (errors.fullName) setErrors({ ...errors, fullName: validateStep1Field('fullName', next) });
                  }}
                  onBlur={() => setErrors({ ...errors, fullName: validateStep1Field('fullName') })}
                />
              </Field>
              <Field label="Date of Birth" required error={errors.dob}>
                <input
                  name="dob"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  className={inputErrorBorder(errors.dob, inputClass)}
                  value={head.dob}
                  onChange={(e) => {
                    const next = { ...head, dob: e.target.value };
                    setHead(next);
                    if (errors.dob) setErrors({ ...errors, dob: validateStep1Field('dob', next) });
                  }}
                  onBlur={() => setErrors({ ...errors, dob: validateStep1Field('dob') })}
                />
              </Field>
              <Field label="Gender" required>
                <select
                  className={inputClass}
                  value={head.gender}
                  onChange={(e) => setHead({ ...head, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </Field>
              <Field label="Mobile Number" required error={errors.mobile}>
                <input
                  name="mobile"
                  type="tel"
                  inputMode="tel"
                  className={inputErrorBorder(errors.mobile, inputClass)}
                  placeholder="+91 98XXXXXXXX"
                  value={head.mobile}
                  onChange={(e) => {
                    const next = { ...head, mobile: sanitizePhoneInput(e.target.value, { allowInternational: true }) };
                    setHead(next);
                    if (errors.mobile) setErrors({ ...errors, mobile: validateStep1Field('mobile', next) });
                  }}
                  onBlur={() => setErrors({ ...errors, mobile: validateStep1Field('mobile') })}
                />
              </Field>
              <Field label="Email Address" error={errors.email}>
                <input
                  name="email"
                  type="email"
                  className={inputErrorBorder(errors.email, inputClass)}
                  placeholder="head@example.in"
                  value={head.email}
                  onChange={(e) => {
                    const next = { ...head, email: e.target.value };
                    setHead(next);
                    if (errors.email) setErrors({ ...errors, email: validateStep1Field('email', next) });
                  }}
                  onBlur={() => setErrors({ ...errors, email: validateStep1Field('email') })}
                />
              </Field>
              <Field label="Occupation">
                <input
                  className={inputClass}
                  placeholder="e.g. Business Owner / Engineer"
                  value={head.occupation}
                  onChange={(e) => setHead({ ...head, occupation: e.target.value })}
                />
              </Field>
              <Field label="Emergency Contact" required error={errors.emergencyContact}>
                <input
                  name="emergencyContact"
                  type="tel"
                  inputMode="tel"
                  className={inputErrorBorder(errors.emergencyContact, inputClass)}
                  placeholder="+91 98XXXXXXXX"
                  value={head.emergencyContact}
                  onChange={(e) => {
                    const next = { ...head, emergencyContact: sanitizePhoneInput(e.target.value, { allowInternational: true }) };
                    setHead(next);
                    if (errors.emergencyContact) setErrors({ ...errors, emergencyContact: validateStep1Field('emergencyContact', next) });
                  }}
                  onBlur={() => setErrors({ ...errors, emergencyContact: validateStep1Field('emergencyContact') })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Current Address" required error={errors.currentAddress}>
                  <input
                    name="currentAddress"
                    className={inputErrorBorder(errors.currentAddress, inputClass)}
                    placeholder="House No., Locality, City, State, PIN"
                    value={head.currentAddress}
                    onChange={(e) => {
                      const next = { ...head, currentAddress: e.target.value };
                      setHead(next);
                      if (errors.currentAddress) setErrors({ ...errors, currentAddress: validateStep1Field('currentAddress', next) });
                    }}
                    onBlur={() => setErrors({ ...errors, currentAddress: validateStep1Field('currentAddress') })}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameAddress}
                    onChange={(e) => setSameAddress(e.target.checked)}
                  />
                  Permanent Address is same as Current Address
                </label>
                {!sameAddress && (
                  <Field label="Permanent Address">
                    <input
                      className={inputClass}
                      placeholder="Permanent home address"
                      value={head.permanentAddress}
                      onChange={(e) => setHead({ ...head, permanentAddress: e.target.value })}
                    />
                  </Field>
                )}
              </div>
              <div className="sm:col-span-2">
                <Field label="Profile Photo">
                  <FileUploadBox
                    accept="image/*"
                    label="Upload Family Head Photo"
                    currentName={head.photoName}
                    onFileSelected={({ fileName, dataUrl }) =>
                      setHead({ ...head, photoName: fileName, photo: dataUrl })
                    }
                  />
                </Field>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Step 2: Add Family Members</h3>
                <p className="text-xs text-slate-500">
                  Add spouse, children, parents or dependents dynamically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMembers((prev) => [...prev, emptyMember(prev.length + 1)])}
                className={primaryBtn}
              >
                <UserPlus className="w-4 h-4" /> Add More Members
              </button>
            </div>

            {members.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-3">
                <UsersRound className="w-10 h-10 text-blue-600 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">
                  No additional members added yet.
                </p>
                <p className="text-xs text-slate-500">
                  Click &ldquo;Add More Members&rdquo; to add family members, or continue if registering only the Family Head.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {members.map((m, idx) => (
                  <div
                    key={m.tempId}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-blue-800">
                        Family Member #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setMembers((prev) => prev.filter((x) => x.tempId !== m.tempId))
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <Field label="Full Name" required error={errors[`m_${m.tempId}_fullName`]}>
                        <input
                          name={`m_${m.tempId}_fullName`}
                          className={inputErrorBorder(errors[`m_${m.tempId}_fullName`], inputClass)}
                          value={m.fullName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId ? { ...x, fullName: val } : x
                              )
                            );
                            if (errors[`m_${m.tempId}_fullName`]) {
                              setErrors((prev) => ({ ...prev, [`m_${m.tempId}_fullName`]: validateName(val, { required: true, label: 'Member Full Name' }) }));
                            }
                          }}
                          onBlur={() => setErrors((prev) => ({ ...prev, [`m_${m.tempId}_fullName`]: validateName(m.fullName, { required: true, label: 'Member Full Name' }) }))}
                        />
                      </Field>
                      <Field label="Relationship with Head" required>
                        <select
                          className={inputClass}
                          value={m.relationship}
                          onChange={(e) =>
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId ? { ...x, relationship: e.target.value } : x
                              )
                            )
                          }
                        >
                          {RELATIONSHIP_OPTIONS.map((rel) => (
                            <option key={rel} value={rel}>
                              {rel}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Date of Birth" required error={errors[`m_${m.tempId}_dob`]}>
                        <input
                          name={`m_${m.tempId}_dob`}
                          type="date"
                          max={new Date().toISOString().split('T')[0]}
                          className={inputErrorBorder(errors[`m_${m.tempId}_dob`], inputClass)}
                          value={m.dob}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId ? { ...x, dob: val } : x
                              )
                            );
                            if (errors[`m_${m.tempId}_dob`]) {
                              setErrors((prev) => ({ ...prev, [`m_${m.tempId}_dob`]: validateDob(val, { required: true, allowFuture: false, label: 'Date of Birth' }) }));
                            }
                          }}
                          onBlur={() => setErrors((prev) => ({ ...prev, [`m_${m.tempId}_dob`]: validateDob(m.dob, { required: true, allowFuture: false, label: 'Date of Birth' }) }))}
                        />
                      </Field>
                      <Field label="Gender">
                        <select
                          className={inputClass}
                          value={m.gender}
                          onChange={(e) =>
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId ? { ...x, gender: e.target.value } : x
                              )
                            )
                          }
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </Field>
                      <Field label="Mobile Number" error={errors[`m_${m.tempId}_mobile`]}>
                        <input
                          name={`m_${m.tempId}_mobile`}
                          type="tel"
                          inputMode="tel"
                          className={inputErrorBorder(errors[`m_${m.tempId}_mobile`], inputClass)}
                          value={m.mobile}
                          onChange={(e) => {
                            const val = sanitizePhoneInput(e.target.value, { allowInternational: true });
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId ? { ...x, mobile: val } : x
                              )
                            );
                            if (errors[`m_${m.tempId}_mobile`]) {
                              setErrors((prev) => ({ ...prev, [`m_${m.tempId}_mobile`]: validateMobile(val, { required: false, allowInternational: true, label: 'Mobile number' }) }));
                            }
                          }}
                          onBlur={() => setErrors((prev) => ({ ...prev, [`m_${m.tempId}_mobile`]: validateMobile(m.mobile, { required: false, allowInternational: true, label: 'Mobile number' }) }))}
                        />
                      </Field>
                      <Field label="Email" error={errors[`m_${m.tempId}_email`]}>
                        <input
                          name={`m_${m.tempId}_email`}
                          type="email"
                          className={inputErrorBorder(errors[`m_${m.tempId}_email`], inputClass)}
                          value={m.email}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId ? { ...x, email: val } : x
                              )
                            );
                            if (errors[`m_${m.tempId}_email`]) {
                              setErrors((prev) => ({ ...prev, [`m_${m.tempId}_email`]: validateEmail(val, { required: false, label: 'Email address' }) }));
                            }
                          }}
                          onBlur={() => setErrors((prev) => ({ ...prev, [`m_${m.tempId}_email`]: validateEmail(m.email, { required: false, label: 'Email address' }) }))}
                        />
                      </Field>
                      <Field label="Occupation">
                        <input
                          className={inputClass}
                          value={m.occupation}
                          onChange={(e) =>
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId ? { ...x, occupation: e.target.value } : x
                              )
                            )
                          }
                        />
                      </Field>
                      <Field label="Address">
                        <input
                          className={inputClass}
                          placeholder="Leave blank if same as head"
                          value={m.address}
                          onChange={(e) =>
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId ? { ...x, address: e.target.value } : x
                              )
                            )
                          }
                        />
                      </Field>
                      <Field label="Profile Photo">
                        <FileUploadBox
                          accept="image/*"
                          label="Upload Photo"
                          currentName={m.photoName}
                          onFileSelected={({ fileName, dataUrl }) =>
                            setMembers((prev) =>
                              prev.map((x) =>
                                x.tempId === m.tempId
                                  ? { ...x, photoName: fileName, photo: dataUrl }
                                  : x
                              )
                            )
                          }
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Step 3: Medical Information (Per Member)
              </h3>
              <p className="text-xs text-slate-500">
                Select each family member below to enter their separate blood group, allergies, medicines, doctor &amp; insurance.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {allPeople.map((p) => {
                const hasMed = Boolean(medicalByKey[p.key]?.bloodGroup);
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setActiveMedKey(p.key)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-all ${
                      activeMedKey === p.key
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>{p.label}</span>
                    {hasMed && <Check className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
              <Field label="Blood Group">
                <select
                  className={inputClass}
                  value={currentMed.bloodGroup}
                  onChange={(e) => updateCurrentMed({ bloodGroup: e.target.value })}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Existing Diseases (comma-separated)">
                <input
                  className={inputClass}
                  placeholder="e.g. Diabetes, Hypertension"
                  value={currentMed.existingDiseases}
                  onChange={(e) => updateCurrentMed({ existingDiseases: e.target.value })}
                />
              </Field>
              <Field label="Allergies (comma-separated)">
                <input
                  className={inputClass}
                  placeholder="e.g. Penicillin, Peanuts"
                  value={currentMed.allergies}
                  onChange={(e) => updateCurrentMed({ allergies: e.target.value })}
                />
              </Field>
              <Field label="Current Medicines (comma-separated)">
                <input
                  className={inputClass}
                  placeholder="e.g. Metformin 500mg, Thyronorm"
                  value={currentMed.currentMedicines}
                  onChange={(e) => updateCurrentMed({ currentMedicines: e.target.value })}
                />
              </Field>
              <Field label="Previous Surgeries (comma-separated)">
                <input
                  className={inputClass}
                  placeholder="e.g. Appendectomy (2015)"
                  value={currentMed.previousSurgeries}
                  onChange={(e) => updateCurrentMed({ previousSurgeries: e.target.value })}
                />
              </Field>
              <Field label="Primary Doctor Name &amp; Phone">
                <input
                  className={inputClass}
                  placeholder="e.g. Dr. Arvind Malhotra"
                  value={currentMed.doctorName}
                  onChange={(e) => updateCurrentMed({ doctorName: e.target.value })}
                />
              </Field>
              <Field label="Preferred Hospital">
                <input
                  className={inputClass}
                  placeholder="e.g. SMS Hospital, Jaipur"
                  value={currentMed.hospitalName}
                  onChange={(e) => updateCurrentMed({ hospitalName: e.target.value })}
                />
              </Field>
              <Field label="Health Insurance Policy">
                <input
                  className={inputClass}
                  placeholder="e.g. Star Health Family Optima"
                  value={currentMed.healthInsurancePolicy}
                  onChange={(e) => updateCurrentMed({ healthInsurancePolicy: e.target.value })}
                />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 4: Property &amp; Assets</h3>

            <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
              {[
                ['property', `Properties (${properties.length})`, Building2],
                ['gold', `Gold & Valuables (${goldAssets.length})`, Gem],
                ['finance', `Bank & Investments (${financials.length})`, Wallet],
                ['insurance', `LIC & Insurance (${insurances.length})`, ShieldCheck],
              ].map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAssetTab(key)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    assetTab === key
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
            </div>

            {assetTab === 'property' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <Field label="Property Title">
                    <input
                      className={inputClass}
                      placeholder="e.g. Ancestral House / Flat"
                      value={propDraft.title}
                      onChange={(e) => setPropDraft({ ...propDraft, title: e.target.value })}
                    />
                  </Field>
                  <Field label="Property Category">
                    <select
                      className={inputClass}
                      value={propDraft.category}
                      onChange={(e) => setPropDraft({ ...propDraft, category: e.target.value })}
                    >
                      <option>Residential Property</option>
                      <option>Commercial Property</option>
                      <option>Agricultural Land</option>
                    </select>
                  </Field>
                  <Field label="Estimated Value (INR)">
                    <input
                      type="number"
                      className={inputClass}
                      value={propDraft.estimatedValue}
                      onChange={(e) => setPropDraft({ ...propDraft, estimatedValue: e.target.value })}
                    />
                  </Field>
                  <Field label="Area / Registration No.">
                    <input
                      className={inputClass}
                      placeholder="e.g. 1800 sq.ft · Reg #1234"
                      value={propDraft.area}
                      onChange={(e) => setPropDraft({ ...propDraft, area: e.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-500">
                        Owners &amp; Ownership % (Must total 100%)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPropDraft((p) => ({
                            ...p,
                            owners: [...p.owners, { memberKey: 'head', percentage: 0 }],
                          }))
                        }
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        + Add Joint Owner
                      </button>
                    </div>
                    {propDraft.owners.map((o, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <select
                          className={inputClass}
                          value={o.memberKey}
                          onChange={(e) => {
                            const updated = [...propDraft.owners];
                            updated[idx].memberKey = e.target.value;
                            setPropDraft({ ...propDraft, owners: updated });
                          }}
                        >
                          {allPeople.map((p) => (
                            <option key={p.key} value={p.key}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          className={`${inputClass} w-28`}
                          value={o.percentage}
                          onChange={(e) => {
                            const updated = [...propDraft.owners];
                            updated[idx].percentage = Number(e.target.value);
                            setPropDraft({ ...propDraft, owners: updated });
                          }}
                        />
                        <span className="text-xs font-bold text-slate-500">%</span>
                      </div>
                    ))}
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <button type="button" onClick={addPropertyItem} className={primaryBtn}>
                      <Plus className="w-4 h-4" /> Add Property
                    </button>
                  </div>
                </div>
                {properties.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm">
                    <div>
                      <p className="font-bold">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.category} · {p.owners.length > 1 ? 'Joint' : 'Individual'} · {formatINR(p.estimatedValue)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProperties((prev) => prev.filter((x) => x.id !== p.id))}
                      className="text-rose-600 text-xs font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            {assetTab === 'gold' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <Field label="Owner">
                    <select
                      className={inputClass}
                      value={goldDraft.ownerKey}
                      onChange={(e) => setGoldDraft({ ...goldDraft, ownerKey: e.target.value })}
                    >
                      {allPeople.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Category">
                    <select
                      className={inputClass}
                      value={goldDraft.category}
                      onChange={(e) => setGoldDraft({ ...goldDraft, category: e.target.value })}
                    >
                      <option>Jewellery</option>
                      <option>Gold Coins &amp; Bars</option>
                      <option>Silver &amp; Diamonds</option>
                    </select>
                  </Field>
                  <Field label="Item Name">
                    <input
                      className={inputClass}
                      placeholder="e.g. Gold Bangles Set"
                      value={goldDraft.itemName}
                      onChange={(e) => setGoldDraft({ ...goldDraft, itemName: e.target.value })}
                    />
                  </Field>
                  <Field label="Weight (grams)">
                    <input
                      type="number"
                      className={inputClass}
                      value={goldDraft.weightGrams}
                      onChange={(e) => setGoldDraft({ ...goldDraft, weightGrams: e.target.value })}
                    />
                  </Field>
                  <Field label="Purity">
                    <input
                      className={inputClass}
                      value={goldDraft.purity}
                      onChange={(e) => setGoldDraft({ ...goldDraft, purity: e.target.value })}
                    />
                  </Field>
                  <Field label="Storage Location">
                    <input
                      className={inputClass}
                      placeholder="e.g. SBI Bank Locker #12"
                      value={goldDraft.storageDetails}
                      onChange={(e) => setGoldDraft({ ...goldDraft, storageDetails: e.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!goldDraft.itemName.trim()) {
                          notify('Enter gold item name.', 'error');
                          return;
                        }
                        setGoldAssets((prev) => [...prev, { ...goldDraft, id: Date.now() }]);
                        setGoldDraft({
                          ...goldDraft,
                          itemName: '',
                          weightGrams: '',
                          estimatedValue: '',
                          storageDetails: '',
                        });
                        notify('Gold asset added.');
                      }}
                      className={primaryBtn}
                    >
                      <Plus className="w-4 h-4" /> Add Gold Asset
                    </button>
                  </div>
                </div>
                {goldAssets.map((g) => (
                  <div key={g.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm">
                    <div>
                      <p className="font-bold">{g.itemName}</p>
                      <p className="text-xs text-slate-500">
                        {g.category} · {g.weightGrams}g · {g.purity}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGoldAssets((prev) => prev.filter((x) => x.id !== g.id))}
                      className="text-rose-600 text-xs font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            {assetTab === 'finance' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <Field label="Account Holder">
                    <select
                      className={inputClass}
                      value={finDraft.memberKey}
                      onChange={(e) => setFinDraft({ ...finDraft, memberKey: e.target.value })}
                    >
                      {allPeople.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Type">
                    <select
                      className={inputClass}
                      value={finDraft.category}
                      onChange={(e) => setFinDraft({ ...finDraft, category: e.target.value })}
                    >
                      <option>Bank Accounts</option>
                      <option>Fixed Deposits</option>
                      <option>Recurring Deposits</option>
                      <option>Mutual Funds</option>
                      <option>Shares &amp; Investments</option>
                      <option>Loans &amp; Liabilities</option>
                    </select>
                  </Field>
                  <Field label="Bank / Institution">
                    <input
                      className={inputClass}
                      placeholder="e.g. SBI Savings / HDFC MF"
                      value={finDraft.institution}
                      onChange={(e) => setFinDraft({ ...finDraft, institution: e.target.value })}
                    />
                  </Field>
                  <Field label="Value / Balance (INR)">
                    <input
                      type="number"
                      className={inputClass}
                      value={finDraft.balanceOrValue}
                      onChange={(e) => setFinDraft({ ...finDraft, balanceOrValue: e.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!finDraft.institution.trim()) {
                          notify('Enter institution name.', 'error');
                          return;
                        }
                        setFinancials((prev) => [...prev, { ...finDraft, id: Date.now() }]);
                        setFinDraft({ ...finDraft, institution: '', balanceOrValue: '' });
                        notify('Financial record added.');
                      }}
                      className={primaryBtn}
                    >
                      <Plus className="w-4 h-4" /> Add Financial Record
                    </button>
                  </div>
                </div>
                {financials.map((f) => (
                  <div key={f.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm">
                    <div>
                      <p className="font-bold">{f.institution}</p>
                      <p className="text-xs text-slate-500">
                        {f.category} · {formatINR(f.balanceOrValue)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFinancials((prev) => prev.filter((x) => x.id !== f.id))}
                      className="text-rose-600 text-xs font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            {assetTab === 'insurance' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <Field label="Insured Member">
                    <select
                      className={inputClass}
                      value={insDraft.memberKey}
                      onChange={(e) => setInsDraft({ ...insDraft, memberKey: e.target.value })}
                    >
                      {allPeople.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Policy Type">
                    <select
                      className={inputClass}
                      value={insDraft.category}
                      onChange={(e) => setInsDraft({ ...insDraft, category: e.target.value })}
                    >
                      <option>LIC Details</option>
                      <option>Life Insurance</option>
                      <option>Health Insurance</option>
                    </select>
                  </Field>
                  <Field label="Plan Name">
                    <input
                      className={inputClass}
                      placeholder="e.g. LIC Jeevan Umang"
                      value={insDraft.planName}
                      onChange={(e) => setInsDraft({ ...insDraft, planName: e.target.value })}
                    />
                  </Field>
                  <Field label="Sum Assured (INR)">
                    <input
                      type="number"
                      className={inputClass}
                      value={insDraft.sumAssured}
                      onChange={(e) => setInsDraft({ ...insDraft, sumAssured: e.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!insDraft.planName.trim()) {
                          notify('Enter policy plan name.', 'error');
                          return;
                        }
                        setInsurances((prev) => [...prev, { ...insDraft, id: Date.now() }]);
                        setInsDraft({ ...insDraft, planName: '', sumAssured: '' });
                        notify('Policy added.');
                      }}
                      className={primaryBtn}
                    >
                      <Plus className="w-4 h-4" /> Add Policy
                    </button>
                  </div>
                </div>
                {insurances.map((i) => (
                  <div key={i.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm">
                    <div>
                      <p className="font-bold">{i.planName}</p>
                      <p className="text-xs text-slate-500">
                        {i.category} · Cover: {formatINR(i.sumAssured)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInsurances((prev) => prev.filter((x) => x.id !== i.id))}
                      className="text-rose-600 text-xs font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 5 */}
        {step === 5 && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-900">Step 5: Documents &amp; Nominees</h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Upload Documents */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" /> Upload Documents ({documents.length})
                </h4>
                <Field label="Member">
                  <select
                    className={inputClass}
                    value={docDraft.memberKey}
                    onChange={(e) => setDocDraft({ ...docDraft, memberKey: e.target.value })}
                  >
                    {allPeople.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Document Category">
                  <select
                    className={inputClass}
                    value={docDraft.category}
                    onChange={(e) => setDocDraft({ ...docDraft, category: e.target.value })}
                  >
                    <option>Identity Documents</option>
                    <option>Property Documents</option>
                    <option>Medical Documents</option>
                    <option>Bank Documents</option>
                    <option>Legal Documents</option>
                    <option>Other Documents</option>
                  </select>
                </Field>
                <Field label="Document Title">
                  <input
                    className={inputClass}
                    placeholder="e.g. Aadhaar Card"
                    value={docDraft.title}
                    onChange={(e) => setDocDraft({ ...docDraft, title: e.target.value })}
                  />
                </Field>
                <FileUploadBox
                  label="Select File (PDF / Image)"
                  currentName={docDraft.fileName}
                  onFileSelected={({ fileName, fileSize }) =>
                    setDocDraft({ ...docDraft, fileName, fileSize })
                  }
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!docDraft.title.trim()) {
                      notify('Enter document title.', 'error');
                      return;
                    }
                    setDocuments((prev) => [...prev, { ...docDraft, id: Date.now() }]);
                    setDocDraft({ ...docDraft, title: '', fileName: '', fileSize: '' });
                    notify('Document attached.');
                  }}
                  className={`${secondaryBtn} w-full`}
                >
                  <Plus className="w-4 h-4" /> Attach Document
                </button>
                {documents.map((d) => (
                  <div key={d.id} className="flex justify-between items-center text-xs bg-slate-50 p-2.5 rounded-lg">
                    <span className="font-semibold">{d.title} ({d.category})</span>
                    <button
                      type="button"
                      onClick={() => setDocuments((prev) => prev.filter((x) => x.id !== d.id))}
                      className="text-rose-600 font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {/* Nominee Information */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Nominee Information ({nominees.length})
                </h4>
                <Field label="For Family Member">
                  <select
                    className={inputClass}
                    value={nomDraft.memberKey}
                    onChange={(e) => setNomDraft({ ...nomDraft, memberKey: e.target.value })}
                  >
                    {allPeople.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Nominee Full Name">
                  <input
                    className={inputClass}
                    placeholder="e.g. Sunita Kapoor"
                    value={nomDraft.nomineeName}
                    onChange={(e) => setNomDraft({ ...nomDraft, nomineeName: e.target.value })}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Relationship">
                    <select
                      className={inputClass}
                      value={nomDraft.relationship}
                      onChange={(e) => setNomDraft({ ...nomDraft, relationship: e.target.value })}
                    >
                      {RELATIONSHIP_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Share %">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      className={inputClass}
                      value={nomDraft.sharePercentage}
                      onChange={(e) => setNomDraft({ ...nomDraft, sharePercentage: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Linked Asset / Policy">
                  <input
                    className={inputClass}
                    value={nomDraft.linkedAsset}
                    onChange={(e) => setNomDraft({ ...nomDraft, linkedAsset: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  onClick={() => {
                    if (!nomDraft.nomineeName.trim()) {
                      notify('Enter nominee name.', 'error');
                      return;
                    }
                    setNominees((prev) => [...prev, { ...nomDraft, id: Date.now() }]);
                    setNomDraft({ ...nomDraft, nomineeName: '' });
                    notify('Nominee added.');
                  }}
                  className={`${secondaryBtn} w-full`}
                >
                  <Plus className="w-4 h-4" /> Add Nominee
                </button>
                {nominees.map((n) => (
                  <div key={n.id} className="flex justify-between items-center text-xs bg-slate-50 p-2.5 rounded-lg">
                    <span className="font-semibold">
                      {n.nomineeName} ({n.relationship} · {n.sharePercentage}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => setNominees((prev) => prev.filter((x) => x.id !== n.id))}
                      className="text-rose-600 font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 6 */}
        {step === 6 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Step 6: Review &amp; Submit</h3>
                <p className="text-xs text-slate-500">
                  Verify all details before generating Family Unique ID and Member Unique IDs.
                </p>
              </div>
              <StatusBadge status="Ready to Register" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <AvatarBadge name={head.fullName} photo={head.photo} size="md" />
                  <div>
                    <p className="font-bold text-slate-900">{head.fullName}</p>
                    <p className="text-xs text-slate-500">
                      Family Head · {head.mobile} · {head.occupation || 'N/A'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  <strong>Address:</strong> {head.currentAddress}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-1.5 text-xs">
                <p className="font-bold text-slate-800 text-sm">Registration Summary</p>
                <p><strong>Additional Family Members:</strong> {members.length}</p>
                <p><strong>Medical Profiles Filled:</strong> {Object.keys(medicalByKey).length}</p>
                <p><strong>Properties:</strong> {properties.length} · <strong>Gold Assets:</strong> {goldAssets.length}</p>
                <p><strong>Financial Accounts:</strong> {financials.length} · <strong>Policies:</strong> {insurances.length}</p>
                <p><strong>Documents:</strong> {documents.length} · <strong>Nominees:</strong> {nominees.length}</p>
              </div>
            </div>

            {members.length > 0 && (
              <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                <p className="text-xs font-bold uppercase text-slate-500">Members to be Registered</p>
                <div className="flex flex-wrap gap-2">
                  {members.map((m) => (
                    <span
                      key={m.tempId}
                      className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800"
                    >
                      {m.fullName} ({m.relationship})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={prevStep}
            className={secondaryBtn}
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          {step < 6 ? (
            <button type="button" onClick={nextStep} className={primaryBtn}>
              Next Step <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button type="button" onClick={handleFinalSubmit} className={primaryBtn}>
              <Sparkles className="w-4 h-4" /> Submit &amp; Generate Unique IDs
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
