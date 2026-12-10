'use client';

import React, { useEffect } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
  FileText,
  Download,
  ShieldCheck,
  Search,
  Upload,
} from 'lucide-react';
import FieldError from '@/components/ui/FieldError';
import { validateFile } from '@/lib/form-validation';

export const grad = 'linear-gradient(90deg, #2563eb, #10b981)';
export const gradCard = 'linear-gradient(135deg, #2563eb, #0891b2 55%, #10b981)';
export const cardClass = 'rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm';
export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all';
export const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer';
export const secondaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all cursor-pointer';

export function StatusBadge({ status }) {
  const s = String(status || '').toLowerCase();
  let cls = 'bg-slate-100 text-slate-700';
  if (
    s.includes('active') ||
    s.includes('verified') ||
    s.includes('approved') ||
    s.includes('uploaded') ||
    s.includes('registered') ||
    s.includes('granted')
  ) {
    cls = 'bg-emerald-100 text-emerald-800';
  } else if (
    s.includes('pending') ||
    s.includes('review') ||
    s.includes('awaiting') ||
    s.includes('draft')
  ) {
    cls = 'bg-amber-100 text-amber-800';
  } else if (
    s.includes('reject') ||
    s.includes('block') ||
    s.includes('suspend') ||
    s.includes('expired') ||
    s.includes('death')
  ) {
    cls = 'bg-rose-100 text-rose-700';
  } else if (s.includes('medical') || s.includes('joint') || s.includes('hospital')) {
    cls = 'bg-blue-100 text-blue-800';
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status || 'Unknown'}
    </span>
  );
}

