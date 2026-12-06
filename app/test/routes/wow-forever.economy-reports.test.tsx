import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { ForeverEconomyReportLoaderData } from '~/components/WoWForever/EconomyReportView'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import { loader as sitemapLoader } from '~/routes/[sitemap.xml]'
import WoWForeverEconomyReports, {
  loader
} from '~/routes/wow-forever.economy-reports._index'
import {
  expectHistoricalDateRangeRequest,
  HISTORICAL_DATE_RANGE_SLUG,
  HISTORICAL_END_DATE,
  HISTORICAL_START_DATE,
  withHistoricalDates
} from '~/test/helpers/economyReportDateRangeTest'
import { buildForeverEconomyReport } from '~/utils/WoWForever/economyReports'
import type { ForeverEconomyReportItem } from '~/requests/WoWForever/EconomyReports'

const REPORT_URL = 'https://saddlebagexchange.com/wow-forever/economy-reports'
const originalFetch = global.fetch

let mockedLoaderData: ForeverEconomyReportLoaderData
let mockedNavigationState: 'idle' | 'loading' = 'idle'

vi.mock('@remix-run/react', async () => {
  const actual = await vi.importActual('@remix-run/react')
  const { MockEconomyReportForm, MockEconomyReportLink } = await import(
    '~/test/helpers/economyReportRemixMocks'
  )
  return {
    ...(actual as Record<string, unknown>),
    useLoaderData: () => mockedLoaderData,
    useNavigation: () => ({ state: mockedNavigationState }),
    useNavigate: () => () => undefined,
    Form: MockEconomyReportForm,
    Link: MockEconomyReportLink
  }
})

vi.mock('~/redux/useTypedSelector', () => ({
  useTypedSelector: () => ({ darkmode: false })
}))

beforeEach(() => {
  vi.restoreAllMocks()
  mockedNavigationState = 'idle'
})

afterEach(() => {
  global.fetch = originalFetch
})

const sampleItems: ForeverEconomyReportItem[] = [
  {
    itemID: 13465,
    itemName: 'Mountain Silversage',
    item_type: 'commodity',
    item_class: 7,
    item_subclass: 9,
    minPrice: 1.4525,
    historicPrice: 0.725,
    saleRate: 0.65,
    salesPerDay: 120,
    currentQuantity: 185,
    regionalQuantity: 2200,
    avgQuantity: 1100,
    quantityPercentChange: 100,
    quantityState: 'spiking',
    currentMarketValue: 174.3,
    historicMarketValue: 87.0,
    percentChange: 100.34,
    state: 'spiking',
    history: [
      { t: 2026112000, p: 0.725, q: 1100, delta: 0 },
      { t: 2026112700, p: 1.4525, q: 2200, delta: 100.34 }
    ],
    historyDays: 14,
    link: 'https://saddlebagexchange.com/wow-forever/item-data/13465',
    auctionHouseId: 110,
    auctionHouseName: 'PvP Alliance Auction House',
    faction: 'alliance',
    gameType: 'pvp',
    priceBaseline: 'blizzard_2w_regional_median'
  },
  {
    itemID: 12811,
    itemName: 'Righteous Orb',
    item_type: 'single',
    item_class: 7,
    item_subclass: 12,
    minPrice: 7.0509,
    historicPrice: 20.1234,
    saleRate: 0.4,
    salesPerDay: 104,
    currentQuantity: 260,
    regionalQuantity: 400,
    avgQuantity: 900,
    quantityPercentChange: -55.56,
    quantityState: 'decreasing',
    currentMarketValue: 733.2936,
    historicMarketValue: 2092.8336,
    percentChange: -64.96,
    state: 'crashing',
    history: [
      { t: 2026112000, p: 20.1234, q: 900, delta: 0 },
      { t: 2026112700, p: 7.0509, q: 400, delta: -64.96 }
    ],
    historyDays: 14,
    link: 'https://saddlebagexchange.com/wow-forever/item-data/12811',
    auctionHouseId: 110,
    auctionHouseName: 'PvP Alliance Auction House',
    faction: 'alliance',
    gameType: 'pvp',
    priceBaseline: 'blizzard_2w_regional_median'
  },
  {
    itemID: 2840,
    itemName: 'Copper Bar',
    item_type: 'commodity',
    item_class: 7,
    item_subclass: 7,
    minPrice: 0.5,
    historicPrice: 0.4,
    saleRate: 0.8,
    salesPerDay: 250,
    currentQuantity: 312,
    regionalQuantity: 5000,
    avgQuantity: 4500,
    quantityPercentChange: 11.11,
    quantityState: 'stable',
    // >= 100g current daily gold floor
    currentMarketValue: 125,
    historicMarketValue: 100,
    percentChange: 25,
    state: 'increasing',
    history: [
      { t: 2026112000, p: 0.4, q: 4500, delta: 0 },
      { t: 2026112700, p: 0.5, q: 5000, delta: 25 }
    ],
    historyDays: 14,
    link: 'https://saddlebagexchange.com/wow-forever/item-data/2840',
    auctionHouseId: 110,
    auctionHouseName: 'PvP Alliance Auction House',
    faction: 'alliance',
    gameType: 'pvp',
    priceBaseline: 'blizzard_2w_regional_median'
  }
]

