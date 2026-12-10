'use client';

import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { saveAdminRecord } from '@/lib/admin-save';
import { cleanDirectoryInput } from '@/lib/directory-validation';
import { User, MapPin, Calendar, Star, FileText, Heart, Send, CheckCircle, AlertCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import FieldError from '@/components/ui/FieldError';
import {
    validateName,
    validateAddress,
    validateDob,
    validateSelect,
    validateMessage,
    focusFirstInvalidField,
    inputErrorBorder,
} from '@/lib/form-validation';

const API = process.env.NEXT_PUBLIC_API_URL;

const ReviewForm = () => {
    const [formData, setFormData] = useState({
        name: '', description: '', treatment: '',
        rating: 0, city: '', date: ''
    });

    const [treatments, setTreatments] = useState([]);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [savedId, setSavedId] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const formRef = useRef(null);

    // ✅ Fetch treatments dynamically from backend
    useEffect(() => {
        const fetchTreatments = async () => {
            try {
                const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/getAll`, { withCredentials: true });
                const data = res.data?.data || res.data || [];
                const names = Array.isArray(data)
                    ? data.map(t => t.name).filter(Boolean)
                    : [];
                setTreatments([...names, 'Other']);
            } catch {
                // Fallback to static list if API fails
                setTreatments(['Cataract', 'Kidney Stones', 'Gallstone', 'Piles', 'Other']);
            }
        };
        fetchTreatments();
    }, []);

    const validateReviewField = (field, data = formData) => {
        switch (field) {
            case 'name':
                return validateName(data.name, { required: true, label: 'Full Name' });
            case 'city':
                return validateAddress(data.city, { required: true, minLength: 2, label: 'City' });
            case 'date':
                return validateDob(data.date, { required: true, allowFuture: false, label: 'Date' });
            case 'treatment':
                return validateSelect(data.treatment, 'Treatment Type');
            case 'rating':
                return Number(data.rating) >= 1 && Number(data.rating) <= 5 ? '' : 'Please select a star rating.';
            case 'description':
                return validateMessage(data.description, { required: true, minLength: 5, maxLength: 500, label: 'Experience' });
            default:
                return '';
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        const cleaned = cleanDirectoryInput(name, value);
        const next = { ...formData, [name]: cleaned };
        setFormData(next);
        if (fieldErrors[name]) {
            setFieldErrors(prev => ({ ...prev, [name]: validateReviewField(name, next) }));
        }
        if (errorMsg) setErrorMsg('');
    };

    const handleRatingClick = (rating) => {
        setFormData(prev => ({ ...prev, rating }));
        setFieldErrors(prev => ({ ...prev, rating: '' }));
        if (errorMsg) setErrorMsg('');
    };

    const handleSubmit = async (e, createNext = false) => {
        e?.preventDefault();
        if (loading) return;
        const errs = {};
        for (const f of ['name', 'city', 'date', 'treatment', 'rating', 'description']) {
            const msg = validateReviewField(f);
            if (msg) errs[f] = msg;
        }
        setFieldErrors(errs);
        if (Object.keys(errs).length > 0) {
            focusFirstInvalidField(errs, formRef.current);
            return;
        }
        setLoading(true);
        setErrorMsg('');
        setSuccessMsg('');
        try {
            const record = await saveAdminRecord('/users/reviews/create', '/users/reviews', savedId, formData);
            setSavedId(record.id);
            setSuccessMsg('Review saved successfully.');
            if (createNext) { setSavedId(null); setFormData({ name: '', description: '', treatment: '', rating: 0, city: '', date: '' }); setFieldErrors({}); }
        } catch (error) {
            const msg = error.response?.data?.message || error.message || 'Failed to submit review. Please check if the server is running.';
            if (error.response?.data?.field) {
                const fld = error.response.data.field;
                setFieldErrors(prev => ({ ...prev, [fld]: msg }));
                focusFirstInvalidField({ [fld]: msg }, formRef.current);
            }
            setErrorMsg(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleClearForm = () => {
        setSavedId(null);
        setFormData({ name: '', description: '', treatment: '', rating: 0, city: '', date: '' });
        setFieldErrors({});
        setErrorMsg('');
        setSuccessMsg('');
    };

    if (submitted) {
        return (
            <>
                <Navbar />
                <div className="min-h-screen bg-blue-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
                        <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
                            <CheckCircle className="w-12 h-12 text-white" />
                        </div>
                        <h2 className="text-3xl font-black text-gray-800 mb-4">Thank You!</h2>
                        <p className="text-gray-600 text-lg mb-6">
                            Your review has been submitted successfully and will be visible soon.
                        </p>
                        {successMsg && (
                            <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg text-sm">{successMsg}</div>
                        )}
                    </div>
                </div>
            </>
        );
    }

    return (
        <div className="min-h-screen bg-blue-50 pt-12">
            <Navbar />

            {/* Header */}
            <div className="max-w-4xl mx-auto mb-12 text-center px-4">
                <div className="inline-flex items-center gap-2 bg-orange-100 px-4 py-2 rounded-full mb-6">
                    <Heart className="w-5 h-5 text-orange-600" />
                    <span className="text-orange-700 font-semibold">Share Your Experience</span>
                </div>
                <h1 className="text-3xl md:text-5xl font-medium uppercase text-gray-800 mb-4">
                    Submit Your Review
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    Your feedback helps others make informed decisions about their healthcare journey
                </p>
            </div>

            {/* Form Card */}
            <div className="max-w-4xl mx-auto px-4">
                <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
                    <div className="h-3 bg-orange-400"></div>
                    <form ref={formRef} noValidate onSubmit={handleSubmit} className="p-8 md:p-12">

                        {errorMsg && (
                            <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-semibold text-red-700 mb-1">Error</p>
                                    <p className="text-sm text-red-600">{errorMsg}</p>
                                </div>
                            </div>
                        )}

                        {successMsg && !submitted && (
                            <div className="mb-6 bg-green-50 border-l-4 border-green-500 p-4 rounded-r-xl flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-semibold text-green-700 mb-1">Success</p>
                                    <p className="text-sm text-green-600">{successMsg}</p>
                                </div>
                            </div>
                        )}

                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Name */}
                            <div className="md:col-span-2">
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Full Name <span className="text-orange-500">*</span>
                                </label>
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input type="text" name="name" value={formData.name} onChange={handleChange}
                                        onBlur={() => setFieldErrors(p => ({ ...p, name: validateReviewField('name') }))}
                                        placeholder="Enter your full name" required maxLength={255}
                                        className={inputErrorBorder(fieldErrors.name, 'w-full pl-12 pr-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all text-gray-800')} />
                                </div>
                                <FieldError error={fieldErrors.name} />
                            </div>

                            {/* City */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    City <span className="text-orange-500">*</span>
                                </label>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input type="text" name="city" value={formData.city} onChange={handleChange}
                                        onBlur={() => setFieldErrors(p => ({ ...p, city: validateReviewField('city') }))}
                                        placeholder="Enter your city" required maxLength={200}
                                        className={inputErrorBorder(fieldErrors.city, 'w-full pl-12 pr-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all text-gray-800')} />
                                </div>
                                <FieldError error={fieldErrors.city} />
                            </div>

                            {/* Date */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Date <span className="text-orange-500">*</span>
                                </label>
                                <div className="relative">
                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input type="date" name="date" value={formData.date} onChange={handleChange}
                                        onBlur={() => setFieldErrors(p => ({ ...p, date: validateReviewField('date') }))}
                                        required max={new Date().toISOString().split('T')[0]}
                                        className={inputErrorBorder(fieldErrors.date, 'w-full pl-12 pr-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all text-gray-800')} />
                                </div>
                                <FieldError error={fieldErrors.date} />
                            </div>

                            {/* Treatment — ✅ Dynamic from backend */}
                            <div className="md:col-span-2">
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Treatment Type <span className="text-orange-500">*</span>
                                </label>
                                <div className="relative">
                                    <Heart className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <select name="treatment" value={formData.treatment} onChange={handleChange}
                                        onBlur={() => setFieldErrors(p => ({ ...p, treatment: validateReviewField('treatment') }))}
                                        required
                                        className={inputErrorBorder(fieldErrors.treatment, 'w-full pl-12 pr-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all text-gray-800 appearance-none cursor-pointer')}>
                                        <option value="">Select treatment type</option>
                                        {treatments.map(t => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                </div>
                                <FieldError error={fieldErrors.treatment} />
                            </div>

                            {/* Rating */}
                            <div className="md:col-span-2">
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Your Rating <span className="text-orange-500">*</span>
                                </label>
                                <div data-field="rating" className={`bg-gray-50 border-2 ${fieldErrors.rating ? 'border-red-500' : 'border-gray-200'} rounded-xl p-6`}>
                                    <div className="flex items-center justify-center gap-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button key={star} type="button"
                                                onClick={() => handleRatingClick(star)}
                                                onMouseEnter={() => setHoveredRating(star)}
                                                onMouseLeave={() => setHoveredRating(0)}
                                                className="transition-transform hover:scale-110 focus:outline-none">
                                                <Star className={`w-12 h-12 transition-colors ${
                                                    star <= (hoveredRating || formData.rating)
                                                        ? 'fill-orange-400 text-orange-400'
                                                        : 'fill-gray-200 text-gray-300'
                                                }`} />
                                            </button>
                                        ))}
                                    </div>
                                    {formData.rating > 0 && (
                                        <p className="text-center mt-4 text-gray-600 font-semibold">
                                            You rated: {formData.rating} {formData.rating === 1 ? 'star' : 'stars'}
                                        </p>
                                    )}
                                </div>
                                <FieldError error={fieldErrors.rating} />
                            </div>

                            {/* Description */}
                            <div className="md:col-span-2">
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Your Experience <span className="text-orange-500">*</span>
                                </label>
                                <div className="relative">
                                    <FileText className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                                    <textarea name="description" value={formData.description} onChange={handleChange}
                                        onBlur={() => setFieldErrors(p => ({ ...p, description: validateReviewField('description') }))}
                                        placeholder="Share your experience with MuftMadad. How did the treatment help you?"
                                        rows="6" required maxLength={500}
                                        className={inputErrorBorder(fieldErrors.description, 'w-full pl-12 pr-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all resize-none text-gray-800')} />
                                </div>
                                <FieldError error={fieldErrors.description} />
                                <p className="text-sm text-gray-500 mt-2">{formData.description.length} / 500 characters</p>
                            </div>
                        </div>

                        {/* Buttons */}
                        <div className="mt-8 flex flex-col sm:flex-row gap-4">
                            <button type="submit" disabled={loading}
                                className={`flex-1 py-4 px-8 rounded-xl font-bold text-lg shadow-lg transition-all duration-300 flex items-center justify-center gap-2 ${
                                    !loading
                                        ? 'bg-blue-500 text-white hover:bg-blue-600 hover:shadow-xl transform hover:-translate-y-1'
                                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                }`}>
                                {loading ? (
                                    <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Submitting...</>
                                ) : (
                                    <><Send className="w-5 h-5" />Save</>
                                )}
                            </button>
                            <button type="button" disabled={loading} onClick={e => handleSubmit(e, true)} className="px-5 py-3 bg-emerald-600 text-white rounded-lg font-semibold disabled:opacity-50">Save &amp; Create Next</button>
                            <button type="button" onClick={handleClearForm} disabled={loading}
                                className="px-8 py-4 bg-orange-100 text-orange-700 rounded-xl font-bold text-lg hover:bg-orange-200 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed">
                                Clear Form
                            </button>
                        </div>

                        <div className="mt-8 bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-xl">
                            <p className="text-sm text-gray-600">
                                <strong className="text-blue-700">Note:</strong> Your review will be verified and published within 24-48 hours. Thank you for helping others!
                            </p>
                        </div>
                    </form>
                </div>

                {/* Features */}
                <div className="grid md:grid-cols-3 gap-6 mt-12 pb-20">
                    {[
                        { icon: <CheckCircle className="w-8 h-8 text-blue-600" />, bg: 'bg-blue-100', title: 'Verified Reviews', desc: 'All reviews are verified before publishing' },
                        { icon: <Heart className="w-8 h-8 text-orange-600" />, bg: 'bg-orange-100', title: 'Help Others', desc: 'Your experience guides future patients' },
                        { icon: <Star className="w-8 h-8 text-blue-600 fill-blue-600" />, bg: 'bg-blue-100', title: 'Build Trust', desc: 'Authentic reviews build community trust' },
                    ].map((f, i) => (
                        <div key={i} className="bg-white rounded-2xl p-6 shadow-lg text-center">
                            <div className={`w-16 h-16 ${f.bg} rounded-full flex items-center justify-center mx-auto mb-4`}>
                                {f.icon}
                            </div>
                            <h3 className="font-bold text-gray-800 mb-2">{f.title}</h3>
                            <p className="text-sm text-gray-600">{f.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ReviewForm;