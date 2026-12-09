"use client";

import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import FieldError from "@/components/ui/FieldError";
import {
  validateName,
  validateMobile,
  validateEmail,
  validatePassword,
  validateAge,
  validateDob,
  validateSelect,
  sanitizePhoneInput,
  focusFirstInvalidField,
  inputErrorBorder,
} from "@/lib/form-validation";
import {
  X,
  UserPlus,
  Shield,
  Building2,
  FlaskConical,
  Key,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  AlertCircle,
  Calendar,
  CreditCard,
  Phone,
  Mail,
  User
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function AddStaffModal({ isOpen, onClose, onStaffAdded }) {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    age: "",
    dob: "",
    aadhar_number: "",
    facility_type: "hospital",
    facility_id: "",
    facility_name: "",
    post: "Staff Nurse",
    department: "Hospital Care",
    password: "",
  });

  const [meta, setMeta] = useState({
    hospitals: [],
    laboratories: [],
    collectors: [],
  });
  const [metaLoading, setMetaLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [successCreds, setSuccessCreds] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const formRef = useRef(null);

  // Generate random strong password
  const generateRandomPassword = () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `Staff@${randomNum}`;
  };

  // Fetch facilities for dropdown
  useEffect(() => {
    if (!isOpen) return;

    // Reset initial password
    setFormData((prev) => ({
      ...prev,
      password: generateRandomPassword(),
    }));
    setSuccessCreds(null);
    setError(null);
    setCopied(false);

    const fetchMeta = async () => {
      setMetaLoading(true);
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
        const res = await axios.get(`${API}/admin-users/staff-meta`, {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        });
        if (res.data?.success) {
          setMeta({
            hospitals: res.data.hospitals || [],
            laboratories: res.data.laboratories || [],
            collectors: res.data.collectors || [],
          });

          // Set default facility if available
          if (res.data.hospitals?.length > 0) {
            setFormData((prev) => ({
              ...prev,
              facility_id: res.data.hospitals[0].id,
              facility_name: res.data.hospitals[0].name,
            }));
          }
        }
      } catch (err) {
        console.error("Error fetching staff metadata:", err);
      } finally {
        setMetaLoading(false);
      }
    };

    fetchMeta();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFacilityTypeChange = (type) => {
    let defaultPost = "Duty Doctor";
    let defaultDept = "Hospital Care";
    let defaultId = "";
    let defaultName = "";

    if (type === "hospital") {
      defaultPost = "Staff Nurse";
      defaultDept = "Hospital Care";
      if (meta.hospitals.length > 0) {
        defaultId = meta.hospitals[0].id;
        defaultName = meta.hospitals[0].name;
      }
    } else if (type === "laboratory") {
      defaultPost = "Lab Technician";
      defaultDept = "Diagnostic Lab";
      if (meta.laboratories.length > 0) {
        defaultId = meta.laboratories[0].id;
        defaultName = meta.laboratories[0].name;
      }
    } else if (type === "collector") {
      defaultPost = "Sample Collector";
      defaultDept = "Diagnostic Lab";
      if (meta.collectors.length > 0) {
        defaultId = meta.collectors[0].id;
        defaultName = meta.collectors[0].name;
      }
    }

    setFormData((prev) => ({
      ...prev,
      facility_type: type,
      facility_id: defaultId,
      facility_name: defaultName,
      post: defaultPost,
      department: defaultDept,
    }));
  };

  const handleFacilitySelect = (e) => {
    const selectedId = e.target.value;
    let name = "";
    if (formData.facility_type === "hospital") {
      const match = meta.hospitals.find((h) => String(h.id) === String(selectedId));
      name = match ? match.name : "";
    } else if (formData.facility_type === "laboratory") {
      const match = meta.laboratories.find((l) => String(l.id) === String(selectedId));
      name = match ? match.name : "";
    } else if (formData.facility_type === "collector") {
      const match = meta.collectors.find((c) => String(c.id) === String(selectedId));
      name = match ? match.name : "";
    }

    setFormData((prev) => ({
      ...prev,
      facility_id: selectedId,
      facility_name: name,
    }));
  };

  const validateStaffField = (field, data = formData) => {
    switch (field) {
      case "facility_id":
        return validateSelect(data.facility_id, "Facility");
      case "name":
        return validateName(data.name, { required: true, label: "Full Name" });
      case "phone":
        return validateMobile(data.phone, { required: true, label: "Mobile number" });
      case "email":
        return validateEmail(data.email, { required: false, label: "Email address" });
      case "aadhar_number": {
        const clean = String(data.aadhar_number || "").replace(/\D/g, "");
        if (!clean) return "";
        return clean.length === 12 ? "" : "Aadhar Number must be exactly 12 digits.";
      }
      case "age":
        return validateAge(data.age, { required: false, min: 18, max: 85, label: "Age" });
      case "dob":
        return validateDob(data.dob, { required: false, allowFuture: false, label: "Date of Birth" });
      case "password":
        return validatePassword(data.password, { required: true, requireComplexity: true, label: "Password" });
      default:
        return "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const errs = {};
    for (const f of ["facility_id", "name", "phone", "email", "aadhar_number", "age", "dob", "password"]) {
      const msg = validateStaffField(f);
      if (msg) errs[f] = msg;
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      focusFirstInvalidField(errs, formRef.current);
      return;
    }

    const cleanPhone = formData.phone.replace(/\D/g, "");
    setSubmitting(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const res = await axios.post(
        `${API}/admin-users/staff`,
        {
          ...formData,
          name: formData.name.trim(),
          email: formData.email?.trim() ? formData.email.trim().toLowerCase() : "",
          phone: cleanPhone,
          aadhar_number: formData.aadhar_number ? formData.aadhar_number.replace(/\D/g, "") : null,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }
      );

      if (res.data?.success) {
        setSuccessCreds(res.data.credentials);
        setFieldErrors({});
        if (onStaffAdded) onStaffAdded(res.data.data);
      }
    } catch (err) {
      console.error("Error creating staff account:", err);
      const msg = err.response?.data?.message || "Failed to create staff account";
      if (err.response?.data?.field) {
        const fld = err.response.data.field;
        setFieldErrors((prev) => ({ ...prev, [fld]: msg }));
        focusFirstInvalidField({ [fld]: msg }, formRef.current);
      }
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const copyCredentials = () => {
    if (!successCreds) return;
    const text = `🏥 MuftMadad Healthcare Staff Credentials:
━━━━━━━━━━━━━━━━━━━━
👤 Name: ${successCreds.name}
📱 Mobile / Login ID: ${successCreds.phone}
🔑 Password: ${successCreds.password}
🏢 Facility: ${successCreds.facility_name}
🏷️ Post: ${successCreds.post}
🌐 Login Portal: https://muftmadad.com/login
━━━━━━━━━━━━━━━━━━━━
Please keep your password secure. You can log in using your Mobile number and Password.`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 animate-scale-up my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-2xl shadow-xs">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Add Healthcare Staff</h2>
              <p className="text-xs text-slate-500">Create staff profile with auto-generated credentials</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {successCreds ? (
            /* Success Credentials View */
            <div className="space-y-6 animate-fade-in text-center py-2">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900">Staff Account Created!</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Share these login credentials directly with the staff member.
                </p>
              </div>

              {/* Credential Card */}
              <div className="bg-slate-50 border-2 border-slate-200/80 rounded-2xl p-5 text-left space-y-3 font-mono text-xs shadow-inner">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <span className="text-slate-500">Facility:</span>
                  <span className="font-bold text-slate-800">{successCreds.facility_name}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <span className="text-slate-500">Staff Name:</span>
                  <span className="font-bold text-slate-800">{successCreds.name}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <span className="text-slate-500">Mobile / ID:</span>
                  <span className="font-bold text-blue-600 text-sm">{successCreds.phone}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <span className="text-slate-500">Password:</span>
                  <span className="font-bold text-emerald-600 text-sm bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {successCreds.password}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Assigned Post:</span>
                  <span className="font-semibold text-slate-700">{successCreds.post}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={copyCredentials}
                  className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-md ${
                    copied
                      ? "bg-emerald-600 text-white shadow-emerald-600/30"
                      : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/30"
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied to Clipboard!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Login Credentials</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSuccessCreds(null);
                    onClose();
                  }}
                  className="py-3 px-5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-semibold transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* Creation Form */
            <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2 animate-shake">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Facility Type Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  1. Select Facility Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleFacilityTypeChange("hospital")}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                      formData.facility_type === "hospital"
                        ? "bg-blue-50 border-blue-500 text-blue-700 ring-2 ring-blue-500/20 shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <Building2 className="w-5 h-5" />
                    <span>Hospital</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFacilityTypeChange("laboratory")}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                      formData.facility_type === "laboratory"
                        ? "bg-purple-50 border-purple-500 text-purple-700 ring-2 ring-purple-500/20 shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <FlaskConical className="w-5 h-5" />
                    <span>Diagnostic Lab</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFacilityTypeChange("collector")}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                      formData.facility_type === "collector"
                        ? "bg-emerald-50 border-emerald-500 text-emerald-700 ring-2 ring-emerald-500/20 shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <Shield className="w-5 h-5" />
                    <span>Sample Collector</span>
                  </button>
                </div>
              </div>

              {/* Specific Facility Dropdown */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Facility Name
                </label>
                <select
                  name="facility_id"
                  value={formData.facility_id}
                  onChange={(e) => {
                    handleFacilitySelect(e);
                    if (fieldErrors.facility_id) setFieldErrors((p) => ({ ...p, facility_id: validateSelect(e.target.value, "Facility") }));
                  }}
                  className={inputErrorBorder(fieldErrors.facility_id, "w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-blue-500")}
                >
                  {formData.facility_type === "hospital" &&
                    (meta.hospitals.length > 0 ? (
                      meta.hospitals.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} {h.city ? `(${h.city})` : ""}
                        </option>
                      ))
                    ) : (
                      <option value="">No registered hospitals found</option>
                    ))}

                  {formData.facility_type === "laboratory" &&
                    (meta.laboratories.length > 0 ? (
                      meta.laboratories.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name} {l.city ? `(${l.city})` : ""}
                        </option>
                      ))
                    ) : (
                      <option value="">No registered laboratories found</option>
                    ))}

                  {formData.facility_type === "collector" &&
                    (meta.collectors.length > 0 ? (
                      meta.collectors.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.phone ? `(${c.phone})` : ""}
                        </option>
                      ))
                    ) : (
                      <option value="">No sample collectors found</option>
                    ))}
                </select>
                <FieldError error={fieldErrors.facility_id} />
              </div>

              {/* Staff Member Personal Info */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  2. Staff Member Details &amp; KYC
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        name="name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => {
                          const next = { ...formData, name: e.target.value };
                          setFormData(next);
                          if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: validateStaffField("name", next) }));
                        }}
                        onBlur={() => setFieldErrors((p) => ({ ...p, name: validateStaffField("name") }))}
                        placeholder="e.g. Ramesh Chandra"
                        className={inputErrorBorder(fieldErrors.name, "w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500")}
                      />
                    </div>
                    <FieldError error={fieldErrors.name} />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Mobile Number (+91) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={formData.phone}
                        onChange={(e) => {
                          const next = { ...formData, phone: sanitizePhoneInput(e.target.value, { allowInternational: false }) };
                          setFormData(next);
                          if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: validateStaffField("phone", next) }));
                        }}
                        onBlur={() => setFieldErrors((p) => ({ ...p, phone: validateStaffField("phone") }))}
                        placeholder="9876543210"
                        className={inputErrorBorder(fieldErrors.phone, "w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500")}
                      />
                    </div>
                    <FieldError error={fieldErrors.phone} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Email Address (Optional)
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => {
                          const next = { ...formData, email: e.target.value };
                          setFormData(next);
                          if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: validateStaffField("email", next) }));
                        }}
                        onBlur={() => setFieldErrors((p) => ({ ...p, email: validateStaffField("email") }))}
                        placeholder="staff@example.com"
                        className={inputErrorBorder(fieldErrors.email, "w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500")}
                      />
                    </div>
                    <FieldError error={fieldErrors.email} />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Aadhar Number (Optional)
                    </label>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        name="aadhar_number"
                        type="text"
                        inputMode="numeric"
                        maxLength={12}
                        value={formData.aadhar_number}
                        onChange={(e) => {
                          const next = { ...formData, aadhar_number: e.target.value.replace(/\D/g, "").slice(0, 12) };
                          setFormData(next);
                          if (fieldErrors.aadhar_number) setFieldErrors((p) => ({ ...p, aadhar_number: validateStaffField("aadhar_number", next) }));
                        }}
                        onBlur={() => setFieldErrors((p) => ({ ...p, aadhar_number: validateStaffField("aadhar_number") }))}
                        placeholder="12-digit Aadhar number"
                        className={inputErrorBorder(fieldErrors.aadhar_number, "w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500")}
                      />
                    </div>
                    <FieldError error={fieldErrors.aadhar_number} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Age (Years)
                    </label>
                    <input
                      name="age"
                      type="number"
                      min={18}
                      max={85}
                      value={formData.age}
                      onChange={(e) => {
                        const next = { ...formData, age: e.target.value };
                        setFormData(next);
                        if (fieldErrors.age) setFieldErrors((p) => ({ ...p, age: validateStaffField("age", next) }));
                      }}
                      onBlur={() => setFieldErrors((p) => ({ ...p, age: validateStaffField("age") }))}
                      placeholder="e.g. 28"
                      className={inputErrorBorder(fieldErrors.age, "w-full px-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500")}
                    />
                    <FieldError error={fieldErrors.age} />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Date of Birth
                    </label>
                    <div className="relative">
                      <input
                        name="dob"
                        type="date"
                        max={new Date().toISOString().split("T")[0]}
                        value={formData.dob}
                        onChange={(e) => {
                          const next = { ...formData, dob: e.target.value };
                          setFormData(next);
                          if (fieldErrors.dob) setFieldErrors((p) => ({ ...p, dob: validateStaffField("dob", next) }));
                        }}
                        onBlur={() => setFieldErrors((p) => ({ ...p, dob: validateStaffField("dob") }))}
                        className={inputErrorBorder(fieldErrors.dob, "w-full px-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500")}
                      />
                    </div>
                    <FieldError error={fieldErrors.dob} />
                  </div>
                </div>
              </div>

              {/* Role & Post Designation */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  3. Designation / Post
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Select Preset Post
                    </label>
                    <select
                      value={formData.post}
                      onChange={(e) => setFormData({ ...formData, post: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
                    >
                      {formData.facility_type === "hospital" ? (
                        <>
                          <option value="Staff Nurse">Staff Nurse</option>
                          <option value="Head Nurse">Head Nurse</option>
                          <option value="Duty Doctor">Duty Doctor</option>
                          <option value="Receptionist / Front Desk">Receptionist / Front Desk</option>
                          <option value="Radiology Technician">Radiology Technician</option>
                          <option value="Pharmacist">Pharmacist</option>
                          <option value="Billing & Insurance Executive">Billing &amp; Insurance Executive</option>
                          <option value="Ward Coordinator">Ward Coordinator</option>
                          <option value="Hospital Administrator">Hospital Administrator</option>
                        </>
                      ) : (
                        <>
                          <option value="Lab Technician">Lab Technician</option>
                          <option value="Sample Collector">Sample Collector</option>
                          <option value="Pathology Associate">Pathology Associate</option>
                          <option value="Lab Receptionist">Lab Receptionist</option>
                          <option value="Diagnostic Coordinator">Diagnostic Coordinator</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Or Custom Designation
                    </label>
                    <input
                      type="text"
                      value={formData.post}
                      onChange={(e) => setFormData({ ...formData, post: e.target.value })}
                      placeholder="Custom post title"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Auto Generated Password */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-amber-500" />
                    <span>Auto-Generated Password</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        password: generateRandomPassword(),
                      }))
                    }
                    className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Regenerate</span>
                  </button>
                </div>

                <div className={`flex rounded-xl overflow-hidden border ${fieldErrors.password ? "border-red-500 ring-1 ring-red-200" : "border-slate-200 focus-within:ring-2 focus-within:ring-blue-500"} bg-slate-50`}>
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={formData.password}
                    onChange={(e) => {
                      const next = { ...formData, password: e.target.value };
                      setFormData(next);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: validateStaffField("password", next) }));
                    }}
                    onBlur={() => setFieldErrors((p) => ({ ...p, password: validateStaffField("password") }))}
                    className="w-full px-3.5 py-2.5 bg-transparent text-xs sm:text-sm font-mono font-bold text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="px-3.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <FieldError error={fieldErrors.password} />
                <p className="text-[11px] text-slate-400 mt-1">
                  Staff member will sign in with their mobile number and this password.
                </p>
              </div>

              {/* Submit / Cancel Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Create Staff Account</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
