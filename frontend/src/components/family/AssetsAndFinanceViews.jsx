'use client';

import React, { useState, useRef } from 'react';
import {
  Building2,
  Gem,
  Wallet,
  ShieldCheck,
  FolderOpen,
  Scale,
  Plus,
  Pencil,
  Eye,
  Trash2,
  Calendar,
} from 'lucide-react';
import { useFamily } from './FamilyContext';
import { RELATIONSHIP_OPTIONS, formatINR, formatDate } from '@/data/familyPortalData';
import {
  gradCard,
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  StatusBadge,
  Modal,
  ConfirmDeleteModal,
  EmptyState,
  SearchFilterBar,
  Field,
  DocumentPreviewModal,
  FileUploadBox,
} from './FamilyUI';
import FieldError from '@/components/ui/FieldError';
import {
  validateName,
  validateAddress,
  validateNumber,
  validateRequired,
  validateSelect,
  focusFirstInvalidField,
  inputErrorBorder,
} from '@/lib/form-validation';

/* ══════════════════════════════════════════════════════════════════════════════
   E. PROPERTY MANAGEMENT
   ══════════════════════════════════════════════════════════════════════════════ */
export function PropertyManagementView({ activeSubpage }) {
  const { data, saveCollectionItem, deleteCollectionItem, onNavigate, notify } = useFamily();
  const [search, setSearch] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(activeSubpage === 'family-prop-add');
  const [viewProp, setViewProp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  const blankProp = {
    familyId: data.families[0]?.id || '',
    title: '',
    category: 'Residential Property',
    ownershipType: 'Individual',
    address: '',
    area: '',
    estimatedValue: '',
    registrationNumber: '',
    documentStatus: 'Verified',
    owners: [{ memberId: data.members[0]?.id || '', memberName: data.members[0]?.fullName || '', percentage: 100 }],
    notes: '',
  };
  const [form, setForm] = useState(blankProp);

  const categoryFromRoute = {
    'family-prop-residential': 'Residential Property',
    'family-prop-commercial': 'Commercial Property',
    'family-prop-agricultural': 'Agricultural Land',
  }[activeSubpage];

  const isJointOnly = activeSubpage === 'family-prop-joint';
  const isOwnershipView = activeSubpage === 'family-prop-ownership';
  const isDocsView = activeSubpage === 'family-prop-documents';

  const filtered = data.properties.filter((p) => {
    const ownerText = (p.owners || []).map((o) => o.memberName).join(' ');
    const matchesSearch = `${p.title} ${p.category} ${p.address} ${p.registrationNumber} ${ownerText}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCat = !categoryFromRoute || p.category === categoryFromRoute;
    const matchesJoint = !isJointOnly || p.ownershipType === 'Joint' || p.owners?.length > 1;
    const matchesOwnership = ownershipFilter === 'All' || p.ownershipType === ownershipFilter;
    return matchesSearch && matchesCat && matchesJoint && matchesOwnership;
  });

  const openAdd = () => {
    const firstFam = data.families[0];
    const famMem = data.members.find((m) => m.familyId === firstFam?.id) || data.members[0];
    setForm({
      ...blankProp,
      familyId: firstFam?.id || '',
      owners: famMem ? [{ memberId: famMem.id, memberName: famMem.fullName, percentage: 100 }] : [],
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setForm({ ...p });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {
      title: validateRequired(form.title, 'Property Title'),
      estimatedValue: validateNumber(form.estimatedValue, { required: true, min: 1, label: 'Estimated Value' }),
      address: validateAddress(form.address, { required: true, minLength: 5, label: 'Full Property Address' }),
    };
    const totalPct = form.owners.reduce((s, o) => s + Number(o.percentage || 0), 0);
    if (totalPct !== 100) {
      errs.owners = `Total ownership percentage must equal 100% (currently ${totalPct}%).`;
    }
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, formRef.current);
      if (filtered.owners) notify(filtered.owners, 'error');
      return;
    }
    const payload = {
      ...form,
      title: form.title.trim(),
      address: form.address.trim(),
      ownershipType: form.owners.length > 1 ? 'Joint' : 'Individual',
      estimatedValue: Number(form.estimatedValue || 0),
    };
    saveCollectionItem('properties', payload, 'Property');
    setModalOpen(false);
    setErrors({});
    if (activeSubpage === 'family-prop-add') onNavigate('family-prop-all');
  };

  const famMembersForForm = data.members.filter((m) => m.familyId === form.familyId);

  if (isDocsView) {
    const propDocs = data.documents.filter((d) => d.category === 'Property Documents');
    return (
      <DocumentsManagementView
        activeSubpage="family-docs-property"
        customTitle="Property Documents Vault"
        presetDocs={propDocs}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Real Estate &amp; Ownership Registry
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {categoryFromRoute ||
                (isJointOnly
                  ? 'Joint Properties'
                  : isOwnershipView
                    ? 'Property Ownership Details'
                    : 'All Family Properties')}
            </h2>
          </div>
          <button type="button" onClick={openAdd} className={primaryBtn}>
            <Plus className="w-4 h-4" /> Add Property
          </button>
        </div>

        <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search property, owner, city, reg number...">
          <select
            value={ownershipFilter}
            onChange={(e) => setOwnershipFilter(e.target.value)}
            className={`${inputClass} sm:w-44`}
          >
            <option value="All">All Ownerships</option>
            <option value="Individual">Individual</option>
            <option value="Joint">Joint</option>
          </select>
        </SearchFilterBar>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Building2} title="No properties found" description="Add a residential, commercial, agricultural, or joint property." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-4">Property &amp; Location</th>
                <th className="p-4">Category</th>
                <th className="p-4">Ownership &amp; Split %</th>
                <th className="p-4">Est. Value</th>
                <th className="p-4">Doc Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-blue-50/30">
                  <td className="p-4">
                    <p className="font-bold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-500">{p.address}</p>
                    <p className="font-mono text-[11px] text-slate-400 mt-0.5">Reg: {p.registrationNumber}</p>
                  </td>
                  <td className="p-4">
                    <StatusBadge status={p.category} />
                  </td>
                  <td className="p-4 space-y-1.5">
                    <StatusBadge status={p.ownershipType} />
                    <div className="space-y-1">
                      {(p.owners || []).map((o, idx) => (
                        <div key={idx} className="text-xs text-slate-700">
                          <span className="font-semibold">{o.memberName}</span>:{' '}
                          <span className="font-bold text-blue-700">{o.percentage}%</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="p-4 font-bold text-slate-900">{formatINR(p.estimatedValue)}</td>
                  <td className="p-4">
                    <StatusBadge status={p.documentStatus} />
                  </td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setViewProp(p)}
                      className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                      title="View"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View Modal */}
      <Modal open={Boolean(viewProp)} title={viewProp?.title} subtitle={viewProp?.category} onClose={() => setViewProp(null)}>
        {viewProp && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-400 font-bold uppercase">Estimated Value</p>
                <p className="font-bold text-lg text-slate-900">{formatINR(viewProp.estimatedValue)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-400 font-bold uppercase">Area &amp; Registration</p>
                <p className="font-semibold text-slate-800">{viewProp.area}</p>
                <p className="text-xs font-mono text-slate-500">{viewProp.registrationNumber}</p>
              </div>
            </div>
            <div className="rounded-xl bg-blue-50/50 border border-blue-100 p-4 space-y-2">
              <p className="text-xs font-bold uppercase text-blue-700">Ownership Breakdown</p>
              {(viewProp.owners || []).map((o, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{o.memberName}</span>
                    <span>{o.percentage}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${o.percentage}%`, background: gradCard }} />
                  </div>
                </div>
              ))}
            </div>
            {viewProp.notes && <p className="text-xs text-slate-600"><strong>Notes:</strong> {viewProp.notes}</p>}
          </div>
        )}
      </Modal>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        title={form.id ? 'Edit Property' : 'Add Property (Individual or Joint)'}
        onClose={() => { setModalOpen(false); setErrors({}); }}
      >
        <form ref={formRef} noValidate onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Family" required>
              <select
                className={inputClass}
                value={form.familyId}
                onChange={(e) => {
                  const famId = e.target.value;
                  const mem = data.members.find((m) => m.familyId === famId);
                  setForm({
                    ...form,
                    familyId: famId,
                    owners: mem ? [{ memberId: mem.id, memberName: mem.fullName, percentage: 100 }] : [],
                  });
                }}
              >
                {data.families.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.familyName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Category" required>
              <select
                className={inputClass}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option>Residential Property</option>
                <option>Commercial Property</option>
                <option>Agricultural Land</option>
              </select>
            </Field>
            <Field label="Property Title" required error={errors.title}>
              <input
                name="title"
                required
                className={inputErrorBorder(errors.title, inputClass)}
                value={form.title}
                onChange={(e) => {
                  setForm({ ...form, title: e.target.value });
                  if (errors.title) setErrors({ ...errors, title: validateRequired(e.target.value, 'Property Title') });
                }}
                onBlur={() => setErrors({ ...errors, title: validateRequired(form.title, 'Property Title') })}
              />
            </Field>
            <Field label="Estimated Value (INR)" required error={errors.estimatedValue}>
              <input
                name="estimatedValue"
                type="number"
                required
                className={inputErrorBorder(errors.estimatedValue, inputClass)}
                value={form.estimatedValue}
                onChange={(e) => {
                  setForm({ ...form, estimatedValue: e.target.value });
                  if (errors.estimatedValue) setErrors({ ...errors, estimatedValue: validateNumber(e.target.value, { required: true, min: 1, label: 'Estimated Value' }) });
                }}
                onBlur={() => setErrors({ ...errors, estimatedValue: validateNumber(form.estimatedValue, { required: true, min: 1, label: 'Estimated Value' }) })}
              />
            </Field>
            <Field label="Area / Dimensions">
              <input
                className={inputClass}
                placeholder="e.g. 2,400 sq.ft"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
              />
            </Field>
            <Field label="Registration Number">
              <input
                className={inputClass}
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Full Property Address" required error={errors.address}>
                <input
                  name="address"
                  required
                  className={inputErrorBorder(errors.address, inputClass)}
                  value={form.address}
                  onChange={(e) => {
                    setForm({ ...form, address: e.target.value });
                    if (errors.address) setErrors({ ...errors, address: validateAddress(e.target.value, { required: true, minLength: 5, label: 'Full Property Address' }) });
                  }}
                  onBlur={() => setErrors({ ...errors, address: validateAddress(form.address, { required: true, minLength: 5, label: 'Full Property Address' }) })}
                />
              </Field>
            </div>
            <Field label="Document Status">
              <select
                className={inputClass}
                value={form.documentStatus}
                onChange={(e) => setForm({ ...form, documentStatus: e.target.value })}
              >
                <option>Verified</option>
                <option>Under Review</option>
                <option>Pending Update</option>
              </select>
            </Field>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-600">
                Owner Mapping &amp; Ownership % (Must equal 100%)
              </span>
              <button
                type="button"
                onClick={() => {
                  const mem = famMembersForForm[0] || data.members[0];
                  setForm((prev) => ({
                    ...prev,
                    owners: [
                      ...prev.owners,
                      { memberId: mem?.id || '', memberName: mem?.fullName || '', percentage: 0 },
                    ],
                  }));
                }}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                + Add Joint Owner
              </button>
            </div>
            {form.owners.map((o, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  className={inputClass}
                  value={o.memberId}
                  onChange={(e) => {
                    const mem = data.members.find((m) => m.id === e.target.value);
                    const next = [...form.owners];
                    next[idx] = {
                      ...next[idx],
                      memberId: e.target.value,
                      memberName: mem?.fullName || '',
                    };
                    setForm({ ...form, owners: next });
                  }}
                >
                  {famMembersForForm.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.relationship})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  max="100"
                  className={`${inputClass} w-24`}
                  value={o.percentage}
                  onChange={(e) => {
                    const next = [...form.owners];
                    next[idx] = { ...next[idx], percentage: Number(e.target.value) };
                    setForm({ ...form, owners: next });
                  }}
                />
                <span className="text-xs font-bold">%</span>
                {form.owners.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, owners: form.owners.filter((_, i) => i !== idx) })
                    }
                    className="text-rose-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <FieldError error={errors.owners} />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Save Property
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.title}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteCollectionItem('properties', deleteTarget.id, 'Property');
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   F. GOLD & VALUABLE ASSETS
   ══════════════════════════════════════════════════════════════════════════════ */
