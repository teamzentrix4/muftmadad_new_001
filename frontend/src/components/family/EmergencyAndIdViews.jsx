'use client';

import React, { useState, useRef } from 'react';
import {
  Siren,
  ShieldCheck,
  ShieldAlert,
  Lock,
  QrCode,
  CheckCircle2,
  XCircle,
  Eye,
  Plus,
  Copy,
  Printer,
  Settings,
  KeyRound,
  Activity,
  Phone,
  HeartPulse,
  FileWarning,
  BadgeCheck,
  RotateCcw,
} from 'lucide-react';
import { useFamily } from './FamilyContext';
import { RELATIONSHIP_OPTIONS } from '@/data/familyPortalData';
import {
  gradCard,
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  StatusBadge,
  AvatarBadge,
  Modal,
  EmptyState,
  SearchFilterBar,
  Field,
  DeterministicQR,
} from './FamilyUI';
import { FamilyActivitiesPage } from './FamilyOverviewViews';
import FieldError from '@/components/ui/FieldError';
import {
  validateName,
  validateMobile,
  validateRequired,
  sanitizePhoneInput,
  focusFirstInvalidField,
  inputErrorBorder,
} from '@/lib/form-validation';

/* ══════════════════════════════════════════════════════════════════════════════
   K. EMERGENCY MANAGEMENT (Including Section 7 Emergency Access UI)
   ══════════════════════════════════════════════════════════════════════════════ */