export function AvatarBadge({ name, photo, size = 'md' }) {
  const initials = String(name || 'M')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const sizeMap = {
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-20 h-20 text-xl',
  };

  if (photo) {
    return (
      <img
        src={photo}
        alt={name}
        className={`${sizeMap[size]} rounded-2xl object-cover border-2 border-white shadow-sm shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeMap[size]} rounded-2xl flex items-center justify-center font-bold text-white shadow-sm shrink-0`}
      style={{ background: gradCard }}
    >
      {initials || 'MM'}
    </div>
  );
}

export function FamilyToast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 3200);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;
  return (
    <div
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl px-5 py-3.5 text-sm font-semibold text-white shadow-xl ${
        toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
      }`}
    >
      {toast.type === 'error' ? (
        <AlertCircle className="w-5 h-5 shrink-0" />
      ) : (
        <CheckCircle2 className="w-5 h-5 shrink-0" />
      )}
      <span>{toast.msg}</span>
      <button type="button" onClick={onClose} className="ml-1 opacity-80 hover:opacity-100">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ConfirmDeleteModal({ open, title = 'Confirm Delete', message, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-full bg-rose-100 flex items-center justify-center">
            <Trash2 className="w-7 h-7 text-rose-600" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{message || 'This action cannot be undone.'}</p>
          <div className="flex gap-3 w-full mt-2">
            <button type="button" onClick={onCancel} className={`${secondaryBtn} flex-1`}>
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Modal({ open, title, subtitle, onClose, children, maxWidth = 'max-w-2xl' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4 shrink-0">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = FileText, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-10 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <Icon className="h-6 w-6" />
      </div>
      <h4 className="text-base font-bold text-slate-800">{title}</h4>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SearchFilterBar({ search, onSearch, placeholder = 'Search...', children, rightAction }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-[220px] flex-1">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className={`${inputClass} pl-10`}
        />
      </div>
      {children}
      {rightAction}
    </div>
  );
}

export function Field({ label, required, error, children }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      {children}
      <FieldError error={error} />
    </div>
  );
}

export function DeterministicQR({ value = 'MM-FAM-2026-0000', size = 136 }) {
  const grid = 15;
  const cells = [];
  let seed = 0;
  for (let i = 0; i < value.length; i++) {
    seed = (seed * 31 + value.charCodeAt(i)) % 999983;
  }

  const isFinder = (r, c) =>
    (r < 4 && c < 4) || (r < 4 && c >= grid - 4) || (r >= grid - 4 && c < 4);

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      let filled = false;
      if (isFinder(r, c)) {
        const lr = r >= grid - 4 ? r - (grid - 4) : r;
        const lc = c >= grid - 4 ? c - (grid - 4) : c;
        filled = lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2);
      } else {
        const hash = (seed + r * 37 + c * 73 + r * c * 13) % 11;
        filled = hash < 5;
      }
      if (filled) cells.push({ r, c });
    }
  }

  const cellSize = size / grid;
  return (
    <div className="inline-flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`QR Code for ${value}`}>
        <rect width={size} height={size} fill="#ffffff" rx="8" />
        {cells.map(({ r, c }, idx) => (
          <rect
            key={idx}
            x={c * cellSize + 0.5}
            y={r * cellSize + 0.5}
            width={cellSize - 1}
            height={cellSize - 1}
            rx={1.5}
            fill="#0f172a"
          />
        ))}
      </svg>
      <span className="mt-2 font-mono text-[11px] font-bold text-slate-700">{value}</span>
    </div>
  );
}

export function DocumentPreviewModal({ doc, onClose, onVerify }) {
  if (!doc) return null;
  return (
    <Modal
      open={Boolean(doc)}
      title={doc.title}
      subtitle={`${doc.category} · ${doc.memberName} · ${doc.fileName}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          <span>File: <strong>{doc.fileName}</strong> ({doc.fileSize || '1.1 MB'})</span>
          <span>Uploaded: <strong>{doc.uploadedAt}</strong></span>
          <StatusBadge status={doc.status} />
        </div>

        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-gradient-to-br from-blue-50/70 to-emerald-50/60 p-8 text-center">
          <FileText className="mx-auto h-14 w-14 text-blue-600" />
          <p className="mt-3 text-sm font-bold text-slate-800">{doc.title}</p>
          <p className="mt-1 text-xs text-slate-500">
            Secure MuftMadad Document Vault Preview ({doc.fileName})
          </p>
          {doc.previewUrl ? (
            <img
              src={doc.previewUrl}
              alt={doc.title}
              className="mx-auto mt-4 max-h-64 rounded-xl border border-slate-200 object-contain shadow-sm"
            />
          ) : (
            <div className="mx-auto mt-4 max-w-sm rounded-xl bg-white p-4 text-left text-xs text-slate-600 shadow-xs space-y-1">
              <p><strong>Document Holder:</strong> {doc.memberName}</p>
              <p><strong>Category:</strong> {doc.category}</p>
              <p><strong>Verification Status:</strong> {doc.status}</p>
              <p><strong>Vault Encryption:</strong> Protected (Demo Preview)</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {onVerify && doc.status !== 'Verified' && (
            <button type="button" onClick={() => onVerify(doc)} className={primaryBtn}>
              <ShieldCheck className="w-4 h-4" /> Mark Verified
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const blob = new Blob(
                [`MuftMadad Family Vault Document\nTitle: ${doc.title}\nMember: ${doc.memberName}\nCategory: ${doc.category}\nStatus: ${doc.status}`],
                { type: 'text/plain' }
              );
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${doc.fileName || 'document'}.txt`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
            className={secondaryBtn}
          >
            <Download className="w-4 h-4" /> Download Copy
          </button>
          <button type="button" onClick={onClose} className={secondaryBtn}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function FileUploadBox({ label = 'Upload File / Photo', accept = '*', onFileSelected, currentName, maxBytes = 5 * 1024 * 1024 }) {
  const [fileError, setFileError] = React.useState('');
  const allowedTypes = accept === 'image/*'
    ? ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    : accept && accept.includes('.pdf')
      ? ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
      : null;

  return (
    <div>
      <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed ${fileError ? 'border-red-500 bg-red-50/40' : 'border-blue-300 bg-blue-50/40'} px-4 py-3 text-sm hover:bg-blue-50 transition-colors`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <Upload className="h-4 w-4 text-blue-600 shrink-0" />
          <span className="truncate font-medium text-slate-700">
            {currentName || label}
          </span>
        </div>
        <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200 shrink-0">
          Browse
        </span>
        <input
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const fErr = validateFile(file, { required: false, allowedTypes, maxBytes, label: 'File' });
            if (fErr) {
              setFileError(fErr);
              return;
            }
            setFileError('');
            const sizeStr =
              file.size > 1024 * 1024
                ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                : `${Math.max(1, Math.round(file.size / 1024))} KB`;
            if (file.type.startsWith('image/')) {
              const reader = new FileReader();
              reader.onload = () => onFileSelected({ fileName: file.name, fileSize: sizeStr, dataUrl: reader.result });
              reader.readAsDataURL(file);
            } else {
              onFileSelected({ fileName: file.name, fileSize: sizeStr, dataUrl: '' });
            }
          }}
        />
      </label>
      <FieldError error={fileError} />
    </div>
  );
}
