import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import WoWForeverIndex from '~/routes/wow-forever._index'

describe('WoW Forever index route', () => {
  it('renders AAA first in the hero action bar and tool cards, ahead of Economy Reports and Marketshare Overview', () => {
    const html = renderToString(<WoWForeverIndex />)
    const heroMatch = html.match(/<section[^>]*>[\s\S]*?<\/section>/)
    expect(heroMatch).not.toBeNull()

    const heroHtml = heroMatch![0]
    expect(heroHtml).toContain('Azeroth Auction Assassin')
    expect(heroHtml).toContain(
      'href="https://github.com/ff14-advanced-market-search/AzerothAuctionAssassin/blob/main/README.md"'
    )
    expect(heroHtml).toContain('href="/wow-forever/economy-reports"')
    expect(heroHtml).toContain('Economy Reports')
    expect(heroHtml).toContain('href="/wow-forever/marketshare/recommended"')
    expect(heroHtml).toContain('Marketshare Overview')
    expect(heroHtml).not.toContain('href="/wow-forever/upload-timers"')
    expect(heroHtml).not.toContain('Upload Timers')

    const aaaHeroIndex = heroHtml.indexOf('Azeroth Auction Assassin')
    const economyHeroIndex = heroHtml.indexOf('Economy Reports')
    const marketshareHeroIndex = heroHtml.indexOf('Marketshare Overview')
    expect(aaaHeroIndex).toBeGreaterThan(-1)
    expect(aaaHeroIndex).toBeLessThan(economyHeroIndex)
    expect(economyHeroIndex).toBeLessThan(marketshareHeroIndex)

    // Upload Timers remains accessible in the Tools & Features card grid below the hero
    expect(html).toContain('href="/wow-forever/upload-timers"')
    expect(html).toContain('Upload Timers')
    expect(html).toContain('href="/wow-forever/shortage-predictor"')
    expect(html).toContain('Commodity Shortage Futures')
    expect(html).toContain('href="/wow-forever/quantity-manipulation"')
    expect(html).toContain('Big Goblin Tracker')

    const toolsSectionMatch = html.match(
      /Tools &amp; Features[\s\S]*?<\/section>/
    )
    expect(toolsSectionMatch).not.toBeNull()
    const toolsHtml = toolsSectionMatch![0]
    const aaaCardIndex = toolsHtml.indexOf(
      'Ultra Fast Azeroth Auction Assassin Sniper'
    )
    const economyCardIndex = toolsHtml.indexOf('Economy Reports')
    const goblinCardIndex = toolsHtml.indexOf('Big Goblin Tracker')
    const uploadCardIndex = toolsHtml.indexOf('Upload Timers')
    expect(aaaCardIndex).toBeGreaterThan(-1)
    expect(aaaCardIndex).toBeLessThan(economyCardIndex)
    expect(aaaCardIndex).toBeLessThan(goblinCardIndex)
    expect(aaaCardIndex).toBeLessThan(uploadCardIndex)
  })
})