export function EmergencyManagementView({ activeSubpage }) {
  const {
    data,
    saveCollectionItem,
    updateEmergencyRequest,
    notify,
    onNavigate,
  } = useFamily();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedReq, setSelectedReq] = useState(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [contactErrors, setContactErrors] = useState({});
  const contactFormRef = useRef(null);
  const [contactForm, setContactForm] = useState({
    memberId: data.members[0]?.id || '',
    contactName: '',
    relationship: 'Wife',
    phone: '',
    priority: 'Primary Contact',
    isTrustedMember: true,
    accessScope: 'Medical Emergency Only',
    verificationStatus: 'Pending Document Verification',
  });

  const isRequestsView =
    activeSubpage === 'family-emg-requests' || activeSubpage === 'family-emg-status';
  const isPermissionsView = activeSubpage === 'family-emg-permissions';

  const filteredRequests = data.emergencyRequests.filter((r) => {
    const matchesSearch = `${r.memberName} ${r.memberUniqueId} ${r.requestingPerson} ${r.emergencyType}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesType = typeFilter === 'All' || r.emergencyType === typeFilter;
    return matchesSearch && matchesType;
  });

  const priorityFilter = {
    'family-emg-primary': 'Primary Contact',
    'family-emg-secondary': 'Secondary Contact',
  }[activeSubpage];

  const filteredContacts = data.emergencyContacts.filter((c) => {
    const matchesSearch = `${c.contactName} ${c.relationship} ${c.phone} ${c.accessScope}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesPriority = !priorityFilter || c.priority === priorityFilter;
    const matchesTrusted =
      activeSubpage !== 'family-emg-trusted' || c.isTrustedMember;
    return matchesSearch && matchesPriority && matchesTrusted;
  });

  /* ── Section 7: Emergency Access Requests & Verification Status ── */
  if (isRequestsView) {
    return (
      <div className="space-y-6">
        <div className={cardClass + ' space-y-4'}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-rose-600">
                Zero-Trust Authorization &amp; Emergency Protocol
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {activeSubpage === 'family-emg-status'
                  ? 'Emergency Verification Status'
                  : 'Emergency Access Requests'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Separate verification workflows for Medical Emergencies and Death-Related Verification. Private records are never exposed by Unique ID alone.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onNavigate('family-emg-contacts')}
                className={secondaryBtn}
              >
                Emergency Contacts
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Security Guardrail:</strong> Entering a Unique Member ID never grants automatic access. All emergency requests require identity verification, supporting documents (hospital admission slip or death certificate), and explicit admin approval.
            </span>
          </div>

          <SearchFilterBar
            search={search}
            onSearch={setSearch}
            placeholder="Search member name, Unique ID, requesting person..."
          >
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className={`${inputClass} sm:w-56`}
            >
              <option value="All">All Emergency Types</option>
              <option value="Medical Emergency">Medical Emergency</option>
              <option value="Death-Related Verification">Death-Related Verification</option>
            </select>
          </SearchFilterBar>
        </div>

        {/* Separate UI state summary banners */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-blue-900 text-sm">
              <HeartPulse className="w-4 h-4 text-blue-600" />
              Medical Emergency Protocol
            </div>
            <p className="text-xs text-blue-800">
              Requires hospital admission proof &amp; primary contact OTP. Upon approval, grants <strong>time-limited read-only Medical Summary</strong> (Blood group, allergies, medicines). Financial &amp; property vaults remain locked.
            </p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-rose-900 text-sm">
              <FileWarning className="w-4 h-4 text-rose-600" />
              Death-Related Verification Protocol
            </div>
            <p className="text-xs text-rose-800">
              Requires municipal Death Certificate, Legal Heir / Nominee ID verification &amp; dual review before releasing nominee, LIC, bank, or will information.
            </p>
          </div>
        </div>

        {/* Requests Table / Cards */}
        {filteredRequests.length === 0 ? (
          <EmptyState icon={Siren} title="No emergency requests" description="No requests match your current filter." />
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((req) => {
              const isDeath = req.emergencyType === 'Death-Related Verification';
              return (
                <div
                  key={req.id}
                  className={`rounded-2xl border p-5 shadow-sm bg-white space-y-4 ${
                    isDeath ? 'border-rose-200' : 'border-blue-100'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold ${
                            isDeath
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {isDeath ? (
                            <FileWarning className="w-3.5 h-3.5" />
                          ) : (
                            <HeartPulse className="w-3.5 h-3.5" />
                          )}
                          {req.emergencyType}
                        </span>
                        <StatusBadge status={req.verificationStatus} />
                        <StatusBadge status={req.approvalStatus} />
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 pt-1">
                        {req.memberName}{' '}
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md ml-1">
                          {req.memberUniqueId}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-600">
                        Requested by: <strong>{req.requestingPerson}</strong> ({req.relationship}) ·{' '}
                        {req.requestDate}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedReq(req);
                          setDecisionNote(req.adminNote || '');
                        }}
                        className={secondaryBtn}
                      >
                        <Eye className="w-4 h-4" /> View Request
                      </button>
                      {req.verificationStatus !== 'Verified' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateEmergencyRequest(
                              req.id,
                              { verificationStatus: 'Verified' },
                              `Verified documents for ${req.memberName} (${req.emergencyType}).`
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" /> Verify
                        </button>
                      )}
                      {req.approvalStatus === 'Pending Approval' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (req.verificationStatus !== 'Verified') {
                                notify('Please complete Verification before approving.', 'error');
                                return;
                              }
                              updateEmergencyRequest(
                                req.id,
                                { approvalStatus: 'Approved' },
                                `Approved ${req.emergencyType} access for ${req.memberName}.`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateEmergencyRequest(
                                req.id,
                                { approvalStatus: 'Rejected' },
                                `Rejected ${req.emergencyType} access request for ${req.memberName}.`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
                    <p><strong>Reason:</strong> {req.reason}</p>
                    <p><strong>Submitted Proofs:</strong> {(req.verificationDocs || []).join(' · ')}</p>
                    {req.adminNote && (
                      <p className="text-blue-800 font-medium">
                        <strong>Reviewer Note:</strong> {req.adminNote}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Detailed Request Review Modal */}
        <Modal
          open={Boolean(selectedReq)}
          title={`Review Request — ${selectedReq?.memberName || ''}`}
          subtitle={`${selectedReq?.emergencyType || ''} · ${selectedReq?.memberUniqueId || ''}`}
          onClose={() => setSelectedReq(null)}
        >
          {selectedReq && (
            <div className="space-y-4 text-sm">
              <div
                className={`rounded-xl p-4 border ${
                  selectedReq.emergencyType === 'Death-Related Verification'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-blue-50 border-blue-200 text-blue-900'
                }`}
              >
                <p className="font-bold">
                  {selectedReq.emergencyType === 'Death-Related Verification'
                    ? 'Death-Related Verification Checklist'
                    : 'Medical Emergency Verification Checklist'}
                </p>
                <ul className="mt-2 list-disc list-inside text-xs space-y-1">
                  {selectedReq.emergencyType === 'Death-Related Verification' ? (
                    <>
                      <li>Municipal Death Certificate authenticity verified</li>
                      <li>Requestor legal heir / nominee identity confirmed</li>
                      <li>Dual admin authorization required to unlock nominee &amp; will records</li>
                    </>
                  ) : (
                    <>
                      <li>Hospital admission slip / attending doctor confirmed</li>
                      <li>Requestor primary/trusted contact OTP verified</li>
                      <li>Only medical summary shared; financial &amp; property vaults stay locked</li>
                    </>
                  )}
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-400 font-bold uppercase">Requesting Person</span>
                  <p className="font-bold text-slate-900 mt-0.5">{selectedReq.requestingPerson}</p>
                  <p className="text-slate-500">{selectedReq.relationship}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-400 font-bold uppercase">Status</span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <StatusBadge status={selectedReq.verificationStatus} />
                    <StatusBadge status={selectedReq.approvalStatus} />
                  </div>
                </div>
              </div>

              <Field label="Verification / Reviewer Note">
                <textarea
                  rows={3}
                  className={inputClass}
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="Record verification findings or rejection reason..."
                />
              </Field>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    updateEmergencyRequest(
                      selectedReq.id,
                      { verificationStatus: 'Verified', adminNote: decisionNote },
                      `Marked ${selectedReq.memberName} request as Verified.`
                    );
                    setSelectedReq(null);
                  }}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Mark Verified
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateEmergencyRequest(
                      selectedReq.id,
                      {
                        verificationStatus: 'Verified',
                        approvalStatus: 'Approved',
                        adminNote: decisionNote || 'Verified and approved.',
                      },
                      `Approved emergency access for ${selectedReq.memberName}.`
                    );
                    setSelectedReq(null);
                  }}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Verify &amp; Approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateEmergencyRequest(
                      selectedReq.id,
                      { approvalStatus: 'Rejected', adminNote: decisionNote || 'Verification insufficient.' },
                      `Rejected emergency request for ${selectedReq.memberName}.`
                    );
                    setSelectedReq(null);
                  }}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Reject Request
                </button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  /* ── Emergency Contacts / Primary / Secondary / Trusted / Access Permissions ── */
  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-rose-600">
              Emergency Contacts &amp; Trusted Circle
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {isPermissionsView
                ? 'Emergency Access Permissions'
                : priorityFilter ||
                  (activeSubpage === 'family-emg-trusted'
                    ? 'Trusted Family Members'
                    : 'All Emergency Contacts')}
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onNavigate('family-emg-requests')}
              className={secondaryBtn}
            >
              <Siren className="w-4 h-4 text-rose-600" /> View Access Requests
            </button>
            <button
              type="button"
              onClick={() => setAddContactOpen(true)}
              className={primaryBtn}
            >
              <Plus className="w-4 h-4" /> Add Contact
            </button>
          </div>
        </div>
        <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search contact name, phone, relationship, scope..." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredContacts.map((c) => {
          const mem = data.members.find((m) => m.id === c.memberId);
          return (
            <div key={c.id} className={`${cardClass} space-y-3`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <StatusBadge status={c.priority} />
                  <h3 className="mt-1.5 font-bold text-slate-900 text-lg">{c.contactName}</h3>
                  <p className="text-xs text-slate-500">
                    {c.relationship} · For Member: <strong>{mem?.fullName || 'Family'}</strong>
                  </p>
                </div>
                {c.isTrustedMember && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    Trusted Member
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Phone className="w-3.5 h-3.5 text-blue-600" /> {c.phone}
                </p>
                <p><strong>Access Scope:</strong> {c.accessScope}</p>
                <p className="text-emerald-700 font-semibold">{c.verificationStatus}</p>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={addContactOpen} title="Add Emergency Contact" onClose={() => { setAddContactOpen(false); setContactErrors({}); }}>
        <form
          ref={contactFormRef}
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const errs = {
              contactName: validateName(contactForm.contactName, { required: true, label: 'Contact Full Name' }),
              phone: validateMobile(contactForm.phone, { required: true, allowInternational: true, label: 'Phone Number' }),
            };
            const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
            setContactErrors(filtered);
            if (Object.keys(filtered).length > 0) {
              focusFirstInvalidField(filtered, contactFormRef.current);
              return;
            }
            const mem = data.members.find((m) => m.id === contactForm.memberId);
            saveCollectionItem(
              'emergencyContacts',
              { ...contactForm, contactName: contactForm.contactName.trim(), familyId: mem?.familyId || data.families[0]?.id },
              'Emergency Contact'
            );
            setAddContactOpen(false);
            setContactErrors({});
          }}
        >
          <Field label="For Member" required>
            <select
              className={inputClass}
              value={contactForm.memberId}
              onChange={(e) => setContactForm({ ...contactForm, memberId: e.target.value })}
            >
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Contact Full Name" required error={contactErrors.contactName}>
            <input
              name="contactName"
              required
              className={inputErrorBorder(contactErrors.contactName, inputClass)}
              value={contactForm.contactName}
              onChange={(e) => {
                setContactForm({ ...contactForm, contactName: e.target.value });
                if (contactErrors.contactName) setContactErrors({ ...contactErrors, contactName: validateName(e.target.value, { required: true, label: 'Contact Full Name' }) });
              }}
              onBlur={() => setContactErrors({ ...contactErrors, contactName: validateName(contactForm.contactName, { required: true, label: 'Contact Full Name' }) })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Relationship">
              <select
                className={inputClass}
                value={contactForm.relationship}
                onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })}
              >
                {RELATIONSHIP_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Priority">
              <select
                className={inputClass}
                value={contactForm.priority}
                onChange={(e) => setContactForm({ ...contactForm, priority: e.target.value })}
              >
                <option>Primary Contact</option>
                <option>Secondary Contact</option>
              </select>
            </Field>
          </div>
          <Field label="Phone Number" required error={contactErrors.phone}>
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              required
              className={inputErrorBorder(contactErrors.phone, inputClass)}
              value={contactForm.phone}
              onChange={(e) => {
                const val = sanitizePhoneInput(e.target.value, { allowInternational: true });
                setContactForm({ ...contactForm, phone: val });
                if (contactErrors.phone) setContactErrors({ ...contactErrors, phone: validateMobile(val, { required: true, allowInternational: true, label: 'Phone Number' }) });
              }}
              onBlur={() => setContactErrors({ ...contactErrors, phone: validateMobile(contactForm.phone, { required: true, allowInternational: true, label: 'Phone Number' }) })}
            />
          </Field>
          <Field label="Access Permission Scope">
            <select
              className={inputClass}
              value={contactForm.accessScope}
              onChange={(e) => setContactForm({ ...contactForm, accessScope: e.target.value })}
            >
              <option>Medical Emergency Only</option>
              <option>Medical + Financial + Property (Verified)</option>
              <option>Full Nominee &amp; Emergency Access</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddContactOpen(false)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Save Contact
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   L. MUFTMADAD UNIQUE ID
   ══════════════════════════════════════════════════════════════════════════════ */
export function UniqueIdManagementView({ activeSubpage }) {
  const {
    data,
    updateFamily,
    updateMember,
    recordLookupAttempt,
    notify,
    onNavigate,
  } = useFamily();

  const [lookupId, setLookupId] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [selectedQrId, setSelectedQrId] = useState(data.families[0]?.uniqueId || 'MM-FAM-2026-4821');

  const copyCode = (code) => {
    try {
      navigator.clipboard.writeText(code);
    } catch {}
    notify(`Copied ${code}`);
  };

  const handleVerifyLookup = (e) => {
    e.preventDefault();
    const err = validateRequired(lookupId, 'Family or Member ID');
    if (err) {
      setLookupError(err);
      return;
    }
    setLookupError('');
    const q = lookupId.trim().toUpperCase();
    const mem = data.members.find((m) => m.uniqueId.toUpperCase() === q);
    const fam = data.families.find((f) => f.uniqueId.toUpperCase() === q);
    if (mem) {
      const famObj = data.families.find((f) => f.id === mem.familyId);
      setLookupResult({
        found: true,
        kind: 'Member ID',
        uniqueId: mem.uniqueId,
        displayName: mem.fullName,
        familyName: famObj?.familyName,
        status: mem.idStatus,
      });
      recordLookupAttempt(mem.uniqueId, 'Verified Metadata Only (Private Records Protected)');
    } else if (fam) {
      setLookupResult({
        found: true,
        kind: 'Family ID',
        uniqueId: fam.uniqueId,
        displayName: fam.familyName,
        familyName: fam.city,
        status: fam.idStatus,
      });
      recordLookupAttempt(fam.uniqueId, 'Verified Metadata Only (Private Records Protected)');
    } else {
      setLookupResult({ found: false, uniqueId: q });
      recordLookupAttempt(q, 'Not Found');
    }
  };

  if (activeSubpage === 'family-id-verify') {
    return (
      <div className="space-y-6 max-w-3xl">
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <BadgeCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Member &amp; Family ID Verification</h2>
              <p className="text-sm text-slate-500">
                Verify whether a MuftMadad Unique ID is valid and active. Private medical, property, bank, and nominee records are strictly locked without emergency authorization.
              </p>
            </div>
          </div>

          <form noValidate onSubmit={handleVerifyLookup} className="space-y-1.5">
            <div className="flex flex-wrap gap-2">
              <input
                name="lookupId"
                className={`${inputErrorBorder(lookupError, inputClass)} flex-1 font-mono uppercase`}
                placeholder="Enter Family or Member ID (e.g. MM-MEM-4821-01 or MM-FAM-2026-4821)"
                value={lookupId}
                onChange={(e) => {
                  setLookupId(e.target.value);
                  if (lookupError) setLookupError(validateRequired(e.target.value, 'Family or Member ID'));
                }}
              />
              <button type="submit" className={primaryBtn}>
                Verify ID Status
              </button>
            </div>
            <FieldError error={lookupError} />
          </form>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Zero-Leakage Policy:</strong> Entering a Unique ID alone does <strong>not</strong> grant access to private medical records, assets, bank accounts, or legal documents. Submit an authorized Emergency Access Request for verified access.
            </span>
          </div>

          {lookupResult && (
            <div
              className={`rounded-2xl border p-5 space-y-3 ${
                lookupResult.found
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : 'border-rose-200 bg-rose-50/50'
              }`}
            >
              {lookupResult.found ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold uppercase text-emerald-700">
                        {lookupResult.kind} Verified
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">{lookupResult.displayName}</h3>
                      <p className="text-xs text-slate-600">
                        ID: <span className="font-mono font-bold">{lookupResult.uniqueId}</span> ·{' '}
                        {lookupResult.familyName}
                      </p>
                    </div>
                    <StatusBadge status={lookupResult.status} />
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-500" /> Private Medical &amp; Asset Vault: <strong>Locked (Authorization Required)</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('family-emg-requests')}
                      className="text-blue-600 font-semibold hover:underline"
                    >
                      Go to Emergency Access Requests →
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm font-semibold text-rose-700">
                  No active MuftMadad record found for ID <span className="font-mono">{lookupResult.uniqueId}</span>.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeSubpage === 'family-id-qr') {
    const allIds = [
      ...data.families.map((f) => ({ id: f.uniqueId, label: `${f.familyName} (Family ID)`, sub: f.city })),
      ...data.members.map((m) => ({ id: m.uniqueId, label: `${m.fullName} (${m.relationship})`, sub: 'Individual Member ID' })),
    ];
    const activeObj = allIds.find((x) => x.id === selectedQrId) || allIds[0];

    return (
      <div className="space-y-6">
        <div className={cardClass + ' flex flex-wrap items-center justify-between gap-4'}>
          <div>
            <h2 className="text-xl font-bold text-slate-900">MuftMadad QR Identity Card</h2>
            <p className="text-sm text-slate-500">
              Printable &amp; scannable Unique ID cards for families and individual members.
            </p>
          </div>
          <select
            value={activeObj?.id || ''}
            onChange={(e) => setSelectedQrId(e.target.value)}
            className={`${inputClass} w-auto min-w-[260px]`}
          >
            {allIds.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id} — {item.label}
              </option>
            ))}
          </select>
        </div>

        {activeObj && (
          <div className="max-w-lg mx-auto rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-white">
            <div className="p-5 text-white flex items-center justify-between" style={{ background: gradCard }}>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-blue-100">
                  MuftMadad Digital Health &amp; Family Card
                </p>
                <h3 className="text-xl font-bold mt-1">{activeObj.label}</h3>
                <p className="text-xs text-blue-100">{activeObj.sub}</p>
              </div>
              <QrCode className="w-8 h-8 text-white/80" />
            </div>
            <div className="p-6 flex flex-col sm:flex-row items-center gap-6">
              <DeterministicQR value={activeObj.id} size={144} />
              <div className="space-y-3 text-xs text-slate-600 flex-1">
                <p>
                  <strong>Unique ID:</strong>{' '}
                  <span className="font-mono font-bold text-blue-700">{activeObj.id}</span>
                </p>
                <p>
                  Scanning this QR displays verified ID status only. Emergency medical or nominee access requires OTP or Admin verification.
                </p>
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => copyCode(activeObj.id)} className={secondaryBtn}>
                    <Copy className="w-3.5 h-3.5" /> Copy ID
                  </button>
                  <button type="button" onClick={() => window.print()} className={primaryBtn}>
                    <Printer className="w-3.5 h-3.5" /> Print Card
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className={cardClass}>
        <h2 className="text-xl font-bold text-slate-900">
          {activeSubpage === 'family-id-members'
            ? 'Individual Member Unique IDs'
            : activeSubpage === 'family-id-status'
              ? 'Unique ID Status Management'
              : 'Family Unique IDs'}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Manage Family IDs, Individual Member IDs, QR cards, and active/verification status.
        </p>
      </div>

      {/* Family Unique IDs */}
      {activeSubpage !== 'family-id-members' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.families.map((fam) => (
            <div key={fam.id} className={`${cardClass} space-y-3`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-slate-900">{fam.familyName}</h3>
                  <p className="font-mono text-sm font-bold text-blue-700 mt-0.5">{fam.uniqueId}</p>
                </div>
                <StatusBadge status={fam.idStatus} />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedQrId(fam.uniqueId);
                    onNavigate('family-id-qr');
                  }}
                  className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" /> View QR
                </button>
                {activeSubpage === 'family-id-status' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateFamily(fam.id, {
                        idStatus: fam.idStatus === 'Active' ? 'Pending Verification' : 'Active',
                        kycVerified: fam.idStatus !== 'Active',
                      })
                    }
                    className={secondaryBtn + ' py-1.5 text-xs'}
                  >
                    Toggle Status
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Individual Member IDs */}
      {(activeSubpage === 'family-id-members' || activeSubpage === 'family-id-status') && (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="p-4">Member</th>
                <th className="p-4">Relationship</th>
                <th className="p-4">Individual Unique ID</th>
                <th className="p-4">ID Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.members.map((m) => (
                <tr key={m.id} className="hover:bg-blue-50/30">
                  <td className="p-4 flex items-center gap-3">
                    <AvatarBadge name={m.fullName} photo={m.photo} size="sm" />
                    <span className="font-bold text-slate-900">{m.fullName}</span>
                  </td>
                  <td className="p-4 text-xs text-slate-600">{m.relationship}</td>
                  <td className="p-4 font-mono text-xs font-bold text-blue-700">{m.uniqueId}</td>
                  <td className="p-4">
                    <StatusBadge status={m.idStatus} />
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQrId(m.uniqueId);
                        onNavigate('family-id-qr');
                      }}
                      className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700"
                    >
                      QR Card
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateMember(m.id, {
                          idStatus: m.idStatus === 'Active' ? 'Suspended' : 'Active',
                        })
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600"
                    >
                      {m.idStatus === 'Active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   M. SETTINGS & ACTIVITY
   ══════════════════════════════════════════════════════════════════════════════ */
export function FamilySettingsView({ activeSubpage }) {
  const { data, updateSettings, resetDemoData } = useFamily();
  const s = data.settings;

  if (activeSubpage === 'family-set-activity') {
    return <FamilyActivitiesPage />;
  }

  if (activeSubpage === 'family-set-access') {
    return (
      <div className={cardClass + ' space-y-4'}>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Access History</h2>
          <p className="text-sm text-slate-500">
            Complete audit log of Unique ID lookups, emergency requests, and verification outcomes.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="p-3.5">Viewer / Desk</th>
                <th className="p-3.5">Target Member / ID</th>
                <th className="p-3.5">Record Scope</th>
                <th className="p-3.5">Authorization Method</th>
                <th className="p-3.5">Outcome</th>
                <th className="p-3.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.accessHistory.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-semibold text-slate-800">{row.viewer}</td>
                  <td className="p-3.5 font-mono text-xs text-blue-700">{row.targetMember}</td>
                  <td className="p-3.5 text-xs text-slate-600">{row.recordType}</td>
                  <td className="p-3.5 text-xs text-slate-500">{row.authMethod}</td>
                  <td className="p-3.5">
                    <StatusBadge status={row.outcome} />
                  </td>
                  <td className="p-3.5 text-xs text-slate-400">{row.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const toggles = [
    ['requireOtpForEmergency', 'Require OTP verification for all Medical Emergency requests'],
    ['requireDualApprovalForDeathRecords', 'Require dual verification before unlocking Death-Related nominee/will records'],
    ['allowHospitalReadMedicalOnConsent', 'Allow verified hospitals to view allergies & medications on approved emergency consent'],
    ['hideFinancialsOnMedicalEmergency', 'Strictly hide bank, gold & property details during Medical Emergency access'],
    ['autoNotifyPrimaryContact', 'Automatically notify Primary Emergency Contact on every access request'],
    ['auditLoggingEnabled', 'Maintain immutable data access & verification audit trail'],
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div className={cardClass + ' space-y-5'}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {activeSubpage === 'family-set-consent'
                ? 'Consent Management'
                : activeSubpage === 'family-set-account'
                  ? 'Account Settings'
                  : 'Family Portal Profile Settings'}
            </h2>
            <p className="text-sm text-slate-500">
              Configure privacy defaults, consent rules, and verification policies for the Family Portal.
            </p>
          </div>
          <Settings className="w-6 h-6 text-blue-600" />
        </div>

        <Field label="Portal Display Name">
          <input
            className={inputClass}
            value={s.portalTitle}
            onChange={(e) => updateSettings({ portalTitle: e.target.value })}
          />
        </Field>

        <div className="space-y-3 pt-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Privacy &amp; Consent Controls
          </p>
          {toggles.map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 cursor-pointer hover:bg-blue-50/40"
            >
              <span className="text-sm font-medium text-slate-800">{label}</span>
              <input
                type="checkbox"
                checked={Boolean(s[key])}
                onChange={(e) => updateSettings({ [key]: e.target.checked })}
                className="h-4 w-4 rounded text-blue-600"
              />
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="text-xs text-slate-500">
            Changes are saved automatically to your local browser session.
          </div>
          <button type="button" onClick={resetDemoData} className={secondaryBtn}>
            <RotateCcw className="w-4 h-4" /> Restore Default Demo Data
          </button>
        </div>
      </div>
    </div>
  );
}
