import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import WoWForeverIndex from '~/routes/wow-forever._index'

describe('WoW Forever index route', () => {
  it('renders only Economy Reports and Marketshare Overview in the hero action bar while keeping the Upload Timers tool card', () => {
    const html = renderToString(<WoWForeverIndex />)
    const heroMatch = html.match(/<section[^>]*>[\s\S]*?<\/section>/)
    expect(heroMatch).not.toBeNull()

    const heroHtml = heroMatch![0]
    expect(heroHtml).toContain('href="/wow-forever/economy-reports"')
    expect(heroHtml).toContain('Economy Reports')
    expect(heroHtml).toContain('href="/wow-forever/marketshare/recommended"')
    expect(heroHtml).toContain('Marketshare Overview')
    expect(heroHtml).not.toContain('href="/wow-forever/upload-timers"')
    expect(heroHtml).not.toContain('Upload Timers')

    // Upload Timers remains accessible in the Tools & Features card grid below the hero
    expect(html).toContain('href="/wow-forever/upload-timers"')
    expect(html).toContain('Upload Timers')
  })
})
