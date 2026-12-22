import { describe, expect, it, vi } from 'vitest'
import {
  action as goblinAction,
  loader as goblinLoader,
  meta as goblinMeta
} from '~/routes/wow-forever.quantity-manipulation'
import {
  foreverGoblinResultsOptions,
  FOREVER_AUCTION_HOUSE_OPTIONS
} from '~/utils/WoWForever/shortageTools'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import {
  loader as shortageLoader,
  meta as shortageMeta
} from '~/routes/wow-forever.shortage-predictor'

describe('WoW Forever shortage tools routes', () => {
  it('exposes shortage futures and big goblin meta titles', () => {
    const shortage = shortageMeta({} as never)
    const goblin = goblinMeta({} as never)

    expect(JSON.stringify(shortage)).toContain(
      'WoW Forever Commodity Shortage Futures'
    )
    expect(JSON.stringify(goblin)).toContain('WoW Forever Big Goblin Tracker')
  })

  it('defaults prices to 0.1 gold while preserving share-link prices', async () => {
    for (const [loader, path, field] of [
      [shortageLoader, 'shortage-predictor', 'desiredAvgPrice'],
      [goblinLoader, 'quantity-manipulation', 'historicPrice']
    ] as const) {
      const load = async (query = '') =>
        (await loader({
          request: new Request(
            `https://saddlebagexchange.com/wow-forever/${path}${query}`
          ),
          params: {},
          context: {}
        } as never)) as Record<string, string>

      expect((await load())[field]).toBe('0.1')
      expect((await load(`?${field}=0.001`))[field]).toBe('0.001')
    }
  })

  it('disallows interactive shortage tool routes in robots.txt', async () => {
    const response = (await robotsLoader({} as never)) as Response
    const robots = await response.text()

    expect(robots).toContain('Disallow: /wow-forever/shortage-predictor\n')
    expect(robots).toContain('Disallow: /wow-forever/quantity-manipulation\n')
  })
})

const goblinFields = {
  historicPrice: '1',
  salesPerDay: '50',
  minQuantityChangePercent: '70',
  minQuantitySwings: '3',
  hoursToAnalyze: '336',
  minPriceMultiplier: '3',
  itemQuality: '1',
  itemClass: '-1',
  itemSubClass: '-1',
  region: 'NA',
  auctionHouseId: '111'
}

const submitGoblin = async (fields = goblinFields) => {
  const body = new FormData()
  Object.entries(fields).forEach(([key, value]) => body.set(key, value))
  const response = (await goblinAction({
    request: new Request(
      'https://saddlebagexchange.com/wow-forever/quantity-manipulation',
      { method: 'POST', body }
    ),
    params: {},
    context: {}
  } as never)) as Response
  return response.json() as Promise<{
    data: Array<{ item_id: number; auctionHouseID: number }>
    exception?: string
  }>
}

it('defaults to two weeks and clamps overlong share links', async () => {
  const load = (query = '') =>
    goblinLoader({
      request: new Request(
        `https://saddlebagexchange.com/wow-forever/quantity-manipulation${query}`
      ),
      params: {},
      context: {}
    } as never) as Promise<{ hoursToAnalyze: string }>
  expect((await load()).hoursToAnalyze).toBe('336')
  expect((await load('?hoursToAnalyze=672')).hoursToAnalyze).toBe('336')
})

it('sends 336 hours and keeps only the selected auction house', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(
      JSON.stringify({
        data: [
          { item_id: 42, auctionHouseID: 111 },
          { item_id: 42, auctionHouseID: 114 }
        ]
      }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  )
  try {
    const result = await submitGoblin()
    expect(result.data).toEqual([{ item_id: 42, auctionHouseID: 111 }])
    const payload = JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
    expect(payload.hours_to_analyze).toBe(336)
    expect(payload.auction_house_id).toBe(111)
    expect(payload).not.toHaveProperty('auctionHouseId')
  } finally {
    fetchMock.mockRestore()
  }
})

it('rejects lookbacks beyond two weeks and neutral auction houses', async () => {
  expect(
    await submitGoblin({ ...goblinFields, hoursToAnalyze: '672' })
  ).toHaveProperty('exception')
  expect(
    await submitGoblin({ ...goblinFields, auctionHouseId: '117' })
  ).toHaveProperty('exception')
})

it('describes hourly commodity history and hides the redundant auction house column', () => {
  const options = foreverGoblinResultsOptions(() => null)
  expect(options.description).toContain('336 hours')
  expect(options.sampleInterval).toBe('hourly')
  expect(options.showAuctionHouse).toBe(false)
  expect(FOREVER_AUCTION_HOUSE_OPTIONS).toHaveLength(8)
})
