import { describe, expect, it } from 'vitest'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import { loader as sitemapLoader } from '~/routes/[sitemap.xml]'

const loaderArgs = {
  request: new Request('https://saddlebagexchange.com/'),
  params: {},
  context: {}
}

describe('WoW Forever marketshare crawl rules', () => {
  it('disallows the parameterized marketshare search but allows the recommended page', async () => {
    const response = (await robotsLoader(loaderArgs)) as Response
    const robots = await response.text()

    expect(robots).toContain('Disallow: /wow-forever/marketshare\n')
    expect(robots).toContain('Allow: /wow-forever/marketshare/recommended')
  })

  it('does not list the blocked marketshare search in the sitemap', async () => {
    const sitemap = await ((await sitemapLoader(loaderArgs)) as Response).text()

    expect(sitemap).not.toContain(
      '<loc>https://saddlebagexchange.com/wow-forever/marketshare</loc>'
    )
    expect(sitemap).toContain(
      '<loc>https://saddlebagexchange.com/wow-forever/marketshare/recommended</loc>'
    )
  })
})