export function GoldAssetsView({ activeSubpage }) {
  const { data, saveCollectionItem, deleteCollectionItem, onNavigate } = useFamily();
  const [search, setSearch] = useState('');
  const [storageFilter, setStorageFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(activeSubpage === 'family-gold-add');
  const [viewGold, setViewGold] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);
  const [form, setForm] = useState({
    familyId: data.families[0]?.id || '',
    ownerId: data.members[0]?.id || '',
    category: 'Jewellery',
    itemName: '',
    weightGrams: '',
    purity: '22K (916 Hallmark)',
    quantity: 1,
    estimatedValue: '',
    purchaseDate: '',
    jewellerName: '',
    invoiceNo: '',
    storageType: 'Bank Locker',
    storageDetails: '',
  });

  const catFilter = {
    'family-gold-jewellery': 'Jewellery',
    'family-gold-coins': 'Gold Coins & Bars',
    'family-gold-silver': 'Silver & Diamonds',
  }[activeSubpage];

  const filtered = data.goldAssets.filter((g) => {
    const matchesSearch = `${g.itemName} ${g.ownerName} ${g.purity} ${g.storageDetails} ${g.jewellerName}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCat = !catFilter || g.category === catFilter;
    const matchesStorage = storageFilter === 'All' || g.storageType === storageFilter;
    return matchesSearch && matchesCat && matchesStorage;
  });

  const totalGrams = filtered.reduce((s, g) => s + Number(g.weightGrams || 0), 0);
  const totalVal = filtered.reduce((s, g) => s + Number(g.estimatedValue || 0), 0);

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {
      itemName: validateRequired(form.itemName, 'Item Name'),
      weightGrams: validateNumber(form.weightGrams, { required: true, min: 0.1, label: 'Weight (grams)' }),
      purity: validateRequired(form.purity, 'Purity'),
      quantity: validateNumber(form.quantity, { required: false, min: 1, integer: true, label: 'Quantity' }),
      estimatedValue: validateNumber(form.estimatedValue, { required: true, min: 1, label: 'Estimated Value' }),
      storageDetails: validateRequired(form.storageDetails, 'Storage Details'),
    };
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, formRef.current);
      return;
    }
    const owner = data.members.find((m) => m.id === form.ownerId);
    saveCollectionItem(
      'goldAssets',
      {
        ...form,
        itemName: form.itemName.trim(),
        purity: form.purity.trim(),
        storageDetails: form.storageDetails.trim(),
        familyId: owner?.familyId || form.familyId,
        ownerName: owner?.fullName || 'Family Member',
        weightGrams: Number(form.weightGrams || 0),
        quantity: Number(form.quantity || 1),
        estimatedValue: Number(form.estimatedValue || 0),
      },
      'Gold Asset'
    );
    setModalOpen(false);
    setErrors({});
    if (activeSubpage === 'family-gold-add') onNavigate('family-gold-all');
  };

  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-600">
              Gold, Jewellery, Silver &amp; Locker Registry
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {catFilter ||
                (activeSubpage === 'family-gold-purity'
                  ? 'Weight & Purity Details'
                  : activeSubpage === 'family-gold-purchase'
                    ? 'Purchase Information'
                    : activeSubpage === 'family-gold-storage'
                      ? 'Storage & Locker Information'
                      : 'All Gold & Valuable Assets')}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 border border-amber-200">
              Total: {totalGrams}g · {formatINR(totalVal)}
            </div>
            <button
              type="button"
              onClick={() => {
                setForm({
                  familyId: data.families[0]?.id || '',
                  ownerId: data.members[0]?.id || '',
                  category: 'Jewellery',
                  itemName: '',
                  weightGrams: '',
                  purity: '22K (916 Hallmark)',
                  quantity: 1,
                  estimatedValue: '',
                  purchaseDate: '',
                  jewellerName: '',
                  invoiceNo: '',
                  storageType: 'Bank Locker',
                  storageDetails: '',
                });
                setModalOpen(true);
              }}
              className={primaryBtn}
            >
              <Plus className="w-4 h-4" /> Add Gold Asset
            </button>
          </div>
        </div>

        <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search item, owner, purity, jeweller, locker...">
          <select
            value={storageFilter}
            onChange={(e) => setStorageFilter(e.target.value)}
            className={`${inputClass} sm:w-44`}
          >
            <option value="All">All Storage Types</option>
            <option value="Bank Locker">Bank Locker</option>
            <option value="Home Safe">Home Safe</option>
          </select>
        </SearchFilterBar>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Gem} title="No gold or valuable assets found" description="Add jewellery, gold coins, bars, or diamond assets." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-4">Asset &amp; Category</th>
                <th className="p-4">Owner</th>
                <th className="p-4">Weight · Purity · Qty</th>
                <th className="p-4">Purchase Info</th>
                <th className="p-4">Storage Details</th>
                <th className="p-4">Value</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((g) => (
                <tr key={g.id} className="hover:bg-amber-50/30">
                  <td className="p-4">
                    <p className="font-bold text-slate-900">{g.itemName}</p>
                    <StatusBadge status={g.category} />
                  </td>
                  <td className="p-4 font-semibold text-slate-800">{g.ownerName}</td>
                  <td className="p-4 text-xs">
                    <p className="font-bold text-slate-800">{g.weightGrams}g</p>
                    <p className="text-slate-500">{g.purity} · Qty {g.quantity}</p>
                  </td>
                  <td className="p-4 text-xs text-slate-600">
                    <p>{g.jewellerName || '—'}</p>
                    <p className="text-slate-400">{formatDate(g.purchaseDate)} · {g.invoiceNo || ''}</p>
                  </td>
                  <td className="p-4 text-xs">
                    <span className="font-bold text-blue-700">{g.storageType}</span>
                    <p className="text-slate-500">{g.storageDetails}</p>
                  </td>
                  <td className="p-4 font-bold text-slate-900">{formatINR(g.estimatedValue)}</td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setViewGold(g)}
                      className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...g });
                        setModalOpen(true);
                      }}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(g)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(viewGold)} title={viewGold?.itemName} subtitle={viewGold?.category} onClose={() => setViewGold(null)}>
        {viewGold && (
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ['Owner', viewGold.ownerName],
              ['Weight & Purity', `${viewGold.weightGrams}g · ${viewGold.purity}`],
              ['Quantity', viewGold.quantity],
              ['Estimated Value', formatINR(viewGold.estimatedValue)],
              ['Jeweller & Invoice', `${viewGold.jewellerName || '—'} (${viewGold.invoiceNo || '—'})`],
              ['Storage', `${viewGold.storageType} — ${viewGold.storageDetails}`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-bold uppercase text-slate-400">{k}</p>
                <p className="mt-1 font-semibold text-slate-800">{v}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={modalOpen} title={form.id ? 'Edit Gold Asset' : 'Add Gold / Valuable Asset'} onClose={() => { setModalOpen(false); setErrors({}); }}>
        <form ref={formRef} noValidate onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Owner Member" required>
            <select
              className={inputClass}
              value={form.ownerId}
              onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
            >
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.relationship})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Category" required>
            <select
              className={inputClass}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option>Jewellery</option>
              <option>Gold Coins &amp; Bars</option>
              <option>Silver &amp; Diamonds</option>
            </select>
          </Field>
          <Field label="Item Name" required error={errors.itemName}>
            <input
              name="itemName"
              required
              className={inputErrorBorder(errors.itemName, inputClass)}
              value={form.itemName}
              onChange={(e) => {
                setForm({ ...form, itemName: e.target.value });
                if (errors.itemName) setErrors({ ...errors, itemName: validateRequired(e.target.value, 'Item Name') });
              }}
              onBlur={() => setErrors({ ...errors, itemName: validateRequired(form.itemName, 'Item Name') })}
            />
          </Field>
          <Field label="Weight (grams)" required error={errors.weightGrams}>
            <input
              name="weightGrams"
              type="number"
              required
              className={inputErrorBorder(errors.weightGrams, inputClass)}
              value={form.weightGrams}
              onChange={(e) => {
                setForm({ ...form, weightGrams: e.target.value });
                if (errors.weightGrams) setErrors({ ...errors, weightGrams: validateNumber(e.target.value, { required: true, min: 0.1, label: 'Weight (grams)' }) });
              }}
              onBlur={() => setErrors({ ...errors, weightGrams: validateNumber(form.weightGrams, { required: true, min: 0.1, label: 'Weight (grams)' }) })}
            />
          </Field>
          <Field label="Purity" required error={errors.purity}>
            <input
              name="purity"
              required
              className={inputErrorBorder(errors.purity, inputClass)}
              value={form.purity}
              onChange={(e) => {
                setForm({ ...form, purity: e.target.value });
                if (errors.purity) setErrors({ ...errors, purity: validateRequired(e.target.value, 'Purity') });
              }}
              onBlur={() => setErrors({ ...errors, purity: validateRequired(form.purity, 'Purity') })}
            />
          </Field>
          <Field label="Quantity" error={errors.quantity}>
            <input
              name="quantity"
              type="number"
              min="1"
              className={inputErrorBorder(errors.quantity, inputClass)}
              value={form.quantity}
              onChange={(e) => {
                setForm({ ...form, quantity: e.target.value });
                if (errors.quantity) setErrors({ ...errors, quantity: validateNumber(e.target.value, { required: false, min: 1, integer: true, label: 'Quantity' }) });
              }}
            />
          </Field>
          <Field label="Estimated Value (INR)" required error={errors.estimatedValue}>
            <input
              name="estimatedValue"
              type="number"
              required
              className={inputErrorBorder(errors.estimatedValue, inputClass)}
              value={form.estimatedValue}
              onChange={(e) => {
                setForm({ ...form, estimatedValue: e.target.value });
                if (errors.estimatedValue) setErrors({ ...errors, estimatedValue: validateNumber(e.target.value, { required: true, min: 1, label: 'Estimated Value' }) });
              }}
              onBlur={() => setErrors({ ...errors, estimatedValue: validateNumber(form.estimatedValue, { required: true, min: 1, label: 'Estimated Value' }) })}
            />
          </Field>
          <Field label="Purchase Date">
            <input
              type="date"
              className={inputClass}
              value={form.purchaseDate}
              onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
            />
          </Field>
          <Field label="Jeweller Name">
            <input
              className={inputClass}
              value={form.jewellerName}
              onChange={(e) => setForm({ ...form, jewellerName: e.target.value })}
            />
          </Field>
          <Field label="Storage Type">
            <select
              className={inputClass}
              value={form.storageType}
              onChange={(e) => setForm({ ...form, storageType: e.target.value })}
            >
              <option>Bank Locker</option>
              <option>Home Safe</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Storage Details (Branch / Locker No. / Safe Location)" required error={errors.storageDetails}>
              <input
                name="storageDetails"
                required
                className={inputErrorBorder(errors.storageDetails, inputClass)}
                value={form.storageDetails}
                onChange={(e) => {
                  setForm({ ...form, storageDetails: e.target.value });
                  if (errors.storageDetails) setErrors({ ...errors, storageDetails: validateRequired(e.target.value, 'Storage Details') });
                }}
                onBlur={() => setErrors({ ...errors, storageDetails: validateRequired(form.storageDetails, 'Storage Details') })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Save Gold Asset
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.itemName}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteCollectionItem('goldAssets', deleteTarget.id, 'Gold Asset');
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   G. BANK & FINANCIAL DETAILS
   ══════════════════════════════════════════════════════════════════════════════ */
export function FinancialManagementView({ activeSubpage }) {
  const { data, saveCollectionItem, deleteCollectionItem } = useFamily();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const catFromRoute = {
    'family-fin-banks': 'Bank Accounts',
    'family-fin-fd': 'Fixed Deposits',
    'family-fin-rd': 'Recurring Deposits',
    'family-fin-mf': 'Mutual Funds',
    'family-fin-shares': 'Shares & Investments',
    'family-fin-loans': 'Loans & Liabilities',
  }[activeSubpage];

  const isNomineeFocus = activeSubpage === 'family-fin-nominees';

  const [form, setForm] = useState({
    memberId: data.members[0]?.id || '',
    category: catFromRoute || 'Bank Accounts',
    institution: '',
    accountNumber: '',
    balanceOrValue: '',
    maturityDate: '',
    interestOrReturn: '',
    nomineeName: '',
    nomineeRelation: 'Wife',
    status: 'Active',
  });

  const filtered = data.financials.filter((f) => {
    const matchesSearch = `${f.institution} ${f.memberName} ${f.accountNumber} ${f.nomineeName} ${f.category}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCat = !catFromRoute || f.category === catFromRoute;
    return matchesSearch && matchesCat;
  });

  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {
      institution: validateRequired(form.institution, 'Institution / Bank / Fund'),
      accountNumber: validateRequired(form.accountNumber, 'Account / Folio No.'),
      balanceOrValue: validateNumber(form.balanceOrValue, { required: true, min: 0, label: 'Balance / Value' }),
      nomineeName: validateName(form.nomineeName, { required: true, label: 'Nominee Name' }),
    };
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, formRef.current);
      return;
    }
    const mem = data.members.find((m) => m.id === form.memberId);
    saveCollectionItem(
      'financials',
      {
        ...form,
        institution: form.institution.trim(),
        accountNumber: form.accountNumber.trim(),
        nomineeName: form.nomineeName.trim(),
        familyId: mem?.familyId || data.families[0]?.id,
        memberName: mem?.fullName || 'Member',
        balanceOrValue: Number(form.balanceOrValue || 0),
      },
      'Financial Record'
    );
    setModalOpen(false);
    setErrors({});
  };

  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Bank, Deposits, Investments &amp; Liabilities
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {isNomineeFocus ? 'Financial Account Nominees' : catFromRoute || 'Bank & Financial Details'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setForm({
                memberId: data.members[0]?.id || '',
                category: catFromRoute || 'Bank Accounts',
                institution: '',
                accountNumber: '',
                balanceOrValue: '',
                maturityDate: '',
                interestOrReturn: '',
                nomineeName: '',
                nomineeRelation: 'Wife',
                status: 'Active',
              });
              setModalOpen(true);
            }}
            className={primaryBtn}
          >
            <Plus className="w-4 h-4" /> Add Financial Record
          </button>
        </div>
        <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search bank, folio, member, or nominee..." />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Wallet} title="No financial records found" description="Add a bank account, FD, RD, mutual fund, share holding, or loan." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-4">Institution / Scheme</th>
                <th className="p-4">Holder &amp; Category</th>
                <th className="p-4">Rate / Maturity</th>
                <th className="p-4">Nominee</th>
                <th className="p-4">Balance / Value</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-blue-50/30">
                  <td className="p-4">
                    <p className="font-bold text-slate-900">{f.institution}</p>
                    <p className="font-mono text-xs text-slate-500">{f.accountNumber}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-800">{f.memberName}</p>
                    <StatusBadge status={f.category} />
                  </td>
                  <td className="p-4 text-xs text-slate-600">
                    <p>{f.interestOrReturn || '—'}</p>
                    <p className="text-slate-400">{f.maturityDate ? `Matures ${formatDate(f.maturityDate)}` : 'Open-ended'}</p>
                  </td>
                  <td className="p-4 text-xs">
                    <p className="font-semibold text-slate-800">{f.nomineeName || 'Not Assigned'}</p>
                    <p className="text-slate-400">{f.nomineeRelation}</p>
                  </td>
                  <td className="p-4 font-bold text-slate-900">{formatINR(f.balanceOrValue)}</td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...f });
                        setModalOpen(true);
                      }}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(f)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={form.id ? 'Edit Financial Record' : 'Add Financial Record'} onClose={() => { setModalOpen(false); setErrors({}); }}>
        <form ref={formRef} noValidate onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Account Holder" required>
            <select className={inputClass} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Category" required>
            <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option>Bank Accounts</option>
              <option>Fixed Deposits</option>
              <option>Recurring Deposits</option>
              <option>Mutual Funds</option>
              <option>Shares &amp; Investments</option>
              <option>Loans &amp; Liabilities</option>
            </select>
          </Field>
          <Field label="Institution / Bank / Fund" required error={errors.institution}>
            <input name="institution" required className={inputErrorBorder(errors.institution, inputClass)} value={form.institution} onChange={(e) => {
              setForm({ ...form, institution: e.target.value });
              if (errors.institution) setErrors({ ...errors, institution: validateRequired(e.target.value, 'Institution / Bank / Fund') });
            }} onBlur={() => setErrors({ ...errors, institution: validateRequired(form.institution, 'Institution / Bank / Fund') })} />
          </Field>
          <Field label="Account / Folio No." required error={errors.accountNumber}>
            <input name="accountNumber" required className={inputErrorBorder(errors.accountNumber, inputClass)} value={form.accountNumber} onChange={(e) => {
              setForm({ ...form, accountNumber: e.target.value });
              if (errors.accountNumber) setErrors({ ...errors, accountNumber: validateRequired(e.target.value, 'Account / Folio No.') });
            }} onBlur={() => setErrors({ ...errors, accountNumber: validateRequired(form.accountNumber, 'Account / Folio No.') })} />
          </Field>
          <Field label="Balance / Value (INR)" required error={errors.balanceOrValue}>
            <input name="balanceOrValue" type="number" required className={inputErrorBorder(errors.balanceOrValue, inputClass)} value={form.balanceOrValue} onChange={(e) => {
              setForm({ ...form, balanceOrValue: e.target.value });
              if (errors.balanceOrValue) setErrors({ ...errors, balanceOrValue: validateNumber(e.target.value, { required: true, min: 0, label: 'Balance / Value' }) });
            }} onBlur={() => setErrors({ ...errors, balanceOrValue: validateNumber(form.balanceOrValue, { required: true, min: 0, label: 'Balance / Value' }) })} />
          </Field>
          <Field label="Interest / Return">
            <input className={inputClass} placeholder="e.g. 7.5% p.a." value={form.interestOrReturn} onChange={(e) => setForm({ ...form, interestOrReturn: e.target.value })} />
          </Field>
          <Field label="Nominee Name" required error={errors.nomineeName}>
            <input name="nomineeName" required className={inputErrorBorder(errors.nomineeName, inputClass)} value={form.nomineeName} onChange={(e) => {
              setForm({ ...form, nomineeName: e.target.value });
              if (errors.nomineeName) setErrors({ ...errors, nomineeName: validateName(e.target.value, { required: true, label: 'Nominee Name' }) });
            }} onBlur={() => setErrors({ ...errors, nomineeName: validateName(form.nomineeName, { required: true, label: 'Nominee Name' }) })} />
          </Field>
          <Field label="Nominee Relation">
            <select className={inputClass} value={form.nomineeRelation} onChange={(e) => setForm({ ...form, nomineeRelation: e.target.value })}>
              {RELATIONSHIP_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.institution}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteCollectionItem('financials', deleteTarget.id, 'Financial Record');
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   H. LIC & INSURANCE
   ══════════════════════════════════════════════════════════════════════════════ */
