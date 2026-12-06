/**
 * Format a TSM sale rate (typically 0–1) for economy-report tables.
 * Shared by Retail and Forever so display stays identical.
 */
export const formatEconomySaleRate = (
  saleRate: number | undefined
): string => {
  if (saleRate == null || !Number.isFinite(saleRate)) return '—'
  return saleRate.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3
  })
}
