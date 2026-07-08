/**
 * Format a LEX balance for display. LEX amounts arrive as floats and can carry
 * binary rounding noise (e.g. 1.9300000000002), so we round to 2 decimals,
 * drop trailing zeros, and group thousands — e.g. 1.93, 1,234, 1,234.5.
 */
export function formatLex(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  const [intPart, decPart] = rounded.toString().split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart ? `${grouped}.${decPart}` : grouped;
}
