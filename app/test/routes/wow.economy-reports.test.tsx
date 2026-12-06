import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { RetailEconomyReportLoaderData } from '~/components/WoW/RetailEconomyReportView'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'
import type { RetailEconomyReportItem } from '~/requests/WoW/EconomyReports'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import { loader as sitemapLoader } from '~/routes/[sitemap.xml]'
import WoWRetailEconomyReports, {
  loader
} from '~/routes/wow.economy-reports._index'
import {
  expectHistoricalDateRangeRequest,
  HISTORICAL_DATE_RANGE_SLUG,
  withHistoricalDates
} from '~/test/helpers/economyReportDateRangeTest'
import type { RetailEconomyReport } from '~/utils/WoW/economyReports'

const REPORT_URL = 'https://saddlebagexchange.com/wow/economy-reports'
const originalFetch = global.fetch

let mockedLoaderData: RetailEconomyReportLoaderData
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

const makeItem = (
  overrides: {
    itemID: number
    itemName: string
  } & Partial<Omit<RetailEconomyReportItem, 'itemID' | 'itemName'>>
): RetailEconomyReportItem => ({
  item_class: 7,
  item_subclass: 7,
  minPrice: 14.45,
  historicPrice: 15.68,
  saleRate: 0.652,
  salesPerDay: 1733659,
  currentQuantity: 1000,
  regionalQuantity: 1000,
  avgQuantity: 900,
  quantityPercentChange: 11.11,
  quantityState: 'stable',
  currentMarketValue: 25051372,
  historicMarketValue: 27183773,
  percentChange: -7.84,
  state: 'stable',
  history: [
    { t: 2026112012, p: 15.68, q: 900, delta: 0 },
    { t: 2026112013, p: 15.4, q: 920, delta: -1.79 },
    { t: 2026112112, p: 14.45, q: 1000, delta: -6.17 }
  ],
  historyDays: 14,
  link: `https://saddlebagexchange.com/wow/item-data/${overrides.itemID}`,
  priceBaseline: 'blizzard_2w_commodity_min_price',
  quantityBaseline: 'blizzard_2w_commodity_quantity',
  ...overrides
})

const sampleReport = (): RetailEconomyReport => ({
  historyDays: 14,
  historyHours: 336,
  priceBaseline: 'blizzard_2w_commodity_min_price',
  quantityBaseline: 'blizzard_2w_commodity_quantity',
  topMarkets: [
    makeItem({ itemID: 152579, itemName: 'Storm Silver Ore' }),
    makeItem({
      itemID: 238378,
      itemName: 'Shimmersiren',
      minPrice: 20.8,
      historicPrice: 39.54,
      salesPerDay: 62123,
      currentMarketValue: 1292158,
      historicMarketValue: 2456343,
      percentChange: -47.4,
      state: 'crashing'
    }),
    makeItem({
      itemID: 5637,
      itemName: 'Large Fang',
      minPrice: 197,
      historicPrice: 3.4,
      salesPerDay: 3470,
      currentMarketValue: 683590,
      historicMarketValue: 11798,
      percentChange: 5694.12,
      state: 'spiking'
    })
  ],
  topSpiking: [
    makeItem({
      itemID: 5637,
      itemName: 'Large Fang',
      minPrice: 197,
      historicPrice: 3.4,
      salesPerDay: 3470,
      currentMarketValue: 683590,
      historicMarketValue: 11798,
      percentChange: 5694.12,
      state: 'spiking'
    })
  ],
  topCrashing: [
    makeItem({
      itemID: 238378,
      itemName: 'Shimmersiren',
      minPrice: 20.8,
      historicPrice: 39.54,
      salesPerDay: 62123,
      currentMarketValue: 1292158,
      historicMarketValue: 2456343,
      percentChange: -47.4,
      state: 'crashing'
    }),
    makeItem({ itemID: 152579, itemName: 'Storm Silver Ore' })
  ],
  topQuantitySurplus: [
    makeItem({
      itemID: 1001,
      itemName: 'Surplus Cloth',
      avgQuantity: 100,
      regionalQuantity: 400,
      quantityPercentChange: 300,
      quantityState: 'spiking'
    })
  ],
  topQuantityShortage: [
    makeItem({
      itemID: 1002,
      itemName: 'Shortage Leather',
      avgQuantity: 500,
      regionalQuantity: 50,
      quantityPercentChange: -90,
      quantityState: 'crashing'
    })
  ],
  eligiblePriceMoverCount: 3,
  eligibleQuantityMoverCount: 2,
  totalItemsEvaluated: 5
})

