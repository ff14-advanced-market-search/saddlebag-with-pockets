import { describe, expect, it } from 'vitest'
import { loader as robotsLoader } from '~/routes/[robots.txt]'
import { loader as sitemapIndexLoader } from '~/routes/[sitemap-index.xml]'
import { loader as sitemapLoader } from '~/routes/[sitemap.xml]'
import { meta } from '~/routes/wow.import-search'

const pageUrl = 'https://saddlebagexchange.com/wow/import-search'
const loaderArgs = {
  request: new Request('https://saddlebagexchange.com/'),
  params: {},
  context: {}
}

describe('WoW import search discovery', () => {
  it('allows crawlers to access the page and references the sitemap index', async () => {
    const response = (await robotsLoader(loaderArgs)) as Response
    const robots = await response.text()

    expect(response.status).toBe(200)
    expect(robots).toContain('Allow: /wow/import-search')
    expect(robots).not.toContain('Disallow: /wow/import-search')
    expect(robots).toContain(
      'Sitemap: https://saddlebagexchange.com/sitemap-index.xml'
    )
  })

  it('includes the page in the indexed core sitemap', async () => {
    const indexResponse = (await sitemapIndexLoader(loaderArgs)) as Response
    const sitemapResponse = (await sitemapLoader(loaderArgs)) as Response
    const index = await indexResponse.text()
    const sitemap = await sitemapResponse.text()

    expect(index).toContain(
      '<loc>https://saddlebagexchange.com/sitemap.xml</loc>'
    )
    expect(
      sitemap.match(new RegExp(`<loc>${pageUrl}</loc>`, 'g'))
    ).toHaveLength(1)
  })

  it('retains mobile viewport metadata', () => {
    expect(meta({} as Parameters<typeof meta>[0])).toContainEqual({
      name: 'viewport',
      content: 'width=device-width,initial-scale=1'
    })
  })

  it('provides a canonical link for the import search', () => {
    expect(meta({} as Parameters<typeof meta>[0])).toContainEqual({
      tagName: 'link',
      rel: 'canonical',
      href: pageUrl
    })
  })
})
