import React from 'react';

const StatCard = ({ label, value, sublabel, icon: Icon, accent = 'emerald' }) => {
  const accentMap = {
    emerald: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    cyan: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    amber: 'bg-orange-500/15 text-orange-300 border-orange-400/30',
    indigo: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  };

  return (
    <div className="glass-card rounded-2xl p-5 flex items-center justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="text-2xl font-extrabold text-slate-100 mt-1">{value}</p>
        {sublabel && <p className="text-xs text-slate-400 mt-1">{sublabel}</p>}
      </div>
      {Icon && (
        <div className={`p-3 rounded-xl border ${accentMap[accent] || accentMap.emerald}`}>
          <Icon size={22} />
        </div>
      )}
    </div>
  );
};

export default StatCard;
