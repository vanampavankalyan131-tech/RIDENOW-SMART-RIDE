import React from 'react';

const Badge = ({ children, variant = 'info', className = '' }) => {
  const variants = {
    success: 'bg-orange-500/15 text-orange-300 border border-orange-500/35',
    warning: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
    danger: 'bg-red-500/15 text-red-300 border border-red-500/30',
    info: 'bg-orange-500/15 text-orange-200 border border-orange-400/30',
    primary: 'bg-amber-500/20 text-amber-200 border border-amber-400/35',
    neutral: 'bg-slate-700/40 text-slate-300 border border-slate-600/40',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide ${
        variants[variant] || variants.info
      } ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;
