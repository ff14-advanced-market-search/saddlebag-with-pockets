import { expect } from 'vitest'

/** Assert Price % → Est. Sales/Day → TSM Sale Rate → Quantity in Top 10. */
export const expectEconomyTopMarketsSaleColumnOrder = (html: string) => {
  expect(html).toContain('Price %')
  expect(html).toContain('Est. Sales/Day')
  expect(html).toContain('TSM Sale Rate')
  const topMarketsHtml = html.slice(html.indexOf('Top 10 Biggest Markets'))
  expect(topMarketsHtml.indexOf('Price %')).toBeLessThan(
    topMarketsHtml.indexOf('Est. Sales/Day')
  )
  expect(topMarketsHtml.indexOf('Est. Sales/Day')).toBeLessThan(
    topMarketsHtml.indexOf('TSM Sale Rate')
  )
  expect(topMarketsHtml.indexOf('TSM Sale Rate')).toBeLessThan(
    topMarketsHtml.indexOf('Quantity')
  )
}
