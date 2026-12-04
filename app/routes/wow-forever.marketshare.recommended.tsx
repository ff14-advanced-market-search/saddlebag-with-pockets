import type { SVGProps } from 'react'
import { DocumentMagnifyingGlassIcon } from '@heroicons/react/24/outline'
import type { MetaFunction } from '@remix-run/cloudflare'
import Banner from '~/components/Common/Banner'
import TileLink from '~/components/Common/TileLink'
import marketsharePresets from '~/utils/WoWForever/marketsharePresets.json'

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    {
      title: 'Saddlebag Exchange: WoW Forever Marketshare Recommendations'
    },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'Find the top gold-making items and materials on WoW Forever auction houses with Saddlebag Exchange Marketshare Overview.'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: 'https://saddlebagexchange.com/wow-forever/marketshare/recommended'
    }
  ]
}

const BASE_URL = '/wow-forever/marketshare'

const SearchIcon = (props: SVGProps<SVGSVGElement>) => (
  <DocumentMagnifyingGlassIcon {...props} />
)

const recommendedQueries = marketsharePresets.map(
  ({ name, description, query }) => ({
    name,
    description,
    Icon: SearchIcon,
    href: query ? `${BASE_URL}?${query}` : BASE_URL
  })
)

export default function Index() {
  return (
    <main className="flex-1">
      <Banner />
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <h1 className="text-2xl font-semibold text-blue-900 dark:text-gray-100">
            Recommended WoW Forever Marketshare Queries
          </h1>
          <div className="not-prose my-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {recommendedQueries.map((query) => (
              <TileLink key={query.name} {...query} />
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
