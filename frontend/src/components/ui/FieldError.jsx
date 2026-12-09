'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';

export default function FieldError({ error, className = '' }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      className={`mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600 ${className}`}
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
      <span>{error}</span>
    </p>
  );
}
