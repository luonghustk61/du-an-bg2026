import React from 'react';

export function PageHeader({ title, eyebrow, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-wide text-brand">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold text-ink md:text-3xl">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = '' }) {
  return <section className={`rounded-md border border-line bg-white p-5 shadow-soft ${className}`}>{children}</section>;
}

export function Stat({ label, value, tone = 'brand' }) {
  const tones = { brand: 'bg-brand/10 text-brand', mint: 'bg-mint/20 text-teal-800', coral: 'bg-coral/10 text-coral', slate: 'bg-slate-100 text-slate-700' };
  return (
    <Card>
      <div className={`mb-3 inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{label}</div>
      <p className="text-3xl font-semibold text-ink">{value}</p>
    </Card>
  );
}

export function Input({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <input {...props} className="focus-ring w-full rounded-md border border-line bg-white px-3 py-2 text-sm" />
    </label>
  );
}

export function Select({ label, children, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <select {...props} className="focus-ring w-full rounded-md border border-line bg-white px-3 py-2 text-sm">{children}</select>
    </label>
  );
}

export function Textarea({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <textarea {...props} className="focus-ring min-h-24 w-full rounded-md border border-line bg-white px-3 py-2 text-sm" />
    </label>
  );
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-brand text-white hover:bg-brand/90',
    secondary: 'border border-line bg-white text-slate-700 hover:bg-slate-100',
    danger: 'bg-coral text-white hover:bg-coral/90'
  };
  return <button {...props} className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}>{children}</button>;
}

export function ProgressBar({ value }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, Math.max(0, value || 0))}%` }} />
    </div>
  );
}
