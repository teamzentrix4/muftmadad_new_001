'use client';

import React, { useState } from 'react';
import {
  User,
  HeartPulse,
  Settings,
  Save,
  ShieldCheck,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import {
  cardClass,
  inputClass,
  primaryBtn,
  BLOOD_GROUPS,
  isValidPhone,
  isValidEmail,
  isValidPin,
} from './patientPortalUtils';

export default function PatientProfileView({ user, profile, onSaveProfile, notify }) {
  const [subTab, setSubTab] = useState('personal');
  const [form, setForm] = useState(profile);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.fullName?.trim()) {
      notify('Full Name is required.', 'error');
      return;
    }
    if (form.mobile && !isValidPhone(form.mobile)) {
      notify('Enter a valid 10-digit mobile number.', 'error');
      return;
    }
    if (!isValidEmail(form.email)) {
      notify('Enter a valid email address.', 'error');
      return;
    }
    if (form.pincode && !isValidPin(form.pincode)) {
      notify('PIN code must be 6 digits.', 'error');
      return;
    }
    onSaveProfile(form);
    notify('Health profile updated! It will auto-fill future bookings.');
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword || passwordForm.newPassword.length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      notify('New password and confirmation do not match.', 'error');
      return;
    }
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    notify('Password change request noted. Contact support if your account requires OTP reset.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className={cardClass + ' space-y-5'}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-xl font-bold text-white shadow-sm">
              {(form.fullName || user?.name || 'P').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">My Health Profile</h2>
              <p className="text-xs text-slate-500">
                Saved details automatically populate your diagnostic test bookings so you never re-enter them.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Auto-Fill Active
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ['personal', 'Personal Information', User],
            ['medical', 'Medical Information', HeartPulse],
            ['settings', 'Account & Privacy Settings', Settings],
          ].map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                subTab === key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Personal & Medical Tabs */}
      {subTab !== 'settings' ? (
        <form onSubmit={handleSave} className={cardClass + ' space-y-5'}>
          {subTab === 'personal' && (
            <>
              <h3 className="text-lg font-bold text-slate-900">Personal Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Full Name *</label>
                  <input
                    required
                    className={inputClass}
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Date of Birth</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={form.dob}
                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Gender</label>
                  <select
                    className={inputClass}
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Blood Group</label>
                  <select
                    className={inputClass}
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                  >
                    <option value="">Select blood group</option>
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Mobile Number</label>
                  <input
                    type="tel"
                    className={inputClass}
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Email Address</label>
                  <input
                    type="email"
                    className={inputClass}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">House / Flat No.</label>
                  <input
                    className={inputClass}
                    value={form.houseNo}
                    onChange={(e) => setForm({ ...form, houseNo: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Street / Locality</label>
                  <input
                    className={inputClass}
                    value={form.street}
                    onChange={(e) => setForm({ ...form, street: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">City</label>
                  <input
                    className={inputClass}
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">PIN Code</label>
                  <input
                    maxLength={6}
                    className={inputClass}
                    value={form.pincode}
                    onChange={(e) =>
                      setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })
                    }
                  />
                </div>
              </div>
            </>
          )}

          {subTab === 'medical' && (
            <>
              <h3 className="text-lg font-bold text-slate-900">Medical Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Existing Diseases</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Diabetes, Hypertension"
                    value={form.existingDiseases}
                    onChange={(e) => setForm({ ...form, existingDiseases: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Allergies</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Penicillin, Peanuts"
                    value={form.allergies}
                    onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Current Medicines</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Metformin 500mg"
                    value={form.currentMedicines}
                    onChange={(e) => setForm({ ...form, currentMedicines: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Previous Surgeries</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Appendectomy (2018)"
                    value={form.previousSurgeries}
                    onChange={(e) => setForm({ ...form, previousSurgeries: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Emergency Contact Number</label>
                  <input
                    type="tel"
                    className={inputClass}
                    placeholder="10-digit emergency mobile"
                    value={form.emergencyContact}
                    onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Medical History Notes</label>
                  <textarea
                    rows={3}
                    className={inputClass}
                    placeholder="Any long-term conditions or clinical history notes..."
                    value={form.medicalHistory}
                    onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })}
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button type="submit" className={primaryBtn}>
              <Save className="w-4 h-4" /> Save Profile Changes
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Privacy & Contact Preferences */}
          <form onSubmit={handleSave} className={cardClass + ' space-y-4'}>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" /> Privacy &amp; Notification Settings
            </h3>
            {[
              ['smsNotifications', 'Receive SMS updates for collector arrival & sample tracking'],
              ['whatsappReports', 'Notify me when digital PDF reports are ready'],
              ['shareHistoryWithLab', 'Pre-fill my saved medical conditions & allergies during bookings'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                  className="h-4 w-4 rounded text-blue-600"
                />
              </label>
            ))}
            <button type="submit" className={primaryBtn + ' w-full'}>
              <Save className="w-4 h-4" /> Save Privacy Preferences
            </button>
          </form>

          {/* Change Password */}
          <form onSubmit={handlePasswordSubmit} className={cardClass + ' space-y-4'}>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-blue-600" /> Change Password
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-slate-500">Current Password</label>
                <input
                  type="password"
                  className={inputClass}
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-slate-500">New Password (min 8 chars)</label>
                <input
                  type="password"
                  className={inputClass}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-slate-500">Confirm New Password</label>
                <input
                  type="password"
                  className={inputClass}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className={primaryBtn + ' w-full'}>
              Update Password
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
