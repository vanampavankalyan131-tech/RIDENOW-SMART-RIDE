import React from 'react';

const CATEGORY_STYLES = {
  bike: {
    animClass: 'animate-vehicle-bike',
    glow: 'drop-shadow-[0_0_8px_rgba(251,191,36,0.65)]',
    color: '#fbbf24',
  },
  auto: {
    animClass: 'animate-vehicle-auto',
    glow: 'drop-shadow-[0_0_8px_rgba(52,211,153,0.65)]',
    color: '#34d399',
  },
  mini: {
    animClass: 'animate-vehicle-car',
    glow: 'drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]',
    color: '#22d3ee',
  },
  sedan: {
    animClass: 'animate-vehicle-car',
    glow: 'drop-shadow-[0_0_8px_rgba(59,130,246,0.7)]',
    color: '#3b82f6',
  },
  suv: {
    animClass: 'animate-vehicle-car',
    glow: 'drop-shadow-[0_0_8px_rgba(129,140,248,0.7)]',
    color: '#818cf8',
  },
};

export const VehicleIcon = ({ category = 'mini', size = 28, animated = true, className = '' }) => {
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.mini;
  const anim = animated ? style.animClass : '';

  if (category === 'bike') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`${anim} ${style.glow} ${className}`}
      >
        <circle cx="11" cy="34" r="6.5" stroke="#0f172a" strokeWidth="3" fill="#1e293b" />
        <circle cx="11" cy="34" r="2.2" fill="#fbbf24" />
        <circle cx="37" cy="34" r="6.5" stroke="#0f172a" strokeWidth="3" fill="#1e293b" />
        <circle cx="37" cy="34" r="2.2" fill="#fbbf24" />
        <path
          d="M11 34L18 22H28L33 17M28 22L37 34M18 22L14 18"
          stroke="#fbbf24"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M21 15H29L27 20H19L21 15Z" fill="#0f172a" />
        <circle cx="34" cy="15" r="2.5" fill="#38bdf8" />
      </svg>
    );
  }

  if (category === 'auto') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`${anim} ${style.glow} ${className}`}
      >
        {/* Auto-rickshaw canopy & body */}
        <path
          d="M11 26C11 16 17 12 27 12C33 12 37 16 38 24V31H11V26Z"
          fill="#10b981"
          stroke="#064e3b"
          strokeWidth="2"
        />
        <path d="M16 16H27C30 16 33 18 34 23H16V16Z" fill="#0f172a" opacity="0.85" />
        <rect x="10" y="25" width="29" height="7" rx="3" fill="#facc15" />
        <circle cx="15" cy="35" r="4.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
        <circle cx="34" cy="35" r="4.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
        <circle cx="38.5" cy="27" r="2" fill="#fef08a" />
      </svg>
    );
  }

  if (category === 'sedan') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`${anim} ${style.glow} ${className}`}
      >
        <path
          d="M7 28L11 19C12 16.5 14.5 15 17.5 15H30C33 15 35.2 16.5 36.8 19L41 24C42.2 25 43 26.5 43 28.5V32H6V29.5C6 28.8 6.4 28.3 7 28Z"
          fill="#38bdf8"
          stroke="#0f172a"
          strokeWidth="1.8"
        />
        <path d="M14 21L16.5 17H29.5L33 21H14Z" fill="#0f172a" />
        <circle cx="14" cy="33" r="4.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
        <circle cx="35" cy="33" r="4.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
        <rect x="40" y="26" width="3" height="2" rx="1" fill="#fef08a" />
      </svg>
    );
  }

  if (category === 'suv') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`${anim} ${style.glow} ${className}`}
      >
        {/* Roof rack + boxy SUV */}
        <path d="M12 12H32" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M6 27L9 16C9.7 14.5 11 14 13 14H33C35 14 36.8 15 38 17L42 23C43 24.5 43 26 43 28V32H6V27Z"
          fill="#818cf8"
          stroke="#0f172a"
          strokeWidth="1.8"
        />
        <path d="M12 22L13.5 16.5H23V22H12ZM25 16.5H33L36 22H25V16.5Z" fill="#0f172a" />
        <circle cx="14" cy="33" r="5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.8" />
        <circle cx="35" cy="33" r="5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.8" />
        <rect x="40" y="25" width="3" height="2.5" rx="1" fill="#fef08a" />
      </svg>
    );
  }

  // Mini Hatchback (default)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`${anim} ${style.glow} ${className}`}
    >
      <path
        d="M9 28L12 18C13 16 15 15 17.5 15H27.5C30.5 15 33 17 35 20L39 24C40.5 25.5 41 27 41 29V32H8V29.5C8 28.8 8.4 28.3 9 28Z"
        fill="#22d3ee"
        stroke="#0f172a"
        strokeWidth="1.8"
      />
      <path d="M14.5 21.5L16.5 17H27.5L31 21.5H14.5Z" fill="#0f172a" />
      <circle cx="15" cy="33" r="4.3" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
      <circle cx="34" cy="33" r="4.3" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
      <rect x="38" y="26" width="3" height="2" rx="1" fill="#fef08a" />
    </svg>
  );
};

/**
 * Top-down SVG string for Leaflet L.divIcon marker (front faces North / 0deg).
 */
export const getTopDownVehicleSvg = (category = 'mini') => {
  if (category === 'bike') {
    return `
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="20" cy="20" rx="14" ry="14" fill="rgba(251,191,36,0.18)"/>
        <rect x="17.5" y="4" width="5" height="9" rx="2.5" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
        <rect x="17" y="27" width="6" height="9" rx="3" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
        <path d="M11 13H29" stroke="#e2e8f0" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="15" y="11" width="10" height="18" rx="4.5" fill="#fbbf24" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="20" cy="19" r="4.2" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
        <circle cx="20" cy="5.5" r="2" fill="#fef08a"/>
      </svg>`;
  }

  if (category === 'auto') {
    return `
      <svg width="38" height="38" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="20" cy="20" rx="16" ry="16" fill="rgba(16,185,129,0.2)"/>
        <path d="M13 11C13 7.5 16 5.5 20 5.5C24 5.5 27 7.5 27 11L29 29C29 31.5 27 33.5 24.5 33.5H15.5C13 33.5 11 31.5 11 29L13 11Z" fill="#10b981" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="13" y="14" width="14" height="16" rx="3" fill="#facc15"/>
        <path d="M14.5 10.5C15.5 8.5 17.5 7.5 20 7.5C22.5 7.5 24.5 8.5 25.5 10.5H14.5Z" fill="#0f172a"/>
        <circle cx="20" cy="6.2" r="2" fill="#fef08a"/>
      </svg>`;
  }

  const bodyColor =
    category === 'sedan' ? '#38bdf8' : category === 'suv' ? '#818cf8' : '#22d3ee';
  const length = category === 'suv' ? 32 : category === 'sedan' ? 30 : 27;
  const topY = (40 - length) / 2;

  return `
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="17" fill="rgba(56,189,248,0.18)"/>
      <rect x="11" y="${topY}" width="18" height="${length}" rx="6" fill="${bodyColor}" stroke="#0f172a" stroke-width="1.8"/>
      <rect x="13" y="${topY + 5}" width="14" height="${length - 12}" rx="3" fill="#0f172a"/>
      <rect x="14" y="${topY + 10}" width="12" height="${Math.max(6, length - 20)}" rx="2" fill="${bodyColor}" opacity="0.85"/>
      <circle cx="14" cy="${topY + 1.5}" r="1.6" fill="#fef08a"/>
      <circle cx="26" cy="${topY + 1.5}" r="1.6" fill="#fef08a"/>
    </svg>`;
};
