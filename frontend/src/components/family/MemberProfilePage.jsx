'use client';

import React, { useState, useRef } from 'react';
import {
  User,
  HeartPulse,
  Building2,
  Gem,
  Wallet,
  ShieldCheck,
  FileText,
  Siren,
  Pencil,
  Save,
  Eye,
  Plus,
} from 'lucide-react';
import { useFamily } from './FamilyContext';
import {
  BLOOD_GROUPS,
  RELATIONSHIP_OPTIONS,
  calculateMemberCompletion,
  formatINR,
  formatDate,
} from '@/data/familyPortalData';
import {
  gradCard,
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  AvatarBadge,
  StatusBadge,
  Field,
  DocumentPreviewModal,
  EmptyState,
} from './FamilyUI';
import {
  validateName,
  validateMobile,
  validateEmail,
  validateDob,
  sanitizePhoneInput,
  focusFirstInvalidField,
  inputErrorBorder,
} from '@/lib/form-validation';

const TABS = [
  { key: 'personal', label: 'Personal Information', icon: User },
  { key: 'medical', label: 'Medical History', icon: HeartPulse },
  { key: 'property', label: 'Property Details', icon: Building2 },
  { key: 'gold', label: 'Gold & Assets', icon: Gem },
  { key: 'finance', label: 'Bank & Financial Details', icon: Wallet },
  { key: 'insurance', label: 'LIC & Insurance', icon: ShieldCheck },
  { key: 'documents', label: 'Documents', icon: FileText },
  { key: 'nominee', label: 'Nominee & Emergency Contacts', icon: Siren },
];

