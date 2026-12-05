import { describe, expect, it } from 'vitest'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import { meta as shortageMeta } from '~/routes/wow-forever.shortage-predictor'
import { meta as goblinMeta } from '~/routes/wow-forever.quantity-manipulation'

describe('WoW Forever shortage tools routes', () => {
  it('exposes shortage futures and big goblin meta titles', () => {
    const shortage = shortageMeta({} as never)
    const goblin = goblinMeta({} as never)

    expect(JSON.stringify(shortage)).toContain(
      'WoW Forever Commodity Shortage Futures'
    )
    expect(JSON.stringify(goblin)).toContain('WoW Forever Big Goblin Tracker')
  })

  it('disallows interactive shortage tool routes in robots.txt', async () => {
    const response = (await robotsLoader({} as never)) as Response
    const robots = await response.text()

    expect(robots).toContain('Disallow: /wow-forever/shortage-predictor\n')
    expect(robots).toContain('Disallow: /wow-forever/quantity-manipulation\n')
  })
})
