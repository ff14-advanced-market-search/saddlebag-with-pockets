import type { SVGProps } from 'react'
import { DocumentMagnifyingGlassIcon } from '@heroicons/react/24/outline'
import type { MetaFunction } from '@remix-run/cloudflare'
import Banner from '~/components/Common/Banner'
import TileLink from '~/components/Common/TileLink'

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

const PRESETS: Array<[name: string, description: string, query?: string]> = [
  [
    'All Auction House Items',
    'See the top 200 items and materials earning the most daily gold on your WoW Forever auction house.'
  ],
  [
    'High Value Items (10g+)',
    'Focus on higher-value Classic items with an average sale price of at least 10 gold.',
    'desiredAvgPrice=10'
  ],
  [
    'Fast Moving Items (10+ Sales/Day)',
    'Find active markets with at least 10 estimated daily sales based on current stock and TSM sale rate.',
    'desiredSalesPerDay=10'
  ],
  [
    'Rare & Epic Items (Blue+)',
    'Filter for Rare and Epic BoE gear, recipes, and sought-after Classic drops.',
    'itemQuality=3'
  ],
  [
    'Consumables',
    'Track raid consumables, potions, elixirs, flasks, bandages, and food.',
    'itemClass=0'
  ],
  [
    'Potions',
    'Check the biggest potion markets on your Forever house.',
    'itemClass=0&itemSubClass=1'
  ],
  [
    'Elixirs',
    'Find profitable raid and leveling elixirs.',
    'itemClass=0&itemSubClass=2'
  ],
  [
    'Flasks',
    'Track high-value raid flasks and market swings.',
    'itemClass=0&itemSubClass=3'
  ],
  [
    'All Trade Goods',
    'Overview of all Classic crafting materials, herbs, ores, cloth, leather, and enchanting mats.',
    'itemClass=7'
  ],
  [
    'Herbs',
    'Find the highest-value herbs for herbalism and alchemy.',
    'itemClass=7&itemSubClass=9'
  ],
  [
    'Metal & Stone',
    'Track ores, bars, and stones for mining and blacksmithing.',
    'itemClass=7&itemSubClass=7'
  ],
  [
    'Cloth Trade Goods',
    'See which cloth and bolts generate the most daily gold.',
    'itemClass=7&itemSubClass=5'
  ],
  [
    'Leather Trade Goods',
    'Track leather, hides, and scales for skinning and crafting.',
    'itemClass=7&itemSubClass=6'
  ],
  [
    'Elemental Trade Goods',
    'Monitor essences, elemental earths, fires, waters, and air mats.',
    'itemClass=7&itemSubClass=10'
  ],
  [
    'Enchanting Trade Goods',
    'Track dusts, essences, and shards for enchanting.',
    'itemClass=7&itemSubClass=12'
  ],
  [
    'Parts Trade Goods',
    'Explore engineering parts and crafted components.',
    'itemClass=7&itemSubClass=1'
  ],
  [
    'Cooking Trade Goods',
    'Check meats, fish, and cooking ingredients.',
    'itemClass=7&itemSubClass=8'
  ],
  [
    'Recipes',
    'Look up Classic recipes, patterns, plans, and formulas.',
    'itemClass=9'
  ],
  [
    'Bags & Containers',
    'Find in-demand bags and profession containers.',
    'itemClass=1'
  ],
  [
    'Weapons',
    'Explore profitable BoE weapons across your Forever house.',
    'itemClass=2'
  ],
  [
    'Armor',
    'See top BoE armor pieces across all armor classes.',
    'itemClass=4'
  ],
  [
    'Cloth Armor',
    'Discover profitable cloth armor pieces.',
    'itemClass=4&itemSubClass=1'
  ],
  [
    'Leather Armor',
    'Check leather armor pieces in demand.',
    'itemClass=4&itemSubClass=2'
  ],
  [
    'Mail Armor',
    'Check mail armor pieces in demand.',
    'itemClass=4&itemSubClass=3'
  ],
  [
    'Plate Armor',
    'Identify valuable plate armor pieces.',
    'itemClass=4&itemSubClass=4'
  ],
  [
    'Miscellaneous Armor',
    'Rings, necks, trinkets, cloaks, and off-hand armor items.',
    'itemClass=4&itemSubClass=0'
  ],
  [
    'Miscellaneous',
    'Explore miscellaneous items, reagents, and companion pets.',
    'itemClass=15'
  ]
]

const recommendedQueries = PRESETS.map(([name, description, query]) => ({
  name,
  description,
  Icon: SearchIcon,
  href: query ? `${BASE_URL}?${query}` : BASE_URL
}))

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
