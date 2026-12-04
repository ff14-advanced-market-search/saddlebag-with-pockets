import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { RetailEconomyReportLoaderData } from '~/components/WoW/RetailEconomyReportView'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import { loader as sitemapLoader } from '~/routes/[sitemap.xml]'
import WoWRetailEconomyReports, { loader } from '~/routes/wow.economy-reports'
import {
  buildRetailEconomyReport,
  type RetailEconomyReportItem
} from '~/utils/WoW/economyReports'

const REPORT_URL = 'https://saddlebagexchange.com/wow/economy-reports'
const originalFetch = global.fetch

let mockedLoaderData: RetailEconomyReportLoaderData
let mockedNavigationState: 'idle' | 'loading' = 'idle'

vi.mock('@remix-run/react', async () => {
  const actual = await vi.importActual('@remix-run/react')
  return {
    ...(actual as Record<string, unknown>),
    useLoaderData: () => mockedLoaderData,
    useNavigation: () => ({ state: mockedNavigationState }),
    Link: ({
      to,
      children,
      className
    }: {
      to: string
      children: ReactNode
      className?: string
    }) => (
      <a href={to} className={className}>
        {children}
      </a>
    )
  }
})

beforeEach(() => {
  vi.restoreAllMocks()
  mockedNavigationState = 'idle'
})

afterEach(() => {
  global.fetch = originalFetch
})

const makeFixture = (
  itemID: number,
  itemName: string,
  minPrice: number,
  historicPrice: number,
  salesPerDay: number,
  currentMarketValue: number,
  historicMarketValue: number,
  percentChange: number,
  state: RetailEconomyReportItem['state']
): RetailEconomyReportItem => ({
  itemID,
  itemName,
  item_class: 7,
  item_subclass: 7,
  minPrice,
  historicPrice,
  salesPerDay,
  currentMarketValue,
  historicMarketValue,
  percentChange,
  state
})

const sampleItems: Array<RetailEconomyReportItem> = [
  makeFixture(
    152579,
    'Storm Silver Ore',
    14.45,
    15.68,
    1733659,
    25051372,
    27183773,
    -7.84,
    'stable'
  ),
  makeFixture(
    5637,
    'Large Fang',
    197,
    3.4,
    3470,
    683590,
    11798,
    5694.12,
    'spiking'
  ),
  makeFixture(
    238378,
    'Shimmersiren',
    20.8,
    39.54,
    62123,
    1292158,
    2456343,
    -47.4,
    'crashing'
  ),
  makeFixture(
    999999,
    'Sub Silver Junk',
    2.5,
    0.01,
    500,
    1250,
    5,
    24900,
    'spiking'
  )
]

test('loader defaults to retail WoW session region and posts commodities query to /api/wow/itemstats', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: sampleItems })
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
  expect(String(url)).toContain('/api/wow/itemstats')
  expect(init?.method).toBe('POST')
  expect(JSON.parse(String(init?.body))).toEqual({
    discord_consent: WOW_DISCORD_CONSENT,
    homeRealmId: 3678,
    region: 'NA',
    commodity: true,
    desired_avg_price: 0,
    desired_sales_per_day: 100,
    itemQuality: 1,
    required_level: -1,
    item_class: -1,
    item_subclass: -1,
    ilvl: -1,
    expansion_number: -1
  })

  expect(payload.region).toBe('NA')
  expect(payload.totalItemsEvaluated).toBe(4)
  expect(payload.report?.topMarkets.map((item) => item.itemID)).toEqual([
    152579, 238378, 5637, 999999
  ])
  expect(payload.report?.topSpiking.map((item) => item.itemID)).toEqual([5637])
  expect(payload.report?.topCrashing.map((item) => item.itemID)).toEqual([
    238378, 152579
  ])
})

test('loader honors EU and US region params and uses region-specific default realm IDs', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: sampleItems })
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
    region: 'EU',
    homeRealmId: 604,
    commodity: true
  })

  const usResponse = (await loader({
    request: new Request(`${REPORT_URL}?region=US`),
    params: {},
    context: {}
  })) as Response
  const usPayload = (await usResponse.json()) as RetailEconomyReportLoaderData

  expect(usPayload.region).toBe('NA')
  expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toMatchObject({
    region: 'NA',
    homeRealmId: 3678,
    commodity: true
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
})

test('page renders retail commodities report sections, Copy Summary, Download PDF, and switcher links', () => {
  mockedLoaderData = {
    region: 'EU',
    report: buildRetailEconomyReport(sampleItems),
    totalItemsEvaluated: sampleItems.length
  }

  const html = renderToString(<WoWRetailEconomyReports />)

  expect(html).toContain('WoW Retail Commodities Economy Reports')
  expect(html).toContain('EU Region Commodities')
  expect(html).toContain('(100+ est. sales/day).')
  expect(html).toContain('Top 5 Spiking')
  expect(html).toContain('Top 5 Crashing')
  expect(html).toContain('Top 10 Biggest Markets')

  // Action buttons
  expect(html).toContain('Copy Link')
  expect(html).toContain('Copy Summary')
  expect(html).not.toContain('Copy Reddit Summary')
  expect(html).toContain('Download PDF')
  expect(html).toContain('data-pdf-exclude="true"')
  expect(html).toContain('aria-label="Region selector" data-pdf-exclude="true"')
  expect(html).toContain('Full Retail Marketshare')
  expect(html).toContain(
    '/wow/marketshare?region=EU&amp;commodity=on&amp;desiredSalesPerDay=100'
  )

  // Region switcher links
  expect(html).toContain('/wow/economy-reports?region=NA')
  expect(html).toContain('/wow/economy-reports?region=EU')

  // Retail gold prices, percent badges, and item-data links
  expect(html).toContain('Storm Silver Ore')
  expect(html).toContain('25,051,372g')
  expect(html).toContain('14.45g')
  expect(html).toContain('+5,694.12%')
  expect(html).toContain('-47.4%')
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
    report: buildRetailEconomyReport(sampleItems),
    totalItemsEvaluated: sampleItems.length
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