export function InsuranceManagementView({ activeSubpage }) {
  const { data, saveCollectionItem, deleteCollectionItem, onNavigate } = useFamily();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(activeSubpage === 'family-ins-add');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const catFromRoute = {
    'family-ins-lic': 'LIC Details',
    'family-ins-life': 'Life Insurance',
    'family-ins-health': 'Health Insurance',
  }[activeSubpage];

  const [form, setForm] = useState({
    memberId: data.members[0]?.id || '',
    category: catFromRoute || 'LIC Details',
    provider: 'LIC of India',
    planName: '',
    policyNumber: '',
    sumAssured: '',
    premiumAmount: '',
    premiumFrequency: 'Annual',
    nextDueDate: '',
    nomineeName: '',
    nomineeRelation: 'Wife',
    docStatus: 'Uploaded',
  });

  const filtered = data.insurances.filter((ins) => {
    const matchesSearch = `${ins.planName} ${ins.provider} ${ins.policyNumber} ${ins.memberName} ${ins.nomineeName}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCat = !catFromRoute || ins.category === catFromRoute;
    return matchesSearch && matchesCat;
  });

  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {
      provider: validateRequired(form.provider, 'Provider'),
      planName: validateRequired(form.planName, 'Plan Name'),
      policyNumber: validateRequired(form.policyNumber, 'Policy Number'),
      sumAssured: validateNumber(form.sumAssured, { required: true, min: 1, label: 'Sum Assured' }),
      premiumAmount: validateNumber(form.premiumAmount, { required: true, min: 1, label: 'Premium Amount' }),
      nextDueDate: validateRequired(form.nextDueDate, 'Next Due Date'),
      nomineeName: validateName(form.nomineeName, { required: false, label: 'Nominee Name' }),
    };
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, formRef.current);
      return;
    }
    const mem = data.members.find((m) => m.id === form.memberId);
    saveCollectionItem(
      'insurances',
      {
        ...form,
        provider: form.provider.trim(),
        planName: form.planName.trim(),
        policyNumber: form.policyNumber.trim(),
        familyId: mem?.familyId || data.families[0]?.id,
        memberName: mem?.fullName || 'Member',
        sumAssured: Number(form.sumAssured || 0),
        premiumAmount: Number(form.premiumAmount || 0),
      },
      'Insurance Policy'
    );
    setModalOpen(false);
    setErrors({});
    if (activeSubpage === 'family-ins-add') onNavigate('family-ins-all');
  };

  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              LIC, Life &amp; Health Insurance Tracker
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {catFromRoute ||
                (activeSubpage === 'family-ins-premium'
                  ? 'Upcoming Premium Due Dates'
                  : activeSubpage === 'family-ins-nominee'
                    ? 'Policy Nominee Information'
                    : activeSubpage === 'family-ins-docs'
                      ? 'Policy Documents Status'
                      : 'All Insurance & LIC Policies')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setForm({
                memberId: data.members[0]?.id || '',
                category: catFromRoute || 'LIC Details',
                provider: 'LIC of India',
                planName: '',
                policyNumber: '',
                sumAssured: '',
                premiumAmount: '',
                premiumFrequency: 'Annual',
                nextDueDate: '',
                nomineeName: '',
                nomineeRelation: 'Wife',
                docStatus: 'Uploaded',
              });
              setModalOpen(true);
            }}
            className={primaryBtn}
          >
            <Plus className="w-4 h-4" /> Add New Policy
          </button>
        </div>
        <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search policy number, plan, provider, insured member..." />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No policies found" description="Add LIC, life, or health insurance policies." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((ins) => (
            <div key={ins.id} className={`${cardClass} space-y-3`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <StatusBadge status={ins.category} />
                  <h3 className="mt-1.5 font-bold text-slate-900 text-lg">{ins.planName}</h3>
                  <p className="text-xs text-slate-500">
                    {ins.provider} · Policy #{ins.policyNumber}
                  </p>
                </div>
                <StatusBadge status={ins.docStatus} />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold">Insured Member</span>
                  <p className="font-bold text-slate-800">{ins.memberName}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Sum Assured</span>
                  <p className="font-bold text-blue-700">{formatINR(ins.sumAssured)}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Premium</span>
                  <p className="font-bold text-slate-800">
                    {formatINR(ins.premiumAmount)} ({ins.premiumFrequency})
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Next Due Date
                  </span>
                  <p className="font-bold text-amber-700">{formatDate(ins.nextDueDate)}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <span>
                  Nominee: <strong>{ins.nomineeName || '—'}</strong> ({ins.nomineeRelation})
                </span>
                <div className="space-x-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...ins });
                      setModalOpen(true);
                    }}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ins)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={form.id ? 'Edit Insurance Policy' : 'Add New Policy'} onClose={() => { setModalOpen(false); setErrors({}); }}>
        <form ref={formRef} noValidate onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Insured Member" required>
            <select className={inputClass} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Policy Category" required>
            <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option>LIC Details</option>
              <option>Life Insurance</option>
              <option>Health Insurance</option>
            </select>
          </Field>
          <Field label="Provider" required error={errors.provider}>
            <input name="provider" required className={inputErrorBorder(errors.provider, inputClass)} value={form.provider} onChange={(e) => {
              setForm({ ...form, provider: e.target.value });
              if (errors.provider) setErrors({ ...errors, provider: validateRequired(e.target.value, 'Provider') });
            }} onBlur={() => setErrors({ ...errors, provider: validateRequired(form.provider, 'Provider') })} />
          </Field>
          <Field label="Plan Name" required error={errors.planName}>
            <input name="planName" required className={inputErrorBorder(errors.planName, inputClass)} value={form.planName} onChange={(e) => {
              setForm({ ...form, planName: e.target.value });
              if (errors.planName) setErrors({ ...errors, planName: validateRequired(e.target.value, 'Plan Name') });
            }} onBlur={() => setErrors({ ...errors, planName: validateRequired(form.planName, 'Plan Name') })} />
          </Field>
          <Field label="Policy Number" required error={errors.policyNumber}>
            <input name="policyNumber" required className={inputErrorBorder(errors.policyNumber, inputClass)} value={form.policyNumber} onChange={(e) => {
              setForm({ ...form, policyNumber: e.target.value });
              if (errors.policyNumber) setErrors({ ...errors, policyNumber: validateRequired(e.target.value, 'Policy Number') });
            }} onBlur={() => setErrors({ ...errors, policyNumber: validateRequired(form.policyNumber, 'Policy Number') })} />
          </Field>
          <Field label="Sum Assured (INR)" required error={errors.sumAssured}>
            <input name="sumAssured" type="number" required className={inputErrorBorder(errors.sumAssured, inputClass)} value={form.sumAssured} onChange={(e) => {
              setForm({ ...form, sumAssured: e.target.value });
              if (errors.sumAssured) setErrors({ ...errors, sumAssured: validateNumber(e.target.value, { required: true, min: 1, label: 'Sum Assured' }) });
            }} onBlur={() => setErrors({ ...errors, sumAssured: validateNumber(form.sumAssured, { required: true, min: 1, label: 'Sum Assured' }) })} />
          </Field>
          <Field label="Premium Amount (INR)" required error={errors.premiumAmount}>
            <input name="premiumAmount" type="number" required className={inputErrorBorder(errors.premiumAmount, inputClass)} value={form.premiumAmount} onChange={(e) => {
              setForm({ ...form, premiumAmount: e.target.value });
              if (errors.premiumAmount) setErrors({ ...errors, premiumAmount: validateNumber(e.target.value, { required: true, min: 1, label: 'Premium Amount' }) });
            }} onBlur={() => setErrors({ ...errors, premiumAmount: validateNumber(form.premiumAmount, { required: true, min: 1, label: 'Premium Amount' }) })} />
          </Field>
          <Field label="Next Due Date" required error={errors.nextDueDate}>
            <input name="nextDueDate" type="date" required className={inputErrorBorder(errors.nextDueDate, inputClass)} value={form.nextDueDate} onChange={(e) => {
              setForm({ ...form, nextDueDate: e.target.value });
              setErrors({ ...errors, nextDueDate: validateRequired(e.target.value, 'Next Due Date') });
            }} onBlur={() => setErrors({ ...errors, nextDueDate: validateRequired(form.nextDueDate, 'Next Due Date') })} />
          </Field>
          <Field label="Nominee Name" error={errors.nomineeName}>
            <input name="nomineeName" className={inputErrorBorder(errors.nomineeName, inputClass)} value={form.nomineeName} onChange={(e) => {
              setForm({ ...form, nomineeName: e.target.value });
              if (errors.nomineeName) setErrors({ ...errors, nomineeName: validateName(e.target.value, { required: false, label: 'Nominee Name' }) });
            }} onBlur={() => setErrors({ ...errors, nomineeName: validateName(form.nomineeName, { required: false, label: 'Nominee Name' }) })} />
          </Field>
          <Field label="Nominee Relation">
            <select className={inputClass} value={form.nomineeRelation} onChange={(e) => setForm({ ...form, nomineeRelation: e.target.value })}>
              {RELATIONSHIP_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Save Policy
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.planName}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteCollectionItem('insurances', deleteTarget.id, 'Policy');
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   I. IMPORTANT DOCUMENTS VAULT
   ══════════════════════════════════════════════════════════════════════════════ */
export function DocumentsManagementView({ activeSubpage, customTitle }) {
  const { data, saveCollectionItem, deleteCollectionItem } = useFamily();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const catFromRoute = {
    'family-docs-identity': 'Identity Documents',
    'family-docs-property': 'Property Documents',
    'family-docs-medical': 'Medical Documents',
    'family-docs-bank': 'Bank Documents',
    'family-docs-legal': 'Legal Documents',
    'family-docs-other': 'Other Documents',
  }[activeSubpage];

  const [form, setForm] = useState({
    memberId: data.members[0]?.id || '',
    category: catFromRoute || 'Identity Documents',
    title: '',
    fileName: '',
    fileSize: '',
    previewUrl: '',
    status: 'Pending Review',
  });

  const filtered = data.documents.filter((d) => {
    const matchesSearch = `${d.title} ${d.memberName} ${d.category} ${d.fileName}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCat = !catFromRoute || d.category === catFromRoute;
    return matchesSearch && matchesCat;
  });

  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {
      title: validateRequired(form.title, 'Document Title'),
      fileName: validateRequired(form.fileName, 'Document File'),
    };
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, formRef.current);
      return;
    }
    const mem = data.members.find((m) => m.id === form.memberId);
    saveCollectionItem(
      'documents',
      {
        ...form,
        title: form.title.trim(),
        familyId: mem?.familyId || data.families[0]?.id,
        memberName: mem?.fullName || 'Member',
        uploadedAt: new Date().toISOString().slice(0, 10),
        fileName: form.fileName || 'uploaded_document.pdf',
        fileSize: form.fileSize || '1.1 MB',
      },
      'Document'
    );
    setModalOpen(false);
    setErrors({});
  };

  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Encrypted Family Document Vault
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {customTitle || catFromRoute || 'All Important Documents'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setForm({
                memberId: data.members[0]?.id || '',
                category: catFromRoute || 'Identity Documents',
                title: '',
                fileName: '',
                fileSize: '',
                previewUrl: '',
                status: 'Pending Review',
              });
              setModalOpen(true);
            }}
            className={primaryBtn}
          >
            <Plus className="w-4 h-4" /> Upload Document
          </button>
        </div>
        <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search document title, filename, member..." />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FolderOpen} title="No documents found" description="Upload Aadhaar, PAN, property deeds, medical reports, or legal documents." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((doc) => (
            <div key={doc.id} className={`${cardClass} flex flex-col justify-between space-y-3`}>
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                    {doc.category}
                  </span>
                  <StatusBadge status={doc.status} />
                </div>
                <h3 className="font-bold text-slate-900">{doc.title}</h3>
                <p className="text-xs text-slate-500">
                  Member: <strong>{doc.memberName}</strong>
                </p>
                <p className="font-mono text-[11px] text-slate-400 truncate">
                  {doc.fileName} · {doc.fileSize} · {formatDate(doc.uploadedAt)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(doc)}
                  className={`${secondaryBtn} flex-1 py-2 text-xs`}
                >
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(doc)}
                  className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title="Upload Document to Family Vault" onClose={() => { setModalOpen(false); setErrors({}); }}>
        <form ref={formRef} noValidate onSubmit={handleSave} className="space-y-4">
          <Field label="Associated Member" required>
            <select className={inputClass} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Document Category" required>
            <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option>Identity Documents</option>
              <option>Property Documents</option>
              <option>Medical Documents</option>
              <option>Bank Documents</option>
              <option>Legal Documents</option>
              <option>Other Documents</option>
            </select>
          </Field>
          <Field label="Document Title" required error={errors.title}>
            <input name="title" required className={inputErrorBorder(errors.title, inputClass)} placeholder="e.g. Passport / Sale Deed" value={form.title} onChange={(e) => {
              setForm({ ...form, title: e.target.value });
              if (errors.title) setErrors({ ...errors, title: validateRequired(e.target.value, 'Document Title') });
            }} onBlur={() => setErrors({ ...errors, title: validateRequired(form.title, 'Document Title') })} />
          </Field>
          <Field label="Choose File" required error={errors.fileName}>
            <FileUploadBox
              label="Browse PDF or Image"
              currentName={form.fileName}
              onFileSelected={({ fileName, fileSize, dataUrl }) => {
                setForm({ ...form, fileName, fileSize, previewUrl: dataUrl });
                setErrors({ ...errors, fileName: '' });
              }}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Upload &amp; Save
            </button>
          </div>
        </form>
      </Modal>

      <DocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
        onVerify={(d) => {
          saveCollectionItem('documents', { ...d, status: 'Verified' }, 'Document');
          setPreviewDoc({ ...d, status: 'Verified' });
        }}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.title}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteCollectionItem('documents', deleteTarget.id, 'Document');
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   J. LEGAL & NOMINEE MANAGEMENT
   ══════════════════════════════════════════════════════════════════════════════ */