test('loader defaults to retail WoW session region and posts to /api/wow/economy-reports', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: sampleReport() })
  })
  global.fetch = fetchMock as typeof fetch

  const response = (await loader({
    request: new Request(REPORT_URL),
    params: {},
    context: {}
  })) as Response
  const payload = (await response.json()) as RetailEconomyReportLoaderData

  expect(fetchMock).toHaveBeenCalledTimes(1)
  const [url, init] = fetchMock.mock.calls[0]
  expect(String(url)).toContain('/api/wow/economy-reports')
  expect(init?.method).toBe('POST')
  expect(JSON.parse(String(init?.body))).toEqual({
    discord_consent: WOW_DISCORD_CONSENT,
    region: 'NA',
    desired_sales_per_day: 100,
    itemQuality: 1,
    required_level: -1,
    item_class: -1,
    item_subclass: -1,
    ilvl: -1,
    expansion_number: -1,
    latest_expansion_only: true
  })

  expect(payload.region).toBe('NA')
  expect(payload.latestExpansionOnly).toBe(true)
  expect(payload.totalItemsEvaluated).toBe(5)
  expect(payload.report?.topMarkets.map((item) => item.itemID)).toEqual([
    152579, 238378, 5637
  ])
  expect(payload.report?.topSpiking.map((item) => item.itemID)).toEqual([5637])
  expect(payload.report?.topCrashing.map((item) => item.itemID)).toEqual([
    238378, 152579
  ])
  expect(payload.report?.topQuantitySurplus.map((item) => item.itemID)).toEqual(
    [1001]
  )
  expect(
    payload.report?.topQuantityShortage.map((item) => item.itemID)
  ).toEqual([1002])
})

test('loader posts historical report_date from date-range slug', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: withHistoricalDates(sampleReport()) })
  })
  global.fetch = fetchMock as typeof fetch

  const response = (await loader({
    request: new Request(`${REPORT_URL}?region=EU`),
    params: { dateRange: HISTORICAL_DATE_RANGE_SLUG },
    context: {}
  })) as Response
  const payload = (await response.json()) as RetailEconomyReportLoaderData

  expectHistoricalDateRangeRequest(fetchMock)
  expect(payload.mode).toBe('historical')
  expect(payload.dateRangeSlug).toBe(HISTORICAL_DATE_RANGE_SLUG)
})

test('loader rejects invalid historical date-range slugs', async () => {
  const fetchMock = vi.fn()
  global.fetch = fetchMock as typeof fetch

  const response = (await loader({
    request: new Request(REPORT_URL),
    params: { dateRange: 'bad-slug' },
    context: {}
  })) as Response
  const payload = (await response.json()) as RetailEconomyReportLoaderData

  expect(fetchMock).not.toHaveBeenCalled()
  expect(payload.exception).toContain('Invalid historical report date')
})

test('loader honors EU and US region params', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: sampleReport() })
  })
  global.fetch = fetchMock as typeof fetch

  const euResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=EU`),
    params: {},
    context: {}
  })) as Response
  const euPayload = (await euResponse.json()) as RetailEconomyReportLoaderData

  expect(euPayload.region).toBe('EU')
  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
    region: 'EU'
  })

  const usResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=US`),
    params: {},
    context: {}
  })) as Response
  const usPayload = (await usResponse.json()) as RetailEconomyReportLoaderData

  expect(usPayload.region).toBe('NA')
  expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toMatchObject({
    region: 'NA'
  })
})