const sampleReport = buildForeverEconomyReport(sampleItems)

test('loader defaults to Forever session house and posts to /api/wow/forever/economy-reports', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: sampleReport })
  })
  global.fetch = fetchMock as typeof fetch

  const response = (await loader({
    request: new Request(REPORT_URL),
    params: {},
    context: {}
  })) as Response
  const payload = (await response.json()) as ForeverEconomyReportLoaderData

  expect(fetchMock).toHaveBeenCalledTimes(1)
  const [url, init] = fetchMock.mock.calls[0]
  expect(String(url)).toContain('/api/wow/forever/economy-reports')
  expect(init?.method).toBe('POST')
  expect(JSON.parse(String(init?.body))).toEqual({
    discord_consent: WOW_DISCORD_CONSENT,
    auctionHouseId: 111,
    region: 'NA',
    desired_sales_per_day: 100,
    itemQuality: 1,
    required_level: -1,
    item_class: -1,
    item_subclass: -1,
    ilvl: -1
  })

  expect(payload.region).toBe('NA')
  expect(payload.auctionHouseId).toBe(111)
  expect(payload.auctionHouseLabel).toBe('Normal Alliance (111)')
  expect(payload.totalItemsEvaluated).toBe(3)
  expect(payload.report?.topMarkets.map((item) => item.itemID)).toEqual([
    12811, 13465, 2840
  ])
  expect(payload.report?.topSpiking.map((item) => item.itemID)).toEqual([
    13465, 2840
  ])
  expect(payload.report?.topCrashing.map((item) => item.itemID)).toEqual([
    12811
  ])
  expect(payload.report?.topQuantitySurplus.map((item) => item.itemID)).toEqual(
    [13465, 2840]
  )
  expect(
    payload.report?.topQuantityShortage.map((item) => item.itemID)
  ).toEqual([12811])
})

test('loader posts historical report_date from date-range slug', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: withHistoricalDates(sampleReport) })
  })
  global.fetch = fetchMock as typeof fetch

  const response = (await loader({
    request: new Request(`${REPORT_URL}?region=EU&auctionHouseId=110`),
    params: { dateRange: HISTORICAL_DATE_RANGE_SLUG },
    context: {}
  })) as Response
  const payload = (await response.json()) as ForeverEconomyReportLoaderData

  expectHistoricalDateRangeRequest(fetchMock)
  expect(payload.mode).toBe('historical')
  expect(payload.dateRangeSlug).toBe(HISTORICAL_DATE_RANGE_SLUG)
  expect(payload.startDate).toBe(HISTORICAL_START_DATE)
  expect(payload.endDate).toBe(HISTORICAL_END_DATE)
})

