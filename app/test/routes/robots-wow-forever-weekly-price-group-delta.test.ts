import { describe, expect, it } from 'vitest'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import { loader as sitemapLoader } from '~/routes/[sitemap.xml]'

const loaderArgs = {
  request: new Request('https://saddlebagexchange.com/'),
  params: {},
  context: {}
}

describe('WoW Forever weekly price group delta crawl rules', () => {
  it('allows the main weekly price group delta tool and disallows the recommended page', async () => {
    const response = (await robotsLoader(loaderArgs)) as Response
    const robots = await response.text()

    expect(robots).toContain('Allow: /wow-forever/weekly-price-group-delta\n')
    expect(robots).toContain(
      'Disallow: /wow-forever/weekly-price-group-delta-recommended'
    )
  })

  it('lists the main weekly price group delta tool in the sitemap and omits the disallowed recommended page', async () => {
    const sitemap = await ((await sitemapLoader(loaderArgs)) as Response).text()

    expect(sitemap).toContain(
      '<loc>https://saddlebagexchange.com/wow-forever/weekly-price-group-delta</loc>'
    )
    expect(sitemap).not.toContain(
      '<loc>https://saddlebagexchange.com/wow-forever/weekly-price-group-delta-recommended</loc>'
    )
  })
})
