const INR_WHOLE_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const INR_DECIMAL_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '₹0';
  }
  const safe = roundCurrency(amount);
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const formatted = Number.isInteger(abs)
    ? INR_WHOLE_FORMATTER.format(abs)
    : INR_DECIMAL_FORMATTER.format(abs);
  return isNegative ? `-${formatted}` : formatted;
}

export function formatSignedINR(amount: number, type: 'in' | 'out'): string {
  const absFormatted = formatINR(Math.abs(Number.isFinite(amount) ? amount : 0));
  return type === 'in' ? `+${absFormatted}` : `-${absFormatted}`;
}

export function formatPercentage(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0%';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}