test('loader rejects invalid historical date-range slugs', async () => {
  const fetchMock = vi.fn()
  global.fetch = fetchMock as typeof fetch

  const response = (await loader({
    request: new Request(REPORT_URL),
    params: { dateRange: 'not-a-valid-slug' },
    context: {}
  })) as Response
  const payload = (await response.json()) as ForeverEconomyReportLoaderData

  expect(fetchMock).not.toHaveBeenCalled()
  expect(payload.exception).toContain('Invalid historical report date')
  expect(payload.dateRangeSlug).toBe('not-a-valid-slug')
})

test('loader honors region and auctionHouseId params and ignores disabled house ids', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: sampleReport })
  })
  global.fetch = fetchMock as typeof fetch

  const response = (await loader({
    request: new Request(`${REPORT_URL}?region=EU&auctionHouseId=110`),
    params: {},
    context: {}
  })) as Response
  const payload = (await response.json()) as ForeverEconomyReportLoaderData

  expect(payload.region).toBe('EU')
  expect(payload.auctionHouseId).toBe(110)
  expect(payload.auctionHouseLabel).toBe('PvP Alliance (110)')

  const fallbackResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=US&auctionHouseId=112`),
    params: {},
    context: {}
  })) as Response
  const fallbackPayload =
    (await fallbackResponse.json()) as ForeverEconomyReportLoaderData

  expect(fallbackPayload.region).toBe('NA')
  expect(fallbackPayload.auctionHouseId).toBe(111)
})

test('loader surfaces API exceptions without losing region/house context', async () => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ exception: 'Economy report data unavailable' })
  }) as typeof fetch

  const response = (await loader({
    request: new Request(`${REPORT_URL}?region=EU&auctionHouseId=113`),
    params: {},
    context: {}
  })) as Response
  const payload = (await response.json()) as ForeverEconomyReportLoaderData

  expect(payload).toEqual({
    region: 'EU',
    auctionHouseId: 113,
    auctionHouseLabel: 'PvP Horde (113)',
    mode: 'live',
    startDate: null,
    endDate: null,
    dateRangeSlug: null,
    exception: 'Economy report data unavailable'
  })

  global.fetch = vi.fn().mockResolvedValue({
    ok: false,
    status: 503,
    json: async () => ({ exception: '   ' })
  }) as typeof fetch

  const blankErrorResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=NA&auctionHouseId=111`),
    params: {},
    context: {}
  })) as Response
  const blankErrorPayload =
    (await blankErrorResponse.json()) as ForeverEconomyReportLoaderData

  expect(blankErrorPayload.region).toBe('NA')
  expect(blankErrorPayload.auctionHouseId).toBe(111)
  expect(blankErrorPayload.exception).toContain('503')

  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ exception: '' })
  }) as typeof fetch

  const blankOkResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=EU&auctionHouseId=113`),
    params: {},
    context: {}
  })) as Response
  const blankOkPayload =
    (await blankOkResponse.json()) as ForeverEconomyReportLoaderData

  expect(blankOkPayload).toEqual({
    region: 'EU',
    auctionHouseId: 113,
    auctionHouseLabel: 'PvP Horde (113)',
    mode: 'live',
    startDate: null,
    endDate: null,
    dateRangeSlug: null,
    exception: 'Invalid Forever economy reports response'
  })
})

test('page renders price and quantity report sections with Blizzard baseline copy', async () => {
  mockedLoaderData = {
    region: 'EU',
    auctionHouseId: 110,
    auctionHouseLabel: 'PvP Alliance (110)',
    report: sampleReport,
    totalItemsEvaluated: sampleItems.length
  }

  const html = renderToString(<WoWForeverEconomyReports />)

  expect(html).toContain('WoW Forever Economy Reports')
  expect(html).toContain('EU Forever — PvP Alliance (110)')
  expect(html).toContain('(100+ est. sales/day).')
  expect(html).toContain('Top 5 Spiking')
  expect(html).toContain('Top 5 Crashing')
  expect(html).toContain('Top 5 Quantity Surplus')
  expect(html).toContain('Top 5 Quantity Shortage')
  expect(html).toContain('Top 10 Biggest Markets')
  expect(html).toContain('14-day Blizzard regional median price')
  expect(html).toContain('Price %')
  expect(html).toContain('Est. Sales/Day')
  expect(html).toContain('TSM Sale Rate')
  expect(html).toContain('Quantity')
  expect(html).toContain('Regional Qty')
  expect(html).toContain('Qty %')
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
  expect(html).toContain('0.65')
  expect(html).toContain('+100%')
  expect(html).toContain(
    '/wow-forever/marketshare?region=EU&amp;auctionHouseId=110&amp;desiredSalesPerDay=100'
  )

  expect(html).toContain('Mountain Silversage')
  expect(html).toContain('Righteous Orb')
  expect(html).toContain('25<span')
  expect(html).toContain('34<span')
  expect(html).toContain('+100.34%')
  expect(html).toContain('-64.96%')

  expect(html).toContain(
    '/wow-forever/item-data/13465?region=EU&amp;auctionHouseId=110'
  )
  expect(html).toContain(
    '/wow-forever/economy-reports?region=NA&amp;auctionHouseId=110'
  )
  expect(html).toContain(
    '/wow-forever/economy-reports?region=EU&amp;auctionHouseId=113'
  )
  expect(html).toContain(
    '/wow-forever/economy-reports?region=EU&amp;auctionHouseId=116'
  )
  expect(html).toContain('Copy Summary')
  expect(html).not.toContain('Copy Reddit Summary')
  expect(html).toContain('Download PDF')
  expect(html).toContain('Show price vs quantity charts')
  expect(html).toContain('aria-pressed="false"')
  expect(html).toContain('Report date')
  expect(html).toContain('View historical')
  expect(html).toContain('data-pdf-exclude="true"')
  expect(html).toContain(
    '<nav data-pdf-exclude="true" aria-label="Auction house selector"'
  )
})

test('Download PDF button is hidden on error states and disabled while loading', () => {
  mockedLoaderData = {
    region: 'NA',
    auctionHouseId: 111,
    auctionHouseLabel: 'Normal Alliance (111)',
    exception: 'Economy report data unavailable'
  }

  const errorHtml = renderToString(<WoWForeverEconomyReports />)
  expect(errorHtml).toContain('Unable to load economy report')
  expect(errorHtml).not.toContain('Download PDF')
  expect(errorHtml).not.toContain('Copy Summary')

  mockedLoaderData = {
    region: 'EU',
    auctionHouseId: 110,
    auctionHouseLabel: 'PvP Alliance (110)',
    report: sampleReport,
    totalItemsEvaluated: sampleItems.length
  }
  mockedNavigationState = 'loading'

  const loadingHtml = renderToString(<WoWForeverEconomyReports />)
  expect(loadingHtml).toMatch(
    /<button[^>]*disabled=""[^>]*>[\s\S]*Download PDF<\/button>/
  )
})

test('robots.txt disallows and sitemap.xml omits /wow-forever/economy-reports', async () => {
  const args = {
    request: new Request('https://saddlebagexchange.com/'),
    params: {},
    context: {}
  }

  const robots = await ((await robotsLoader(args)) as Response).text()
  expect(robots).toContain('Disallow: /wow-forever/economy-reports\n')
  expect(robots).not.toContain('Allow: /wow-forever/economy-reports')

  const sitemap = await ((await sitemapLoader(args)) as Response).text()
  expect(sitemap).not.toContain(
    '<loc>https://saddlebagexchange.com/wow-forever/economy-reports</loc>'
  )
})
