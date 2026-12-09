'use client';

import React, { useState, useRef } from 'react';
import {
  HeartPulse,
  Droplets,
  AlertTriangle,
  Pill,
  Stethoscope,
  Hospital,
  FileText,
  ShieldCheck,
  Plus,
  Pencil,
  Eye,
  Activity,
} from 'lucide-react';
import { useFamily } from './FamilyContext';
import { BLOOD_GROUPS } from '@/data/familyPortalData';
import {
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  AvatarBadge,
  Modal,
  Field,
  SearchFilterBar,
  EmptyState,
  DocumentPreviewModal,
  FileUploadBox,
} from './FamilyUI';
import {
  validateName,
  validateMobile,
  validateDob,
  validateMessage,
  validateSelect,
  sanitizePhoneInput,
  focusFirstInvalidField,
  inputErrorBorder,
} from '@/lib/form-validation';

const MED_TABS = [
  { key: 'family-med-history', label: 'Medical History', icon: HeartPulse },
  { key: 'family-med-diseases', label: 'Existing Diseases', icon: Activity },
  { key: 'family-med-blood', label: 'Blood Group', icon: Droplets },
  { key: 'family-med-allergies', label: 'Allergies', icon: AlertTriangle },
  { key: 'family-med-medicines', label: 'Current Medicines', icon: Pill },
  { key: 'family-med-surgeries', label: 'Previous Surgeries', icon: Stethoscope },
  { key: 'family-med-doctors', label: 'Doctor Details', icon: Stethoscope },
  { key: 'family-med-hospitals', label: 'Hospital Details', icon: Hospital },
  { key: 'family-med-reports', label: 'Medical Reports', icon: FileText },
  { key: 'family-med-insurance', label: 'Health Insurance', icon: ShieldCheck },
];