export default function MemberProfilePage() {
  const {
    data,
    selectedMemberId,
    setSelectedMemberId,
    updateMember,
    upsertMedicalRecord,
    onNavigate,
  } = useFamily();

  const member = data.members.find((m) => m.id === selectedMemberId) || data.members[0];
  const [tab, setTab] = useState('personal');
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [personalForm, setPersonalForm] = useState(member || {});
  const [personalErrors, setPersonalErrors] = useState({});
  const personalFormRef = useRef(null);
  const [editingMed, setEditingMed] = useState(false);
  const [medErrors, setMedErrors] = useState({});
  const medFormRef = useRef(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const med = (member && data.medicalRecords.find((r) => r.memberId === member.id)) || {
    familyId: member?.familyId || '',
    memberId: member?.id || '',
    bloodGroup: '',
    existingDiseases: [],
    allergies: [],
    currentMedicines: [],
    previousSurgeries: [],
    doctorName: '',
    doctorPhone: '',
    doctorSpecialty: '',
    hospitalName: '',
    healthInsurancePolicy: '',
    healthInsuranceCover: '',
    medicalHistorySummary: '',
    reports: [],
  };

  const [medForm, setMedForm] = useState({
    ...med,
    existingDiseases: (med.existingDiseases || []).join(', '),
    allergies: (med.allergies || []).join(', '),
    currentMedicines: (med.currentMedicines || []).join(', '),
    previousSurgeries: (med.previousSurgeries || []).join(', '),
  });

  if (!member) {
    return (
      <EmptyState
        icon={User}
        title="No Member Selected"
        description="Select or add a family member first."
      />
    );
  }

  const family = data.families.find((f) => f.id === member.familyId);

  const syncMemberSelection = (newId) => {
    setSelectedMemberId(newId);
    const nextMem = data.members.find((m) => m.id === newId);
    if (nextMem) setPersonalForm(nextMem);
    setEditingPersonal(false);
    setEditingMed(false);
  };

  const memberProperties = data.properties.filter((p) =>
    p.owners?.some((o) => o.memberId === member.id)
  );
  const memberGold = data.goldAssets.filter((g) => g.ownerId === member.id);
  const memberFin = data.financials.filter((f) => f.memberId === member.id);
  const memberIns = data.insurances.filter((i) => i.memberId === member.id);
  const memberDocs = data.documents.filter((d) => d.memberId === member.id);
  const memberNominees = data.legalNominees.filter((n) => n.memberId === member.id);
  const memberEmg = data.emergencyContacts.filter(
    (c) => c.memberId === member.id || c.familyId === member.familyId
  );

  const completion = calculateMemberCompletion(member, data);

  return (
    <div className="space-y-6">
      {/* Member Header Card */}
      <div className={cardClass + ' space-y-5'}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <AvatarBadge name={member.fullName} photo={member.photo} size="xl" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold text-slate-900">{member.fullName}</h2>
                <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                  {member.relationship}
                </span>
                <StatusBadge status={member.idStatus} />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {family?.familyName} ({family?.uniqueId}) · Member ID:{' '}
                <span className="font-mono font-bold text-blue-700">{member.uniqueId}</span>
              </p>
              <div className="mt-3 max-w-xs">
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-500">Profile Completion</span>
                  <span className="text-blue-700">{completion}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${completion}%`, background: gradCard }} />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={member.id}
              onChange={(e) => syncMemberSelection(e.target.value)}
              className={`${inputClass} w-auto min-w-[230px]`}
              aria-label="Switch Family Member"
            >
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.relationship})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onNavigate('family-members-all')}
              className={secondaryBtn}
            >
              All Members
            </button>
          </div>
        </div>

        {/* 8 Tabs */}
        <nav aria-label="Member Profile Tabs" className="flex gap-2 overflow-x-auto border-t border-slate-100 pt-4 pb-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                tab === key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab 1: Personal Information */}
      {tab === 'personal' && (
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Personal Information</h3>
            <button
              type="button"
              onClick={() => {
                setPersonalForm(member);
                setEditingPersonal(!editingPersonal);
              }}
              className={secondaryBtn}
            >
              <Pencil className="w-4 h-4" /> {editingPersonal ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          {editingPersonal ? (
            <form
              ref={personalFormRef}
              noValidate
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const errs = {
                  fullName: validateName(personalForm.fullName, { required: true, label: 'Full Name' }),
                  dob: validateDob(personalForm.dob, { required: false, allowFuture: false, label: 'Date of Birth' }),
                  mobile: validateMobile(personalForm.mobile, { required: false, allowInternational: true, label: 'Mobile' }),
                  email: validateEmail(personalForm.email, { required: false, label: 'Email' }),
                };
                const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
                setPersonalErrors(filtered);
                if (Object.keys(filtered).length > 0) {
                  focusFirstInvalidField(filtered, personalFormRef.current);
                  return;
                }
                updateMember(member.id, personalForm);
                setEditingPersonal(false);
                setPersonalErrors({});
              }}
            >
              <Field label="Full Name" required error={personalErrors.fullName}>
                <input
                  name="fullName"
                  required
                  className={inputErrorBorder(personalErrors.fullName, inputClass)}
                  value={personalForm.fullName || ''}
                  onChange={(e) => {
                    const next = { ...personalForm, fullName: e.target.value };
                    setPersonalForm(next);
                    if (personalErrors.fullName) setPersonalErrors({ ...personalErrors, fullName: validateName(next.fullName, { required: true, label: 'Full Name' }) });
                  }}
                  onBlur={() => setPersonalErrors({ ...personalErrors, fullName: validateName(personalForm.fullName, { required: true, label: 'Full Name' }) })}
                />
              </Field>
              <Field label="Relationship">
                <select
                  className={inputClass}
                  disabled={member.isHead}
                  value={personalForm.relationship || ''}
                  onChange={(e) => setPersonalForm({ ...personalForm, relationship: e.target.value })}
                >
                  {member.isHead && <option value="Self (Family Head)">Self (Family Head)</option>}
                  {RELATIONSHIP_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Date of Birth" error={personalErrors.dob}>
                <input
                  name="dob"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  className={inputErrorBorder(personalErrors.dob, inputClass)}
                  value={personalForm.dob || ''}
                  onChange={(e) => {
                    const next = { ...personalForm, dob: e.target.value };
                    setPersonalForm(next);
                    if (personalErrors.dob) setPersonalErrors({ ...personalErrors, dob: validateDob(next.dob, { required: false, allowFuture: false, label: 'Date of Birth' }) });
                  }}
                  onBlur={() => setPersonalErrors({ ...personalErrors, dob: validateDob(personalForm.dob, { required: false, allowFuture: false, label: 'Date of Birth' }) })}
                />
              </Field>
              <Field label="Mobile" error={personalErrors.mobile}>
                <input
                  name="mobile"
                  type="tel"
                  inputMode="tel"
                  className={inputErrorBorder(personalErrors.mobile, inputClass)}
                  value={personalForm.mobile || ''}
                  onChange={(e) => {
                    const next = { ...personalForm, mobile: sanitizePhoneInput(e.target.value, { allowInternational: true }) };
                    setPersonalForm(next);
                    if (personalErrors.mobile) setPersonalErrors({ ...personalErrors, mobile: validateMobile(next.mobile, { required: false, allowInternational: true, label: 'Mobile' }) });
                  }}
                  onBlur={() => setPersonalErrors({ ...personalErrors, mobile: validateMobile(personalForm.mobile, { required: false, allowInternational: true, label: 'Mobile' }) })}
                />
              </Field>
              <Field label="Email" error={personalErrors.email}>
                <input
                  name="email"
                  type="email"
                  className={inputErrorBorder(personalErrors.email, inputClass)}
                  value={personalForm.email || ''}
                  onChange={(e) => {
                    const next = { ...personalForm, email: e.target.value };
                    setPersonalForm(next);
                    if (personalErrors.email) setPersonalErrors({ ...personalErrors, email: validateEmail(next.email, { required: false, label: 'Email' }) });
                  }}
                  onBlur={() => setPersonalErrors({ ...personalErrors, email: validateEmail(personalForm.email, { required: false, label: 'Email' }) })}
                />
              </Field>
              <Field label="Occupation">
                <input
                  className={inputClass}
                  value={personalForm.occupation || ''}
                  onChange={(e) => setPersonalForm({ ...personalForm, occupation: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Current Address">
                  <input
                    className={inputClass}
                    value={personalForm.currentAddress || ''}
                    onChange={(e) => setPersonalForm({ ...personalForm, currentAddress: e.target.value })}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button type="submit" className={primaryBtn}>
                  <Save className="w-4 h-4" /> Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              {[
                ['Full Name', member.fullName],
                ['Relationship with Head', member.relationship],
                ['Date of Birth', formatDate(member.dob)],
                ['Gender', member.gender],
                ['Mobile Number', member.mobile || 'Not provided'],
                ['Email', member.email || 'Not provided'],
                ['Occupation', member.occupation || 'Not specified'],
                ['Current Address', member.currentAddress || '—'],
                ['Permanent Address', member.permanentAddress || '—'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <p className="text-xs font-semibold uppercase text-slate-400">{k}</p>
                  <p className="mt-1 font-semibold text-slate-800">{v}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Medical History */}
      {tab === 'medical' && (
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Individual Medical History</h3>
              <p className="text-xs text-slate-500">Isolated medical profile exclusively for {member.fullName}.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMedForm({
                  ...med,
                  existingDiseases: (med.existingDiseases || []).join(', '),
                  allergies: (med.allergies || []).join(', '),
                  currentMedicines: (med.currentMedicines || []).join(', '),
                  previousSurgeries: (med.previousSurgeries || []).join(', '),
                });
                setEditingMed(!editingMed);
              }}
              className={secondaryBtn}
            >
              <Pencil className="w-4 h-4" /> {editingMed ? 'Cancel' : 'Update Medical Record'}
            </button>
          </div>

          {editingMed ? (
            <form
              ref={medFormRef}
              noValidate
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const docErr = validateName(medForm.doctorName, { required: false, label: 'Primary Doctor' });
                if (docErr) {
                  setMedErrors({ doctorName: docErr });
                  focusFirstInvalidField({ doctorName: docErr }, medFormRef.current);
                  return;
                }
                setMedErrors({});
                upsertMedicalRecord({
                  ...med,
                  familyId: member.familyId,
                  memberId: member.id,
                  bloodGroup: medForm.bloodGroup,
                  existingDiseases: String(medForm.existingDiseases).split(',').map((s) => s.trim()).filter(Boolean),
                  allergies: String(medForm.allergies).split(',').map((s) => s.trim()).filter(Boolean),
                  currentMedicines: String(medForm.currentMedicines).split(',').map((s) => s.trim()).filter(Boolean),
                  previousSurgeries: String(medForm.previousSurgeries).split(',').map((s) => s.trim()).filter(Boolean),
                  doctorName: medForm.doctorName,
                  doctorPhone: medForm.doctorPhone,
                  hospitalName: medForm.hospitalName,
                  healthInsurancePolicy: medForm.healthInsurancePolicy,
                  medicalHistorySummary: medForm.medicalHistorySummary,
                });
                setEditingMed(false);
              }}
            >
              <Field label="Blood Group">
                <select
                  className={inputClass}
                  value={medForm.bloodGroup}
                  onChange={(e) => setMedForm({ ...medForm, bloodGroup: e.target.value })}
                >
                  <option value="">Select</option>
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
                  value={medForm.existingDiseases}
                  onChange={(e) => setMedForm({ ...medForm, existingDiseases: e.target.value })}
                />
              </Field>
              <Field label="Allergies (comma-separated)">
                <input
                  className={inputClass}
                  value={medForm.allergies}
                  onChange={(e) => setMedForm({ ...medForm, allergies: e.target.value })}
                />
              </Field>
              <Field label="Current Medicines (comma-separated)">
                <input
                  className={inputClass}
                  value={medForm.currentMedicines}
                  onChange={(e) => setMedForm({ ...medForm, currentMedicines: e.target.value })}
                />
              </Field>
              <Field label="Previous Surgeries (comma-separated)">
                <input
                  className={inputClass}
                  value={medForm.previousSurgeries}
                  onChange={(e) => setMedForm({ ...medForm, previousSurgeries: e.target.value })}
                />
              </Field>
              <Field label="Primary Doctor" error={medErrors.doctorName}>
                <input
                  name="doctorName"
                  className={inputErrorBorder(medErrors.doctorName, inputClass)}
                  value={medForm.doctorName || ''}
                  onChange={(e) => {
                    const next = { ...medForm, doctorName: e.target.value };
                    setMedForm(next);
                    if (medErrors.doctorName) setMedErrors({ doctorName: validateName(next.doctorName, { required: false, label: 'Primary Doctor' }) });
                  }}
                />
              </Field>
              <Field label="Preferred Hospital">
                <input
                  className={inputClass}
                  value={medForm.hospitalName || ''}
                  onChange={(e) => setMedForm({ ...medForm, hospitalName: e.target.value })}
                />
              </Field>
              <Field label="Health Insurance">
                <input
                  className={inputClass}
                  value={medForm.healthInsurancePolicy || ''}
                  onChange={(e) => setMedForm({ ...medForm, healthInsurancePolicy: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Clinical Notes / Summary">
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={medForm.medicalHistorySummary || ''}
                    onChange={(e) => setMedForm({ ...medForm, medicalHistorySummary: e.target.value })}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button type="submit" className={primaryBtn}>
                  <Save className="w-4 h-4" /> Save Medical Record
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div className="rounded-xl bg-rose-50/70 border border-rose-100 p-4">
                <p className="text-xs font-bold uppercase text-rose-600">Blood Group</p>
                <p className="mt-1 text-2xl font-extrabold text-rose-700">{med.bloodGroup || 'Not Recorded'}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase text-slate-400">Existing Diseases</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {med.existingDiseases?.length ? med.existingDiseases.join(', ') : 'None reported'}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-4">
                <p className="text-xs font-bold uppercase text-amber-700">Allergies</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {med.allergies?.length ? med.allergies.join(', ') : 'No known allergies'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase text-slate-400">Current Medicines</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {med.currentMedicines?.length ? med.currentMedicines.join(', ') : 'None'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase text-slate-400">Previous Surgeries</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {med.previousSurgeries?.length ? med.previousSurgeries.join(', ') : 'None'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase text-slate-400">Doctor &amp; Hospital</p>
                <p className="mt-1 font-semibold text-slate-800">{med.doctorName || '—'}</p>
                <p className="text-xs text-slate-500">{med.hospitalName || '—'}</p>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 rounded-xl bg-blue-50/60 border border-blue-100 p-4">
                <p className="text-xs font-bold uppercase text-blue-700">Clinical Summary &amp; Health Insurance</p>
                <p className="mt-1 text-slate-700">{med.medicalHistorySummary || 'No clinical notes added yet.'}</p>
                {med.healthInsurancePolicy && (
                  <p className="mt-1.5 text-xs font-semibold text-emerald-700">
                    Policy: {med.healthInsurancePolicy} ({med.healthInsuranceCover || 'Active'})
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Property Details */}
      {tab === 'property' && (
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Property Holdings ({memberProperties.length})</h3>
            <button type="button" onClick={() => onNavigate('family-prop-add')} className={primaryBtn}>
              <Plus className="w-4 h-4" /> Add Property
            </button>
          </div>
          {memberProperties.length === 0 ? (
            <EmptyState icon={Building2} title="No properties linked" description="No individual or joint properties mapped to this member yet." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {memberProperties.map((p) => {
                const share = p.owners.find((o) => o.memberId === member.id)?.percentage || 0;
                return (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-slate-900">{p.title}</p>
                        <p className="text-xs text-slate-500">{p.category} · {p.ownershipType}</p>
                      </div>
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                        {share}% Share
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{p.address}</p>
                    <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-100">
                      <span className="font-bold text-slate-900">{formatINR(p.estimatedValue)}</span>
                      <StatusBadge status={p.documentStatus} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Gold & Assets */}
      {tab === 'gold' && (
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Gold &amp; Valuable Assets ({memberGold.length})</h3>
            <button type="button" onClick={() => onNavigate('family-gold-add')} className={primaryBtn}>
              <Plus className="w-4 h-4" /> Add Gold Asset
            </button>
          </div>
          {memberGold.length === 0 ? (
            <EmptyState icon={Gem} title="No gold or valuables mapped" description="Add jewellery, coins, bars, or diamond assets for this member." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {memberGold.map((g) => (
                <div key={g.id} className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <p className="font-bold text-slate-900">{g.itemName}</p>
                    <StatusBadge status={g.category} />
                  </div>
                  <p className="text-xs text-slate-600">
                    Weight: <strong>{g.weightGrams}g</strong> · Purity: <strong>{g.purity}</strong> · Qty: {g.quantity}
                  </p>
                  <p className="text-xs text-slate-600">Storage: {g.storageType} ({g.storageDetails})</p>
                  <p className="text-sm font-bold text-amber-800 pt-1">{formatINR(g.estimatedValue)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Bank & Financial Details */}
      {tab === 'finance' && (
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Bank &amp; Financial Accounts ({memberFin.length})</h3>
            <button type="button" onClick={() => onNavigate('family-fin-banks')} className={secondaryBtn}>
              Manage All Financials
            </button>
          </div>
          {memberFin.length === 0 ? (
            <EmptyState icon={Wallet} title="No financial records" description="No bank accounts, FDs, RDs, or mutual funds linked to this member." />
          ) : (
            <div className="space-y-3">
              {memberFin.map((f) => (
                <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-blue-700">{f.category}</span>
                    <p className="font-bold text-slate-900">{f.institution}</p>
                    <p className="text-xs text-slate-500">
                      A/C: {f.accountNumber} · Nominee: {f.nomineeName} ({f.nomineeRelation})
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900">{formatINR(f.balanceOrValue)}</p>
                    <StatusBadge status={f.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: LIC & Insurance */}
      {tab === 'insurance' && (
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">LIC &amp; Insurance Policies ({memberIns.length})</h3>
            <button type="button" onClick={() => onNavigate('family-ins-add')} className={primaryBtn}>
              <Plus className="w-4 h-4" /> Add Policy
            </button>
          </div>
          {memberIns.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="No policies mapped" description="Add LIC, life, or health insurance policies for this member." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {memberIns.map((ins) => (
                <div key={ins.id} className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <p className="font-bold text-slate-900">{ins.planName}</p>
                    <StatusBadge status={ins.category} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {ins.provider} · Policy #{ins.policyNumber}
                  </p>
                  <p className="text-xs text-slate-700">
                    Sum Assured: <strong>{formatINR(ins.sumAssured)}</strong> · Premium:{' '}
                    <strong>{formatINR(ins.premiumAmount)}</strong> ({ins.premiumFrequency})
                  </p>
                  <p className="text-xs text-slate-500">
                    Next Due: {formatDate(ins.nextDueDate)} · Nominee: {ins.nomineeName}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 7: Documents */}
      {tab === 'documents' && (
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Uploaded Documents ({memberDocs.length})</h3>
            <button type="button" onClick={() => onNavigate('family-docs-all')} className={primaryBtn}>
              Open Document Vault
            </button>
          </div>
          {memberDocs.length === 0 ? (
            <EmptyState icon={FileText} title="No documents uploaded" description="Upload identity, medical, or property documents in the Document Vault." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {memberDocs.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                  <div>
                    <p className="font-bold text-sm text-slate-900">{doc.title}</p>
                    <p className="text-xs text-slate-500">{doc.category} · {doc.fileName}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={doc.status} />
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
        </div>
      )}

      {/* Tab 8: Nominee & Emergency Contacts */}
      {tab === 'nominee' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={cardClass + ' space-y-3'}>
            <h3 className="text-lg font-bold text-slate-900">Nominee &amp; Legal Info ({memberNominees.length})</h3>
            {memberNominees.length === 0 ? (
              <p className="text-sm text-slate-500">No nominee entries recorded for {member.fullName}.</p>
            ) : (
              memberNominees.map((n) => (
                <div key={n.id} className="rounded-xl bg-slate-50 p-4 border border-slate-100 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <p className="font-bold text-slate-900">{n.nomineeName}</p>
                    <span className="text-xs font-bold text-emerald-700">{n.sharePercentage}% Share</span>
                  </div>
                  <p className="text-xs text-slate-600">Relation: {n.relationship} · Linked: {n.linkedAsset}</p>
                  <p className="text-xs text-slate-500">Will Status: {n.willStatus}</p>
                </div>
              ))
            )}
          </div>

          <div className={cardClass + ' space-y-3'}>
            <h3 className="text-lg font-bold text-slate-900">Emergency Contacts ({memberEmg.length})</h3>
            {memberEmg.length === 0 ? (
              <p className="text-sm text-slate-500">No emergency contacts linked yet.</p>
            ) : (
              memberEmg.map((ec) => (
                <div key={ec.id} className="rounded-xl bg-slate-50 p-4 border border-slate-100 space-y-1 text-sm">
                  <div className="flex justify-between items-center">
                    <p className="font-bold text-slate-900">{ec.contactName}</p>
                    <StatusBadge status={ec.priority} />
                  </div>
                  <p className="text-xs text-slate-600">{ec.relationship} · {ec.phone}</p>
                  <p className="text-xs text-emerald-700 font-semibold">{ec.verificationStatus}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
