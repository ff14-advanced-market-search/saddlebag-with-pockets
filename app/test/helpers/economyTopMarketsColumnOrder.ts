import { expect } from 'vitest'
import { ECONOMY_TOP10_SALE_COLUMN_LABELS } from '~/utils/economyTopMarketsColumns'

const [salesPerDayLabel, saleRateLabel] = ECONOMY_TOP10_SALE_COLUMN_LABELS

/** Assert Price % → Est. Sales/Day → TSM Sale Rate → Quantity in Top 10. */
export const expectEconomyTopMarketsSaleColumnOrder = (html: string) => {
  expect(html).toContain('Price %')
  for (const label of ECONOMY_TOP10_SALE_COLUMN_LABELS) {
    expect(html).toContain(label)
  }
  const topMarketsHtml = html.slice(html.indexOf('Top 10 Biggest Markets'))
  expect(topMarketsHtml.indexOf('Price %')).toBeLessThan(
    topMarketsHtml.indexOf(salesPerDayLabel)
  )
  expect(topMarketsHtml.indexOf(salesPerDayLabel)).toBeLessThan(
    topMarketsHtml.indexOf(saleRateLabel)
  )
  expect(topMarketsHtml.indexOf(saleRateLabel)).toBeLessThan(
    topMarketsHtml.indexOf('Quantity')
  )
}
