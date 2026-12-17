import React from 'react';

const Loader = ({ size = 'md', label }) => {
  const sizes = {
    sm: 'h-5 w-5 border-2',
    md: 'h-9 w-9 border-3',
    lg: 'h-14 w-14 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size] || sizes.md} animate-spin rounded-full border-orange-400 border-t-transparent`}
      />
      {label && <p className="text-xs text-slate-400">{label}</p>}
    </div>
  );
};

export default Loader;