test('loader surfaces API and HTTP errors without losing region context', async () => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ exception: 'Commodity stats temporarily unavailable' })
  }) as typeof fetch

  const response = (await loader({
    request: new Request(`${REPORT_URL}?region=EU`),
    params: {},
    context: {}
  })) as Response
  const payload = (await response.json()) as RetailEconomyReportLoaderData

  expect(payload).toEqual({
    region: 'EU',
    latestExpansionOnly: true,
    mode: 'live',
    startDate: null,
    endDate: null,
    dateRangeSlug: null,
    exception: 'Commodity stats temporarily unavailable'
  })

  global.fetch = vi.fn().mockResolvedValue({
    ok: false,
    status: 503,
    json: async () => ({ message: 'Service Unavailable' })
  }) as typeof fetch

  const statusResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=NA`),
    params: {},
    context: {}
  })) as Response
  const statusPayload =
    (await statusResponse.json()) as RetailEconomyReportLoaderData

  expect(statusPayload.region).toBe('NA')
  expect(statusPayload.exception).toContain('503')

  global.fetch = vi.fn().mockResolvedValue({
    ok: false,
    status: 503,
    json: async () => ({ exception: '   ' })
  }) as typeof fetch

  const blankErrorResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=NA`),
    params: {},
    context: {}
  })) as Response
  const blankErrorPayload =
    (await blankErrorResponse.json()) as RetailEconomyReportLoaderData

  expect(blankErrorPayload.region).toBe('NA')
  expect(blankErrorPayload.exception).toContain('503')

  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ exception: '' })
  }) as typeof fetch

  const blankOkResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=EU`),
    params: {},
    context: {}
  })) as Response
  const blankOkPayload =
    (await blankOkResponse.json()) as RetailEconomyReportLoaderData

  expect(blankOkPayload).toEqual({
    region: 'EU',
    latestExpansionOnly: true,
    mode: 'live',
    startDate: null,
    endDate: null,
    dateRangeSlug: null,
    exception: 'Invalid retail economy reports response'
  })
})

test('loader opts out of latest expansion when latestExpansion=0', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      data: {
        ...sampleReport(),
        expansionNumber: -1,
        latestExpansionOnly: false
      }
    })
  })
  global.fetch = fetchMock as typeof fetch

  const response = (await loader({
    request: new Request(`${REPORT_URL}?region=NA&latestExpansion=0`),
    params: {},
    context: {}
  })) as Response
  const payload = (await response.json()) as RetailEconomyReportLoaderData

  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
    latest_expansion_only: false,
    expansion_number: -1
  })
  expect(payload.latestExpansionOnly).toBe(false)
})

test('page renders retail commodities report sections including quantity movers', () => {
  mockedLoaderData = {
    region: 'EU',
    latestExpansionOnly: true,
    report: sampleReport(),
    totalItemsEvaluated: 5
  }

  const html = renderToString(<WoWRetailEconomyReports />)

  expect(html).toContain('WoW Retail Commodities Economy Reports')
  expect(html).toContain('EU Region Commodities')
  expect(html).toContain('Top 5 Spiking')
  expect(html).toContain('Top 5 Crashing')
  expect(html).toContain('Top 5 Quantity Surplus')
  expect(html).toContain('Top 5 Quantity Shortage')
  expect(html).toContain('Top 10 Biggest Markets')
  expect(html).toContain('Blizzard commodity')
  expect(html).toContain('Price %')
  expect(html).toContain('Est. Sales/Day')
  expect(html).toContain('TSM Sale Rate')
  expect(html).toContain('Quantity')
  expect(html).toContain('Avg Quantity')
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
  expect(html).toContain('+11.11%')
  expect(html).toContain('0.652')

  expect(html).toContain('Copy Link')
  expect(html).toContain('Copy Summary')
  expect(html).toContain('Download PDF')
  expect(html).toContain('Latest expansion only')
  expect(html).toContain('Latest expansion only: on (Midnight Expanse)')
  expect(html).toContain('Midnight Expanse commodities only')
  expect(html).toContain('Show price vs quantity charts')
  expect(html).toContain('Report date')
  expect(html).toContain('View historical')
  expect(html).toContain('Full Retail Marketshare')
  expect(html).toContain(
    '/wow/marketshare?region=EU&amp;commodity=on&amp;desiredSalesPerDay=100'
  )

  expect(html).toContain('/wow/economy-reports?region=NA')
  expect(html).toContain('/wow/economy-reports?region=EU')
  // Default latest-on; toggle link opts out with latestExpansion=0.
  expect(html).toContain('latestExpansion=0')

  expect(html).toContain('Storm Silver Ore')
  expect(html).toContain('25,051,372g')
  expect(html).toContain('14.45g')
  expect(html).toContain('+5,694.12%')
  expect(html).toContain('-47.4%')
  expect(html).toContain('Surplus Cloth')
  expect(html).toContain('Shortage Leather')
  expect(html).toContain('/wow/item-data/152579?region=EU&amp;homeRealmId=604')
})

test('Download PDF is hidden when report fails to load and disabled while navigating', () => {
  mockedLoaderData = {
    region: 'NA',
    exception: 'Commodity stats temporarily unavailable'
  }
  const errorHtml = renderToString(<WoWRetailEconomyReports />)
  expect(errorHtml).not.toContain('Download PDF')

  mockedLoaderData = {
    region: 'NA',
    report: sampleReport(),
    totalItemsEvaluated: 5
  }
  mockedNavigationState = 'loading'
  const loadingHtml = renderToString(<WoWRetailEconomyReports />)
  expect(loadingHtml).toMatch(
    /<button[^>]*disabled=""[^>]*>[\s\S]*?Download PDF<\/button>/
  )
})

test('robots.txt disallows and sitemap.xml omits /wow/economy-reports', async () => {
  const args = {
    request: new Request('https://saddlebagexchange.com/'),
    params: {},
    context: {}
  }

  const robots = await ((await robotsLoader(args)) as Response).text()
  expect(robots).toContain('Disallow: /wow/economy-reports\n')
  expect(robots).not.toContain('Allow: /wow/economy-reports')

  const sitemap = await ((await sitemapLoader(args)) as Response).text()
  expect(sitemap).not.toContain(
    '<loc>https://saddlebagexchange.com/wow/economy-reports</loc>'
  )
})