export function LegalNomineeView({ activeSubpage }) {
  const { data, saveCollectionItem, deleteCollectionItem } = useFamily();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    memberId: data.members[0]?.id || '',
    type: 'Nominee Details',
    nomineeName: '',
    relationship: 'Wife',
    sharePercentage: 100,
    linkedAsset: '',
    guardianName: 'N/A',
    willStatus: 'Registered',
    willLocation: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  if (activeSubpage === 'family-legal-docs') {
    return <DocumentsManagementView activeSubpage="family-docs-legal" customTitle="Legal Documents & Will Vault" />;
  }

  const titleMap = {
    'family-legal-nominees': 'Nominee Details',
    'family-legal-heirs': 'Legal Heirs Registry',
    'family-legal-will': 'Will Information',
    'family-legal-guardian': 'Guardian Details',
  };

  const filtered = data.legalNominees.filter((n) =>
    `${n.memberName} ${n.nomineeName} ${n.linkedAsset} ${n.willStatus} ${n.guardianName}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {
      nomineeName: validateName(form.nomineeName, { required: true, label: 'Nominee / Heir Name' }),
      sharePercentage: validateNumber(form.sharePercentage, { required: true, min: 1, max: 100, label: 'Share %' }),
      linkedAsset: validateRequired(form.linkedAsset, 'Linked Assets / Policies'),
    };
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, formRef.current);
      return;
    }
    const mem = data.members.find((m) => m.id === form.memberId);
    saveCollectionItem(
      'legalNominees',
      {
        ...form,
        nomineeName: form.nomineeName.trim(),
        linkedAsset: form.linkedAsset.trim(),
        familyId: mem?.familyId || data.families[0]?.id,
        memberName: mem?.fullName || 'Member',
        sharePercentage: Number(form.sharePercentage || 100),
      },
      'Legal & Nominee Record'
    );
    setModalOpen(false);
    setErrors({});
  };

  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Succession, Will, Legal Heirs &amp; Guardianship
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {titleMap[activeSubpage] || 'Legal & Nominee Management'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setForm({
                memberId: data.members[0]?.id || '',
                type: titleMap[activeSubpage] || 'Nominee Details',
                nomineeName: '',
                relationship: 'Wife',
                sharePercentage: 100,
                linkedAsset: '',
                guardianName: 'N/A',
                willStatus: 'Registered',
                willLocation: '',
                notes: '',
              });
              setModalOpen(true);
            }}
            className={primaryBtn}
          >
            <Plus className="w-4 h-4" /> Add Nominee / Legal Record
          </button>
        </div>
        <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search member, nominee, legal heir, will location..." />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Scale} title="No legal or nominee records found" description="Add nominees, legal heirs, will storage info, or minor guardians." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((n) => (
            <div key={n.id} className={`${cardClass} space-y-3 text-sm`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase text-indigo-600">{n.type}</span>
                  <h3 className="font-bold text-slate-900 text-base">
                    Member: {n.memberName}
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                  {n.sharePercentage}% Share
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5 space-y-1 text-xs">
                <p><strong>Nominee / Legal Heir:</strong> {n.nomineeName} ({n.relationship})</p>
                <p><strong>Linked Assets:</strong> {n.linkedAsset}</p>
                <p><strong>Guardian (if Minor):</strong> {n.guardianName || 'N/A'}</p>
                <p><strong>Will Status:</strong> {n.willStatus} {n.willLocation ? `· ${n.willLocation}` : ''}</p>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>{n.notes || 'Verified family nomination'}</span>
                <div className="space-x-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...n });
                      setModalOpen(true);
                    }}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(n)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={form.id ? 'Edit Legal / Nominee Record' : 'Add Nominee / Will / Guardian'} onClose={() => { setModalOpen(false); setErrors({}); }}>
        <form ref={formRef} noValidate onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Family Member" required>
            <select className={inputClass} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Record Type">
            <select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option>Nominee Details</option>
              <option>Legal Heirs</option>
              <option>Will Information</option>
              <option>Guardian Details</option>
            </select>
          </Field>
          <Field label="Nominee / Heir Name" required error={errors.nomineeName}>
            <input name="nomineeName" required className={inputErrorBorder(errors.nomineeName, inputClass)} value={form.nomineeName} onChange={(e) => {
              setForm({ ...form, nomineeName: e.target.value });
              if (errors.nomineeName) setErrors({ ...errors, nomineeName: validateName(e.target.value, { required: true, label: 'Nominee / Heir Name' }) });
            }} onBlur={() => setErrors({ ...errors, nomineeName: validateName(form.nomineeName, { required: true, label: 'Nominee / Heir Name' }) })} />
          </Field>
          <Field label="Relationship">
            <select className={inputClass} value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })}>
              {RELATIONSHIP_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Share %" error={errors.sharePercentage}>
            <input name="sharePercentage" type="number" min="1" max="100" className={inputErrorBorder(errors.sharePercentage, inputClass)} value={form.sharePercentage} onChange={(e) => {
              setForm({ ...form, sharePercentage: e.target.value });
              if (errors.sharePercentage) setErrors({ ...errors, sharePercentage: validateNumber(e.target.value, { required: true, min: 1, max: 100, label: 'Share %' }) });
            }} />
          </Field>
          <Field label="Guardian Name (for Minor)">
            <input className={inputClass} value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Linked Assets / Policies" required error={errors.linkedAsset}>
              <input name="linkedAsset" required className={inputErrorBorder(errors.linkedAsset, inputClass)} value={form.linkedAsset} onChange={(e) => {
                setForm({ ...form, linkedAsset: e.target.value });
                if (errors.linkedAsset) setErrors({ ...errors, linkedAsset: validateRequired(e.target.value, 'Linked Assets / Policies') });
              }} onBlur={() => setErrors({ ...errors, linkedAsset: validateRequired(form.linkedAsset, 'Linked Assets / Policies') })} />
            </Field>
          </div>
          <Field label="Will Status">
            <select className={inputClass} value={form.willStatus} onChange={(e) => setForm({ ...form, willStatus: e.target.value })}>
              <option>Registered</option>
              <option>Draft Pending</option>
              <option>Not Registered</option>
            </select>
          </Field>
          <Field label="Will Storage Location">
            <input className={inputClass} value={form.willLocation} onChange={(e) => setForm({ ...form, willLocation: e.target.value })} />
          </Field>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete legal/nominee entry?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteCollectionItem('legalNominees', deleteTarget.id, 'Legal Record');
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