export default function MedicalRecordsView({ activeSubpage }) {
  const {
    data,
    upsertMedicalRecord,
    openMemberProfile,
    onNavigate,
    notify,
  } = useFamily();

  const [search, setSearch] = useState('');
  const [familyFilter, setFamilyFilter] = useState('All');
  const [bloodFilter, setBloodFilter] = useState('All');
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [form, setForm] = useState({});
  const [previewDoc, setPreviewDoc] = useState(null);
  const [reportModalMemberId, setReportModalMemberId] = useState(null);
  const [reportDraft, setReportDraft] = useState({ title: '', date: '', lab: '', fileName: '' });

  const currentTabMeta = MED_TABS.find((t) => t.key === activeSubpage) || MED_TABS[0];

  const rows = data.members
    .filter((m) => familyFilter === 'All' || m.familyId === familyFilter)
    .map((m) => {
      const fam = data.families.find((f) => f.id === m.familyId);
      const med = data.medicalRecords.find((r) => r.memberId === m.id) || {
        familyId: m.familyId,
        memberId: m.id,
        bloodGroup: '',
        existingDiseases: [],
        allergies: [],
        currentMedicines: [],
        previousSurgeries: [],
        doctorName: '',
        doctorPhone: '',
        doctorSpecialty: '',
        hospitalName: '',
        hospitalAddress: '',
        healthInsurancePolicy: '',
        healthInsuranceCover: '',
        medicalHistorySummary: '',
        reports: [],
      };
      return { member: m, family: fam, med };
    })
    .filter(({ member, family, med }) => {
      const text = `${member.fullName} ${member.uniqueId} ${family?.familyName || ''} ${med.bloodGroup} ${(med.existingDiseases || []).join(' ')} ${(med.allergies || []).join(' ')} ${(med.currentMedicines || []).join(' ')} ${med.doctorName} ${med.hospitalName}`.toLowerCase();
      const matchSearch = text.includes(search.toLowerCase());
      const matchBlood = bloodFilter === 'All' || med.bloodGroup === bloodFilter;
      return matchSearch && matchBlood;
    });

  const openEditor = (member, med) => {
    setEditingMemberId(member.id);
    setForm({
      familyId: member.familyId,
      memberId: member.id,
      memberName: member.fullName,
      bloodGroup: med.bloodGroup || 'O+',
      existingDiseases: (med.existingDiseases || []).join(', '),
      allergies: (med.allergies || []).join(', '),
      currentMedicines: (med.currentMedicines || []).join(', '),
      previousSurgeries: (med.previousSurgeries || []).join(', '),
      doctorName: med.doctorName || '',
      doctorPhone: med.doctorPhone || '',
      doctorSpecialty: med.doctorSpecialty || '',
      hospitalName: med.hospitalName || '',
      hospitalAddress: med.hospitalAddress || '',
      healthInsurancePolicy: med.healthInsurancePolicy || '',
      healthInsuranceCover: med.healthInsuranceCover || '',
      medicalHistorySummary: med.medicalHistorySummary || '',
      reports: med.reports || [],
    });
  };

  const [medErrors, setMedErrors] = useState({});
  const [reportErrors, setReportErrors] = useState({});
  const medFormRef = useRef(null);
  const reportFormRef = useRef(null);

  const saveEditor = (e) => {
    e.preventDefault();
    const errs = {
      bloodGroup: validateSelect(form.bloodGroup, 'Blood Group'),
      doctorPhone: validateMobile(form.doctorPhone, { required: false, allowInternational: true, label: 'Doctor Phone' }),
    };
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setMedErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, medFormRef.current);
      return;
    }
    upsertMedicalRecord({
      ...form,
      existingDiseases: String(form.existingDiseases || '').split(',').map((s) => s.trim()).filter(Boolean),
      allergies: String(form.allergies || '').split(',').map((s) => s.trim()).filter(Boolean),
      currentMedicines: String(form.currentMedicines || '').split(',').map((s) => s.trim()).filter(Boolean),
      previousSurgeries: String(form.previousSurgeries || '').split(',').map((s) => s.trim()).filter(Boolean),
    });
    setEditingMemberId(null);
    setMedErrors({});
  };

  const handleAddReport = (e) => {
    e.preventDefault();
    const errs = {
      title: validateMessage(reportDraft.title, { required: true, minLength: 2, label: 'Report Title' }),
      date: validateDob(reportDraft.date, { required: false, allowFuture: false, label: 'Report Date' }),
    };
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setReportErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, reportFormRef.current);
      return;
    }
    const row = rows.find((r) => r.member.id === reportModalMemberId);
    if (!row) return;
    const nextReports = [
      ...(row.med.reports || []),
      {
        id: `mr-${Date.now()}`,
        title: reportDraft.title.trim(),
        date: reportDraft.date || new Date().toISOString().slice(0, 10),
        lab: reportDraft.lab || 'MuftMadad Diagnostics',
        fileName: reportDraft.fileName || 'medical_report.pdf',
      },
    ];
    upsertMedicalRecord({
      ...row.med,
      familyId: row.member.familyId,
      memberId: row.member.id,
      reports: nextReports,
    });
    setReportDraft({ title: '', date: '', lab: '', fileName: '' });
    setReportErrors({});
    setReportModalMemberId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Individual Member Health Vault
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
              {currentTabMeta.label}
            </h2>
            <p className="text-sm text-slate-500">
              Every medical record is strictly linked to its individual family member.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const first = rows[0];
              if (first) openEditor(first.member, first.med);
            }}
            className={primaryBtn}
          >
            <Plus className="w-4 h-4" /> Add / Update Medical Record
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {MED_TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => onNavigate(key)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                activeSubpage === key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        <SearchFilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Search member name, condition, allergy, medicine, doctor, hospital..."
        >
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
            value={bloodFilter}
            onChange={(e) => setBloodFilter(e.target.value)}
            className={`${inputClass} sm:w-36`}
          >
            <option value="All">All Blood Groups</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </SearchFilterBar>
      </div>

      {/* Records List */}
      {rows.length === 0 ? (
        <EmptyState
          icon={HeartPulse}
          title="No matching medical records"
          description="Try clearing your filters or select a different family."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {rows.map(({ member, family, med }) => (
            <div key={member.id} className={`${cardClass} space-y-4`}>
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openMemberProfile(member.id)}
                  className="flex items-center gap-3 text-left"
                >
                  <AvatarBadge name={member.fullName} photo={member.photo} size="md" />
                  <div>
                    <h3 className="font-bold text-slate-900 hover:text-blue-600">{member.fullName}</h3>
                    <p className="text-xs text-slate-500">
                      {family?.familyName} · {member.relationship} ·{' '}
                      <span className="font-mono text-blue-700">{member.uniqueId}</span>
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <span className="rounded-xl bg-rose-50 px-3 py-1 text-sm font-extrabold text-rose-700 border border-rose-100">
                    {med.bloodGroup || 'N/A'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditor(member, med)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    title="Edit Medical Record"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Contextual Highlight Based on Active Submenu */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {(activeSubpage === 'family-med-history' || activeSubpage === 'family-med-diseases') && (
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="font-bold uppercase text-slate-400">Existing Diseases</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {med.existingDiseases?.length ? med.existingDiseases.join(', ') : 'None reported'}
                    </p>
                  </div>
                )}

                {(activeSubpage === 'family-med-history' || activeSubpage === 'family-med-allergies') && (
                  <div className="rounded-xl bg-amber-50/70 p-3 border border-amber-100">
                    <p className="font-bold uppercase text-amber-700">Allergies</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {med.allergies?.length ? med.allergies.join(', ') : 'No known allergies'}
                    </p>
                  </div>
                )}

                {(activeSubpage === 'family-med-history' || activeSubpage === 'family-med-medicines') && (
                  <div className="rounded-xl bg-blue-50/60 p-3 border border-blue-100">
                    <p className="font-bold uppercase text-blue-700">Current Medicines</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {med.currentMedicines?.length ? med.currentMedicines.join(', ') : 'None'}
                    </p>
                  </div>
                )}

                {(activeSubpage === 'family-med-history' || activeSubpage === 'family-med-surgeries') && (
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="font-bold uppercase text-slate-400">Previous Surgeries</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {med.previousSurgeries?.length ? med.previousSurgeries.join(', ') : 'None'}
                    </p>
                  </div>
                )}

                {(activeSubpage === 'family-med-history' ||
                  activeSubpage === 'family-med-doctors' ||
                  activeSubpage === 'family-med-hospitals') && (
                  <div className="sm:col-span-2 rounded-xl bg-slate-50 p-3 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-bold uppercase text-slate-400">Doctor &amp; Specialty</p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {med.doctorName || 'Not assigned'}{' '}
                        {med.doctorSpecialty ? `(${med.doctorSpecialty})` : ''}
                      </p>
                      {med.doctorPhone && <p className="text-slate-500">{med.doctorPhone}</p>}
                    </div>
                    <div>
                      <p className="font-bold uppercase text-slate-400">Preferred Hospital</p>
                      <p className="mt-0.5 font-semibold text-slate-800">{med.hospitalName || 'Not set'}</p>
                      {med.hospitalAddress && <p className="text-slate-500">{med.hospitalAddress}</p>}
                    </div>
                  </div>
                )}

                {(activeSubpage === 'family-med-history' || activeSubpage === 'family-med-insurance') && (
                  <div className="sm:col-span-2 rounded-xl bg-emerald-50/70 border border-emerald-100 p-3">
                    <p className="font-bold uppercase text-emerald-700">Health Insurance</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {med.healthInsurancePolicy || 'No health policy linked'}{' '}
                      {med.healthInsuranceCover ? `· Cover ${med.healthInsuranceCover}` : ''}
                    </p>
                  </div>
                )}

                {activeSubpage === 'family-med-blood' && (
                  <div className="sm:col-span-2 rounded-xl bg-rose-50/60 border border-rose-100 p-3 flex items-center justify-between">
                    <div>
                      <p className="font-bold uppercase text-rose-700">Verified Blood Group</p>
                      <p className="text-slate-700 mt-0.5">
                        Emergency donor/transfusion reference for {member.fullName}
                      </p>
                    </div>
                    <span className="text-2xl font-black text-rose-700">{med.bloodGroup || '—'}</span>
                  </div>
                )}
              </div>

              {/* Reports Section */}
              {(activeSubpage === 'family-med-reports' || activeSubpage === 'family-med-history') && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">
                      Medical Reports ({med.reports?.length || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => setReportModalMemberId(member.id)}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      + Upload Report
                    </button>
                  </div>
                  {(med.reports || []).map((rep) => (
                    <div
                      key={rep.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">{rep.title}</p>
                        <p className="text-slate-400">
                          {rep.lab} · {rep.date}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewDoc({
                            title: rep.title,
                            category: 'Medical Reports',
                            memberName: member.fullName,
                            fileName: rep.fileName,
                            uploadedAt: rep.date,
                            status: 'Verified',
                          })
                        }
                        className="rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700 font-semibold hover:bg-blue-100 inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {med.medicalHistorySummary && (
                <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                  <strong>Clinical Note:</strong> {med.medicalHistorySummary}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit Medical Modal */}
      <Modal
        open={Boolean(editingMemberId)}
        title={`Medical Record — ${form.memberName || ''}`}
        subtitle="Update individual medical history, medications, allergies, doctor & insurance details"
        onClose={() => { setEditingMemberId(null); setMedErrors({}); }}
      >
        <form ref={medFormRef} noValidate onSubmit={saveEditor} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Blood Group" required error={medErrors.bloodGroup}>
            <select
              name="bloodGroup"
              className={inputErrorBorder(medErrors.bloodGroup, inputClass)}
              value={form.bloodGroup || ''}
              onChange={(e) => {
                setForm({ ...form, bloodGroup: e.target.value });
                setMedErrors({ ...medErrors, bloodGroup: validateSelect(e.target.value, 'Blood Group') });
              }}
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
              value={form.existingDiseases || ''}
              onChange={(e) => setForm({ ...form, existingDiseases: e.target.value })}
            />
          </Field>
          <Field label="Allergies (comma-separated)">
            <input
              className={inputClass}
              value={form.allergies || ''}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
            />
          </Field>
          <Field label="Current Medicines (comma-separated)">
            <input
              className={inputClass}
              value={form.currentMedicines || ''}
              onChange={(e) => setForm({ ...form, currentMedicines: e.target.value })}
            />
          </Field>
          <Field label="Previous Surgeries (comma-separated)">
            <input
              className={inputClass}
              value={form.previousSurgeries || ''}
              onChange={(e) => setForm({ ...form, previousSurgeries: e.target.value })}
            />
          </Field>
          <Field label="Primary Doctor Name">
            <input
              className={inputClass}
              value={form.doctorName || ''}
              onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
            />
          </Field>
          <Field label="Doctor Specialty">
            <input
              className={inputClass}
              value={form.doctorSpecialty || ''}
              onChange={(e) => setForm({ ...form, doctorSpecialty: e.target.value })}
            />
          </Field>
          <Field label="Doctor Phone" error={medErrors.doctorPhone}>
            <input
              name="doctorPhone"
              type="tel"
              inputMode="tel"
              className={inputErrorBorder(medErrors.doctorPhone, inputClass)}
              value={form.doctorPhone || ''}
              onChange={(e) => {
                const val = sanitizePhoneInput(e.target.value, { allowInternational: true });
                setForm({ ...form, doctorPhone: val });
                if (medErrors.doctorPhone) setMedErrors({ ...medErrors, doctorPhone: validateMobile(val, { required: false, allowInternational: true, label: 'Doctor Phone' }) });
              }}
              onBlur={() => setMedErrors({ ...medErrors, doctorPhone: validateMobile(form.doctorPhone, { required: false, allowInternational: true, label: 'Doctor Phone' }) })}
            />
          </Field>
          <Field label="Preferred Hospital">
            <input
              className={inputClass}
              value={form.hospitalName || ''}
              onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
            />
          </Field>
          <Field label="Health Insurance Policy">
            <input
              className={inputClass}
              value={form.healthInsurancePolicy || ''}
              onChange={(e) => setForm({ ...form, healthInsurancePolicy: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Medical History Summary">
              <textarea
                rows={3}
                className={inputClass}
                value={form.medicalHistorySummary || ''}
                onChange={(e) => setForm({ ...form, medicalHistorySummary: e.target.value })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingMemberId(null)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Save Medical Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Upload Medical Report Modal */}
      <Modal
        open={Boolean(reportModalMemberId)}
        title="Upload Medical Report"
        onClose={() => { setReportModalMemberId(null); setReportErrors({}); }}
      >
        <form ref={reportFormRef} noValidate onSubmit={handleAddReport} className="space-y-4">
          <Field label="Report Title" required error={reportErrors.title}>
            <input
              name="title"
              required
              className={inputErrorBorder(reportErrors.title, inputClass)}
              placeholder="e.g. Complete Blood Count & Lipid Profile"
              value={reportDraft.title}
              onChange={(e) => {
                setReportDraft({ ...reportDraft, title: e.target.value });
                if (reportErrors.title) setReportErrors({ ...reportErrors, title: validateMessage(e.target.value, { required: true, minLength: 2, label: 'Report Title' }) });
              }}
              onBlur={() => setReportErrors({ ...reportErrors, title: validateMessage(reportDraft.title, { required: true, minLength: 2, label: 'Report Title' }) })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Report Date" error={reportErrors.date}>
              <input
                name="date"
                type="date"
                max={new Date().toISOString().split('T')[0]}
                className={inputErrorBorder(reportErrors.date, inputClass)}
                value={reportDraft.date}
                onChange={(e) => {
                  setReportDraft({ ...reportDraft, date: e.target.value });
                  if (reportErrors.date) setReportErrors({ ...reportErrors, date: validateDob(e.target.value, { required: false, allowFuture: false, label: 'Report Date' }) });
                }}
              />
            </Field>
            <Field label="Diagnostic Lab / Hospital">
              <input
                className={inputClass}
                placeholder="e.g. MuftMadad Diagnostics"
                value={reportDraft.lab}
                onChange={(e) => setReportDraft({ ...reportDraft, lab: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Report File">
            <FileUploadBox
              label="Choose PDF or Image Report"
              currentName={reportDraft.fileName}
              onFileSelected={({ fileName }) => setReportDraft({ ...reportDraft, fileName })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReportModalMemberId(null)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Save Report
            </button>
          </div>
        </form>
      </Modal>

      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
