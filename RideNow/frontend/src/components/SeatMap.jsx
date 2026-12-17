import React from 'react';
import { Armchair } from 'lucide-react';

const SeatMap = ({
  totalSeats = 32,
  bookedSeats = [],
  selectedSeats = [],
  onToggleSeat,
}) => {
  const rows = Math.ceil(totalSeats / 4);
  const bookedSet = new Set(bookedSeats);
  const selectedSet = new Set(selectedSeats);

  const seatLabel = (rowIdx, colIdx) => {
    const rowLetter = String.fromCharCode(65 + rowIdx);
    return `${rowLetter}${colIdx + 1}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 bg-slate-900/70 px-4 py-2.5 rounded-xl border border-slate-800">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-slate-800 border border-slate-600 inline-block" />
            Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-orange-500 inline-block" />
            Selected
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-slate-700/50 border border-slate-700 inline-block opacity-50" />
            Booked
          </span>
        </div>
        <span className="text-slate-400 font-medium">Front / Driver Cabin ↑</span>
      </div>

      <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5 max-w-sm mx-auto">
        {Array.from({ length: rows }, (_, rowIdx) => (
          <div key={rowIdx} className="grid grid-cols-5 gap-2 items-center">
            {[0, 1].map((colIdx) => {
              const code = seatLabel(rowIdx, colIdx);
              const isBooked = bookedSet.has(code);
              const isSelected = selectedSet.has(code);
              return (
                <button
                  key={code}
                  type="button"
                  disabled={isBooked}
                  onClick={() => onToggleSeat(code)}
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg text-xs font-bold border transition-all ${
                    isBooked
                      ? 'bg-slate-800/40 border-slate-800 text-slate-600 cursor-not-allowed'
                      : isSelected
                      ? 'bg-orange-500 border-orange-400 text-slate-950 shadow-md shadow-orange-500/25'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-orange-400 hover:text-orange-300'
                  }`}
                >
                  <Armchair size={15} />
                  <span className="mt-0.5 text-[10px]">{code}</span>
                </button>
              );
            })}

            <div className="text-center text-[10px] text-slate-600 font-mono">
              {rowIdx + 1}
            </div>

            {[2, 3].map((colIdx) => {
              const code = seatLabel(rowIdx, colIdx);
              const isBooked = bookedSet.has(code);
              const isSelected = selectedSet.has(code);
              return (
                <button
                  key={code}
                  type="button"
                  disabled={isBooked}
                  onClick={() => onToggleSeat(code)}
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg text-xs font-bold border transition-all ${
                    isBooked
                      ? 'bg-slate-800/40 border-slate-800 text-slate-600 cursor-not-allowed'
                      : isSelected
                      ? 'bg-orange-500 border-orange-400 text-slate-950 shadow-md shadow-orange-500/25'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-orange-400 hover:text-orange-300'
                  }`}
                >
                  <Armchair size={15} />
                  <span className="mt-0.5 text-[10px]">{code}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default SeatMap;
