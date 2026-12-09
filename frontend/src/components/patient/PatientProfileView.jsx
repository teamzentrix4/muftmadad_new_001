'use client';

import React, { useState, useRef } from 'react';
import {
  User,
  HeartPulse,
  Settings,
  Save,
  ShieldCheck,
  Lock,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  cardClass,
  inputClass,
  primaryBtn,
  BLOOD_GROUPS,
} from './patientPortalUtils';
import FieldError from '@/components/ui/FieldError';
import {
  validateName,
  validateMobile,
  validateEmail,
  validateDob,
  validatePincode,
  validatePassword,
  validateConfirmPassword,
  sanitizePhoneInput,
  focusFirstInvalidField,
  inputErrorBorder,
} from '@/lib/form-validation';

export default function PatientProfileView({ user, profile, onSaveProfile, notify }) {
  const [subTab, setSubTab] = useState('personal');
  const [form, setForm] = useState(profile);
  const [profileErrors, setProfileErrors] = useState({});
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [showPwd, setShowPwd] = useState({ current: false, next: false, confirm: false });
  const profileFormRef = useRef(null);
  const pwdFormRef = useRef(null);

  const validateProfileField = (field, data = form) => {
    switch (field) {
      case 'fullName':
        return validateName(data.fullName, { required: true, label: 'Full Name' });
      case 'dob':
        return validateDob(data.dob, { required: false, allowFuture: false, label: 'Date of Birth' });
      case 'mobile':
        return validateMobile(data.mobile, { required: false, label: 'Mobile number' });
      case 'email':
        return validateEmail(data.email, { required: false, label: 'Email address' });
      case 'pincode':
        return validatePincode(data.pincode, { required: false, label: 'PIN code' });
      case 'emergencyContact':
        return validateMobile(data.emergencyContact, { required: false, label: 'Emergency contact number' });
      default:
        return '';
    }
  };

  const handleFieldChange = (field, rawValue) => {
    let val = rawValue;
    if (field === 'mobile' || field === 'emergencyContact') {
      val = sanitizePhoneInput(rawValue, { allowInternational: false });
    } else if (field === 'pincode') {
      val = String(rawValue || '').replace(/\D/g, '').slice(0, 6);
    }
    const next = { ...form, [field]: val };
    setForm(next);
    if (profileErrors[field]) {
      setProfileErrors((prev) => ({ ...prev, [field]: validateProfileField(field, next) }));
    }
  };

  const handleFieldBlur = (field) => {
    setProfileErrors((prev) => ({ ...prev, [field]: validateProfileField(field) }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    const nextErrors = {
      fullName: validateProfileField('fullName'),
      dob: validateProfileField('dob'),
      mobile: validateProfileField('mobile'),
      email: validateProfileField('email'),
      pincode: validateProfileField('pincode'),
      emergencyContact: validateProfileField('emergencyContact'),
    };
    const filtered = Object.fromEntries(Object.entries(nextErrors).filter(([, v]) => Boolean(v)));
    setProfileErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      if (filtered.fullName || filtered.dob || filtered.mobile || filtered.email || filtered.pincode) {
        setSubTab('personal');
      } else if (filtered.emergencyContact) {
        setSubTab('medical');
      }
      setTimeout(() => focusFirstInvalidField(filtered, profileFormRef.current), 30);
      return;
    }
    onSaveProfile(form);
    notify('Health profile updated! It will auto-fill future bookings.');
  };

  const validatePwdField = (field, data = passwordForm) => {
    if (field === 'currentPassword') {
      return data.currentPassword ? '' : 'Current password is required.';
    }
    if (field === 'newPassword') {
      return validatePassword(data.newPassword, { required: true, requireComplexity: true, label: 'New password' });
    }
    if (field === 'confirmPassword') {
      return validateConfirmPassword(data.newPassword, data.confirmPassword, { required: true });
    }
    return '';
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    const errs = {
      currentPassword: validatePwdField('currentPassword'),
      newPassword: validatePwdField('newPassword'),
      confirmPassword: validatePwdField('confirmPassword'),
    };
    const filtered = Object.fromEntries(Object.entries(errs).filter(([, v]) => Boolean(v)));
    setPasswordErrors(filtered);
    if (Object.keys(filtered).length > 0) {
      focusFirstInvalidField(filtered, pwdFormRef.current);
      return;
    }
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setPasswordErrors({});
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
        <form ref={profileFormRef} noValidate onSubmit={handleSave} className={cardClass + ' space-y-5'}>
          {subTab === 'personal' && (
            <>
              <h3 className="text-lg font-bold text-slate-900">Personal Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Full Name *</label>
                  <input
                    name="fullName"
                    required
                    className={inputErrorBorder(profileErrors.fullName, inputClass)}
                    value={form.fullName}
                    onChange={(e) => handleFieldChange('fullName', e.target.value)}
                    onBlur={() => handleFieldBlur('fullName')}
                  />
                  <FieldError error={profileErrors.fullName} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Date of Birth</label>
                  <input
                    name="dob"
                    type="date"
                    max={new Date().toISOString().split('T')[0]}
                    className={inputErrorBorder(profileErrors.dob, inputClass)}
                    value={form.dob}
                    onChange={(e) => handleFieldChange('dob', e.target.value)}
                    onBlur={() => handleFieldBlur('dob')}
                  />
                  <FieldError error={profileErrors.dob} />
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
                    name="mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className={inputErrorBorder(profileErrors.mobile, inputClass)}
                    value={form.mobile}
                    onChange={(e) => handleFieldChange('mobile', e.target.value)}
                    onBlur={() => handleFieldBlur('mobile')}
                  />
                  <FieldError error={profileErrors.mobile} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-slate-500">Email Address</label>
                  <input
                    name="email"
                    type="email"
                    className={inputErrorBorder(profileErrors.email, inputClass)}
                    value={form.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    onBlur={() => handleFieldBlur('email')}
                  />
                  <FieldError error={profileErrors.email} />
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
                    name="pincode"
                    inputMode="numeric"
                    maxLength={6}
                    className={inputErrorBorder(profileErrors.pincode, inputClass)}
                    value={form.pincode}
                    onChange={(e) => handleFieldChange('pincode', e.target.value)}
                    onBlur={() => handleFieldBlur('pincode')}
                  />
                  <FieldError error={profileErrors.pincode} />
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
                    name="emergencyContact"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className={inputErrorBorder(profileErrors.emergencyContact, inputClass)}
                    placeholder="10-digit emergency mobile"
                    value={form.emergencyContact}
                    onChange={(e) => handleFieldChange('emergencyContact', e.target.value)}
                    onBlur={() => handleFieldBlur('emergencyContact')}
                  />
                  <FieldError error={profileErrors.emergencyContact} />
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
          <form ref={pwdFormRef} noValidate onSubmit={handlePasswordSubmit} className={cardClass + ' space-y-4'}>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-blue-600" /> Change Password
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-slate-500">Current Password *</label>
                <div className="relative">
                  <input
                    name="currentPassword"
                    type={showPwd.current ? 'text' : 'password'}
                    className={inputErrorBorder(passwordErrors.currentPassword, inputClass + ' pr-10')}
                    value={passwordForm.currentPassword}
                    onChange={(e) => {
                      const next = { ...passwordForm, currentPassword: e.target.value };
                      setPasswordForm(next);
                      if (passwordErrors.currentPassword) setPasswordErrors((p) => ({ ...p, currentPassword: validatePwdField('currentPassword', next) }));
                    }}
                    onBlur={() => setPasswordErrors((p) => ({ ...p, currentPassword: validatePwdField('currentPassword') }))}
                  />
                  <button
                    type="button"
                    aria-label={showPwd.current ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPwd((s) => ({ ...s, current: !s.current }))}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPwd.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <FieldError error={passwordErrors.currentPassword} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-slate-500">New Password *</label>
                <div className="relative">
                  <input
                    name="newPassword"
                    type={showPwd.next ? 'text' : 'password'}
                    className={inputErrorBorder(passwordErrors.newPassword, inputClass + ' pr-10')}
                    value={passwordForm.newPassword}
                    onChange={(e) => {
                      const next = { ...passwordForm, newPassword: e.target.value };
                      setPasswordForm(next);
                      if (passwordErrors.newPassword) setPasswordErrors((p) => ({ ...p, newPassword: validatePwdField('newPassword', next) }));
                      if (passwordErrors.confirmPassword && next.confirmPassword) setPasswordErrors((p) => ({ ...p, confirmPassword: validatePwdField('confirmPassword', next) }));
                    }}
                    onBlur={() => setPasswordErrors((p) => ({ ...p, newPassword: validatePwdField('newPassword') }))}
                  />
                  <button
                    type="button"
                    aria-label={showPwd.next ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPwd((s) => ({ ...s, next: !s.next }))}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPwd.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <FieldError error={passwordErrors.newPassword} />
                <p className="text-[11px] text-slate-400">Min 8 characters with uppercase, lowercase, number, and special character.</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-slate-500">Confirm New Password *</label>
                <div className="relative">
                  <input
                    name="confirmPassword"
                    type={showPwd.confirm ? 'text' : 'password'}
                    className={inputErrorBorder(passwordErrors.confirmPassword, inputClass + ' pr-10')}
                    value={passwordForm.confirmPassword}
                    onChange={(e) => {
                      const next = { ...passwordForm, confirmPassword: e.target.value };
                      setPasswordForm(next);
                      if (passwordErrors.confirmPassword) setPasswordErrors((p) => ({ ...p, confirmPassword: validatePwdField('confirmPassword', next) }));
                    }}
                    onBlur={() => setPasswordErrors((p) => ({ ...p, confirmPassword: validatePwdField('confirmPassword') }))}
                  />
                  <button
                    type="button"
                    aria-label={showPwd.confirm ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPwd((s) => ({ ...s, confirm: !s.confirm }))}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPwd.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <FieldError error={passwordErrors.confirmPassword} />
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
