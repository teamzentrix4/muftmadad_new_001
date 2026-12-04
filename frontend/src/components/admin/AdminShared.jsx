'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Search,
  Plus,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Eye,
  RefreshCw,
} from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL;
const grad = 'linear-gradient(90deg,#2563eb,#10b981)';

/* ─── Badge ──────────────────────────────────────────────────────────────────*/
export function Badge({ active }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
        active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-500'
      }`}
    >
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

/* ─── Toast ──────────────────────────────────────────────────────────────────*/
export function Toast({ msg, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex items-center gap-3 px-4 sm:px-5 py-3 sm:py-4 rounded-xl shadow-xl text-white font-medium text-sm max-w-xs sm:max-w-sm ${
        type === 'success' ? 'bg-green-500' : 'bg-red-500'
      }`}
    >
      {type === 'success' ? (
        <CheckCircle2 className="w-5 h-5 shrink-0" />
      ) : (
        <AlertCircle className="w-5 h-5 shrink-0" />
      )}
      <span className="flex-1">{msg}</span>
      <button onClick={onClose}>
        <X className="w-4 h-4 ml-2" />
      </button>
    </div>
  );
}

/* ─── Confirm Modal ──────────────────────────────────────────────────────────*/
export function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-2xl max-w-sm w-full mx-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
            <Trash2 className="w-7 h-7 text-red-500" />
          </div>
          <p className="text-gray-800 font-semibold text-lg">{message}</p>
          <p className="text-gray-500 text-sm">This action cannot be undone.</p>
          <div className="flex gap-3 w-full mt-2">
            <button
              onClick={onCancel}
              className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-3 rounded-xl bg-red-500 text-white font-medium hover:bg-red-600"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Edit Drawer ────────────────────────────────────────────────────────────*/
export function EditDrawer({ title, item, fields, onSave, onClose, loading }) {
  const [form, setForm] = useState(() => {
    const init = {};
    fields.forEach((f) => {
      const v = item[f.key];
      init[f.key] = Array.isArray(v) ? v.join(', ') : (v ?? '');
    });
    return init;
  });

  const handleSave = () => {
    const payload = {};
    fields.forEach((f) => {
      if (f.isArray) {
        payload[f.key] = String(form[f.key])
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (f.type === 'number') {
        payload[f.key] = form[f.key] === '' ? null : Number(form[f.key]);
      } else if (f.type === 'checkbox') {
        payload[f.key] = Boolean(form[f.key]);
      } else {
        payload[f.key] = form[f.key];
      }
    });
    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        <div className="p-6 border-b flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                {f.label}
              </label>
              {f.type === 'textarea' ? (
                <textarea
                  rows={3}
                  className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-gray-800"
                  value={form[f.key] ?? ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [f.key]: e.target.value }))
                  }
                />
              ) : f.type === 'checkbox' ? (
                <label className="flex items-center gap-2 cursor-pointer mt-1">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                    checked={Boolean(form[f.key])}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, [f.key]: e.target.checked }))
                    }
                  />
                  <span className="text-sm text-gray-700">Active</span>
                </label>
              ) : (
                <input
                  type={f.type || 'text'}
                  className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-gray-800"
                  value={form[f.key] ?? ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [f.key]: e.target.value }))
                  }
                />
              )}
            </div>
          ))}
        </div>

        <div className="p-6 border-t flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border font-medium text-gray-600 hover:bg-gray-50 text-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Generic List Page ──────────────────────────────────────────────────────*/
export function ListPage({
  title,
  fetchUrl,
  deleteUrl,
  updateUrl,
  idField,
  columns,
  renderRow,
  addKey,
  setPage,
  viewUrl,
  editFields,
  entityName,
}) {
  const router = useRouter();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(fetchUrl, { withCredentials: true });
      const result = res.data?.data ?? res.data;
      setData(Array.isArray(result) ? result : []);
    } catch {
      setToast({ msg: 'Failed to load data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [fetchUrl]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = async () => {
    try {
      await axios.delete(`${deleteUrl}/${deleteTarget[idField]}`, {
        withCredentials: true,
      });
      setToast({ msg: 'Deleted successfully!', type: 'success' });
      setData((prev) =>
        prev.filter((d) => d[idField] !== deleteTarget[idField]),
      );
    } catch {
      setToast({ msg: 'Delete failed.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleEdit = async (payload) => {
    if (!updateUrl || !editTarget) return;
    setEditLoading(true);
    try {
      const res = await axios.put(
        `${updateUrl}/${editTarget[idField]}`,
        payload,
        { withCredentials: true },
      );
      const updated = res.data?.data || res.data;
      setData((prev) =>
        prev.map((d) =>
          d[idField] === editTarget[idField] ? { ...d, ...updated } : d,
        ),
      );
      setToast({ msg: 'Updated successfully!', type: 'success' });
      setEditTarget(null);
    } catch (err) {
      setToast({
        msg: err.response?.data?.message || 'Update failed.',
        type: 'error',
      });
    } finally {
      setEditLoading(false);
    }
  };

  const filtered = data.filter((item) =>
    Object.values(item).some((v) =>
      String(v).toLowerCase().includes(search.toLowerCase()),
    ),
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {toast && (
        <Toast
          msg={toast.msg}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          message={`Are you sure you want to delete this ${entityName || 'item'}?`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {editTarget && editFields && (
        <EditDrawer
          title={`Edit ${entityName || 'Item'}`}
          item={editTarget}
          fields={editFields}
          onSave={handleEdit}
          onClose={() => setEditTarget(null)}
          loading={editLoading}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
          <p className="text-gray-500 text-sm mt-1">
            Total {data.length} records found
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 transition"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {addKey && (
            <button
              onClick={() => setPage(addKey)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium text-sm shadow-md hover:shadow-lg transition"
              style={{ background: grad }}
            >
              <Plus className="w-4 h-4" />
              <span>Add New</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search records..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm outline-none focus:border-blue-500 transition"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                {columns.map((col) => (
                  <th key={col.key} className="py-3.5 px-4">
                    {col.label}
                  </th>
                ))}
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="py-12 text-center text-gray-400"
                  >
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                    Loading records...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="py-12 text-center text-gray-400"
                  >
                    No records found
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item[idField]}
                    className="hover:bg-gray-50/80 transition"
                  >
                    {renderRow(item)}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {viewUrl && (
                          <button
                            onClick={() => router.push(`${viewUrl}/${item[idField]}`)}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-blue-600 transition"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        {editFields && (
                          <button
                            onClick={() => setEditTarget(item)}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-green-600 transition"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {deleteUrl && (
                          <button
                            onClick={() => setDeleteTarget(item)}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-red-600 transition"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
