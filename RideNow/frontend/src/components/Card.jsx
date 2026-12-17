import React from 'react';

const Card = ({ children, title, subtitle, action, className = '' }) => {
  return (
    <div className={`glass-card rounded-2xl overflow-hidden shadow-xl ${className}`}>
      {(title || subtitle || action) && (
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 px-6 py-4 bg-slate-900/40">
          <div>
            {title && <h3 className="text-base font-bold text-slate-100">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  );
};

export default Card;
