"use client";

import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  Bell,
  Shield,
  Search,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Key,
  Copy,
  Eye,
  EyeOff,
  Clock,
  Phone,
  Mail,
  Building2,
  UserCheck,
  AlertTriangle,
  ExternalLink
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function StaffAlertsTracker({ setPage }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const res = await axios.get(`${API}/admin-users/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          unread_only: unreadOnly ? "true" : undefined,
          limit: 100
        },
        withCredentials: true
      });

      if (res.data?.success) {
        setNotifications(res.data.data || []);
        setUnreadCount(res.data.unread_count || 0);
      }
    } catch (err) {
      console.error("Error fetching admin notifications:", err);
      showToast(err.response?.data?.message || "Failed to load notifications", "error");
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotifications();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchNotifications]);

  const markAsRead = async (id) => {
    try {
      const token = localStorage.getItem("authToken");
      await axios.patch(
        `${API}/admin-users/notifications/${id}/read`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true
        }
      );
      setNotifications(prev =>
        prev.map(item => (item.id === id ? { ...item, is_read: true } : item))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      showToast("Alert marked as read");
    } catch (err) {
      showToast("Failed to mark alert as read", "error");
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem("authToken");
      await axios.patch(
        `${API}/admin-users/notifications/read-all`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true
        }
      );
      setNotifications(prev => prev.map(item => ({ ...item, is_read: true })));
      setUnreadCount(0);
      showToast("All alerts marked as read");
    } catch (err) {
      showToast("Failed to mark all as read", "error");
    }
  };

  const deleteNotification = async (id) => {
    try {
      const token = localStorage.getItem("authToken");
      await axios.delete(`${API}/admin-users/notifications/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true
      });
      setNotifications(prev => prev.filter(item => item.id !== id));
      showToast("Alert removed");
    } catch (err) {
      showToast("Failed to delete alert", "error");
    }
  };

  const togglePassword = (id) => {
    setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyPassword = (pwd, id) => {
    navigator.clipboard.writeText(pwd);
    setCopiedId(`pwd_${id}`);
    showToast("Password copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyFullDetails = (item) => {
    const text = `MuftMadad Staff Updated Credentials:
━━━━━━━━━━━━━━━━━━━━
Name: ${item.staff_name || 'Staff Member'}
Designation / Post: ${item.post || '-'}
Phone / Login ID: ${item.staff_phone || '-'}
New Password: ${item.new_password || '-'}
Facility: ${item.facility_name || item.department || 'MuftMadad Network'}
Changed At: ${new Date(item.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
━━━━━━━━━━━━━━━━━━━━`;
    navigator.clipboard.writeText(text);
    setCopiedId(`full_${item.id}`);
    showToast(`Full credentials copied for ${item.staff_name}!`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Format relative timestamp
  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? "s" : ""} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "Yesterday";
    return `${diffDays} days ago`;
  };

  // Filtered items
  const filtered = notifications.filter(item => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (item.staff_name && item.staff_name.toLowerCase().includes(q)) ||
      (item.staff_phone && item.staff_phone.includes(q)) ||
      (item.staff_email && item.staff_email.toLowerCase().includes(q)) ||
      (item.post && item.post.toLowerCase().includes(q)) ||
      (item.facility_name && item.facility_name.toLowerCase().includes(q))
    );
  });

  const todayCount = notifications.filter(n => {
    const d = new Date(n.created_at);
    const now = new Date();
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  }).length;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl text-white text-sm font-medium flex items-center gap-2.5 transition-all ${
            toast.type === "error" ? "bg-rose-600" : "bg-emerald-600"
          }`}
        >
          {toast.type === "error" ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/20">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                Staff Password &amp; Activity Alerts
              </h1>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-500 text-white animate-pulse">
                  {unreadCount} NEW
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Live audit trail of staff password resets, auto-synchronized credentials, and account activity
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200/70 transition-colors flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Mark All Read
            </button>
          )}
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            title="Refresh alerts"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-purple-600" : ""}`} />
          </button>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Alerts</p>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-2">{notifications.length}</p>
          <p className="text-[11px] text-slate-400 mt-1">Total recorded security events</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Unread Alerts</p>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-rose-600 mt-2">{unreadCount}</p>
          <p className="text-[11px] text-slate-400 mt-1">Pending admin review</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today&apos;s Resets</p>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-blue-600 mt-2">{todayCount}</p>
          <p className="text-[11px] text-slate-400 mt-1">Password changes today</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Staff Sync</p>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-600 mt-2">100%</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">Auto-synced to staff view</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by staff name, phone, post…"
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setUnreadOnly(false)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              !unreadOnly
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All Alerts
          </button>
          <button
            onClick={() => setUnreadOnly(true)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              unreadOnly
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Unread Only
            {unreadCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${unreadOnly ? "bg-white text-purple-700" : "bg-purple-600 text-white"}`}>
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Notifications List */}
      {loading && notifications.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-400">
          <RefreshCw className="w-8 h-8 mx-auto mb-3 animate-spin text-purple-600" />
          <p className="text-sm font-medium text-slate-600">Loading alerts and notifications…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
            <CheckCircle2 className="w-7 h-7 text-emerald-500" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No alerts found</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            {unreadOnly
              ? "All notifications have been marked as read. You are all caught up!"
              : search
              ? "No alerts match your search query. Try clearing the filter."
              : "No password reset alerts recorded yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isPwdVisible = visiblePasswords[item.id];
            return (
              <div
                key={item.id}
                className={`relative bg-white rounded-2xl border transition-all p-5 sm:p-6 ${
                  !item.is_read
                    ? "border-purple-300 shadow-md ring-1 ring-purple-200 bg-purple-50/10"
                    : "border-slate-200/80 hover:border-slate-300 shadow-xs"
                }`}
              >
                {/* Left accent marker for unread */}
                {!item.is_read && (
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-purple-600 to-indigo-600 rounded-l-2xl" />
                )}

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Staff info & meta */}
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {!item.is_read && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-purple-600 text-white tracking-wider">
                          NEW
                        </span>
                      )}
                      <h3 className="text-base font-bold text-slate-900">
                        {item.staff_name || "Staff Member"}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/60">
                        {item.post || "Staff"}
                      </span>
                      {item.facility_name && (
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {item.facility_name}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.message}
                    </p>

                    {/* Quick contacts row */}
                    <div className="flex items-center gap-4 text-xs text-slate-500 pt-1 flex-wrap">
                      {item.staff_phone && (
                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-blue-500" />
                          <span>{item.staff_phone}</span>
                        </div>
                      )}
                      {item.staff_email && (
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.staff_email}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatTimeAgo(item.created_at)}</span>
                        <span className="text-[11px] text-slate-300">
                          ({new Date(item.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Password & Actions Box */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70 shrink-0">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Updated Password
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="font-mono text-sm font-bold tracking-wider px-2.5 py-1 rounded-md bg-white border border-slate-300 text-slate-800 select-all min-w-[120px] text-center">
                          {isPwdVisible ? (
                            <span className="text-rose-600">{item.new_password || "••••••••"}</span>
                          ) : (
                            <span className="text-slate-400">••••••••</span>
                          )}
                        </div>
                        <button
                          onClick={() => togglePassword(item.id)}
                          className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors"
                          title={isPwdVisible ? "Hide password" : "Show password"}
                        >
                          {isPwdVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => copyPassword(item.new_password, item.id)}
                          className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors"
                          title="Copy new password"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="h-full border-l border-slate-200 pl-3 flex sm:flex-col gap-1.5 justify-center w-full sm:w-auto">
                      <button
                        onClick={() => copyFullDetails(item)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors flex items-center justify-center gap-1.5"
                        title="Copy full credentials to share"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy All</span>
                      </button>

                      {!item.is_read ? (
                        <button
                          onClick={() => markAsRead(item.id)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Read</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => deleteNotification(item.id)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-200/60 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors flex items-center justify-center gap-1"
                          title="Dismiss notification"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Dismiss</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
