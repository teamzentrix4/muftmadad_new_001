"use client";

import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  Activity,
  Building2,
  FlaskConical,
  Users,
  Search,
  RefreshCw,
  X,
  Clock,
  Shield,
  Smartphone,
  Mail,
  MapPin,
  Calendar,
  Globe
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function StaffLoginTracker({ setPage }) {
  const [data, setData] = useState([]);
  const [stats, setStats] = useState({
    totalToday: 0,
    hospitalToday: 0,
    labToday: 0,
    uniqueStaffToday: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [facilityFilter, setFacilityFilter] = useState("all"); // 'all' | 'hospital' | 'laboratory'
  const [error, setError] = useState(null);

  const fetchLoginLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const res = await axios.get(`${API}/admin-users/staff-logins`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          facility_type: facilityFilter !== "all" ? facilityFilter : undefined,
          search: search.trim() || undefined,
        },
        withCredentials: true,
      });

      if (res.data?.success) {
        setData(res.data.data || []);
        if (res.data.stats) {
          setStats(res.data.stats);
        }
      }
    } catch (err) {
      console.error("Error fetching staff login logs:", err);
      setError(err.response?.data?.message || "Failed to load staff login activity");
    } finally {
      setLoading(false);
    }
  }, [facilityFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLoginLogs();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchLoginLogs]);

  // Format relative time (e.g. "5 mins ago", "Today at 7:30 PM")
  const formatLoginTiming = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    let relative = "";
    if (diffMins < 1) relative = "Just now";
    else if (diffMins < 60) relative = `${diffMins} min${diffMins > 1 ? "s" : ""} ago`;
    else if (diffHours < 24) relative = `${diffHours} hr${diffHours > 1 ? "s" : ""} ago`;
    else {
      const diffDays = Math.floor(diffHours / 24);
      relative = `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    }

    const exact = date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    return { exact, relative };
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/20 rounded-2xl border border-blue-400/30">
              <Activity className="w-6 h-6 text-blue-400 animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Staff Live Login Tracker
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm mt-0.5">
                Real-time tracking of Hospital and Laboratory staff sign-ins across the network.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap relative z-10">
          <button
            onClick={fetchLoginLogs}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-semibold transition-all backdrop-blur-md"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Activity</span>
          </button>
          {setPage && (
            <button
              onClick={() => setPage("list-staff")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-blue-600/30 transition-all"
            >
              <Users className="w-4 h-4" />
              <span>Staff Directory →</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Logins Today</span>
            <div className="p-2 bg-blue-50 rounded-xl">
              <Activity className="w-4 h-4 text-blue-600" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">{stats.totalToday}</p>
          <p className="text-[11px] text-blue-600 font-medium mt-1">Total staff sign-ins today</p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Hospital Staff</span>
            <div className="p-2 bg-emerald-50 rounded-xl">
              <Building2 className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{stats.hospitalToday}</p>
          <p className="text-[11px] text-slate-400 font-medium mt-1">Hospital logins today</p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Diagnostic Lab Staff</span>
            <div className="p-2 bg-purple-50 rounded-xl">
              <FlaskConical className="w-4 h-4 text-purple-600" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">{stats.labToday}</p>
          <p className="text-[11px] text-slate-400 font-medium mt-1">Lab &amp; Collector logins</p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Active Staff Count</span>
            <div className="p-2 bg-indigo-50 rounded-xl">
              <Users className="w-4 h-4 text-indigo-600" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{stats.uniqueStaffToday}</p>
          <p className="text-[11px] text-slate-400 font-medium mt-1">Distinct users logged in</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Facility Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl w-full sm:w-auto">
          {[
            { key: "all", label: "All Staff Logins", icon: Activity },
            { key: "hospital", label: "🏥 Hospital Staff", icon: Building2 },
            { key: "laboratory", label: "🧪 Lab Staff", icon: FlaskConical },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFacilityFilter(tab.key)}
              className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                facilityFilter === tab.key
                  ? "bg-white text-blue-600 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff name, facility, post..."
            className="w-full pl-9 pr-8 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/60"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Login Activity Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
        {error ? (
          <div className="p-8 text-center text-rose-600 text-sm">
            <p className="font-semibold">{error}</p>
            <button
              onClick={fetchLoginLogs}
              className="mt-3 px-4 py-1.5 bg-rose-50 text-rose-700 rounded-lg text-xs font-bold border border-rose-200"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <RefreshCw className="w-7 h-7 animate-spin mb-3 text-blue-600" />
            <p className="text-sm font-medium text-slate-600">Loading staff login records...</p>
          </div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 text-center px-4">
            <div className="p-4 bg-slate-50 rounded-full mb-3">
              <Activity className="w-8 h-8 text-slate-300" />
            </div>
            <p className="font-semibold text-slate-700 text-base">No login records found</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              {search || facilityFilter !== "all"
                ? "Try adjusting your search query or facility filter to view logs."
                : "Staff sign-ins will automatically appear here as hospital & lab team members log in."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Staff Member</th>
                  <th className="py-3.5 px-4">Facility &amp; Type</th>
                  <th className="py-3.5 px-4">Post / Role</th>
                  <th className="py-3.5 px-4">Login Timing</th>
                  <th className="py-3.5 px-4 text-right">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((log) => {
                  const isHospital = (log.facility_type || "").toLowerCase() === "hospital";
                  const isLab = ["laboratory", "lab", "collector"].includes((log.facility_type || "").toLowerCase());
                  const timing = formatLoginTiming(log.login_time);

                  // Extract initials
                  const initials = (log.staff_name || "S")
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors group">
                      {/* Staff Member */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-xs ${
                              isHospital
                                ? "bg-emerald-100 text-emerald-800"
                                : isLab
                                ? "bg-purple-100 text-purple-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {log.staff_name || "Staff Member"}
                            </p>
                            <div className="flex items-center gap-2 text-slate-500 text-xs mt-0.5">
                              {log.staff_phone && (
                                <span className="flex items-center gap-1">
                                  <Smartphone className="w-3 h-3 text-slate-400" />
                                  <span>{log.staff_phone}</span>
                                </span>
                              )}
                              {log.staff_email && !log.staff_email.includes("@staff.muftmadad.com") && (
                                <span className="hidden md:flex items-center gap-1 text-slate-400">
                                  • {log.staff_email}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Facility */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            {isHospital ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <Building2 className="w-3 h-3" />
                                Hospital Staff
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                <FlaskConical className="w-3 h-3" />
                                Lab Staff
                              </span>
                            )}
                          </div>
                          <span className="font-medium text-slate-800 text-xs">
                            {log.facility_name || "—"}
                          </span>
                        </div>
                      </td>

                      {/* Post / Designation */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {log.post && log.post !== "-" ? log.post : "Staff Member"}
                        </span>
                      </td>

                      {/* Login Timing */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-blue-500" />
                            {timing.relative}
                          </span>
                          <span className="text-[11px] text-slate-400 mt-0.5">
                            {timing.exact}
                          </span>
                        </div>
                      </td>

                      {/* IP Address */}
                      <td className="py-3.5 px-4 text-right">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-mono bg-slate-50 px-2 py-1 rounded-md border border-slate-200/60">
                          <Globe className="w-3 h-3 text-slate-400" />
                          {log.ip_address || "127.0.0.1"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
