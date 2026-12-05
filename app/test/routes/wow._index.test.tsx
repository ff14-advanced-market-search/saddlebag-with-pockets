import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import WoWIndex from '~/routes/wow._index'

describe('WoW Retail / AAA index route', () => {
  it('renders Economy Reports next to Learn More in the hero action bar', () => {
    const html = renderToString(<WoWIndex />)
    const heroMatch = html.match(/<section[^>]*>[\s\S]*?<\/section>/)
    expect(heroMatch).not.toBeNull()

    const heroHtml = heroMatch![0]
    expect(heroHtml).toContain('Download Now')
    expect(heroHtml).toContain('Learn More')
    expect(heroHtml).toContain('href="/wow/economy-reports"')
    expect(heroHtml).toContain('Economy Reports')
  })
})
