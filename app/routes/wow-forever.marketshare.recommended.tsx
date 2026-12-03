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

const searchParams = {
  allItems: `${BASE_URL}`,
  highValue: `${BASE_URL}?desiredAvgPrice=10`,
  fastSales: `${BASE_URL}?desiredSalesPerDay=10`,
  rareAndEpic: `${BASE_URL}?itemQuality=3`,
  consumables: `${BASE_URL}?itemClass=0`,
  potions: `${BASE_URL}?itemClass=0&itemSubClass=1`,
  elixirs: `${BASE_URL}?itemClass=0&itemSubClass=2`,
  flasks: `${BASE_URL}?itemClass=0&itemSubClass=3`,
  tradegoods: `${BASE_URL}?itemClass=7`,
  herbs: `${BASE_URL}?itemClass=7&itemSubClass=9`,
  metalAndStone: `${BASE_URL}?itemClass=7&itemSubClass=7`,
  clothMaterials: `${BASE_URL}?itemClass=7&itemSubClass=5`,
  leatherMaterials: `${BASE_URL}?itemClass=7&itemSubClass=6`,
  elementalMaterials: `${BASE_URL}?itemClass=7&itemSubClass=10`,
  enchantingMaterials: `${BASE_URL}?itemClass=7&itemSubClass=12`,
  partsMaterials: `${BASE_URL}?itemClass=7&itemSubClass=1`,
  cookingMaterials: `${BASE_URL}?itemClass=7&itemSubClass=8`,
  recipes: `${BASE_URL}?itemClass=9`,
  bags: `${BASE_URL}?itemClass=1`,
  weapons: `${BASE_URL}?itemClass=2`,
  armor: `${BASE_URL}?itemClass=4`,
  clothArmor: `${BASE_URL}?itemClass=4&itemSubClass=1`,
  leatherArmor: `${BASE_URL}?itemClass=4&itemSubClass=2`,
  mailArmor: `${BASE_URL}?itemClass=4&itemSubClass=3`,
  plateArmor: `${BASE_URL}?itemClass=4&itemSubClass=4`,
  miscArmor: `${BASE_URL}?itemClass=4&itemSubClass=0`,
  misc: `${BASE_URL}?itemClass=15`
}

const SearchIcon = (props: SVGProps<SVGSVGElement>) => (
  <DocumentMagnifyingGlassIcon {...props} />
)

const recommendedQueries = [
  {
    name: 'All Auction House Items',
    description:
      'See the top 200 items and materials earning the most daily gold on your WoW Forever auction house.',
    Icon: SearchIcon,
    href: searchParams.allItems
  },
  {
    name: 'High Value Items (10g+)',
    description:
      'Focus on higher-value Classic items with an average sale price of at least 10 gold.',
    Icon: SearchIcon,
    href: searchParams.highValue
  },
  {
    name: 'Fast Moving Items (10+ Sales/Day)',
    description:
      'Find active markets with at least 10 estimated daily sales based on current stock and TSM sale rate.',
    Icon: SearchIcon,
    href: searchParams.fastSales
  },
  {
    name: 'Rare & Epic Items (Blue+)',
    description:
      'Filter for Rare and Epic BoE gear, recipes, and sought-after Classic drops.',
    Icon: SearchIcon,
    href: searchParams.rareAndEpic
  },
  {
    name: 'Consumables',
    description:
      'Track raid consumables, potions, elixirs, flasks, bandages, and food.',
    Icon: SearchIcon,
    href: searchParams.consumables
  },
  {
    name: 'Potions',
    description: 'Check the biggest potion markets on your Forever house.',
    Icon: SearchIcon,
    href: searchParams.potions
  },
  {
    name: 'Elixirs',
    description: 'Find profitable raid and leveling elixirs.',
    Icon: SearchIcon,
    href: searchParams.elixirs
  },
  {
    name: 'Flasks',
    description: 'Track high-value raid flasks and market swings.',
    Icon: SearchIcon,
    href: searchParams.flasks
  },
  {
    name: 'All Trade Goods',
    description:
      'Overview of all Classic crafting materials, herbs, ores, cloth, leather, and enchanting mats.',
    Icon: SearchIcon,
    href: searchParams.tradegoods
  },
  {
    name: 'Herbs',
    description: 'Find the highest-value herbs for herbalism and alchemy.',
    Icon: SearchIcon,
    href: searchParams.herbs
  },
  {
    name: 'Metal & Stone',
    description: 'Track ores, bars, and stones for mining and blacksmithing.',
    Icon: SearchIcon,
    href: searchParams.metalAndStone
  },
  {
    name: 'Cloth Trade Goods',
    description: 'See which cloth and bolts generate the most daily gold.',
    Icon: SearchIcon,
    href: searchParams.clothMaterials
  },
  {
    name: 'Leather Trade Goods',
    description: 'Track leather, hides, and scales for skinning and crafting.',
    Icon: SearchIcon,
    href: searchParams.leatherMaterials
  },
  {
    name: 'Elemental Trade Goods',
    description:
      'Monitor essences, elemental earths, fires, waters, and air mats.',
    Icon: SearchIcon,
    href: searchParams.elementalMaterials
  },
  {
    name: 'Enchanting Trade Goods',
    description: 'Track dusts, essences, and shards for enchanting.',
    Icon: SearchIcon,
    href: searchParams.enchantingMaterials
  },
  {
    name: 'Parts Trade Goods',
    description: 'Explore engineering parts and crafted components.',
    Icon: SearchIcon,
    href: searchParams.partsMaterials
  },
  {
    name: 'Cooking Trade Goods',
    description: 'Check meats, fish, and cooking ingredients.',
    Icon: SearchIcon,
    href: searchParams.cookingMaterials
  },
  {
    name: 'Recipes',
    description: 'Look up Classic recipes, patterns, plans, and formulas.',
    Icon: SearchIcon,
    href: searchParams.recipes
  },
  {
    name: 'Bags & Containers',
    description: 'Find in-demand bags and profession containers.',
    Icon: SearchIcon,
    href: searchParams.bags
  },
  {
    name: 'Weapons',
    description: 'Explore profitable BoE weapons across your Forever house.',
    Icon: SearchIcon,
    href: searchParams.weapons
  },
  {
    name: 'Armor',
    description: 'See top BoE armor pieces across all armor classes.',
    Icon: SearchIcon,
    href: searchParams.armor
  },
  {
    name: 'Cloth Armor',
    description: 'Discover profitable cloth armor pieces.',
    Icon: SearchIcon,
    href: searchParams.clothArmor
  },
  {
    name: 'Leather Armor',
    description: 'Check leather armor pieces in demand.',
    Icon: SearchIcon,
    href: searchParams.leatherArmor
  },
  {
    name: 'Mail Armor',
    description: 'Check mail armor pieces in demand.',
    Icon: SearchIcon,
    href: searchParams.mailArmor
  },
  {
    name: 'Plate Armor',
    description: 'Identify valuable plate armor pieces.',
    Icon: SearchIcon,
    href: searchParams.plateArmor
  },
  {
    name: 'Miscellaneous Armor',
    description: 'Rings, necks, trinkets, cloaks, and off-hand armor items.',
    Icon: SearchIcon,
    href: searchParams.miscArmor
  },
  {
    name: 'Miscellaneous',
    description: 'Explore miscellaneous items, reagents, and companion pets.',
    Icon: SearchIcon,
    href: searchParams.misc
  }
]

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
