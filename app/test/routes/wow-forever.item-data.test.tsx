import { expect, test, vi, beforeEach, afterEach } from 'vitest'
import { loader } from '~/routes/wow-forever.item-data.$itemId'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'

const originalFetch = global.fetch

beforeEach(() => {
  vi.restoreAllMocks()
})

afterEach(() => {
  global.fetch = originalFetch
})

const baseListing = {
  itemID: 2840,
  itemName: 'Copper Bar',
  minPrice: 0.38,
  listingData: [{ price: 0.38, quantity: 20 }],
  currentQuantity: 20,
  currentSoldPerDay: 5,
  currentMarketValue: 1,
  historicMarketValue: 25,
  percentChange: -92.4,
  state: 'crashing',
  link: 'https://saddlebagexchange.com/wow-forever/item-data/2840',
  auctionHouseId: 111,
  auctionHouseName: 'Alliance Auction House',
  faction: 'alliance',
  gameType: 'normal'
}

const mockListingsOk = (data: Record<string, unknown>) => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data })
  })
  global.fetch = fetchMock as typeof fetch
  return fetchMock
}

const runItemLoader = (url: string, itemId: string) =>
  loader({
    request: new Request(url),
    params: { itemId },
    context: {}
  })

test('loader posts Forever listings with home AH from session defaults', async () => {
  const fetchMock = mockListingsOk({
    ...baseListing,
    item_type: 'single',
    tsmSaleRate: 0.25,
    tsmAvgSalePrice: 5,
    tsmSoldPerDay: 12.5
  })

  const result = await runItemLoader(
    'https://saddlebagexchange.com/wow-forever/item-data/2840',
    '2840'
  )

  expect(fetchMock).toHaveBeenCalledTimes(1)
  const [url, init] = fetchMock.mock.calls[0]
  expect(String(url)).toContain('/api/wow/forever/listings')
  expect(String(url)).not.toContain('bulk-listings')
  expect(init?.method).toBe('POST')
  const body = JSON.parse(String(init?.body))
  expect(body).toEqual({
    discord_consent: WOW_DISCORD_CONSENT,
    auctionHouseId: 111,
    region: 'NA',
    itemID: 2840
  })
  expect(result).toMatchObject({
    region: 'NA',
    data: {
      itemID: 2840,
      itemName: 'Copper Bar',
      auctionHouseId: 111,
      gameType: 'normal',
      currentSoldPerDay: 5,
      tsmSaleRate: 0.25,
      tsmAvgSalePrice: 5,
      tsmSoldPerDay: 12.5,
      // Pre-#444 responses normalize to empty chart series.
      priceTimeData: [],
      quantityTimeData: [],
      avgQuantity: -1,
      currentVsAvgQuantityPercent: 100,
      quantityState: 'stable'
    }
  })
  expect(result).toBeTruthy()
  if (result && typeof result === 'object' && 'data' in result) {
    expect(result.data).not.toHaveProperty('historicPrice')
    expect(result.data).not.toHaveProperty('salesPerDay')
  }
})

test('loader keeps commodity chart series from Forever listings', async () => {
  mockListingsOk({
    ...baseListing,
    item_type: 'commodity',
    priceTimeData: [0.35, 0.38, 0.4],
    quantityTimeData: [100, 80, 60],
    avgQuantity: 80,
    currentVsAvgQuantityPercent: 25,
    quantityState: 'spiking'
  })

  const result = await runItemLoader(
    'https://saddlebagexchange.com/wow-forever/item-data/2840',
    '2840'
  )

  expect(result).toMatchObject({
    region: 'NA',
    data: {
      itemID: 2840,
      priceTimeData: [0.35, 0.38, 0.4],
      quantityTimeData: [100, 80, 60],
      avgQuantity: 80,
      currentVsAvgQuantityPercent: 25,
      quantityState: 'spiking'
    }
  })
})

test('loader preserves null gaps in Forever priceTimeData', async () => {
  mockListingsOk({
    ...baseListing,
    item_type: 'commodity',
    priceTimeData: [0.35, null, 0.4],
    quantityTimeData: [100, 80, 60],
    avgQuantity: 80,
    currentVsAvgQuantityPercent: 25,
    quantityState: 'stable'
  })

  const result = await runItemLoader(
    'https://saddlebagexchange.com/wow-forever/item-data/2840',
    '2840'
  )

  expect(result).toMatchObject({
    data: {
      priceTimeData: [0.35, null, 0.4],
      quantityTimeData: [100, 80, 60]
    }
  })
})

test('loader honors auctionHouseId and region query overrides', async () => {
  const fetchMock = mockListingsOk({
    ...baseListing,
    itemID: 2589,
    itemName: 'Linen Cloth',
    minPrice: 1,
    listingData: [],
    currentQuantity: 0,
    currentSoldPerDay: 0,
    currentMarketValue: 0,
    historicMarketValue: 0,
    percentChange: 0,
    state: 'stable',
    link: 'https://saddlebagexchange.com/wow-forever/item-data/2589',
    auctionHouseId: 113,
    auctionHouseName: 'Horde Auction House',
    faction: 'horde',
    gameType: 'pvp',
    tsmSaleRate: null
  })

  await runItemLoader(
    'https://saddlebagexchange.com/wow-forever/item-data/2589?region=EU&auctionHouseId=113',
    '2589'
  )

  const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
  expect(body.auctionHouseId).toBe(113)
  expect(body.region).toBe('EU')
  expect(body.itemID).toBe(2589)
  expect(body.itemIDs).toBeUndefined()
})

test('loader rejects disabled Forever auction house ids', async () => {
  const fetchMock = vi.fn()
  global.fetch = fetchMock as typeof fetch

  const result = await runItemLoader(
    'https://saddlebagexchange.com/wow-forever/item-data/2840?auctionHouseId=112',
    '2840'
  )

  expect(fetchMock).not.toHaveBeenCalled()
  expect(result).toEqual({
    exception: '112 is not a valid Forever auction house id'
  })
})

test('loader returns invalid-response exception for empty data payload', async () => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: {} })
  }) as typeof fetch

  const result = await runItemLoader(
    'https://saddlebagexchange.com/wow-forever/item-data/2840',
    '2840'
  )

  expect(result).toEqual({ exception: 'Invalid Forever listings response' })
})

test('loader rejects listingData rows without numeric price and quantity', async () => {
  mockListingsOk({
    ...baseListing,
    minPrice: 1,
    listingData: [null],
    currentQuantity: 0,
    currentSoldPerDay: 0,
    currentMarketValue: 0,
    historicMarketValue: 0,
    percentChange: 0,
    state: 'stable'
  })

  const result = await runItemLoader(
    'https://saddlebagexchange.com/wow-forever/item-data/2840',
    '2840'
  )

  expect(result).toEqual({ exception: 'Invalid Forever listings response' })
})
