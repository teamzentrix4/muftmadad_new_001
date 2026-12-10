'use client';

import React, { useMemo, useState } from 'react';
import {
  FileText,
  Download,
  Eye,
  Search,
  CheckCircle2,
  Clock,
  FlaskConical,
} from 'lucide-react';
import { title } from '@/lib/lab-api';
import {
  cardClass,
  inputClass,
  primaryBtn,
  secondaryBtn,
  formatDateOnly,
  getStatusBadgeStyle,
} from './patientPortalUtils';

export default function PatientReportsView({
  bookings,
  onViewReport,
  onDownloadReport,
  onNavigate,
}) {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [patientFilter, setPatientFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const reportCandidates = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled'),
    [bookings]
  );

  const uniquePatients = useMemo(
    () => Array.from(new Set(reportCandidates.map((b) => b.patient_name).filter(Boolean))),
    [reportCandidates]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reportCandidates.filter((b) => {
      const testNames = (b.items || []).map((i) => i.name).join(' ');
      const kinds = (b.items || []).map((i) => i.kind || 'test');
      const reportStatus = b.has_report && b.status === 'report_ready' ? 'ready' : 'pending';

      const matchSearch =
        !q ||
        `${testNames} ${b.id} ${b.patient_name} ${b.laboratory_name || ''}`.toLowerCase().includes(q);
      const matchDate =
        !dateFilter || new Date(b.collection_at).toISOString().slice(0, 10) === dateFilter;
      const matchCat = categoryFilter === 'all' || kinds.includes(categoryFilter);
      const matchPatient = patientFilter === 'all' || b.patient_name === patientFilter;
      const matchStatus = statusFilter === 'all' || reportStatus === statusFilter;

      return matchSearch && matchDate && matchCat && matchPatient && matchStatus;
    });
  }, [reportCandidates, search, dateFilter, categoryFilter, patientFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div className={cardClass + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">My Medical Reports</h2>
            <p className="text-sm text-slate-500">
              Securely view and download NABL-verified diagnostic PDF reports.
            </p>
          </div>
          <button type="button" onClick={() => onNavigate('book')} className={primaryBtn}>
            <FlaskConical className="w-4 h-4" /> Book New Test
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            <input
              className={`${inputClass} pl-9`}
              placeholder="Search test, report ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <input
            type="date"
            aria-label="Filter by date"
            className={inputClass}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          <select
            aria-label="Filter by test category"
            className={inputClass}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            <option value="test">Individual Tests</option>
            <option value="package">Health Packages</option>
          </select>
          <select
            aria-label="Filter by patient name"
            className={inputClass}
            value={patientFilter}
            onChange={(e) => setPatientFilter(e.target.value)}
          >
            <option value="all">All Patients</option>
            {uniquePatients.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by report status"
            className={inputClass}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Report Statuses</option>
            <option value="ready">Report Ready</option>
            <option value="pending">In Processing / Pending</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <FileText className="w-10 h-10 text-blue-500 mx-auto" />
          <p className="font-bold text-slate-800">No medical reports found</p>
          <p className="text-xs text-slate-500">
            Reports appear here once your diagnostic sample has been tested and verified.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-4">Test Name &amp; Report ID</th>
                <th className="p-4">Patient Name</th>
                <th className="p-4">Test Date</th>
                <th className="p-4">Diagnostic Lab</th>
                <th className="p-4">Report Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => {
                const isReady = b.has_report && b.status === 'report_ready';
                return (
                  <tr key={b.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-slate-900">
                        {b.items?.map((i) => i.name).join(', ') || 'Diagnostic Report'}
                      </p>
                      <p className="font-mono text-xs text-blue-700 mt-0.5">
                        REP-{String(b.id).slice(0, 8).toUpperCase()}
                      </p>
                    </td>
                    <td className="p-4 font-semibold text-slate-800">{b.patient_name}</td>
                    <td className="p-4 text-xs text-slate-600">
                      {formatDateOnly(b.report_uploaded_at || b.collection_at)}
                    </td>
                    <td className="p-4 text-xs text-slate-600">
                      {b.laboratory_name || 'Partner Diagnostic Lab'}
                    </td>
                    <td className="p-4">
                      {isReady ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                        </span>
                      ) : (
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(b.status)}`}>
                          <Clock className="w-3.5 h-3.5" /> {title(b.status)}
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right whitespace-nowrap space-x-2">
                      {isReady ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onViewReport(b)}
                            className={secondaryBtn + ' py-1.5 px-3 text-xs'}
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" /> View
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadReport(b)}
                            className={primaryBtn + ' py-1.5 px-3 text-xs'}
                          >
                            <Download className="w-3.5 h-3.5" /> Download
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">Awaiting upload</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
