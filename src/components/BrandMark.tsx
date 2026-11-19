import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Sputnik geometric satellite emblem.
 * Shared across the header, login gate, navigation drawer, and diagnostics modal
 * so the brand mark always renders from a single source of truth.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 22, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
    focusable="false"
  >
    <circle
      cx="12"
      cy="12"
      r="9.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeDasharray="8 6.92"
      strokeLinecap="round"
    />
    <line x1="17.1" y1="6.9" x2="15.4" y2="8.6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <line x1="17.1" y1="17.1" x2="15.4" y2="15.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <line x1="6.9" y1="17.1" x2="8.6" y2="15.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <line x1="6.9" y1="6.9" x2="8.6" y2="8.6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <circle cx="12" cy="12" r="3.75" stroke="currentColor" strokeWidth="1.5" fill="#FFFFFF" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
  </svg>
);

export default BrandMark;
