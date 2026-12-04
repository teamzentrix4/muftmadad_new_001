'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Upload, X, Loader2, Image as ImageIcon, CheckCircle2, Sparkles } from 'lucide-react';

/**
 * Fast client-side image compression using HTML5 Canvas.
 * Shrinks multi-megabyte camera photos (e.g. 8MB) to ~150-300KB in ~50ms,
 * dramatically speeding up network upload time and eliminating UI freeze.
 */
const compressImage = async (file, maxWidth = 1400, maxHeight = 1400, quality = 0.85) => {
  if (!file || typeof window === 'undefined') return file;

  // Don't re-compress vector or animated images
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file;
  }

  // Already lightweight (under 250KB) - upload directly
  if (file.size <= 250 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width > maxWidth || height > maxHeight) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: file.type === 'image/png' });

      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      // Keep PNG if transparent, otherwise JPEG for 10x smaller size
      const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file); // Keep original if compression didn't help
          } else {
            const ext = outputType === 'image/png' ? '.png' : '.jpg';
            const baseName = file.name.replace(/\.[^.]+$/, '');
            const compressedFile = new File([blob], `${baseName}${ext}`, {
              type: outputType,
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          }
        },
        outputType,
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
  });
};

export default function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "https://...",
  className = ""
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [optimisticPreview, setOptimisticPreview] = useState(null);
  const [justCompleted, setJustCompleted] = useState(false);

  const abortControllerRef = useRef(null);
  const fileInputRef = useRef(null);
  const optimisticUrlRef = useRef(null);

  // Clean up object URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (optimisticUrlRef.current) {
        URL.revokeObjectURL(optimisticUrlRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleProcessFile = useCallback(async (file) => {
    if (!file) return;

    // Validate type
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, WEBP, etc.)');
      return;
    }

    // Check size limit (max 15MB)
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('Image size must be under 15MB');
      return;
    }

    // Cancel any previous ongoing upload
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    // 1. Instant 0ms Optimistic Preview (Eliminates perceived blocking)
    if (optimisticUrlRef.current) {
      URL.revokeObjectURL(optimisticUrlRef.current);
    }
    const previewUrl = URL.createObjectURL(file);
    optimisticUrlRef.current = previewUrl;
    setOptimisticPreview(previewUrl);

    setUploadError('');
    setIsUploading(true);
    setUploadProgress(10);
    setJustCompleted(false);

    try {
      // 2. Client-side Smart Compression (Takes ~40ms, shrinks 8MB -> 200KB)
      const compressedFile = await compressImage(file);
      setUploadProgress(25);

      // 3. Fast Network Upload
      const data = new FormData();
      data.append('file', compressedFile);

      const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
      const api = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

      const res = await axios.post(`${api}/upload`, data, {
        signal: abortControllerRef.current.signal,
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        withCredentials: true,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.min(
              95,
              Math.max(25, Math.round((progressEvent.loaded * 100) / progressEvent.total))
            );
            setUploadProgress(percent);
          }
        }
      });

      if (res.data?.url) {
        setUploadProgress(100);
        setJustCompleted(true);
        onChange(res.data.url);
        setTimeout(() => {
          setJustCompleted(false);
          setOptimisticPreview(null);
          if (optimisticUrlRef.current) {
            URL.revokeObjectURL(optimisticUrlRef.current);
            optimisticUrlRef.current = null;
          }
        }, 600);
      } else {
        throw new Error('Server did not return a valid file URL.');
      }
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError') {
        // Silently handled user cancellation
        return;
      }
      setUploadError(err.response?.data?.message || err.message || 'Upload failed. Please check your connection.');
      // Revert optimistic preview on error if no existing value
      if (!value) {
        setOptimisticPreview(null);
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [onChange, value]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleProcessFile(file);
  };

  // Drag and Drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleProcessFile(file);
  };

  // Clipboard Paste (Ctrl+V) handler
  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleProcessFile(file);
          break;
        }
      }
    }
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsUploading(false);
    setUploadProgress(0);
    setUploadError('');
    setOptimisticPreview(null);
    if (optimisticUrlRef.current) {
      URL.revokeObjectURL(optimisticUrlRef.current);
      optimisticUrlRef.current = null;
    }
    onChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Display either the optimistic instant thumbnail or the saved URL value
  const displayImage = optimisticPreview || value;

  return (
    <div
      className={`space-y-2 ${className}`}
      onPaste={handlePaste}
    >
      {label && (
        <div className="flex items-center justify-between">
          <label className="block text-sm font-semibold text-slate-700">{label}</label>
          <span className="text-[11px] text-slate-400 font-medium">Auto-compressed &amp; Fast</span>
        </div>
      )}

      {/* URL Input */}
      <div className="relative">
        <input
          type="text"
          value={value ? (value.startsWith('data:') ? '' : value) : ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={isUploading}
          className="w-full px-4 py-2.5 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm bg-white placeholder-slate-400"
        />
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl transition-all p-3 sm:p-4 text-center ${
          isDragging
            ? 'border-blue-500 bg-blue-50/80 scale-[1.01]'
            : 'border-slate-300 hover:border-blue-400 bg-slate-50/60 hover:bg-blue-50/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
          onChange={handleFileChange}
          className="hidden"
          id={`file-input-${label || 'upload'}`}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              {isUploading ? (
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              ) : justCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 animate-bounce" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>

            <div>
              <p className="text-xs sm:text-sm font-semibold text-slate-800">
                {isUploading
                  ? `Uploading & Optimizing (${uploadProgress}%)`
                  : justCompleted
                  ? 'Uploaded Successfully!'
                  : 'Upload from Device or Drag & Drop'}
              </p>
              <p className="text-[11px] text-slate-500">
                Supports JPG, PNG, WebP • Paste with <kbd className="px-1 py-0.5 bg-slate-200 rounded text-[10px] font-mono">Ctrl+V</kbd>
              </p>
            </div>
          </div>

          <label
            htmlFor={`file-input-${label || 'upload'}`}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg shadow-xs transition-all cursor-pointer ${
              isUploading
                ? 'bg-slate-200 text-slate-500 pointer-events-none'
                : 'bg-blue-600 hover:bg-blue-700 active:scale-95 text-white shadow-blue-500/20'
            }`}
          >
            {isUploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{uploadProgress}%</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Choose Image</span>
              </>
            )}
          </label>
        </div>

        {/* Live Smooth Upload Progress Bar */}
        {isUploading && (
          <div className="mt-3 pt-2 border-t border-slate-200/80">
            <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-300 ease-out"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Error Message */}
      {uploadError && (
        <p className="text-xs text-rose-600 font-medium flex items-center gap-1 animate-fade-in">
          <span>⚠️</span>
          <span>{uploadError}</span>
        </p>
      )}

      {/* Image Preview with Instant Feedback */}
      {displayImage && (
        <div className="mt-2.5 flex items-center gap-3 p-2 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-100 group">
            <img
              src={displayImage}
              alt="Preview"
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                isUploading ? 'opacity-50 blur-[1px]' : 'opacity-100'
              }`}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />

            {/* Spinner overlay while uploading */}
            {isUploading && (
              <div className="absolute inset-0 bg-slate-900/40 flex flex-col items-center justify-center text-white">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-[10px] font-bold mt-0.5">{uploadProgress}%</span>
              </div>
            )}

            {/* Hover Remove Overlay */}
            {!isUploading && (
              <button
                type="button"
                onClick={handleRemove}
                title="Remove image"
                className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[11px] font-semibold transition-opacity gap-0.5 cursor-pointer"
              >
                <X className="w-4 h-4 text-rose-300" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <div className="flex-1 min-w-0 pr-2">
            <p className="text-xs font-semibold text-slate-800 truncate">
              {isUploading ? 'Compressing & uploading image…' : 'Image loaded successfully'}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5 font-mono">
              {displayImage}
            </p>
            {!isUploading && (
              <button
                type="button"
                onClick={handleRemove}
                className="mt-1 text-xs font-medium text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Remove photo</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
