/** Options that control how many digits are shown. If any is set, `decimals` is ignored. */
const PRECISION_OPTIONS = [
  'minimumFractionDigits',
  'maximumFractionDigits',
  'minimumSignificantDigits',
  'maximumSignificantDigits',
  'notation',
] as const;

/** Number of digits after the decimal point in `value`, e.g. 2 for 99.95. */
export function countDecimals(value: number): number {
  if (!Number.isFinite(value) || Number.isInteger(value)) return 0;
  const [, fraction = ''] = String(value).split('.');
  return Math.min(fraction.length, 20);
}

export interface FormatConfig {
  locale: string;
  decimals: number;
  formatOptions?: Intl.NumberFormatOptions | undefined;
  prefix: string;
  suffix: string;
}

/**
 * Returns a formatter for the counter's text. Every frame of the animation
 * uses the same precision as the final value, so the number doesn't jump
 * between "534" and "534.237".
 */
export function createFormatter({
  locale,
  decimals,
  formatOptions,
  prefix,
  suffix,
}: FormatConfig): (value: number) => string {
  const setsPrecision = PRECISION_OPTIONS.some((key) => formatOptions?.[key] !== undefined);
  const formatter = new Intl.NumberFormat(locale, {
    ...(setsPrecision ? {} : { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
    ...formatOptions,
  });
  return (value) => `${prefix}${formatter.format(value)}${suffix}`;
}
