/**
 * Canonical currency & cent-precision utilities for the 1-to-1 Portal.
 * All monetary math uses roundCents() (0.01 precision).
 * All monetary display uses space-separated thousands and exact .00 decimals (e.g. R 12 345.67).
 */

export const roundCents = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const formatNum2 = (val) => {
  const rounded = roundCents(val);
  const sign = rounded < 0 ? '-' : '';
  const absStr = Math.abs(rounded).toFixed(2);
  const [intPart, decPart] = absStr.split('.');
  const spacedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${spacedInt}.${decPart}`;
};

export const formatZAR = (val) => {
  const rounded = roundCents(val);
  if (rounded < 0) {
    return `-R ${formatNum2(Math.abs(rounded))}`;
  }
  return `R ${formatNum2(rounded)}`;
};

const CURRENCY_SYMBOLS = {
  ZAR: 'R',
  EUR: '€',
  USD: '$',
  GBP: '£',
  AUD: 'A$',
  CAD: 'C$',
  CHF: 'CHF',
  JPY: '¥',
};

export const formatCurrency = (val, currencyCode = 'ZAR') => {
  const code = String(currencyCode || 'ZAR').trim().toUpperCase() || 'ZAR';
  const sym = CURRENCY_SYMBOLS[code] || code;
  const rounded = roundCents(val);
  if (rounded < 0) {
    return `-${sym} ${formatNum2(Math.abs(rounded))}`;
  }
  return `${sym} ${formatNum2(rounded)}`;
};
