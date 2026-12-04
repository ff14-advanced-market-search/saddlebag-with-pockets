import { describe, expect, it } from 'vitest'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import { loader as sitemapLoader } from '~/routes/[sitemap.xml]'

const loaderArgs = {
  request: new Request('https://saddlebagexchange.com/'),
  params: {},
  context: {}
}

describe('WoW Forever weekly price group delta crawl rules', () => {
  it('disallows the weekly price group delta tool and explicitly allows the recommended page', async () => {
    const response = (await robotsLoader(loaderArgs)) as Response
    const robots = await response.text()

    expect(robots).toContain(
      'Disallow: /wow-forever/weekly-price-group-delta\n'
    )
    expect(robots).not.toContain(
      'Allow: /wow-forever/weekly-price-group-delta\n'
    )
    expect(robots).toContain(
      'Allow: /wow-forever/weekly-price-group-delta-recommended\n'
    )
    expect(robots).not.toContain(
      'Disallow: /wow-forever/weekly-price-group-delta-recommended'
    )
  })

  it('omits the disallowed weekly price group delta tool from the sitemap and lists the recommended page', async () => {
    const sitemap = await ((await sitemapLoader(loaderArgs)) as Response).text()

    expect(sitemap).not.toContain(
      '<loc>https://saddlebagexchange.com/wow-forever/weekly-price-group-delta</loc>'
    )
    expect(sitemap).toContain(
      '<loc>https://saddlebagexchange.com/wow-forever/weekly-price-group-delta-recommended</loc>'
    )
  })
})
